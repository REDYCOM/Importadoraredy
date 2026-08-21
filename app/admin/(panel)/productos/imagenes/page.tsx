import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ImagenesMasivo from "./ImagenesMasivo";

export const metadata = { title: "Cargar imágenes" };

export default function ImagenesMasivoPage() {
  return (
    <div>
      <Link href="/admin/productos" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Productos
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Cargar imágenes por código</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Sube muchas imágenes de una vez. Cada archivo se reduce a 1200px y se convierte a WebP en tu
        navegador. Antes de subir se validan los códigos, duplicados y el máximo de 4 por producto.
      </p>
      <div className="mt-6">
        <ImagenesMasivo />
      </div>
    </div>
  );
}
