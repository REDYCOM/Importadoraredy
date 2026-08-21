"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Boxes, Coins, Percent, Search, TrendingUp } from "lucide-react";
import { bs } from "@/lib/format";
import {
  calcularReporte,
  UMBRAL_MARGEN_BAJO,
  type ReporteFila,
  type TipoCliente,
} from "@/lib/reporte";

const TIERS: { id: TipoCliente; label: string }[] = [
  { id: "menor", label: "Menor / público" },
  { id: "mayor", label: "Por mayor" },
  { id: "escolar", label: "Escolar" },
];

const pct = (n: number) => `${n.toFixed(1)}%`;

type Campo = "stock" | "precio_costo" | "precioTier" | "margenPct" | "valorCosto" | "ganancia";
interface Orden {
  campo: Campo;
  dir: "asc" | "desc";
}

export default function ReporteCliente({ filas }: { filas: ReporteFila[] }) {
  const [tipo, setTipo] = useState<TipoCliente>("menor");
  const [q, setQ] = useState("");
  const [orden, setOrden] = useState<Orden>({ campo: "ganancia", dir: "desc" });
  const r = useMemo(() => calcularReporte(filas, tipo), [filas, tipo]);

  const mostradas = useMemo(() => {
    const term = q.trim().toLowerCase();
    const filtradas = term
      ? r.filas.filter((f) => f.sku.toLowerCase().includes(term) || f.nombre.toLowerCase().includes(term))
      : r.filas;
    const signo = orden.dir === "asc" ? 1 : -1;
    return [...filtradas].sort((a, b) => (a[orden.campo] - b[orden.campo]) * signo);
  }, [r.filas, q, orden]);

  function ordenar(campo: Campo) {
    setOrden((o) => (o.campo === campo ? { campo, dir: o.dir === "asc" ? "desc" : "asc" } : { campo, dir: "desc" }));
  }

  if (filas.length === 0) {
    return (
      <div className="rounded-card bg-paper p-8 text-center ring-1 ring-line">
        <Boxes className="mx-auto h-8 w-8 text-muted" />
        <p className="mt-2 text-sm text-muted">
          No hay productos con stock todavía. Registra una importación o ajusta el inventario.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Selector de tipo de cliente */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">Precios de venta:</span>
        {TIERS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTipo(t.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              tipo === t.id
                ? "bg-brand-800 text-white"
                : "text-ink-soft ring-1 ring-line hover:bg-surface-2"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          icon={<Coins className="h-5 w-5" />}
          titulo="Capital en stock"
          valor={bs(r.capitalCosto)}
          nota="Dinero invertido (a costo)"
        />
        <Kpi
          icon={<Boxes className="h-5 w-5" />}
          titulo="Valor de venta"
          valor={bs(r.valorVenta)}
          nota={`Si vendes todo al ${TIERS.find((t) => t.id === tipo)!.label.toLowerCase()}`}
        />
        <Kpi
          icon={<TrendingUp className="h-5 w-5" />}
          titulo="Ganancia potencial"
          valor={bs(r.gananciaPotencial)}
          nota="Valor de venta − costo"
          acento
        />
        <Kpi
          icon={<Percent className="h-5 w-5" />}
          titulo="Margen promedio"
          valor={pct(r.margenPromedioPct)}
          nota="Ponderado por valor de venta"
        />
      </div>

      {/* Alertas */}
      {(r.bajoMargen.length > 0 || r.sinCosto.length > 0) && (
        <div className="space-y-2">
          {r.bajoMargen.length > 0 && (
            <div className="rounded-card bg-stock-low/10 px-4 py-3 ring-1 ring-stock-low/25">
              <div className="flex items-center gap-2 text-sm font-medium text-stock-low">
                <AlertTriangle className="h-4 w-4" />
                {r.bajoMargen.length} producto{r.bajoMargen.length === 1 ? "" : "s"} con margen bajo
                (menos de {UMBRAL_MARGEN_BAJO}%)
              </div>
              <p className="mt-1 text-xs text-ink-soft">
                {r.bajoMargen
                  .slice(0, 5)
                  .map((f) => `${f.sku} (${pct(f.margenPct)})`)
                  .join(" · ")}
                {r.bajoMargen.length > 5 ? " …" : ""}
              </p>
            </div>
          )}
          {r.sinCosto.length > 0 && (
            <div className="rounded-card bg-stock-low/10 px-4 py-3 ring-1 ring-stock-low/25">
              <div className="flex items-center gap-2 text-sm font-medium text-stock-low">
                <AlertTriangle className="h-4 w-4" />
                {r.sinCosto.length} producto{r.sinCosto.length === 1 ? "" : "s"} sin costo cargado
              </div>
              <p className="mt-1 text-xs text-ink-soft">
                No se puede calcular su margen real. {r.sinCosto.slice(0, 5).map((f) => f.sku).join(" · ")}
                {r.sinCosto.length > 5 ? " …" : ""}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Tabla por producto */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">Detalle por producto</h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por código o nombre…"
              className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm outline-none focus-visible:border-cyan-500"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-2 py-2 font-semibold">Producto</th>
                <ThSort label="Stock" campo="stock" orden={orden} onSort={ordenar} />
                <ThSort label="Costo" campo="precio_costo" orden={orden} onSort={ordenar} />
                <ThSort label="Precio" campo="precioTier" orden={orden} onSort={ordenar} />
                <ThSort label="Margen" campo="margenPct" orden={orden} onSort={ordenar} />
                <ThSort label="Valor stock" campo="valorCosto" orden={orden} onSort={ordenar} />
                <ThSort label="Ganancia pot." campo="ganancia" orden={orden} onSort={ordenar} />
              </tr>
            </thead>
            <tbody>
              {mostradas.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-2 py-6 text-center text-muted">
                    Sin coincidencias.
                  </td>
                </tr>
              )}
              {mostradas.map((f) => {
                const sinCosto = !(f.precio_costo > 0);
                const bajo = !sinCosto && f.margenPct < UMBRAL_MARGEN_BAJO;
                return (
                  <tr key={f.id} className="border-t border-line/60">
                    <td className="px-2 py-2">
                      <span className="font-mono text-xs text-cyan-600">{f.sku}</span>
                      <div className="text-ink">{f.nombre}</div>
                    </td>
                    <td className="tabular px-2 py-2 text-right text-ink-soft">{f.stock}</td>
                    <td className="tabular px-2 py-2 text-right text-muted">
                      {sinCosto ? "—" : bs(f.precio_costo)}
                    </td>
                    <td className="tabular px-2 py-2 text-right text-ink-soft">
                      {bs(f.precioTier)}
                      {f.usaFallback && <span className="ml-1 text-xs text-muted">(menor)</span>}
                    </td>
                    <td
                      className={`tabular px-2 py-2 text-right font-medium ${
                        sinCosto ? "text-muted" : bajo ? "text-stock-low" : "text-stock-ok"
                      }`}
                    >
                      {sinCosto ? "—" : pct(f.margenPct)}
                    </td>
                    <td className="tabular px-2 py-2 text-right text-muted">{bs(f.valorCosto)}</td>
                    <td className="tabular px-2 py-2 text-right font-semibold text-ink">
                      {bs(f.ganancia)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          El margen es la ganancia sobre el precio de venta: (precio − costo) ÷ precio. “(menor)”
          significa que ese producto no tiene precio propio para este tipo de cliente y se usó el
          precio menor.
        </p>
      </div>
    </div>
  );
}

function ThSort({
  label,
  campo,
  orden,
  onSort,
}: {
  label: string;
  campo: Campo;
  orden: Orden;
  onSort: (c: Campo) => void;
}) {
  const activo = orden.campo === campo;
  return (
    <th className="px-2 py-2 text-right font-semibold">
      <button onClick={() => onSort(campo)} className="ml-auto inline-flex items-center gap-1 hover:text-ink">
        {label}
        {activo ? (
          orden.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    </th>
  );
}

function Kpi({
  icon,
  titulo,
  valor,
  nota,
  acento,
}: {
  icon: React.ReactNode;
  titulo: string;
  valor: string;
  nota: string;
  acento?: boolean;
}) {
  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <div
        className={`grid h-10 w-10 place-items-center rounded-xl ${
          acento ? "bg-cyan-400/15 text-cyan-600" : "bg-surface-2 text-ink-soft"
        }`}
      >
        {icon}
      </div>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-muted">{titulo}</p>
      <p className={`tabular mt-0.5 text-xl font-semibold ${acento ? "text-cyan-600" : "text-ink"}`}>
        {valor}
      </p>
      <p className="mt-1 text-xs text-muted">{nota}</p>
    </div>
  );
}
