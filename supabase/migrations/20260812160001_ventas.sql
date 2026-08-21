-- ============================================================================
-- Módulo de ventas (usa las tablas ya existentes ventas/venta_items/pagos).
-- Se guarda el tipo de cliente en la venta (público/mayorista/estudiante) para
-- reportar la ganancia real por segmento. La ganancia se calcula con el costo
-- CONGELADO al momento de la venta (venta_items.costo_unitario_al_momento).
-- ============================================================================
alter table public.ventas
  add column if not exists tipo_cliente public.tipo_cliente not null default 'publico';

-- Resumen por venta: total, costo, ganancia real y unidades. security_invoker
-- => solo admin (RLS) ve estos datos.
create or replace view public.ventas_resumen
with (security_invoker = on) as
select
  v.id,
  v.creado_en,
  v.canal,
  v.tipo_cliente,
  v.cliente_id,
  v.estado,
  v.total,
  coalesce(sum(vi.cantidad * vi.costo_unitario_al_momento), 0) as costo_total,
  coalesce(sum(vi.cantidad * (vi.precio_unitario - vi.costo_unitario_al_momento)), 0) as ganancia,
  coalesce(sum(vi.cantidad), 0) as unidades,
  count(vi.id) as num_items
from public.ventas v
left join public.venta_items vi on vi.venta_id = v.id
group by v.id;

grant select on public.ventas_resumen to authenticated;
