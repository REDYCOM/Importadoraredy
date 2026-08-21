"use client";

import { ArrowUpDown } from "lucide-react";
import { useUrlFiltros } from "@/lib/useUrlFiltros";
import { ETIQUETAS_ORDEN } from "@/lib/params";
import type { Orden } from "@/lib/types";

export default function BarraOrden() {
  const { get, setParams } = useUrlFiltros();
  const actual = (get("orden") as Orden) ?? "relevancia";

  return (
    <label className="inline-flex items-center gap-2 text-sm text-ink-soft">
      <ArrowUpDown className="h-4 w-4 text-muted" />
      <span className="hidden sm:inline">Ordenar</span>
      <select
        value={actual}
        onChange={(e) => setParams({ orden: e.target.value })}
        className="cursor-pointer rounded-lg border border-line bg-white py-1.5 pl-2.5 pr-8 text-sm font-medium text-ink outline-none transition-colors hover:border-line-strong focus-visible:border-cyan-500"
      >
        {(Object.keys(ETIQUETAS_ORDEN) as Orden[]).map((o) => (
          <option key={o} value={o}>
            {ETIQUETAS_ORDEN[o]}
          </option>
        ))}
      </select>
    </label>
  );
}
