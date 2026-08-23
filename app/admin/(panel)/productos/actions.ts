"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { textoAEspecificaciones } from "@/lib/especificaciones";

export interface EstadoProducto {
  ok: boolean;
  error?: string;
}

function num(fd: FormData, k: string): number {
  const n = Number(String(fd.get(k) ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
function numOrNull(fd: FormData, k: string): number | null {
  const raw = String(fd.get(k) ?? "").trim();
  if (raw === "") return null;
  const n = Number(raw.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
function texto(fd: FormData, k: string): string {
  return String(fd.get(k) ?? "").trim();
}
function bool(fd: FormData, k: string): boolean {
  return fd.get(k) === "on" || fd.get(k) === "true";
}

function camposComunes(fd: FormData) {
  return {
    sku: texto(fd, "sku"),
    nombre: texto(fd, "nombre"),
    descripcion: texto(fd, "descripcion") || null,
    categoria_id: texto(fd, "categoria_id") || null,
    precio_costo: num(fd, "precio_costo"),
    precio_venta: num(fd, "precio_venta"),
    precio_mayor: numOrNull(fd, "precio_mayor"),
    precio_escolar: numOrNull(fd, "precio_escolar"),
    stock_minimo: num(fd, "stock_minimo"),
    peso_gramos: numOrNull(fd, "peso_gramos"),
    ubicacion: texto(fd, "ubicacion") || null,
    margen: (["A", "B", "C"].includes(texto(fd, "margen")) ? texto(fd, "margen") : "B") as "A" | "B" | "C",
    encapsulado: texto(fd, "encapsulado") || null,
    datasheet_url: texto(fd, "datasheet_url") || null,
    unidad_de_venta: texto(fd, "unidad_de_venta") || "unidad",
    especificaciones: textoAEspecificaciones(texto(fd, "especificaciones")),
    visible_en_web: bool(fd, "visible_en_web"),
    destacado: bool(fd, "destacado"),
  };
}

function mensajeError(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Ya existe un producto con ese código (SKU).";
  return error.message;
}

export async function crearProducto(
  _prev: EstadoProducto | null,
  fd: FormData,
): Promise<EstadoProducto> {
  const supabase = await createClient();
  const campos = camposComunes(fd);
  if (!campos.sku || !campos.nombre) return { ok: false, error: "SKU y nombre son obligatorios." };

  const { data, error } = await supabase
    .from("productos")
    .insert({ ...campos, activo: true })
    .select("id")
    .single();
  if (error) return { ok: false, error: mensajeError(error) };

  const stockInicial = num(fd, "stock_inicial");
  if (stockInicial > 0) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    await supabase.from("movimientos_inventario").insert({
      producto_id: data.id,
      tipo: "ajuste",
      cantidad: stockInicial,
      costo_unitario: campos.precio_costo,
      usuario_id: user?.id ?? null,
      motivo: "Stock inicial",
    });
  }

  revalidatePath("/admin/productos");
  redirect("/admin/productos");
}

export async function actualizarProducto(
  _prev: EstadoProducto | null,
  fd: FormData,
): Promise<EstadoProducto> {
  const supabase = await createClient();
  const id = texto(fd, "id");
  if (!id) return { ok: false, error: "Falta el identificador del producto." };
  const campos = camposComunes(fd);
  if (!campos.sku || !campos.nombre) return { ok: false, error: "SKU y nombre son obligatorios." };

  const { error } = await supabase.from("productos").update(campos).eq("id", id);
  if (error) return { ok: false, error: mensajeError(error) };

  revalidatePath("/admin/productos");
  revalidatePath(`/admin/productos/${id}`);
  redirect("/admin/productos");
}

// Los toggles NO revalidan la lista (evita que "salte"); la UI es optimista.
// Se revalida el catálogo público para que el cambio se refleje ahí.
export async function alternarActivo(id: string, activo: boolean): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.from("productos").update({ activo }).eq("id", id);
  if (!error) revalidatePath("/catalogo");
  return { ok: !error };
}

export async function alternarVisible(id: string, visible: boolean): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.from("productos").update({ visible_en_web: visible }).eq("id", id);
  if (!error) revalidatePath("/catalogo");
  return { ok: !error };
}
