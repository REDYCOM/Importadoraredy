"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { PrecioVolumen } from "@/lib/types";
import { bs, precioParaCantidad, rangoEscala } from "@/lib/format";
import { clsx } from "@/lib/clsx";
import AddButton from "./AddButton";

interface Props {
  sku: string;
  nombre: string;
  precioVenta: number;
  escalas: PrecioVolumen[];
  disponible: boolean;
  unidad: string;
  imagen: string | null;
}

export default function PanelCompra({
  sku,
  nombre,
  precioVenta,
  escalas,
  disponible,
  unidad,
  imagen,
}: Props) {
  const [cantidad, setCantidad] = useState(1);
  const precioUnit = precioParaCantidad(cantidad, escalas, precioVenta);
  const subtotal = precioUnit * cantidad;
  const ahorro = precioVenta > 0 ? Math.round((1 - precioUnit / precioVenta) * 100) : 0;

  function set(n: number) {
    setCantidad(Math.max(1, Math.min(999999, Math.floor(n) || 1)));
  }

  const escalaActiva = (e: PrecioVolumen) =>
    cantidad >= e.cantidad_minima &&
    (e.cantidad_maxima == null || cantidad <= e.cantidad_maxima);

  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      {/* Precio aplicado */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-muted">
            Precio unitario
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="tabular text-3xl font-bold text-ink">{bs(precioUnit)}</span>
            <span className="text-sm text-muted">/ {unidad}</span>
          </div>
          {ahorro > 0 && (
            <span className="mt-1 inline-flex items-center rounded-md bg-pink-500/10 px-1.5 py-0.5 text-xs font-semibold text-pink-600">
              −{ahorro}% por volumen
            </span>
          )}
        </div>
      </div>

      {/* Tabla de escalas */}
      {escalas.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-lg ring-1 ring-line">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-3 py-2 font-semibold">Cantidad</th>
                <th className="px-3 py-2 text-right font-semibold">Precio c/u</th>
              </tr>
            </thead>
            <tbody>
              {escalas.map((e) => {
                const activa = escalaActiva(e);
                return (
                  <tr
                    key={e.id}
                    className={clsx(
                      "border-t border-line transition-colors",
                      activa ? "bg-cyan-400/10" : "bg-white",
                    )}
                  >
                    <td className="tabular px-3 py-2 font-medium text-ink-soft">
                      {rangoEscala(e)}
                      {activa && (
                        <span className="ml-2 rounded bg-cyan-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          actual
                        </span>
                      )}
                    </td>
                    <td className="tabular px-3 py-2 text-right font-semibold text-ink">
                      {bs(e.precio_unitario)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Selector de cantidad */}
      <div className="mt-5">
        <div className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted">
          Cantidad
        </div>
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center rounded-lg ring-1 ring-line-strong">
            <button
              type="button"
              onClick={() => set(cantidad - 1)}
              aria-label="Restar"
              className="grid h-11 w-11 place-items-center rounded-l-lg text-ink-soft transition-colors hover:bg-surface-2 disabled:text-line-strong"
              disabled={cantidad <= 1}
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              min={1}
              value={cantidad}
              onChange={(e) => set(Number(e.target.value))}
              className="tabular h-11 w-16 border-x border-line bg-white text-center text-base font-semibold text-ink outline-none focus-visible:bg-surface-2"
            />
            <button
              type="button"
              onClick={() => set(cantidad + 1)}
              aria-label="Sumar"
              className="grid h-11 w-11 place-items-center rounded-r-lg text-ink-soft transition-colors hover:bg-surface-2"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="text-sm text-muted">
            Subtotal:{" "}
            <span className="tabular text-base font-semibold text-ink">{bs(subtotal)}</span>
          </div>
        </div>
      </div>

      {/* Agregar */}
      <div className="mt-5">
        <AddButton
          full
          item={{ sku, nombre, precioBase: precioVenta, escalas, imagen }}
          cantidad={cantidad}
          disabled={!disponible}
        />
        {!disponible && (
          <p className="mt-2 text-center text-sm text-muted">
            Sin stock por ahora. Consulta disponibilidad por WhatsApp.
          </p>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-muted">Precios en Bs · IVA incluido</p>
    </div>
  );
}
