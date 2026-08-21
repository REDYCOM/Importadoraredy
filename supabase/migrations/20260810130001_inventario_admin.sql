-- ============================================================================
-- Vista de inventario para el panel admin: stock actual + bandera bajo mínimo.
-- security_invoker = on -> respeta las RLS del que consulta (solo admin ve todo).
-- ============================================================================
create view public.inventario_admin
with (security_invoker = on) as
select
  p.id,
  p.sku,
  p.nombre,
  p.categoria_id,
  p.stock_minimo,
  p.activo,
  coalesce(s.stock, 0) as stock,
  (coalesce(s.stock, 0) < p.stock_minimo) as bajo_minimo
from public.productos p
left join public.producto_stock s on s.producto_id = p.id;

grant select on public.inventario_admin to authenticated;
