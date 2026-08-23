"use server";

import { createClient } from "@/lib/supabase/server";
import type { TipoClienteVenta } from "@/lib/ventas";
import type { Especificaciones } from "@/lib/types";

export interface ProductoPos {
  id: string;
  sku: string;
  nombre: string;
  stock: number;
  precio_venta: number;
  precio_mayor: number | null;
  precio_escolar: number | null;
  descripcion: string | null;
  especificaciones: Especificaciones | null;
  encapsulado: string | null;
  datasheet_url: string | null;
  imagen_url: string | null;
  ubicacion: string | null;
}

export interface ItemVenta {
  producto_id: string;
  cantidad: number;
  precio_unitario: number;
}

export interface ResultadoVentaPos {
  ok: boolean;
  error?: string;
  sinStock?: boolean;
  ventaId?: string;
}

/** Busca productos activos (con imagen y stock) para el POS. */
export async function buscarProductosPos(termino: string): Promise<ProductoPos[]> {
  const t = termino.trim();
  if (t.length < 1) return [];
  const supabase = await createClient();
  const esc = t.replace(/[%,]/g, "");
  const { data } = await supabase
    .from("pos_productos")
    .select("id,sku,nombre,stock,precio_venta,precio_mayor,precio_escolar,descripcion,especificaciones,encapsulado,datasheet_url,imagen_url,ubicacion")
    .or(`sku.ilike.%${esc}%,nombre.ilike.%${esc}%`)
    .order("sku", { ascending: true })
    .limit(12);
  return (data ?? []) as ProductoPos[];
}

/** Registra la venta de forma atómica (valida stock, congela costo, descuenta stock). */
export async function registrarVentaPos(
  tipoCliente: TipoClienteVenta,
  metodo: string,
  descuento: number,
  items: ItemVenta[],
): Promise<ResultadoVentaPos> {
  if (items.length === 0) return { ok: false, error: "La venta no tiene productos." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("registrar_venta", {
    p_tipo_cliente: tipoCliente,
    p_metodo: metodo,
    p_descuento: descuento > 0 ? descuento : 0,
    p_items: items,
  });
  if (error) {
    if (error.message.includes("STOCK_INSUFICIENTE"))
      return { ok: false, sinStock: true, error: "Un producto se quedó sin stock. Revisa las cantidades." };
    return { ok: false, error: error.message };
  }
  return { ok: true, ventaId: data as string };
}

// ---------------------------------------------------------------------------
// Devoluciones
// ---------------------------------------------------------------------------
export interface VentaPos {
  id: string;
  creado_en: string;
  tipo_cliente: TipoClienteVenta;
  estado: string;
  total: number;
  num_items: number;
}
export interface VentaItemPos {
  id: string;
  producto_id: string;
  sku: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
}

export async function ventasRecientesPos(): Promise<VentaPos[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("pos_ventas")
    .select("id,creado_en,tipo_cliente,estado,total,num_items")
    .order("creado_en", { ascending: false })
    .limit(40);
  return (data ?? []) as VentaPos[];
}

export async function itemsDeVentaPos(ventaId: string): Promise<VentaItemPos[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("pos_venta_items")
    .select("id,producto_id,sku,nombre,cantidad,precio_unitario")
    .eq("venta_id", ventaId);
  return (data ?? []) as VentaItemPos[];
}

export async function devolverItemsPos(
  ventaId: string,
  items: { producto_id: string; cantidad: number }[],
): Promise<{ ok: boolean; error?: string }> {
  const limpio = items.filter((i) => i.cantidad > 0);
  if (limpio.length === 0) return { ok: false, error: "Indica al menos un producto a devolver." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("devolver_items", { p_venta_id: ventaId, p_items: limpio });
  if (error) {
    if (error.message.includes("DEVOLUCION_EXCEDE")) return { ok: false, error: "No puedes devolver más de lo vendido." };
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Caja / arqueo
// ---------------------------------------------------------------------------
export interface CajaMov {
  id: string;
  tipo: "entrada" | "salida";
  monto: number;
  motivo: string | null;
  creado_en: string;
}
export interface CajaAbierta {
  id: string;
  monto_inicial: number;
  abierta_en: string;
  movimientos: CajaMov[];
  entradas: number;
  salidas: number;
  esperado: number;
}

/** Solo el id de la caja abierta del vendedor (para los guardias). null si no hay. */
export async function cajaAbiertaId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("cajas").select("id").eq("estado", "abierta").maybeSingle();
  return (data?.id as string) ?? null;
}

export async function getCajaAbierta(): Promise<CajaAbierta | null> {
  const supabase = await createClient();
  const { data: caja } = await supabase
    .from("cajas")
    .select("id,monto_inicial,abierta_en")
    .eq("estado", "abierta")
    .maybeSingle();
  if (!caja) return null;
  const { data: movs } = await supabase
    .from("caja_movimientos")
    .select("id,tipo,monto,motivo,creado_en")
    .eq("caja_id", caja.id)
    .order("creado_en", { ascending: false });
  const lista = (movs ?? []).map((m) => ({ ...m, monto: Number(m.monto) })) as CajaMov[];
  const entradas = lista.filter((m) => m.tipo === "entrada").reduce((s, m) => s + m.monto, 0);
  const salidas = lista.filter((m) => m.tipo === "salida").reduce((s, m) => s + m.monto, 0);
  const inicial = Number(caja.monto_inicial);
  return { id: caja.id as string, monto_inicial: inicial, abierta_en: caja.abierta_en as string, movimientos: lista, entradas, salidas, esperado: inicial + entradas - salidas };
}

export async function abrirCajaPos(monto: number): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("abrir_caja", { p_monto: monto > 0 ? monto : 0 });
  if (error) {
    if (error.message.includes("CAJA_YA_ABIERTA")) return { ok: false, error: "Ya tienes una caja abierta." };
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function movimientoCajaPos(tipo: "entrada" | "salida", monto: number, motivo: string): Promise<{ ok: boolean; error?: string }> {
  if (!(monto > 0)) return { ok: false, error: "Ingresa un monto válido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("movimiento_caja", { p_tipo: tipo, p_monto: monto, p_motivo: motivo });
  if (error) {
    if (error.message.includes("SIN_CAJA_ABIERTA")) return { ok: false, error: "No tienes una caja abierta." };
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function cerrarCajaPos(montoContado: number): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cerrar_caja", { p_monto_contado: montoContado >= 0 ? montoContado : 0 });
  if (error) {
    if (error.message.includes("SIN_CAJA_ABIERTA")) return { ok: false, error: "No tienes una caja abierta." };
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
