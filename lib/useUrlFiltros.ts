"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * Utilidades para leer y modificar los filtros en la URL desde el cliente,
 * preservando el resto de parámetros y reiniciando la paginación al filtrar.
 */
export function useUrlFiltros() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const get = useCallback((key: string) => searchParams.get(key), [searchParams]);

  const setParams = useCallback(
    (cambios: Record<string, string | null>, opts?: { reiniciarPagina?: boolean }) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(cambios)) {
        if (value == null || value === "") params.delete(key);
        else params.set(key, value);
      }
      if (opts?.reiniciarPagina !== false) params.delete("pagina");
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const toggle = useCallback(
    (key: string, value: string) => {
      const actual = searchParams.get(key);
      setParams({ [key]: actual === value ? null : value });
    },
    [searchParams, setParams],
  );

  return { get, setParams, toggle, searchParams, pathname };
}
