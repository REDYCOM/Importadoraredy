"use client";

import { useRouter } from "next/navigation";
import { Clock, Search, TrendingUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { CategoriaConHijos, ProductoCard } from "@/lib/types";
import { bs } from "@/lib/format";
import { clsx } from "@/lib/clsx";
import ProductImage from "./ProductImage";

interface Props {
  arbol: CategoriaConHijos[];
  defaultQuery?: string;
  defaultCat?: string;
  className?: string;
}

const POPULARES = ["ESP32", "LM358", "Arduino", "NE555", "10k", "STM32"];
const CLAVE_REC = "redy_recientes";
const MAX_REC = 6;

function leerRecientes(): string[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_REC) ?? "[]");
  } catch {
    return [];
  }
}

export default function SearchBar({ arbol, defaultQuery = "", defaultCat = "", className = "" }: Props) {
  const router = useRouter();
  const [q, setQ] = useState(defaultQuery);
  const [cat, setCat] = useState(defaultCat);
  const [abierto, setAbierto] = useState(false);
  const [sug, setSug] = useState<ProductoCard[]>([]);
  const [recientes, setRecientes] = useState<string[]>([]);
  const [cargando, setCargando] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => setRecientes(leerRecientes()), []);

  // Cerrar al hacer click fuera
  useEffect(() => {
    function fuera(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setAbierto(false);
    }
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, []);

  // Sugerencias en vivo (con debounce)
  useEffect(() => {
    const t = q.trim();
    if (!abierto) return;
    if (t.length < 1) {
      setSug([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    const id = setTimeout(async () => {
      try {
        const { data } = await supabase.rpc("buscar_catalogo", {
          termino: t,
          limite: 8,
          desplazamiento: 0,
        });
        setSug((data ?? []) as ProductoCard[]);
      } catch {
        setSug([]);
      }
      setCargando(false);
    }, 180);
    return () => clearTimeout(id);
  }, [q, abierto]);

  function guardarReciente(term: string) {
    const t = term.trim();
    if (!t) return;
    const nuevos = [t, ...leerRecientes().filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(
      0,
      MAX_REC,
    );
    localStorage.setItem(CLAVE_REC, JSON.stringify(nuevos));
    setRecientes(nuevos);
  }

  function borrarReciente(term: string, e: React.MouseEvent) {
    e.stopPropagation();
    const nuevos = leerRecientes().filter((r) => r !== term);
    localStorage.setItem(CLAVE_REC, JSON.stringify(nuevos));
    setRecientes(nuevos);
  }

  function buscar(term?: string) {
    const t = (term ?? q).trim();
    setAbierto(false);
    if (!t && cat) {
      router.push(`/categoria/${cat}`);
      return;
    }
    if (!t) return;
    guardarReciente(t);
    if (term) setQ(term);
    const params = new URLSearchParams();
    params.set("q", t);
    if (cat) params.set("cat", cat);
    router.push(`/catalogo?${params.toString()}`);
  }

  function irProducto(sku: string) {
    setAbierto(false);
    router.push(`/producto/${encodeURIComponent(sku)}`);
  }

  const conTermino = q.trim().length > 0;

  return (
    <div ref={wrapRef} className={clsx("relative", className)}>
      <div className="rounded-[10px] bg-gradient-to-r from-cyan-400 via-brand-600 to-violet-500 p-[2px] shadow-pop transition-all duration-300 hover:shadow-[0_0_18px_-2px_rgba(34,211,238,0.55)] focus-within:shadow-[0_0_22px_-2px_rgba(34,211,238,0.8)]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          buscar();
        }}
        role="search"
        className="flex w-full items-stretch overflow-hidden rounded-[8px] bg-white"
      >
        <label className="sr-only" htmlFor="buscador">
          Buscar componentes
        </label>
        <select
          aria-label="Categoría"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="hidden shrink-0 cursor-pointer border-r border-line bg-surface-2 px-3 text-sm text-ink-soft outline-none sm:block"
        >
          <option value="">Todas las categorías</option>
          {arbol.map((p) => (
            <optgroup key={p.id} label={p.nombre}>
              <option value={p.slug}>{p.nombre} (todo)</option>
              {p.hijos.map((h) => (
                <option key={h.id} value={h.slug}>
                  {"  "}
                  {h.nombre}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <input
          id="buscador"
          type="search"
          value={q}
          // Reabrir en cualquier interacción: tras usar el buscador una vez el
          // campo conserva el foco, así que onFocus solo no vuelve a dispararse.
          onChange={(e) => {
            setQ(e.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onClick={() => setAbierto(true)}
          placeholder="Busca por número de parte…"
          autoComplete="off"
          className="min-w-0 flex-1 bg-white px-4 py-3 text-[15px] text-ink placeholder:text-muted/80 outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
        <button
          type="submit"
          className="flex shrink-0 items-center gap-2 bg-cyan-400 px-4 font-medium text-brand-950 transition-colors hover:bg-cyan-300 sm:px-5"
        >
          <Search className="h-5 w-5" strokeWidth={2.4} />
          <span className="hidden sm:inline">Buscar</span>
        </button>
      </form>
      </div>

      {abierto && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl bg-white text-left shadow-pop ring-1 ring-line">
          {conTermino ? (
            <div className="max-h-[70vh] overflow-y-auto py-1.5">
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => buscar()}
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-ink-soft hover:bg-surface-2"
              >
                <Search className="h-4 w-4 shrink-0 text-brand-700" />
                Buscar <span className="font-semibold text-ink">«{q.trim()}»</span>
              </button>

              {cargando && sug.length === 0 && (
                <p className="px-4 py-3 text-sm text-muted">Buscando…</p>
              )}

              {sug.length > 0 && (
                <>
                  <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted">
                    Productos
                  </p>
                  <ul>
                    {sug.map((p) => (
                      <li key={p.id}>
                        <button
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => irProducto(p.sku)}
                          className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-surface-2"
                        >
                          <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md bg-white ring-1 ring-line">
                            <ProductImage
                              src={p.imagen_url}
                              alt={p.nombre}
                              sizes="44px"
                              className="h-full w-full"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink">
                              {p.nombre}
                            </span>
                            <span className="font-mono text-xs text-cyan-600">{p.sku}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="tabular block text-sm font-semibold text-ink">
                              {bs(p.precio_venta)}
                            </span>
                            {!p.disponible && (
                              <span className="text-[11px] text-muted">Sin stock</span>
                            )}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {!cargando && sug.length === 0 && (
                <p className="px-4 py-3 text-sm text-muted">
                  Sin coincidencias directas. Pulsa Enter para ver todos los resultados.
                </p>
              )}
            </div>
          ) : (
            <div className="py-2">
              {recientes.length > 0 && (
                <div className="pb-1">
                  <p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wider text-muted">
                    Búsquedas recientes
                  </p>
                  <ul>
                    {recientes.map((r) => (
                      <li key={r}>
                        <button
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => buscar(r)}
                          className="group flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-ink-soft hover:bg-surface-2"
                        >
                          <Clock className="h-4 w-4 shrink-0 text-muted" />
                          <span className="flex-1 truncate">{r}</span>
                          <span
                            onClick={(e) => borrarReciente(r, e)}
                            aria-label={`Quitar ${r}`}
                            className="rounded p-0.5 text-muted opacity-0 hover:bg-line group-hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="px-4 pt-2">
                <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                  <TrendingUp className="h-3.5 w-3.5" /> Populares
                </p>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {POPULARES.map((c) => (
                    <button
                      key={c}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => buscar(c)}
                      className="rounded-full border border-line bg-white px-2.5 py-1 font-mono text-xs text-ink-soft transition-colors hover:border-cyan-400 hover:text-brand-800"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
