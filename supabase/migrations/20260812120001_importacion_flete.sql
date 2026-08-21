-- ============================================================================
-- Importación por peso (avión) + comisión/impuestos como porcentaje.
-- El flete aéreo se calcula por peso: peso_gramos × tarifa por gramo (USD).
-- La tarifa/gramo, el % de comisión de transferencia y el % de impuestos se
-- guardan como valores por defecto en la configuración (se pueden ajustar por
-- importación). El flete marítimo sigue prorrateándose por valor o cantidad.
-- ============================================================================
alter table public.productos
  add column if not exists peso_gramos numeric(12,2)
    check (peso_gramos is null or peso_gramos >= 0);

alter table public.configuracion
  add column if not exists tarifa_flete_gramo_usd numeric(12,6) not null default 0,
  add column if not exists comision_pct numeric(6,3) not null default 0,
  add column if not exists impuestos_pct numeric(6,3) not null default 0;
