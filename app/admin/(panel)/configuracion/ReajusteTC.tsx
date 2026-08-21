"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Loader2, RefreshCw } from "lucide-react";
import { bs } from "@/lib/format";
import { reajustarPreciosTC } from "./actions";

function n(v: string): number {
  const x = Number((v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : 0;
}

export default function ReajusteTC({
  tcActual,
  ejemplo,
}: {
  tcActual: number;
  ejemplo: { sku: string; nombre: string; precio_venta: number } | null;
}) {
  const router = useRouter();
  const [nuevo, setNuevo] = useState("");
  const [tocarCosto, setTocarCosto] = useState(true);
  const [tocarVenta, setTocarVenta] = useState(true);
  const [confirmar, setConfirmar] = useState(false);
  const [resultado, setResultado] = useState<{ afectados?: number; factor?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const nuevoTC = n(nuevo);
  const factor = tcActual > 0 && nuevoTC > 0 ? nuevoTC / tcActual : null;
  const pct = factor != null ? (factor - 1) * 100 : null;
  const valido = tcActual > 0 && nuevoTC > 0 && Math.abs((factor ?? 1) - 1) > 0.0001 && (tocarCosto || tocarVenta);

  function aplicar() {
    setError(null);
    start(async () => {
      const r = await reajustarPreciosTC(nuevoTC, tocarCosto, tocarVenta);
      if (r.ok) {
        setResultado({ afectados: r.afectados, factor: r.factor });
        setConfirmar(false);
        setNuevo("");
        router.refresh();
      } else {
        setError(r.error ?? "No se pudo reajustar.");
        setConfirmar(false);
      }
    });
  }

  return (
    <div className="mt-6 rounded-card bg-paper p-5 ring-1 ring-line sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <RefreshCw className="h-4 w-4" /> Reajuste de precios por tipo de cambio
      </h2>
      <p className="mt-1 text-xs text-muted">
        Cuando cambie el dólar, sube o baja <strong>todos</strong> los precios (costo y venta) en la
        misma proporción, manteniendo tus márgenes. Afecta a todos los productos.
      </p>

      {tcActual <= 0 ? (
        <p className="mt-4 rounded-lg bg-stock-low/10 px-3 py-2 text-sm text-stock-low">
          Primero fija un tipo de cambio en el formulario de arriba y guárdalo.
        </p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Tipo de cambio actual</label>
              <div className="tabular rounded-lg bg-surface-2 px-3 py-2.5 text-sm font-semibold text-ink">Bs {tcActual}</div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Nuevo tipo de cambio</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.0001"
                value={nuevo}
                onChange={(e) => { setNuevo(e.target.value); setConfirmar(false); setResultado(null); }}
                placeholder="Ej. 12.00"
                className="tabular w-36 rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus-visible:border-cyan-500"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              <input type="checkbox" checked={tocarCosto} onChange={(e) => { setTocarCosto(e.target.checked); setConfirmar(false); }} className="h-4 w-4 accent-cyan-500" />
              Reajustar costo
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              <input type="checkbox" checked={tocarVenta} onChange={(e) => { setTocarVenta(e.target.checked); setConfirmar(false); }} className="h-4 w-4 accent-cyan-500" />
              Reajustar precios de venta
            </label>
          </div>
          {!tocarCosto && !tocarVenta && nuevoTC > 0 && (
            <p className="mt-2 text-xs text-amber-600">Marca al menos una opción para reajustar.</p>
          )}

          {factor != null && nuevoTC > 0 && (
            <div className="mt-3 space-y-1 rounded-lg bg-surface-2/60 px-3 py-2.5 text-sm">
              <p className="text-ink-soft">
                Factor <span className="tabular font-semibold text-ink">×{factor.toFixed(4)}</span>
                {pct != null && (
                  <span className={`ml-2 font-semibold ${pct >= 0 ? "text-stock-ok" : "text-pink-600"}`}>
                    ({pct >= 0 ? "+" : ""}{pct.toFixed(1)}%)
                  </span>
                )}
              </p>
              {ejemplo && tocarVenta ? (
                <p className="text-xs text-muted">
                  Ej. {ejemplo.sku}: {bs(ejemplo.precio_venta)} → <span className="font-semibold text-ink">{bs(ejemplo.precio_venta * factor)}</span>
                </p>
              ) : (
                <p className="text-xs text-muted">
                  {tocarCosto ? "Se ajustará solo el costo; los precios de venta no cambian." : ""}
                </p>
              )}
            </div>
          )}

          {!confirmar ? (
            <button
              onClick={() => setConfirmar(true)}
              disabled={!valido}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
            >
              <RefreshCw className="h-4 w-4" /> Reajustar precios
            </button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-amber-500/10 px-4 py-3 ring-1 ring-amber-500/30">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
              <span className="text-sm text-ink-soft">Esto cambia el precio de todos los productos. ¿Continuar?</span>
              <button onClick={aplicar} disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-500 disabled:opacity-60">
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Sí, reajustar
              </button>
              <button onClick={() => setConfirmar(false)} disabled={pending} className="rounded-lg px-3 py-2 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2">
                Cancelar
              </button>
            </div>
          )}

          {resultado && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
              <Check className="h-4 w-4" /> {resultado.afectados} producto{resultado.afectados === 1 ? "" : "s"} reajustado
              {resultado.afectados === 1 ? "" : "s"} (factor ×{resultado.factor}).
            </p>
          )}
          {error && <p className="mt-3 text-sm text-pink-600">{error}</p>}
        </>
      )}
    </div>
  );
}
