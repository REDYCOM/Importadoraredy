# Design

<!-- impeccable:design-schema 1 -->

Mundo visual del catálogo público de **ImportadoraREDY** (Etapa 2). Modo **Operate**:
el visitante completa una tarea (encontrar su componente por número de parte y armar
un pedido). Documentado desde el código construido, no desde la intención.

## Principio

Catálogo técnico denso sobre **fondo claro**; el color es **señal**, no decoración
(precio, disponibilidad, oferta, acción). Las únicas superficies saturadas son las
bandas de **circuito impreso** (encabezado y pie): degradado azul profundo → violeta
con trazas de cobre en cian a baja opacidad. Referencia: distribuidores de componentes
(Digi-Key / Alibaba) elevados a craft. Mobile-first.

## Color (tokens en `app/globals.css` · `@theme`)

| Rol | Token | Valor |
|---|---|---|
| Azul profundo (bandas) | `brand-950` | `#0B1B4D` |
| Azul medio | `brand-800` | `#1E3A8A` |
| Cian de acción (botones, enlaces, foco) | `cyan-400/500/600` | `#22D3EE` … |
| Violeta (etiquetas: Destacado, volumen) | `violet-500` | `#8B2FC9` |
| Rosa (oferta / % ahorro) | `pink-500` | `#D93B7A` |
| Fondo | `surface` / `paper` | `#F5F7FA` / `#FFFFFF` |
| Texto | `ink` / `ink-soft` / `muted` | `#1A1A2E` / `#3A4056` / `#5B6478` |
| Líneas | `line` / `line-strong` | `#E3E7F0` / `#CFD6E4` |
| Stock | `stock-ok` / `stock-low` / `stock-out` | verde / ámbar / gris |

Estrategia de color: **Restrained** en el cuerpo (neutros + acentos puntuales),
**Committed** en las bandas de circuito. Clase `.circuit-band` + `.circuit-traces`.

## Tipografía

- **Geist Sans** — UI y titulares (`--font-sans`).
- **Geist Mono** — SKU / números de parte y datos (`--font-mono`); monoespacio como
  medición legítima, no como disfraz "técnico".
- Números con `font-variant-numeric: tabular-nums` (clase `.tabular`) en precios,
  cantidades, contadores y paginación.

## Superficies del navegador tematizadas

Selección (cian tenue), foco (`outline` cian `#06B6D4`), scrollbar (riel transparente,
pulgar `line-strong`), todo desde la paleta — no defaults del navegador.

## Componentes clave

- **Encabezado** (`Header`): banda de circuito, sticky. Logo (chip dibujado + wordmark
  `Importadora`+`REDY` cian), buscador prominente con selector de categoría, carrito con
  contador. Barra de categorías con desplegables (desktop) / drawer (móvil).
- **Tarjeta de producto** (`ProductCard`): imagen/placeholder, SKU mono cian, nombre
  (2 líneas), fabricante, precio `c/u`, píldora violeta "Por volumen desde", badge de
  stock, botón Agregar. Hover: leve elevación + zoom de imagen.
- **Listado** (`Listado`): grilla densa (2 col móvil → 4 desktop) + panel de filtros
  lateral sticky. Barra de herramientas con conteo, orden y filtros móviles.
- **Filtros dinámicos** (`FiltrosContenido`): facetas por especificación generadas por
  categoría (RPC `facetas_categoria`) con conteos, + fabricante, rango de precio,
  disponibilidad. En búsqueda global solo fabricante (evita ruido).
- **Ficha** (`producto/[sku]`): galería, panel de compra con selector de cantidad que
  **recalcula el precio por escala** y resalta la escala activa, especificaciones en
  tabla, datasheet, relacionados.
- **Estados**: hover, disabled (agregar/paginación), vacío (`VacioEstado`), carga
  (`skeletons.tsx`).

## Radios, sombras, espacio

- Radio de tarjeta `--radius-card: 0.75rem`.
- Sombras con offset + blur teñidas de azul (`--shadow-card`, `--shadow-pop`); nunca
  halos de offset cero.
- Ancho máximo de página `1400px`; grilla con panel de `248px` + contenido.

## Datos

Todo el contenido se lee de vistas públicas de Supabase (`catalogo_productos`,
`producto_detalle_publico`, `imagenes_publicas`, `precios_volumen_publicos`,
`categorias_publicas`) y las RPC `buscar_catalogo` / `facetas_categoria`. `precio_costo`
nunca se expone. Ver `lib/queries.ts`.

## Pendiente / handoff

- **Capturas de pantalla no disponibles** en el entorno de construcción (el panel del
  navegador no composita), por lo que la revisión visual automatizada (finish-reviewer)
  no se ejecutó. Verificado funcionalmente vía DOM y build de producción. Revisión visual
  pendiente del usuario.
- Imágenes reales de producto pendientes (hoy se usan placeholders por categoría).
- Logo definitivo pendiente (hoy wordmark tipográfico).
- Carrito y flujo de WhatsApp: Etapa 3.
