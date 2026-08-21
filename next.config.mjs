/** @type {import('next').NextConfig} */
const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return undefined;
  }
})();

const nextConfig = {
  experimental: {
    // Permite subir CSV grandes (miles de filas) a las server actions.
    serverActions: { bodySizeLimit: "10mb" },
  },
  images: {
    // Las imágenes placeholder de placehold.co se sirven como SVG.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      { protocol: "https", hostname: "placehold.co" },
      ...(supabaseHost
        ? [{ protocol: "https", hostname: supabaseHost }]
        : []),
    ],
  },
};

export default nextConfig;
