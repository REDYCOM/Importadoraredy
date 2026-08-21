-- ============================================================================
-- Reajuste masivo de precios por tipo de cambio.
-- Al cambiar el dólar, todos los precios (costo y los 3 de venta) se multiplican
-- por el factor (nuevo_tc / tc_actual), preservando los márgenes. Actualiza
-- también el tipo de cambio guardado. Solo admin. Atómico.
-- (costo_usd NO cambia: es el costo en dólares, independiente del tipo de cambio.)
-- ============================================================================
create or replace function public.reajustar_precios_tc(p_nuevo_tc numeric)
returns table (afectados integer, factor numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_old numeric;
  v_factor numeric;
  v_count integer;
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;
  if p_nuevo_tc is null or p_nuevo_tc <= 0 then raise exception 'Tipo de cambio inválido'; end if;

  select tipo_cambio into v_old from public.configuracion limit 1;
  if v_old is null or v_old <= 0 then raise exception 'SIN_TC_ANTERIOR'; end if;

  v_factor := p_nuevo_tc / v_old;

  update public.productos set
    precio_costo   = round(precio_costo * v_factor, 2),
    precio_venta   = round(precio_venta * v_factor, 2),
    precio_mayor   = case when precio_mayor   is not null then round(precio_mayor   * v_factor, 2) end,
    precio_escolar = case when precio_escolar is not null then round(precio_escolar * v_factor, 2) end;
  get diagnostics v_count = row_count;

  update public.configuracion set tipo_cambio = p_nuevo_tc, actualizado_en = now();

  return query select v_count, round(v_factor, 4);
end $$;
grant execute on function public.reajustar_precios_tc(numeric) to authenticated;
