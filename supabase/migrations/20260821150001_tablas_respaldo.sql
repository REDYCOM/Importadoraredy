-- El respaldo llevaba una lista de tablas escrita a mano y se quedó atrás: al
-- crecer el sistema (kits escolares, colegios, promociones, rendiciones) nadie
-- actualizó la lista y esas tablas dejaron de respaldarse en silencio.
--
-- Ahora la lista la da la base: cualquier tabla nueva entra sola al respaldo.

create or replace function public.tablas_respaldo()
returns setof text
language sql stable security definer set search_path = public as $$
  select c.relname::text
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'                       -- solo tablas, nunca vistas
    and public.es_admin()
  order by c.relname;
$$;

grant execute on function public.tablas_respaldo() to authenticated;
