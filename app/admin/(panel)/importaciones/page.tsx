import Link from "next/link";
import { ArrowRight, Plane, Search, Ship } from "lucide-react";
import { historialCostoProducto, listarImportaciones } from "@/lib/admin";
import { bs } from "@/lib/format";

export const metadata = { title: "Historial de importaciones" };

const FMT = new Intl.DateTimeFormat("es-BO", { day: "2-digit", month: "short", year: "numeric" });
const usd = (n: number) => `$${Number(n).toFixed(2)}`;

export default async function ImportacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ sku?: string }>;
}) {
  const sp = await searchParams;
  const sku = sp.sku?.trim() || "";
  const [importaciones, hist] = await Promise.all([
    listarImportaciones(),
    sku ? historialCostoProducto(sku) : Promise.resolve(null),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Historial de importaciones</h1>
      <p className="mt-1 mb-5 max-w-2xl text-sm text-muted">
        Cada importación registrada, con su proveedor y costos. Busca un código para comparar cuánto
        te costó en el tiempo y con qué proveedor.
      </p>

      {/* Comparador por producto */}
      <form method="get" className="mb-6 flex max-w-md items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            name="sku"
            defaultValue={sku}
            placeholder="Comparar por código (ej. IT0006)"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm outline-none focus-visible:border-cyan-500"
          />
        </div>
        <button className="rounded-lg bg-brand-800 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">Comparar</button>
      </form>

      {hist && (
        <div className="mb-6 rounded-card bg-paper p-5 ring-1 ring-line">
          <h2 className="mb-1 text-sm font-semibold text-ink">
            Costos de {sku}{hist.nombre ? ` · ${hist.nombre}` : ""}
          </h2>
          {hist.filas.length === 0 ? (
            <p className="py-4 text-sm text-muted">Este código no aparece en ninguna importación registrada.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-2 py-2 font-semibold">Fecha</th>
                    <th className="px-2 py-2 font-semibold">Proveedor</th>
                    <th className="px-2 py-2 text-right font-semibold">Cant.</th>
                    <th className="px-2 py-2 text-right font-semibold">Costo USD</th>
                    <th className="px-2 py-2 text-right font-semibold">Landed USD</th>
                    <th className="px-2 py-2 text-right font-semibold">Costo Bs</th>
                  </tr>
                </thead>
                <tbody>
                  {hist.filas.map((f, i) => (
                    <tr key={i} className="border-t border-line/60">
                      <td className="px-2 py-2 text-ink-soft">{f.fecha ? FMT.format(new Date(f.fecha)) : "—"}</td>
                      <td className="px-2 py-2 text-ink-soft">{f.proveedor ?? "—"}</td>
                      <td className="tabular px-2 py-2 text-right text-muted">{f.cantidad}</td>
                      <td className="tabular px-2 py-2 text-right font-semibold text-ink">{usd(f.costo_usd)}</td>
                      <td className="tabular px-2 py-2 text-right text-muted">{f.landed_usd != null ? usd(f.landed_usd) : "—"}</td>
                      <td className="tabular px-2 py-2 text-right text-muted">{f.costo_bs != null ? bs(f.costo_bs) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Lista de importaciones */}
      {importaciones.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
          Aún no hay importaciones registradas. Registra una en <Link href="/admin/importacion" className="font-medium text-cyan-600 underline">Importación</Link>.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Proveedor</th>
                <th className="px-4 py-3 font-semibold">Vía</th>
                <th className="px-4 py-3 text-right font-semibold">Líneas</th>
                <th className="px-4 py-3 text-right font-semibold">FOB USD</th>
                <th className="px-4 py-3 text-right font-semibold">Costo total</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {importaciones.map((imp) => (
                <tr key={imp.id} className="border-b border-line/60 last:border-b-0 hover:bg-surface-2/40">
                  <td className="px-4 py-3 text-ink-soft">{FMT.format(new Date(imp.creado_en))}</td>
                  <td className="px-4 py-3 font-medium text-ink">{imp.proveedor ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      {imp.modo_flete === "avion" ? <Plane className="h-3.5 w-3.5" /> : <Ship className="h-3.5 w-3.5" />}
                      {imp.modo_flete === "avion" ? "Avión" : "Barco"}
                    </span>
                  </td>
                  <td className="tabular px-4 py-3 text-right text-muted">{imp.num_lineas}</td>
                  <td className="tabular px-4 py-3 text-right text-ink-soft">{usd(imp.total_fob_usd)}</td>
                  <td className="tabular px-4 py-3 text-right font-semibold text-ink">{bs(imp.total_costo_bs)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/importaciones/${imp.id}`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-800 ring-1 ring-line hover:bg-surface-2">
                      Ver <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
