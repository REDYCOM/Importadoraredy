"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getConfiguracion } from "@/lib/queries";
import { margenReal, margenesDe, preciosDe, type LetraMargen } from "@/lib/margenes";

export interface FilaPrecio {
  id: string;
  sku: string;
  nombre: string;
  margen: LetraMargen;
  costo: number;
  /** Lo que se cobra hoy. */
  precioVenta: number;
  precioMayor: number;
  /** Lo que deberían ser según la letra. */
  sugeridoVenta: number;
  sugeridoMayor: number;
  /** Margen que deja el precio actual, y el que le tocaría. */
  margenActual: number;
  margenObjetivo: number;
  /** Cuánto se aparta el precio actual del sugerido, en %. */
  desvio: number;
  stock: number;
}

/**
 * Compara lo que cobras hoy contra lo que dice la rotación del producto.
 * Ordena por lo que más importa: el desvío pesado por el capital en juego.
 */
export async function revisarPrecios(soloDesviados = true): Promise<FilaPrecio[]> {
  await requireAdmin();
  const supabase = await createClient();
  const config = await getConfiguracion();

  const { data } = await supabase
    .from("reporte_inventario")
    .select("id,sku,nombre,margen,stock,precio_costo,precio_venta,precio_mayor")
    .eq("activo", true)
    .order("sku");

  const filas = (data ?? []).map((p) => {
    const costo = Number(p.precio_costo) || 0;
    const letra = (p.margen as LetraMargen) ?? "B";
    const sug = preciosDe(costo, letra, config);
    const precioVenta = Number(p.precio_venta) || 0;
    const obj = margenesDe(letra, config);
    return {
      id: p.id as string,
      sku: p.sku as string,
      nombre: p.nombre as string,
      margen: letra,
      costo,
      precioVenta,
      precioMayor: Number(p.precio_mayor) || 0,
      sugeridoVenta: sug.unidad,
      sugeridoMayor: sug.mayor,
      margenActual: margenReal(costo, precioVenta),
      margenObjetivo: obj.unidad,
      desvio: sug.unidad > 0 ? (precioVenta - sug.unidad) / sug.unidad : 0,
      stock: Number(p.stock) || 0,
    } satisfies FilaPrecio;
  });

  const relevantes = filas.filter((f) => f.costo > 0);
  // Un 2% de diferencia es redondeo, no una decisión que revisar.
  const desviados = relevantes.filter((f) => Math.abs(f.desvio) > 0.02);
  const lista = soloDesviados ? desviados : relevantes;

  return lista.sort(
    (a, b) => Math.abs(b.desvio) * b.costo * Math.max(b.stock, 1) - Math.abs(a.desvio) * a.costo * Math.max(a.stock, 1),
  );
}

/** Aplica el precio sugerido a los productos elegidos. */
export async function aplicarSugeridos(ids: string[]): Promise<{ ok: boolean; error?: string; aplicados?: number }> {
  await requireAdmin();
  if (ids.length === 0) return { ok: false, error: "No hay productos seleccionados." };

  const supabase = await createClient();
  const config = await getConfiguracion();
  const { data } = await supabase
    .from("productos")
    .select("id,precio_costo,margen")
    .in("id", ids);

  let aplicados = 0;
  for (const p of data ?? []) {
    const costo = Number(p.precio_costo) || 0;
    if (costo <= 0) continue;
    const sug = preciosDe(costo, (p.margen as LetraMargen) ?? "B", config);
    const { error } = await supabase
      .from("productos")
      .update({ precio_venta: sug.unidad, precio_mayor: sug.mayor })
      .eq("id", p.id);
    if (error) return { ok: false, error: error.message };
    aplicados++;
  }

  revalidatePath("/admin/precios");
  revalidatePath("/catalogo");
  return { ok: true, aplicados };
}

/** Cambia la letra de rotación de un producto (sin tocar su precio). */
export async function cambiarLetra(id: string, letra: LetraMargen): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("productos").update({ margen: letra }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/precios");
  return { ok: true };
}
