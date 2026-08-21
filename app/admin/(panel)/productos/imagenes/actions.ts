"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "productos";
const MAX_IMAGENES = 4;

export interface InfoProducto {
  sku: string;
  id: string;
  imagenes: number;
}

/** Para los SKUs pedidos, devuelve id + cuántas imágenes ya tiene cada uno (match sin distinguir mayúsculas). */
export async function infoLoteImagenes(skus: string[]): Promise<InfoProducto[]> {
  const supabase = await createClient();
  const buscados = new Set(skus.map((s) => s.trim().toLowerCase()).filter(Boolean));
  if (buscados.size === 0) return [];

  const { data: prods } = await supabase.from("productos").select("id,sku");
  const encontrados = (prods ?? []).filter((p) => buscados.has((p.sku as string).toLowerCase()));
  const ids = encontrados.map((p) => p.id as string);

  const { data: imgs } = ids.length
    ? await supabase.from("producto_imagenes").select("producto_id").in("producto_id", ids)
    : { data: [] as { producto_id: string }[] };
  const conteo = new Map<string, number>();
  for (const r of imgs ?? []) conteo.set(r.producto_id as string, (conteo.get(r.producto_id as string) ?? 0) + 1);

  return encontrados.map((p) => ({ sku: p.sku as string, id: p.id as string, imagenes: conteo.get(p.id as string) ?? 0 }));
}

export async function subirImagenMasiva(
  productoId: string,
  orden: number,
  hacerPrincipal: boolean,
  fd: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const file = fd.get("archivo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Archivo inválido." };
  if (file.size > 3_000_000) return { ok: false, error: "La imagen pesa más de 3 MB." };

  const { data: existentes } = await supabase
    .from("producto_imagenes")
    .select("id")
    .eq("producto_id", productoId);
  const n = existentes?.length ?? 0;
  if (n >= MAX_IMAGENES) return { ok: false, error: `Máximo ${MAX_IMAGENES} imágenes.` };
  const principal = hacerPrincipal || n === 0;

  const path = `${productoId}/${crypto.randomUUID()}.webp`;
  const { error: eUp } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: "image/webp", upsert: false });
  if (eUp) return { ok: false, error: eUp.message };

  const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

  // Si esta será principal, desmarca la principal actual (índice único parcial).
  if (principal) {
    await supabase.from("producto_imagenes").update({ es_principal: false }).eq("producto_id", productoId).eq("es_principal", true);
  }
  const { error: eIns } = await supabase
    .from("producto_imagenes")
    .insert({ producto_id: productoId, url, es_principal: principal, orden });
  if (eIns) {
    await supabase.storage.from(BUCKET).remove([path]);
    return { ok: false, error: eIns.message };
  }

  revalidatePath(`/admin/productos/${productoId}`);
  revalidatePath("/catalogo");
  return { ok: true };
}
