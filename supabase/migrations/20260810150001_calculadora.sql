-- ============================================================================
-- Soporte de la calculadora de precios de importación.
-- tipo_cambio (Bs por USD) global en configuración; costo_usd por producto
-- (para reajustar precios cuando cambia el dólar, sin recargar archivos).
-- ============================================================================
alter table public.configuracion
  add column if not exists tipo_cambio numeric(10,4) not null default 0;

alter table public.productos
  add column if not exists costo_usd numeric(12,4) check (costo_usd is null or costo_usd >= 0);
