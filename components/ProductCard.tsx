import Link from "next/link";
import type { ProductoCard } from "@/lib/types";
import { bs } from "@/lib/format";
import ProductImage from "./ProductImage";
import StockBadge from "./StockBadge";
import AddButton from "./AddButton";

export default function ProductCard({ p }: { p: ProductoCard }) {
  const tieneVolumen = p.precio_desde < p.precio_venta;
  const href = `/producto/${encodeURIComponent(p.sku)}`;

  return (
    <article className="group relative flex flex-col rounded-card bg-paper ring-1 ring-line transition duration-200 hover:-translate-y-0.5 hover:shadow-card hover:ring-line-strong">
      <Link href={href} className="block">
        <div className="relative aspect-square overflow-hidden rounded-t-card bg-white p-3">
          <ProductImage
            src={p.imagen_url}
            alt={p.nombre}
            className="transition-transform duration-300 group-hover:scale-[1.04]"
          />
          {p.destacado && (
            <span className="absolute left-2 top-2 rounded-md bg-violet-500 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              Destacado
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-3 pt-2.5">
        <Link href={href} className="block">
          <div className="font-mono text-xs font-medium tracking-tight text-cyan-600">{p.sku}</div>
          <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-ink transition-colors group-hover:text-brand-800">
            {p.nombre}
          </h3>
        </Link>

        <div className="mt-auto pt-2.5">
          <div className="flex items-baseline gap-1">
            <span className="tabular text-lg font-semibold text-ink">{bs(p.precio_venta)}</span>
            <span className="text-xs text-muted">c/u</span>
          </div>
          {tieneVolumen && (
            <div className="mt-1 inline-flex items-center rounded-md bg-violet-500/10 px-1.5 py-0.5 text-[11px] font-medium text-violet-600">
              Por volumen desde <span className="tabular ml-1 font-semibold">{bs(p.precio_desde)}</span>
            </div>
          )}

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <StockBadge stock={p.stock} />
            <AddButton
              item={{
                sku: p.sku,
                nombre: p.nombre,
                precioBase: p.precio_venta,
                escalas: [],
                imagen: p.imagen_url,
              }}
              disabled={!p.disponible}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
