import { supabase } from "./supabase";
import { MARGENES_POR_DEFECTO } from "./margenes";
import type {
  Categoria,
  CategoriaConHijos,
  Configuracion,
  Faceta,
  FiltrosCatalogo,
  GrupoFaceta,
  ImagenProducto,
  PrecioVolumen,
  ProductoCard,
  ProductoDetalle,
  ResultadoCatalogo,
} from "./types";

export const POR_PAGINA = 24;

export const CONFIG_VACIA: Configuracion = {
  whatsapp: "",
  facebook_url: "",
  tiktok_url: "",
  direccion: "",
  horario: "",
  tipo_cambio: 0,
  tarifa_flete_gramo_usd: 0,
  comision_pct: 0,
  impuestos_pct: 0,
  qr_pago_url: null,
  recibo_ancho_mm: 80,
  ...MARGENES_POR_DEFECTO,
};

export interface BannerPublico {
  id: string;
  eyebrow: string | null;
  titulo: string;
  subtitulo: string | null;
  cta_texto: string | null;
  cta_url: string | null;
  imagen_url: string | null;
  color: string | null;
  orden: number;
}

/** Banners activos y vigentes para el hero de la portada. Degrada a [] si falla. */
export async function getBannersPublicos(): Promise<BannerPublico[]> {
  try {
    const { data } = await supabase
      .from("banners_publicos")
      .select("id,eyebrow,titulo,subtitulo,cta_texto,cta_url,imagen_url,color,orden")
      .order("orden", { ascending: true });
    return (data ?? []) as BannerPublico[];
  } catch {
    return [];
  }
}

/** Configuración del sitio (fila única). Lectura pública; degrada a vacío si falla. */
export async function getConfiguracion(): Promise<Configuracion> {
  try {
    const { data } = await supabase
      .from("configuracion")
      .select(
        "whatsapp,facebook_url,tiktok_url,direccion,horario,tipo_cambio,tarifa_flete_gramo_usd,comision_pct,impuestos_pct,qr_pago_url,recibo_ancho_mm",
      )
      .limit(1)
      .maybeSingle();
    return { ...CONFIG_VACIA, ...(data ?? {}) };
  } catch {
    return CONFIG_VACIA;
  }
}

/** Columnas de la tarjeta (la grilla no transfiere el JSONB completo salvo filtro). */
const CAMPOS_CARD =
  "id,sku,nombre,categoria_id,fabricante,encapsulado,especificaciones,precio_venta,unidad_de_venta,destacado,creado_en,categoria_nombre,categoria_slug,imagen_url,stock,disponible,precio_desde";

// ---------------------------------------------------------------------------
// Categorías
// ---------------------------------------------------------------------------
export async function getCategorias(): Promise<Categoria[]> {
  const { data, error } = await supabase
    .from("categorias_publicas")
    .select("*")
    .order("orden", { ascending: true })
    .order("nombre", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Categoria[];
}

export async function getArbolCategorias(): Promise<CategoriaConHijos[]> {
  const cats = await getCategorias();
  const padres = cats.filter((c) => c.categoria_padre_id == null);
  return padres.map((p) => ({
    ...p,
    hijos: cats.filter((c) => c.categoria_padre_id === p.id),
  }));
}

export async function getCategoriaPorSlug(slug: string): Promise<Categoria | null> {
  const { data, error } = await supabase
    .from("categorias_publicas")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data as Categoria) ?? null;
}

// ---------------------------------------------------------------------------
// Catálogo (grilla con filtros / búsqueda / orden / paginación)
// ---------------------------------------------------------------------------

/* eslint-disable @typescript-eslint/no-explicit-any */
function aplicaFiltrosComunes(q: any, f: FiltrosCatalogo): any {
  let query = q;
  if (f.cat) query = query.eq("categoria_slug", f.cat);
  if (f.disponible) query = query.eq("disponible", true);
  if (f.fabricante) query = query.eq("fabricante", f.fabricante);
  if (typeof f.precioMin === "number") query = query.gte("precio_desde", f.precioMin);
  if (typeof f.precioMax === "number") query = query.lte("precio_desde", f.precioMax);
  if (f.specs) {
    for (const [clave, valor] of Object.entries(f.specs)) {
      if (valor) query = query.eq(`especificaciones->>${clave}`, valor);
    }
  }
  return query;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function getCatalogo(f: FiltrosCatalogo): Promise<ResultadoCatalogo> {
  const pagina = Math.max(1, f.pagina ?? 1);
  const desde = (pagina - 1) * POR_PAGINA;
  const hasta = desde + POR_PAGINA - 1;
  const termino = f.q?.trim();

  // --- Rama de búsqueda: RPC con prioridad de relevancia + filtros encadenados ---
  if (termino) {
    let query: any = supabase.rpc("buscar_catalogo", {
      termino,
      limite: 500,
      desplazamiento: 0,
    });
    query = aplicaFiltrosComunes(query, f);
    const { data, error } = await query;
    if (error) throw error;
    let items = (data ?? []) as ProductoCard[];
    // orden opcional sobre resultados de búsqueda (por defecto: relevancia)
    items = ordenarEnMemoria(items, f.orden);
    const total = items.length;
    return { items: items.slice(desde, hasta + 1), total, porPagina: POR_PAGINA, pagina };
  }

  // --- Rama de navegación: vista con range + count exacto ---
  let query: any = supabase
    .from("catalogo_productos")
    .select(CAMPOS_CARD, { count: "exact" });
  query = aplicaFiltrosComunes(query, f);
  query = aplicarOrden(query, f.orden);
  query = query.range(desde, hasta);

  const { data, count, error } = await query;
  if (error) throw error;
  return {
    items: (data ?? []) as ProductoCard[],
    total: count ?? 0,
    porPagina: POR_PAGINA,
    pagina,
  };
}

function aplicarOrden(query: any, orden?: FiltrosCatalogo["orden"]): any {
  switch (orden) {
    case "precio_asc":
      return query.order("precio_desde", { ascending: true });
    case "precio_desc":
      return query.order("precio_desde", { ascending: false });
    case "nuevo":
      return query.order("creado_en", { ascending: false });
    default: // relevancia
      return query
        .order("destacado", { ascending: false })
        .order("creado_en", { ascending: false });
  }
}

function ordenarEnMemoria(items: ProductoCard[], orden?: FiltrosCatalogo["orden"]): ProductoCard[] {
  if (!orden || orden === "relevancia") return items;
  const copia = [...items];
  switch (orden) {
    case "precio_asc":
      return copia.sort((a, b) => a.precio_desde - b.precio_desde);
    case "precio_desc":
      return copia.sort((a, b) => b.precio_desde - a.precio_desde);
    case "nuevo":
      return copia.sort((a, b) => +new Date(b.creado_en) - +new Date(a.creado_en));
    default:
      return copia;
  }
}

// ---------------------------------------------------------------------------
// Facetas (filtros dinámicos por especificación)
// ---------------------------------------------------------------------------
export async function getFacetas(slug?: string): Promise<GrupoFaceta[]> {
  const { data, error } = await supabase.rpc("facetas_categoria", {
    p_slug: slug ?? null,
  });
  if (error) throw error;
  const filas = (data ?? []) as Faceta[];
  const mapa = new Map<string, { valor: string; cantidad: number }[]>();
  for (const f of filas) {
    const arr = mapa.get(f.clave) ?? [];
    arr.push({ valor: f.valor, cantidad: Number(f.cantidad) });
    mapa.set(f.clave, arr);
  }
  // fabricante primero, luego el resto alfabético
  const claves = [...mapa.keys()].sort((a, b) => {
    if (a === "fabricante") return -1;
    if (b === "fabricante") return 1;
    return a.localeCompare(b, "es");
  });
  return claves.map((clave) => ({ clave, valores: mapa.get(clave)! }));
}

// ---------------------------------------------------------------------------
// Destacados
// ---------------------------------------------------------------------------
export async function getDestacados(limite = 8): Promise<ProductoCard[]> {
  const { data, error } = await supabase
    .from("catalogo_productos")
    .select(CAMPOS_CARD)
    .eq("destacado", true)
    .order("creado_en", { ascending: false })
    .limit(limite)
    .returns<ProductoCard[]>();
  if (error) throw error;
  return data ?? [];
}

// ---------------------------------------------------------------------------
// Ficha de producto
// ---------------------------------------------------------------------------
export async function getProducto(sku: string): Promise<ProductoDetalle | null> {
  const { data, error } = await supabase
    .from("producto_detalle_publico")
    .select("*")
    .eq("sku", sku)
    .maybeSingle();
  if (error) throw error;
  return (data as ProductoDetalle) ?? null;
}

export async function getImagenes(productoId: string): Promise<ImagenProducto[]> {
  const { data, error } = await supabase
    .from("imagenes_publicas")
    .select("*")
    .eq("producto_id", productoId)
    .order("es_principal", { ascending: false })
    .order("orden", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ImagenProducto[];
}

export async function getPreciosVolumen(productoId: string): Promise<PrecioVolumen[]> {
  const { data, error } = await supabase
    .from("precios_volumen_publicos")
    .select("*")
    .eq("producto_id", productoId)
    .order("cantidad_minima", { ascending: true });
  if (error) throw error;
  return (data ?? []) as PrecioVolumen[];
}

export async function getRelacionados(
  categoriaId: string,
  excluirId: string,
  limite = 6,
): Promise<ProductoCard[]> {
  const { data, error } = await supabase
    .from("catalogo_productos")
    .select(CAMPOS_CARD)
    .eq("categoria_id", categoriaId)
    .neq("id", excluirId)
    .limit(limite)
    .returns<ProductoCard[]>();
  if (error) throw error;
  return data ?? [];
}

/**
 * Productos de una categoría que tienen especificación "valor" (resistencias,
 * capacitores…). Alimenta el desplegable de valores en la ficha.
 */
export async function getValoresDeCategoria(
  categoriaId: string,
): Promise<{ sku: string; valor: string; disponible: boolean }[]> {
  const { data, error } = await supabase
    .from("catalogo_productos")
    .select("sku,especificaciones,disponible")
    .eq("categoria_id", categoriaId)
    .returns<{ sku: string; especificaciones: Record<string, unknown>; disponible: boolean }[]>();
  if (error) throw error;
  return (data ?? [])
    .filter((p) => p.especificaciones && p.especificaciones["valor"] != null)
    .map((p) => ({
      sku: p.sku,
      valor: String(p.especificaciones["valor"]),
      disponible: p.disponible,
    }));
}

/** SKUs para generar rutas estáticas de producto. */
export async function getTodosLosSkus(): Promise<string[]> {
  const { data, error } = await supabase
    .from("catalogo_productos")
    .select("sku")
    .returns<{ sku: string }[]>();
  if (error) throw error;
  return (data ?? []).map((r) => r.sku);
}

/** SKUs con su fecha de alta, para el sitemap. */
export async function getSkusParaSitemap(): Promise<
  { sku: string; creado_en: string }[]
> {
  const { data, error } = await supabase
    .from("catalogo_productos")
    .select("sku, creado_en")
    .returns<{ sku: string; creado_en: string }[]>();
  if (error) throw error;
  return data ?? [];
}
