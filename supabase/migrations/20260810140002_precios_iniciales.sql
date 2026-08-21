-- ============================================================================
-- Precios mayor/escolar iniciales, tomados de la planilla del cliente.
-- (colegio solo en los 3 productos que sí se venden a colegios).
-- ============================================================================
update public.productos p
set precio_mayor = v.mayor, precio_escolar = v.escolar
from (values
  ('IT0001',  37::numeric, null::numeric),
  ('IT0002', 164, null),
  ('IT0003',  11, null),
  ('IT0004',  18, null),
  ('IT0005',  40, 50),
  ('IT0006',  17, 26),
  ('IT0007',   8, null),
  ('IT0008',   3, null),
  ('IT0009',   3, null),
  ('IT0010',  25, null),
  ('IT0011',  24, null),
  ('IT0012',  31, null),
  ('IT0013',   9, null),
  ('IT0014',  12, null),
  ('IT0015',  34, 55)
) as v(sku, mayor, escolar)
where p.sku = v.sku;
