-- ============================================================================
-- Descuento por venta + ficha rápida en el POS.
--  * ventas.descuento: monto descontado del subtotal. La ganancia real le resta
--    el descuento (menos ingreso, misma base de costo).
--  * registrar_venta gana p_descuento (recrea la función).
--  * devolver_items recalcula el total restando el descuento.
--  * pos_productos expone descripción/especificaciones/encapsulado/datasheet
--    (sin costo) para mostrar la ficha del producto al vendedor.
-- ============================================================================
alter table public.ventas add column if not exists descuento numeric(12,2) not null default 0;

-- Vista de venta: la ganancia real ahora resta el descuento.
create or replace view public.ventas_resumen
with (security_invoker = on) as
select
  v.id, v.creado_en, v.canal, v.tipo_cliente, v.cliente_id, v.estado, v.total,
  coalesce(sum(vi.cantidad * vi.costo_unitario_al_momento), 0) as costo_total,
  coalesce(sum(vi.cantidad * (vi.precio_unitario - vi.costo_unitario_al_momento)), 0) - v.descuento as ganancia,
  coalesce(sum(vi.cantidad), 0) as unidades,
  count(vi.id) as num_items,
  v.descuento
from public.ventas v
left join public.venta_items vi on vi.venta_id = v.id
group by v.id;
grant select on public.ventas_resumen to authenticated;

-- Registrar venta con descuento.
drop function if exists public.registrar_venta(public.tipo_cliente, text, jsonb);
create or replace function public.registrar_venta(
  p_tipo_cliente public.tipo_cliente,
  p_metodo text,
  p_descuento numeric,
  p_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; v_subtotal numeric(12,2) := 0; v_desc numeric(12,2); v_final numeric(12,2);
  v_canal public.canal_venta; it jsonb; v_prod uuid; v_cant numeric; v_precio numeric; v_costo numeric; v_stock numeric;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'La venta no tiene productos'; end if;
  v_canal := case when p_tipo_cliente = 'mayorista' then 'mayor'::public.canal_venta else 'menor'::public.canal_venta end;

  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid;
    v_cant := (it->>'cantidad')::numeric;
    v_precio := (it->>'precio_unitario')::numeric;
    if v_cant is null or v_cant <= 0 then raise exception 'Cantidad inválida'; end if;
    if v_precio is null or v_precio < 0 then raise exception 'Precio inválido'; end if;
    select coalesce(stock, 0) into v_stock from public.producto_stock where producto_id = v_prod;
    if v_cant > coalesce(v_stock, 0) then raise exception 'STOCK_INSUFICIENTE'; end if;
    v_subtotal := v_subtotal + v_precio * v_cant;
  end loop;

  v_desc := least(greatest(coalesce(p_descuento, 0), 0), v_subtotal);
  v_final := v_subtotal - v_desc;

  insert into public.ventas (canal, tipo_cliente, usuario_id, subtotal, total, descuento, estado)
    values (v_canal, p_tipo_cliente, auth.uid(), v_subtotal, v_final, v_desc, 'pagada')
    returning id into v_id;

  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid;
    v_cant := (it->>'cantidad')::numeric;
    v_precio := (it->>'precio_unitario')::numeric;
    select coalesce(precio_costo, 0) into v_costo from public.productos where id = v_prod;
    insert into public.venta_items (venta_id, producto_id, cantidad, precio_unitario, costo_unitario_al_momento)
      values (v_id, v_prod, v_cant, v_precio, coalesce(v_costo, 0));
    insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, referencia_id, usuario_id, motivo)
      values (v_prod, 'venta', -v_cant, coalesce(v_costo, 0), v_id, auth.uid(), 'Venta');
  end loop;

  insert into public.pagos (venta_id, monto, metodo)
    values (v_id, v_final, coalesce(nullif(trim(p_metodo), ''), 'contado'));
  return v_id;
end $$;
grant execute on function public.registrar_venta(public.tipo_cliente, text, numeric, jsonb) to authenticated;

-- Devolución: al recalcular el total, resta el descuento de la venta.
create or replace function public.devolver_items(p_venta_id uuid, p_items jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  it jsonb; v_prod uuid; v_cant numeric; v_item record; v_estado public.estado_venta; v_total numeric; v_desc numeric;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  select estado, descuento into v_estado, v_desc from public.ventas where id = p_venta_id;
  if v_estado is null then raise exception 'La venta no existe'; end if;
  if v_estado = 'anulada' then raise exception 'La venta ya está anulada'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'No hay productos para devolver'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid;
    v_cant := (it->>'cantidad')::numeric;
    if v_cant is null or v_cant <= 0 then continue; end if;
    select * into v_item from public.venta_items where venta_id = p_venta_id and producto_id = v_prod limit 1;
    if not found then raise exception 'Un producto no pertenece a la venta'; end if;
    if v_cant > v_item.cantidad then raise exception 'DEVOLUCION_EXCEDE'; end if;
    insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, referencia_id, usuario_id, motivo)
      values (v_prod, 'devolucion', v_cant, v_item.costo_unitario_al_momento, p_venta_id, auth.uid(), 'Devolución');
    if v_cant = v_item.cantidad then delete from public.venta_items where id = v_item.id;
    else update public.venta_items set cantidad = cantidad - v_cant where id = v_item.id; end if;
  end loop;

  select coalesce(sum(precio_unitario * cantidad), 0) into v_total from public.venta_items where venta_id = p_venta_id;
  if not exists (select 1 from public.venta_items where venta_id = p_venta_id) then
    update public.ventas set total = 0, subtotal = 0, estado = 'anulada' where id = p_venta_id;
  else
    update public.ventas set subtotal = v_total, total = greatest(v_total - coalesce(v_desc, 0), 0) where id = p_venta_id;
  end if;
end $$;
grant execute on function public.devolver_items(uuid, jsonb) to authenticated;

-- Ficha del producto en el POS (sin costo).
drop view if exists public.pos_productos;
create view public.pos_productos
with (security_invoker = off) as
select
  p.id, p.sku, p.nombre,
  coalesce(s.stock, 0) as stock,
  p.precio_venta, p.precio_mayor, p.precio_escolar,
  p.descripcion, p.especificaciones, p.encapsulado, p.datasheet_url,
  img.url as imagen_url
from public.productos p
left join public.producto_stock s on s.producto_id = p.id
left join lateral (
  select url from public.producto_imagenes pi
  where pi.producto_id = p.id order by es_principal desc, orden asc limit 1
) img on true
where p.activo;
grant select on public.pos_productos to authenticated;
