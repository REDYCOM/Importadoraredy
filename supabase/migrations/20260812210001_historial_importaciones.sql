-- ============================================================================
-- Historial de importaciones. Cada vez que se registra una importación se
-- guarda una cabecera + sus líneas (con proveedor, costos USD, landed, precios)
-- para poder comparar precios de proveedores en el tiempo. Snapshots de sku/
-- nombre para que el historial sobreviva a borrados/renombrados de productos.
-- ============================================================================
create table if not exists public.importaciones (
  id                  uuid primary key default gen_random_uuid(),
  proveedor           text,
  modo_flete          text not null,
  tipo_cambio         numeric(10,4) not null default 0,
  prorrateo           text,
  tarifa_flete_gramo  numeric(12,6),
  flete_total         numeric(12,2),
  comision_pct        numeric(6,3),
  impuestos_pct       numeric(6,3),
  otros               numeric(12,2),
  total_fob_usd       numeric(14,2) not null default 0,
  total_flete_usd     numeric(14,2) not null default 0,
  total_costo_usd     numeric(14,2) not null default 0,
  total_costo_bs      numeric(14,2) not null default 0,
  num_lineas          int not null default 0,
  notas               text,
  usuario_id          uuid references auth.users(id),
  creado_en           timestamptz not null default now()
);
create index if not exists idx_importaciones_fecha on public.importaciones (creado_en desc);

create table if not exists public.importacion_items (
  id             uuid primary key default gen_random_uuid(),
  importacion_id uuid not null references public.importaciones(id) on delete cascade,
  producto_id    uuid references public.productos(id) on delete set null,
  sku            text not null,
  nombre         text,
  cantidad       numeric(12,2) not null,
  costo_usd      numeric(12,4) not null,
  flete_usd      numeric(12,4),
  landed_usd     numeric(12,4),
  costo_bs       numeric(12,2),
  precio_menor   numeric(12,2),
  precio_mayor   numeric(12,2),
  precio_escolar numeric(12,2),
  es_nuevo       boolean not null default false
);
create index if not exists idx_imp_items_imp on public.importacion_items (importacion_id);
create index if not exists idx_imp_items_sku on public.importacion_items (lower(sku));

alter table public.importaciones enable row level security;
alter table public.importacion_items enable row level security;
create policy importaciones_admin on public.importaciones
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy importacion_items_admin on public.importacion_items
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.importaciones, public.importacion_items to authenticated;
