-- ============================================================================
-- Reajuste por TC selectivo: elegir si se toca el costo y/o los precios de venta.
-- Útil cuando baja el dólar: puedes reajustar solo el costo (para ver el margen
-- real) sin bajar tus precios de venta. Siempre actualiza el tipo de cambio.
-- ============================================================================
drop function if exists public.reajustar_precios_tc(numeric);

create or replace function public.reajustar_precios_tc(
  p_nuevo_tc numeric,
  p_costo boolean,
  p_venta boolean
) returns table (afectados integer, factor numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_old numeric;
  v_factor numeric;
  v_count integer := 0;
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;
  if p_nuevo_tc is null or p_nuevo_tc <= 0 then raise exception 'Tipo de cambio inválido'; end if;

  select tipo_cambio into v_old from public.configuracion limit 1;
  if v_old is null or v_old <= 0 then raise exception 'SIN_TC_ANTERIOR'; end if;

  v_factor := p_nuevo_tc / v_old;

  if coalesce(p_costo, false) or coalesce(p_venta, false) then
    update public.productos set
      precio_costo   = case when p_costo then round(precio_costo * v_factor, 2) else precio_costo end,
      precio_venta   = case when p_venta then round(precio_venta * v_factor, 2) else precio_venta end,
      precio_mayor   = case when p_venta and precio_mayor   is not null then round(precio_mayor   * v_factor, 2) else precio_mayor end,
      precio_escolar = case when p_venta and precio_escolar is not null then round(precio_escolar * v_factor, 2) else precio_escolar end
    where id is not null;
    get diagnostics v_count = row_count;
  end if;

  update public.configuracion set tipo_cambio = p_nuevo_tc, actualizado_en = now() where id is not null;

  return query select v_count, round(v_factor, 4);
end $$;
grant execute on function public.reajustar_precios_tc(numeric, boolean, boolean) to authenticated;
