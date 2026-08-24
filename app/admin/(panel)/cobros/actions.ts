"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface CobroFila {
  pago_id: string;
  origen: "kit" | "venta";
  fecha: string;
  metodo: string;
  monto: number;
  usuario_id: string | null;
  usuario: string | null;
  colegio: string | null;
  detalle: string | null;
}

export interface PorPersona {
  usuario_id: string | null;
  usuario: string;
  efectivo: number;
  qr: number;
  total: number;
  cobros: number;
}

export interface ResumenCobros {
  filas: CobroFila[];
  efectivo: number;
  qr: number;
  total: number;
  cobros: number;
  porPersona: PorPersona[];
}

export interface Rendicion {
  id: string;
  usuario_id: string | null;
  usuario: string | null;
  desde: string;
  hasta: string;
  efectivo_esperado: number;
  efectivo_contado: number;
  qr_esperado: number;
  notas: string | null;
  creado_en: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Bolivia no tiene horario de verano, así que el desfase es fijo. */
const ZONA = "-04:00";

/** Lo cobrado en el periodo, con el desglose por método y por persona. */
export async function resumenCobros(
  desde: string,
  hasta: string,
  usuarioId?: string,
): Promise<ResumenCobros> {
  await requireAdmin();
  const supabase = await createClient();

  // Ambos extremos anclados a la hora de Bolivia (UTC-4, sin horario de verano).
  // Antes el inferior iba sin zona —Postgres lo leía en UTC— y el superior sí la
  // llevaba: el periodo arrancaba 4 horas antes y un cobro de la noche anterior
  // caía en dos rendiciones a la vez.
  const inicio = new Date(`${desde}T00:00:00${ZONA}`);
  const finDelDia = new Date(`${hasta}T00:00:00${ZONA}`);
  finDelDia.setDate(finDelDia.getDate() + 1);

  let q = supabase
    .from("cobros_personal")
    .select("*")
    .gte("fecha", inicio.toISOString())
    .lt("fecha", finDelDia.toISOString())
    .order("fecha", { ascending: false });
  if (usuarioId) q = q.eq("usuario_id", usuarioId);

  const { data } = await q;
  const filas = ((data ?? []) as unknown as CobroFila[]).map((f) => ({ ...f, monto: Number(f.monto) }));

  const acc = new Map<string, PorPersona>();
  let efectivo = 0;
  let qr = 0;
  for (const f of filas) {
    const esQr = f.metodo === "qr";
    if (esQr) qr += f.monto;
    else efectivo += f.monto;

    const clave = f.usuario_id ?? "—";
    const p = acc.get(clave) ?? {
      usuario_id: f.usuario_id,
      usuario: f.usuario ?? "Sin nombre",
      efectivo: 0,
      qr: 0,
      total: 0,
      cobros: 0,
    };
    if (esQr) p.qr += f.monto;
    else p.efectivo += f.monto;
    p.total += f.monto;
    p.cobros += 1;
    acc.set(clave, p);
  }

  return {
    filas,
    efectivo: r2(efectivo),
    qr: r2(qr),
    total: r2(efectivo + qr),
    cobros: filas.length,
    porPersona: [...acc.values()]
      .map((p) => ({ ...p, efectivo: r2(p.efectivo), qr: r2(p.qr), total: r2(p.total) }))
      .sort((a, b) => b.total - a.total),
  };
}

export async function guardarRendicion(datos: {
  usuarioId?: string;
  desde: string;
  hasta: string;
  efectivoEsperado: number;
  efectivoContado: number;
  qrEsperado: number;
  notas?: string;
}): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("rendiciones").insert({
    usuario_id: datos.usuarioId || null,
    desde: datos.desde,
    hasta: datos.hasta,
    efectivo_esperado: r2(datos.efectivoEsperado),
    efectivo_contado: r2(datos.efectivoContado),
    qr_esperado: r2(datos.qrEsperado),
    notas: datos.notas?.trim() || null,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/cobros");
  return { ok: true };
}

export async function listarRendiciones(): Promise<Rendicion[]> {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("rendiciones")
    .select("*, perfiles(nombre)")
    .order("creado_en", { ascending: false })
    .limit(30);
  return (data ?? []).map((r) => {
    const per = r.perfiles as unknown as { nombre: string | null } | null;
    return {
      id: r.id as string,
      usuario_id: r.usuario_id as string | null,
      usuario: per?.nombre ?? null,
      desde: r.desde as string,
      hasta: r.hasta as string,
      efectivo_esperado: Number(r.efectivo_esperado),
      efectivo_contado: Number(r.efectivo_contado),
      qr_esperado: Number(r.qr_esperado),
      notas: (r.notas as string | null) ?? null,
      creado_en: r.creado_en as string,
    };
  });
}

export async function eliminarRendicion(id: string): Promise<{ ok: boolean }> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("rendiciones").delete().eq("id", id);
  if (!error) revalidatePath("/admin/cobros");
  return { ok: !error };
}
