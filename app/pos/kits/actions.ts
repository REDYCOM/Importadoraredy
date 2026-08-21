"use server";

import { createClient } from "@/lib/supabase/server";

const r2 = (n: number) => Math.round(n * 100) / 100;

export interface CursoPos { id: string; nombre: string; nivel: string | null }
export interface ColegioPos { id: string; nombre: string; cursos: CursoPos[] }

export async function arbolColegios(): Promise<ColegioPos[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("colegios")
    .select("id,nombre,cursos(id,nombre,nivel,orden)")
    .eq("activo", true)
    .order("nombre");
  return (data ?? []).map((c) => {
    const cursos = ((c.cursos as unknown as CursoPos[] & { orden?: number }[]) ?? [])
      .slice()
      .sort((a, b) => (((a as { orden?: number }).orden ?? 0) - ((b as { orden?: number }).orden ?? 0)));
    return { id: c.id as string, nombre: c.nombre as string, cursos: cursos.map((x) => ({ id: x.id, nombre: x.nombre, nivel: x.nivel })) };
  });
}

export interface EstudianteEstado {
  id: string;
  nombre: string;
  iniciado: boolean;
  entregado: boolean;
  saldo: number;
}

export async function estudiantesCurso(cursoId: string): Promise<EstudianteEstado[]> {
  const supabase = await createClient();
  const { data: ests } = await supabase.from("estudiantes").select("id,nombre").eq("curso_id", cursoId).order("nombre");
  const lista = (ests ?? []) as { id: string; nombre: string }[];
  if (lista.length === 0) return [];
  const ids = lista.map((e) => e.id);
  const { data: eks } = await supabase
    .from("estudiante_kits")
    .select("id,estudiante_id,total_congelado,entregado")
    .in("estudiante_id", ids);
  const ekList = (eks ?? []) as { id: string; estudiante_id: string; total_congelado: number | null; entregado: boolean }[];
  const ekIds = ekList.map((e) => e.id);
  const { data: items } = ekIds.length ? await supabase.from("estudiante_kit_items").select("estudiante_kit_id,precio,cantidad,incluido").in("estudiante_kit_id", ekIds) : { data: [] };
  const { data: pagos } = ekIds.length ? await supabase.from("pagos_kit").select("estudiante_kit_id,monto").in("estudiante_kit_id", ekIds) : { data: [] };
  const totalDe = new Map<string, number>();
  for (const it of (items ?? []) as { estudiante_kit_id: string; precio: number; cantidad: number; incluido: boolean }[]) {
    if (it.incluido) totalDe.set(it.estudiante_kit_id, (totalDe.get(it.estudiante_kit_id) ?? 0) + Number(it.precio) * Number(it.cantidad));
  }
  const pagDe = new Map<string, number>();
  for (const p of (pagos ?? []) as { estudiante_kit_id: string; monto: number }[]) {
    pagDe.set(p.estudiante_kit_id, (pagDe.get(p.estudiante_kit_id) ?? 0) + Number(p.monto));
  }
  const ekPorEst = new Map(ekList.map((e) => [e.estudiante_id, e]));
  return lista.map((e) => {
    const ek = ekPorEst.get(e.id);
    if (!ek) return { id: e.id, nombre: e.nombre, iniciado: false, entregado: false, saldo: 0 };
    const total = ek.total_congelado != null ? Number(ek.total_congelado) : totalDe.get(ek.id) ?? 0;
    const pagado = pagDe.get(ek.id) ?? 0;
    return { id: e.id, nombre: e.nombre, iniciado: true, entregado: ek.entregado, saldo: r2(total - pagado) };
  });
}

export interface CobroItem { id: string; nombre: string; precio: number; cantidad: number; incluido: boolean }
export interface CobroPago { id: string; monto: number; metodo: string | null; creado_en: string }
export interface Cobro {
  ekId: string;
  estudiante: string;
  kitNombre: string | null;
  congelado: boolean;
  total: number;
  pagado: number;
  saldo: number;
  armado: boolean;
  entregado: boolean;
  observacion: string;
  items: CobroItem[];
  pagos: CobroPago[];
}

async function ensureCobro(supabase: Awaited<ReturnType<typeof createClient>>, estudianteId: string): Promise<string> {
  const { data: ek } = await supabase.from("estudiante_kits").select("id").eq("estudiante_id", estudianteId).maybeSingle();
  if (ek) return ek.id as string;
  const { data: est } = await supabase.from("estudiantes").select("curso_id,cursos(kit_id)").eq("id", estudianteId).maybeSingle();
  const kitId = (est?.cursos as unknown as { kit_id: string | null } | null)?.kit_id ?? null;
  const { data: nuevo } = await supabase.from("estudiante_kits").insert({ estudiante_id: estudianteId, kit_id: kitId }).select("id").single();
  const ekId = nuevo!.id as string;
  if (kitId) {
    const { data: kitems } = await supabase.from("kit_items").select("producto_id,cantidad,precio,productos(nombre)").eq("kit_id", kitId);
    const items = (kitems ?? []).map((k) => ({
      estudiante_kit_id: ekId,
      producto_id: k.producto_id,
      nombre: (k.productos as unknown as { nombre: string } | null)?.nombre ?? "Material",
      precio: k.precio,
      cantidad: k.cantidad,
      incluido: true,
    }));
    if (items.length) await supabase.from("estudiante_kit_items").insert(items);
  }
  return ekId;
}

export async function getCobro(estudianteId: string): Promise<Cobro> {
  const supabase = await createClient();
  const ekId = await ensureCobro(supabase, estudianteId);
  const { data: ek } = await supabase
    .from("estudiante_kits")
    .select("id,total_congelado,armado,entregado,observacion,kits(nombre),estudiantes(nombre)")
    .eq("id", ekId)
    .single();
  const { data: items } = await supabase.from("estudiante_kit_items").select("id,nombre,precio,cantidad,incluido").eq("estudiante_kit_id", ekId).order("nombre");
  const { data: pagos } = await supabase.from("pagos_kit").select("id,monto,metodo,creado_en").eq("estudiante_kit_id", ekId).order("creado_en", { ascending: false });
  const its = (items ?? []).map((it) => ({ id: it.id as string, nombre: it.nombre as string, precio: Number(it.precio), cantidad: Number(it.cantidad), incluido: it.incluido as boolean }));
  const pgs = (pagos ?? []).map((p) => ({ id: p.id as string, monto: Number(p.monto), metodo: p.metodo as string | null, creado_en: p.creado_en as string }));
  const congelado = ek!.total_congelado != null;
  const total = congelado ? Number(ek!.total_congelado) : its.filter((i) => i.incluido).reduce((s, i) => s + i.precio * i.cantidad, 0);
  const pagado = pgs.reduce((s, p) => s + p.monto, 0);
  return {
    ekId,
    estudiante: (ek!.estudiantes as unknown as { nombre: string } | null)?.nombre ?? "",
    kitNombre: (ek!.kits as unknown as { nombre: string } | null)?.nombre ?? null,
    congelado,
    total: r2(total),
    pagado: r2(pagado),
    saldo: r2(total - pagado),
    armado: ek!.armado as boolean,
    entregado: ek!.entregado as boolean,
    observacion: (ek!.observacion as string) ?? "",
    items: its,
    pagos: pgs,
  };
}

export async function toggleMaterial(itemId: string, incluido: boolean): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.from("estudiante_kit_items").update({ incluido }).eq("id", itemId);
  return { ok: !error };
}

export async function registrarAbono(ekId: string, monto: number, metodo: string): Promise<{ ok: boolean; error?: string }> {
  if (!(monto > 0)) return { ok: false, error: "Ingresa un monto válido." };
  const supabase = await createClient();
  // Inserta el abono + (si efectivo y caja abierta) lo suma a la caja + congela al completar.
  const { error } = await supabase.rpc("registrar_abono_kit", { p_ek_id: ekId, p_monto: r2(monto), p_metodo: metodo });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function eliminarAbono(pagoId: string): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.from("pagos_kit").delete().eq("id", pagoId);
  return { ok: !error };
}

export async function marcarEstado(ekId: string, campo: "armado" | "entregado", valor: boolean): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  if (campo === "entregado") {
    if (valor) {
      // Entregar: valida stock, crea la venta (ganancia real) y descuenta stock.
      const { error } = await supabase.rpc("entregar_kit", { p_ek_id: ekId });
      if (error) {
        if (error.message.includes("STOCK_INSUFICIENTE")) return { ok: false, error: "No hay stock suficiente de algún material para entregar." };
        if (error.message.includes("SIN_MATERIALES")) return { ok: false, error: "No hay materiales marcados en este kit." };
        return { ok: false, error: error.message };
      }
      return { ok: true };
    }
    // Deshacer entrega: repone stock y anula la venta.
    const { error } = await supabase.rpc("desentregar_kit", { p_ek_id: ekId });
    return { ok: !error, error: error?.message };
  }
  const { error } = await supabase.from("estudiante_kits").update({ armado: valor }).eq("id", ekId);
  return { ok: !error, error: error?.message };
}

export async function guardarObservacion(ekId: string, obs: string): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.from("estudiante_kits").update({ observacion: obs }).eq("id", ekId);
  return { ok: !error };
}
