"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canonizarFila, parseCSV } from "@/lib/csv";
import { textoAEspecificaciones } from "@/lib/especificaciones";

export type ModoCSV = "crear" | "actualizar";

export interface FilaReporte {
  fila: number;
  sku: string;
  nombre: string;
  categoria: string;
  precio: string;
  ok: boolean;
  errores: string[];
}

export interface ReporteImportacion {
  modo: ModoCSV;
  total: number;
  validas: number;
  conError: number;
  filas: FilaReporte[];
  importadas?: number;
  errorGeneral?: string;
}

function esNumero(s: string): boolean {
  const t = (s ?? "").trim();
  if (t === "") return false;
  return Number.isFinite(Number(t.replace(",", ".")));
}
function aNum(s: string): number {
  return Number(s.trim().replace(",", "."));
}
function aBool(s: string): boolean {
  return /^(si|sí|s|1|true|x|verdadero)$/i.test(s.trim());
}

function letraMargen(v: string | undefined): "A" | "B" | "C" {
  const l = (v ?? "").trim().toUpperCase();
  return l === "A" || l === "C" ? l : "B";
}

export async function procesarCSV(
  texto: string,
  confirmar: boolean,
  modo: ModoCSV = "crear",
): Promise<ReporteImportacion> {
  const supabase = await createClient();
  const { filas } = parseCSV(texto);
  const vacio = (extra: Partial<ReporteImportacion> = {}): ReporteImportacion => ({
    modo,
    total: 0,
    validas: 0,
    conError: 0,
    filas: [],
    ...extra,
  });
  if (filas.length === 0) return vacio({ errorGeneral: "El archivo está vacío." });

  // Referencia: SKUs existentes (con su id) y categorías (por nombre y slug).
  const [{ data: prods }, { data: cats }] = await Promise.all([
    supabase.from("productos").select("id,sku"),
    supabase.from("categorias").select("id,nombre,slug"),
  ]);
  const idPorSku = new Map<string, string>();
  for (const p of prods ?? []) idPorSku.set((p.sku as string).toLowerCase(), p.id as string);
  const skusExistentes = new Set(idPorSku.keys());
  const catPorNombre = new Map<string, string>();
  for (const c of cats ?? []) {
    catPorNombre.set((c.nombre as string).trim().toLowerCase(), c.id as string);
    catPorNombre.set((c.slug as string).trim().toLowerCase(), c.id as string);
  }

  return modo === "actualizar"
    ? actualizar(supabase, filas, idPorSku, catPorNombre, confirmar)
    : crear(supabase, filas, skusExistentes, catPorNombre, confirmar);
}

// ---------------------------------------------------------------------------
// Modo CREAR: inserta productos nuevos (falla si el SKU ya existe).
// ---------------------------------------------------------------------------
async function crear(
  supabase: Awaited<ReturnType<typeof createClient>>,
  filas: Record<string, string>[],
  skusExistentes: Set<string>,
  catPorNombre: Map<string, string>,
  confirmar: boolean,
): Promise<ReporteImportacion> {
  const vistos = new Set<string>();
  const reporte: FilaReporte[] = [];
  const paraInsertar: { fila: Record<string, string>; categoria_id: string | null; stockInicial: number }[] = [];

  filas.forEach((cruda, idx) => {
    const f = canonizarFila(cruda);
    const errores: string[] = [];
    const sku = (f.sku ?? "").trim();
    const nombre = (f.nombre ?? "").trim();
    const categoriaNombre = (f.categoria ?? "").trim();

    if (!sku) errores.push("Falta el código (SKU)");
    if (!nombre) errores.push("Falta el nombre");
    if (sku && skusExistentes.has(sku.toLowerCase())) errores.push("El SKU ya existe");
    if (sku && vistos.has(sku.toLowerCase())) errores.push("SKU repetido en el archivo");

    if (!f.precio_venta || !esNumero(f.precio_venta)) errores.push("Precio (menor) no numérico");
    for (const [campo, etiqueta] of [
      ["precio_costo", "Precio de compra"],
      ["precio_mayor", "Precio mayor"],
      ["precio_escolar", "Precio escolar"],
      ["peso_gramos", "Peso"],
      ["stock_inicial", "Stock inicial"],
      ["stock_minimo", "Stock mínimo"],
    ] as const) {
      const v = f[campo];
      if (v && v.trim() !== "" && !esNumero(v)) errores.push(`${etiqueta} no numérico`);
    }

    let categoria_id: string | null = null;
    if (categoriaNombre) {
      const id = catPorNombre.get(categoriaNombre.toLowerCase());
      if (!id) errores.push(`Categoría inexistente: "${categoriaNombre}"`);
      else categoria_id = id;
    }

    if (sku) vistos.add(sku.toLowerCase());
    const ok = errores.length === 0;
    reporte.push({ fila: idx + 2, sku, nombre, categoria: categoriaNombre, precio: f.precio_venta ?? "", ok, errores });
    if (ok) paraInsertar.push({ fila: f, categoria_id, stockInicial: esNumero(f.stock_inicial ?? "") ? aNum(f.stock_inicial) : 0 });
  });

  const validas = paraInsertar.length;
  const base: ReporteImportacion = { modo: "crear", total: filas.length, validas, conError: filas.length - validas, filas: reporte };
  if (!confirmar || validas === 0) return base;

  const { data: { user } } = await supabase.auth.getUser();
  const productos = paraInsertar.map(({ fila: f, categoria_id }) => ({
    sku: f.sku.trim(),
    nombre: f.nombre.trim(),
    descripcion: (f.descripcion ?? "").trim() || null,
    categoria_id,
    precio_costo: esNumero(f.precio_costo ?? "") ? aNum(f.precio_costo) : 0,
    precio_venta: aNum(f.precio_venta),
    precio_mayor: esNumero(f.precio_mayor ?? "") ? aNum(f.precio_mayor) : null,
    precio_escolar: esNumero(f.precio_escolar ?? "") ? aNum(f.precio_escolar) : null,
    peso_gramos: esNumero(f.peso_gramos ?? "") ? aNum(f.peso_gramos) : null,
    stock_minimo: esNumero(f.stock_minimo ?? "") ? aNum(f.stock_minimo) : 0,
    ubicacion: (f.ubicacion ?? "").trim() || null,
    margen: letraMargen(f.margen),
    especificaciones: textoAEspecificaciones(f.especificaciones ?? ""),
    visible_en_web: f.visible_en_web ? aBool(f.visible_en_web) : true,
    destacado: f.destacado ? aBool(f.destacado) : false,
    activo: true,
  }));

  const { data: insertados, error } = await supabase.from("productos").insert(productos).select("id,sku,precio_costo");
  if (error) return { ...base, errorGeneral: error.message };

  const porSku = new Map((insertados ?? []).map((p) => [p.sku as string, { id: p.id as string, costo: p.precio_costo as number }]));
  const movimientos = paraInsertar
    .filter((p) => p.stockInicial > 0)
    .map((p) => {
      const ref = porSku.get(p.fila.sku.trim());
      return ref
        ? { producto_id: ref.id, tipo: "ajuste" as const, cantidad: p.stockInicial, costo_unitario: ref.costo, usuario_id: user?.id ?? null, motivo: "Carga inicial (CSV)" }
        : null;
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);
  if (movimientos.length > 0) await supabase.from("movimientos_inventario").insert(movimientos);

  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  return { ...base, importadas: insertados?.length ?? 0 };
}

// ---------------------------------------------------------------------------
// Modo ACTUALIZAR: modifica productos existentes (solo los campos presentes).
// Ideal para cargar pesos en masa. No toca el stock.
// ---------------------------------------------------------------------------
async function actualizar(
  supabase: Awaited<ReturnType<typeof createClient>>,
  filas: Record<string, string>[],
  idPorSku: Map<string, string>,
  catPorNombre: Map<string, string>,
  confirmar: boolean,
): Promise<ReporteImportacion> {
  const vistos = new Set<string>();
  const reporte: FilaReporte[] = [];
  const paraActualizar: { sku: string; id: string; campos: Record<string, unknown> }[] = [];

  filas.forEach((cruda, idx) => {
    const f = canonizarFila(cruda);
    const errores: string[] = [];
    const sku = (f.sku ?? "").trim();
    const categoriaNombre = (f.categoria ?? "").trim();

    if (!sku) errores.push("Falta el código (SKU)");
    else if (!idPorSku.has(sku.toLowerCase())) errores.push("El SKU no existe");
    if (sku && vistos.has(sku.toLowerCase())) errores.push("SKU repetido en el archivo");

    for (const [campo, etiqueta] of [
      ["precio_costo", "Precio de compra"],
      ["precio_venta", "Precio (menor)"],
      ["precio_mayor", "Precio mayor"],
      ["precio_escolar", "Precio escolar"],
      ["peso_gramos", "Peso"],
      ["stock_minimo", "Stock mínimo"],
    ] as const) {
      const v = f[campo];
      if (v && v.trim() !== "" && !esNumero(v)) errores.push(`${etiqueta} no numérico`);
    }

    const campos: Record<string, unknown> = {};
    if ((f.nombre ?? "").trim()) campos.nombre = f.nombre.trim();
    if ((f.descripcion ?? "").trim()) campos.descripcion = f.descripcion.trim();
    if (categoriaNombre) {
      const id = catPorNombre.get(categoriaNombre.toLowerCase());
      if (!id) errores.push(`Categoría inexistente: "${categoriaNombre}"`);
      else campos.categoria_id = id;
    }
    if (esNumero(f.precio_costo ?? "")) campos.precio_costo = aNum(f.precio_costo);
    if (esNumero(f.precio_venta ?? "")) campos.precio_venta = aNum(f.precio_venta);
    if (esNumero(f.precio_mayor ?? "")) campos.precio_mayor = aNum(f.precio_mayor);
    if (esNumero(f.precio_escolar ?? "")) campos.precio_escolar = aNum(f.precio_escolar);
    if (esNumero(f.peso_gramos ?? "")) campos.peso_gramos = aNum(f.peso_gramos);
    if (esNumero(f.stock_minimo ?? "")) campos.stock_minimo = aNum(f.stock_minimo);
    if ((f.ubicacion ?? "").trim()) campos.ubicacion = f.ubicacion.trim();
    if ((f.margen ?? "").trim()) campos.margen = letraMargen(f.margen);
    if ((f.visible_en_web ?? "").trim()) campos.visible_en_web = aBool(f.visible_en_web);
    if ((f.destacado ?? "").trim()) campos.destacado = aBool(f.destacado);
    if ((f.especificaciones ?? "").trim()) campos.especificaciones = textoAEspecificaciones(f.especificaciones);

    if (errores.length === 0 && Object.keys(campos).length === 0) errores.push("Nada que actualizar en esta fila");

    if (sku) vistos.add(sku.toLowerCase());
    const ok = errores.length === 0;
    reporte.push({ fila: idx + 2, sku, nombre: (f.nombre ?? "").trim(), categoria: categoriaNombre, precio: f.precio_venta ?? "", ok, errores });
    if (ok) paraActualizar.push({ sku, id: idPorSku.get(sku.toLowerCase())!, campos });
  });

  const validas = paraActualizar.length;
  const base: ReporteImportacion = { modo: "actualizar", total: filas.length, validas, conError: filas.length - validas, filas: reporte };
  if (!confirmar || validas === 0) return base;

  let aplicadas = 0;
  for (const { sku, id, campos } of paraActualizar) {
    const { error } = await supabase.from("productos").update(campos).eq("id", id);
    if (error) return { ...base, errorGeneral: `Error al actualizar ${sku}: ${error.message}`, importadas: aplicadas };
    aplicadas++;
  }

  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  return { ...base, importadas: aplicadas };
}
