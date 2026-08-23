-- Margen de ganancia por rotación (categorías A/B/C).
--
-- Lo que más rota puede vivir con menos margen; lo que se queda meses en el
-- estante tiene el capital parado y necesita más. El usuario ya trabajaba así
-- en su planilla: cada producto lleva una letra y de ahí salen sus dos precios.
--
-- OJO con la fórmula: el margen es sobre el PRECIO DE VENTA, no un recargo
-- sobre el costo. precio = costo / (1 − margen). Un margen del 40% no es
-- multiplicar por 1,4 sino por 1,667. Es la definición que ya usan los
-- reportes del sistema, y la que hace que "margen 40%" signifique de verdad
-- que 40 de cada 100 bolivianos vendidos son ganancia.

create type public.margen_rotacion as enum ('A', 'B', 'C');

alter table public.productos
  add column if not exists margen public.margen_rotacion not null default 'B';

comment on column public.productos.margen is
  'Categoría de rotación: A rota mucho (margen bajo), C rota poco (margen alto).';

-- Los seis porcentajes, editables desde Configuración. Se guardan como
-- fracción (0.40 = 40%), igual que el resto de porcentajes del sistema.
alter table public.configuracion
  add column if not exists margen_a_unidad numeric(5,4) not null default 0.40,
  add column if not exists margen_a_mayor  numeric(5,4) not null default 0.25,
  add column if not exists margen_b_unidad numeric(5,4) not null default 0.50,
  add column if not exists margen_b_mayor  numeric(5,4) not null default 0.35,
  add column if not exists margen_c_unidad numeric(5,4) not null default 0.65,
  add column if not exists margen_c_mayor  numeric(5,4) not null default 0.40;

-- La letra se ve donde se trabaja con el producto (al final, que es lo único
-- que admite create or replace).
create or replace view public.inventario_admin
with (security_invoker = on) as
select
  p.id,
  p.sku,
  p.nombre,
  p.categoria_id,
  p.stock_minimo,
  p.activo,
  coalesce(s.stock, 0) as stock,
  (coalesce(s.stock, 0) < p.stock_minimo) as bajo_minimo,
  p.ubicacion,
  p.margen
from public.productos p
left join public.producto_stock s on s.producto_id = p.id;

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
  p.precio_escolar,
  p.ubicacion,
  p.margen
from public.productos p
left join public.producto_stock s on s.producto_id = p.id
left join public.categorias c on c.id = p.categoria_id;
