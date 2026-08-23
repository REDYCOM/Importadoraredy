-- La ubicación física (estante, caja, gaveta) ya se guardaba en productos y se
-- podía editar, pero no salía en ninguna pantalla de trabajo: ni el inventario,
-- ni el POS del vendedor, ni el reporte. Se agrega a las tres vistas internas.
--
-- Nunca a las vistas PÚBLICAS: dónde está guardada la mercadería es información
-- del negocio, no del catálogo.
--
-- Las columnas se agregan AL FINAL: `create or replace view` solo admite añadir
-- al final, cambiar el orden exigiría DROP + CREATE.

create or replace view public.inventario_admin
with (security_invoker = on) as
select
  p.id,
  p.sku,
  p.nombre,
  p.categoria_id,
  p.stock_minimo,
  p.activo,
  coalesce(s.stock, 0) as stock,
  (coalesce(s.stock, 0) < p.stock_minimo) as bajo_minimo,
  p.ubicacion
from public.productos p
left join public.producto_stock s on s.producto_id = p.id;

create or replace view public.reporte_inventario
with (security_invoker = on) as
select
  p.id,
  p.sku,
  p.nombre,
  p.categoria_id,
  c.nombre as categoria_nombre,
  p.activo,
  coalesce(s.stock, 0) as stock,
  p.precio_costo,
  p.precio_venta,
  p.precio_mayor,
  p.precio_escolar,
  p.ubicacion
from public.productos p
left join public.producto_stock s on s.producto_id = p.id
left join public.categorias c on c.id = p.categoria_id;

-- El vendedor la necesita para encontrar el producto en el estante.
create or replace view public.pos_productos
with (security_invoker = off) as
select
  p.id, p.sku, p.nombre,
  coalesce(s.stock, 0) as stock,
  p.precio_venta, p.precio_mayor, p.precio_escolar,
  p.descripcion, p.especificaciones, p.encapsulado, p.datasheet_url,
  img.url as imagen_url,
  p.ubicacion
from public.productos p
left join public.producto_stock s on s.producto_id = p.id
left join lateral (
  select url from public.producto_imagenes pi
  where pi.producto_id = p.id order by es_principal desc, orden asc limit 1
) img on true
where p.activo;

grant select on public.pos_productos to authenticated;
