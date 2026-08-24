"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface EstadoAplicar {
  ok: boolean;
  error?: string;
  nombre?: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export async function aplicarPrecios(datos: {
  sku: string;
  precio_costo: number;
  costo_usd: number | null;
  precio_venta: number;
  precio_mayor: number;
  /** null = no tocar el precio escolar del producto. */
  precio_escolar: number | null;
}): Promise<EstadoAplicar> {
  const supabase = await createClient();
  const sku = datos.sku.trim();
  if (!sku) return { ok: false, error: "Ingresa el código del producto." };

  const { data: prod } = await supabase
    .from("productos")
    .select("id,nombre")
    .eq("sku", sku)
    .maybeSingle();
  if (!prod) return { ok: false, error: `No existe un producto con el código «${sku}».` };

  const { error } = await supabase
    .from("productos")
    .update({
      precio_costo: r2(datos.precio_costo),
      costo_usd: datos.costo_usd,
      precio_venta: r2(datos.precio_venta),
      precio_mayor: r2(datos.precio_mayor),
      // Si no se indicó, se deja el que ya tenía: el escolar no sale de la fórmula.
      ...(datos.precio_escolar != null ? { precio_escolar: r2(datos.precio_escolar) } : {}),
    })
    .eq("id", prod.id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  return { ok: true, nombre: prod.nombre as string };
}
