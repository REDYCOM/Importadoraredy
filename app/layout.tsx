import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { getConfiguracion } from "@/lib/queries";
import { ConfigProvider } from "@/components/ConfigProvider";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ImportadoraREDY · Componentes electrónicos en Bolivia",
    template: "%s · ImportadoraREDY",
  },
  description:
    "Catálogo de componentes electrónicos importados. Busca por número de parte (LM358, ESP32), consulta precios por volumen y cotiza por WhatsApp.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const config = await getConfiguracion();

  return (
    <html lang="es" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-dvh flex flex-col">
        <ConfigProvider value={config}>{children}</ConfigProvider>
      </body>
    </html>
  );
}
