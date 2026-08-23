// Tipos que reflejan las vistas públicas de Supabase (Etapa 1/2).

export type Especificaciones = Record<string, string | number | boolean>;

export interface ProductoCard {
  id: string;
  sku: string;
  nombre: string;
  categoria_id: string;
  fabricante: string | null;
  encapsulado: string | null;
  especificaciones: Especificaciones;
  precio_venta: number;
  unidad_de_venta: string;
  destacado: boolean;
  creado_en: string;
  categoria_nombre: string;
  categoria_slug: string;
  imagen_url: string | null;
  stock: number;
  disponible: boolean;
  precio_desde: number;
}

export interface ProductoDetalle {
  id: string;
  sku: string;
  sku_normalizado: string;
  nombre: string;
  descripcion: string | null;
  categoria_id: string;
  fabricante: string | null;
  encapsulado: string | null;
  especificaciones: Especificaciones;
  datasheet_url: string | null;
  unidad_de_venta: string;
  precio_venta: number;
  stock_minimo: number;
  destacado: boolean;
  creado_en: string;
  categoria_nombre: string;
  categoria_slug: string;
  stock: number;
}

export interface Categoria {
  id: string;
  nombre: string;
  slug: string;
  categoria_padre_id: string | null;
  imagen_placeholder_url: string | null;
  orden: number;
}

export interface CategoriaConHijos extends Categoria {
  hijos: Categoria[];
}

export interface EscalaMin {
  cantidad_minima: number;
  cantidad_maxima: number | null;
  precio_unitario: number;
}

export interface PrecioVolumen extends EscalaMin {
  id: string;
  producto_id: string;
}

export interface ImagenProducto {
  id: string;
  producto_id: string;
  url: string;
  es_principal: boolean;
  orden: number;
}

export interface Faceta {
  clave: string;
  valor: string;
  cantidad: number;
}

/** Facetas agrupadas por clave, listas para pintar el panel de filtros. */
export interface GrupoFaceta {
  clave: string;
  valores: { valor: string; cantidad: number }[];
}

export interface Configuracion {
  whatsapp: string;
  facebook_url: string;
  tiktok_url: string;
  direccion: string;
  horario: string;
  tipo_cambio: number;
  /** Tarifa de flete aéreo por defecto, USD por gramo. */
  tarifa_flete_gramo_usd: number;
  /** Comisión de transferencia por defecto (%). */
  comision_pct: number;
  /** Impuestos de importación por defecto (%). */
  impuestos_pct: number;
  /** URL de la imagen del QR de pago (se muestra en el POS). */
  qr_pago_url: string | null;
  /** Ancho del recibo térmico en mm (0 = desactivado, 80 o 58). */
  recibo_ancho_mm: number;
  /** Márgenes por rotación (fracción: 0.40 = 40%). Ver lib/margenes. */
  margen_a_unidad: number;
  margen_a_mayor: number;
  margen_b_unidad: number;
  margen_b_mayor: number;
  margen_c_unidad: number;
  margen_c_mayor: number;
}

export type Orden = "relevancia" | "precio_asc" | "precio_desc" | "nuevo";

export interface FiltrosCatalogo {
  q?: string;
  cat?: string;
  orden?: Orden;
  pagina?: number;
  disponible?: boolean;
  fabricante?: string;
  precioMin?: number;
  precioMax?: number;
  /** filtros por especificación: { clave: valor } */
  specs?: Record<string, string>;
}

export interface ResultadoCatalogo {
  items: ProductoCard[];
  total: number;
  porPagina: number;
  pagina: number;
}
