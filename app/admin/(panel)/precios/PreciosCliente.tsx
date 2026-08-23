"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowRight, Check, Loader2, TrendingDown, TrendingUp } from "lucide-react";
import { bs } from "@/lib/format";
import { LETRAS, type LetraMargen } from "@/lib/margenes";
import { aplicarSugeridos, cambiarLetra, revisarPrecios, type FilaPrecio } from "./actions";

const pct = (n: number) => `${(n * 100).toFixed(0)}%`;

export default function PreciosCliente() {
  const [soloDesviados, setSoloDesviados] = useState(true);
  const [filas, setFilas] = useState<FilaPrecio[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [hecho, setHecho] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function cargar() {
    start(async () => {
      setFilas(await revisarPrecios(soloDesviados));
      setSel([]);
    });
  }
  useEffect(cargar, [soloDesviados]);

  function aplicar() {
    setError(null);
    setHecho(null);
    start(async () => {
      const r = await aplicarSugeridos(sel);
      if (!r.ok) { setError(r.error ?? "No se pudo aplicar."); return; }
      setHecho(r.aplicados ?? 0);
      cargar();
    });
  }

  const todos = filas.length > 0 && sel.length === filas.length;

  return (
    <div className="space-y-4">
      <div className="rounded-card bg-paper p-4 ring-1 ring-line">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={soloDesviados}
              onChange={(e) => setSoloDesviados(e.target.checked)}
              className="h-4 w-4 accent-cyan-500"
            />
            Solo los que se apartan de su margen
          </label>
          <div className="flex items-center gap-2">
            {pending && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
            <button
              onClick={() => setSel(todos ? [] : filas.map((f) => f.id))}
              disabled={filas.length === 0}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-50"
            >
              {todos ? "Quitar selección" : "Seleccionar todos"}
            </button>
            <button
              onClick={aplicar}
              disabled={pending || sel.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              Aplicar sugeridos ({sel.length})
            </button>
          </div>
        </div>
      </div>

      {hecho !== null && (
        <p className="inline-flex items-center gap-1.5 rounded-lg bg-stock-ok/10 px-3 py-2 text-sm font-medium text-stock-ok">
          <Check className="h-4 w-4" /> {hecho} precio(s) actualizado(s).
        </p>
      )}
      {error && <p className="rounded-lg bg-pink-500/5 px-3 py-2 text-sm text-pink-700 ring-1 ring-pink-500/20">{error}</p>}

      <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-3 py-3"></th>
              <th className="px-3 py-3 font-semibold">Producto</th>
              <th className="px-2 py-3 text-center font-semibold">Rot.</th>
              <th className="px-2 py-3 text-right font-semibold">Costo</th>
              <th className="px-2 py-3 text-right font-semibold">Precio hoy</th>
              <th className="px-2 py-3 text-right font-semibold">Sugerido</th>
              <th className="px-2 py-3 text-right font-semibold">Margen hoy</th>
              <th className="px-2 py-3 text-right font-semibold">Objetivo</th>
              <th className="px-2 py-3 text-right font-semibold">Stock</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const caro = f.desvio > 0;
              return (
                <tr key={f.id} className="border-b border-line/50 last:border-0 hover:bg-surface-2/40">
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={sel.includes(f.id)}
                      onChange={(e) => setSel((s) => (e.target.checked ? [...s, f.id] : s.filter((x) => x !== f.id)))}
                      className="h-4 w-4 accent-cyan-500"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-mono text-xs text-cyan-600">{f.sku}</div>
                    <div className="line-clamp-1 text-ink">{f.nombre}</div>
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <select
                      value={f.margen}
                      onChange={(e) =>
                        start(async () => {
                          await cambiarLetra(f.id, e.target.value as LetraMargen);
                          cargar();
                        })
                      }
                      className="rounded-md border border-line bg-white px-1.5 py-1 text-xs font-bold text-ink outline-none focus-visible:border-cyan-500"
                    >
                      {LETRAS.map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </td>
                  <td className="tabular px-2 py-2.5 text-right text-muted">{bs(f.costo)}</td>
                  <td className="tabular px-2 py-2.5 text-right font-medium text-ink">{bs(f.precioVenta)}</td>
                  <td className="tabular px-2 py-2.5 text-right">
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-800">
                      <ArrowRight className="h-3 w-3" /> {bs(f.sugeridoVenta)}
                    </span>
                  </td>
                  <td className="tabular px-2 py-2.5 text-right">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        f.margenActual < f.margenObjetivo ? "text-pink-600" : "text-stock-ok"
                      }`}
                    >
                      {caro ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {pct(f.margenActual)}
                    </span>
                  </td>
                  <td className="tabular px-2 py-2.5 text-right text-muted">{pct(f.margenObjetivo)}</td>
                  <td className="tabular px-2 py-2.5 text-right text-muted">{f.stock}</td>
                </tr>
              );
            })}
            {!pending && filas.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-muted">
                  {soloDesviados
                    ? "Todos los precios están donde deberían según su rotación."
                    : "No hay productos con costo cargado."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
