"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface ProductoKit {
  id: string;
  sku: string;
  nombre: string;
  precio_venta: number;
  precio_escolar: number | null;
}
export interface KitItemInput {
  producto_id: string;
  cantidad: number;
  precio: number;
}
export interface DatosKit {
  id?: string;
  nombre: string;
  grado: string;
  precio: number;
  items: KitItemInput[];
}
export interface ResultadoKit {
  ok: boolean;
  error?: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export async function buscarProductosKit(termino: string): Promise<ProductoKit[]> {
  const t = termino.trim();
  if (t.length < 1) return [];
  const supabase = await createClient();
  const esc = t.replace(/[%,]/g, "");
  const { data } = await supabase
    .from("productos")
    .select("id,sku,nombre,precio_venta,precio_escolar")
    .or(`sku.ilike.%${esc}%,nombre.ilike.%${esc}%`)
    .eq("activo", true)
    .order("sku")
    .limit(10);
  return (data ?? []) as ProductoKit[];
}

async function guardarItems(supabase: Awaited<ReturnType<typeof createClient>>, kitId: string, items: KitItemInput[]) {
  await supabase.from("kit_items").delete().eq("kit_id", kitId);
  const validos = items.filter((i) => i.producto_id && i.cantidad > 0);
  if (validos.length > 0) {
    await supabase.from("kit_items").insert(
      validos.map((i) => ({ kit_id: kitId, producto_id: i.producto_id, cantidad: i.cantidad, precio: r2(i.precio) })),
    );
  }
}

export async function guardarKit(datos: DatosKit): Promise<ResultadoKit> {
  const supabase = await createClient();
  if (!datos.nombre.trim()) return { ok: false, error: "El nombre del kit es obligatorio." };
  const base = { nombre: datos.nombre.trim(), grado: datos.grado.trim() || null, precio: r2(datos.precio) };

  if (datos.id) {
    const { error } = await supabase.from("kits").update(base).eq("id", datos.id);
    if (error) return { ok: false, error: error.message };
    await guardarItems(supabase, datos.id, datos.items);
  } else {
    const { data, error } = await supabase.from("kits").insert({ ...base, activo: true }).select("id").single();
    if (error) return { ok: false, error: error.message };
    await guardarItems(supabase, data.id as string, datos.items);
  }
  revalidatePath("/admin/kits");
  redirect("/admin/kits");
}

export async function alternarKit(id: string, activo: boolean): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.from("kits").update({ activo }).eq("id", id);
  if (!error) revalidatePath("/admin/kits");
  return { ok: !error };
}

export async function eliminarKit(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  // Bloquear si algún curso lo usa.
  const { count } = await supabase.from("cursos").select("id", { count: "exact", head: true }).eq("kit_id", id);
  if ((count ?? 0) > 0) return { ok: false, error: "Un curso usa este kit. Cámbialo antes de eliminarlo." };
  const { error } = await supabase.from("kits").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/kits");
  return { ok: true };
}
