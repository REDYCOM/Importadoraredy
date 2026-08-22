-- Asignación de colegios a cada profesor. Es una tabla y no una columna en
-- perfiles porque un profesor puede cubrir más de un colegio en temporada alta.

create table if not exists public.profesor_colegios (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  colegio_id uuid not null references public.colegios(id) on delete cascade,
  creado_en  timestamptz not null default now(),
  primary key (usuario_id, colegio_id)
);
create index if not exists idx_prof_col_usuario on public.profesor_colegios (usuario_id);

alter table public.profesor_colegios enable row level security;

-- El admin asigna; el profesor solo puede leer las suyas.
create policy prof_col_admin on public.profesor_colegios
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy prof_col_propias on public.profesor_colegios
  for select to authenticated using (usuario_id = auth.uid());

grant select on public.profesor_colegios to authenticated;

-- El profesor es personal: necesita leer colegios/cursos/estudiantes/kits y
-- registrar cobros, igual que el vendedor. El recorte por colegio se aplica en
-- las consultas del panel.
create or replace function public.es_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol in ('admin', 'vendedor', 'profesor') and activo
  );
$$;

-- ¿El usuario actual tiene acceso a este colegio? El admin ve todos.
create or replace function public.puede_ver_colegio(p_colegio_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.es_admin()
      or exists (
        select 1 from public.profesor_colegios pc
        where pc.usuario_id = auth.uid() and pc.colegio_id = p_colegio_id
      )
      or exists (
        select 1 from public.perfiles
        where id = auth.uid() and rol = 'vendedor' and activo
      );
$$;
grant execute on function public.puede_ver_colegio(uuid) to authenticated;
