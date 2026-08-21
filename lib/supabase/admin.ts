import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente con service_role: BYPASEA RLS y puede administrar Auth.
 * ⚠️ Solo usar dentro de server actions protegidas con requireAdmin().
 * Nunca importar desde componentes cliente ni exponer la key al navegador.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en el entorno.");
  return createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
