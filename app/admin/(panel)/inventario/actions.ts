"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface EstadoMovimiento {
  ok: boolean;
  error?: string;
}

export async function registrarMovimiento(
  _prev: EstadoMovimiento | null,
  fd: FormData,
): Promise<EstadoMovimiento> {
  const supabase = await createClient();

  const producto_id = String(fd.get("producto_id") ?? "");
  const tipo = String(fd.get("tipo") ?? "");
  const operacion = String(fd.get("operacion") ?? "sumar"); // solo para ajuste
  const costoRaw = String(fd.get("costo_unitario") ?? "").trim();
  const motivo = String(fd.get("motivo") ?? "").trim();
  let cantidad = Number(String(fd.get("cantidad") ?? "0").replace(",", "."));

  if (!producto_id) return { ok: false, error: "Falta el producto." };
  if (!["compra", "ajuste", "devolucion"].includes(tipo)) {
    return { ok: false, error: "Tipo de movimiento inválido." };
  }
  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    return { ok: false, error: "La cantidad debe ser mayor a 0." };
  }
  if (tipo === "ajuste") {
    if (!motivo) return { ok: false, error: "El ajuste requiere un motivo." };
    if (operacion === "restar") cantidad = -cantidad;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("movimientos_inventario").insert({
    producto_id,
    tipo,
    cantidad,
    costo_unitario: costoRaw ? Number(costoRaw.replace(",", ".")) : null,
    usuario_id: user?.id ?? null,
    motivo: motivo || null,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/admin/inventario/${producto_id}`);
  revalidatePath("/admin/inventario");
  revalidatePath("/catalogo");
  return { ok: true };
}
