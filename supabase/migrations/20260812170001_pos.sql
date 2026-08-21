-- ============================================================================
-- POS de vendedores. Los vendedores NO son admin, así que:
--  * es_staff(): admin o vendedor activo.
--  * pos_productos: vista para vender (con imagen principal, SIN precio_costo).
--  * registrar_venta(): función SECURITY DEFINER, atómica, que valida stock,
--    congela el costo del momento, crea la venta + items + movimientos + pago.
--    Así el vendedor vende sin tener permisos de escritura directa ni ver costos.
--  * qr_pago_url en configuración (imagen del QR fijo del negocio).
-- ============================================================================

create or replace function public.es_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol in ('admin', 'vendedor') and activo
  );
$$;

-- Vista para vender: activos, con stock, precios y la imagen principal. Sin costo.
create or replace view public.pos_productos
with (security_invoker = off) as
select
  p.id,
  p.sku,
  p.nombre,
  coalesce(s.stock, 0) as stock,
  p.precio_venta,
  p.precio_mayor,
  p.precio_escolar,
  img.url as imagen_url
from public.productos p
left join public.producto_stock s on s.producto_id = p.id
left join lateral (
  select url from public.producto_imagenes pi
  where pi.producto_id = p.id
  order by es_principal desc, orden asc
  limit 1
) img on true
where p.activo;

grant select on public.pos_productos to authenticated;

-- Registrar una venta de forma atómica y segura.
create or replace function public.registrar_venta(
  p_tipo_cliente public.tipo_cliente,
  p_metodo text,
  p_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_total numeric(12,2) := 0;
  v_canal public.canal_venta;
  it jsonb;
  v_prod uuid;
  v_cant numeric;
  v_precio numeric;
  v_costo numeric;
  v_stock numeric;
begin
  if not public.es_staff() then
    raise exception 'No autorizado';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta no tiene productos';
  end if;

  v_canal := case when p_tipo_cliente = 'mayorista' then 'mayor'::public.canal_venta
                  else 'menor'::public.canal_venta end;

  -- Valida stock y arma el total
  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid;
    v_cant := (it->>'cantidad')::numeric;
    v_precio := (it->>'precio_unitario')::numeric;
    if v_cant is null or v_cant <= 0 then raise exception 'Cantidad inválida'; end if;
    if v_precio is null or v_precio < 0 then raise exception 'Precio inválido'; end if;
    select coalesce(stock, 0) into v_stock from public.producto_stock where producto_id = v_prod;
    v_stock := coalesce(v_stock, 0);
    if v_cant > v_stock then
      raise exception 'STOCK_INSUFICIENTE';
    end if;
    v_total := v_total + v_precio * v_cant;
  end loop;

  insert into public.ventas (canal, tipo_cliente, usuario_id, subtotal, total, estado)
    values (v_canal, p_tipo_cliente, auth.uid(), v_total, v_total, 'pagada')
    returning id into v_id;

  for it in select * from jsonb_array_elements(p_items) loop
    v_prod := (it->>'producto_id')::uuid;
    v_cant := (it->>'cantidad')::numeric;
    v_precio := (it->>'precio_unitario')::numeric;
    select coalesce(precio_costo, 0) into v_costo from public.productos where id = v_prod;
    v_costo := coalesce(v_costo, 0);
    insert into public.venta_items (venta_id, producto_id, cantidad, precio_unitario, costo_unitario_al_momento)
      values (v_id, v_prod, v_cant, v_precio, v_costo);
    insert into public.movimientos_inventario (producto_id, tipo, cantidad, costo_unitario, referencia_id, usuario_id, motivo)
      values (v_prod, 'venta', -v_cant, v_costo, v_id, auth.uid(), 'Venta');
  end loop;

  insert into public.pagos (venta_id, monto, metodo)
    values (v_id, v_total, coalesce(nullif(trim(p_metodo), ''), 'contado'));

  return v_id;
end $$;

grant execute on function public.registrar_venta(public.tipo_cliente, text, jsonb) to authenticated;

-- Imagen del QR de pago (se muestra en el POS al cobrar por QR).
alter table public.configuracion add column if not exists qr_pago_url text;
