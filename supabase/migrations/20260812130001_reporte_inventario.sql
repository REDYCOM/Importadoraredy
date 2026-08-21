-- ============================================================================
-- Vista para el reporte de márgenes y valor de inventario (panel admin).
-- Junta stock actual + costo + los 3 precios de venta por producto.
-- security_invoker = on -> solo el admin (con RLS) ve estos datos sensibles
-- (precio_costo nunca debe salir al público).
-- ============================================================================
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
  p.precio_escolar
from public.productos p
left join public.producto_stock s on s.producto_id = p.id
left join public.categorias c on c.id = p.categoria_id;

grant select on public.reporte_inventario to authenticated;
