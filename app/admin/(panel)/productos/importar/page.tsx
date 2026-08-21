import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import ImportarCliente from "./ImportarCliente";

export const metadata = { title: "Importar CSV" };

export default function ImportarPage() {
  return (
    <div>
      <Link
        href="/admin/productos"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Productos
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Importar productos (CSV)</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Sube tu planilla, revisa la validación y confirma. Se crean solo las filas correctas; el
        stock inicial entra como movimiento de ajuste. Las categorías deben existir de antemano.
      </p>

      <a
        href="/plantilla-productos.csv"
        download
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-brand-800 transition-colors hover:border-brand-800/40 hover:bg-surface-2"
      >
        <Download className="h-4 w-4" /> Descargar plantilla de ejemplo
      </a>

      <div className="mt-4 max-w-2xl rounded-lg bg-surface-2/60 p-4 text-xs text-ink-soft ring-1 ring-line">
        <p className="font-semibold text-ink">Columnas reconocidas</p>
        <p className="mt-1 font-mono leading-relaxed">
          codigo · categoria · nombre · descripcion · precio de compra · precio_publico ·
          precio_mayoreo · precio_colegio · stock_inicial · stock_minimo · ubicacion ·
          visible_en_web (si/no) · destacado (si/no) · datasheet_url · especificaciones
        </p>
        <p className="mt-2 text-muted">
          Especificaciones en formato <span className="font-mono">clave: valor; clave: valor</span>.
        </p>
      </div>

      <div className="mt-6">
        <ImportarCliente />
      </div>
    </div>
  );
}
