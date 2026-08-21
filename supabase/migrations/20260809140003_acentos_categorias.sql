-- Acentos correctos en los nombres de categorías (los slugs no cambian).
update public.categorias set nombre = 'Energía y Conversión'    where slug = 'energia-conversion';
update public.categorias set nombre = 'Comunicación'            where slug = 'comunicacion';
update public.categorias set nombre = 'Medición y Display'      where slug = 'medicion-display';
update public.categorias set nombre = 'Comunicación Inalámbrica' where slug = 'comunicacion-inalambrica';
update public.categorias set nombre = 'Shields y Expansión'     where slug = 'shields-expansion';
update public.categorias set nombre = 'Carga y Conversión'      where slug = 'carga-conversion';
