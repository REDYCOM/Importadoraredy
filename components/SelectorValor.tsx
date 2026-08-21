"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

interface Opcion {
  sku: string;
  valor: string;
  disponible: boolean;
}

/** Desplegable de valores (ej. resistencias): al elegir uno, va a ese producto. */
export default function SelectorValor({
  opciones,
  actual,
}: {
  opciones: Opcion[];
  actual: string;
}) {
  const router = useRouter();

  return (
    <div>
      <label htmlFor="selector-valor" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
        Valor
      </label>
      <div className="relative">
        <select
          id="selector-valor"
          value={actual}
          onChange={(e) => router.push(`/producto/${encodeURIComponent(e.target.value)}`)}
          className="w-full cursor-pointer appearance-none rounded-lg border border-line-strong bg-white py-2.5 pl-3 pr-9 text-sm font-medium text-ink outline-none transition-colors hover:border-brand-700 focus-visible:border-cyan-500"
        >
          {opciones.map((o) => (
            <option key={o.sku} value={o.sku}>
              {o.valor}
              {!o.disponible ? " — sin stock" : ""}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}
