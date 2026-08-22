-- Tercer rol: profesor. Cobra y entrega kits escolares en su colegio; no es
-- vendedor (no abre caja, no usa el POS) ni administrador.
--
-- Va solo en esta migración: Postgres no permite USAR un valor de enum recién
-- agregado dentro de la misma transacción que lo crea, y el CLI corre cada
-- archivo en su propia transacción.

alter type public.rol_usuario add value if not exists 'profesor';
