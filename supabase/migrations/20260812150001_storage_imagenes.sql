-- ============================================================================
-- Storage para imágenes de productos.
-- Bucket público (lectura por URL directa) pero escritura solo admin.
-- Las URLs públicas de los objetos se guardan en producto_imagenes.url y las
-- vistas *_publicas ya las exponen tal cual.
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do update set public = true;

-- Escritura (subir / reemplazar / borrar): solo admin.
drop policy if exists "productos_admin_insert" on storage.objects;
create policy "productos_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'productos' and public.es_admin());

drop policy if exists "productos_admin_update" on storage.objects;
create policy "productos_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'productos' and public.es_admin())
  with check (bucket_id = 'productos' and public.es_admin());

drop policy if exists "productos_admin_delete" on storage.objects;
create policy "productos_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'productos' and public.es_admin());
