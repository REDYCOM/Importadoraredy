import Link from "next/link";
import { ArrowRight, Coins, Receipt, TrendingUp, Users } from "lucide-react";
import { listarVendedoresSimple, listarVentas, resumenPorVendedor, resumenVentas } from "@/lib/admin";
import { bs } from "@/lib/format";
import Paginacion from "@/components/Paginacion";
import VentasFiltros from "./VentasFiltros";

export const metadata = { title: "Ventas" };

const FMT_FECHA = new Intl.DateTimeFormat("es-BO", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const TIPO_LABEL: Record<string, string> = { publico: "Público", mayorista: "Mayorista", estudiante: "Estudiante" };

export default async function VentasPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; desde?: string; hasta?: string; vendedor?: string }>;
}) {
  const sp = await searchParams;
  const pagina = Math.max(1, Number(sp.pagina ?? "1") || 1);
  const hoy = new Date();
  const desde = sp.desde || `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-01`;
  const hasta = sp.hasta || hoy.toISOString().slice(0, 10);
  const vendedor = sp.vendedor || undefined;
  const desdeISO = `${desde}T00:00:00`;
  const hastaISO = `${hasta}T23:59:59`;

  const [{ items, total, porPagina }, resumen, porVendedor, vendedores] = await Promise.all([
    listarVentas({ pagina, desde: desdeISO, hasta: hastaISO, vendedor }),
    resumenVentas({ desde: desdeISO, hasta: hastaISO, vendedor }),
    resumenPorVendedor({ desde: desdeISO, hasta: hastaISO }),
    listarVendedoresSimple(),
  ]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Ventas</h1>
          <p className="mt-0.5 text-sm text-muted">
            Monitoreo de ventas y ganancia real. Las ventas las registran los vendedores en el POS.
          </p>
        </div>
      </div>

      <VentasFiltros vendedores={vendedores} desde={desde} hasta={hasta} />

      {/* Resumen del período */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={<Receipt className="h-5 w-5" />} titulo="Ventas" valor={String(resumen.numVentas)} />
        <Kpi icon={<Coins className="h-5 w-5" />} titulo="Ingresos" valor={bs(resumen.ingresos)} />
        <Kpi icon={<TrendingUp className="h-5 w-5" />} titulo="Ganancia real" valor={bs(resumen.ganancia)} acento />
        <Kpi icon={<Coins className="h-5 w-5" />} titulo="Costo vendido" valor={bs(resumen.costo)} />
      </div>

      {/* Por vendedor */}
      {porVendedor.length > 0 && (
        <div className="mb-6 rounded-card bg-paper p-5 ring-1 ring-line">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
            <Users className="h-4 w-4" /> Por vendedor (período)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-2 py-1.5 font-semibold">Vendedor</th>
                  <th className="px-2 py-1.5 text-right font-semibold">Ventas</th>
                  <th className="px-2 py-1.5 text-right font-semibold">Ingresos</th>
                  <th className="px-2 py-1.5 text-right font-semibold">Ganancia</th>
                </tr>
              </thead>
              <tbody>
                {porVendedor.map((v) => (
                  <tr key={v.usuario_id} className="border-t border-line/60">
                    <td className="px-2 py-2 font-medium text-ink">{v.vendedor}</td>
                    <td className="tabular px-2 py-2 text-right text-muted">{v.numVentas}</td>
                    <td className="tabular px-2 py-2 text-right text-ink-soft">{bs(v.ingresos)}</td>
                    <td className="tabular px-2 py-2 text-right font-semibold text-stock-ok">{bs(v.ganancia)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
          No hay ventas en el período seleccionado.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Vendedor</th>
                <th className="px-4 py-3 text-right font-semibold">Ítems</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 text-right font-semibold">Ganancia</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((v) => {
                const anulada = v.estado === "anulada";
                return (
                  <tr key={v.id} className="border-b border-line/60 last:border-b-0 hover:bg-surface-2/40">
                    <td className="px-4 py-3 text-ink-soft">{FMT_FECHA.format(new Date(v.creado_en))}</td>
                    <td className="px-4 py-3 text-ink-soft">{TIPO_LABEL[v.tipo_cliente] ?? v.tipo_cliente}</td>
                    <td className="px-4 py-3 text-ink-soft">{v.vendedor ?? "—"}</td>
                    <td className="tabular px-4 py-3 text-right text-muted">{v.num_items}</td>
                    <td className={`tabular px-4 py-3 text-right font-medium ${anulada ? "text-muted line-through" : "text-ink"}`}>{bs(v.total)}</td>
                    <td className={`tabular px-4 py-3 text-right ${anulada ? "text-muted" : "text-stock-ok"}`}>{anulada ? "—" : bs(v.ganancia)}</td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={v.estado} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/ventas/${v.id}`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-800 ring-1 ring-line hover:bg-surface-2">
                        Ver <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Paginacion total={total} porPagina={porPagina} pagina={pagina} />
    </div>
  );
}

function EstadoBadge({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    pagada: "bg-stock-ok/15 text-stock-ok",
    confirmada: "bg-cyan-500/15 text-cyan-700",
    borrador: "bg-surface-2 text-muted",
    anulada: "bg-pink-500/10 text-pink-600",
  };
  return <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${map[estado] ?? "bg-surface-2 text-muted"}`}>{estado}</span>;
}

function Kpi({ icon, titulo, valor, acento }: { icon: React.ReactNode; titulo: string; valor: string; acento?: boolean }) {
  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <div className={`grid h-10 w-10 place-items-center rounded-xl ${acento ? "bg-cyan-400/15 text-cyan-600" : "bg-surface-2 text-ink-soft"}`}>{icon}</div>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-muted">{titulo}</p>
      <p className={`tabular mt-0.5 text-xl font-semibold ${acento ? "text-cyan-600" : "text-ink"}`}>{valor}</p>
    </div>
  );
}
