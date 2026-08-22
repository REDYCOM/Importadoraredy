-- Estado de kit por estudiante, calculado en la base.
--
-- El panel del profesor lista cientos de estudiantes con su estado de pago; sin
-- esta vista habría que traerse todos los kits, items y pagos al servidor para
-- sumarlos en memoria. Aquí se filtra y pagina directamente en Postgres.
--
-- security_invoker = off para no exponer las tablas de fondo, y el recorte por
-- colegio lo hace puede_ver_colegio(): el admin y los vendedores ven todo, el
-- profesor solo los colegios que tiene asignados.

create or replace view public.kits_estado_estudiante
with (security_invoker = off) as
select
  e.id                          as estudiante_id,
  e.nombre                      as estudiante,
  c.id                          as curso_id,
  c.nombre                      as curso,
  c.nivel                       as nivel,
  c.orden                       as curso_orden,
  col.id                        as colegio_id,
  col.nombre                    as colegio,
  ek.id                         as estudiante_kit_id,
  coalesce(ek.armado, false)    as armado,
  coalesce(ek.entregado, false) as entregado,
  coalesce(ek.observacion, '')  as observacion,
  coalesce(m.incluidos, 0)      as materiales_incluidos,
  coalesce(m.total_items, 0)    as materiales_total,
  round(coalesce(ek.total_congelado, m.total_bs, 0), 2) as total,
  round(coalesce(p.pagado, 0), 2)                       as pagado,
  round(coalesce(ek.total_congelado, m.total_bs, 0) - coalesce(p.pagado, 0), 2) as saldo,
  case
    when ek.id is null                                        then 'no_registrado'
    when coalesce(ek.total_congelado, m.total_bs, 0) <= 0     then 'sin_pago'
    when coalesce(p.pagado, 0) <= 0                           then 'sin_pago'
    when coalesce(p.pagado, 0)
         >= coalesce(ek.total_congelado, m.total_bs, 0)       then 'pagado'
    else 'parcial'
  end as estado
from public.estudiantes e
join public.cursos   c   on c.id = e.curso_id
join public.colegios col on col.id = c.colegio_id
left join public.estudiante_kits ek on ek.estudiante_id = e.id
left join lateral (
  select
    count(*) filter (where i.incluido)                                  as incluidos,
    count(*)                                                            as total_items,
    coalesce(sum(i.precio * i.cantidad) filter (where i.incluido), 0)   as total_bs
  from public.estudiante_kit_items i
  where i.estudiante_kit_id = ek.id
) m on true
left join lateral (
  select coalesce(sum(pk.monto), 0) as pagado
  from public.pagos_kit pk
  where pk.estudiante_kit_id = ek.id
) p on true
where public.puede_ver_colegio(col.id);

grant select on public.kits_estado_estudiante to authenticated;

-- La vista se recorre por curso y por colegio en cada pantalla.
create index if not exists idx_estudiantes_curso on public.estudiantes (curso_id);
create index if not exists idx_cursos_colegio    on public.cursos (colegio_id);
create index if not exists idx_eki_ek            on public.estudiante_kit_items (estudiante_kit_id);
create index if not exists idx_pagos_kit_ek      on public.pagos_kit (estudiante_kit_id);
