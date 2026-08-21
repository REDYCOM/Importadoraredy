import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plane, Ship } from "lucide-react";
import { getImportacion } from "@/lib/admin";
import { bs } from "@/lib/format";

export const metadata = { title: "Importación" };

const FMT = new Intl.DateTimeFormat("es-BO", { dateStyle: "long", timeStyle: "short" });
const usd = (n: number | null) => (n != null ? `$${Number(n).toFixed(2)}` : "—");

export default async function ImportacionDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const imp = await getImportacion(id);
  if (!imp) notFound();

  return (
    <div>
      <Link href="/admin/importaciones" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Importaciones
      </Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{imp.proveedor ?? "Importación"}</h1>
          <p className="mt-0.5 text-sm text-muted">{FMT.format(new Date(imp.creado_en))}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface-2 px-3 py-1.5 text-sm text-ink-soft">
          {imp.modo_flete === "avion" ? <Plane className="h-4 w-4" /> : <Ship className="h-4 w-4" />}
          {imp.modo_flete === "avion" ? "Avión" : "Barco"}
        </span>
      </div>

      {/* Parámetros del envío */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Dato label="Tipo de cambio" valor={`Bs ${imp.tipo_cambio}`} />
        {imp.modo_flete === "avion" ? (
          <Dato label="Flete (USD/gramo)" valor={`$${imp.tarifa_flete_gramo ?? 0}`} />
        ) : (
          <Dato label="Flete total" valor={usd(imp.flete_total)} />
        )}
        <Dato label="Comisión" valor={`${imp.comision_pct ?? 0}%`} />
        <Dato label="Impuestos" valor={`${imp.impuestos_pct ?? 0}%`} />
        <Dato label="FOB total" valor={usd(imp.total_fob_usd)} />
        <Dato label="Flete total" valor={usd(imp.total_flete_usd)} />
        <Dato label="Costo total USD" valor={usd(imp.total_costo_usd)} />
        <Dato label="Costo total Bs" valor={bs(imp.total_costo_bs)} destacado />
      </div>
      {imp.notas && <p className="mt-3 rounded-lg bg-surface-2/60 px-3 py-2 text-sm text-ink-soft">{imp.notas}</p>}

      {/* Líneas */}
      <div className="mt-6 overflow-x-auto rounded-card bg-paper ring-1 ring-line">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Producto</th>
              <th className="px-4 py-3 text-right font-semibold">Cant.</th>
              <th className="px-4 py-3 text-right font-semibold">Costo USD</th>
              <th className="px-4 py-3 text-right font-semibold">Landed USD</th>
              <th className="px-4 py-3 text-right font-semibold">Costo Bs</th>
              <th className="px-4 py-3 text-right font-semibold">Menor</th>
            </tr>
          </thead>
          <tbody>
            {imp.items.map((it, i) => (
              <tr key={i} className="border-b border-line/60 last:border-b-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-cyan-600">{it.sku}</span>
                    {it.es_nuevo && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600">nuevo</span>}
                  </div>
                  <div className="text-ink">{it.nombre ?? "—"}</div>
                </td>
                <td className="tabular px-4 py-3 text-right text-ink-soft">{it.cantidad}</td>
                <td className="tabular px-4 py-3 text-right font-semibold text-ink">{usd(it.costo_usd)}</td>
                <td className="tabular px-4 py-3 text-right text-muted">{usd(it.landed_usd)}</td>
                <td className="tabular px-4 py-3 text-right text-muted">{it.costo_bs != null ? bs(it.costo_bs) : "—"}</td>
                <td className="tabular px-4 py-3 text-right text-brand-800">{it.precio_menor != null ? bs(it.precio_menor) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Dato({ label, valor, destacado }: { label: string; valor: string; destacado?: boolean }) {
  return (
    <div className={`rounded-lg p-3 ring-1 ${destacado ? "bg-cyan-400/10 ring-cyan-500/20" : "bg-paper ring-line"}`}>
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
      <div className={`tabular mt-0.5 text-base font-semibold ${destacado ? "text-cyan-700" : "text-ink"}`}>{valor}</div>
    </div>
  );
}
