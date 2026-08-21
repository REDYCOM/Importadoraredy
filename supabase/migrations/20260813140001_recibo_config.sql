-- ============================================================================
-- Recibo térmico opcional. recibo_ancho_mm: 0 = desactivado (no se imprime),
-- 80 o 58 = ancho del papel de la impresora térmica (ej. Epson TM-T20IV = 80mm).
-- ============================================================================
alter table public.configuracion
  add column if not exists recibo_ancho_mm smallint not null default 80;
