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

/* ── Cierre de gestión ─────────────────────────────────────────────────────
   Cada año entra una promoción nueva. Esto borra los estudiantes del colegio
   con sus cobros y entregas, y CONSERVA el colegio, sus cursos y los kits,
   para que el año siguiente solo haya que importar la lista nueva.
   Las ventas y el inventario no se tocan: el historial de dinero se mantiene. */

export interface ResumenCierre {
  colegio: string;
  cursos: number;
  estudiantes: number;
  conCobro: number;
  entregados: number;
  pagos: number;
  totalCobrado: number;
  saldoPendiente: number;
  sinEntregar: number;
}

export async function resumenCierre(colegioId: string): Promise<ResumenCierre | null> {
  await requireAdmin();
  const supabase = await createClient();

  const { data: col } = await supabase.from("colegios").select("nombre").eq("id", colegioId).maybeSingle();
  if (!col) return null;

  const { data: filas } = await supabase
    .from("kits_estado_estudiante")
    .select("estudiante_kit_id,entregado,total,pagado,saldo,estado")
    .eq("colegio_id", colegioId);
  const lista = (filas ?? []) as unknown as {
    estudiante_kit_id: string | null;
    entregado: boolean;
    pagado: number;
    saldo: number;
    estado: string;
  }[];

  const conCobro = lista.filter((f) => f.estudiante_kit_id);
  const { count: cursos } = await supabase
    .from("cursos")
    .select("id", { count: "exact", head: true })
    .eq("colegio_id", colegioId);

  const ekIds = conCobro.map((f) => f.estudiante_kit_id!) as string[];
  const { count: pagos } = ekIds.length
    ? await supabase.from("pagos_kit").select("id", { count: "exact", head: true }).in("estudiante_kit_id", ekIds)
    : { count: 0 };

  const r2 = (n: number) => Math.round(n * 100) / 100;
  return {
    colegio: col.nombre as string,
    cursos: cursos ?? 0,
    estudiantes: lista.length,
    conCobro: conCobro.length,
    entregados: lista.filter((f) => f.entregado).length,
    pagos: pagos ?? 0,
    totalCobrado: r2(conCobro.reduce((s, f) => s + Number(f.pagado), 0)),
    saldoPendiente: r2(conCobro.filter((f) => Number(f.saldo) > 0).reduce((s, f) => s + Number(f.saldo), 0)),
    sinEntregar: conCobro.filter((f) => !f.entregado).length,
  };
}

/** El archivo que hay que guardar antes de borrar: todo lo del colegio. */
export async function exportarGestion(colegioId: string): Promise<{ ok: boolean; error?: string; data?: unknown }> {
  await requireAdmin();
  const supabase = await createClient();

  const { data: colegio } = await supabase.from("colegios").select("*").eq("id", colegioId).maybeSingle();
  if (!colegio) return { ok: false, error: "No encontré el colegio." };

  const { data: cursos } = await supabase.from("cursos").select("*").eq("colegio_id", colegioId);
  const cursoIds = (cursos ?? []).map((c) => c.id as string);

  const { data: estudiantes } = cursoIds.length
    ? await supabase.from("estudiantes").select("*").in("curso_id", cursoIds)
    : { data: [] };
  const estIds = (estudiantes ?? []).map((e) => e.id as string);

  const { data: eks } = estIds.length
    ? await supabase.from("estudiante_kits").select("*").in("estudiante_id", estIds)
    : { data: [] };
  const ekIds = (eks ?? []).map((e) => e.id as string);

  const { data: items } = ekIds.length
    ? await supabase.from("estudiante_kit_items").select("*").in("estudiante_kit_id", ekIds)
    : { data: [] };
  const { data: pagos } = ekIds.length
    ? await supabase.from("pagos_kit").select("*").in("estudiante_kit_id", ekIds)
    : { data: [] };

  return {
    ok: true,
    data: {
      generado: new Date().toISOString(),
      proyecto: "ImportadoraREDY",
      tipo: "cierre de gestión",
      colegio,
      cursos: cursos ?? [],
      estudiantes: estudiantes ?? [],
      estudiante_kits: eks ?? [],
      estudiante_kit_items: items ?? [],
      pagos_kit: pagos ?? [],
    },
  };
}

export async function cerrarGestion(
  colegioId: string,
  nombreEscrito: string,
): Promise<{ ok: boolean; error?: string; borrados?: number }> {
  await requireAdmin();
  const supabase = await createClient();

  const { data: col } = await supabase.from("colegios").select("nombre").eq("id", colegioId).maybeSingle();
  if (!col) return { ok: false, error: "No encontré el colegio." };
  // Escribir el nombre es la última barrera: evita cerrar el colegio equivocado.
  if (nombreEscrito.trim().toLowerCase() !== (col.nombre as string).trim().toLowerCase()) {
    return { ok: false, error: "El nombre no coincide. Escríbelo tal cual para confirmar." };
  }

  const { data: cursos } = await supabase.from("cursos").select("id").eq("colegio_id", colegioId);
  const cursoIds = (cursos ?? []).map((c) => c.id as string);
  if (cursoIds.length === 0) return { ok: false, error: "Este colegio no tiene cursos." };

  const { count } = await supabase
    .from("estudiantes")
    .select("id", { count: "exact", head: true })
    .in("curso_id", cursoIds);

  // Los cobros, materiales y pagos se van en cascada con el estudiante.
  const { error } = await supabase.from("estudiantes").delete().in("curso_id", cursoIds);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/colegios");
  return { ok: true, borrados: count ?? 0 };
}
