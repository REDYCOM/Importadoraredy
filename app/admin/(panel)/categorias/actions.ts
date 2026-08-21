"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";

type Cliente = Awaited<ReturnType<typeof createClient>>;

export interface EstadoCategoria {
  ok: boolean;
  error?: string;
}

function texto(fd: FormData, k: string): string {
  return String(fd.get(k) ?? "").trim();
}

function mensaje(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Ya existe una categoría con ese nombre.";
  if (/dos niveles/i.test(error.message)) return "Solo se permiten dos niveles de categorías.";
  return error.message;
}

async function siguienteOrden(supabase: Cliente, padre: string | null): Promise<number> {
  let q = supabase.from("categorias").select("orden").order("orden", { ascending: false }).limit(1);
  q = padre ? q.eq("categoria_padre_id", padre) : q.is("categoria_padre_id", null);
  const { data } = await q;
  return ((data?.[0]?.orden as number) ?? 0) + 1;
}

export async function crearCategoria(
  _prev: EstadoCategoria | null,
  fd: FormData,
): Promise<EstadoCategoria> {
  const supabase = await createClient();
  const nombre = texto(fd, "nombre");
  if (!nombre) return { ok: false, error: "El nombre es obligatorio." };
  const padre = texto(fd, "categoria_padre_id") || null;

  const { error } = await supabase.from("categorias").insert({
    nombre,
    slug: slugify(nombre),
    categoria_padre_id: padre,
    imagen_placeholder_url: texto(fd, "imagen_placeholder_url") || null,
    orden: await siguienteOrden(supabase, padre),
  });
  if (error) return { ok: false, error: mensaje(error) };

  revalidatePath("/admin/categorias");
  revalidatePath("/", "layout");
  redirect("/admin/categorias");
}

export async function actualizarCategoria(
  _prev: EstadoCategoria | null,
  fd: FormData,
): Promise<EstadoCategoria> {
  const supabase = await createClient();
  const id = texto(fd, "id");
  const nombre = texto(fd, "nombre");
  const padre = texto(fd, "categoria_padre_id") || null;
  if (!id) return { ok: false, error: "Falta el identificador." };
  if (!nombre) return { ok: false, error: "El nombre es obligatorio." };
  if (padre === id) return { ok: false, error: "Una categoría no puede ser su propia categoría padre." };

  // Evita 3 niveles: una categoría con subcategorías no puede volverse hija.
  if (padre) {
    const { count } = await supabase
      .from("categorias")
      .select("id", { count: "exact", head: true })
      .eq("categoria_padre_id", id);
    if ((count ?? 0) > 0) {
      return {
        ok: false,
        error: "Esta categoría tiene subcategorías; no puede volverse subcategoría de otra.",
      };
    }
  }

  // El slug se mantiene estable (no romper URLs). Solo se actualiza el resto.
  const { error } = await supabase
    .from("categorias")
    .update({
      nombre,
      categoria_padre_id: texto(fd, "categoria_padre_id") || null,
      imagen_placeholder_url: texto(fd, "imagen_placeholder_url") || null,
    })
    .eq("id", id);
  if (error) return { ok: false, error: mensaje(error) };

  revalidatePath("/admin/categorias");
  revalidatePath("/", "layout");
  redirect("/admin/categorias");
}

export async function eliminarCategoria(id: string): Promise<EstadoCategoria> {
  const supabase = await createClient();
  const { error } = await supabase.from("categorias").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      return { ok: false, error: "No se puede eliminar: tiene subcategorías o productos." };
    }
    return { ok: false, error: error.message };
  }
  revalidatePath("/admin/categorias");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function moverCategoria(id: string, direccion: "arriba" | "abajo") {
  const supabase = await createClient();
  const { data: cat } = await supabase
    .from("categorias")
    .select("id,orden,categoria_padre_id")
    .eq("id", id)
    .maybeSingle();
  if (!cat) return;

  let q = supabase
    .from("categorias")
    .select("id,orden")
    .order("orden", { ascending: direccion !== "arriba" });
  q = cat.categoria_padre_id
    ? q.eq("categoria_padre_id", cat.categoria_padre_id)
    : q.is("categoria_padre_id", null);
  q = direccion === "arriba" ? q.lt("orden", cat.orden) : q.gt("orden", cat.orden);

  const { data: vecinos } = await q.limit(1);
  const vecino = vecinos?.[0];
  if (!vecino) return;

  await supabase.from("categorias").update({ orden: vecino.orden }).eq("id", cat.id);
  await supabase.from("categorias").update({ orden: cat.orden }).eq("id", vecino.id);
  revalidatePath("/admin/categorias");
  revalidatePath("/", "layout");
}
