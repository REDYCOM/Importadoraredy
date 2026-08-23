"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { Banknote, Check, FileText, Info, Loader2, MapPin, Minus, Plus, Printer, QrCode, Search, ShoppingCart, Trash2, X } from "lucide-react";
import { bs } from "@/lib/format";
import { precioPorTipo, TIPOS_CLIENTE, type TipoClienteVenta } from "@/lib/ventas";
import { buscarProductosPos, registrarVentaPos, type ProductoPos } from "./actions";

function n(v: string): number {
  const x = Number((v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : 0;
}

interface Item extends ProductoPos {
  cantidad: number;
  precio: string;
}
type Metodo = "efectivo" | "qr";
interface ReciboData {
  fecha: Date;
  lineas: { nombre: string; sku: string; cantidad: number; precio: number }[];
  subtotal: number;
  descuento: number;
  total: number;
  metodo: Metodo;
  pagaCon: number | null;
  cambio: number | null;
}

export default function VenderPos({
  qrUrl,
  vendedor,
  direccion,
  reciboAnchoMm,
}: {
  qrUrl: string | null;
  vendedor: string;
  direccion: string;
  reciboAnchoMm: number;
}) {
  const imprimeRecibo = reciboAnchoMm > 0;
  const [tipo, setTipo] = useState<TipoClienteVenta>("publico");
  const [items, setItems] = useState<Item[]>([]);
  const [metodo, setMetodo] = useState<Metodo>("efectivo");
  const [descuento, setDescuento] = useState("");
  const [pagaCon, setPagaCon] = useState("");
  const [ficha, setFicha] = useState<ProductoPos | null>(null);
  const [recibo, setRecibo] = useState<ReciboData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [termino, setTermino] = useState("");
  const [resultados, setResultados] = useState<ProductoPos[]>([]);
  const [buscando, setBuscando] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buscadorRef = useRef<HTMLInputElement>(null);

  function buscar(t: string) {
    setTermino(t);
    if (timer.current) clearTimeout(timer.current);
    if (t.trim().length < 1) {
      setResultados([]);
      return;
    }
    setBuscando(true);
    timer.current = setTimeout(async () => {
      setResultados(await buscarProductosPos(t));
      setBuscando(false);
    }, 250);
  }

  function agregar(p: ProductoPos) {
    setRecibo(null);
    setItems((prev) => {
      const existe = prev.find((x) => x.id === p.id);
      if (existe) return prev.map((x) => (x.id === p.id ? { ...x, cantidad: x.cantidad + 1 } : x));
      return [...prev, { ...p, cantidad: 1, precio: String(precioPorTipo(tipo, p)) }];
    });
    // Limpia la barra y vuelve el foco para buscar el siguiente producto.
    if (timer.current) clearTimeout(timer.current);
    setTermino("");
    setResultados([]);
    buscadorRef.current?.focus();
  }
  function cambiarTipo(t: TipoClienteVenta) {
    setTipo(t);
    setItems((prev) => prev.map((x) => ({ ...x, precio: String(precioPorTipo(t, x)) })));
  }
  function setCant(id: string, delta: number) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, cantidad: Math.max(1, x.cantidad + delta) } : x)));
  }
  function setCantDirecto(id: string, valor: string) {
    const c = Math.max(1, Math.floor(n(valor)));
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, cantidad: c } : x)));
  }
  function setPrecio(id: string, valor: string) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, precio: valor } : x)));
  }
  function quitar(id: string) {
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  const subtotal = useMemo(() => items.reduce((s, x) => s + n(x.precio) * x.cantidad, 0), [items]);
  const descuentoNum = Math.min(Math.max(n(descuento), 0), subtotal);
  const total = Math.max(subtotal - descuentoNum, 0);
  const cantEn = (id: string) => items.find((x) => x.id === id)?.cantidad ?? 0;
  const hayExceso = items.some((x) => x.cantidad > x.stock);
  const cambio = metodo === "efectivo" && n(pagaCon) >= total && total > 0 ? n(pagaCon) - total : null;
  const puedeCobrar = items.length > 0 && !hayExceso && total > 0;

  function cobrar() {
    setError(null);
    start(async () => {
      const r = await registrarVentaPos(
        tipo,
        metodo,
        descuentoNum,
        items.map((x) => ({ producto_id: x.id, cantidad: x.cantidad, precio_unitario: n(x.precio) })),
      );
      if (r.ok) {
        setRecibo({
          fecha: new Date(),
          lineas: items.map((x) => ({ nombre: x.nombre, sku: x.sku, cantidad: x.cantidad, precio: n(x.precio) })),
          subtotal,
          descuento: descuentoNum,
          total,
          metodo,
          pagaCon: metodo === "efectivo" && n(pagaCon) > 0 ? n(pagaCon) : null,
          cambio: metodo === "efectivo" ? cambio : null,
        });
        setItems([]);
        setPagaCon("");
        setDescuento("");
        setTermino("");
        setResultados([]);
      } else {
        setError(r.error ?? "No se pudo registrar la venta.");
      }
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      {ficha && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setFicha(null)}>
          <div className="max-h-[88vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-5 shadow-pop" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold leading-snug text-ink">{ficha.nombre}</h3>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-cyan-600">{ficha.sku}</span>
                  {ficha.ubicacion && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-700">
                      <MapPin className="h-3 w-3" /> {ficha.ubicacion}
                    </span>
                  )}
                </span>
              </div>
              <button onClick={() => setFicha(null)} aria-label="Cerrar" className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>

            {ficha.imagen_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ficha.imagen_url} alt="" className="mx-auto my-4 max-h-72 rounded-lg object-contain" />
            )}

            <div className="flex items-center justify-between border-y border-line py-3">
              <span className="tabular text-2xl font-bold text-ink">{bs(precioPorTipo(tipo, ficha))}</span>
              <span className={`text-sm ${Number(ficha.stock) > 0 ? "text-muted" : "text-pink-600"}`}>
                {Number(ficha.stock) > 0 ? `stock ${ficha.stock}` : "sin stock"}
              </span>
            </div>

            {ficha.descripcion && <p className="mt-3 text-sm text-ink-soft">{ficha.descripcion}</p>}

            {ficha.especificaciones && Object.keys(ficha.especificaciones).length > 0 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                {Object.entries(ficha.especificaciones).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b border-line/60 py-1">
                    <dt className="capitalize text-muted">{k}</dt>
                    <dd className="text-right font-medium text-ink">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            )}

            {ficha.datasheet_url && (
              <a href={ficha.datasheet_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-cyan-600 hover:underline">
                <FileText className="h-4 w-4" /> Ver datasheet
              </a>
            )}

            <button
              onClick={() => {
                agregar(ficha);
                setFicha(null);
              }}
              disabled={Number(ficha.stock) <= 0}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-base font-semibold text-brand-950 transition-colors hover:bg-cyan-300 disabled:opacity-50"
            >
              <Plus className="h-5 w-5" /> Agregar a la venta
            </button>
          </div>
        </div>
      )}

      {recibo && imprimeRecibo && <ReciboImprimible data={recibo} vendedor={vendedor} direccion={direccion} anchoMm={reciboAnchoMm} />}

      {/* Izquierda: buscar + resultados con imagen grande */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {TIPOS_CLIENTE.map((t) => (
            <button
              key={t.id}
              onClick={() => cambiarTipo(t.id)}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                tipo === t.id ? "bg-brand-800 text-white" : "bg-paper text-ink-soft ring-1 ring-line hover:bg-surface-2"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 focus-within:border-cyan-500">
          <Search className="h-5 w-5 shrink-0 text-muted" />
          <input
            ref={buscadorRef}
            autoFocus
            value={termino}
            onChange={(e) => buscar(e.target.value)}
            placeholder="Buscar producto por código o nombre…"
            className="w-full bg-transparent text-base text-ink outline-none"
          />
          {buscando && <Loader2 className="h-5 w-5 animate-spin text-muted" />}
          {termino && !buscando && (
            <button onClick={() => buscar("")} aria-label="Limpiar" className="text-muted hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {termino.trim() === "" ? (
          <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
            <Search className="mx-auto mb-2 h-8 w-8 opacity-40" />
            Escribe para buscar productos.
          </div>
        ) : resultados.length === 0 && !buscando ? (
          <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
            Sin coincidencias para «{termino}».
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {resultados.map((p) => {
              const enCarrito = cantEn(p.id);
              const sinStock = Number(p.stock) <= 0;
              return (
                <div
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => !sinStock && agregar(p)}
                  className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-xl bg-paper text-left ring-1 ring-line transition-all hover:-translate-y-0.5 hover:shadow-card ${sinStock ? "cursor-not-allowed opacity-50" : ""} ${enCarrito ? "ring-2 ring-cyan-500" : ""}`}
                >
                  <div className="relative aspect-square w-full bg-white">
                    {p.imagen_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imagen_url} alt="" className="h-full w-full object-contain p-2" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-line-strong">
                        <ShoppingCart className="h-10 w-10" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFicha(p);
                      }}
                      aria-label="Ver detalles"
                      className="absolute left-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/85 text-brand-800 ring-1 ring-line backdrop-blur hover:bg-white"
                    >
                      <Info className="h-4 w-4" />
                    </button>
                    {enCarrito > 0 && (
                      <span className="absolute right-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-cyan-500 px-1.5 text-xs font-bold text-white">
                        {enCarrito}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-2.5">
                    <span className="line-clamp-2 text-sm font-medium leading-snug text-ink">{p.nombre}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs text-cyan-600">{p.sku}</span>
                      {p.ubicacion && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-700">
                          <MapPin className="h-3 w-3" /> {p.ubicacion}
                        </span>
                      )}
                    </span>
                    <div className="mt-1.5 flex items-end justify-between">
                      <span className="tabular text-base font-bold text-ink">{bs(precioPorTipo(tipo, p))}</span>
                      <span className={`text-xs ${sinStock ? "text-pink-600" : "text-muted"}`}>{sinStock ? "sin stock" : `stock ${p.stock}`}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Derecha: carrito + cobro (todo en un panel) */}
      <div className="lg:sticky lg:top-20 lg:self-start">
        <div className="flex flex-col rounded-card bg-paper ring-1 ring-line">
          {recibo && (
            <div className="rounded-t-card bg-stock-ok/12 px-4 py-3">
              <div className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-stock-ok" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-ink">Venta registrada · {bs(recibo.total)}</p>
                  {recibo.cambio != null && (
                    <p className="tabular text-lg font-bold text-cyan-700">Cambio: {bs(recibo.cambio)}</p>
                  )}
                </div>
                <button onClick={() => setRecibo(null)} aria-label="Cerrar" className="text-muted hover:text-ink">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {imprimeRecibo && (
                <button
                  onClick={() => window.print()}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-brand-800 ring-1 ring-line hover:bg-surface-2"
                >
                  <Printer className="h-4 w-4" /> Imprimir recibo
                </button>
              )}
            </div>
          )}

          {/* Carrito */}
          <div className="max-h-[42vh] overflow-auto px-3 pt-3">
            {items.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm text-muted">
                <ShoppingCart className="mx-auto mb-2 h-7 w-7 opacity-40" />
                Toca un producto para agregarlo.
              </p>
            ) : (
              <div className="space-y-2">
                {items.map((x) => {
                  const exceso = x.cantidad > x.stock;
                  return (
                    <div key={x.id} className="flex items-center gap-2.5 rounded-lg bg-surface-2/40 p-2">
                      <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white ring-1 ring-line">
                        {x.imagen_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={x.imagen_url} alt="" className="h-full w-full object-contain p-0.5" />
                        ) : (
                          <ShoppingCart className="h-4 w-4 text-muted/50" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-ink" title={x.nombre}>{x.nombre}</div>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-muted">Bs</span>
                          <input
                            type="number"
                            step="0.01"
                            value={x.precio}
                            onChange={(e) => setPrecio(x.id, e.target.value)}
                            className="tabular w-16 rounded border border-line bg-white px-1.5 py-0.5 text-xs outline-none focus-visible:border-cyan-500"
                          />
                          {exceso && <span className="text-xs font-semibold text-pink-600">máx {x.stock}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => setCant(x.id, -1)} className="grid h-7 w-7 place-items-center rounded-lg ring-1 ring-line hover:bg-white">
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          value={x.cantidad}
                          onChange={(e) => setCantDirecto(x.id, e.target.value)}
                          className={`tabular w-10 rounded-lg border bg-white px-1 py-1 text-center text-sm outline-none focus-visible:border-cyan-500 ${exceso ? "border-pink-500" : "border-line"}`}
                        />
                        <button onClick={() => setCant(x.id, 1)} className="grid h-7 w-7 place-items-center rounded-lg ring-1 ring-line hover:bg-white">
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button onClick={() => quitar(x.id)} aria-label="Quitar" className="rounded p-1 text-muted hover:text-pink-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cobro */}
          <div className="border-t border-line p-4">
            <div className="mb-3 space-y-1.5">
              <div className="flex items-center justify-between text-sm text-muted">
                <span>Subtotal</span>
                <span className="tabular">{bs(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted">Descuento</span>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted">Bs</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={descuento}
                    onChange={(e) => setDescuento(e.target.value)}
                    placeholder="0"
                    className="tabular w-20 rounded border border-line bg-white px-2 py-1 text-right text-sm outline-none focus-visible:border-cyan-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2">
                <span className="text-sm font-medium text-ink">Total</span>
                <span className="tabular text-3xl font-bold text-ink">{bs(total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <MetodoBtn activo={metodo === "efectivo"} onClick={() => setMetodo("efectivo")} icon={<Banknote className="h-5 w-5" />} label="Efectivo" />
              <MetodoBtn activo={metodo === "qr"} onClick={() => setMetodo("qr")} icon={<QrCode className="h-5 w-5" />} label="QR" />
            </div>

            {metodo === "efectivo" ? (
              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-medium text-muted">Paga con</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={pagaCon}
                    onChange={(e) => setPagaCon(e.target.value)}
                    placeholder="0.00"
                    className="tabular w-full rounded-lg border border-line bg-white px-3 py-2.5 text-lg outline-none focus-visible:border-cyan-500"
                  />
                </div>
                <div className="flex-1 rounded-lg bg-cyan-400/10 px-3 py-2 text-right">
                  <div className="text-xs text-muted">Cambio</div>
                  <div className="tabular text-2xl font-bold text-cyan-700">{cambio != null ? bs(cambio) : "—"}</div>
                </div>
              </div>
            ) : (
              <div className="mt-3 text-center">
                {qrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrUrl} alt="QR de pago" className="mx-auto h-44 w-44 rounded-lg object-contain ring-1 ring-line" />
                ) : (
                  <p className="rounded-lg bg-surface-2/60 px-4 py-4 text-xs text-muted">
                    No hay un QR configurado. Pídeselo al administrador.
                  </p>
                )}
              </div>
            )}

            <button
              onClick={cobrar}
              disabled={pending || !puedeCobrar}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-4 text-base font-semibold text-brand-950 transition-colors hover:bg-cyan-300 disabled:opacity-50"
            >
              {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
              Cobrar {total > 0 ? bs(total) : ""}
            </button>
            {hayExceso && <p className="mt-2 text-center text-sm text-pink-600">Hay productos que superan el stock.</p>}
            {error && <p className="mt-2 text-center text-sm text-pink-600">{error}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function ReciboImprimible({ data, vendedor, direccion, anchoMm }: { data: ReciboData; vendedor: string; direccion: string; anchoMm: number }) {
  const fmt = new Intl.DateTimeFormat("es-BO", { dateStyle: "short", timeStyle: "short" });
  return (
    <div
      id="recibo-imprimible"
      className="pointer-events-none fixed -left-[9999px] top-0 bg-white px-1.5 py-2 font-mono text-[11px] leading-tight text-black print:left-0"
      style={{ width: `${anchoMm}mm` }}
    >
      {/* Tamaño de página térmico (rollo continuo) */}
      <style>{`@media print { @page { size: ${anchoMm}mm auto; margin: 0; } }`}</style>
      <div className="text-center">
        <div className="text-sm font-bold">Importadora REDY</div>
        {direccion && <div className="text-[11px]">{direccion}</div>}
        <div className="text-[11px]">{fmt.format(data.fecha)}</div>
        <div className="text-[11px]">Atendió: {vendedor}</div>
      </div>
      <div className="my-1 border-t border-dashed border-black" />
      {data.lineas.map((l, i) => (
        <div key={i} className="mb-1">
          <div>{l.nombre}</div>
          <div className="flex justify-between">
            <span>{l.cantidad} x {l.precio.toFixed(2)}</span>
            <span>{(l.cantidad * l.precio).toFixed(2)}</span>
          </div>
        </div>
      ))}
      <div className="my-1 border-t border-dashed border-black" />
      <div className="flex justify-between"><span>Subtotal</span><span>{data.subtotal.toFixed(2)}</span></div>
      {data.descuento > 0 && <div className="flex justify-between"><span>Descuento</span><span>-{data.descuento.toFixed(2)}</span></div>}
      <div className="flex justify-between text-sm font-bold"><span>TOTAL Bs</span><span>{data.total.toFixed(2)}</span></div>
      <div className="mt-1 flex justify-between"><span>Pago</span><span>{data.metodo === "efectivo" ? "Efectivo" : "QR"}</span></div>
      {data.pagaCon != null && <div className="flex justify-between"><span>Paga con</span><span>{data.pagaCon.toFixed(2)}</span></div>}
      {data.cambio != null && <div className="flex justify-between"><span>Cambio</span><span>{data.cambio.toFixed(2)}</span></div>}
      <div className="my-1 border-t border-dashed border-black" />
      <div className="text-center text-[11px]">¡Gracias por su compra!</div>
    </div>
  );
}

function MetodoBtn({ activo, onClick, icon, label }: { activo: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
        activo ? "bg-brand-800 text-white" : "bg-white text-ink-soft ring-1 ring-line hover:bg-surface-2"
      }`}
    >
      {icon} {label}
    </button>
  );
}
