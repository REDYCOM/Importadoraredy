-- ============================================================================
-- Configuración del sitio (fila única): WhatsApp, redes, datos de la tienda.
-- Editable desde el panel de administración. Lectura pública (no sensible).
-- ============================================================================
create table public.configuracion (
  id             boolean primary key default true,
  whatsapp       text not null default '',
  facebook_url   text not null default '',
  tiktok_url     text not null default '',
  direccion      text not null default '',
  horario        text not null default '',
  actualizado_en timestamptz not null default now(),
  constraint fila_unica check (id)
);

insert into public.configuracion (id) values (true) on conflict do nothing;

alter table public.configuracion enable row level security;

-- Lectura pública (todos los campos son públicos: número, redes, dirección).
create policy configuracion_lectura_publica on public.configuracion
  for select to anon, authenticated using (true);

-- Escritura solo admin.
create policy configuracion_admin on public.configuracion
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

grant select on public.configuracion to anon, authenticated;
