"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import type { GrupoFaceta } from "@/lib/types";
import { useUrlFiltros } from "@/lib/useUrlFiltros";
import { SPEC_PREFIX } from "@/lib/params";
import FiltrosContenido from "./FiltrosContenido";

export default function FiltrosMovil({ facetas }: { facetas: GrupoFaceta[] }) {
  const [abierto, setAbierto] = useState(false);
  const { searchParams } = useUrlFiltros();

  const activos =
    ["disp", "pmin", "pmax", "fab"].filter((k) => searchParams.get(k)).length +
    facetas.filter((g) =>
      searchParams.get(g.clave === "fabricante" ? "fab" : SPEC_PREFIX + g.clave),
    ).length;

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:border-line-strong lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4 text-brand-700" />
        Filtros
        {activos > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-cyan-400 px-1 text-[11px] font-bold text-brand-950 tabular">
            {activos}
          </span>
        )}
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm"
            onClick={() => setAbierto(false)}
          />
          <div className="absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col bg-white shadow-pop">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="text-sm font-semibold text-ink">Filtros</span>
              <button
                onClick={() => setAbierto(false)}
                aria-label="Cerrar"
                className="rounded-lg p-1.5 text-muted hover:bg-surface-2"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <FiltrosContenido facetas={facetas} />
            </div>
            <div className="border-t border-line p-3">
              <button
                onClick={() => setAbierto(false)}
                className="w-full rounded-lg bg-cyan-400 py-2.5 text-sm font-semibold text-brand-950 hover:bg-cyan-300"
              >
                Ver resultados
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
