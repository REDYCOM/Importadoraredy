import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Los buscadores pueden recorrer el catálogo, nunca el panel ni el punto de
 * venta (piden sesión igual, pero mejor no gastarles rastreo ni exponer rutas).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/pos", "/carrito"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
