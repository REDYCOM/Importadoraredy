"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { leerEstudiantes } from "@/lib/estudiantes-csv";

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

/* ── Importación de estudiantes por planilla ───────────────────────────────
   Una fila por estudiante con su curso. Se validan todas las filas y se
   muestra el resultado antes de escribir nada; los cursos que no existan se
   crean solos.                                                              */

export interface ResultadoImportEstudiantes {
  ok: boolean;
  error?: string;
  /** Listas para insertar. */
  validas: number;
  /** Filas con problema, con el motivo. */
  errores: { linea: number; estudiante: string; curso: string; error: string }[];
  /** Ya estaban en la base (mismo curso y nombre): se omiten. */
  yaExisten: number;
  cursosNuevos: string[];
  cursosExistentes: string[];
  /** Solo al confirmar. */
  insertados?: number;
  cursosCreados?: number;
}

export async function importarEstudiantes(
  colegioId: string,
  texto: string,
  confirmar: boolean,
): Promise<ResultadoImportEstudiantes> {
  await requireAdmin();
  const vacio = { validas: 0, errores: [], yaExisten: 0, cursosNuevos: [], cursosExistentes: [] };

  const lectura = leerEstudiantes(texto);
  if (lectura.faltanColumnas.length > 0) {
    return { ok: false, ...vacio, error: `Al archivo le faltan columnas: ${lectura.faltanColumnas.join(", ")}.` };
  }
  if (lectura.filas.length === 0) return { ok: false, ...vacio, error: "El archivo no tiene filas." };

  const supabase = await createClient();

  // Cursos que ya existen en este colegio (comparando sin mayúsculas).
  const { data: cursosBD } = await supabase.from("cursos").select("id,nombre").eq("colegio_id", colegioId);
  const idPorCurso = new Map<string, string>();
  for (const c of cursosBD ?? []) idPorCurso.set((c.nombre as string).toLowerCase(), c.id as string);

  const cursosNuevos = lectura.cursos.filter((c) => !idPorCurso.has(c.nombre.toLowerCase())).map((c) => c.nombre);
  const cursosExistentes = lectura.cursos.filter((c) => idPorCurso.has(c.nombre.toLowerCase())).map((c) => c.nombre);

  // Estudiantes ya cargados, para no duplicarlos si se reimporta la planilla.
  const idsCursos = [...idPorCurso.values()];
  const { data: estBD } = idsCursos.length
    ? await supabase.from("estudiantes").select("nombre,curso_id").in("curso_id", idsCursos)
    : { data: [] };
  const cursoPorId = new Map([...idPorCurso].map(([nombre, id]) => [id, nombre]));
  const existentes = new Set(
    (estBD ?? []).map((e) => `${cursoPorId.get(e.curso_id as string)}|${(e.nombre as string).toLowerCase()}`),
  );

  const errores = lectura.filas
    .filter((f) => f.error)
    .map((f) => ({ linea: f.linea, estudiante: f.estudiante, curso: f.curso, error: f.error! }));

  const buenas = lectura.filas.filter((f) => !f.error);
  const nuevas = buenas.filter((f) => !existentes.has(`${f.curso.toLowerCase()}|${f.estudiante.toLowerCase()}`));
  const yaExisten = buenas.length - nuevas.length;

  const base = {
    ok: true,
    validas: nuevas.length,
    errores,
    yaExisten,
    cursosNuevos,
    cursosExistentes,
  };
  if (!confirmar) return base;
  if (nuevas.length === 0) return { ...base, ok: false, error: "No hay estudiantes nuevos para agregar." };

  // Crea los cursos que falten y refresca el mapa de identificadores.
  let cursosCreados = 0;
  const porCrear = lectura.cursos.filter((c) => !idPorCurso.has(c.nombre.toLowerCase()));
  if (porCrear.length > 0) {
    const { data: creados, error } = await supabase
      .from("cursos")
      .insert(porCrear.map((c, i) => ({ colegio_id: colegioId, nombre: c.nombre, nivel: c.nivel || null, orden: i })))
      .select("id,nombre");
    if (error) return { ...base, ok: false, error: error.message };
    for (const c of creados ?? []) idPorCurso.set((c.nombre as string).toLowerCase(), c.id as string);
    cursosCreados = creados?.length ?? 0;
  }

  const { error: eIns } = await supabase.from("estudiantes").insert(
    nuevas.map((f) => ({ curso_id: idPorCurso.get(f.curso.toLowerCase())!, nombre: f.estudiante })),
  );
  if (eIns) return { ...base, ok: false, error: eIns.message };

  revalidatePath("/admin/colegios");
  return { ...base, insertados: nuevas.length, cursosCreados };
}
