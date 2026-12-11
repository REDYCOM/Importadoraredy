import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Imagen que aparece al compartir el enlace (WhatsApp, Facebook, etc.).
 * Se genera una sola vez en el build a partir de public/logo.png, y la heredan
 * todas las páginas que no definan una propia.
 *
 * Fondo claro a propósito: "IMPORTADORA" en el logo es azul marino y se
 * perdería sobre el azul oscuro de la cabecera.
 */
export const alt = "ImportadoraREDY · Componentes electrónicos en Bolivia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          background: "linear-gradient(180deg, #ffffff 0%, #ecfeff 100%)",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            paddingTop: 24,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={780} height={396} alt="" />
        </div>
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "26px 0 30px",
            background: "#0b1b4d",
            borderTop: "6px solid #22d3ee",
          }}
        >
          <div style={{ fontSize: 46, fontWeight: 700, color: "#ffffff" }}>
            Componentes electrónicos en Bolivia
          </div>
          <div style={{ fontSize: 28, color: "#67e8f9", marginTop: 8 }}>
            Busca por número de parte · Cotiza por WhatsApp
          </div>
        </div>
      </div>
    ),
    size,
  );
}
