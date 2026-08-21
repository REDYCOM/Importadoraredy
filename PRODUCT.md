# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + TypeScript · Supabase (Postgres/Auth/Storage) · Tailwind CSS · despliegue en Vercel. Decidido en el brief del cliente. Base de datos (Etapa 1) ya aplicada y verificada en Supabase remoto (proyecto `jefgrigtgbjmzsyrnsgn`, Postgres 17).

## Users

**Primario:** técnicos, estudiantes de electrónica, hobbistas y makers en Bolivia que buscan un componente por su número de parte (LM358, ESP32) y quieren cotizar/pedir rápido. La mayoría entra **desde el celular**. Situación típica: sabe exactamente qué chip necesita y su cantidad; quiere confirmar precio, disponibilidad y pedir por WhatsApp sin crear cuenta.

**Secundario:** el administrador de la importadora (gestiona catálogo e inventario — panel en etapas posteriores).

## Product Purpose

Sitio de una importadora de componentes electrónicos: catálogo público con pedido por WhatsApp + panel administrativo con inventario. Éxito = el visitante encuentra su componente por número de parte en segundos, ve precio (con escalas por volumen) y disponibilidad, y arma un pedido que se envía por WhatsApp. El negocio mantiene un solo inventario trazable para todos sus canales.

## Positioning

Catálogo denso y técnico orientado a **búsqueda por número de parte**, no un e-commerce minimalista. Referencia de interfaz: Alibaba (información densa, buscador protagonista, grilla eficiente). Sin carrito con cuenta ni pasarela de pago: el pedido se cierra por WhatsApp, adecuado al mercado boliviano. Un solo inventario (misma tabla `productos`) alimenta catálogo público y administración.

## Operating Context

- Mercado: Bolivia. Moneda: **bolivianos (Bs)**. Precios mostrados **incluyen IVA**.
- Catálogo inicial de ~2000 componentes; muchos **sin foto** (se usa imagen placeholder de la categoría).
- Uso mayoritariamente móvil, a menudo en mostrador o taller.
- Pedido final por WhatsApp (número en variable de entorno); SKU y cantidad obligatorios en el mensaje.

## Capabilities and Constraints

- **Etapa 2 (actual):** catálogo público — buscador tolerante a variaciones (`LM358`/`lm358n`/`LM 358`/`lm-358`), filtros dinámicos por especificación según categoría (JSONB), grilla con paginación (no scroll infinito), ficha de producto con galería, tabla de especificaciones, precios por volumen, datasheet, stock y relacionados.
- Solo se listan productos con `activo` y `visible_en_web` verdaderos.
- Lectura pública vía vistas de Supabase que **nunca exponen `precio_costo`** (RLS verificado).
- Datos disponibles vía PostgREST/`@supabase/supabase-js`: vistas `catalogo_productos`, `producto_detalle_publico`, `imagenes_publicas`, `precios_volumen_publicos`, `categorias_publicas` y RPC `buscar_catalogo(termino, limite, desplazamiento)`.
- La URL del sitio siempre desde `NEXT_PUBLIC_SITE_URL` (dominio definitivo se conecta después).
- **Fuera de alcance ahora:** carrito/WhatsApp (Etapa 3), panel admin/login (Etapa 4+), pasarela de pago, correos.

## Brand Commitments

- Nombre de marca: **ImportadoraREDY** (confirmado por el usuario).
- Logo: por ahora **wordmark tipográfico** (nombre + ícono de chip/circuito); reversible si el usuario entrega un archivo. *(inferido — pendiente de confirmación de un logo definitivo.)*
- Paleta de marca fijada por el cliente (constraint vinculante, ver DESIGN.md): azul profundo `#0B1B4D`, azul medio `#1E3A8A`, cian de acento `#22D3EE`, violeta `#8B2FC9`, rosa `#D93B7A`; fondo claro `#FFFFFF`/`#F5F7FA`; texto `#1A1A2E`. Encabezado/pie con degradado sutil azul→violeta (espíritu de circuito impreso). Fondo claro en todo el catálogo; color solo en acentos.
- Idioma: español.

## Evidence on Hand

- Base de datos real y poblada con **20 productos de prueba** (semiconductores, pasivos, módulos) ya cargados en Supabase; sirven para construir y ver la UI con datos reales.
- No hay fotos reales de producto aún → se usan placeholders por categoría. No inventar fotos ni especificaciones que no estén en los datos.
- No hay testimonios, logos de clientes ni métricas: no fabricar ninguno.

## Product Principles

1. **La búsqueda por número de parte manda.** Todo el diseño gira en torno a encontrar el componente correcto rápido, tolerando cómo lo escriba el usuario.
2. **Mobile-first real.** La experiencia primaria es el celular en un taller/mostrador, no el escritorio.
3. **Densidad útil, no ruido.** Estética tipo Alibaba: mucha información escaneable sobre fondo claro; el color es señal (precio, disponibilidad, ofertas), no decoración.
4. **Confianza técnica.** Mostrar SKU, especificaciones, datasheet y disponibilidad con precisión; nunca exponer datos internos (costo).
5. **Sin fricción para pedir.** Del hallazgo al pedido por WhatsApp sin cuentas ni pasos de más.

## Accessibility & Inclusion

Mobile-first con objetivos táctiles cómodos; contraste suficiente del texto sobre fondo claro (el texto principal `#1A1A2E` sobre blanco cumple AA). Interfaz en español, orientada a lectura rápida en pantallas pequeñas y conexiones variables.
