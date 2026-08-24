-- Aplicar los precios sugeridos en UNA sola operación.
--
-- Antes se hacía un UPDATE por producto desde la aplicación, en serie: con el
-- catálogo completo eran cientos de viajes a la base, más de lo que dura una
-- función serverless. Se cortaba a la mitad y quedaban unos productos con el
-- precio nuevo y otros con el viejo, sin saber dónde se detuvo.
--
-- Aquí es una sola sentencia: o se aplican todos o no se aplica ninguno.

create or replace function public.aplicar_precios_sugeridos(p_ids uuid[])
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_n integer;
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;
  if p_ids is null or array_length(p_ids, 1) is null then return 0; end if;

  -- El margen es sobre el precio de venta: precio = costo / (1 − margen).
  -- Se topa al 95% para no dividir entre cero si alguien guarda un margen absurdo.
  update public.productos p
  set
    precio_venta = round(
      p.precio_costo / (1 - least(greatest(case p.margen
        when 'A' then c.margen_a_unidad
        when 'B' then c.margen_b_unidad
        else        c.margen_c_unidad
      end, 0), 0.95)), 2),
    precio_mayor = round(
      p.precio_costo / (1 - least(greatest(case p.margen
        when 'A' then c.margen_a_mayor
        when 'B' then c.margen_b_mayor
        else        c.margen_c_mayor
      end, 0), 0.95)), 2)
  from public.configuracion c
  where p.id = any(p_ids)
    and p.precio_costo > 0;

  get diagnostics v_n = row_count;
  return v_n;
end $$;

grant execute on function public.aplicar_precios_sugeridos(uuid[]) to authenticated;
