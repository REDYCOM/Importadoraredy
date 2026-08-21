-- ============================================================================
-- Módulo de kits escolares (venta a colegios por estudiante).
-- Colegio → Cursos (nivel+nombre) → cada curso tiene un Kit.
-- Kit = materiales (productos reales del inventario, con cantidad y precio de kit).
-- Estudiantes por curso → cada uno un cobro: qué materiales lleva, abonos, saldo,
-- estados armado/entregado. Al entregar se descuenta stock y cuenta la ganancia.
-- Admin configura; vendedor (es_staff) cobra.
-- ============================================================================

-- kit_items gana un precio de kit por material (los kits existían sin usar).
alter table public.kit_items add column if not exists precio numeric(12,2) not null default 0;
alter table public.kits add column if not exists creado_por uuid references auth.users(id);

create table if not exists public.colegios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table if not exists public.cursos (
  id uuid primary key default gen_random_uuid(),
  colegio_id uuid not null references public.colegios(id) on delete cascade,
  nombre text not null,
  nivel text,
  kit_id uuid references public.kits(id) on delete set null,
  orden int not null default 0,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create index if not exists idx_cursos_colegio on public.cursos(colegio_id);

create table if not exists public.estudiantes (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references public.cursos(id) on delete cascade,
  nombre text not null,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create index if not exists idx_estudiantes_curso on public.estudiantes(curso_id);

create table if not exists public.estudiante_kits (
  id uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.estudiantes(id) on delete cascade,
  kit_id uuid references public.kits(id) on delete set null,
  total_congelado numeric(12,2),
  armado boolean not null default false,
  entregado boolean not null default false,
  fecha_entrega timestamptz,
  observacion text,
  venta_id uuid references public.ventas(id) on delete set null,
  creado_en timestamptz not null default now(),
  unique (estudiante_id)
);

create table if not exists public.estudiante_kit_items (
  id uuid primary key default gen_random_uuid(),
  estudiante_kit_id uuid not null references public.estudiante_kits(id) on delete cascade,
  producto_id uuid references public.productos(id) on delete set null,
  nombre text not null,
  precio numeric(12,2) not null default 0,
  cantidad numeric(12,2) not null default 1,
  incluido boolean not null default true
);
create index if not exists idx_eki_ek on public.estudiante_kit_items(estudiante_kit_id);

create table if not exists public.pagos_kit (
  id uuid primary key default gen_random_uuid(),
  estudiante_kit_id uuid not null references public.estudiante_kits(id) on delete cascade,
  monto numeric(12,2) not null check (monto > 0),
  metodo text,
  usuario_id uuid references auth.users(id),
  creado_en timestamptz not null default now()
);
create index if not exists idx_pagos_kit_ek on public.pagos_kit(estudiante_kit_id);

-- RLS
alter table public.colegios enable row level security;
alter table public.cursos enable row level security;
alter table public.estudiantes enable row level security;
alter table public.estudiante_kits enable row level security;
alter table public.estudiante_kit_items enable row level security;
alter table public.pagos_kit enable row level security;

-- Configuración: admin escribe, staff (vendedor) lee.
create policy colegios_admin on public.colegios for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy colegios_staff_sel on public.colegios for select to authenticated using (public.es_staff());
create policy cursos_admin on public.cursos for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy cursos_staff_sel on public.cursos for select to authenticated using (public.es_staff());
create policy estudiantes_admin on public.estudiantes for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy estudiantes_staff_sel on public.estudiantes for select to authenticated using (public.es_staff());
-- kits / kit_items ya tienen política admin-total; agregar lectura para staff.
create policy kits_staff_sel on public.kits for select to authenticated using (public.es_staff());
create policy kit_items_staff_sel on public.kit_items for select to authenticated using (public.es_staff());

-- Cobro: staff (admin + vendedor) todo.
create policy ek_staff on public.estudiante_kits for all to authenticated using (public.es_staff()) with check (public.es_staff());
create policy eki_staff on public.estudiante_kit_items for all to authenticated using (public.es_staff()) with check (public.es_staff());
create policy pk_staff on public.pagos_kit for all to authenticated using (public.es_staff()) with check (public.es_staff());

grant select, insert, update, delete on
  public.colegios, public.cursos, public.estudiantes,
  public.estudiante_kits, public.estudiante_kit_items, public.pagos_kit
to authenticated;
