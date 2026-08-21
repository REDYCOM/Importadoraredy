"use client";

import Link from "next/link";
import { ChevronDown, LayoutGrid } from "lucide-react";
import { useState } from "react";
import type { CategoriaConHijos } from "@/lib/types";
import { clsx } from "@/lib/clsx";

export default function CategoriaSidebar({ arbol }: { arbol: CategoriaConHijos[] }) {
  const [abierta, setAbierta] = useState<string | null>(arbol[0]?.id ?? null);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-paper ring-1 ring-line">
      <div className="circuit-band flex items-center gap-2 px-4 py-3 text-white">
        <LayoutGrid className="h-4 w-4 text-cyan-400" />
        <span className="text-sm font-semibold">Todas las categorías</span>
      </div>

      <ul className="flex-1 overflow-y-auto py-1">
        {arbol.map((cat) => {
          const expandida = abierta === cat.id;
          return (
            <li key={cat.id} className="border-b border-line/60 last:border-b-0">
              <div className="flex items-center">
                <Link
                  href={`/categoria/${cat.slug}`}
                  className="flex-1 truncate px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:text-brand-800"
                >
                  {cat.nombre}
                </Link>
                {cat.hijos.length > 0 && (
                  <button
                    onClick={() => setAbierta(expandida ? null : cat.id)}
                    aria-label={expandida ? "Contraer" : "Expandir"}
                    aria-expanded={expandida}
                    className="grid h-10 w-10 shrink-0 place-items-center text-muted hover:text-brand-700"
                  >
                    <ChevronDown
                      className={clsx("h-4 w-4 transition-transform duration-200", expandida && "rotate-180")}
                    />
                  </button>
                )}
              </div>
              {cat.hijos.length > 0 && (
                <div
                  className={clsx(
                    "grid transition-all duration-200 ease-out",
                    expandida ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <ul className="overflow-hidden">
                    {cat.hijos.map((h) => (
                      <li key={h.id}>
                        <Link
                          href={`/categoria/${h.slug}`}
                          className="block truncate py-2 pl-8 pr-4 text-sm text-ink-soft transition-colors hover:bg-surface-2 hover:text-brand-800"
                        >
                          {h.nombre}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
