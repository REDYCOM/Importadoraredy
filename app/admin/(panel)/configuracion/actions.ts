"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** Arma un respaldo (JSON) con todas las tablas de datos. Solo admin. */
export async function generarBackup(): Promise<{ ok: boolean; error?: string; data?: unknown }> {
  await requireAdmin();
  const admin = createAdminClient();
  // La lista la da la base (tablas_respaldo): así una tabla nueva entra sola al
  // respaldo. Se pregunta con la SESIÓN del admin, no con la clave de servicio:
  // la función comprueba es_admin() y la clave de servicio no tiene usuario, así
  // que por ahí siempre devolvería vacío. La lectura sí va por service_role.
  const sesion = await createClient();
  const { data: nombres } = await sesion.rpc("tablas_respaldo");
  const dinamica = Array.isArray(nombres) && nombres.length > 0;
  const tablas: string[] = dinamica
    ? (nombres as string[])
    : [
        "categorias", "productos", "producto_imagenes", "precios_volumen", "producto_stock",
        "movimientos_inventario", "clientes", "ventas", "venta_items", "pagos",
        "cajas", "caja_movimientos", "importaciones", "importacion_items", "configuracion", "perfiles",
      ];
  const out: Record<string, unknown> = {};
  for (const t of tablas) {
    const { data, error } = await admin.from(t).select("*");
    if (error) return { ok: false, error: `Error al leer ${t}: ${error.message}` };
    out[t] = data ?? [];
  }
  return {
    ok: true,
    data: {
      generado: new Date().toISOString(),
      proyecto: "ImportadoraREDY",
      nota: "Las fotos NO están aquí: son archivos del almacenamiento. Descárgalas con scripts/respaldo-imagenes.mjs.",
      // Si la lista no vino de la base, el respaldo puede estar incompleto y hay
      // que decirlo: quedarse callado fue justo lo que fallo antes.
      advertencia: dinamica
        ? undefined
        : "No se pudo leer la lista de tablas desde la base; se uso una lista fija que puede estar incompleta.",
      tablas: out,
    },
  };
}

export interface EstadoConfig {
  ok: boolean;
  error?: string;
}

export async function guardarConfiguracion(
  _prev: EstadoConfig | null,
  formData: FormData,
): Promise<EstadoConfig> {
  const supabase = await createClient();
  const campo = (k: string) => String(formData.get(k) ?? "").trim();

  const payload = {
    whatsapp: campo("whatsapp").replace(/\D/g, ""),
    facebook_url: campo("facebook_url"),
    tiktok_url: campo("tiktok_url"),
    direccion: campo("direccion"),
    horario: campo("horario"),
    tipo_cambio: Number(campo("tipo_cambio").replace(",", ".")) || 0,
    tarifa_flete_gramo_usd: Number(campo("tarifa_flete_gramo_usd").replace(",", ".")) || 0,
    comision_pct: Number(campo("comision_pct").replace(",", ".")) || 0,
    impuestos_pct: Number(campo("impuestos_pct").replace(",", ".")) || 0,
    recibo_ancho_mm: [0, 58, 80].includes(Number(campo("recibo_ancho_mm"))) ? Number(campo("recibo_ancho_mm")) : 80,
    // Los márgenes se escriben en % y se guardan como fracción (40 -> 0.40).
    ...Object.fromEntries(
      ["a_unidad", "a_mayor", "b_unidad", "b_mayor", "c_unidad", "c_mayor"].map((k) => {
        const pct = Number(campo("margen_" + k).replace(",", "."));
        const frac = Number.isFinite(pct) ? Math.min(Math.max(pct, 0), 95) / 100 : 0;
        return ["margen_" + k, frac];
      }),
    ),
    actualizado_en: new Date().toISOString(),
  };

  const { error } = await supabase.from("configuracion").update(payload).eq("id", true);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Sube (o reemplaza) la imagen del QR de pago que se muestra en el POS. */
export async function subirQRPago(fd: FormData): Promise<{ ok: boolean; url?: string; error?: string }> {
  const supabase = await createClient();
  const file = fd.get("archivo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Archivo inválido." };
  if (file.size > 2_000_000) return { ok: false, error: "La imagen pesa más de 2 MB." };

  const ext = ((file.type.split("/")[1] || "png").replace("jpeg", "jpg")).replace(/[^a-z0-9]/gi, "");
  const path = `config/qr-${crypto.randomUUID()}.${ext}`;
  const { error: eUp } = await supabase.storage.from("productos").upload(path, file, { contentType: file.type, upsert: false });
  if (eUp) return { ok: false, error: eUp.message };

  const url = supabase.storage.from("productos").getPublicUrl(path).data.publicUrl;
  const { error } = await supabase
    .from("configuracion")
    .update({ qr_pago_url: url, actualizado_en: new Date().toISOString() })
    .eq("id", true);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  revalidatePath("/pos/vender");
  return { ok: true, url };
}

/** Reajusta precios por el nuevo tipo de cambio (elige costo y/o precios de venta). */
export async function reajustarPreciosTC(
  nuevoTC: number,
  costo: boolean,
  venta: boolean,
): Promise<{ ok: boolean; error?: string; afectados?: number; factor?: number }> {
  if (!(nuevoTC > 0)) return { ok: false, error: "Ingresa un tipo de cambio válido." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reajustar_precios_tc", { p_nuevo_tc: nuevoTC, p_costo: costo, p_venta: venta });
  if (error) {
    if (error.message.includes("SIN_TC_ANTERIOR"))
      return { ok: false, error: "No hay un tipo de cambio anterior guardado. Fíjalo primero en el formulario de arriba." };
    return { ok: false, error: error.message };
  }
  const row = (Array.isArray(data) ? data[0] : data) as { afectados: number; factor: number } | undefined;
  revalidatePath("/", "layout");
  revalidatePath("/catalogo");
  revalidatePath("/admin/productos");
  revalidatePath("/admin/reportes");
  return { ok: true, afectados: row?.afectados, factor: row ? Number(row.factor) : undefined };
}

export async function quitarQRPago(): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.from("configuracion").update({ qr_pago_url: null }).eq("id", true);
  if (!error) {
    revalidatePath("/", "layout");
    revalidatePath("/pos/vender");
  }
  return { ok: !error };
}
