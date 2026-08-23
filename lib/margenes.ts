/**
 * Margen de ganancia por rotación (A/B/C).
 *
 * A rota mucho y vive con menos margen; C rota poco, tiene el capital parado y
 * necesita más. Cada producto lleva una letra y de ahí salen sus dos precios.
 *
 * El margen es sobre el PRECIO DE VENTA, no un recargo sobre el costo:
 *
 *     precio = costo / (1 − margen)
 *
 * Un margen del 40% NO es multiplicar por 1,4 sino por 1,667. Dicho de otra
 * forma: de cada Bs 100 vendidos, Bs 40 son ganancia. Es la misma definición
 * que usan los reportes del sistema.
 */

export type LetraMargen = "A" | "B" | "C";

export const LETRAS: LetraMargen[] = ["A", "B", "C"];

export const DESCRIPCION_LETRA: Record<LetraMargen, string> = {
  A: "Rota mucho · margen bajo",
  B: "Rotación media",
  C: "Rota poco · margen alto",
};

export interface TablaMargenes {
  margen_a_unidad: number;
  margen_a_mayor: number;
  margen_b_unidad: number;
  margen_b_mayor: number;
  margen_c_unidad: number;
  margen_c_mayor: number;
}

export const MARGENES_POR_DEFECTO: TablaMargenes = {
  margen_a_unidad: 0.4,
  margen_a_mayor: 0.25,
  margen_b_unidad: 0.5,
  margen_b_mayor: 0.35,
  margen_c_unidad: 0.65,
  margen_c_mayor: 0.4,
};

/** Los dos márgenes que le tocan a una letra. */
export function margenesDe(letra: LetraMargen, tabla: TablaMargenes): { unidad: number; mayor: number } {
  const k = letra.toLowerCase();
  return {
    unidad: Number(tabla[`margen_${k}_unidad` as keyof TablaMargenes]) || 0,
    mayor: Number(tabla[`margen_${k}_mayor` as keyof TablaMargenes]) || 0,
  };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Precio de venta a partir del costo y el margen.
 * Un margen >= 1 (o negativo) no tiene sentido: se devuelve el costo para no
 * generar un precio infinito ni por debajo del costo.
 */
export function precioDesdeMargen(costo: number, margen: number): number {
  if (!(costo > 0)) return 0;
  if (!(margen > 0) || margen >= 1) return r2(costo);
  return r2(costo / (1 - margen));
}

/** Los dos precios de venta de un producto según su letra. */
export function preciosDe(
  costo: number,
  letra: LetraMargen,
  tabla: TablaMargenes,
): { unidad: number; mayor: number } {
  const m = margenesDe(letra, tabla);
  return {
    unidad: precioDesdeMargen(costo, m.unidad),
    mayor: precioDesdeMargen(costo, m.mayor),
  };
}

/** Margen real que deja un precio dado. Para comparar lo cobrado con lo previsto. */
export function margenReal(costo: number, precio: number): number {
  if (!(precio > 0)) return 0;
  return (precio - costo) / precio;
}
