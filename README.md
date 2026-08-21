# Importadora de componentes electrónicos

Catálogo público con pedidos por WhatsApp + panel de administración con inventario.
Stack: **Next.js (App Router) · TypeScript · Supabase (Postgres/Auth/Storage) · Tailwind · Vercel**.
Moneda: bolivianos (`Bs`). Diseño mobile-first.

> **Estado: Etapa 1 (base de datos) lista para revisión.** La interfaz (Next.js) se
> construye en las etapas siguientes. Ver *Orden de trabajo* abajo.

## Estructura actual

```
supabase/
  config.toml
  migrations/
    20260809120001_esquema.sql              # tablas, tipos, índices, triggers
    20260809120002_stock_busqueda_vistas.sql# stock derivado, búsqueda, vistas públicas
    20260809120003_rls.sql                  # Row Level Security + grants
  seed.sql                                  # 20 productos de prueba
.env.example
```

## Decisiones de diseño (Etapa 1)

### Una sola tabla `productos`, dos vistas
El catálogo público y el inventario son la misma fila. El público lee a través de
vistas (`catalogo_productos`, `producto_detalle_publico`, …) que **nunca incluyen
`precio_costo`**. El admin lee la tabla base directamente.

### Stock derivado, no mutable
`movimientos_inventario` es la fuente de verdad (solo-append). Una tabla-caché
`producto_stock` mantiene el total por producto mediante un trigger en cada
inserción de movimiento. Ventajas frente a una vista materializada:

- **Siempre fresca**, sin `REFRESH` manual — varios canales descuentan del mismo stock.
- **Imposible de descuadrar**: como los movimientos no se editan ni borran, el
  contador incremental es exacto por construcción.
- `stock_disponible(uuid)` para consultas puntuales y `recalcular_stock()` para
  reconstruir todo desde cero si hiciera falta verificar.

Los movimientos son inmutables a **dos niveles**: sin políticas RLS de UPDATE/DELETE
y, además, triggers que lanzan excepción ante cualquier intento. Para corregir se
registra un movimiento inverso.

### Búsqueda tolerante a variaciones
`sku_normalizado` es una columna **generada** con `normalizar_sku()` (minúsculas,
sin espacios/guiones/símbolos), así `LM358`, `lm358n`, `LM 358` y `lm-358` convergen.
`buscar_catalogo(termino)` prioriza: **1)** SKU exacto · **2)** SKU que empieza con ·
**3)** nombre (full-text español) · **4)** descripción/fabricante. Índices: btree
`text_pattern_ops` (prefijo), GIN trigram (difusa) y GIN sobre `tsvector`.

### Seguridad (RLS en todas las tablas)
- Escritura: solo `admin` (`es_admin()`, `SECURITY DEFINER` para evitar recursión).
- El rol público (`anon`) **no tiene política** sobre las tablas base: no puede leer
  ninguna fila directamente. Toda lectura pública pasa por vistas
  `security_invoker = off`, que jamás exponen `precio_costo`.
- Un usuario solo lee su propio registro en `perfiles`.
- Sin registro abierto: las cuentas las crea el administrador.

### Preparado para el futuro (sin interfaz aún)
`clientes`, `ventas`, `venta_items` (con `costo_unitario_al_momento`), `pagos`,
`kits`, `kit_items`. El rol `vendedor` existe en el enum pero no se construye su panel.

## Cómo aplicar la Etapa 1

Necesitas el [Supabase CLI](https://supabase.com/docs/guides/cli) (aún no instalado en
esta máquina). Opción recomendada con proyecto en la nube:

```bash
npm install -g supabase
supabase login
supabase link --project-ref TU_PROJECT_REF
supabase db push        # aplica las migraciones
# el seed corre solo con `supabase db reset`; contra un proyecto remoto:
# psql "$SUPABASE_DB_URL" -f supabase/seed.sql
```

O en local con Docker: `supabase start` (aplica migraciones y `seed.sql` automáticamente).

### Crear el primer administrador
No hay registro abierto. Tras crear el usuario en **Auth → Users** del panel de Supabase,
inserta su perfil (con la Service Role o desde el SQL editor):

```sql
insert into public.perfiles (id, nombre, rol, activo)
values ('UUID_DEL_USUARIO', 'Administrador', 'admin', true);
```

## Desarrollo (app Next.js)

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de producción (genera fichas de producto estáticas)
```

Requiere `.env.local` con las claves de Supabase (ver `.env.example`). La app usa la
clave `anon` para todas las lecturas públicas; nunca expone `precio_costo`.

## Orden de trabajo

1. **✅ Esquema completo, RLS, vistas públicas, cálculo de stock, 20 productos.**
2. **✅ Catálogo público: buscador, filtros dinámicos, grilla y ficha de producto.** ← *aquí*
3. Carrito y flujo de WhatsApp.
4. Panel de administrador: login y gestión de productos.
5. Inventario: movimientos, entradas, ajustes y alertas de stock.
6. Carga masiva por CSV y subida de imágenes (WebP ≤ 1200px en el navegador).
