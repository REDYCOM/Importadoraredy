"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { Loader2, Search, Trash2 } from "lucide-react";
import { bs } from "@/lib/format";
import { buscarProductosKit, guardarKit, type ProductoKit, type ResultadoKit } from "./actions";

function n(v: string): number {
  const x = Number((v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : 0;
}

interface Fila {
  producto_id: string;
  sku: string;
  nombre: string;
  cantidad: string;
  precio: string;
}

export interface ValoresKit {
  id?: string;
  nombre: string;
  grado: string;
  precio: string;
  items: Fila[];
}

export default function KitForm({ valores, modo }: { valores: ValoresKit; modo: "crear" | "editar" }) {
  const [nombre, setNombre] = useState(valores.nombre);
  const [grado, setGrado] = useState(valores.grado);
  const [precio, setPrecio] = useState(valores.precio);
  const [filas, setFilas] = useState<Fila[]>(valores.items);
  const [resultado, setResultado] = useState<ResultadoKit | null>(null);
  const [pending, start] = useTransition();

  const [termino, setTermino] = useState("");
  const [sug, setSug] = useState<ProductoKit[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function buscar(t: string) {
    setTermino(t);
    setAbierto(true);
    if (timer.current) clearTimeout(timer.current);
    if (t.trim().length < 1) { setSug([]); return; }
    setBuscando(true);
    timer.current = setTimeout(async () => { setSug(await buscarProductosKit(t)); setBuscando(false); }, 250);
  }
  function agregar(p: ProductoKit) {
    // Precio del kit = precio ESCOLAR del producto (cae al de venta si no tiene). Editable.
    const precioKit = p.precio_escolar ?? p.precio_venta;
    setFilas((prev) => prev.some((f) => f.producto_id === p.id) ? prev : [...prev, { producto_id: p.id, sku: p.sku, nombre: p.nombre, cantidad: "1", precio: String(precioKit) }]);
    setTermino(""); setSug([]); setAbierto(false);
  }
  function setFila(i: number, campo: "cantidad" | "precio", v: string) {
    setFilas((prev) => prev.map((f, idx) => (idx === i ? { ...f, [campo]: v } : f)));
  }
  function quitar(i: number) { setFilas((prev) => prev.filter((_, idx) => idx !== i)); }

  const totalItems = useMemo(() => filas.reduce((s, f) => s + n(f.precio) * n(f.cantidad), 0), [filas]);

  function guardar() {
    setResultado(null);
    start(async () => {
      const r = await guardarKit({
        id: valores.id,
        nombre, grado, precio: n(precio),
        items: filas.map((f) => ({ producto_id: f.producto_id, cantidad: n(f.cantidad), precio: n(f.precio) })),
      });
      if (r && !r.ok) setResultado(r);
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Lbl>Nombre del kit</Lbl>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Kit Robótica 1ro Secundaria" className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus-visible:border-cyan-500" />
          </div>
          <div>
            <Lbl>Grado (opcional)</Lbl>
            <input value={grado} onChange={(e) => setGrado(e.target.value)} placeholder="1ro Sec." className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus-visible:border-cyan-500" />
          </div>
        </div>
        <div className="mt-3 max-w-xs">
          <Lbl>Precio de kit completo (referencia)</Lbl>
          <input type="number" step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)} className="tabular w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus-visible:border-cyan-500" />
        </div>
      </div>

      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-1 text-sm font-semibold text-ink">Materiales del kit</h2>
        <p className="mb-4 text-xs text-muted">Productos reales del inventario. Al agregarlos toma el <strong>precio escolar</strong> del producto; puedes ajustarlo si el kit tiene un precio especial.</p>

        <div className="relative mb-4 max-w-md">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-cyan-500">
            <Search className="h-4 w-4 shrink-0 text-muted" />
            <input value={termino} onChange={(e) => buscar(e.target.value)} onFocus={() => termino && setAbierto(true)} onBlur={() => setTimeout(() => setAbierto(false), 160)} placeholder="Buscar producto…" className="w-full bg-transparent text-sm outline-none" />
            {buscando && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
          </div>
          {abierto && termino.trim() && (
            <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-line bg-white shadow-card">
              {sug.length === 0 ? (
                <p className="px-3 py-2.5 text-sm text-muted">{buscando ? "Buscando…" : "Sin coincidencias."}</p>
              ) : sug.map((p) => (
                <button key={p.id} type="button" onMouseDown={(e) => { e.preventDefault(); agregar(p); }} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-surface-2">
                  <span className="font-mono text-xs text-cyan-600">{p.sku}</span>
                  <span className="flex-1 truncate text-ink">{p.nombre}</span>
                  <span className="text-xs text-muted">escolar {bs(p.precio_escolar ?? p.precio_venta)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {filas.length === 0 ? (
          <p className="rounded-lg bg-surface-2/50 px-4 py-6 text-center text-sm text-muted">Busca y agrega materiales al kit.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-2 py-2 font-semibold">Material</th>
                <th className="px-2 py-2 font-semibold">Cantidad</th>
                <th className="px-2 py-2 font-semibold">Precio kit</th>
                <th className="px-2 py-2 text-right font-semibold">Subtotal</th>
                <th className="px-2 py-2"></th>
              </tr></thead>
              <tbody>
                {filas.map((f, i) => (
                  <tr key={f.producto_id} className="border-t border-line/60">
                    <td className="px-2 py-2"><span className="font-mono text-xs text-cyan-600">{f.sku}</span><div className="text-ink">{f.nombre}</div></td>
                    <td className="px-2 py-2"><input type="number" value={f.cantidad} onChange={(e) => setFila(i, "cantidad", e.target.value)} className="tabular w-20 rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus-visible:border-cyan-500" /></td>
                    <td className="px-2 py-2"><input type="number" step="0.01" value={f.precio} onChange={(e) => setFila(i, "precio", e.target.value)} className="tabular w-24 rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus-visible:border-cyan-500" /></td>
                    <td className="tabular px-2 py-2 text-right font-semibold text-ink">{bs(n(f.precio) * n(f.cantidad))}</td>
                    <td className="px-2 py-2 text-right"><button onClick={() => quitar(i)} aria-label="Quitar" className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-pink-600"><Trash2 className="h-4 w-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 flex items-center justify-end gap-3 border-t border-line pt-4">
          <span className="text-sm text-muted">Total materiales</span>
          <span className="tabular text-lg font-semibold text-ink">{bs(totalItems)}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button onClick={guardar} disabled={pending || !nombre.trim()} className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {modo === "crear" ? "Crear kit" : "Guardar cambios"}
        </button>
        <Link href="/admin/kits" className="rounded-lg px-4 py-2.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2">Cancelar</Link>
        {resultado?.error && <span className="text-sm text-pink-600">{resultado.error}</span>}
      </div>
    </div>
  );
}

function Lbl({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-ink-soft">{children}</label>;
}
