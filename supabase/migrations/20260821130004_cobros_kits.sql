-- Control del dinero que recaudan los profesores.
--
-- El profesor no abre caja: cobra en el colegio y el admin concilia cada tanto
-- (más o menos una vez por semana) contando el efectivo y comparando el QR.
-- Esta migración da las dos piezas: una vista unificada de lo cobrado y una
-- tabla donde queda registrada cada rendición.

-- Todo lo que entra por manos de una persona, venga del kit o de una venta
-- suelta, con su método de pago. security_invoker = off + filtro es_admin:
-- solo el administrador ve esta pantalla.
create or replace view public.cobros_personal
with (security_invoker = off) as
select
  pk.id                          as pago_id,
  'kit'::text                    as origen,
  pk.creado_en                   as fecha,
  coalesce(nullif(lower(pk.metodo), ''), 'efectivo') as metodo,
  pk.monto                       as monto,
  pk.usuario_id                  as usuario_id,
  per.nombre                     as usuario,
  col.id                         as colegio_id,
  col.nombre                     as colegio,
  e.nombre                       as detalle
from public.pagos_kit pk
join public.estudiante_kits ek on ek.id = pk.estudiante_kit_id
join public.estudiantes e      on e.id = ek.estudiante_id
join public.cursos c           on c.id = e.curso_id
join public.colegios col       on col.id = c.colegio_id
left join public.perfiles per  on per.id = pk.usuario_id
where public.es_admin()

union all

select
  pg.id                          as pago_id,
  'venta'::text                  as origen,
  pg.creado_en                   as fecha,
  coalesce(nullif(lower(pg.metodo), ''), 'efectivo') as metodo,
  pg.monto                       as monto,
  v.usuario_id                   as usuario_id,
  per.nombre                     as usuario,
  null::uuid                     as colegio_id,
  null::text                     as colegio,
  'Venta de mostrador'::text     as detalle
from public.pagos pg
join public.ventas v          on v.id = pg.venta_id
left join public.perfiles per on per.id = v.usuario_id
where public.es_admin()
  and v.estado <> 'anulada'
  and exists (
    select 1 from public.perfiles p2
    where p2.id = v.usuario_id and p2.rol = 'profesor'
  );

grant select on public.cobros_personal to authenticated;

-- Rendiciones: el admin cuenta el efectivo de un periodo y queda el registro.
create table if not exists public.rendiciones (
  id                uuid primary key default gen_random_uuid(),
  -- Apunta a perfiles (no a auth.users) para poder mostrar el nombre al listar;
  -- si la cuenta se borra, la rendición conserva sus cifras sin autor.
  usuario_id        uuid references public.perfiles(id) on delete set null,
  desde             date not null,
  hasta             date not null,
  efectivo_esperado numeric(12,2) not null default 0,
  efectivo_contado  numeric(12,2) not null default 0,
  qr_esperado       numeric(12,2) not null default 0,
  notas             text,
  creado_por        uuid references auth.users(id),
  creado_en         timestamptz not null default now(),
  constraint rango_valido check (hasta >= desde)
);
create index if not exists idx_rendiciones_fecha on public.rendiciones (desde desc);

alter table public.rendiciones enable row level security;
create policy rendiciones_admin on public.rendiciones
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, delete on public.rendiciones to authenticated;
