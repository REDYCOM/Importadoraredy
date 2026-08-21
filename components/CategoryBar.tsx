"use client";

import Link from "next/link";
import { ChevronDown, Home, LayoutGrid, X } from "lucide-react";
import { useState } from "react";
import type { CategoriaConHijos } from "@/lib/types";

export default function CategoryBar({ arbol }: { arbol: CategoriaConHijos[] }) {
  const [drawer, setDrawer] = useState(false);

  return (
    <nav aria-label="Categorías" className="border-t border-white/10">
      <div className="mx-auto flex w-full max-w-[1400px] items-center px-4 sm:px-6 lg:px-8">
        {/* Móvil: Inicio + drawer */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 py-2.5 pr-4 text-sm font-medium text-white lg:hidden"
        >
          <Home className="h-4 w-4" />
          Inicio
        </Link>
        <button
          type="button"
          onClick={() => setDrawer(true)}
          className="inline-flex items-center gap-2 py-2.5 text-sm font-medium text-white lg:hidden"
        >
          <LayoutGrid className="h-4 w-4" />
          Todas las categorías
        </button>

        {/* Desktop: lista con desplegables */}
        <ul className="hidden items-center lg:flex">
          <li>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-white/85 transition-colors hover:text-white"
            >
              <Home className="h-4 w-4" />
              Inicio
            </Link>
          </li>
          {arbol.map((p) => (
            <li key={p.id} className="group relative">
              <Link
                href={`/categoria/${p.slug}`}
                className="inline-flex items-center gap-1 px-3 py-2.5 text-sm font-medium text-white/85 transition-colors hover:text-white"
              >
                {p.nombre}
                {p.hijos.length > 0 && (
                  <ChevronDown className="h-3.5 w-3.5 opacity-70 transition-transform duration-200 group-hover:rotate-180" />
                )}
              </Link>
              {p.hijos.length > 0 && (
                <div className="invisible absolute left-0 top-full z-40 min-w-56 translate-y-1 rounded-xl bg-white p-1.5 opacity-0 shadow-pop ring-1 ring-line transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                  {p.hijos.map((h) => (
                    <Link
                      key={h.id}
                      href={`/categoria/${h.slug}`}
                      className="block rounded-lg px-3 py-2 text-sm text-ink-soft transition-colors hover:bg-surface-2 hover:text-brand-800"
                    >
                      {h.nombre}
                    </Link>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Drawer móvil */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-brand-950/60 backdrop-blur-sm"
            onClick={() => setDrawer(false)}
          />
          <div className="absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white shadow-pop">
            <div className="circuit-band flex items-center justify-between px-4 py-3">
              <span className="text-sm font-semibold text-white">Categorías</span>
              <button
                onClick={() => setDrawer(false)}
                aria-label="Cerrar"
                className="rounded-lg p-1.5 text-white/90 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="p-2">
              {arbol.map((p) => (
                <li key={p.id} className="py-1">
                  <Link
                    href={`/categoria/${p.slug}`}
                    onClick={() => setDrawer(false)}
                    className="block rounded-lg px-3 py-2 text-[15px] font-semibold text-brand-900 hover:bg-surface-2"
                  >
                    {p.nombre}
                  </Link>
                  {p.hijos.length > 0 && (
                    <ul className="ml-3 border-l border-line pl-2">
                      {p.hijos.map((h) => (
                        <li key={h.id}>
                          <Link
                            href={`/categoria/${h.slug}`}
                            onClick={() => setDrawer(false)}
                            className="block rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-surface-2"
                          >
                            {h.nombre}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </nav>
  );
}
