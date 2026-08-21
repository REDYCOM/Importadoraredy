import Link from "next/link";
import { AlertTriangle, ArrowRight, BarChart3, Boxes, Coins, Package, TrendingUp } from "lucide-react";
import { getSesion } from "@/lib/auth";
import {
  contarBajoMinimo,
  getReporteInventario,
  resumenVentas,
  topProductosVendidos,
  ventasPorDiaRango,
} from "@/lib/admin";
import { bs } from "@/lib/format";
import DashboardFiltros from "./DashboardFiltros";

export const metadata = { title: "Inicio" };

const FMT_DIA = new Intl.DateTimeFormat("es-BO", { day: "2-digit", month: "2-digit" });

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; hasta?: string }>;
}) {
  const sp = await searchParams;
  const hoy = new Date();
  const desde = sp.desde || `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-01`;
  const hasta = sp.hasta || hoy.toISOString().slice(0, 10);
  const desdeISO = `${desde}T00:00:00`;
  const hastaISO = `${hasta}T23:59:59`;

  const [sesion, bajos, resumen, inventario, top, porDia] = await Promise.all([
    getSesion(),
    contarBajoMinimo().catch(() => 0),
    resumenVentas({ desde: desdeISO, hasta: hastaISO }),
    getReporteInventario().catch(() => []),
    topProductosVendidos(desdeISO, hastaISO).catch(() => []),
    ventasPorDiaRango(desdeISO, hastaISO).catch(() => []),
  ]);

  const nombre = sesion?.perfil?.nombre ?? "administrador";
  const capital = inventario.reduce((s, p) => s + Number(p.stock) * Number(p.precio_costo), 0);

  const masVendidos = [...top].sort((a, b) => b.unidades - a.unidades).slice(0, 6);
  const maxU = Math.max(1, ...masVendidos.map((p) => p.unidades));
  const mayorGanancia = [...top].sort((a, b) => b.ganancia - a.ganancia).slice(0, 6);
  const maxG = Math.max(1, ...mayorGanancia.map((p) => p.ganancia));
  const maxDia = Math.max(1, ...porDia.map((d) => d.total));
  const nDias = porDia.length;

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Hola, {nombre} 👋</h1>
      <p className="mt-1 text-muted">Resumen de tu negocio.</p>

      <DashboardFiltros desde={desde} hasta={hasta} />

      {bajos > 0 && (
        <Link
          href="/admin/inventario?stock=bajo"
          className="mt-5 flex items-center gap-3 rounded-card bg-stock-low/10 px-4 py-3 ring-1 ring-stock-low/25 transition-colors hover:bg-stock-low/15"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-stock-low" />
          <span className="text-sm text-ink-soft">
            <span className="font-semibold text-ink">{bajos}</span> producto{bajos === 1 ? "" : "s"} bajo el stock mínimo.
          </span>
          <ArrowRight className="ml-auto h-4 w-4 text-stock-low" />
        </Link>
      )}

      {/* KPIs del período */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={<Coins className="h-5 w-5" />} titulo="Ingresos" valor={bs(resumen.ingresos)} />
        <Kpi icon={<TrendingUp className="h-5 w-5" />} titulo="Ganancia" valor={bs(resumen.ganancia)} acento />
        <Kpi icon={<BarChart3 className="h-5 w-5" />} titulo="Ventas" valor={String(resumen.numVentas)} />
        <Kpi icon={<Boxes className="h-5 w-5" />} titulo="Capital en stock" valor={bs(capital)} />
      </div>

      {/* Gráficos */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel titulo="Más vendidos" href="/admin/reportes">
          {masVendidos.length === 0 ? (
            <Vacio />
          ) : (
            <div className="space-y-2.5">
              {masVendidos.map((p) => (
                <BarraH key={p.producto_id} label={p.nombre} sub={p.sku} valor={`${p.unidades} u`} pct={(p.unidades / maxU) * 100} />
              ))}
            </div>
          )}
        </Panel>

        <Panel titulo="Mayor ganancia" href="/admin/reportes">
          {mayorGanancia.length === 0 ? (
            <Vacio />
          ) : (
            <div className="space-y-2.5">
              {mayorGanancia.map((p) => (
                <BarraH key={p.producto_id} label={p.nombre} sub={p.sku} valor={bs(p.ganancia)} pct={(p.ganancia / maxG) * 100} color="bg-stock-ok" />
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Ventas por día */}
      <div className="mt-4">
        <Panel titulo={`Ventas por día (${nDias} día${nDias === 1 ? "" : "s"})`} href="/admin/ventas">
          {nDias === 0 ? (
            <Vacio />
          ) : nDias > 62 ? (
            <p className="py-6 text-center text-sm text-muted">El gráfico diario se muestra para rangos de hasta ~2 meses. Ajusta las fechas para verlo.</p>
          ) : (
            <div className="flex items-end gap-1 pt-2" style={{ height: 140 }}>
              {porDia.map((d) => (
                <div key={d.dia} className="group flex flex-1 flex-col items-center justify-end gap-1">
                  <span className="tabular text-[10px] text-muted opacity-0 transition-opacity group-hover:opacity-100">{d.total > 0 ? bs(d.total) : ""}</span>
                  <div
                    className="w-full rounded-t bg-cyan-400/80 transition-colors group-hover:bg-cyan-400"
                    style={{ height: `${Math.max(2, (d.total / maxDia) * 110)}px` }}
                    title={`${d.dia}: ${bs(d.total)}`}
                  />
                  {nDias <= 31 && <span className="text-[10px] text-muted">{FMT_DIA.format(new Date(d.dia + "T12:00:00"))}</span>}
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Accesos */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Acceso href="/admin/ventas" icon={<BarChart3 className="h-5 w-5" />} titulo="Ventas" texto="Historial, ganancias y ventas por vendedor." />
        <Acceso href="/admin/productos" icon={<Package className="h-5 w-5" />} titulo="Productos" texto="Crea, edita y controla tu catálogo." />
        <Acceso href="/admin/inventario" icon={<Boxes className="h-5 w-5" />} titulo="Inventario" texto="Stock, entradas y ajustes." />
      </div>
    </div>
  );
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

function Panel({ titulo, href, children }: { titulo: string; href: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">{titulo}</h2>
        <Link href={href} className="text-xs font-medium text-cyan-600 hover:underline">Ver más</Link>
      </div>
      {children}
    </div>
  );
}

function BarraH({ label, sub, valor, pct, color = "bg-cyan-400" }: { label: string; sub: string; valor: string; pct: number; color?: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
        <span className="min-w-0 flex-1 truncate text-ink" title={label}>
          {label} <span className="font-mono text-xs text-cyan-600">{sub}</span>
        </span>
        <span className="tabular shrink-0 font-semibold text-ink">{valor}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(3, pct)}%` }} />
      </div>
    </div>
  );
}

function Vacio() {
  return <p className="py-8 text-center text-sm text-muted">Sin ventas en el período seleccionado.</p>;
}

function Acceso({ href, icon, titulo, texto }: { href: string; icon: React.ReactNode; titulo: string; texto: string }) {
  return (
    <Link href={href} className="group flex flex-col rounded-card bg-paper p-5 ring-1 ring-line transition-all hover:-translate-y-0.5 hover:shadow-card">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-surface-2 text-ink-soft">{icon}</div>
      <h3 className="mt-3 text-base font-semibold text-ink">{titulo}</h3>
      <p className="mt-1 flex-1 text-sm text-muted">{texto}</p>
      <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-cyan-600">Abrir <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
    </Link>
  );
}
