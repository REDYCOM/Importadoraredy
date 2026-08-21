import type { EscalaMin, PrecioVolumen } from "./types";

const nf = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "Bs 1,234.56" */
export function bs(n: number): string {
  return `Bs ${nf.format(n)}`;
}

/** "1,234.56" sin prefijo */
export function num(n: number): string {
  return nf.format(n);
}

/** Etiqueta de rango de una escala: "1–9", "10–99", "100+". */
export function rangoEscala(p: Pick<PrecioVolumen, "cantidad_minima" | "cantidad_maxima">): string {
  if (p.cantidad_maxima == null) return `${p.cantidad_minima}+`;
  if (p.cantidad_maxima === p.cantidad_minima) return `${p.cantidad_minima}`;
  return `${p.cantidad_minima}–${p.cantidad_maxima}`;
}

/**
 * Precio unitario aplicable a una cantidad según las escalas de volumen.
 * Si no hay escala que cubra la cantidad, usa el precio base de respaldo.
 */
export function precioParaCantidad(
  cantidad: number,
  escalas: EscalaMin[] | undefined | null,
  precioBase: number,
): number {
  if (!escalas || escalas.length === 0) return precioBase;
  const match = escalas.find(
    (e) =>
      cantidad >= e.cantidad_minima &&
      (e.cantidad_maxima == null || cantidad <= e.cantidad_maxima),
  );
  return match ? match.precio_unitario : precioBase;
}
