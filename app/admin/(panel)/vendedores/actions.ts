"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Rol } from "@/lib/roles";

/** Roles que esta pantalla puede crear y administrar (nunca 'admin'). */
export type RolPersonal = Extract<Rol, "vendedor" | "profesor">;

export interface ColegioRef {
  id: string;
  nombre: string;
}

export interface Personal {
  id: string;
  nombre: string | null;
  email: string;
  activo: boolean;
  rol: RolPersonal;
  colegios: ColegioRef[];
}

export interface EstadoPersonal {
  ok: boolean;
  error?: string;
  creado?: string;
}

const ROLES: RolPersonal[] = ["vendedor", "profesor"];

/** Asegura que la cuenta exista y NO sea de administrador antes de tocarla. */
async function personalEditable(
  admin: ReturnType<typeof createAdminClient>,
  id: string,
): Promise<RolPersonal | null> {
  const { data } = await admin.from("perfiles").select("rol").eq("id", id).maybeSingle();
  const rol = data?.rol as Rol | undefined;
  return rol && ROLES.includes(rol as RolPersonal) ? (rol as RolPersonal) : null;
}

export async function crearPersonal(
  _prev: EstadoPersonal | null,
  fd: FormData,
): Promise<EstadoPersonal> {
  await requireAdmin();
  const nombre = String(fd.get("nombre") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const rol = String(fd.get("rol") ?? "vendedor") as RolPersonal;
  const colegios = fd.getAll("colegios").map(String).filter(Boolean);

  if (!ROLES.includes(rol)) return { ok: false, error: "Rol no válido." };
  if (!email || !password) return { ok: false, error: "Correo y contraseña son obligatorios." };
  if (password.length < 6) return { ok: false, error: "La contraseña debe tener al menos 6 caracteres." };
  if (rol === "profesor" && colegios.length === 0) {
    return { ok: false, error: "Asigna al menos un colegio al profesor." };
  }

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
    .insert({ id: data.user.id, nombre: nombre || null, rol, activo: true });
  if (ePerfil) {
    await admin.auth.admin.deleteUser(data.user.id); // revierte el usuario si falla el perfil
    return { ok: false, error: ePerfil.message };
  }

  if (rol === "profesor") {
    await admin
      .from("profesor_colegios")
      .insert(colegios.map((colegio_id) => ({ usuario_id: data.user!.id, colegio_id })));
  }

  revalidatePath("/admin/vendedores");
  return { ok: true, creado: nombre || email };
}

export async function listarPersonal(): Promise<Personal[]> {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: perfiles } = await admin
    .from("perfiles")
    .select("id,nombre,rol,activo,creado_en")
    .in("rol", ROLES)
    .order("creado_en", { ascending: false });

  // listUsers pagina de a 50 por defecto: sin recorrer las páginas, las cuentas
  // más antiguas se quedarían sin correo a medida que se acumulan.
  const emailPorId = new Map<string, string>();
  for (let pagina = 1; pagina <= 20; pagina++) {
    const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 });
    const lote = data?.users ?? [];
    for (const u of lote) emailPorId.set(u.id, u.email ?? "");
    if (error || lote.length < 200) break;
  }

  const { data: asignaciones } = await admin
    .from("profesor_colegios")
    .select("usuario_id, colegios(id,nombre)");
  const colegiosPorId = new Map<string, ColegioRef[]>();
  for (const a of asignaciones ?? []) {
    const col = a.colegios as unknown as ColegioRef | null;
    if (!col) continue;
    const lista = colegiosPorId.get(a.usuario_id as string) ?? [];
    lista.push(col);
    colegiosPorId.set(a.usuario_id as string, lista);
  }

  return (perfiles ?? []).map((p) => ({
    id: p.id as string,
    nombre: p.nombre as string | null,
    email: emailPorId.get(p.id as string) ?? "",
    activo: p.activo as boolean,
    rol: p.rol as RolPersonal,
    colegios: colegiosPorId.get(p.id as string) ?? [],
  }));
}

/** Reemplaza los colegios asignados a un profesor. */
export async function asignarColegios(id: string, colegioIds: string[]): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const admin = createAdminClient();
  if ((await personalEditable(admin, id)) !== "profesor") {
    return { ok: false, error: "Solo los profesores tienen colegios asignados." };
  }
  if (colegioIds.length === 0) return { ok: false, error: "Asigna al menos un colegio." };

  await admin.from("profesor_colegios").delete().eq("usuario_id", id);
  const { error } = await admin
    .from("profesor_colegios")
    .insert(colegioIds.map((colegio_id) => ({ usuario_id: id, colegio_id })));
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/vendedores");
  return { ok: true };
}

/**
 * Asigna una contraseña nueva a alguien que olvidó la suya. Lo hace el admin:
 * el personal suele no tener un correo real donde recibir un enlace.
 */
export async function cambiarPassword(id: string, password: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (password.length < 6) return { ok: false, error: "La contraseña debe tener al menos 6 caracteres." };

  const admin = createAdminClient();
  // Guarda: esta pantalla nunca toca cuentas de administrador.
  if (!(await personalEditable(admin, id))) return { ok: false, error: "Esa cuenta no se administra desde aquí." };

  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function alternarPersonal(id: string, activo: boolean): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const admin = createAdminClient();
  if (!(await personalEditable(admin, id))) return { ok: false, error: "Esa cuenta no se administra desde aquí." };
  const { error } = await admin.from("perfiles").update({ activo }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/vendedores");
  return { ok: true };
}

/** Elimina la cuenta. Bloquea si dejó rastro, para conservar el historial. */
export async function eliminarPersonal(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const admin = createAdminClient();
  if (!(await personalEditable(admin, id))) return { ok: false, error: "Esa cuenta no se administra desde aquí." };

  const { count } = await admin.from("ventas").select("id", { count: "exact", head: true }).eq("usuario_id", id);
  if ((count ?? 0) > 0) {
    return { ok: false, error: "Esta cuenta tiene ventas registradas. Para conservar el historial, solo puedes desactivarla." };
  }

  const { count: cobros } = await admin.from("pagos_kit").select("id", { count: "exact", head: true }).eq("usuario_id", id);
  if ((cobros ?? 0) > 0) {
    return { ok: false, error: `Esta cuenta registró ${cobros} cobro(s) de kits. Para conservar el historial, solo puedes desactivarla.` };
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
      error: `Esta cuenta tiene ${movs} movimiento(s) de inventario a su nombre. El historial de inventario no se puede borrar, así que solo puede desactivarse.`,
    };
  }

  // Limpia cajas vacías (sin ventas) antes de borrar la cuenta.
  await admin.from("cajas").delete().eq("usuario_id", id);

  const { error } = await admin.auth.admin.deleteUser(id); // el perfil se borra en cascada
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/vendedores");
  return { ok: true };
}
