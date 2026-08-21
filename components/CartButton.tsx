"use client";

import Link from "next/link";
import { ShoppingCart, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  contarItems,
  leerCarrito,
  numeroConfigurado,
  precioUnitario,
  quitarItem,
  subtotalLinea,
  suscribirCarrito,
  totalCarrito,
  urlWhatsApp,
  type ItemCarrito,
} from "@/lib/carrito";
import { bs } from "@/lib/format";
import { useConfig } from "./ConfigProvider";
import WhatsappIcon from "./WhatsappIcon";

export default function CartButton() {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { whatsapp } = useConfig();

  useEffect(() => {
    const leer = () => setItems(leerCarrito());
    leer();
    return suscribirCarrito(leer);
  }, []);

  useEffect(() => {
    function fuera(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false);
    }
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, []);

  const count = contarItems(items);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-label={`Carrito, ${count} artículo${count === 1 ? "" : "s"}`}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-white/10 hover:text-white"
      >
        <ShoppingCart className="h-6 w-6" strokeWidth={1.9} />
        {count > 0 && (
          <span className="tabular absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-pink-500 px-1 text-[11px] font-bold leading-5 text-white ring-2 ring-brand-950">
            {count}
          </span>
        )}
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-label="Carrito"
          className="absolute right-0 top-full z-50 mt-2 w-80 origin-top-right rounded-xl bg-white text-ink shadow-pop ring-1 ring-line"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="text-sm font-semibold">
              Tu carrito {count > 0 && <span className="text-muted">· {count}</span>}
            </h3>
            <button
              onClick={() => setAbierto(false)}
              aria-label="Cerrar"
              className="rounded-md p-1 text-muted hover:bg-surface-2"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {items.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <ShoppingCart className="mx-auto h-8 w-8 text-line-strong" />
              <p className="mt-2 text-sm text-muted">Tu carrito está vacío.</p>
              <Link
                href="/catalogo"
                onClick={() => setAbierto(false)}
                className="mt-3 inline-block text-sm font-medium text-cyan-600 hover:text-cyan-500"
              >
                Ver catálogo
              </Link>
            </div>
          ) : (
            <>
              <ul className="max-h-72 divide-y divide-line overflow-y-auto">
                {items.map((it) => (
                  <li key={it.sku} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{it.nombre}</p>
                      <p className="tabular text-xs text-muted">
                        {it.cantidad} × {bs(precioUnitario(it))} ={" "}
                        <span className="font-semibold text-ink-soft">{bs(subtotalLinea(it))}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => quitarItem(it.sku)}
                      aria-label={`Quitar ${it.sku}`}
                      className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-pink-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="border-t border-line p-4">
                <div className="mb-3 flex items-center justify-between text-sm">
                  <span className="text-muted">Total</span>
                  <span className="tabular text-lg font-bold text-ink">{bs(totalCarrito(items))}</span>
                </div>
                <a
                  href={urlWhatsApp(items, whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setAbierto(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: "#25D366" }}
                >
                  <WhatsappIcon className="h-5 w-5" />
                  Pedir por WhatsApp
                </a>
                <Link
                  href="/carrito"
                  onClick={() => setAbierto(false)}
                  className="mt-2 block rounded-lg py-2 text-center text-sm font-medium text-brand-800 ring-1 ring-line transition-colors hover:bg-surface-2"
                >
                  Ver carrito
                </Link>
                {!numeroConfigurado(whatsapp) && (
                  <p className="mt-2 text-center text-xs text-stock-low">
                    Falta configurar el número de WhatsApp.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
