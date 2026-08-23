import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  listarInventario,
  type EstadoProd,
  type FiltroStock,
  type OrdenInventario,
} from "@/lib/admin";
import Paginacion from "@/components/Paginacion";
import StockBadge from "@/components/StockBadge";
import InventarioFiltros from "./InventarioFiltros";

export const metadata = { title: "Inventario" };

export default async function InventarioPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    pagina?: string;
    stock?: string;
    estado?: string;
    orden?: string;
    bajo?: string; // compatibilidad con enlaces antiguos
  }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const stock = (sp.bajo === "1" ? "bajo" : sp.stock) as FiltroStock | undefined;
  const estado = sp.estado as EstadoProd | undefined;
  const orden = sp.orden as OrdenInventario | undefined;
  const pagina = Math.max(1, Number(sp.pagina ?? "1") || 1);
  const { items, total, porPagina } = await listarInventario({ q, stock, estado, orden, pagina });

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Inventario</h1>
        <p className="mt-0.5 text-sm text-muted">
          Stock calculado a partir de los movimientos. Registra entradas y ajustes por producto.
        </p>
      </div>

      <InventarioFiltros />

      {items.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
          No hay productos que coincidan con los filtros.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-semibold">Producto</th>
                <th className="px-4 py-3 font-semibold">Ubicación</th>
                <th className="px-4 py-3 text-center font-semibold">Rot.</th>
                <th className="px-4 py-3 text-right font-semibold">Stock</th>
                <th className="px-4 py-3 text-right font-semibold">Mínimo</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className="border-b border-line/60 last:border-b-0 hover:bg-surface-2/40">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs text-cyan-600">{p.sku}</div>
                    <div className="line-clamp-1 font-medium text-ink">{p.nombre}</div>
                  </td>
                  <td className="px-4 py-3">
                    {p.ubicacion ? (
                      <span className="rounded-md bg-surface-2 px-2 py-0.5 text-sm font-medium text-ink-soft ring-1 ring-line">
                        {p.ubicacion}
                      </span>
                    ) : (
                      <span className="text-sm text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      title="Rotación: A rota mucho (margen bajo), C rota poco (margen alto)"
                      className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-bold ${
                        p.margen === "A"
                          ? "bg-stock-ok/10 text-stock-ok"
                          : p.margen === "C"
                            ? "bg-amber-500/10 text-amber-700"
                            : "bg-surface-2 text-muted"
                      }`}
                    >
                      {p.margen ?? "B"}
                    </span>
                  </td>
                  <td className="tabular px-4 py-3 text-right font-semibold text-ink">{p.stock}</td>
                  <td className="tabular px-4 py-3 text-right text-muted">{p.stock_minimo}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StockBadge stock={p.stock} minimo={p.stock_minimo} />
                      {!p.activo && (
                        <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-medium text-muted ring-1 ring-line">
                          Inactivo
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/inventario/${p.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-800 ring-1 ring-line hover:bg-surface-2"
                    >
                      Movimientos <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Paginacion total={total} porPagina={porPagina} pagina={pagina} />
    </div>
  );
}
