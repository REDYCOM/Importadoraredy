-- ============================================================================
-- Banners / promociones editables del panel principal (hero de la tienda).
-- El admin crea varios (ofertas de temporada, eventos), con imagen/título/texto/
-- botón, y los activa/desactiva o los programa por fechas (desde/hasta).
-- Los activos y vigentes aparecen primero en el carrusel de la portada.
-- ============================================================================
create table if not exists public.banners (
  id         uuid primary key default gen_random_uuid(),
  eyebrow    text,
  titulo     text not null,
  subtitulo  text,
  cta_texto  text,
  cta_url    text,
  imagen_url text,
  color      text,                          -- degradado CSS de fondo (null = por defecto)
  activo     boolean not null default true,
  orden      int not null default 0,
  desde      timestamptz,
  hasta      timestamptz,
  creado_en  timestamptz not null default now()
);

alter table public.banners enable row level security;
create policy banners_admin on public.banners
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.banners to authenticated;

-- Vista pública: solo banners activos y vigentes (lectura anónima, como el resto).
create or replace view public.banners_publicos
with (security_invoker = off) as
select id, eyebrow, titulo, subtitulo, cta_texto, cta_url, imagen_url, color, orden
from public.banners
where activo
  and (desde is null or now() >= desde)
  and (hasta is null or now() <= hasta);
grant select on public.banners_publicos to anon, authenticated;
