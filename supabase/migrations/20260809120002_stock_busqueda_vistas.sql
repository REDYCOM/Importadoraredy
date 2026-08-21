-- ============================================================================
-- Etapa 1 · Stock derivado, búsqueda y vistas públicas
-- ============================================================================
-- ESTRATEGIA DE STOCK
-- El stock disponible se DERIVA de movimientos_inventario. Para que la grilla
-- del catálogo no recalcule sumas fila por fila, se mantiene una tabla-caché
-- `producto_stock` (una fila por producto) actualizada por trigger cada vez que
-- entra un movimiento. Como los movimientos son solo-append (no se editan ni
-- borran), la caché nunca puede desincronizarse: es un contador incremental
-- exacto, siempre fresco y sin refresh manual (a diferencia de una vista
-- materializada). `stock_disponible()` y `recalcular_stock()` cubren consultas
-- puntuales y una reconstrucción total de emergencia.
-- ============================================================================

-- Caché de stock --------------------------------------------------------------
create table public.producto_stock (
  producto_id    uuid primary key references public.productos(id) on delete cascade,
  stock          numeric(12,2) not null default 0,
  actualizado_en timestamptz not null default now()
);

-- Al crear un producto, se inicializa su fila de stock en 0.
create or replace function public.iniciar_stock_producto()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.producto_stock (producto_id, stock)
  values (new.id, 0)
  on conflict (producto_id) do nothing;
  return new;
end $$;
create trigger trg_iniciar_stock after insert on public.productos
  for each row execute function public.iniciar_stock_producto();

-- Cada movimiento ajusta la caché (+ entradas, - salidas).
create or replace function public.aplicar_movimiento_stock()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.producto_stock (producto_id, stock, actualizado_en)
  values (new.producto_id, new.cantidad, now())
  on conflict (producto_id) do update
    set stock = public.producto_stock.stock + excluded.stock,
        actualizado_en = now();
  return new;
end $$;
create trigger trg_mov_stock after insert on public.movimientos_inventario
  for each row execute function public.aplicar_movimiento_stock();

-- Consulta puntual de stock.
create or replace function public.stock_disponible(p_producto uuid)
returns numeric language sql stable as $$
  select coalesce((select stock from public.producto_stock where producto_id = p_producto), 0);
$$;

-- Reconstrucción total desde los movimientos (uso administrativo/verificación).
create or replace function public.recalcular_stock()
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.producto_stock ps
     set stock = coalesce(m.suma, 0), actualizado_en = now()
  from (
    select p.id as producto_id,
           (select sum(cantidad) from public.movimientos_inventario mi where mi.producto_id = p.id) as suma
    from public.productos p
  ) m
  where ps.producto_id = m.producto_id;
end $$;

-- ============================================================================
-- Helper de autorización (SECURITY DEFINER evita recursión de RLS en perfiles)
-- ============================================================================
create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol = 'admin' and activo
  );
$$;

-- ============================================================================
-- VISTAS PÚBLICAS
-- security_invoker = off  ->  se ejecutan con permisos del dueño (postgres),
-- por lo que NO pasan por las RLS de las tablas base. Es el mecanismo que hace
-- imposible leer `precio_costo` desde el rol público: simplemente no aparece en
-- ninguna vista y el rol anon no tiene política de lectura sobre `productos`.
-- Solo se exponen filas con activo = true AND visible_en_web = true.
-- ============================================================================

-- Grilla/listado: solo los campos que muestra la tarjeta (sin especs completas).
create or replace view public.catalogo_productos
with (security_invoker = off) as
select
  p.id, p.sku, p.nombre, p.categoria_id, p.fabricante, p.encapsulado,
  p.precio_venta, p.unidad_de_venta, p.destacado, p.creado_en,
  c.nombre as categoria_nombre,
  c.slug   as categoria_slug,
  coalesce(img.url, c.imagen_placeholder_url) as imagen_url,
  coalesce(s.stock, 0)         as stock,
  (coalesce(s.stock, 0) > 0)   as disponible,
  coalesce(
    (select min(pv.precio_unitario) from public.precios_volumen pv where pv.producto_id = p.id),
    p.precio_venta
  ) as precio_desde
from public.productos p
join public.categorias c on c.id = p.categoria_id
left join public.producto_stock s on s.producto_id = p.id
left join lateral (
  select url from public.producto_imagenes pi
  where pi.producto_id = p.id
  order by es_principal desc, orden asc
  limit 1
) img on true
where p.activo and p.visible_en_web;

-- Ficha de producto: incluye especificaciones y datasheet, nunca precio_costo.
create or replace view public.producto_detalle_publico
with (security_invoker = off) as
select
  p.id, p.sku, p.sku_normalizado, p.nombre, p.descripcion, p.categoria_id,
  p.fabricante, p.encapsulado, p.especificaciones, p.datasheet_url,
  p.unidad_de_venta, p.precio_venta, p.stock_minimo, p.destacado, p.creado_en,
  c.nombre as categoria_nombre,
  c.slug   as categoria_slug,
  coalesce(s.stock, 0) as stock
from public.productos p
join public.categorias c on c.id = p.categoria_id
left join public.producto_stock s on s.producto_id = p.id
where p.activo and p.visible_en_web;

-- Imágenes y precios por volumen, solo de productos publicados.
create or replace view public.imagenes_publicas
with (security_invoker = off) as
select i.id, i.producto_id, i.url, i.es_principal, i.orden
from public.producto_imagenes i
join public.productos p on p.id = i.producto_id
where p.activo and p.visible_en_web;

create or replace view public.precios_volumen_publicos
with (security_invoker = off) as
select pv.id, pv.producto_id, pv.cantidad_minima, pv.cantidad_maxima, pv.precio_unitario
from public.precios_volumen pv
join public.productos p on p.id = pv.producto_id
where p.activo and p.visible_en_web;

-- Categorías (no llevan datos sensibles).
create or replace view public.categorias_publicas
with (security_invoker = off) as
select id, nombre, slug, categoria_padre_id, imagen_placeholder_url, orden
from public.categorias;

-- ============================================================================
-- BÚSQUEDA  (prioridad: SKU exacto > SKU prefijo > nombre FTS > desc/fabricante)
-- El término se normaliza igual que sku_normalizado antes de comparar, de modo
-- que "LM358", "lm358n", "LM 358" y "lm-358" convergen al mismo producto.
-- ============================================================================
create or replace function public.buscar_catalogo(
  termino       text,
  limite        int default 40,
  desplazamiento int default 0
)
returns setof public.catalogo_productos
language sql stable security definer set search_path = public as $$
  with q as (
    select public.normalizar_sku(termino) as t,
           plainto_tsquery('spanish', coalesce(termino, '')) as ts
  )
  select cp.*
  from public.catalogo_productos cp
  join public.productos p on p.id = cp.id
  cross join q
  where q.t = ''
     or p.sku_normalizado = q.t
     or p.sku_normalizado like q.t || '%'
     or (q.ts is not null and p.busqueda @@ q.ts)
     or p.sku_normalizado like '%' || q.t || '%'
  order by
    (p.sku_normalizado = q.t) desc,                       -- 1. SKU exacto
    (p.sku_normalizado like q.t || '%') desc,             -- 2. SKU empieza con
    ts_rank(p.busqueda, q.ts) desc,                       -- 3. nombre/desc/fab
    p.nombre asc
  limit limite offset desplazamiento;
$$;
