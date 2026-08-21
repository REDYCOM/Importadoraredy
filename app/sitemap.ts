import type { MetadataRoute } from "next";
import { getCategorias, getSkusParaSitemap } from "@/lib/queries";

export const revalidate = 3600; // se rearma solo cuando cambia el catálogo

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fijas: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/catalogo`, changeFrequency: "daily", priority: 0.9 },
  ];

  // Si Supabase no responde durante el build, el sitemap sale con lo fijo
  // en vez de tumbar el despliegue completo.
  try {
    const [categorias, productos] = await Promise.all([
      getCategorias(),
      getSkusParaSitemap(),
    ]);

    return [
      ...fijas,
      ...categorias.map((c) => ({
        url: `${siteUrl}/categoria/${c.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...productos.map((p) => ({
        url: `${siteUrl}/producto/${p.sku}`,
        lastModified: new Date(p.creado_en),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    return fijas;
  }
}
