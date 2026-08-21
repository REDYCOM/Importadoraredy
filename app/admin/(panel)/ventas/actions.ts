"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { buscarProductosVenta, type ProductoVenta } from "@/lib/admin";
import { canalPorTipo, type DatosVenta } from "@/lib/ventas";

/** Buscador de productos para el formulario de venta (código o nombre). */
export async function buscarProductos(termino: string): Promise<ProductoVenta[]> {
  return buscarProductosVenta(termino);
}

export interface ResultadoVenta {
  ok: boolean;
  error?: string;
  faltantes?: { sku: string; pedido: number; stock: number }[];
  ventaId?: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export async function registrarVenta(datos: DatosVenta): Promise<ResultadoVenta> {
  const supabase = await createClient();
  const lineas = datos.lineas.filter((l) => l.productoId && l.cantidad > 0);
  if (lineas.length === 0) return { ok: false, error: "Agrega al menos un producto." };
  if (lineas.some((l) => l.precioUnitario < 0)) return { ok: false, error: "Hay un precio inválido." };

  // Stock y costo actuales de los productos vendidos
  const ids = [...new Set(lineas.map((l) => l.productoId))];
  const { data: refs } = await supabase
    .from("reporte_inventario")
    .select("id,sku,stock,precio_costo")
    .in("id", ids);
  const porId = new Map((refs ?? []).map((r) => [r.id as string, r]));

  // Bloqueo por stock insuficiente (suma cantidades del mismo producto)
  const pedidoPorId = new Map<string, number>();
  for (const l of lineas) pedidoPorId.set(l.productoId, (pedidoPorId.get(l.productoId) ?? 0) + l.cantidad);
  const faltantes: { sku: string; pedido: number; stock: number }[] = [];
  for (const [id, pedido] of pedidoPorId) {
    const ref = porId.get(id);
    if (!ref) return { ok: false, error: "Un producto ya no existe." };
    const stock = Number(ref.stock);
    if (pedido > stock) faltantes.push({ sku: ref.sku as string, pedido, stock });
  }
  if (faltantes.length > 0) return { ok: false, faltantes };

  const total = r2(lineas.reduce((s, l) => s + l.precioUnitario * l.cantidad, 0));
  const { data: { user } } = await supabase.auth.getUser();

  // 1) Cabecera de la venta (al contado -> pagada)
  const { data: venta, error: eVenta } = await supabase
    .from("ventas")
    .insert({
      canal: canalPorTipo(datos.tipoCliente),
      tipo_cliente: datos.tipoCliente,
      usuario_id: user?.id ?? null,
      subtotal: total,
      total,
      estado: "pagada",
    })
    .select("id")
    .single();
  if (eVenta) return { ok: false, error: eVenta.message };
  const ventaId = venta.id as string;

  // 2) Items (congela el costo del momento) + 3) movimientos (descuentan stock)
  const items = lineas.map((l) => ({
    venta_id: ventaId,
    producto_id: l.productoId,
    cantidad: l.cantidad,
    precio_unitario: r2(l.precioUnitario),
    costo_unitario_al_momento: r2(Number(porId.get(l.productoId)!.precio_costo) || 0),
  }));
  const { error: eItems } = await supabase.from("venta_items").insert(items);
  if (eItems) return { ok: false, error: eItems.message, ventaId };

  const movimientos = lineas.map((l) => ({
    producto_id: l.productoId,
    tipo: "venta" as const,
    cantidad: -l.cantidad, // negativo = salida
    costo_unitario: r2(Number(porId.get(l.productoId)!.precio_costo) || 0),
    referencia_id: ventaId,
    usuario_id: user?.id ?? null,
    motivo: "Venta",
  }));
  const { error: eMov } = await supabase.from("movimientos_inventario").insert(movimientos);
  if (eMov) return { ok: false, error: eMov.message, ventaId };

  // 4) Pago al contado
  await supabase.from("pagos").insert({ venta_id: ventaId, monto: total, metodo: datos.metodo || "contado" });

  revalidatePath("/admin/ventas");
  revalidatePath("/admin/inventario");
  revalidatePath("/catalogo");
  return { ok: true, ventaId };
}

export async function anularVenta(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: venta } = await supabase.from("ventas").select("id,estado").eq("id", id).maybeSingle();
  if (!venta) return { ok: false, error: "La venta no existe." };
  if (venta.estado === "anulada") return { ok: false, error: "La venta ya está anulada." };

  const { data: items } = await supabase
    .from("venta_items")
    .select("producto_id,cantidad,costo_unitario_al_momento")
    .eq("venta_id", id);
  if (!items || items.length === 0) return { ok: false, error: "La venta no tiene productos." };

  const { data: { user } } = await supabase.auth.getUser();
  // Devuelve el stock: movimientos 'devolucion' (cantidad positiva = entra).
  const devoluciones = items.map((it) => ({
    producto_id: it.producto_id as string,
    tipo: "devolucion" as const,
    cantidad: Number(it.cantidad),
    costo_unitario: Number(it.costo_unitario_al_momento),
    referencia_id: id,
    usuario_id: user?.id ?? null,
    motivo: "Anulación de venta",
  }));
  const { error: eMov } = await supabase.from("movimientos_inventario").insert(devoluciones);
  if (eMov) return { ok: false, error: eMov.message };

  const { error: eUpd } = await supabase.from("ventas").update({ estado: "anulada" }).eq("id", id);
  if (eUpd) return { ok: false, error: eUpd.message };

  revalidatePath("/admin/ventas");
  revalidatePath(`/admin/ventas/${id}`);
  revalidatePath("/admin/inventario");
  revalidatePath("/catalogo");
  return { ok: true };
}
