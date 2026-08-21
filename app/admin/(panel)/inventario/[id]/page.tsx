import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getMovimientosProducto, getProductoInventario, type Movimiento } from "@/lib/admin";
import { bs } from "@/lib/format";
import StockBadge from "@/components/StockBadge";
import MovimientoForm from "../MovimientoForm";

export const metadata = { title: "Movimientos de inventario" };

const ETIQUETA: Record<Movimiento["tipo"], string> = {
  compra: "Compra",
  venta: "Venta",
  ajuste: "Ajuste",
  devolucion: "Devolución",
};

export default async function InventarioProductoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [prod, movimientos] = await Promise.all([
    getProductoInventario(id),
    getMovimientosProducto(id),
  ]);
  if (!prod) notFound();

  return (
    <div>
      <Link
        href="/admin/inventario"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Inventario
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="font-mono text-sm text-cyan-600">{prod.sku}</div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{prod.nombre}</h1>
        </div>
        <div className="rounded-card bg-paper px-5 py-3 text-right ring-1 ring-line">
          <div className="text-xs uppercase tracking-wider text-muted">Stock actual</div>
          <div className="tabular text-3xl font-bold text-ink">{prod.stock}</div>
          <div className="mt-1 flex items-center justify-end gap-2">
            <StockBadge stock={prod.stock} minimo={prod.stock_minimo} />
            <span className="text-xs text-muted">mín. {prod.stock_minimo}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        {/* Registrar movimiento */}
        <div className="rounded-card bg-paper p-5 ring-1 ring-line">
          <h2 className="mb-4 text-sm font-semibold text-ink">Registrar movimiento</h2>
          <MovimientoForm productoId={prod.id} />
        </div>

        {/* Historial */}
        <div>
          <h2 className="mb-3 text-sm font-semibold text-ink">Historial de movimientos</h2>
          {movimientos.length === 0 ? (
            <div className="rounded-card bg-paper px-6 py-12 text-center text-sm text-muted ring-1 ring-line">
              Sin movimientos todavía.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-4 py-3 font-semibold">Fecha</th>
                    <th className="px-4 py-3 font-semibold">Tipo</th>
                    <th className="px-4 py-3 text-right font-semibold">Cantidad</th>
                    <th className="px-4 py-3 font-semibold">Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientos.map((m) => {
                    const entrada = m.cantidad > 0;
                    return (
                      <tr key={m.id} className="border-b border-line/60 last:border-b-0">
                        <td className="whitespace-nowrap px-4 py-3 text-muted">
                          {new Date(m.creado_en).toLocaleString("es-BO", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink-soft">
                            {ETIQUETA[m.tipo]}
                          </span>
                        </td>
                        <td
                          className="tabular px-4 py-3 text-right font-semibold"
                          style={{ color: entrada ? "var(--color-stock-ok)" : "var(--color-pink-600)" }}
                        >
                          {entrada ? "+" : ""}
                          {m.cantidad}
                        </td>
                        <td className="px-4 py-3 text-ink-soft">
                          {m.motivo || <span className="text-line-strong">—</span>}
                          {m.costo_unitario != null && (
                            <span className="ml-2 text-xs text-muted">({bs(m.costo_unitario)} c/u)</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
