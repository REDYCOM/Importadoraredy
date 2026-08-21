-- ============================================================================
-- Integración de kits escolares con caja, stock y ganancia real.
--  * registrar_abono_kit: inserta el abono y, si es efectivo y hay caja abierta,
--    lo suma a la caja (arqueo). Congela el precio al completar el pago.
--  * entregar_kit: al entregar, valida stock, crea una VENTA (canal 'kit',
--    tipo_cliente 'estudiante') con sus items (costo congelado) y descuenta el
--    stock → cuenta en la ganancia real. NO toca caja (el dinero entró por abonos).
--  * desentregar_kit: revierte (repone stock, anula la venta).
-- Todo SECURITY DEFINER (staff), atómico.
-- ============================================================================

create or replace function public.registrar_abono_kit(p_ek_id uuid, p_monto numeric, p_metodo text)
returns void language plpgsql security definer set search_path = public as $$
declare v_caja uuid; v_total numeric; v_pagado numeric; v_cong numeric;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  if p_monto is null or p_monto <= 0 then raise exception 'Monto inválido'; end if;

  insert into public.pagos_kit (estudiante_kit_id, monto, metodo, usuario_id)
    values (p_ek_id, round(p_monto, 2), coalesce(nullif(trim(p_metodo), ''), 'efectivo'), auth.uid());

  if lower(coalesce(p_metodo, '')) = 'efectivo' then
    select id into v_caja from public.cajas where usuario_id = auth.uid() and estado = 'abierta' limit 1;
    if v_caja is not null then
      insert into public.caja_movimientos (caja_id, tipo, monto, motivo) values (v_caja, 'entrada', round(p_monto, 2), 'Abono kit');
    end if;
  end if;

  select total_congelado into v_cong from public.estudiante_kits where id = p_ek_id;
  if v_cong is null then
    select coalesce(sum(precio * cantidad), 0) into v_total from public.estudiante_kit_items where estudiante_kit_id = p_ek_id and incluido;
    select coalesce(sum(monto), 0) into v_pagado from public.pagos_kit where estudiante_kit_id = p_ek_id;
    if v_total > 0 and v_pagado >= v_total then
      update public.estudiante_kits set total_congelado = round(v_total, 2) where id = p_ek_id;
    end if;
  end if;
end $$;
grant execute on function public.registrar_abono_kit(uuid, numeric, text) to authenticated;

create or replace function public.entregar_kit(p_ek_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_entregado boolean; v_venta uuid; it record; v_costo numeric; v_stock numeric; v_total numeric := 0; v_cnt int := 0;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  select entregado into v_entregado from public.estudiante_kits where id = p_ek_id;
  if v_entregado is null then raise exception 'El cobro no existe'; end if;
  if v_entregado then return (select venta_id from public.estudiante_kits where id = p_ek_id); end if;

  for it in select producto_id, precio, cantidad from public.estudiante_kit_items where estudiante_kit_id = p_ek_id and incluido and producto_id is not null loop
    select coalesce(stock, 0) into v_stock from public.producto_stock where producto_id = it.producto_id;
    if it.cantidad > coalesce(v_stock, 0) then raise exception 'STOCK_INSUFICIENTE'; end if;
    v_total := v_total + it.precio * it.cantidad;
    v_cnt := v_cnt + 1;
  end loop;
  if v_cnt = 0 then raise exception 'SIN_MATERIALES'; end if;

  insert into public.ventas (canal, tipo_cliente, usuario_id, subtotal, total, estado)
    values ('kit', 'estudiante', auth.uid(), v_total, v_total, 'pagada') returning id into v_venta;

  for it in select producto_id, precio, cantidad from public.estudiante_kit_items where estudiante_kit_id = p_ek_id and incluido and producto_id is not null loop
    select coalesce(precio_costo, 0) into v_costo from public.productos where id = it.producto_id;
    insert into public.venta_items (venta_id, producto_id, cantidad, precio_unitario, costo_unitario_al_momento)
      values (v_venta, it.producto_id, it.cantidad, it.precio, coalesce(v_costo, 0));
    insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, referencia_id, usuario_id, motivo)
      values (it.producto_id, 'venta', -it.cantidad, coalesce(v_costo, 0), v_venta, auth.uid(), 'Kit escolar');
  end loop;

  update public.estudiante_kits
    set entregado = true, armado = true, fecha_entrega = now(), venta_id = v_venta, total_congelado = coalesce(total_congelado, round(v_total, 2))
    where id = p_ek_id;
  return v_venta;
end $$;
grant execute on function public.entregar_kit(uuid) to authenticated;

create or replace function public.desentregar_kit(p_ek_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_venta uuid; it record;
begin
  if not public.es_staff() then raise exception 'No autorizado'; end if;
  select venta_id into v_venta from public.estudiante_kits where id = p_ek_id;
  if v_venta is not null then
    for it in select producto_id, cantidad, costo_unitario_al_momento from public.venta_items where venta_id = v_venta loop
      insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, referencia_id, usuario_id, motivo)
        values (it.producto_id, 'devolucion', it.cantidad, it.costo_unitario_al_momento, v_venta, auth.uid(), 'Kit no entregado');
    end loop;
    delete from public.venta_items where venta_id = v_venta;
    update public.ventas set estado = 'anulada', total = 0, subtotal = 0 where id = v_venta;
  end if;
  update public.estudiante_kits set entregado = false, fecha_entrega = null, venta_id = null where id = p_ek_id;
end $$;
grant execute on function public.desentregar_kit(uuid) to authenticated;
