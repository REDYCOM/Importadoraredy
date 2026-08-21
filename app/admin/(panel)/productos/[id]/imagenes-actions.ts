"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "productos";
const MAX_IMAGENES = 4;

export interface Imagen {
  id: string;
  url: string;
  es_principal: boolean;
  orden: number;
}

export interface SubirResultado {
  ok: boolean;
  error?: string;
  imagen?: Imagen;
}

function pathDesdeUrl(url: string): string | null {
  const marca = `/object/public/${BUCKET}/`;
  const i = url.indexOf(marca);
  return i >= 0 ? url.slice(i + marca.length) : null;
}

function revalidar(productoId: string) {
  revalidatePath(`/admin/productos/${productoId}`);
  revalidatePath("/catalogo");
}

/** Sube un WebP (ya redimensionado en el navegador) e inserta la fila. */
export async function subirImagen(productoId: string, fd: FormData): Promise<SubirResultado> {
  const supabase = await createClient();
  const file = fd.get("archivo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Archivo inválido." };
  if (file.size > 3_000_000) return { ok: false, error: "La imagen pesa más de 3 MB." };

  const { data: existentes } = await supabase
    .from("producto_imagenes")
    .select("id,orden")
    .eq("producto_id", productoId);
  const n = existentes?.length ?? 0;
  if (n >= MAX_IMAGENES) return { ok: false, error: `Máximo ${MAX_IMAGENES} imágenes por producto.` };
  const maxOrden = (existentes ?? []).reduce((m, x) => Math.max(m, Number(x.orden)), -1);

  const path = `${productoId}/${crypto.randomUUID()}.webp`;
  const { error: eUp } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "image/webp",
    upsert: false,
  });
  if (eUp) return { ok: false, error: eUp.message };

  const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

  const { data: ins, error: eIns } = await supabase
    .from("producto_imagenes")
    .insert({ producto_id: productoId, url, es_principal: n === 0, orden: maxOrden + 1 })
    .select("id,url,es_principal,orden")
    .single();
  if (eIns) {
    await supabase.storage.from(BUCKET).remove([path]); // limpia el objeto huérfano
    return { ok: false, error: eIns.message };
  }

  revalidar(productoId);
  return { ok: true, imagen: ins as Imagen };
}

export async function eliminarImagen(imagenId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: img } = await supabase
    .from("producto_imagenes")
    .select("id,producto_id,url,es_principal")
    .eq("id", imagenId)
    .maybeSingle();
  if (!img) return { ok: false, error: "No existe la imagen." };

  const path = pathDesdeUrl(img.url as string);
  if (path) await supabase.storage.from(BUCKET).remove([path]);

  const { error } = await supabase.from("producto_imagenes").delete().eq("id", imagenId);
  if (error) return { ok: false, error: error.message };

  // Si era la principal, promover la siguiente por orden.
  if (img.es_principal) {
    const { data: resto } = await supabase
      .from("producto_imagenes")
      .select("id")
      .eq("producto_id", img.producto_id)
      .order("orden", { ascending: true })
      .limit(1);
    if (resto?.[0]) await supabase.from("producto_imagenes").update({ es_principal: true }).eq("id", resto[0].id);
  }

  revalidar(img.producto_id as string);
  return { ok: true };
}

export async function marcarPrincipal(imagenId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: img } = await supabase
    .from("producto_imagenes")
    .select("producto_id")
    .eq("id", imagenId)
    .maybeSingle();
  if (!img) return { ok: false, error: "No existe la imagen." };

  // Desmarcar la principal actual antes de marcar la nueva (índice único parcial).
  await supabase
    .from("producto_imagenes")
    .update({ es_principal: false })
    .eq("producto_id", img.producto_id)
    .eq("es_principal", true);
  const { error } = await supabase.from("producto_imagenes").update({ es_principal: true }).eq("id", imagenId);
  if (error) return { ok: false, error: error.message };

  revalidar(img.producto_id as string);
  return { ok: true };
}
