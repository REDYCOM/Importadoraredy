"use client";

import { useState } from "react";
import { Check, SlidersHorizontal } from "lucide-react";
import type { GrupoFaceta } from "@/lib/types";
import { useUrlFiltros } from "@/lib/useUrlFiltros";
import { etiquetaClave, SPEC_PREFIX } from "@/lib/params";
import { clsx } from "@/lib/clsx";

/** Devuelve el nombre del parámetro de URL para una faceta. */
function paramDe(clave: string): string {
  return clave === "fabricante" ? "fab" : SPEC_PREFIX + clave;
}

export default function FiltrosContenido({ facetas }: { facetas: GrupoFaceta[] }) {
  const { get, setParams, toggle, searchParams } = useUrlFiltros();

  const hayAlgo =
    facetas.length > 0 ||
    get("disp") ||
    get("pmin") ||
    get("pmax");

  function limpiar() {
    const claves = ["disp", "pmin", "pmax", "fab"];
    facetas.forEach((g) => claves.push(paramDe(g.clave)));
    const cambios: Record<string, null> = {};
    claves.forEach((k) => (cambios[k] = null));
    setParams(cambios);
  }

  const filtrosActivos =
    ["disp", "pmin", "pmax", "fab"].filter((k) => searchParams.get(k)).length +
    facetas.filter((g) => searchParams.get(paramDe(g.clave))).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <SlidersHorizontal className="h-4 w-4 text-brand-700" />
          Filtros
        </h2>
        {filtrosActivos > 0 && (
          <button
            onClick={limpiar}
            className="text-xs font-medium text-cyan-600 hover:text-cyan-500"
          >
            Limpiar ({filtrosActivos})
          </button>
        )}
      </div>

      {/* Disponibilidad */}
      <FiltroBloque titulo="Disponibilidad">
        <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-ink-soft">
          <Casilla activo={get("disp") === "1"} onClick={() => toggle("disp", "1")} />
          Solo disponibles
        </label>
      </FiltroBloque>

      {/* Precio */}
      <FiltroBloque titulo="Precio (Bs)">
        <RangoPrecio
          min={get("pmin") ?? ""}
          max={get("pmax") ?? ""}
          onAplicar={(min, max) => setParams({ pmin: min || null, pmax: max || null })}
        />
      </FiltroBloque>

      {/* Facetas dinámicas por especificación + fabricante */}
      {facetas.map((g) => (
        <FacetaBloque
          key={g.clave}
          grupo={g}
          param={paramDe(g.clave)}
          seleccionado={get(paramDe(g.clave))}
          onToggle={(valor) => toggle(paramDe(g.clave), valor)}
        />
      ))}

      {!hayAlgo && (
        <p className="text-sm text-muted">No hay filtros disponibles en esta vista.</p>
      )}
    </div>
  );
}

function FiltroBloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-4 first:border-t-0 first:pt-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{titulo}</h3>
      {children}
    </div>
  );
}

function FacetaBloque({
  grupo,
  seleccionado,
  onToggle,
}: {
  grupo: GrupoFaceta;
  param: string;
  seleccionado: string | null;
  onToggle: (valor: string) => void;
}) {
  const [expandido, setExpandido] = useState(false);
  const LIMITE = 6;
  const valores = expandido ? grupo.valores : grupo.valores.slice(0, LIMITE);

  return (
    <FiltroBloque titulo={etiquetaClave(grupo.clave)}>
      <ul className="space-y-0.5">
        {valores.map((v) => {
          const activo = seleccionado === v.valor;
          return (
            <li key={v.valor}>
              <button
                onClick={() => onToggle(v.valor)}
                className={clsx(
                  "flex w-full items-center gap-2.5 rounded-md px-1 py-1.5 text-left text-sm transition-colors",
                  activo ? "text-brand-800" : "text-ink-soft hover:bg-surface-2",
                )}
              >
                <Casilla activo={activo} />
                <span className="flex-1 truncate">{v.valor}</span>
                <span className="tabular text-xs text-muted">{v.cantidad}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {grupo.valores.length > LIMITE && (
        <button
          onClick={() => setExpandido((e) => !e)}
          className="mt-1 text-xs font-medium text-cyan-600 hover:text-cyan-500"
        >
          {expandido ? "Ver menos" : `Ver ${grupo.valores.length - LIMITE} más`}
        </button>
      )}
    </FiltroBloque>
  );
}

function Casilla({ activo, onClick }: { activo: boolean; onClick?: () => void }) {
  return (
    <span
      onClick={onClick}
      className={clsx(
        "grid h-4 w-4 shrink-0 place-items-center rounded border transition-colors",
        activo ? "border-cyan-500 bg-cyan-500 text-white" : "border-line-strong bg-white",
      )}
    >
      {activo && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
  );
}

function RangoPrecio({
  min,
  max,
  onAplicar,
}: {
  min: string;
  max: string;
  onAplicar: (min: string, max: string) => void;
}) {
  const [lMin, setLMin] = useState(min);
  const [lMax, setLMax] = useState(max);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onAplicar(lMin, lMax);
      }}
      className="flex items-center gap-2"
    >
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        value={lMin}
        onChange={(e) => setLMin(e.target.value)}
        placeholder="mín"
        className="tabular w-full min-w-0 rounded-md border border-line bg-white px-2 py-1.5 text-sm outline-none focus-visible:border-cyan-500"
      />
      <span className="text-muted">–</span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        value={lMax}
        onChange={(e) => setLMax(e.target.value)}
        placeholder="máx"
        className="tabular w-full min-w-0 rounded-md border border-line bg-white px-2 py-1.5 text-sm outline-none focus-visible:border-cyan-500"
      />
      <button
        type="submit"
        className="shrink-0 rounded-md bg-brand-800 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
      >
        OK
      </button>
    </form>
  );
}
