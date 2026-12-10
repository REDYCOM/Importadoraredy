import { createClient } from "@supabase/supabase-js";

/**
 * Mantiene despierto el proyecto de Supabase.
 *
 * En el plan gratis, Supabase pausa el proyecto tras 7 días sin actividad y la
 * página deja de funcionar hasta reactivarlo a mano. Vercel llama a esta ruta
 * una vez al día (ver `vercel.json`) y la consulta cuenta como actividad.
 *
 * Solo lee un id del catálogo público con la clave anon: no expone nada que la
 * tienda no muestre ya. Si existe CRON_SECRET, Vercel lo envía como
 * `Authorization: Bearer …` y la ruta rechaza cualquier otra llamada.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET;
  if (secreto && request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const { error } = await supabase.from("catalogo_productos").select("id").limit(1);

  if (error) {
    console.error("mantener-activo: Supabase respondió con error", error.message);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }

  return Response.json({ ok: true, hora: new Date().toISOString() });
}
