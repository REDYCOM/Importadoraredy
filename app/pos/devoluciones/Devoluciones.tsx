"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Loader2, Minus, Plus, RotateCcw } from "lucide-react";
import { bs } from "@/lib/format";
import {
  devolverItemsPos,
  itemsDeVentaPos,
  type VentaItemPos,
  type VentaPos,
} from "../actions";

const FMT = new Intl.DateTimeFormat("es-BO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const TIPO: Record<string, string> = { publico: "Público", mayorista: "Mayorista", estudiante: "Estudiante" };

export default function Devoluciones({ inicial }: { inicial: VentaPos[] }) {
  const router = useRouter();
  const [sel, setSel] = useState<VentaPos | null>(null);
  const [items, setItems] = useState<VentaItemPos[]>([]);
  const [cargando, setCargando] = useState(false);
  const [cant, setCant] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function abrir(v: VentaPos) {
    setError(null);
    setOkMsg(null);
    setSel(v);
    setCargando(true);
    const its = await itemsDeVentaPos(v.id);
    setItems(its);
    setCant({});
    setCargando(false);
  }
  function volver() {
    setSel(null);
    setItems([]);
    setCant({});
    setError(null);
  }
  function setQty(it: VentaItemPos, delta: number) {
    setCant((prev) => {
      const actual = prev[it.producto_id] ?? 0;
      const nuevo = Math.min(it.cantidad, Math.max(0, actual + delta));
      return { ...prev, [it.producto_id]: nuevo };
    });
  }

  const totalDevuelto = items.reduce((s, it) => s + (cant[it.producto_id] ?? 0) * it.precio_unitario, 0);
  const hayAlgo = Object.values(cant).some((c) => c > 0);

  function confirmar() {
    if (!sel) return;
    setError(null);
    start(async () => {
      const r = await devolverItemsPos(
        sel.id,
        items.map((it) => ({ producto_id: it.producto_id, cantidad: cant[it.producto_id] ?? 0 })),
      );
      if (r.ok) {
        setOkMsg(`Devolución registrada por ${bs(totalDevuelto)}. El stock se repuso.`);
        setSel(null);
        setItems([]);
        setCant({});
        router.refresh();
      } else {
        setError(r.error ?? "No se pudo registrar la devolución.");
      }
    });
  }

  // Detalle de una venta seleccionada
  if (sel) {
    return (
      <div>
        <button onClick={volver} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700">
          <ArrowLeft className="h-4 w-4" /> Ventas
        </button>
        <div className="mt-3 rounded-card bg-paper p-5 ring-1 ring-line">
          <p className="text-sm text-muted">
            Venta del {FMT.format(new Date(sel.creado_en))} · {TIPO[sel.tipo_cliente] ?? sel.tipo_cliente}
          </p>
          <p className="mb-4 text-xs text-muted">Indica cuántas unidades devuelve el cliente de cada producto.</p>

          {cargando ? (
            <p className="py-8 text-center text-muted"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></p>
          ) : (
            <div className="space-y-2">
              {items.map((it) => {
                const q = cant[it.producto_id] ?? 0;
                return (
                  <div key={it.id} className="flex items-center gap-3 rounded-lg bg-surface-2/40 p-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-ink">{it.nombre}</div>
                      <div className="text-xs text-muted">
                        <span className="font-mono text-cyan-600">{it.sku}</span> · vendidas {it.cantidad} · {bs(it.precio_unitario)} c/u
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setQty(it, -1)} disabled={q <= 0} className="grid h-8 w-8 place-items-center rounded-lg ring-1 ring-line hover:bg-white disabled:opacity-40">
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="tabular w-8 text-center text-sm font-semibold text-ink">{q}</span>
                      <button onClick={() => setQty(it, 1)} disabled={q >= it.cantidad} className="grid h-8 w-8 place-items-center rounded-lg ring-1 ring-line hover:bg-white disabled:opacity-40">
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <span className="text-sm text-muted">A devolver</span>
            <span className="tabular text-xl font-bold text-ink">{bs(totalDevuelto)}</span>
          </div>
          <button
            onClick={confirmar}
            disabled={pending || !hayAlgo}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pink-600 px-5 py-3.5 text-base font-semibold text-white transition-colors hover:bg-pink-500 disabled:opacity-50"
          >
            {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <RotateCcw className="h-5 w-5" />}
            Registrar devolución
          </button>
          {error && <p className="mt-2 text-center text-sm text-pink-600">{error}</p>}
        </div>
      </div>
    );
  }

  // Lista de ventas
  return (
    <div>
      {okMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-stock-ok/12 px-4 py-3 text-sm font-medium text-stock-ok">
          <Check className="h-5 w-5" /> {okMsg}
        </div>
      )}
      {inicial.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
          Aún no hay ventas para devolver.
        </div>
      ) : (
        <div className="divide-y divide-line/60 overflow-hidden rounded-card bg-paper ring-1 ring-line">
          {inicial.map((v) => {
            const anulada = v.estado === "anulada";
            return (
              <button
                key={v.id}
                onClick={() => !anulada && abrir(v)}
                disabled={anulada}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/50 disabled:opacity-50"
              >
                <div>
                  <div className="text-sm font-medium text-ink">{FMT.format(new Date(v.creado_en))}</div>
                  <div className="text-xs text-muted">{TIPO[v.tipo_cliente] ?? v.tipo_cliente} · {v.num_items} producto{v.num_items === 1 ? "" : "s"}</div>
                </div>
                <div className="text-right">
                  <div className="tabular text-sm font-semibold text-ink">{bs(v.total)}</div>
                  {anulada ? <span className="text-xs text-pink-600">anulada</span> : <span className="text-xs text-cyan-600">devolver →</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
