import { createClient } from "./supabase/server";

// ---------------------------------------------------------------------------
// Kits (plantillas: materiales = productos reales)
// ---------------------------------------------------------------------------
export interface KitResumen {
  id: string;
  nombre: string;
  grado: string | null;
  precio: number;
  activo: boolean;
  num_items: number;
}

export async function listarKits(): Promise<KitResumen[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("kits")
    .select("id,nombre,grado,precio,activo,kit_items(count)")
    .order("nombre", { ascending: true });
  return (data ?? []).map((k) => {
    const { kit_items, ...resto } = k as Record<string, unknown> & { kit_items?: { count: number }[] };
    return { ...resto, num_items: kit_items?.[0]?.count ?? 0 } as KitResumen;
  });
}

export interface KitItem {
  id: string;
  producto_id: string | null;
  nombre: string;
  sku: string | null;
  precio: number;
  cantidad: number;
}
export interface KitDetalle {
  id: string;
  nombre: string;
  grado: string | null;
  precio: number;
  activo: boolean;
  items: KitItem[];
}

export async function getKit(id: string): Promise<KitDetalle | null> {
  const supabase = await createClient();
  const { data: kit } = await supabase.from("kits").select("id,nombre,grado,precio,activo").eq("id", id).maybeSingle();
  if (!kit) return null;
  const { data: items } = await supabase
    .from("kit_items")
    .select("id,producto_id,cantidad,precio,productos(sku,nombre)")
    .eq("kit_id", id);
  const list: KitItem[] = (items ?? []).map((it) => {
    const p = it.productos as unknown as { sku: string; nombre: string } | null;
    return {
      id: it.id as string,
      producto_id: it.producto_id as string | null,
      nombre: p?.nombre ?? "—",
      sku: p?.sku ?? null,
      precio: Number(it.precio),
      cantidad: Number(it.cantidad),
    };
  });
  return { ...(kit as Omit<KitDetalle, "items">), items: list };
}

/** Kits activos (id + nombre) para asignar a un curso. */
export async function listarKitsSimple(): Promise<{ id: string; nombre: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("kits").select("id,nombre").eq("activo", true).order("nombre");
  return (data ?? []).map((k) => ({ id: k.id as string, nombre: k.nombre as string }));
}

// ---------------------------------------------------------------------------
// Colegios / cursos / estudiantes
// ---------------------------------------------------------------------------
export interface ColegioResumen {
  id: string;
  nombre: string;
  activo: boolean;
  num_cursos: number;
}
export async function listarColegios(): Promise<ColegioResumen[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("colegios").select("id,nombre,activo,cursos(count)").order("nombre");
  return (data ?? []).map((c) => {
    const { cursos, ...resto } = c as Record<string, unknown> & { cursos?: { count: number }[] };
    return { ...resto, num_cursos: cursos?.[0]?.count ?? 0 } as ColegioResumen;
  });
}

export interface CursoResumen {
  id: string;
  nombre: string;
  nivel: string | null;
  kit_id: string | null;
  kit_nombre: string | null;
  orden: number;
  num_estudiantes: number;
}
export async function getColegio(id: string): Promise<{ id: string; nombre: string; cursos: CursoResumen[] } | null> {
  const supabase = await createClient();
  const { data: col } = await supabase.from("colegios").select("id,nombre").eq("id", id).maybeSingle();
  if (!col) return null;
  const { data: cursos } = await supabase
    .from("cursos")
    .select("id,nombre,nivel,kit_id,orden,kits(nombre),estudiantes(count)")
    .eq("colegio_id", id)
    .order("orden", { ascending: true })
    .order("nombre", { ascending: true });
  const list: CursoResumen[] = (cursos ?? []).map((c) => {
    const kit = c.kits as unknown as { nombre: string } | null;
    const est = c.estudiantes as unknown as { count: number }[] | undefined;
    return {
      id: c.id as string,
      nombre: c.nombre as string,
      nivel: c.nivel as string | null,
      kit_id: c.kit_id as string | null,
      kit_nombre: kit?.nombre ?? null,
      orden: c.orden as number,
      num_estudiantes: est?.[0]?.count ?? 0,
    };
  });
  return { id: col.id as string, nombre: col.nombre as string, cursos: list };
}

export interface EstudianteRow {
  id: string;
  nombre: string;
  activo: boolean;
}
export async function getCurso(id: string): Promise<{
  id: string;
  nombre: string;
  nivel: string | null;
  kit_id: string | null;
  colegio_id: string;
  colegio_nombre: string;
  estudiantes: EstudianteRow[];
} | null> {
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("cursos")
    .select("id,nombre,nivel,kit_id,colegio_id,colegios(nombre)")
    .eq("id", id)
    .maybeSingle();
  if (!c) return null;
  const { data: est } = await supabase
    .from("estudiantes")
    .select("id,nombre,activo")
    .eq("curso_id", id)
    .order("nombre", { ascending: true });
  const col = c.colegios as unknown as { nombre: string } | null;
  return {
    id: c.id as string,
    nombre: c.nombre as string,
    nivel: c.nivel as string | null,
    kit_id: c.kit_id as string | null,
    colegio_id: c.colegio_id as string,
    colegio_nombre: col?.nombre ?? "",
    estudiantes: (est ?? []) as EstudianteRow[],
  };
}
