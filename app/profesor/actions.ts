"use server";

import { requireProfesor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  ColegioAsignado,
  CobroProfesor,
  FilaEstado,
  FiltrosResumen,
  ProductoSuelto,
  Resumen,
} from "./tipos";
import { POR_PAGINA } from "./tipos";
import {
  getCobro,
  guardarObservacion,
  marcarEstado,
  registrarAbono,
  eliminarAbono,
  toggleMaterial,
} from "../pos/kits/actions";


/**
 * Los colegios que el profesor tiene asignados, con sus cursos. Todo el panel
 * parte de aquí: nunca se consulta un colegio que no esté en esta lista.
 */
export async function misColegios(): Promise<ColegioAsignado[]> {
  await requireProfesor();
  const supabase = await createClient();

  const { data: asignados } = await supabase.from("profesor_colegios").select("colegio_id");
  const ids = (asignados ?? []).map((a) => a.colegio_id as string);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from("colegios")
    .select("id,nombre,cursos(id,nombre,nivel,orden,estudiantes(count))")
    .in("id", ids)
    .order("nombre");

  return (data ?? []).map((c) => {
    const cursos = ((c.cursos ?? []) as Record<string, unknown>[])
      .map((cu) => ({
        id: cu.id as string,
        nombre: cu.nombre as string,
        nivel: (cu.nivel as string | null) ?? null,
        orden: (cu.orden as number | null) ?? 0,
        estudiantes: (cu.estudiantes as { count: number }[] | undefined)?.[0]?.count ?? 0,
      }))
      .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre))
      .map(({ orden: _orden, ...resto }) => resto);
    return { id: c.id as string, nombre: c.nombre as string, cursos };
  });
}

/** Falla si el estudiante no pertenece a un colegio asignado al profesor. */
async function exigirEstudianteVisible(estudianteId: string): Promise<void> {
  await requireProfesor();
  const supabase = await createClient();
  // La vista ya está recortada por colegio: si no aparece, no es suyo.
  const { data } = await supabase
    .from("kits_estado_estudiante")
    .select("estudiante_id")
    .eq("estudiante_id", estudianteId)
    .maybeSingle();
  if (!data) throw new Error("Ese estudiante no pertenece a tus colegios.");
}

/** Resumen paginado del colegio, con filtros. Los totales van sobre todo el filtro. */
export async function resumenEstudiantes(f: FiltrosResumen): Promise<Resumen> {
  await requireProfesor();
  const supabase = await createClient();
  const pagina = Math.max(1, f.pagina ?? 1);

  // Los filtros comunes se arman de cero en cada consulta: el constructor de
  // Supabase no deja reutilizar un select ya aplicado.
  function base(columnas: string, soloContar = false) {
    let q = supabase
      .from("kits_estado_estudiante")
      .select(columnas, soloContar ? { count: "exact", head: true } : { count: "exact" })
      .eq("colegio_id", f.colegioId);
    if (f.cursoId) q = q.eq("curso_id", f.cursoId);
    if (f.nivel) q = q.eq("nivel", f.nivel);
    const t = (f.buscar ?? "").trim().replace(/[%,]/g, "");
    if (t) q = q.ilike("estudiante", `%${t}%`);
    return q;
  }

  const desde = (pagina - 1) * POR_PAGINA;
  let consulta = base("*")
    .order("curso_orden", { ascending: true })
    .order("estudiante", { ascending: true })
    .range(desde, desde + POR_PAGINA - 1);
  if (f.estado) consulta = consulta.eq("estado", f.estado);

  const { data, count } = await consulta;

  // Los tres indicadores se cuentan aparte, sin traer filas.
  const [{ count: estudiantes }, { count: pagados }, { count: entregados }] = await Promise.all([
    base("estudiante_id", true),
    base("estudiante_id", true).eq("estado", "pagado"),
    base("estudiante_id", true).eq("entregado", true),
  ]);

  return {
    filas: (data ?? []) as unknown as FilaEstado[],
    totalFilas: count ?? 0,
    estudiantes: estudiantes ?? 0,
    pagados: pagados ?? 0,
    entregados: entregados ?? 0,
  };
}

/**
 * Todos los estudiantes de un curso de una vez. El panel navega con ← → sobre
 * esta lista sin volver al servidor.
 */
export async function listaCurso(cursoId: string): Promise<FilaEstado[]> {
  await requireProfesor();
  const supabase = await createClient();
  const { data } = await supabase
    .from("kits_estado_estudiante")
    .select("*")
    .eq("curso_id", cursoId)
    .order("estudiante", { ascending: true });
  return (data ?? []) as FilaEstado[];
}

/* ── Acciones sobre un estudiante ──────────────────────────────────────────
   Reutilizan la lógica de cobro del POS; aquí solo se agrega la comprobación
   de que el estudiante sea de un colegio del profesor.                      */

const VACIO = { ekId: "", kitNombre: null, congelado: false, total: 0, pagado: 0, saldo: 0, armado: false, entregado: false, observacion: "", pagos: [] };

/**
 * Lee el cobro SIN crearlo. Hojear el curso con las flechas no debe registrar a
 * nadie: mientras el profesor no actúe, el estudiante sigue "no registrado".
 */
export async function cobroDe(estudianteId: string): Promise<CobroProfesor> {
  await exigirEstudianteVisible(estudianteId);
  const supabase = await createClient();

  const { data: ek } = await supabase
    .from("estudiante_kits")
    .select("id")
    .eq("estudiante_id", estudianteId)
    .maybeSingle();
  if (ek) return { registrado: true, ...(await getCobro(estudianteId)) };

  // Vista previa: los materiales que le tocarían según el kit de su curso.
  const { data: est } = await supabase
    .from("estudiantes")
    .select("nombre,cursos(kit_id,kits(nombre))")
    .eq("id", estudianteId)
    .maybeSingle();
  const curso = est?.cursos as unknown as { kit_id: string | null; kits: { nombre: string } | null } | null;
  const kitId = curso?.kit_id ?? null;

  const { data: kitems } = kitId
    ? await supabase.from("kit_items").select("id,precio,cantidad,productos(nombre)").eq("kit_id", kitId)
    : { data: [] };

  const items = (kitems ?? []).map((k) => ({
    id: k.id as string,
    nombre: (k.productos as unknown as { nombre: string } | null)?.nombre ?? "Material",
    precio: Number(k.precio),
    cantidad: Number(k.cantidad),
    incluido: true,
  }));

  return {
    ...VACIO,
    registrado: false,
    estudiante: (est?.nombre as string) ?? "",
    kitNombre: curso?.kits?.nombre ?? null,
    total: Math.round(items.reduce((s, i) => s + i.precio * i.cantidad, 0) * 100) / 100,
    items,
  };
}

/** Abre el cobro de verdad (copia los materiales del kit) y devuelve el real. */
export async function iniciarCobro(estudianteId: string): Promise<CobroProfesor> {
  await exigirEstudianteVisible(estudianteId);
  return { registrado: true, ...(await getCobro(estudianteId)) };
}

export async function materialProfesor(estudianteId: string, itemId: string, incluido: boolean) {
  await exigirEstudianteVisible(estudianteId);
  return toggleMaterial(itemId, incluido);
}

export async function abonoProfesor(estudianteId: string, ekId: string, monto: number, metodo: string) {
  await exigirEstudianteVisible(estudianteId);
  return registrarAbono(ekId, monto, metodo);
}

export async function quitarAbonoProfesor(estudianteId: string, pagoId: string) {
  await exigirEstudianteVisible(estudianteId);
  return eliminarAbono(pagoId);
}

/**
 * El profesor solo marca la ENTREGA. El armado es trabajo de bodega y lo
 * registra el administrador desde su panel.
 */
export async function entregaProfesor(estudianteId: string, ekId: string, valor: boolean) {
  await exigirEstudianteVisible(estudianteId);
  return marcarEstado(ekId, "entregado", valor);
}

export async function observacionProfesor(estudianteId: string, ekId: string, obs: string) {
  await exigirEstudianteVisible(estudianteId);
  return guardarObservacion(ekId, obs);
}

/* ── Venta suelta del inventario ───────────────────────────────────────────
   Aparte del kit: si el padre compra un material extra, paga PRECIO PÚBLICO.
   El precio escolar es un beneficio del kit y no se aplica aquí.            */

export async function buscarProductoSuelto(termino: string): Promise<ProductoSuelto[]> {
  await requireProfesor();
  const t = termino.trim();
  if (t.length < 1) return [];
  const supabase = await createClient();
  const esc = t.replace(/[%,]/g, "");
  const { data } = await supabase
    .from("pos_productos")
    .select("id,sku,nombre,stock,precio_venta,imagen_url,ubicacion")
    .or(`sku.ilike.%${esc}%,nombre.ilike.%${esc}%`)
    .order("sku", { ascending: true })
    .limit(12);
  return (data ?? []) as ProductoSuelto[];
}

export async function venderSuelto(
  lineas: { producto_id: string; cantidad: number; precio_unitario: number }[],
  metodo: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireProfesor();
  if (lineas.length === 0) return { ok: false, error: "Agrega al menos un producto." };

  const supabase = await createClient();
  // tipo_cliente 'publico' → canal 'menor' → precio normal al público.
  const { error } = await supabase.rpc("registrar_venta", {
    p_tipo_cliente: "publico",
    p_metodo: metodo,
    p_descuento: 0,
    p_items: lineas,
  });
  if (error) {
    if (error.message.includes("STOCK_INSUFICIENTE")) {
      return { ok: false, error: "No hay stock suficiente para esa cantidad." };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
