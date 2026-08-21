import type { EscalaMin } from "./types";
import { bs, num, precioParaCantidad } from "./format";

const CLAVE = "redy_carrito";
const EVENTO = "carrito:cambio";

export interface ItemCarrito {
  sku: string;
  nombre: string;
  precioBase: number;
  escalas: EscalaMin[];
  imagen: string | null;
  cantidad: number;
}

export type ItemAgregar = Omit<ItemCarrito, "cantidad">;

// --- Persistencia ----------------------------------------------------------
export function leerCarrito(): ItemCarrito[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CLAVE);
    const items = raw ? (JSON.parse(raw) as Record<string, unknown>[]) : [];
    if (!Array.isArray(items)) return [];
    // Normaliza (y migra carritos viejos sin `escalas`/`precioBase`).
    return items
      .filter((i) => i && typeof i.sku === "string")
      .map((i) => ({
        sku: i.sku as string,
        nombre: (i.nombre as string) ?? (i.sku as string),
        precioBase: Number(i.precioBase ?? i.precio ?? 0),
        escalas: Array.isArray(i.escalas) ? (i.escalas as EscalaMin[]) : [],
        imagen: (i.imagen as string | null) ?? null,
        cantidad: Math.max(1, Math.floor(Number(i.cantidad) || 1)),
      }));
  } catch {
    return [];
  }
}

function guardar(items: ItemCarrito[]) {
  localStorage.setItem(CLAVE, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENTO));
}

export function suscribirCarrito(cb: () => void): () => void {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENTO, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENTO, cb);
  };
}

// --- Operaciones -----------------------------------------------------------
export function agregarItem(item: ItemAgregar, cantidad = 1) {
  const items = leerCarrito();
  const existente = items.find((i) => i.sku === item.sku);
  if (existente) existente.cantidad += cantidad;
  else items.push({ ...item, cantidad });
  guardar(items);
}

export function actualizarCantidad(sku: string, cantidad: number) {
  const items = leerCarrito();
  const it = items.find((i) => i.sku === sku);
  if (!it) return;
  it.cantidad = Math.max(1, Math.floor(cantidad) || 1);
  guardar(items);
}

export function quitarItem(sku: string) {
  guardar(leerCarrito().filter((i) => i.sku !== sku));
}

export function vaciarCarrito() {
  guardar([]);
}

// --- Cálculos --------------------------------------------------------------
export function contarItems(items: ItemCarrito[]): number {
  return items.reduce((n, i) => n + i.cantidad, 0);
}

export function precioUnitario(item: ItemCarrito): number {
  return precioParaCantidad(item.cantidad, item.escalas, item.precioBase);
}

export function subtotalLinea(item: ItemCarrito): number {
  return precioUnitario(item) * item.cantidad;
}

export function totalCarrito(items: ItemCarrito[]): number {
  return items.reduce((t, i) => t + subtotalLinea(i), 0);
}

// --- WhatsApp --------------------------------------------------------------
export function numeroConfigurado(numero: string | undefined | null): boolean {
  return /^\d{8,}$/.test((numero ?? "").replace(/\D/g, ""));
}

/** Redacta el pedido para WhatsApp (SKU y cantidad obligatorios). */
export function construirMensaje(items: ItemCarrito[]): string {
  const lineas = items.map((i) => {
    const unit = precioUnitario(i);
    return `• ${i.nombre} (${i.sku})\n   ${i.cantidad} x ${bs(unit)} = ${bs(subtotalLinea(i))}`;
  });
  return [
    "Hola ImportadoraREDY, quiero cotizar:",
    "",
    lineas.join("\n"),
    "",
    `Total aprox: ${bs(totalCarrito(items))}`,
    `(${contarItems(items)} artículo${contarItems(items) === 1 ? "" : "s"} · precios en Bs, IVA incluido)`,
  ].join("\n");
}

export function urlWhatsApp(items: ItemCarrito[], numero: string): string {
  const n = (numero ?? "").replace(/\D/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(construirMensaje(items))}`;
}

export { bs, num };
