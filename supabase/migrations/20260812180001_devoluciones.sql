-- ============================================================================
-- Devoluciones de productos (POS). El vendedor busca una venta y devuelve
-- cantidades específicas. Repone stock (movimiento 'devolucion') y AJUSTA la
-- venta (reduce/elimina el item y recalcula el total; si no queda nada → anulada),
-- para que la ganancia real quede correcta. Todo vía función SECURITY DEFINER.
-- Vistas pos_ventas / pos_venta_items: lectura para vendedores SIN costos.
-- ============================================================================

create or replace view public.pos_ventas
with (security_invoker = off) as
select
  v.id, v.creado_en, v.tipo_cliente, v.estado, v.total,
  (select count(*) from public.venta_items vi where vi.venta_id = v.id) as num_items
from public.ventas v;
grant select on public.pos_ventas to authenticated;

create or replace view public.pos_venta_items
with (security_invoker = off) as
select vi.id, vi.venta_id, vi.producto_id, vi.cantidad, vi.precio_unitario, p.sku, p.nombre
from public.venta_items vi
join public.productos p on p.id = vi.producto_id;
grant select on public.pos_venta_items to authenticated;

create or replace function public.devolver_items(p_venta_id uuid, p_items jsonb)
returns void
language plpgsql security definer set search_path = public as $$
declare
  it jsonb;
  v_prod uuid;
  v_cant numeric;
  v_item record;
  v_estado public.estado_venta;
  v_total numeric;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  select estado into v_estado from public.ventas where id = p_venta_id;
  if v_estado is null then raise exception 'La venta no existe'; end if;
  if v_estado = 'anulada' then raise exception 'La venta ya está anulada'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'No hay productos para devolver'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid;
    v_cant := (it->>'cantidad')::numeric;
    if v_cant is null or v_cant <= 0 then continue; end if;

    select * into v_item from public.venta_items
      where venta_id = p_venta_id and producto_id = v_prod limit 1;
    if not found then raise exception 'Un producto no pertenece a la venta'; end if;
    if v_cant > v_item.cantidad then raise exception 'DEVOLUCION_EXCEDE'; end if;

    insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, referencia_id, usuario_id, motivo)
      values (v_prod, 'devolucion', v_cant, v_item.costo_unitario_al_momento, p_venta_id, auth.uid(), 'Devolución');

    if v_cant = v_item.cantidad then
      delete from public.venta_items where id = v_item.id;
    else
      update public.venta_items set cantidad = cantidad - v_cant where id = v_item.id;
    end if;
  end loop;

  select coalesce(sum(precio_unitario * cantidad), 0) into v_total
    from public.venta_items where venta_id = p_venta_id;

  if not exists (select 1 from public.venta_items where venta_id = p_venta_id) then
    update public.ventas set total = 0, subtotal = 0, estado = 'anulada' where id = p_venta_id;
  else
    update public.ventas set total = v_total, subtotal = v_total where id = p_venta_id;
  end if;
end $$;

grant execute on function public.devolver_items(uuid, jsonb) to authenticated;
