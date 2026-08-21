-- ============================================================================
-- Etapa 1 · Row Level Security
-- ----------------------------------------------------------------------------
-- Modelo:
--  * RLS activo en TODAS las tablas.
--  * Escritura en cualquier tabla: solo admin  (public.es_admin()).
--  * El público (rol anon) NO tiene política sobre las tablas base -> no puede
--    leer ninguna fila directamente. Toda lectura pública ocurre a través de
--    las vistas `*_publicos/_publicas` (security_invoker = off), que jamás
--    incluyen precio_costo. Así precio_costo es inaccesible para no-admin,
--    incluso indirectamente.
--  * Un usuario solo lee su propio registro en `perfiles`.
--  * movimientos_inventario: admin puede insertar y leer; NADIE actualiza ni
--    borra (sin políticas update/delete + triggers de inmutabilidad).
-- ============================================================================

-- Activar RLS -----------------------------------------------------------------
alter table public.categorias             enable row level security;
alter table public.productos              enable row level security;
alter table public.movimientos_inventario enable row level security;
alter table public.producto_stock         enable row level security;
alter table public.producto_imagenes      enable row level security;
alter table public.precios_volumen        enable row level security;
alter table public.perfiles               enable row level security;
alter table public.clientes               enable row level security;
alter table public.ventas                 enable row level security;
alter table public.venta_items            enable row level security;
alter table public.pagos                  enable row level security;
alter table public.kits                   enable row level security;
alter table public.kit_items              enable row level security;

-- perfiles: lectura propia (o admin); escritura solo admin -------------------
create policy perfiles_select_propio on public.perfiles
  for select to authenticated
  using (id = auth.uid() or public.es_admin());
create policy perfiles_admin_write on public.perfiles
  for all to authenticated
  using (public.es_admin())
  with check (public.es_admin());

-- Patrón admin-total para tablas administrativas ------------------------------
create policy categorias_admin on public.categorias
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy productos_admin on public.productos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy producto_imagenes_admin on public.producto_imagenes
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy precios_volumen_admin on public.precios_volumen
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy clientes_admin on public.clientes
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy ventas_admin on public.ventas
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy venta_items_admin on public.venta_items
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy pagos_admin on public.pagos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy kits_admin on public.kits
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy kit_items_admin on public.kit_items
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- producto_stock: solo lectura admin; la escritura la hace el trigger
-- (SECURITY DEFINER), nunca el cliente.
create policy producto_stock_admin_select on public.producto_stock
  for select to authenticated using (public.es_admin());

-- movimientos_inventario: admin inserta y lee; sin update ni delete -----------
create policy mov_admin_select on public.movimientos_inventario
  for select to authenticated using (public.es_admin());
create policy mov_admin_insert on public.movimientos_inventario
  for insert to authenticated with check (public.es_admin());
-- (deliberadamente sin políticas UPDATE/DELETE: quedan denegadas por defecto)

-- ============================================================================
-- Permisos sobre las vistas públicas (lectura anónima y autenticada)
-- ============================================================================
grant select on
  public.catalogo_productos,
  public.producto_detalle_publico,
  public.imagenes_publicas,
  public.precios_volumen_publicos,
  public.categorias_publicas
to anon, authenticated;

grant execute on function public.buscar_catalogo(text, int, int) to anon, authenticated;
grant execute on function public.stock_disponible(uuid)          to anon, authenticated;
