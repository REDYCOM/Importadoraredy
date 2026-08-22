"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export interface Vendedor {
  id: string;
  nombre: string | null;
  email: string;
  activo: boolean;
}

export interface EstadoVendedor {
  ok: boolean;
  error?: string;
  creado?: string;
}

export async function crearVendedor(
  _prev: EstadoVendedor | null,
  fd: FormData,
): Promise<EstadoVendedor> {
  await requireAdmin();
  const nombre = String(fd.get("nombre") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");

  if (!email || !password) return { ok: false, error: "Correo y contraseña son obligatorios." };
  if (password.length < 6) return { ok: false, error: "La contraseña debe tener al menos 6 caracteres." };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nombre },
  });
  if (error || !data.user) {
    const msg = (error?.message ?? "").toLowerCase();
    if (msg.includes("registered") || msg.includes("already")) return { ok: false, error: "Ese correo ya tiene una cuenta." };
    return { ok: false, error: error?.message ?? "No se pudo crear la cuenta." };
  }

  const { error: ePerfil } = await admin
    .from("perfiles")
    .insert({ id: data.user.id, nombre: nombre || null, rol: "vendedor", activo: true });
  if (ePerfil) {
    await admin.auth.admin.deleteUser(data.user.id); // revierte el usuario si falla el perfil
    return { ok: false, error: ePerfil.message };
  }

  revalidatePath("/admin/vendedores");
  return { ok: true, creado: nombre || email };
}

export async function listarVendedores(): Promise<Vendedor[]> {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: perfiles } = await admin
    .from("perfiles")
    .select("id,nombre,activo,creado_en")
    .eq("rol", "vendedor")
    .order("creado_en", { ascending: false });

  // listUsers pagina de a 50 por defecto: sin recorrer las páginas, los
  // vendedores más antiguos se quedarían sin correo a medida que se acumulan.
  const emailPorId = new Map<string, string>();
  for (let pagina = 1; pagina <= 20; pagina++) {
    const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 });
    const lote = data?.users ?? [];
    for (const u of lote) emailPorId.set(u.id, u.email ?? "");
    if (error || lote.length < 200) break;
  }

  return (perfiles ?? []).map((p) => ({
    id: p.id as string,
    nombre: p.nombre as string | null,
    email: emailPorId.get(p.id as string) ?? "",
    activo: p.activo as boolean,
  }));
}

/**
 * Asigna una contraseña nueva a un vendedor que olvidó la suya. Lo hace el
 * admin: los vendedores suelen no tener un correo real donde recibir un enlace.
 */
export async function cambiarPasswordVendedor(
  id: string,
  password: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (password.length < 6) return { ok: false, error: "La contraseña debe tener al menos 6 caracteres." };

  const admin = createAdminClient();
  // Guarda: esta pantalla solo administra vendedores, nunca otras cuentas admin.
  const { data: perfil } = await admin.from("perfiles").select("rol").eq("id", id).maybeSingle();
  if (perfil?.rol !== "vendedor") return { ok: false, error: "Esa cuenta no es de un vendedor." };

  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function alternarVendedor(id: string, activo: boolean): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("perfiles").update({ activo }).eq("id", id).eq("rol", "vendedor");
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/vendedores");
  return { ok: true };
}

/** Elimina la cuenta del vendedor. Bloquea si tiene ventas (para conservar el historial). */
export async function eliminarVendedor(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const admin = createAdminClient();

  const { count } = await admin.from("ventas").select("id", { count: "exact", head: true }).eq("usuario_id", id);
  if ((count ?? 0) > 0) {
    return { ok: false, error: "Este vendedor tiene ventas registradas. Para conservar el historial, solo puedes desactivarlo." };
  }

  // El historial de inventario es inmutable (trigger en la base), así que la
  // cuenta no se puede borrar mientras haya movimientos suyos: Auth falla con
  // un "Database error deleting user" que no explica nada. Mejor avisar aquí.
  const { count: movs } = await admin
    .from("movimientos_inventario")
    .select("id", { count: "exact", head: true })
    .eq("usuario_id", id);
  if ((movs ?? 0) > 0) {
    return {
      ok: false,
      error: `Este vendedor tiene ${movs} movimiento(s) de inventario a su nombre. El historial de inventario no se puede borrar, así que la cuenta solo puede desactivarse.`,
    };
  }

  // Limpia cajas vacías (sin ventas) del vendedor antes de borrar la cuenta.
  await admin.from("cajas").delete().eq("usuario_id", id);

  const { error } = await admin.auth.admin.deleteUser(id); // el perfil se borra en cascada
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/vendedores");
  return { ok: true };
}
