-- ============================================================================
-- Caja / arqueo del vendedor. El vendedor ABRE caja con un fondo, durante el
-- turno cada venta en EFECTIVO entra al efectivo y cada devolución sale; puede
-- registrar entradas/salidas manuales (retiros, gastos). Al CERRAR cuenta el
-- efectivo físico y el sistema muestra la diferencia (arqueo).
-- caja_movimientos es el libro del efectivo: esperado = inicial + entradas − salidas.
-- ============================================================================
create table if not exists public.cajas (
  id            uuid primary key default gen_random_uuid(),
  usuario_id    uuid not null references auth.users(id),
  monto_inicial numeric(12,2) not null default 0,
  monto_contado numeric(12,2),
  estado        text not null default 'abierta' check (estado in ('abierta','cerrada')),
  abierta_en    timestamptz not null default now(),
  cerrada_en    timestamptz
);
-- Una sola caja abierta por vendedor a la vez.
create unique index if not exists uniq_caja_abierta on public.cajas (usuario_id) where estado = 'abierta';

create table if not exists public.caja_movimientos (
  id        uuid primary key default gen_random_uuid(),
  caja_id   uuid not null references public.cajas(id) on delete cascade,
  tipo      text not null check (tipo in ('entrada','salida')),
  monto     numeric(12,2) not null check (monto > 0),
  motivo    text,
  creado_en timestamptz not null default now()
);
create index if not exists idx_caja_mov_caja on public.caja_movimientos (caja_id);

alter table public.cajas enable row level security;
alter table public.caja_movimientos enable row level security;
create policy cajas_staff_select on public.cajas
  for select to authenticated using (usuario_id = auth.uid() or public.es_admin());
create policy caja_mov_staff_select on public.caja_movimientos
  for select to authenticated using (
    exists (select 1 from public.cajas c where c.id = caja_movimientos.caja_id and (c.usuario_id = auth.uid() or public.es_admin()))
  );
grant select on public.cajas, public.caja_movimientos to authenticated;

-- Funciones de caja -----------------------------------------------------------
create or replace function public.abrir_caja(p_monto numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  if exists (select 1 from public.cajas where usuario_id = auth.uid() and estado = 'abierta') then
    raise exception 'CAJA_YA_ABIERTA';
  end if;
  insert into public.cajas (usuario_id, monto_inicial) values (auth.uid(), greatest(coalesce(p_monto,0),0))
    returning id into v_id;
  return v_id;
end $$;
grant execute on function public.abrir_caja(numeric) to authenticated;

create or replace function public.movimiento_caja(p_tipo text, p_monto numeric, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare v_caja uuid;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  if p_tipo not in ('entrada','salida') then raise exception 'Tipo inválido'; end if;
  if p_monto is null or p_monto <= 0 then raise exception 'Monto inválido'; end if;
  select id into v_caja from public.cajas where usuario_id = auth.uid() and estado = 'abierta' limit 1;
  if v_caja is null then raise exception 'SIN_CAJA_ABIERTA'; end if;
  insert into public.caja_movimientos (caja_id, tipo, monto, motivo)
    values (v_caja, p_tipo, p_monto, nullif(trim(coalesce(p_motivo,'')), ''));
end $$;
grant execute on function public.movimiento_caja(text, numeric, text) to authenticated;

create or replace function public.cerrar_caja(p_monto_contado numeric)
returns void language plpgsql security definer set search_path = public as $$
declare v_caja uuid;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  select id into v_caja from public.cajas where usuario_id = auth.uid() and estado = 'abierta' limit 1;
  if v_caja is null then raise exception 'SIN_CAJA_ABIERTA'; end if;
  update public.cajas
    set estado = 'cerrada', monto_contado = greatest(coalesce(p_monto_contado,0),0), cerrada_en = now()
    where id = v_caja;
end $$;
grant execute on function public.cerrar_caja(numeric) to authenticated;

-- Recrea registrar_venta: si es efectivo y hay caja abierta, entra al efectivo.
create or replace function public.registrar_venta(
  p_tipo_cliente public.tipo_cliente, p_metodo text, p_descuento numeric, p_items jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; v_subtotal numeric(12,2) := 0; v_desc numeric(12,2); v_final numeric(12,2);
  v_canal public.canal_venta; it jsonb; v_prod uuid; v_cant numeric; v_precio numeric; v_costo numeric; v_stock numeric; v_caja uuid;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'La venta no tiene productos'; end if;
  v_canal := case when p_tipo_cliente = 'mayorista' then 'mayor'::public.canal_venta else 'menor'::public.canal_venta end;

  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid; v_cant := (it->>'cantidad')::numeric; v_precio := (it->>'precio_unitario')::numeric;
    if v_cant is null or v_cant <= 0 then raise exception 'Cantidad inválida'; end if;
    if v_precio is null or v_precio < 0 then raise exception 'Precio inválido'; end if;
    select coalesce(stock,0) into v_stock from public.producto_stock where producto_id = v_prod;
    if v_cant > coalesce(v_stock,0) then raise exception 'STOCK_INSUFICIENTE'; end if;
    v_subtotal := v_subtotal + v_precio * v_cant;
  end loop;

  v_desc := least(greatest(coalesce(p_descuento,0),0), v_subtotal);
  v_final := v_subtotal - v_desc;

  insert into public.ventas (canal, tipo_cliente, usuario_id, subtotal, total, descuento, estado)
    values (v_canal, p_tipo_cliente, auth.uid(), v_subtotal, v_final, v_desc, 'pagada') returning id into v_id;

  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid; v_cant := (it->>'cantidad')::numeric; v_precio := (it->>'precio_unitario')::numeric;
    select coalesce(precio_costo,0) into v_costo from public.productos where id = v_prod;
    insert into public.venta_items (venta_id, producto_id, cantidad, precio_unitario, costo_unitario_al_momento)
      values (v_id, v_prod, v_cant, v_precio, coalesce(v_costo,0));
    insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, referencia_id, usuario_id, motivo)
      values (v_prod, 'venta', -v_cant, coalesce(v_costo,0), v_id, auth.uid(), 'Venta');
  end loop;

  insert into public.pagos (venta_id, monto, metodo) values (v_id, v_final, coalesce(nullif(trim(p_metodo),''),'contado'));

  if lower(coalesce(p_metodo,'')) = 'efectivo' then
    select id into v_caja from public.cajas where usuario_id = auth.uid() and estado = 'abierta' limit 1;
    if v_caja is not null and v_final > 0 then
      insert into public.caja_movimientos (caja_id, tipo, monto, motivo) values (v_caja, 'entrada', v_final, 'Venta');
    end if;
  end if;
  return v_id;
end $$;
grant execute on function public.registrar_venta(public.tipo_cliente, text, numeric, jsonb) to authenticated;

-- Recrea devolver_items: la devolución sale del efectivo de la caja abierta.
create or replace function public.devolver_items(p_venta_id uuid, p_items jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  it jsonb; v_prod uuid; v_cant numeric; v_item record; v_estado public.estado_venta; v_total numeric; v_desc numeric; v_refund numeric := 0; v_caja uuid;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  select estado, descuento into v_estado, v_desc from public.ventas where id = p_venta_id;
  if v_estado is null then raise exception 'La venta no existe'; end if;
  if v_estado = 'anulada' then raise exception 'La venta ya está anulada'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'No hay productos para devolver'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid; v_cant := (it->>'cantidad')::numeric;
    if v_cant is null or v_cant <= 0 then continue; end if;
    select * into v_item from public.venta_items where venta_id = p_venta_id and producto_id = v_prod limit 1;
    if not found then raise exception 'Un producto no pertenece a la venta'; end if;
    if v_cant > v_item.cantidad then raise exception 'DEVOLUCION_EXCEDE'; end if;
    v_refund := v_refund + v_cant * v_item.precio_unitario;
    insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, referencia_id, usuario_id, motivo)
      values (v_prod, 'devolucion', v_cant, v_item.costo_unitario_al_momento, p_venta_id, auth.uid(), 'Devolución');
    if v_cant = v_item.cantidad then delete from public.venta_items where id = v_item.id;
    else update public.venta_items set cantidad = cantidad - v_cant where id = v_item.id; end if;
  end loop;

  select coalesce(sum(precio_unitario*cantidad),0) into v_total from public.venta_items where venta_id = p_venta_id;
  if not exists (select 1 from public.venta_items where venta_id = p_venta_id) then
    update public.ventas set total = 0, subtotal = 0, estado = 'anulada' where id = p_venta_id;
  else
    update public.ventas set subtotal = v_total, total = greatest(v_total - coalesce(v_desc,0),0) where id = p_venta_id;
  end if;

  select id into v_caja from public.cajas where usuario_id = auth.uid() and estado = 'abierta' limit 1;
  if v_caja is not null and v_refund > 0 then
    insert into public.caja_movimientos (caja_id, tipo, monto, motivo) values (v_caja, 'salida', v_refund, 'Devolución');
  end if;
end $$;
grant execute on function public.devolver_items(uuid, jsonb) to authenticated;
