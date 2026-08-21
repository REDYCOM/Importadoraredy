-- ============================================================================
-- Precios de venta por categoría de cliente.
-- precio_venta = precio "menor / público" (el que muestra la web).
-- Se agregan mayor (mayorista) y escolar (estudiante). Nulos = ese canal no
-- tiene precio especial para el producto. Nunca se exponen en las vistas públicas.
-- ============================================================================
alter table public.productos
  add column if not exists precio_mayor   numeric(12,2) check (precio_mayor   is null or precio_mayor   >= 0),
  add column if not exists precio_escolar numeric(12,2) check (precio_escolar is null or precio_escolar >= 0);
