"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { LetraMargen } from "@/lib/margenes";
import { calcularImportacion, type DatosImport } from "@/lib/importacion";

export interface ResultadoImport {
  ok: boolean;
  error?: string;
  erroresLinea?: { sku: string; error: string }[];
  registradas?: number;
  creados?: number;
}

export interface ProductoBuscado {
  id: string;
  sku: string;
  nombre: string;
  peso_gramos: number | null;
  margen: LetraMargen;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const r4 = (n: number) => Math.round(n * 10000) / 10000;

/** Busca productos por código o nombre para el autocompletado de la importación. */
export async function buscarProductosImport(termino: string): Promise<ProductoBuscado[]> {
  const t = termino.trim();
  if (t.length < 1) return [];
  const supabase = await createClient();
  const esc = t.replace(/[%,]/g, "");
  const { data } = await supabase
    .from("productos")
    .select("id,sku,nombre,peso_gramos,margen")
    .or(`sku.ilike.%${esc}%,nombre.ilike.%${esc}%`)
    .order("sku", { ascending: true })
    .limit(8);
  return (data ?? []) as ProductoBuscado[];
}

export async function registrarImportacion(
  datos: DatosImport,
  confirmar: boolean,
): Promise<ResultadoImport> {
  const supabase = await createClient();

  const lineas = datos.lineas.filter((l) => l.sku.trim() !== "");
  if (lineas.length === 0) return { ok: false, error: "Agrega al menos un producto." };

  // Códigos repetidos dentro del mismo formulario
  const vistos = new Set<string>();
  for (const l of lineas) {
    const s = l.sku.trim();
    if (vistos.has(s)) return { ok: false, error: `El código «${s}» está repetido en la lista.` };
    vistos.add(s);
  }

  // Cuáles ya existen (reposición) y cuáles son nuevos (se crearán)
  const skus = lineas.map((l) => l.sku.trim());
  const { data: prods } = await supabase
    .from("productos")
    .select("id,sku,nombre,precio_costo")
    .in("sku", skus);
  const porSku = new Map((prods ?? []).map((p) => [p.sku as string, p]));

  // Validación por línea
  const errores: { sku: string; error: string }[] = [];
  lineas.forEach((l) => {
    const sku = l.sku.trim();
    if (!(l.cantidad > 0)) errores.push({ sku, error: "Cantidad inválida" });
    else if (!(l.costoUsd > 0)) errores.push({ sku, error: "Costo USD inválido" });
    else if (datos.modoFlete === "avion" && !(l.pesoGramos > 0)) errores.push({ sku, error: "Falta el peso" });
    else if (!porSku.has(sku) && !(l.nombre ?? "").trim()) errores.push({ sku, error: "Producto nuevo: falta el nombre" });
  });
  if (errores.length > 0) return { ok: false, erroresLinea: errores };
  if (!confirmar) return { ok: true }; // validación pasó, sin aplicar

  // Stock actual (para el promedio ponderado de los existentes)
  const ids = (prods ?? []).map((p) => p.id as string);
  const { data: stocks } = ids.length
    ? await supabase.from("producto_stock").select("producto_id,stock").in("producto_id", ids)
    : { data: [] as { producto_id: string; stock: number }[] };
  const stockDe = new Map((stocks ?? []).map((s) => [s.producto_id as string, Number(s.stock)]));

  const { data: { user } } = await supabase.auth.getUser();
  const calculo = calcularImportacion({ ...datos, lineas });
  const motivo = datos.modoFlete === "avion" ? "Importación (avión)" : "Importación (barco)";

  const movimientos: {
    producto_id: string;
    tipo: "compra";
    cantidad: number;
    costo_unitario: number;
    usuario_id: string | null;
    motivo: string;
  }[] = [];
  const itemsHistorial: Record<string, unknown>[] = [];
  let creados = 0;

  for (const lc of calculo.lineas) {
    const sku = lc.sku.trim();
    const landed = lc.costoUnitario; // costo landed unitario en Bs
    const existente = porSku.get(sku);

    let productoId: string;

    if (existente) {
      // Reposición: promedio ponderado con el stock previo
      const stockActual = stockDe.get(existente.id as string) ?? 0;
      const costoActual = Number(existente.precio_costo) || 0;
      const nuevoCosto =
        stockActual > 0 ? (stockActual * costoActual + lc.cantidad * landed) / (stockActual + lc.cantidad) : landed;

      const { error: eUpd } = await supabase
        .from("productos")
        // Solo el costo: los precios de venta NO se tocan al reponer. Una
        // reposición borraría los precios ajustados al mercado a mano.
        // Se revisan aparte, en la pantalla de Precios.
        .update({
          precio_costo: r2(nuevoCosto),
          costo_usd: r4(lc.costoUsd),
          ...(lc.pesoGramos > 0 ? { peso_gramos: lc.pesoGramos } : {}),
        })
        .eq("id", existente.id);
      if (eUpd) return { ok: false, error: `Error al actualizar ${sku}: ${eUpd.message}` };
      productoId = existente.id as string;
    } else {
      // Producto nuevo: se crea con los precios calculados
      const { data: creado, error: eIns } = await supabase
        .from("productos")
        .insert({
          sku,
          nombre: (lc.nombre ?? "").trim(),
          categoria_id: lc.categoriaId || null,
          ubicacion: (lc.ubicacion ?? "").trim() || null,
          precio_costo: r2(landed),
          costo_usd: r4(lc.costoUsd),
          // Un producto nuevo sí necesita precio de arranque: se usa el
          // sugerido por su letra de rotación, y se ajusta después si hace falta.
          precio_venta: r2(lc.precioMenor),
          precio_mayor: r2(lc.precioMayor),
          margen: lc.margen ?? "B",
          peso_gramos: lc.pesoGramos > 0 ? lc.pesoGramos : null,
          stock_minimo: 0,
          unidad_de_venta: "unidad",
          visible_en_web: true,
          destacado: false,
          activo: true,
        })
        .select("id")
        .single();
      if (eIns) return { ok: false, error: `Error al crear ${sku}: ${eIns.message}` };
      productoId = creado.id as string;
      creados++;
    }

    movimientos.push({
      producto_id: productoId,
      tipo: "compra",
      cantidad: lc.cantidad,
      costo_unitario: r2(landed),
      usuario_id: user?.id ?? null,
      motivo,
    });

    itemsHistorial.push({
      producto_id: productoId,
      sku,
      nombre: (existente?.nombre as string) ?? (lc.nombre ?? "").trim() ?? null,
      cantidad: lc.cantidad,
      costo_usd: r4(lc.costoUsd),
      flete_usd: r4(lc.fleteUsd),
      landed_usd: r4(lc.landedUsd),
      costo_bs: r2(landed),
      precio_menor: r2(lc.precioMenor),
      precio_mayor: r2(lc.precioMayor),
      es_nuevo: !existente,
    });
  }

  const { error: eMov } = await supabase.from("movimientos_inventario").insert(movimientos);
  if (eMov) return { ok: false, error: eMov.message };

  // Guarda el historial de la importación (cabecera + líneas) para comparar proveedores.
  const { data: cab, error: eCab } = await supabase
    .from("importaciones")
    .insert({
      proveedor: datos.proveedor?.trim() || null,
      modo_flete: datos.modoFlete,
      tipo_cambio: datos.tipoCambio,
      prorrateo: datos.prorrateo,
      tarifa_flete_gramo: datos.modoFlete === "avion" ? datos.tarifaFleteGramo : null,
      flete_total: datos.modoFlete === "barco" ? datos.fleteTotal : null,
      comision_pct: datos.comisionPct,
      impuestos_pct: datos.impuestosPct,
      otros: datos.otros,
      total_fob_usd: r2(calculo.totalFobUsd),
      total_flete_usd: r2(calculo.totalFleteUsd),
      total_costo_usd: r2(calculo.totalCostoUsd),
      total_costo_bs: r2(calculo.totalCostoBs),
      num_lineas: calculo.lineas.length,
      notas: datos.notas?.trim() || null,
      usuario_id: user?.id ?? null,
    })
    .select("id")
    .single();
  if (!eCab && cab) {
    const conId = itemsHistorial.map((it) => ({ ...it, importacion_id: cab.id }));
    await supabase.from("importacion_items").insert(conId);
  }

  revalidatePath("/admin/productos");
  revalidatePath("/admin/inventario");
  revalidatePath("/admin/importaciones");
  revalidatePath("/catalogo");
  return { ok: true, registradas: movimientos.length, creados };
}
