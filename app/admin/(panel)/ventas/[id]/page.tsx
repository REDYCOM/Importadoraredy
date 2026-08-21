import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getVenta } from "@/lib/admin";
import { bs } from "@/lib/format";
import AnularBoton from "./AnularBoton";

export const metadata = { title: "Detalle de venta" };

const FMT = new Intl.DateTimeFormat("es-BO", { dateStyle: "long", timeStyle: "short" });
const TIPO_LABEL: Record<string, string> = { publico: "Público", mayorista: "Mayorista", estudiante: "Estudiante" };

export default async function DetalleVentaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getVenta(id);
  if (!data) notFound();
  const { venta, items } = data;
  const anulada = venta.estado === "anulada";

  return (
    <div>
      <Link href="/admin/ventas" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Ventas
      </Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Venta</h1>
          <p className="mt-0.5 text-sm text-muted">
            {FMT.format(new Date(venta.creado_en))} · {TIPO_LABEL[venta.tipo_cliente] ?? venta.tipo_cliente}
          </p>
        </div>
        <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${anulada ? "bg-pink-500/10 text-pink-600" : "bg-stock-ok/15 text-stock-ok"}`}>
          {venta.estado}
        </span>
      </div>

      <div className="mt-6 overflow-x-auto rounded-card bg-paper ring-1 ring-line">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Producto</th>
              <th className="px-4 py-3 text-right font-semibold">Cant.</th>
              <th className="px-4 py-3 text-right font-semibold">Precio</th>
              <th className="px-4 py-3 text-right font-semibold">Costo</th>
              <th className="px-4 py-3 text-right font-semibold">Subtotal</th>
              <th className="px-4 py-3 text-right font-semibold">Ganancia</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const subtotal = it.precio_unitario * it.cantidad;
              const ganancia = (it.precio_unitario - it.costo_unitario_al_momento) * it.cantidad;
              return (
                <tr key={it.id} className="border-b border-line/60 last:border-b-0">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs text-cyan-600">{it.sku}</div>
                    <div className="text-ink">{it.nombre}</div>
                  </td>
                  <td className="tabular px-4 py-3 text-right text-ink-soft">{it.cantidad}</td>
                  <td className="tabular px-4 py-3 text-right text-ink-soft">{bs(it.precio_unitario)}</td>
                  <td className="tabular px-4 py-3 text-right text-muted">{bs(it.costo_unitario_al_momento)}</td>
                  <td className="tabular px-4 py-3 text-right font-medium text-ink">{bs(subtotal)}</td>
                  <td className="tabular px-4 py-3 text-right text-stock-ok">{bs(ganancia)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-line font-semibold">
              <td className="px-4 py-3 text-ink" colSpan={4}>Total</td>
              <td className="tabular px-4 py-3 text-right text-ink">{bs(venta.total)}</td>
              <td className="tabular px-4 py-3 text-right text-stock-ok">{anulada ? "—" : bs(venta.ganancia)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {!anulada && (
        <div className="mt-6">
          <AnularBoton id={venta.id} />
        </div>
      )}
    </div>
  );
}
