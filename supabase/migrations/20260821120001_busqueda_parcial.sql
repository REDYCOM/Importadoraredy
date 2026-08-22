-- Búsqueda tolerante: el catálogo debe responder desde las primeras letras.
--
-- Antes solo el SKU aceptaba fragmentos. El nombre pasaba por la búsqueda de
-- texto completo, y plainto_tsquery('spanish', 'ar') busca el lexema "ar", que
-- no coincide con "arduino": había que escribir la palabra entera. Se agrega
-- coincidencia parcial sobre el nombre y se reordena el ranking para que lo que
-- empieza con lo escrito salga primero.

create or replace function public.buscar_catalogo(
  termino       text,
  limite        int default 40,
  desplazamiento int default 0
)
returns setof public.catalogo_productos
language sql stable security definer set search_path = public as $$
  with q as (
    select
      public.normalizar_sku(termino)                    as t,
      plainto_tsquery('spanish', coalesce(termino, '')) as ts,
      -- Para ILIKE: se neutralizan los comodines que el usuario pueda escribir.
      replace(replace(trim(coalesce(termino, '')), '%', ''), '_', '') as txt
  )
  select cp.*
  from public.catalogo_productos cp
  join public.productos p on p.id = cp.id
  cross join q
  where q.t = ''
     or p.sku_normalizado like q.t || '%'
     or p.sku_normalizado like '%' || q.t || '%'
     or (q.ts is not null and p.busqueda @@ q.ts)
     or (q.txt <> '' and p.nombre ilike '%' || q.txt || '%')
  order by
    (p.sku_normalizado = q.t) desc,                             -- 1. código exacto
    (p.sku_normalizado like q.t || '%') desc,                   -- 2. código que empieza igual
    (q.txt <> '' and p.nombre ilike q.txt || '%') desc,         -- 3. nombre que empieza igual
    (q.txt <> '' and p.nombre ilike '%' || q.txt || '%') desc,  -- 4. nombre que lo contiene
    ts_rank(p.busqueda, q.ts) desc,                             -- 5. relevancia por palabras
    p.nombre asc
  limit limite offset desplazamiento;
$$;

grant execute on function public.buscar_catalogo(text, int, int) to anon, authenticated;

-- Nota: el ILIKE sobre nombre recorre la tabla. Con miles de productos sigue
-- siendo instantáneo; si el catálogo crece mucho, el siguiente paso es un
-- índice trigram (pg_trgm) sobre productos.nombre.
