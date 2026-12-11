# Importadora de componentes electrónicos

Catálogo público con pedidos por WhatsApp + panel de administración con inventario.
Stack: **Next.js (App Router) · TypeScript · Supabase (Postgres/Auth/Storage) · Tailwind · Vercel**.
Moneda: bolivianos (`Bs`). Diseño mobile-first.

> **Estado: en producción** en <https://importadoraredy.vercel.app> (Vercel, despliegue
> automático desde `main`). Las seis etapas del plan original están terminadas y se
> agregaron punto de venta, kits escolares y panel del profesor. Ver *Qué hay hoy* abajo.

## Estructura

```
app/
  (public)/            # tienda: inicio, catálogo, categoría, producto, carrito
  admin/               # panel del administrador (login en /admin/login)
  pos/                 # punto de venta del vendedor: vender, caja, devoluciones, kits
  profesor/            # panel del profesor: cobro de kits escolares y resumen
  api/mantener-activo/ # consulta diaria para que Supabase no pause el proyecto
  opengraph-image.tsx  # imagen al compartir el enlace (sale de public/logo.png)
  robots.ts, sitemap.ts
components/, lib/      # UI compartida y acceso a datos (lib/queries.ts, lib/supabase/)
proxy.ts               # protege /admin (antes middleware.ts; renombrado en Next 16)
supabase/migrations/   # esquema completo, en orden; seed.sql con productos de prueba
vercel.json            # cron diario de /api/mantener-activo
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

### Roles
`admin` (entra a `/admin`), `vendedor` (entra a `/pos`) y `profesor` (entra a
`/profesor`). Ver `lib/roles.ts`. Las cuentas de vendedor y profesor se crean desde
el panel (*Vendedores*), con la clave `SUPABASE_SERVICE_ROLE_KEY`.

## Cómo aplicar la base de datos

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

### Supabase en plan gratis
Supabase pausa el proyecto tras 7 días sin actividad. Para evitarlo, Vercel llama
cada día a `/api/mantener-activo` (ver `vercel.json`). Si se define `CRON_SECRET`
en Vercel, esa ruta solo acepta la llamada de Vercel. Al agregar una migración
nueva, aplícala en Supabase (`supabase db push` o pegándola en el SQL Editor)
**antes** de subir el código que la usa.

## Qué hay hoy

**Tienda pública:** buscador por número de parte, filtros por especificación,
categorías, ficha de producto con precios por volumen, carrito y pedido por WhatsApp,
banners de promociones, SEO (robots, sitemap, imagen para compartir).

**Panel del administrador:** productos (alta, baja, imágenes, carga masiva por CSV),
categorías, inventario con movimientos y ubicación, importaciones con calculadora de
costos, precios con margen por rotación (A/B/C), kits, promociones, ventas, cobros,
reportes, vendedores y profesores, colegios (cursos, estudiantes por planilla, cierre
de gestión, armado de kits) y configuración (QR de pago, tipo de cambio, respaldo).

**Punto de venta (`/pos`):** venta, caja, devoluciones y cobro de kits.

**Panel del profesor (`/profesor`):** cobro de kits escolares, venta suelta y resumen.

## Pendiente

- Cargar el catálogo completo y las fotos de los productos.
- Enlaces de Facebook y TikTok (`NEXT_PUBLIC_FACEBOOK_URL`, `NEXT_PUBLIC_TIKTOK_URL`).
- Dominio propio (se conecta en Vercel → Settings → Domains y se actualiza
  `NEXT_PUBLIC_SITE_URL`).
