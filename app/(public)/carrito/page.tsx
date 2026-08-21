"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Minus, Plus, ShoppingCart, Store, Trash2, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import {
  actualizarCantidad,
  construirMensaje,
  contarItems,
  leerCarrito,
  numeroConfigurado,
  precioUnitario,
  quitarItem,
  subtotalLinea,
  suscribirCarrito,
  totalCarrito,
  urlWhatsApp,
  vaciarCarrito,
  type ItemCarrito,
} from "@/lib/carrito";
import { bs } from "@/lib/format";
import WhatsappIcon from "@/components/WhatsappIcon";
import ProductImage from "@/components/ProductImage";
import { useConfig } from "@/components/ConfigProvider";

export default function CarritoPage() {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [montado, setMontado] = useState(false);
  const { whatsapp } = useConfig();

  useEffect(() => {
    const leer = () => setItems(leerCarrito());
    leer();
    setMontado(true);
    return suscribirCarrito(leer);
  }, []);

  if (!montado) {
    return <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8" />;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-surface-2 text-brand-700">
          <ShoppingCart className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-semibold text-ink">Tu carrito está vacío</h1>
        <p className="mt-2 text-muted">Agrega componentes y cotízalos por WhatsApp en un clic.</p>
        <Link
          href="/catalogo"
          className="mt-6 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-brand-950 transition-colors hover:bg-cyan-300"
        >
          Ver catálogo
        </Link>
      </div>
    );
  }

  const total = totalCarrito(items);
  const count = contarItems(items);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">Tu carrito</h1>
        <Link
          href="/catalogo"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-600 hover:text-cyan-500"
        >
          <ArrowLeft className="h-4 w-4" /> Seguir comprando
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:gap-8">
        {/* Lista */}
        <div className="divide-y divide-line overflow-hidden rounded-card bg-paper ring-1 ring-line">
          {items.map((it) => {
            const unit = precioUnitario(it);
            return (
              <div key={it.sku} className="flex gap-4 p-4">
                <Link
                  href={`/producto/${encodeURIComponent(it.sku)}`}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white p-2 ring-1 ring-line"
                >
                  <ProductImage src={it.imagen} alt={it.nombre} sizes="80px" />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/producto/${encodeURIComponent(it.sku)}`}
                    className="line-clamp-2 text-sm font-medium text-ink hover:text-brand-800"
                  >
                    {it.nombre}
                  </Link>
                  <div className="mt-0.5 font-mono text-xs text-cyan-600">{it.sku}</div>
                  <div className="tabular mt-1 text-sm text-muted">{bs(unit)} c/u</div>

                  <div className="mt-2 flex items-center gap-3">
                    <div className="inline-flex items-center rounded-lg ring-1 ring-line-strong">
                      <button
                        onClick={() => actualizarCantidad(it.sku, it.cantidad - 1)}
                        disabled={it.cantidad <= 1}
                        aria-label="Restar"
                        className="grid h-9 w-9 place-items-center rounded-l-lg text-ink-soft hover:bg-surface-2 disabled:text-line-strong"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={it.cantidad}
                        onChange={(e) => actualizarCantidad(it.sku, Number(e.target.value))}
                        className="tabular h-9 w-12 border-x border-line bg-white text-center text-sm font-semibold text-ink outline-none"
                      />
                      <button
                        onClick={() => actualizarCantidad(it.sku, it.cantidad + 1)}
                        aria-label="Sumar"
                        className="grid h-9 w-9 place-items-center rounded-r-lg text-ink-soft hover:bg-surface-2"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      onClick={() => quitarItem(it.sku)}
                      className="inline-flex items-center gap-1 text-sm text-muted hover:text-pink-600"
                    >
                      <Trash2 className="h-4 w-4" /> Quitar
                    </button>
                  </div>
                </div>

                <div className="tabular shrink-0 text-right text-base font-semibold text-ink">
                  {bs(subtotalLinea(it))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Resumen */}
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-card bg-paper p-5 ring-1 ring-line">
            <h2 className="text-sm font-semibold text-ink">Resumen del pedido</h2>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
              <span className="text-muted">
                Subtotal ({count} artículo{count === 1 ? "" : "s"})
              </span>
              <span className="tabular font-medium text-ink">{bs(total)}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-sm font-semibold text-ink">Total aprox.</span>
              <span className="tabular text-2xl font-bold text-ink">{bs(total)}</span>
            </div>
            <p className="mt-1 text-xs text-muted">Precios en Bs · IVA incluido</p>

            <a
              href={urlWhatsApp(items, whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold text-white shadow-pop transition-opacity hover:opacity-90"
              style={{ backgroundColor: "#25D366" }}
            >
              <WhatsappIcon className="h-5 w-5" />
              Pedir por WhatsApp
            </a>
            {!numeroConfigurado(whatsapp) && (
              <p className="mt-2 text-center text-xs text-stock-low">
                ⚠ Falta configurar el número de WhatsApp del negocio.
              </p>
            )}
            <button
              onClick={() => vaciarCarrito()}
              className="mt-2 w-full rounded-lg py-2 text-sm font-medium text-muted ring-1 ring-line transition-colors hover:bg-surface-2 hover:text-pink-600"
            >
              Vaciar carrito
            </button>

            <ul className="mt-5 space-y-2 border-t border-line pt-4 text-xs text-muted">
              <li className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-brand-700" /> Envíos a todo el país
              </li>
              <li className="flex items-center gap-2">
                <Store className="h-4 w-4 text-brand-700" /> Retiro en tienda física
              </li>
            </ul>
          </div>

          {/* Vista previa del mensaje */}
          <details className="mt-3 rounded-card bg-surface-2/60 p-4 text-sm ring-1 ring-line">
            <summary className="cursor-pointer font-medium text-ink-soft">
              Vista previa del mensaje
            </summary>
            <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted">
              {construirMensaje(items)}
            </pre>
          </details>
        </aside>
      </div>
    </div>
  );
}
