/** Utilidades de imagen que corren en el NAVEGADOR (canvas). Solo importar desde componentes cliente. */

/** Redimensiona a máx `max` px (lado mayor) y convierte a WebP. */
export async function aWebp(file: File, max = 1200, calidad = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;
  if (width > max || height > max) {
    const escala = Math.min(max / width, max / height);
    width = Math.round(width * escala);
    height = Math.round(height * escala);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo procesar la imagen.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return await new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo convertir a WebP."))), "image/webp", calidad),
  );
}

/** Separa "IT0001-2.jpg" en { sku: "IT0001", index: 2 }. Divide en el último guion. */
export function parseNombreImagen(fileName: string): { sku: string; index: number } | null {
  const base = fileName.replace(/\.[^.]+$/, "").trim();
  const m = base.match(/^(.+)-(\d+)$/);
  if (!m) return null;
  const index = parseInt(m[2], 10);
  if (!Number.isFinite(index) || index < 1) return null;
  return { sku: m[1].trim(), index };
}
