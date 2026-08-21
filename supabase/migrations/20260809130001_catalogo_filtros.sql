-- ============================================================================
-- Etapa 2 · Soporte de filtros dinámicos del catálogo
-- ----------------------------------------------------------------------------
-- 1) Se expone `especificaciones` (JSONB) en la vista de grilla para poder
--    filtrar por especificación vía PostgREST (ej. especificaciones->>tolerancia=eq.5%).
--    La grilla igual pide solo las columnas de la tarjeta (select explícito), así
--    que no transfiere el JSONB salvo cuando se necesita filtrar.
-- 2) `facetas_categoria(slug)` calcula, para la categoría activa (y sus
--    subcategorías), qué claves/valores de especificación existen y cuántos
--    productos hay por cada uno — más el fabricante como faceta. Alimenta el
--    panel lateral de filtros dinámicos.
-- ============================================================================

-- La función de búsqueda depende del rowtype de la vista; se recrea al final.
drop function if exists public.buscar_catalogo(text, int, int);

-- Vista de grilla + especificaciones ------------------------------------------
drop view if exists public.catalogo_productos;
create view public.catalogo_productos
with (security_invoker = off) as
select
  p.id, p.sku, p.nombre, p.categoria_id, p.fabricante, p.encapsulado,
  p.especificaciones,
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

grant select on public.catalogo_productos to anon, authenticated;

-- Recrear la búsqueda (mismo cuerpo, nuevo rowtype) ---------------------------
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
    (p.sku_normalizado = q.t) desc,
    (p.sku_normalizado like q.t || '%') desc,
    ts_rank(p.busqueda, q.ts) desc,
    p.nombre asc
  limit limite offset desplazamiento;
$$;
grant execute on function public.buscar_catalogo(text, int, int) to anon, authenticated;

-- Facetas por categoría -------------------------------------------------------
create or replace function public.facetas_categoria(p_slug text)
returns table(clave text, valor text, cantidad bigint)
language sql stable security definer set search_path = public as $$
  with cats as (
    -- la categoría en sí y sus hijas directas (jerarquía de 2 niveles)
    select id from public.categorias where p_slug is not null and slug = p_slug
    union
    select c.id from public.categorias c
    join public.categorias pp on pp.id = c.categoria_padre_id
    where p_slug is not null and pp.slug = p_slug
  ),
  prods as (
    select p.especificaciones, p.fabricante
    from public.productos p
    where p.activo and p.visible_en_web
      and (p_slug is null or p.categoria_id in (select id from cats))
  ),
  pares as (
    select kv.key as clave, kv.value as valor
    from prods, lateral jsonb_each_text(prods.especificaciones) as kv(key, value)
    where prods.especificaciones is not null and prods.especificaciones <> '{}'::jsonb
    union all
    select 'fabricante' as clave, prods.fabricante as valor
    from prods
    where prods.fabricante is not null and length(trim(prods.fabricante)) > 0
  )
  select clave, valor, count(*) as cantidad
  from pares
  group by clave, valor
  order by clave asc, cantidad desc, valor asc;
$$;
grant execute on function public.facetas_categoria(text) to anon, authenticated;
