import { createClient } from "./supabase/server";
import type { Especificaciones } from "./types";
import type { ReporteFila } from "./reporte";
import type { LetraMargen } from "./margenes";

export interface ProductoAdminFila {
  id: string;
  sku: string;
  nombre: string;
  categoria_id: string | null;
  precio_costo: number;
  precio_venta: number;
  stock_minimo: number;
  activo: boolean;
  visible_en_web: boolean;
  destacado: boolean;
  ubicacion: string | null;
  margen: LetraMargen;
  categorias: { nombre: string } | null;
}

export interface ProductoAdmin extends ProductoAdminFila {
  descripcion: string | null;
  especificaciones: Especificaciones;
  datasheet_url: string | null;
  unidad_de_venta: string;
  ubicacion: string | null;
  encapsulado: string | null;
  precio_mayor: number | null;
  precio_escolar: number | null;
  peso_gramos: number | null;
}

export const PROD_POR_PAGINA = 20;

export async function listarProductosAdmin(opts: { q?: string; pagina?: number; verInactivos?: boolean }) {
  const supabase = await createClient();
  const pagina = Math.max(1, opts.pagina ?? 1);
  const desde = (pagina - 1) * PROD_POR_PAGINA;

  let query = supabase
    .from("productos")
    .select(
      "id,sku,nombre,categoria_id,precio_costo,precio_venta,stock_minimo,activo,visible_en_web,destacado,ubicacion,margen,categorias(nombre)",
      { count: "exact" },
    )
    .order("creado_en", { ascending: false })
    .range(desde, desde + PROD_POR_PAGINA - 1);

  // Por defecto solo los que están en circulación: los dados de baja se
  // conservan por su historial, pero no tienen por qué estorbar en la lista.
  if (!opts.verInactivos) query = query.eq("activo", true);

  const t = opts.q?.trim();
  if (t) {
    const esc = t.replace(/[%,]/g, "");
    // También por ubicación: sirve para revisar un estante completo.
    query = query.or(`sku.ilike.%${esc}%,nombre.ilike.%${esc}%,ubicacion.ilike.%${esc}%`);
  }

  const { data, count, error } = await query;
  const { count: inactivos } = await supabase
    .from("productos")
    .select("id", { count: "exact", head: true })
    .eq("activo", false);
  if (error) throw error;
  return {
    items: (data ?? []) as unknown as ProductoAdminFila[],
    total: count ?? 0,
    inactivos: inactivos ?? 0,
    pagina,
    porPagina: PROD_POR_PAGINA,
  };
}

export async function getProductoAdmin(id: string): Promise<ProductoAdmin | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("productos")
    .select(
      "id,sku,nombre,descripcion,categoria_id,precio_costo,precio_venta,precio_mayor,precio_escolar,stock_minimo,peso_gramos,activo,visible_en_web,destacado,especificaciones,datasheet_url,unidad_de_venta,ubicacion,margen,encapsulado,categorias(nombre)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as unknown as ProductoAdmin) ?? null;
}

export async function getImagenesProductoAdmin(
  productoId: string,
): Promise<{ id: string; url: string; es_principal: boolean; orden: number }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("producto_imagenes")
    .select("id,url,es_principal,orden")
    .eq("producto_id", productoId)
    .order("es_principal", { ascending: false })
    .order("orden", { ascending: true });
  return (data ?? []) as { id: string; url: string; es_principal: boolean; orden: number }[];
}

// ---------------------------------------------------------------------------
// Ventas
// ---------------------------------------------------------------------------
export interface ProductoVenta {
  id: string;
  sku: string;
  nombre: string;
  stock: number;
  precio_venta: number;
  precio_mayor: number | null;
  precio_escolar: number | null;
  precio_costo: number;
}

/** Busca productos (con stock, precios y costo) para agregar a una venta. */
export async function buscarProductosVenta(termino: string): Promise<ProductoVenta[]> {
  const t = termino.trim();
  if (t.length < 1) return [];
  const supabase = await createClient();
  const esc = t.replace(/[%,]/g, "");
  const { data } = await supabase
    .from("reporte_inventario")
    .select("id,sku,nombre,stock,precio_venta,precio_mayor,precio_escolar,precio_costo")
    .or(`sku.ilike.%${esc}%,nombre.ilike.%${esc}%`)
    .eq("activo", true)
    .order("sku", { ascending: true })
    .limit(8);
  return (data ?? []) as ProductoVenta[];
}

export interface VentaResumen {
  id: string;
  creado_en: string;
  canal: string;
  tipo_cliente: "publico" | "mayorista" | "estudiante";
  estado: "borrador" | "confirmada" | "pagada" | "anulada";
  total: number;
  costo_total: number;
  ganancia: number;
  unidades: number;
  num_items: number;
  usuario_id: string | null;
  vendedor: string | null;
}

const VENTAS_POR_PAGINA = 20;

/** Lista de vendedores (id + nombre) para los filtros. */
export async function listarVendedoresSimple(): Promise<{ id: string; nombre: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("perfiles").select("id,nombre").eq("rol", "vendedor").order("nombre");
  return (data ?? []).map((p) => ({ id: p.id as string, nombre: (p.nombre as string) || "(sin nombre)" }));
}

export async function listarVentas(opts: {
  estado?: string;
  desde?: string;
  hasta?: string;
  vendedor?: string;
  pagina?: number;
}) {
  const supabase = await createClient();
  const pagina = Math.max(1, opts.pagina ?? 1);
  const desdeRango = (pagina - 1) * VENTAS_POR_PAGINA;

  let query = supabase
    .from("ventas_resumen")
    .select("id,creado_en,canal,tipo_cliente,estado,total,costo_total,ganancia,unidades,num_items,usuario_id", {
      count: "exact",
    })
    .order("creado_en", { ascending: false })
    .range(desdeRango, desdeRango + VENTAS_POR_PAGINA - 1);

  if (opts.estado) query = query.eq("estado", opts.estado);
  if (opts.desde) query = query.gte("creado_en", opts.desde);
  if (opts.hasta) query = query.lte("creado_en", opts.hasta);
  if (opts.vendedor) query = query.eq("usuario_id", opts.vendedor);

  const { data, count, error } = await query;
  if (error) throw error;
  const rows = (data ?? []) as Omit<VentaResumen, "vendedor">[];

  const ids = [...new Set(rows.map((r) => r.usuario_id).filter((x): x is string => !!x))];
  const nombres = new Map<string, string>();
  if (ids.length) {
    const { data: perf } = await supabase.from("perfiles").select("id,nombre").in("id", ids);
    for (const p of perf ?? []) nombres.set(p.id as string, (p.nombre as string) ?? "");
  }
  const items: VentaResumen[] = rows.map((r) => ({ ...r, vendedor: r.usuario_id ? nombres.get(r.usuario_id) ?? null : null }));
  return { items, total: count ?? 0, pagina, porPagina: VENTAS_POR_PAGINA };
}

/** Totales del período (excluye anuladas): ingresos, costo, ganancia real. */
export async function resumenVentas(opts: { desde?: string; hasta?: string; vendedor?: string }) {
  const supabase = await createClient();
  let query = supabase
    .from("ventas_resumen")
    .select("total,costo_total,ganancia,unidades")
    .neq("estado", "anulada");
  if (opts.desde) query = query.gte("creado_en", opts.desde);
  if (opts.hasta) query = query.lte("creado_en", opts.hasta);
  if (opts.vendedor) query = query.eq("usuario_id", opts.vendedor);
  const { data } = await query;
  const filas = (data ?? []) as { total: number; costo_total: number; ganancia: number; unidades: number }[];
  return filas.reduce(
    (acc, f) => ({
      ingresos: acc.ingresos + Number(f.total),
      costo: acc.costo + Number(f.costo_total),
      ganancia: acc.ganancia + Number(f.ganancia),
      unidades: acc.unidades + Number(f.unidades),
      numVentas: acc.numVentas + 1,
    }),
    { ingresos: 0, costo: 0, ganancia: 0, unidades: 0, numVentas: 0 },
  );
}

export interface VentasVendedor {
  usuario_id: string;
  vendedor: string;
  ingresos: number;
  ganancia: number;
  numVentas: number;
}
/** Ventas agrupadas por vendedor en el período (excluye anuladas). */
export async function resumenPorVendedor(opts: { desde?: string; hasta?: string }): Promise<VentasVendedor[]> {
  const supabase = await createClient();
  let query = supabase.from("ventas_resumen").select("usuario_id,total,ganancia").neq("estado", "anulada");
  if (opts.desde) query = query.gte("creado_en", opts.desde);
  if (opts.hasta) query = query.lte("creado_en", opts.hasta);
  const { data } = await query;
  const agg = new Map<string, { ingresos: number; ganancia: number; numVentas: number }>();
  for (const r of (data ?? []) as { usuario_id: string | null; total: number; ganancia: number }[]) {
    const k = r.usuario_id ?? "—";
    const a = agg.get(k) ?? { ingresos: 0, ganancia: 0, numVentas: 0 };
    a.ingresos += Number(r.total);
    a.ganancia += Number(r.ganancia);
    a.numVentas += 1;
    agg.set(k, a);
  }
  const ids = [...agg.keys()].filter((k) => k !== "—");
  const nombres = new Map<string, string>();
  if (ids.length) {
    const { data: perf } = await supabase.from("perfiles").select("id,nombre").in("id", ids);
    for (const p of perf ?? []) nombres.set(p.id as string, (p.nombre as string) ?? "");
  }
  return [...agg.entries()]
    .map(([usuario_id, a]) => ({ usuario_id, vendedor: usuario_id === "—" ? "(sin vendedor)" : nombres.get(usuario_id) || "(desconocido)", ...a }))
    .sort((a, b) => b.ingresos - a.ingresos);
}

export interface TopProducto {
  producto_id: string;
  sku: string;
  nombre: string;
  unidades: number;
  ingreso: number;
  ganancia: number;
}
/** Agregados por producto vendido en el período (para los gráficos). */
export async function topProductosVendidos(desde: string, hasta?: string): Promise<TopProducto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("resumen_productos_vendidos", { p_desde: desde, p_hasta: hasta ?? null });
  if (error) return [];
  return ((data ?? []) as TopProducto[]).map((r) => ({
    producto_id: r.producto_id,
    sku: r.sku,
    nombre: r.nombre,
    unidades: Number(r.unidades),
    ingreso: Number(r.ingreso),
    ganancia: Number(r.ganancia),
  }));
}

/** Ingresos por día dentro de un rango (rellena los días vacíos). */
export async function ventasPorDiaRango(desdeISO: string, hastaISO: string): Promise<{ dia: string; total: number }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("ventas_resumen")
    .select("creado_en,total")
    .neq("estado", "anulada")
    .gte("creado_en", desdeISO)
    .lte("creado_en", hastaISO);
  const map = new Map<string, number>();
  for (const r of (data ?? []) as { creado_en: string; total: number }[]) {
    const d = r.creado_en.slice(0, 10);
    map.set(d, (map.get(d) ?? 0) + Number(r.total));
  }
  const out: { dia: string; total: number }[] = [];
  const cursor = new Date(desdeISO.slice(0, 10) + "T12:00:00");
  const fin = new Date(hastaISO.slice(0, 10) + "T12:00:00");
  let guardia = 0;
  while (cursor <= fin && guardia < 400) {
    const key = cursor.toISOString().slice(0, 10);
    out.push({ dia: key, total: map.get(key) ?? 0 });
    cursor.setDate(cursor.getDate() + 1);
    guardia++;
  }
  return out;
}

/** Ingresos por día en los últimos `dias` días (rellena los días vacíos). */
export async function ventasPorDia(dias = 14): Promise<{ dia: string; total: number }[]> {
  const supabase = await createClient();
  const desde = new Date(Date.now() - dias * 86400000).toISOString();
  const { data } = await supabase.from("ventas_resumen").select("creado_en,total").neq("estado", "anulada").gte("creado_en", desde);
  const map = new Map<string, number>();
  for (const r of (data ?? []) as { creado_en: string; total: number }[]) {
    const d = r.creado_en.slice(0, 10);
    map.set(d, (map.get(d) ?? 0) + Number(r.total));
  }
  const out: { dia: string; total: number }[] = [];
  for (let i = dias - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    out.push({ dia: d, total: map.get(d) ?? 0 });
  }
  return out;
}

export interface VentaItemDetalle {
  id: string;
  producto_id: string;
  sku: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  costo_unitario_al_momento: number;
}

export async function getVenta(id: string): Promise<{
  venta: VentaResumen;
  items: VentaItemDetalle[];
} | null> {
  const supabase = await createClient();
  const { data: venta } = await supabase
    .from("ventas_resumen")
    .select("id,creado_en,canal,tipo_cliente,estado,total,costo_total,ganancia,unidades,num_items")
    .eq("id", id)
    .maybeSingle();
  if (!venta) return null;

  const { data: items } = await supabase
    .from("venta_items")
    .select("id,producto_id,cantidad,precio_unitario,costo_unitario_al_momento,productos(sku,nombre)")
    .eq("venta_id", id);

  const detalle: VentaItemDetalle[] = (items ?? []).map((it) => {
    const prod = it.productos as unknown as { sku: string; nombre: string } | null;
    return {
      id: it.id as string,
      producto_id: it.producto_id as string,
      sku: prod?.sku ?? "—",
      nombre: prod?.nombre ?? "—",
      cantidad: Number(it.cantidad),
      precio_unitario: Number(it.precio_unitario),
      costo_unitario_al_momento: Number(it.costo_unitario_al_momento),
    };
  });

  return { venta: venta as VentaResumen, items: detalle };
}

// ---------------------------------------------------------------------------
// Historial de importaciones
// ---------------------------------------------------------------------------
export interface ImportacionResumen {
  id: string;
  creado_en: string;
  proveedor: string | null;
  modo_flete: string;
  total_fob_usd: number;
  total_costo_usd: number;
  total_costo_bs: number;
  num_lineas: number;
}

export async function listarImportaciones(): Promise<ImportacionResumen[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("importaciones")
    .select("id,creado_en,proveedor,modo_flete,total_fob_usd,total_costo_usd,total_costo_bs,num_lineas")
    .order("creado_en", { ascending: false })
    .limit(100);
  return (data ?? []) as ImportacionResumen[];
}

export interface ImportacionItem {
  sku: string;
  nombre: string | null;
  cantidad: number;
  costo_usd: number;
  flete_usd: number | null;
  landed_usd: number | null;
  costo_bs: number | null;
  precio_menor: number | null;
  precio_mayor: number | null;
  precio_escolar: number | null;
  es_nuevo: boolean;
}
export interface ImportacionDetalle extends ImportacionResumen {
  tipo_cambio: number;
  prorrateo: string | null;
  tarifa_flete_gramo: number | null;
  flete_total: number | null;
  comision_pct: number | null;
  impuestos_pct: number | null;
  otros: number | null;
  total_flete_usd: number;
  notas: string | null;
  items: ImportacionItem[];
}

export async function getImportacion(id: string): Promise<ImportacionDetalle | null> {
  const supabase = await createClient();
  const { data: cab } = await supabase.from("importaciones").select("*").eq("id", id).maybeSingle();
  if (!cab) return null;
  const { data: items } = await supabase
    .from("importacion_items")
    .select("sku,nombre,cantidad,costo_usd,flete_usd,landed_usd,costo_bs,precio_menor,precio_mayor,precio_escolar,es_nuevo")
    .eq("importacion_id", id)
    .order("sku", { ascending: true });
  return { ...(cab as ImportacionDetalle), items: (items ?? []) as ImportacionItem[] };
}

export interface CostoHistorico {
  fecha: string;
  proveedor: string | null;
  cantidad: number;
  costo_usd: number;
  landed_usd: number | null;
  costo_bs: number | null;
  importacion_id: string;
}

/** Historial de costos de un producto a través de las importaciones (para comparar proveedores). */
export async function historialCostoProducto(sku: string): Promise<{ nombre: string | null; filas: CostoHistorico[] }> {
  const s = sku.trim();
  if (!s) return { nombre: null, filas: [] };
  const supabase = await createClient();
  const { data } = await supabase
    .from("importacion_items")
    .select("nombre,cantidad,costo_usd,landed_usd,costo_bs,importacion_id,importaciones(creado_en,proveedor)")
    .ilike("sku", s);
  const rows = (data ?? []) as unknown as {
    nombre: string | null;
    cantidad: number;
    costo_usd: number;
    landed_usd: number | null;
    costo_bs: number | null;
    importacion_id: string;
    importaciones: { creado_en: string; proveedor: string | null } | null;
  }[];
  const filas: CostoHistorico[] = rows
    .map((r) => ({
      fecha: r.importaciones?.creado_en ?? "",
      proveedor: r.importaciones?.proveedor ?? null,
      cantidad: Number(r.cantidad),
      costo_usd: Number(r.costo_usd),
      landed_usd: r.landed_usd != null ? Number(r.landed_usd) : null,
      costo_bs: r.costo_bs != null ? Number(r.costo_bs) : null,
      importacion_id: r.importacion_id,
    }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  return { nombre: rows[0]?.nombre ?? null, filas };
}

// ---------------------------------------------------------------------------
// Banners / promociones
// ---------------------------------------------------------------------------
export interface BannerAdmin {
  id: string;
  eyebrow: string | null;
  titulo: string;
  subtitulo: string | null;
  cta_texto: string | null;
  cta_url: string | null;
  imagen_url: string | null;
  color: string | null;
  activo: boolean;
  orden: number;
  desde: string | null;
  hasta: string | null;
}

export async function listarBanners(): Promise<BannerAdmin[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("banners")
    .select("id,eyebrow,titulo,subtitulo,cta_texto,cta_url,imagen_url,color,activo,orden,desde,hasta")
    .order("orden", { ascending: true })
    .order("creado_en", { ascending: false });
  return (data ?? []) as BannerAdmin[];
}

export async function getBanner(id: string): Promise<BannerAdmin | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("banners")
    .select("id,eyebrow,titulo,subtitulo,cta_texto,cta_url,imagen_url,color,activo,orden,desde,hasta")
    .eq("id", id)
    .maybeSingle();
  return (data as BannerAdmin) ?? null;
}

/** Un producto de ejemplo (con precio) para la vista previa del reajuste por TC. */
export async function productoEjemploPrecio(): Promise<{ sku: string; nombre: string; precio_venta: number } | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("productos")
    .select("sku,nombre,precio_venta")
    .gt("precio_venta", 0)
    .order("sku", { ascending: true })
    .limit(1)
    .maybeSingle();
  return data ? { sku: data.sku as string, nombre: data.nombre as string, precio_venta: Number(data.precio_venta) } : null;
}

export { especificacionesATexto, textoAEspecificaciones } from "./especificaciones";

// ---------------------------------------------------------------------------
// Categorías (admin)
// ---------------------------------------------------------------------------
export interface CategoriaAdmin {
  id: string;
  nombre: string;
  slug: string;
  categoria_padre_id: string | null;
  imagen_placeholder_url: string | null;
  orden: number;
  num_productos: number;
}

export async function listarCategoriasAdmin(): Promise<CategoriaAdmin[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categorias")
    .select("id,nombre,slug,categoria_padre_id,imagen_placeholder_url,orden,productos(count)")
    .order("orden", { ascending: true })
    .order("nombre", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((c) => {
    const { productos, ...resto } = c as Record<string, unknown> & {
      productos?: { count: number }[];
    };
    return { ...resto, num_productos: productos?.[0]?.count ?? 0 } as CategoriaAdmin;
  });
}

export async function getCategoriaAdmin(id: string): Promise<CategoriaAdmin | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categorias")
    .select("id,nombre,slug,categoria_padre_id,imagen_placeholder_url,orden")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return { ...(data as Omit<CategoriaAdmin, "num_productos">), num_productos: 0 };
}

// ---------------------------------------------------------------------------
// Inventario
// ---------------------------------------------------------------------------
export interface InventarioFila {
  id: string;
  sku: string;
  nombre: string;
  stock_minimo: number;
  activo: boolean;
  stock: number;
  bajo_minimo: boolean;
  ubicacion: string | null;
  margen: LetraMargen;
}

export interface Movimiento {
  id: string;
  tipo: "compra" | "venta" | "ajuste" | "devolucion";
  cantidad: number;
  costo_unitario: number | null;
  motivo: string | null;
  creado_en: string;
}

export type FiltroStock = "con" | "sin" | "bajo";
export type EstadoProd = "activos" | "inactivos";
export type OrdenInventario = "nombre" | "stock_asc" | "stock_desc";

export async function listarInventario(opts: {
  q?: string;
  stock?: FiltroStock;
  estado?: EstadoProd;
  orden?: OrdenInventario;
  pagina?: number;
}) {
  const supabase = await createClient();
  const pagina = Math.max(1, opts.pagina ?? 1);
  const desde = (pagina - 1) * PROD_POR_PAGINA;

  let query = supabase
    .from("inventario_admin")
    .select("id,sku,nombre,stock_minimo,activo,stock,bajo_minimo,ubicacion,margen", { count: "exact" });

  // Orden
  if (opts.orden === "stock_desc") query = query.order("stock", { ascending: false });
  else if (opts.orden === "stock_asc") query = query.order("stock", { ascending: true });
  else query = query.order("bajo_minimo", { ascending: false }).order("nombre", { ascending: true });

  // Filtro de stock
  if (opts.stock === "bajo") query = query.eq("bajo_minimo", true);
  else if (opts.stock === "sin") query = query.eq("stock", 0);
  else if (opts.stock === "con") query = query.gt("stock", 0);

  // Filtro de estado
  if (opts.estado === "activos") query = query.eq("activo", true);
  else if (opts.estado === "inactivos") query = query.eq("activo", false);

  const t = opts.q?.trim();
  if (t) {
    const esc = t.replace(/[%,]/g, "");
    // También por ubicación: sirve para revisar un estante completo.
    query = query.or(`sku.ilike.%${esc}%,nombre.ilike.%${esc}%,ubicacion.ilike.%${esc}%`);
  }

  query = query.range(desde, desde + PROD_POR_PAGINA - 1);

  const { data, count, error } = await query;
  if (error) throw error;
  return {
    items: (data ?? []) as InventarioFila[],
    total: count ?? 0,
    pagina,
    porPagina: PROD_POR_PAGINA,
  };
}

export async function contarBajoMinimo(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("inventario_admin")
    .select("id", { count: "exact", head: true })
    .eq("bajo_minimo", true);
  return count ?? 0;
}

export async function getProductoInventario(id: string): Promise<InventarioFila | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("inventario_admin")
    .select("id,sku,nombre,stock_minimo,activo,stock,bajo_minimo")
    .eq("id", id)
    .maybeSingle();
  return (data as InventarioFila) ?? null;
}

// ---------------------------------------------------------------------------
// Reporte de márgenes / valor de inventario
// ---------------------------------------------------------------------------
export async function getReporteInventario(): Promise<ReporteFila[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reporte_inventario")
    .select(
      "id,sku,nombre,categoria_nombre,activo,stock,precio_costo,precio_venta,precio_mayor,precio_escolar",
    )
    .gt("stock", 0)
    .order("nombre", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ReporteFila[];
}

export async function getMovimientosProducto(id: string): Promise<Movimiento[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("movimientos_inventario")
    .select("id,tipo,cantidad,costo_unitario,motivo,creado_en")
    .eq("producto_id", id)
    .order("creado_en", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as Movimiento[];
}
