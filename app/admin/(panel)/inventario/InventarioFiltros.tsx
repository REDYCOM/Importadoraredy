"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

const SELECT = "rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500";

export default function InventarioFiltros() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");

  const estado = sp.get("estado") ?? "todos";
  const stock = sp.get("stock") ?? "todos";
  const orden = sp.get("orden") ?? "nombre";

  function push(cambios: Record<string, string | null>) {
    const params = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (v == null || v === "" || v === "todos" || v === "nombre") params.delete(k);
      else params.set(k, v);
    }
    params.delete("pagina"); // vuelve a la página 1 al cambiar un filtro
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          push({ q });
        }}
        className="flex min-w-0 flex-1 items-center gap-2"
      >
        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por código o nombre…"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm outline-none focus-visible:border-cyan-500"
          />
        </div>
        <button className="rounded-lg bg-brand-800 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Buscar
        </button>
      </form>

      <select value={stock} onChange={(e) => push({ stock: e.target.value })} className={SELECT} aria-label="Filtrar por stock">
        <option value="todos">Stock: todos</option>
        <option value="con">Con stock</option>
        <option value="sin">Sin stock</option>
        <option value="bajo">Bajo mínimo</option>
      </select>

      <select value={estado} onChange={(e) => push({ estado: e.target.value })} className={SELECT} aria-label="Filtrar por estado">
        <option value="todos">Estado: todos</option>
        <option value="activos">Activos</option>
        <option value="inactivos">Inactivos</option>
      </select>

      <select value={orden} onChange={(e) => push({ orden: e.target.value })} className={SELECT} aria-label="Ordenar">
        <option value="nombre">Ordenar: nombre</option>
        <option value="stock_desc">Stock: mayor a menor</option>
        <option value="stock_asc">Stock: menor a mayor</option>
      </select>
    </div>
  );
}
