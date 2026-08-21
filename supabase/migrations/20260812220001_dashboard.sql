-- ============================================================================
-- Soporte del dashboard y ventas por vendedor.
--  * ventas_resumen ahora expone usuario_id (para filtrar/agrupar por vendedor).
--  * resumen_productos_vendidos(desde, hasta): agregados por producto (unidades,
--    ingreso, ganancia) de ventas no anuladas, para los gráficos del dashboard.
-- ============================================================================
create or replace view public.ventas_resumen
with (security_invoker = on) as
select
  v.id, v.creado_en, v.canal, v.tipo_cliente, v.cliente_id, v.estado, v.total,
  coalesce(sum(vi.cantidad * vi.costo_unitario_al_momento), 0) as costo_total,
  coalesce(sum(vi.cantidad * (vi.precio_unitario - vi.costo_unitario_al_momento)), 0) - v.descuento as ganancia,
  coalesce(sum(vi.cantidad), 0) as unidades,
  count(vi.id) as num_items,
  v.descuento,
  v.usuario_id
from public.ventas v
left join public.venta_items vi on vi.venta_id = v.id
group by v.id;
grant select on public.ventas_resumen to authenticated;

create or replace function public.resumen_productos_vendidos(p_desde timestamptz, p_hasta timestamptz)
returns table (producto_id uuid, sku text, nombre text, unidades numeric, ingreso numeric, ganancia numeric)
language sql stable as $$
  select vi.producto_id, p.sku, p.nombre,
    sum(vi.cantidad) as unidades,
    sum(vi.cantidad * vi.precio_unitario) as ingreso,
    sum(vi.cantidad * (vi.precio_unitario - vi.costo_unitario_al_momento)) as ganancia
  from public.venta_items vi
  join public.ventas v on v.id = vi.venta_id
  join public.productos p on p.id = vi.producto_id
  where v.estado <> 'anulada'
    and v.creado_en >= p_desde
    and (p_hasta is null or v.creado_en <= p_hasta)
  group by vi.producto_id, p.sku, p.nombre;
$$;
grant execute on function public.resumen_productos_vendidos(timestamptz, timestamptz) to authenticated;
