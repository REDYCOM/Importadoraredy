import type { FiltrosCatalogo, Orden } from "./types";

export const SPEC_PREFIX = "s_";

export type SearchParams = Record<string, string | string[] | undefined>;

function primero(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

const ORDENES: Orden[] = ["relevancia", "precio_asc", "precio_desc", "nuevo"];

/** Traduce los searchParams de la URL a FiltrosCatalogo. */
export function parseSearchParams(sp: SearchParams, catForzada?: string): FiltrosCatalogo {
  const ordenRaw = primero(sp.orden) as Orden | undefined;
  const pmin = primero(sp.pmin);
  const pmax = primero(sp.pmax);
  const pagina = Number(primero(sp.pagina) ?? "1");

  const specs: Record<string, string> = {};
  for (const [key, value] of Object.entries(sp)) {
    if (key.startsWith(SPEC_PREFIX)) {
      const val = primero(value);
      if (val) specs[key.slice(SPEC_PREFIX.length)] = val;
    }
  }

  return {
    q: primero(sp.q)?.trim() || undefined,
    cat: catForzada ?? (primero(sp.cat) || undefined),
    orden: ordenRaw && ORDENES.includes(ordenRaw) ? ordenRaw : "relevancia",
    pagina: Number.isFinite(pagina) && pagina > 0 ? pagina : 1,
    disponible: primero(sp.disp) === "1" || undefined,
    fabricante: primero(sp.fab) || undefined,
    precioMin: pmin != null && pmin !== "" ? Number(pmin) : undefined,
    precioMax: pmax != null && pmax !== "" ? Number(pmax) : undefined,
    specs: Object.keys(specs).length ? specs : undefined,
  };
}

/** ¿Hay algún filtro activo (además de la categoría base y la búsqueda)? */
export function hayFiltrosActivos(f: FiltrosCatalogo): boolean {
  return Boolean(
    f.disponible ||
      f.fabricante ||
      f.precioMin != null ||
      f.precioMax != null ||
      (f.specs && Object.keys(f.specs).length),
  );
}

export const ETIQUETAS_ORDEN: Record<Orden, string> = {
  relevancia: "Relevancia",
  precio_asc: "Precio: menor a mayor",
  precio_desc: "Precio: mayor a menor",
  nuevo: "Novedades",
};

/** Nombre legible de una clave de especificación. */
export function etiquetaClave(clave: string): string {
  if (clave === "fabricante") return "Fabricante";
  const limpio = clave.replace(/_/g, " ");
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}
