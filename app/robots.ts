import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Los buscadores pueden recorrer el catálogo, nunca el panel, el punto de
 * venta ni el panel del profesor (piden sesión igual, pero mejor no gastarles
 * rastreo ni exponer rutas). Tampoco /api: son rutas internas.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/pos", "/profesor", "/carrito", "/api"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
