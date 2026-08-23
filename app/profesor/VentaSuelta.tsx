"use client";

import { useRef, useState, useTransition } from "react";
import { Banknote, Check, Loader2, MapPin, Minus, Plus, QrCode, Search, Trash2 } from "lucide-react";
import { bs } from "@/lib/format";
import ProductImage from "@/components/ProductImage";
import { buscarProductoSuelto, venderSuelto } from "./actions";
import type { LineaSuelta, ProductoSuelto } from "./tipos";

/**
 * Venta de material fuera del kit. A diferencia del kit, aquí se cobra el
 * precio normal al público: el precio escolar es un beneficio del kit.
 */
export default function VentaSuelta() {
  const [termino, setTermino] = useState("");
  const [sug, setSug] = useState<ProductoSuelto[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [lineas, setLineas] = useState<LineaSuelta[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  function buscar(t: string) {
    setTermino(t);
    if (timer.current) clearTimeout(timer.current);
    if (t.trim().length < 1) { setSug([]); return; }
    setBuscando(true);
    timer.current = setTimeout(async () => {
      setSug(await buscarProductoSuelto(t));
      setBuscando(false);
    }, 250);
  }

  function agregar(p: ProductoSuelto) {
    setHecho(null);
    setLineas((prev) => {
      const i = prev.findIndex((l) => l.id === p.id);
      if (i >= 0) {
        return prev.map((l, x) => (x === i ? { ...l, cantidad: Math.min(l.cantidad + 1, l.stock) } : l));
      }
      return [...prev, { ...p, cantidad: 1 }];
    });
    setTermino("");
    setSug([]);
    campo.current?.focus();
  }

  function cantidad(id: string, delta: number) {
    setLineas((prev) =>
      prev.map((l) => (l.id === id ? { ...l, cantidad: Math.max(1, Math.min(l.cantidad + delta, l.stock)) } : l)),
    );
  }

  const total = lineas.reduce((s, l) => s + l.precio_venta * l.cantidad, 0);

  function cobrar(metodo: string) {
    setError(null);
    setHecho(null);
    start(async () => {
      const r = await venderSuelto(
        lineas.map((l) => ({ producto_id: l.id, cantidad: l.cantidad, precio_unitario: l.precio_venta })),
        metodo,
      );
      if (r.ok) {
        setHecho(`Venta registrada · ${bs(total)} en ${metodo === "qr" ? "QR" : "efectivo"}`);
        setLineas([]);
        campo.current?.focus();
      } else setError(r.error ?? "No se pudo registrar la venta.");
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
      {/* Buscador */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-1 text-sm font-semibold text-ink">Material fuera del kit</h2>
        <p className="mb-3 text-xs text-muted">
          Se cobra al <strong>precio normal al público</strong>. El precio escolar solo aplica a los
          materiales del kit.
        </p>

        <div className="relative">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-cyan-500">
            <Search className="h-4 w-4 shrink-0 text-muted" />
            <input
              ref={campo}
              value={termino}
              onChange={(e) => buscar(e.target.value)}
              placeholder="Buscar por código o nombre…"
              className="w-full bg-transparent text-sm outline-none"
            />
            {buscando && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
          </div>
        </div>

        {sug.length > 0 && (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {sug.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => agregar(p)}
                  disabled={p.stock <= 0}
                  className="flex w-full items-center gap-3 rounded-lg p-2 text-left ring-1 ring-line hover:bg-surface-2 disabled:opacity-50"
                >
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-white ring-1 ring-line">
                    <ProductImage src={p.imagen_url} alt={p.nombre} sizes="48px" className="h-full w-full" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink">{p.nombre}</span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs text-cyan-600">{p.sku}</span>
                      {p.ubicacion && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-700">
                          <MapPin className="h-3 w-3" /> {p.ubicacion}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="tabular block text-sm font-semibold text-ink">{bs(p.precio_venta)}</span>
                    <span className="text-xs text-muted">{p.stock > 0 ? `${p.stock} disp.` : "sin stock"}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Carrito */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-3 text-sm font-semibold text-ink">Por cobrar</h2>

        {lineas.length === 0 ? (
          <p className="rounded-lg bg-surface-2/50 px-4 py-6 text-center text-sm text-muted">
            Busca un producto y tócalo para agregarlo.
          </p>
        ) : (
          <ul className="space-y-2">
            {lineas.map((l) => (
              <li key={l.id} className="flex items-center gap-2 border-b border-line/60 pb-2 last:border-0">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{l.nombre}</span>
                  <span className="tabular text-xs text-muted">{bs(l.precio_venta)} c/u</span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <button onClick={() => cantidad(l.id, -1)} aria-label="Menos" className="rounded p-1 text-muted ring-1 ring-line hover:bg-surface-2">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tabular w-7 text-center text-sm font-medium text-ink">{l.cantidad}</span>
                  <button onClick={() => cantidad(l.id, 1)} disabled={l.cantidad >= l.stock} aria-label="Más" className="rounded p-1 text-muted ring-1 ring-line hover:bg-surface-2 disabled:opacity-40">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </span>
                <span className="tabular w-20 shrink-0 text-right text-sm font-semibold text-ink">
                  {bs(l.precio_venta * l.cantidad)}
                </span>
                <button
                  onClick={() => setLineas((p) => p.filter((x) => x.id !== l.id))}
                  aria-label="Quitar"
                  className="shrink-0 text-muted hover:text-pink-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {lineas.length > 0 && (
          <>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
              <span className="text-sm text-muted">Total</span>
              <span className="tabular text-xl font-semibold text-ink">{bs(total)}</span>
            </div>
            <div className="mt-3 grid gap-2">
              <button
                onClick={() => cobrar("efectivo")}
                disabled={pending}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-800 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Banknote className="h-4 w-4" />}
                Cobrar en efectivo
              </button>
              <button
                onClick={() => cobrar("qr")}
                disabled={pending}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-3 text-sm font-semibold text-brand-950 hover:bg-cyan-300 disabled:opacity-60"
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />}
                Cobrar por QR
              </button>
            </div>
          </>
        )}

        {hecho && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
            <Check className="h-4 w-4" /> {hecho}
          </p>
        )}
        {error && <p className="mt-3 text-sm text-pink-600">{error}</p>}
      </div>
    </div>
  );
}
