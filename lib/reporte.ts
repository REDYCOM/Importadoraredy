export type TipoCliente = "menor" | "mayor" | "escolar";

export interface ReporteFila {
  id: string;
  sku: string;
  nombre: string;
  categoria_nombre: string | null;
  activo: boolean;
  stock: number;
  precio_costo: number;
  precio_venta: number;
  precio_mayor: number | null;
  precio_escolar: number | null;
}

export interface FilaCalculada extends ReporteFila {
  /** Precio del tipo de cliente elegido (cae al precio menor si no tiene propio). */
  precioTier: number;
  /** true si el tipo no tenía precio propio y se usó el precio menor. */
  usaFallback: boolean;
  /** stock × costo. */
  valorCosto: number;
  /** stock × precio del tier. */
  valorVenta: number;
  /** ganancia potencial de la línea (valorVenta − valorCosto). */
  ganancia: number;
  /** margen sobre el precio de venta: (precio − costo) / precio × 100. */
  margenPct: number;
}

export interface ResumenReporte {
  filas: FilaCalculada[];
  capitalCosto: number;
  valorVenta: number;
  gananciaPotencial: number;
  margenPromedioPct: number;
  unidades: number;
  productosConStock: number;
  /** Productos con costo conocido pero margen por debajo del umbral. */
  bajoMargen: FilaCalculada[];
  /** Productos sin costo cargado (no se puede calcular margen real). */
  sinCosto: FilaCalculada[];
}

/** Debajo de este margen (% sobre el precio de venta) se marca como alerta. */
export const UMBRAL_MARGEN_BAJO = 20;

function precioDelTier(f: ReporteFila, tipo: TipoCliente): { precio: number; fallback: boolean } {
  if (tipo === "mayor") {
    return f.precio_mayor != null ? { precio: f.precio_mayor, fallback: false } : { precio: f.precio_venta, fallback: true };
  }
  if (tipo === "escolar") {
    return f.precio_escolar != null ? { precio: f.precio_escolar, fallback: false } : { precio: f.precio_venta, fallback: true };
  }
  return { precio: f.precio_venta, fallback: false };
}

/**
 * Calcula márgenes por producto y los totales del inventario para un tipo de
 * cliente. El margen es la ganancia sobre el precio de venta; el margen
 * promedio es ponderado por el valor de venta (no un promedio simple).
 */
export function calcularReporte(
  filas: ReporteFila[],
  tipo: TipoCliente,
  umbral = UMBRAL_MARGEN_BAJO,
): ResumenReporte {
  const calc: FilaCalculada[] = filas.map((f) => {
    const { precio, fallback } = precioDelTier(f, tipo);
    const costo = Number(f.precio_costo) || 0;
    const stock = Number(f.stock) || 0;
    const valorCosto = stock * costo;
    const valorVenta = stock * precio;
    return {
      ...f,
      precioTier: precio,
      usaFallback: fallback,
      valorCosto,
      valorVenta,
      ganancia: valorVenta - valorCosto,
      margenPct: precio > 0 ? ((precio - costo) / precio) * 100 : 0,
    };
  });

  const capitalCosto = calc.reduce((s, f) => s + f.valorCosto, 0);
  const valorVenta = calc.reduce((s, f) => s + f.valorVenta, 0);
  const gananciaPotencial = valorVenta - capitalCosto;

  return {
    filas: calc,
    capitalCosto,
    valorVenta,
    gananciaPotencial,
    margenPromedioPct: valorVenta > 0 ? (gananciaPotencial / valorVenta) * 100 : 0,
    unidades: calc.reduce((s, f) => s + f.stock, 0),
    productosConStock: calc.length,
    bajoMargen: calc
      .filter((f) => f.precio_costo > 0 && f.margenPct < umbral)
      .sort((a, b) => a.margenPct - b.margenPct),
    sinCosto: calc.filter((f) => !(f.precio_costo > 0)),
  };
}
