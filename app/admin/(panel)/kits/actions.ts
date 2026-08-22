"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parsearBloque } from "@/lib/kits-bloque";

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

/* ── Carga de materiales en bloque ─────────────────────────────────────────
   El formato de cada línea lo interpreta lib/kits-bloque (puro); aquí solo se
   resuelve contra el catálogo real.                                         */

export interface LineaBloque {
  linea: number;
  texto: string;
  ok: boolean;
  error?: string;
  producto_id?: string;
  sku?: string;
  nombre?: string;
  cantidad: number;
  precio: number;
}

export async function resolverMaterialesBloque(texto: string): Promise<LineaBloque[]> {
  const parseadas = parsearBloque(texto);
  if (parseadas.length === 0) return [];

  const supabase = await createClient();
  const claves = [...new Set(parseadas.filter((p) => !p.error).map((p) => p.clave))];

  // Un solo viaje a la BD: busca por código o por nombre exacto, sin distinguir
  // mayúsculas (la lista pegada casi nunca respeta el formato del catálogo).
  let encontrados: ProductoKit[] = [];
  if (claves.length > 0) {
    const filtro = claves
      .map((c) => {
        const esc = c.replace(/[%,()]/g, "");
        return `sku.ilike.${esc},nombre.ilike.${esc}`;
      })
      .join(",");
    const { data } = await supabase
      .from("productos")
      .select("id,sku,nombre,precio_venta,precio_escolar")
      .or(filtro)
      .eq("activo", true);
    encontrados = (data ?? []) as ProductoKit[];
  }

  const porClave = new Map<string, ProductoKit[]>();
  for (const c of claves) {
    const k = c.toLowerCase();
    porClave.set(
      c,
      encontrados.filter((p) => p.sku.toLowerCase() === k || p.nombre.toLowerCase() === k),
    );
  }

  const vistos = new Set<string>();
  return parseadas.map((p): LineaBloque => {
    const vacia = { linea: p.linea, texto: p.texto, cantidad: p.cantidad, precio: 0 };
    if (p.error) return { ...vacia, ok: false, error: p.error };

    const coincidencias = porClave.get(p.clave) ?? [];
    if (coincidencias.length === 0) {
      return { ...vacia, ok: false, error: `No existe ningún producto activo con código o nombre "${p.clave}".` };
    }
    if (coincidencias.length > 1) {
      return { ...vacia, ok: false, error: `"${p.clave}" coincide con ${coincidencias.length} productos. Usa el código.` };
    }
    const prod = coincidencias[0];
    if (vistos.has(prod.id)) {
      return { ...vacia, ok: false, error: `${prod.sku} está repetido en la lista.` };
    }
    vistos.add(prod.id);

    return {
      linea: p.linea,
      texto: p.texto,
      ok: true,
      producto_id: prod.id,
      sku: prod.sku,
      nombre: prod.nombre,
      cantidad: p.cantidad,
      precio: r2(p.precio ?? prod.precio_escolar ?? prod.precio_venta),
    };
  });
}
