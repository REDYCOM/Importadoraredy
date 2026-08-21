-- ============================================================================
-- Asigna rol admin al primer administrador (usuario ya creado en Auth).
-- Idempotente: si ya existe el perfil, lo deja como admin activo.
-- ============================================================================
insert into public.perfiles (id, nombre, rol, activo)
select id, 'Administrador', 'admin', true
from auth.users
where email = 'eddyy600@gmail.com'
on conflict (id) do update set rol = 'admin', activo = true;
