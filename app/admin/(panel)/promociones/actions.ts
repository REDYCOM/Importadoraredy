"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface EstadoBanner {
  ok: boolean;
  error?: string;
}

function texto(fd: FormData, k: string): string {
  return String(fd.get(k) ?? "").trim();
}
function fecha(fd: FormData, k: string, finDia = false): string | null {
  const v = texto(fd, k);
  return v ? `${v}T${finDia ? "23:59:59" : "00:00:00"}` : null;
}

function campos(fd: FormData) {
  return {
    eyebrow: texto(fd, "eyebrow") || null,
    titulo: texto(fd, "titulo"),
    subtitulo: texto(fd, "subtitulo") || null,
    cta_texto: texto(fd, "cta_texto") || null,
    cta_url: texto(fd, "cta_url") || null,
    imagen_url: texto(fd, "imagen_url") || null,
    color: texto(fd, "color") || null,
    activo: fd.get("activo") === "on" || fd.get("activo") === "true",
    orden: Number(texto(fd, "orden")) || 0,
    desde: fecha(fd, "desde"),
    hasta: fecha(fd, "hasta", true),
  };
}

function revalidar() {
  revalidatePath("/"); // portada pública
  revalidatePath("/admin/promociones");
}

export async function crearBanner(_prev: EstadoBanner | null, fd: FormData): Promise<EstadoBanner> {
  const supabase = await createClient();
  const c = campos(fd);
  if (!c.titulo) return { ok: false, error: "El título es obligatorio." };
  const { error } = await supabase.from("banners").insert(c);
  if (error) return { ok: false, error: error.message };
  revalidar();
  redirect("/admin/promociones");
}

export async function actualizarBanner(_prev: EstadoBanner | null, fd: FormData): Promise<EstadoBanner> {
  const supabase = await createClient();
  const id = texto(fd, "id");
  if (!id) return { ok: false, error: "Falta el identificador." };
  const c = campos(fd);
  if (!c.titulo) return { ok: false, error: "El título es obligatorio." };
  const { error } = await supabase.from("banners").update(c).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidar();
  redirect("/admin/promociones");
}

export async function alternarBanner(id: string, activo: boolean): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.from("banners").update({ activo }).eq("id", id);
  if (!error) revalidar();
  return { ok: !error };
}

export async function eliminarBanner(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("banners").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidar();
  return { ok: true };
}

/** Sube la imagen del banner al bucket productos/banners y devuelve la URL. */
export async function subirImagenBanner(fd: FormData): Promise<{ ok: boolean; url?: string; error?: string }> {
  const supabase = await createClient();
  const file = fd.get("archivo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Archivo inválido." };
  if (file.size > 3_000_000) return { ok: false, error: "La imagen pesa más de 3 MB." };
  const ext = ((file.type.split("/")[1] || "jpg").replace("jpeg", "jpg")).replace(/[^a-z0-9]/gi, "");
  const path = `banners/${crypto.randomUUID()}.${ext}`;
  const { error: eUp } = await supabase.storage.from("productos").upload(path, file, { contentType: file.type, upsert: false });
  if (eUp) return { ok: false, error: eUp.message };
  const url = supabase.storage.from("productos").getPublicUrl(path).data.publicUrl;
  return { ok: true, url };
}
