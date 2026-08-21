"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const t = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

// --- Colegios ---------------------------------------------------------------
export async function crearColegio(nombre: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  if (!nombre.trim()) return { ok: false, error: "El nombre es obligatorio." };
  const { error } = await supabase.from("colegios").insert({ nombre: nombre.trim() });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/colegios");
  return { ok: true };
}
export async function eliminarColegio(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("colegios").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/colegios");
  return { ok: true };
}

// --- Cursos -----------------------------------------------------------------
export async function crearCurso(_prev: { ok: boolean; error?: string } | null, fd: FormData): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const colegio_id = t(fd, "colegio_id");
  const nombre = t(fd, "nombre");
  if (!colegio_id || !nombre) return { ok: false, error: "Falta el nombre del curso." };
  const { error } = await supabase.from("cursos").insert({
    colegio_id,
    nombre,
    nivel: t(fd, "nivel") || null,
    kit_id: t(fd, "kit_id") || null,
    orden: Number(t(fd, "orden")) || 0,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/admin/colegios/${colegio_id}`);
  return { ok: true };
}
export async function actualizarCurso(id: string, datos: { nombre?: string; nivel?: string | null; kit_id?: string | null }): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("cursos").update(datos).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/colegios");
  return { ok: true };
}
export async function eliminarCurso(id: string, colegioId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("cursos").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/admin/colegios/${colegioId}`);
  return { ok: true };
}

// --- Estudiantes ------------------------------------------------------------
/** Agrega varios estudiantes (uno por línea). */
export async function agregarEstudiantes(cursoId: string, texto: string): Promise<{ ok: boolean; agregados?: number; error?: string }> {
  const supabase = await createClient();
  const nombres = texto.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (nombres.length === 0) return { ok: false, error: "Escribe al menos un nombre." };
  const { error } = await supabase.from("estudiantes").insert(nombres.map((nombre) => ({ curso_id: cursoId, nombre })));
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/admin/colegios`);
  return { ok: true, agregados: nombres.length };
}
export async function eliminarEstudiante(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("estudiantes").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/colegios");
  return { ok: true };
}
