import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { INICIO_POR_ROL, type Rol } from "./roles";

export type { Rol };

export interface Perfil {
  id: string;
  nombre: string | null;
  rol: Rol;
  activo: boolean;
}

/** Usuario autenticado + su perfil (o null). */
export async function getSesion(): Promise<{ email: string; perfil: Perfil | null } | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("id,nombre,rol,activo")
    .eq("id", user.id)
    .maybeSingle();

  return { email: user.email ?? "", perfil: (perfil as Perfil) ?? null };
}

/**
 * Exige rol admin activo. Redirige si no hay sesión o no es admin.
 * A los vendedores los manda a su POS; al resto, a sin-acceso.
 */
export async function requireAdmin(): Promise<{ email: string; perfil: Perfil }> {
  const sesion = await getSesion();
  if (!sesion) redirect("/admin/login");
  if (!sesion.perfil || !sesion.perfil.activo) redirect("/admin/sin-acceso");
  if (sesion.perfil.rol !== "admin") redirect(INICIO_POR_ROL[sesion.perfil.rol] ?? "/admin/sin-acceso");
  return { email: sesion.email, perfil: sesion.perfil };
}

/**
 * Exige rol vendedor activo (el POS es SOLO para vendedores).
 * A un admin lo manda a su panel; sin sesión, al login.
 */
export async function requireVendedor(): Promise<{ email: string; perfil: Perfil }> {
  const sesion = await getSesion();
  if (!sesion) redirect("/admin/login?redirect=/pos");
  if (!sesion.perfil || !sesion.perfil.activo) redirect("/admin/sin-acceso");
  if (sesion.perfil.rol !== "vendedor") redirect(INICIO_POR_ROL[sesion.perfil.rol] ?? "/admin/sin-acceso");
  return { email: sesion.email, perfil: sesion.perfil };
}

/**
 * Exige rol profesor activo. El profesor cobra y entrega kits escolares en los
 * colegios que tenga asignados; no entra al panel ni al POS.
 */
export async function requireProfesor(): Promise<{ email: string; perfil: Perfil }> {
  const sesion = await getSesion();
  if (!sesion) redirect("/admin/login?redirect=/profesor");
  if (!sesion.perfil || !sesion.perfil.activo) redirect("/admin/sin-acceso");
  if (sesion.perfil.rol !== "profesor") redirect(INICIO_POR_ROL[sesion.perfil.rol] ?? "/admin/sin-acceso");
  return { email: sesion.email, perfil: sesion.perfil };
}
