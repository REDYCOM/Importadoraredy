export type TipoClienteVenta = "publico" | "mayorista" | "estudiante";

export interface PreciosProducto {
  precio_venta: number;
  precio_mayor: number | null;
  precio_escolar: number | null;
}

/** Precio de venta según el tipo de cliente (cae al menor si no tiene precio propio). */
export function precioPorTipo(tipo: TipoClienteVenta, p: PreciosProducto): number {
  if (tipo === "mayorista") return p.precio_mayor ?? p.precio_venta;
  if (tipo === "estudiante") return p.precio_escolar ?? p.precio_venta;
  return p.precio_venta;
}

/** Canal (enum de la BD) según el tipo de cliente. */
export function canalPorTipo(tipo: TipoClienteVenta): "menor" | "mayor" {
  return tipo === "mayorista" ? "mayor" : "menor";
}

export const TIPOS_CLIENTE: { id: TipoClienteVenta; label: string }[] = [
  { id: "publico", label: "Público (menor)" },
  { id: "mayorista", label: "Mayorista (mayor)" },
  { id: "estudiante", label: "Estudiante (escolar)" },
];

export interface LineaVenta {
  productoId: string;
  sku: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
}

export interface DatosVenta {
  tipoCliente: TipoClienteVenta;
  metodo: string;
  lineas: LineaVenta[];
}
