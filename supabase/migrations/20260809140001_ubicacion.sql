-- ============================================================================
-- Ubicación física del producto (CAJA 1, VITRINA PISO 3…) para el inventario.
-- Solo lo usa el admin; no se expone en las vistas públicas.
-- ============================================================================
alter table public.productos add column if not exists ubicacion text;
