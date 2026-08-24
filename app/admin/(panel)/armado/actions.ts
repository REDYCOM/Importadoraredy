"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface KitPendiente {
  ekId: string;
  estudiante: string;
  curso: string;
  colegio: string;
  total: number;
  pagado: number;
  saldo: number;
  armado: boolean;
  entregado: boolean;
  materiales: { nombre: string; cantidad: number }[];
}

export interface MaterialAgregado {
  nombre: string;
  cantidad: number;
  kits: number;
  ubicacion: string | null;
}

export interface DatosArmado {
  kits: KitPendiente[];
  preparar: MaterialAgregado[];
}

export interface FiltrosArmado {
  colegioId?: string;
  cursoId?: string;
  /** true = solo los que ya pagaron completo. */
  soloPagados?: boolean;
  incluirArmados?: boolean;
}

/**
 * Kits por armar y, sobre todo, el total de cada material que hay que preparar
 * en bodega. Sin ese agregado habría que ir sumando estudiante por estudiante.
 */
export async function paraArmar(f: FiltrosArmado): Promise<DatosArmado> {
  await requireAdmin();
  const supabase = await createClient();

  let q = supabase
    .from("kits_estado_estudiante")
    .select("estudiante_kit_id,estudiante,curso,curso_orden,colegio,total,pagado,saldo,armado,entregado,estado")
    .not("estudiante_kit_id", "is", null)
    .eq("entregado", false);
  if (f.colegioId) q = q.eq("colegio_id", f.colegioId);
  if (f.cursoId) q = q.eq("curso_id", f.cursoId);
  if (f.soloPagados) q = q.eq("estado", "pagado");
  if (!f.incluirArmados) q = q.eq("armado", false);

  const { data } = await q.order("curso_orden").order("estudiante");
  const filas = (data ?? []) as unknown as {
    estudiante_kit_id: string;
    estudiante: string;
    curso: string;
    colegio: string;
    total: number;
    pagado: number;
    saldo: number;
    armado: boolean;
    entregado: boolean;
  }[];
  if (filas.length === 0) return { kits: [], preparar: [] };

  const ids = filas.map((f2) => f2.estudiante_kit_id);
  const { data: items } = await supabase
    .from("estudiante_kit_items")
    .select("estudiante_kit_id,nombre,cantidad,incluido,productos(ubicacion)")
    .in("estudiante_kit_id", ids)
    .eq("incluido", true);

  const porKit = new Map<string, { nombre: string; cantidad: number }[]>();
  const agregado = new Map<string, MaterialAgregado>();
  for (const it of (items ?? []) as unknown as {
    estudiante_kit_id: string;
    nombre: string;
    cantidad: number;
    productos: { ubicacion: string | null } | null;
  }[]) {
    const cantidad = Number(it.cantidad);
    const lista = porKit.get(it.estudiante_kit_id) ?? [];
    lista.push({ nombre: it.nombre, cantidad });
    porKit.set(it.estudiante_kit_id, lista);

    const a = agregado.get(it.nombre) ?? {
      nombre: it.nombre,
      cantidad: 0,
      kits: 0,
      ubicacion: it.productos?.ubicacion ?? null,
    };
    a.cantidad += cantidad;
    a.kits += 1;
    // La primera fila puede haber perdido su producto (on delete set null);
    // se completa con la de cualquier otra que sí lo tenga.
    if (!a.ubicacion && it.productos?.ubicacion) a.ubicacion = it.productos.ubicacion;
    agregado.set(it.nombre, a);
  }

  return {
    kits: filas.map((r) => ({
      ekId: r.estudiante_kit_id,
      estudiante: r.estudiante,
      curso: r.curso,
      colegio: r.colegio,
      total: Number(r.total),
      pagado: Number(r.pagado),
      saldo: Number(r.saldo),
      armado: r.armado,
      entregado: r.entregado,
      materiales: (porKit.get(r.estudiante_kit_id) ?? []).sort((a, b) => a.nombre.localeCompare(b.nombre)),
    })),
    preparar: [...agregado.values()].sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre)),
  };
}

/** Marca (o desmarca) como armados varios kits de una vez. */
export async function marcarArmados(ekIds: string[], valor: boolean): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (ekIds.length === 0) return { ok: false, error: "No hay kits seleccionados." };
  const supabase = await createClient();
  const { error } = await supabase.from("estudiante_kits").update({ armado: valor }).in("id", ekIds);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/armado");
  return { ok: true };
}
