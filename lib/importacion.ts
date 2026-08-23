import { preciosDe, type LetraMargen, type TablaMargenes } from "./margenes";

export type ModoFlete = "avion" | "barco";

export interface LineaImport {
  sku: string;
  cantidad: number;
  /** Precio unitario en USD (FOB, lo que cobra el proveedor). */
  costoUsd: number;
  /** Peso unitario en gramos (usado para el flete aéreo). */
  pesoGramos: number;
  /** Nombre del producto (solo se usa al CREAR uno nuevo; no afecta el cálculo). */
  nombre?: string;
  /** Categoría para el producto nuevo (opcional; no afecta el cálculo). */
  categoriaId?: string | null;
  /** Dónde se guarda en bodega (solo al CREAR uno nuevo; no afecta el cálculo). */
  ubicacion?: string;
  /** Letra de rotación: define los márgenes con los que se SUGIEREN los precios. */
  margen?: LetraMargen;
}

export interface DatosImport {
  tipoCambio: number;
  /** Cómo llega la mercadería: avión (flete por peso) o barco (flete prorrateado). */
  modoFlete: ModoFlete;
  /** Reparto del flete de barco y de "otros" gastos: por valor FOB o por cantidad. */
  prorrateo: "valor" | "cantidad";
  /** Tarifa de flete aéreo, USD por gramo (modo avión). */
  tarifaFleteGramo: number;
  /** Flete total del envío en USD (modo barco). */
  fleteTotal: number;
  /** Otros gastos compartidos del envío en USD (se prorratean). */
  otros: number;
  /** Comisión de transferencia, % sobre (precio + flete). */
  comisionPct: number;
  /** Impuestos (IVA/ICE/arancel), % sobre (precio + flete). */
  impuestosPct: number;
  /** Tabla de márgenes vigente, para sugerir precios (no los aplica). */
  margenes: TablaMargenes;
  /** Proveedor del envío (para el historial; no afecta el cálculo). */
  proveedor?: string;
  /** Notas del envío (para el historial; no afecta el cálculo). */
  notas?: string;
  lineas: LineaImport[];
}

export interface LineaCalculada extends LineaImport {
  /** Valor FOB de la línea en USD (costoUsd × cantidad). */
  fobUsd: number;
  /** Flete unitario en USD. */
  fleteUsd: number;
  /** Comisión unitaria en USD. */
  comisionUsd: number;
  /** Impuestos unitarios en USD. */
  impuestosUsd: number;
  /** Otros gastos unitarios en USD (parte prorrateada). */
  otrosUsd: number;
  /** Costo unitario puesto en almacén (landed) en USD. */
  landedUsd: number;
  /** Costo unitario landed en Bs (= landedUsd × tipo de cambio). */
  costoUnitario: number;
  /** Precio SUGERIDO al público según la letra del producto. Informativo. */
  precioMenor: number;
  /** Precio SUGERIDO al por mayor. Informativo. */
  precioMayor: number;
}

export interface CalculoImport {
  lineas: LineaCalculada[];
  totalFobUsd: number;
  totalFleteUsd: number;
  totalCostoUsd: number;
  totalCostoBs: number;
}

/**
 * Calcula el costo landed unitario y los precios sugeridos de cada línea.
 *
 * Flete:
 *  - avión → por peso: fleteUnit = peso × tarifa/gramo.
 *  - barco → prorrateo del flete total por valor FOB o por cantidad.
 * Comisión e impuestos son porcentajes aplicados por unidad sobre (precio + flete),
 * igual que la planilla del cliente. "Otros" se reparte como el flete de barco.
 */
export function calcularImportacion(d: DatosImport): CalculoImport {
  const totalFobUsd = d.lineas.reduce((s, l) => s + l.costoUsd * l.cantidad, 0);
  const totalCant = d.lineas.reduce((s, l) => s + l.cantidad, 0);

  // Proporción de la línea sobre el total (para repartir montos compartidos).
  const proporcion = (l: LineaImport) =>
    d.prorrateo === "cantidad"
      ? totalCant > 0
        ? l.cantidad / totalCant
        : 0
      : totalFobUsd > 0
        ? (l.costoUsd * l.cantidad) / totalFobUsd
        : 0;

  const lineas: LineaCalculada[] = d.lineas.map((l) => {
    const fobUsd = l.costoUsd * l.cantidad;

    const fleteUsd =
      d.modoFlete === "avion"
        ? l.pesoGramos * d.tarifaFleteGramo
        : l.cantidad > 0
          ? (d.fleteTotal * proporcion(l)) / l.cantidad
          : 0;

    const otrosUsd = l.cantidad > 0 ? (d.otros * proporcion(l)) / l.cantidad : 0;

    const base = l.costoUsd + fleteUsd;
    const comisionUsd = base * (d.comisionPct / 100);
    const impuestosUsd = base * (d.impuestosPct / 100);

    const landedUsd = l.costoUsd + fleteUsd + comisionUsd + impuestosUsd + otrosUsd;
    const costoUnitario = landedUsd * d.tipoCambio;

    return {
      ...l,
      fobUsd,
      fleteUsd,
      comisionUsd,
      impuestosUsd,
      otrosUsd,
      landedUsd,
      costoUnitario,
      // Sugerencia según la rotación del producto. Importación NO fija precios:
      // recibir mercadería y decidir a cuánto se vende son cosas distintas.
      precioMenor: preciosDe(costoUnitario, l.margen ?? "B", d.margenes).unidad,
      precioMayor: preciosDe(costoUnitario, l.margen ?? "B", d.margenes).mayor,
    };
  });

  const totalFleteUsd = lineas.reduce((s, l) => s + l.fleteUsd * l.cantidad, 0);
  const totalCostoUsd = lineas.reduce((s, l) => s + l.landedUsd * l.cantidad, 0);

  return {
    lineas,
    totalFobUsd,
    totalFleteUsd,
    totalCostoUsd,
    totalCostoBs: totalCostoUsd * d.tipoCambio,
  };
}
