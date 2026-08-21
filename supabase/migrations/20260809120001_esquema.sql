-- ============================================================================
-- Etapa 1 · Esquema completo
-- Importadora de componentes electrónicos (Bolivia · Bs)
-- ----------------------------------------------------------------------------
-- Principio: `productos` es UNA sola tabla, expuesta de dos maneras (público y
-- admin). El stock NO se guarda como número mutable: se deriva de
-- `movimientos_inventario`. Este archivo crea tablas, tipos, índices y triggers
-- estructurales. Stock/búsqueda/vistas van en 20260809120002; RLS en ...0003.
-- ============================================================================

-- Extensiones -----------------------------------------------------------------
create extension if not exists pgcrypto;    -- gen_random_uuid()
create extension if not exists pg_trgm;     -- búsqueda difusa por trigramas
create extension if not exists btree_gist;  -- exclusión de rangos por producto

-- Normalización de SKU (IMMUTABLE para usarla en columna generada e índices) ---
-- "LM358", "lm358n", "LM 358", "lm-358"  ->  se comparan tras normalizar.
create or replace function public.normalizar_sku(texto text)
returns text
language sql
immutable
as $$
  select lower(regexp_replace(coalesce(texto, ''), '[^a-zA-Z0-9]', '', 'g'));
$$;

-- ============================================================================
-- Tipos enumerados
-- ============================================================================
create type public.tipo_movimiento as enum ('compra', 'venta', 'ajuste', 'devolucion');
create type public.rol_usuario     as enum ('admin', 'vendedor');
create type public.tipo_cliente    as enum ('publico', 'mayorista', 'estudiante');
create type public.canal_venta     as enum ('web', 'menor', 'mayor', 'kit');
create type public.estado_venta    as enum ('borrador', 'confirmada', 'pagada', 'anulada');

-- ============================================================================
-- categorias  (jerarquía de dos niveles)
-- ============================================================================
create table public.categorias (
  id                      uuid primary key default gen_random_uuid(),
  nombre                  text not null,
  slug                    text not null unique,
  categoria_padre_id      uuid references public.categorias(id) on delete restrict,
  imagen_placeholder_url  text,
  orden                   int  not null default 0,
  creado_en               timestamptz not null default now()
);
create index idx_categorias_padre on public.categorias (categoria_padre_id);

-- Máximo dos niveles: el padre de una categoría no puede tener a su vez padre.
create or replace function public.validar_nivel_categoria()
returns trigger language plpgsql as $$
begin
  if new.categoria_padre_id is not null
     and exists (
       select 1 from public.categorias c
       where c.id = new.categoria_padre_id and c.categoria_padre_id is not null
     ) then
    raise exception 'Solo se permiten dos niveles de categorías.';
  end if;
  return new;
end $$;
create trigger trg_nivel_categoria
  before insert or update on public.categorias
  for each row execute function public.validar_nivel_categoria();

-- ============================================================================
-- productos  (catálogo público + inventario admin en la misma fila)
-- ============================================================================
create table public.productos (
  id                uuid primary key default gen_random_uuid(),
  sku               text not null unique,
  -- columna generada: siempre sincronizada con `sku`, no editable a mano
  sku_normalizado   text generated always as (public.normalizar_sku(sku)) stored,
  nombre            text not null,
  descripcion       text,
  categoria_id      uuid references public.categorias(id) on delete restrict,
  fabricante        text,
  encapsulado       text,
  especificaciones  jsonb not null default '{}'::jsonb,
  datasheet_url     text,
  unidad_de_venta   text not null default 'unidad',
  precio_costo      numeric(12,2) not null default 0 check (precio_costo >= 0),  -- NUNCA público
  precio_venta      numeric(12,2) not null default 0 check (precio_venta >= 0),
  stock_minimo      numeric(12,2) not null default 0 check (stock_minimo >= 0),
  visible_en_web    boolean not null default false,
  activo            boolean not null default true,
  destacado         boolean not null default false,
  -- vector de texto completo en español para nombre/descripción/fabricante
  busqueda          tsvector generated always as (
                      to_tsvector('spanish',
                        coalesce(nombre, '') || ' ' ||
                        coalesce(descripcion, '') || ' ' ||
                        coalesce(fabricante, ''))
                    ) stored,
  creado_en         timestamptz not null default now()
);

-- Índices de búsqueda y filtrado (ver estrategia en migración ...0002)
create index idx_productos_sku_norm       on public.productos (sku_normalizado text_pattern_ops); -- exacto + prefijo
create index idx_productos_sku_norm_trgm  on public.productos using gin (sku_normalizado gin_trgm_ops); -- difusa
create index idx_productos_busqueda       on public.productos using gin (busqueda);
create index idx_productos_categoria      on public.productos (categoria_id);
create index idx_productos_especs         on public.productos using gin (especificaciones); -- filtros dinámicos
create index idx_productos_visibles       on public.productos (categoria_id) where activo and visible_en_web;

-- ============================================================================
-- movimientos_inventario  (fuente de verdad del stock · solo append)
-- ============================================================================
create table public.movimientos_inventario (
  id             uuid primary key default gen_random_uuid(),
  producto_id    uuid not null references public.productos(id) on delete restrict,
  tipo           public.tipo_movimiento not null,
  cantidad       numeric(12,2) not null check (cantidad <> 0),  -- + entra, - sale
  costo_unitario numeric(12,2) check (costo_unitario is null or costo_unitario >= 0),
  referencia_id  uuid,                                          -- venta/orden que lo originó
  usuario_id     uuid references auth.users(id),
  motivo         text,
  creado_en      timestamptz not null default now(),
  -- los ajustes manuales exigen motivo
  constraint motivo_en_ajuste check (
    tipo <> 'ajuste' or (motivo is not null and length(trim(motivo)) > 0)
  )
);
create index idx_mov_producto      on public.movimientos_inventario (producto_id);
create index idx_mov_producto_fecha on public.movimientos_inventario (producto_id, creado_en desc);

-- Inmutabilidad a nivel de motor (defensa adicional a las políticas RLS):
-- para corregir se registra un movimiento inverso, nunca se edita ni borra.
create or replace function public.movimientos_inmutables()
returns trigger language plpgsql as $$
begin
  raise exception
    'Los movimientos de inventario no se editan ni se eliminan; registre un movimiento inverso.';
end $$;
create trigger trg_mov_no_update before update on public.movimientos_inventario
  for each row execute function public.movimientos_inmutables();
create trigger trg_mov_no_delete before delete on public.movimientos_inventario
  for each row execute function public.movimientos_inmutables();

-- ============================================================================
-- producto_imagenes  (máx. 4 por producto, una principal)
-- ============================================================================
create table public.producto_imagenes (
  id           uuid primary key default gen_random_uuid(),
  producto_id  uuid not null references public.productos(id) on delete cascade,
  url          text not null,
  es_principal boolean not null default false,
  orden        int not null default 0,
  creado_en    timestamptz not null default now()
);
-- una sola imagen principal por producto
create unique index uniq_imagen_principal
  on public.producto_imagenes (producto_id) where es_principal;

create or replace function public.limitar_imagenes()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.producto_imagenes where producto_id = new.producto_id) >= 4 then
    raise exception 'Máximo 4 imágenes por producto.';
  end if;
  return new;
end $$;
create trigger trg_limitar_imagenes before insert on public.producto_imagenes
  for each row execute function public.limitar_imagenes();

-- ============================================================================
-- precios_volumen  (escalas 1-9 / 10-99 / 100+ · incluyen IVA)
-- ============================================================================
create table public.precios_volumen (
  id              uuid primary key default gen_random_uuid(),
  producto_id     uuid not null references public.productos(id) on delete cascade,
  cantidad_minima int not null check (cantidad_minima >= 1),
  cantidad_maxima int check (cantidad_maxima is null or cantidad_maxima >= cantidad_minima),
  precio_unitario numeric(12,2) not null check (precio_unitario >= 0),
  creado_en       timestamptz not null default now(),
  -- las escalas de un mismo producto no pueden solaparse (cantidad_maxima null = "y más")
  constraint sin_solape_escalas exclude using gist (
    producto_id with =,
    int4range(cantidad_minima,
              case when cantidad_maxima is null then null else cantidad_maxima + 1 end) with &&
  )
);
create index idx_precios_volumen_producto on public.precios_volumen (producto_id);

-- ============================================================================
-- perfiles  (extiende auth.users · rol admin/vendedor)
-- ============================================================================
create table public.perfiles (
  id        uuid primary key references auth.users(id) on delete cascade,
  nombre    text,
  rol       public.rol_usuario not null default 'vendedor',
  activo    boolean not null default true,
  creado_en timestamptz not null default now()
);

-- ============================================================================
-- Tablas preparadas para etapas futuras (sin interfaz todavía)
-- ============================================================================
create table public.clientes (
  id        uuid primary key default gen_random_uuid(),
  nombre    text not null,
  telefono  text,
  nit       text,
  tipo      public.tipo_cliente not null default 'publico',
  activo    boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.ventas (
  id         uuid primary key default gen_random_uuid(),
  canal      public.canal_venta not null,
  cliente_id uuid references public.clientes(id) on delete restrict,
  usuario_id uuid references auth.users(id),
  subtotal   numeric(12,2) not null default 0,
  total      numeric(12,2) not null default 0,
  estado     public.estado_venta not null default 'borrador',
  creado_en  timestamptz not null default now()
);
create index idx_ventas_cliente on public.ventas (cliente_id);

create table public.venta_items (
  id                        uuid primary key default gen_random_uuid(),
  venta_id                  uuid not null references public.ventas(id) on delete cascade,
  producto_id               uuid not null references public.productos(id) on delete restrict,
  cantidad                  numeric(12,2) not null check (cantidad > 0),
  precio_unitario           numeric(12,2) not null,
  -- congela el costo del momento para calcular márgenes históricos reales
  costo_unitario_al_momento numeric(12,2) not null default 0
);
create index idx_venta_items_venta    on public.venta_items (venta_id);
create index idx_venta_items_producto on public.venta_items (producto_id);

create table public.pagos (
  id        uuid primary key default gen_random_uuid(),
  venta_id  uuid not null references public.ventas(id) on delete cascade,
  monto     numeric(12,2) not null check (monto > 0),
  metodo    text,
  creado_en timestamptz not null default now()
);
create index idx_pagos_venta on public.pagos (venta_id);

create table public.kits (
  id        uuid primary key default gen_random_uuid(),
  nombre    text not null,
  grado     text,
  precio    numeric(12,2) not null default 0,
  activo    boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.kit_items (
  id          uuid primary key default gen_random_uuid(),
  kit_id      uuid not null references public.kits(id) on delete cascade,
  producto_id uuid not null references public.productos(id) on delete restrict,
  cantidad    numeric(12,2) not null check (cantidad > 0)
);
create index idx_kit_items_kit on public.kit_items (kit_id);
