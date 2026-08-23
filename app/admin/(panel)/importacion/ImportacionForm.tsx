"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { Check, Loader2, Plane, Plus, Search, Ship, Sparkles, Trash2 } from "lucide-react";
import type { CategoriaConHijos } from "@/lib/types";
import { bs } from "@/lib/format";
import { calcularImportacion, type DatosImport, type ModoFlete } from "@/lib/importacion";
import type { LetraMargen, TablaMargenes } from "@/lib/margenes";
import {
  buscarProductosImport,
  registrarImportacion,
  type ProductoBuscado,
  type ResultadoImport,
} from "./actions";

function n(v: string): number {
  const x = Number((v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : 0;
}
const usd = (x: number) => `$${x.toFixed(2)}`;

interface FilaUI {
  sku: string;
  nombre: string;
  categoriaId: string;
  ubicacion: string;
  /** Letra del producto (si existe) o la elegida para el nuevo. */
  margen: LetraMargen;
  /** true = existe en catálogo (reposición); false = nuevo; null = sin resolver. */
  existente: boolean | null;
  cantidad: string;
  costoUsd: string;
  pesoGramos: string;
}

const FILA_VACIA: FilaUI = {
  sku: "",
  nombre: "",
  categoriaId: "",
  ubicacion: "",
  margen: "B",
  existente: null,
  cantidad: "",
  costoUsd: "",
  pesoGramos: "",
};

export default function ImportacionForm({
  arbol,
  tipoCambioInicial,
  tarifaInicial,
  comisionInicial,
  impuestosInicial,
  margenes,
}: {
  arbol: CategoriaConHijos[];
  tipoCambioInicial: number;
  tarifaInicial: number;
  comisionInicial: number;
  impuestosInicial: number;
  margenes: TablaMargenes;
}) {
  const [modo, setModo] = useState<ModoFlete>("avion");
  const [tc, setTc] = useState(tipoCambioInicial ? String(tipoCambioInicial) : "");
  const [tarifa, setTarifa] = useState(tarifaInicial ? String(tarifaInicial) : "");
  const [fleteTotal, setFleteTotal] = useState("0");
  const [prorrateo, setProrrateo] = useState<"valor" | "cantidad">("valor");
  const [otros, setOtros] = useState("0");
  const [comision, setComision] = useState(comisionInicial ? String(comisionInicial) : "");
  const [impuestos, setImpuestos] = useState(impuestosInicial ? String(impuestosInicial) : "");
  const [proveedor, setProveedor] = useState("");
  const [notas, setNotas] = useState("");
  const [filas, setFilas] = useState<FilaUI[]>([{ ...FILA_VACIA }]);
  const [resultado, setResultado] = useState<ResultadoImport | null>(null);
  const [pending, start] = useTransition();

  // Buscador (arriba de la tabla)
  const [termino, setTermino] = useState("");
  const [sugerencias, setSugerencias] = useState<ProductoBuscado[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const esAvion = modo === "avion";

  const datos: DatosImport = useMemo(
    () => ({
      tipoCambio: n(tc),
      modoFlete: modo,
      prorrateo,
      tarifaFleteGramo: n(tarifa),
      fleteTotal: n(fleteTotal),
      otros: n(otros),
      comisionPct: n(comision),
      impuestosPct: n(impuestos),
      margenes,
      proveedor,
      notas,
      lineas: filas.map((f) => ({
        sku: f.sku.trim(),
        cantidad: n(f.cantidad),
        costoUsd: n(f.costoUsd),
        pesoGramos: n(f.pesoGramos),
        nombre: f.nombre.trim(),
        categoriaId: f.categoriaId || null,
        ubicacion: f.ubicacion,
        margen: f.margen,
      })),
    }),
    [tc, modo, prorrateo, tarifa, fleteTotal, otros, comision, impuestos, margenes, proveedor, notas, filas],
  );

  const calc = useMemo(() => calcularImportacion(datos), [datos]);
  const errorDe = (sku: string) => resultado?.erroresLinea?.find((e) => e.sku === sku.trim())?.error;

  function setFila(i: number, campo: keyof FilaUI, valor: string) {
    setFilas((prev) => prev.map((f, idx) => (idx === i ? { ...f, [campo]: valor } : f)));
  }
  function quitar(i: number) {
    setFilas((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : [{ ...FILA_VACIA }]));
  }
  function agregarNuevo() {
    setFilas((prev) => [...prev, { ...FILA_VACIA, existente: false }]);
  }

  // --- Buscador -----------------------------------------------------------
  function buscar(t: string) {
    setTermino(t);
    setAbierto(true);
    if (timer.current) clearTimeout(timer.current);
    if (t.trim().length < 1) {
      setSugerencias([]);
      return;
    }
    setBuscando(true);
    timer.current = setTimeout(async () => {
      setSugerencias(await buscarProductosImport(t));
      setBuscando(false);
    }, 250);
  }

  function filaDe(p: ProductoBuscado): FilaUI {
    return {
      sku: p.sku,
      nombre: p.nombre,
      categoriaId: "",
      ubicacion: "",
      existente: true,
      cantidad: "",
      costoUsd: "",
      pesoGramos: p.peso_gramos != null ? String(p.peso_gramos) : "",
      margen: p.margen ?? "B",
    };
  }

  function agregarDesdeBusqueda(p: ProductoBuscado) {
    setFilas((prev) => {
      if (prev.some((f) => f.sku.trim().toLowerCase() === p.sku.toLowerCase())) return prev; // ya está
      const vacia = prev.findIndex((f) => !f.sku.trim() && !f.cantidad.trim() && !f.costoUsd.trim());
      if (vacia >= 0) return prev.map((f, idx) => (idx === vacia ? filaDe(p) : f));
      return [...prev, filaDe(p)];
    });
    setTermino("");
    setSugerencias([]);
    setAbierto(false);
  }

  // Al escribir un código a mano y salir del campo: resolver si existe o es nuevo.
  async function resolverCodigo(i: number, valor: string) {
    const t = valor.trim();
    if (!t) return;
    const res = await buscarProductosImport(t);
    const exacto = res.find((m) => m.sku.toLowerCase() === t.toLowerCase());
    setFilas((prev) =>
      prev.map((f, idx) => {
        if (idx !== i || f.existente === true) return f;
        if (exacto) {
          return {
            ...f,
            sku: exacto.sku,
            nombre: exacto.nombre,
            existente: true,
            pesoGramos: f.pesoGramos.trim() ? f.pesoGramos : exacto.peso_gramos != null ? String(exacto.peso_gramos) : "",
            margen: exacto.margen ?? "B",
          };
        }
        return { ...f, existente: false };
      }),
    );
  }

  function registrar() {
    setResultado(null);
    start(async () => {
      const r = await registrarImportacion(datos, true);
      setResultado(r);
      if (r.ok && r.registradas) setFilas([{ ...FILA_VACIA }]);
    });
  }

  const totalUnidades = datos.lineas.reduce((s, l) => s + l.cantidad, 0);

  return (
    <div className="space-y-5">
      {/* Modo de envío */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-3 text-sm font-semibold text-ink">¿Cómo llega la mercadería?</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <ModoBtn activo={esAvion} onClick={() => setModo("avion")} icon={<Plane className="h-5 w-5" />} titulo="Avión" desc="El flete se calcula por peso (peso × tarifa por gramo)." />
          <ModoBtn activo={!esAvion} onClick={() => setModo("barco")} icon={<Ship className="h-5 w-5" />} titulo="Barco" desc="El flete total del envío se reparte entre los productos." />
        </div>
      </div>

      {/* Datos del envío */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-4 text-sm font-semibold text-ink">Datos del envío</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Num label="Tipo de cambio (Bs/USD)" value={tc} onChange={setTc} step="0.0001" />
          {esAvion ? (
            <Num label="Flete aéreo (USD/gramo)" value={tarifa} onChange={setTarifa} step="0.000001" />
          ) : (
            <>
              <Num label="Flete total (USD)" value={fleteTotal} onChange={setFleteTotal} step="0.01" />
              <div>
                <Lbl>Repartir flete</Lbl>
                <select value={prorrateo} onChange={(e) => setProrrateo(e.target.value as "valor" | "cantidad")} className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500">
                  <option value="valor">Por valor (FOB)</option>
                  <option value="cantidad">Por cantidad</option>
                </select>
              </div>
            </>
          )}
          <Num label="Comisión transferencia (%)" value={comision} onChange={setComision} step="0.001" />
          <Num label="Impuestos IVA/ICE/arancel (%)" value={impuestos} onChange={setImpuestos} step="0.001" />
          <Num label="Otros gastos (USD)" value={otros} onChange={setOtros} step="0.01" />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Lbl>Proveedor</Lbl>
            <input
              value={proveedor}
              onChange={(e) => setProveedor(e.target.value)}
              placeholder="Nombre del proveedor (para el historial)"
              className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
            />
          </div>
          <div>
            <Lbl>Notas (opcional)</Lbl>
            <input
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej. nº de pedido, courier…"
              className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
            />
          </div>
        </div>
        <p className="mt-3 mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Precios de venta</p>
        <p className="rounded-lg bg-surface-2/60 px-3 py-2 text-xs text-muted">
          Los precios de la tabla son <strong>sugerencias</strong> según la rotación (A/B/C) de cada
          producto. Registrar el envío <strong>no cambia ningún precio de venta</strong>: actualiza el
          costo real y suma el stock. Los precios se revisan aparte, en <strong>Precios</strong>.
        </p>
      </div>

      {/* Productos del envío */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-1 text-sm font-semibold text-ink">Productos del envío</h2>
        <p className="mb-4 text-xs text-muted">
          Busca por código o nombre para agregar productos que ya tienes. Para mercadería nueva usa
          “Producto nuevo”.
        </p>

        {/* Buscador */}
        <div className="relative mb-4 max-w-md">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-cyan-500">
            <Search className="h-4 w-4 shrink-0 text-muted" />
            <input
              value={termino}
              onChange={(e) => buscar(e.target.value)}
              onFocus={() => termino && setAbierto(true)}
              onBlur={() => setTimeout(() => setAbierto(false), 160)}
              placeholder="Buscar producto por código o nombre…"
              className="w-full bg-transparent text-sm text-ink outline-none"
            />
            {buscando && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
          </div>
          {abierto && termino.trim() && (
            <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-line bg-white shadow-card">
              {sugerencias.length === 0 ? (
                <p className="px-3 py-2.5 text-sm text-muted">
                  {buscando ? "Buscando…" : "Sin coincidencias. Usa “Producto nuevo” para crearlo."}
                </p>
              ) : (
                sugerencias.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      agregarDesdeBusqueda(p);
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-surface-2"
                  >
                    <span className="font-mono text-xs text-cyan-600">{p.sku}</span>
                    <span className="flex-1 truncate text-ink">{p.nombre}</span>
                    {p.peso_gramos != null && <span className="text-xs text-muted">{p.peso_gramos} g</span>}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-2 py-2 font-semibold">Código</th>
                <th className="px-2 py-2 font-semibold">Producto</th>
                <th className="px-2 py-2 font-semibold">Cant.</th>
                <th className="px-2 py-2 font-semibold">Costo USD</th>
                {esAvion && <th className="px-2 py-2 font-semibold">Peso (g)</th>}
                <th className="px-2 py-2 text-right font-semibold">Landed $</th>
                <th className="px-2 py-2 text-right font-semibold">Costo unit.</th>
                <th className="px-2 py-2 text-right font-semibold">Público sug.</th>
                <th className="px-2 py-2 text-right font-semibold">Mayor sug.</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f, i) => {
                const lc = calc.lineas[i];
                const err = errorDe(f.sku);
                const nuevo = f.existente === false;
                return (
                  <tr key={i} className="border-t border-line/60 align-top">
                    <td className="px-2 py-2">
                      <input
                        value={f.sku}
                        onChange={(e) => setFila(i, "sku", e.target.value)}
                        onBlur={(e) => resolverCodigo(i, e.target.value)}
                        placeholder="IT0006"
                        className={`w-28 rounded-lg border bg-white px-2.5 py-2 font-mono text-sm outline-none focus-visible:border-cyan-500 ${err ? "border-pink-500" : "border-line"}`}
                      />
                      {err && <div className="mt-1 text-xs text-pink-600">{err}</div>}
                    </td>
                    <td className="px-2 py-2">
                      {f.existente === true ? (
                        <div>
                          <div className="max-w-[220px] truncate text-ink" title={f.nombre}>{f.nombre}</div>
                          <span className="text-xs text-cyan-600">en catálogo</span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <input
                            value={f.nombre}
                            onChange={(e) => setFila(i, "nombre", e.target.value)}
                            placeholder="Nombre del producto nuevo"
                            className="w-56 rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus-visible:border-cyan-500"
                          />
                          <select
                            value={f.categoriaId}
                            onChange={(e) => setFila(i, "categoriaId", e.target.value)}
                            className="w-56 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink-soft outline-none focus-visible:border-cyan-500"
                          >
                            <option value="">— Sin categoría —</option>
                            {arbol.map((p) => (
                              <optgroup key={p.id} label={p.nombre}>
                                {p.hijos.map((h) => (
                                  <option key={h.id} value={h.id}>{h.nombre}</option>
                                ))}
                                <option value={p.id}>{p.nombre} (general)</option>
                              </optgroup>
                            ))}
                          </select>
                          <input
                            value={f.ubicacion}
                            onChange={(e) => setFila(i, "ubicacion", e.target.value)}
                            placeholder="Ubicación (ej. CAJA 4)"
                            className="w-56 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs outline-none focus-visible:border-cyan-500"
                          />
                          <select
                            value={f.margen}
                            onChange={(e) => setFila(i, "margen", e.target.value)}
                            className="w-56 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink-soft outline-none focus-visible:border-cyan-500"
                          >
                            <option value="A">Rotación A — margen bajo</option>
                            <option value="B">Rotación B — media</option>
                            <option value="C">Rotación C — margen alto</option>
                          </select>
                          {nuevo && <span className="block text-xs font-medium text-amber-600">nuevo</span>}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      <input type="number" value={f.cantidad} onChange={(e) => setFila(i, "cantidad", e.target.value)} className="tabular w-20 rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus-visible:border-cyan-500" />
                    </td>
                    <td className="px-2 py-2">
                      <input type="number" step="0.01" value={f.costoUsd} onChange={(e) => setFila(i, "costoUsd", e.target.value)} className="tabular w-24 rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus-visible:border-cyan-500" />
                    </td>
                    {esAvion && (
                      <td className="px-2 py-2">
                        <input type="number" step="0.01" value={f.pesoGramos} onChange={(e) => setFila(i, "pesoGramos", e.target.value)} className="tabular w-20 rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus-visible:border-cyan-500" />
                      </td>
                    )}
                    <td className="tabular px-2 py-2 text-right text-muted">{usd(lc.landedUsd)}</td>
                    <td className="tabular px-2 py-2 text-right font-semibold text-ink">{bs(lc.costoUnitario)}</td>
                    <td className="tabular px-2 py-2 text-right text-brand-800">{bs(lc.precioMenor)}</td>
                    <td className="tabular px-2 py-2 text-right text-muted">{bs(lc.precioMayor)}</td>
                    <td className="px-2 py-2 text-right">
                      <button onClick={() => quitar(i)} aria-label="Quitar" className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-pink-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <button onClick={agregarNuevo} className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-amber-700 ring-1 ring-line hover:bg-surface-2">
          <Sparkles className="h-4 w-4" /> Producto nuevo
        </button>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line pt-4 text-sm">
          <span className="text-muted">FOB: <span className="tabular font-semibold text-ink">{usd(calc.totalFobUsd)}</span></span>
          <span className="text-muted">Flete: <span className="tabular font-semibold text-ink">{usd(calc.totalFleteUsd)}</span></span>
          <span className="text-muted">Costo total: <span className="tabular font-semibold text-ink">{usd(calc.totalCostoUsd)}</span> <span className="tabular text-muted">({bs(calc.totalCostoBs)})</span></span>
          <span className="text-muted">Unidades: <span className="tabular font-semibold text-ink">{totalUnidades}</span></span>
        </div>
      </div>

      {/* Confirmar */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={registrar} disabled={pending || totalUnidades <= 0} className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-brand-950 transition-colors hover:bg-cyan-300 disabled:opacity-50">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Registrar importación
        </button>
        {resultado?.ok && resultado.registradas ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
            <Check className="h-4 w-4" /> {resultado.registradas} producto{resultado.registradas === 1 ? "" : "s"} al stock
            {resultado.creados ? ` (${resultado.creados} nuevo${resultado.creados === 1 ? "" : "s"})` : ""}.
          </span>
        ) : null}
        {resultado?.error && <span className="text-sm text-pink-600">{resultado.error}</span>}
        {resultado?.erroresLinea && <span className="text-sm text-pink-600">Revisa las filas marcadas en rojo.</span>}
      </div>
      <p className="text-xs text-muted">
        Al registrar: los existentes actualizan su costo (promedio ponderado) y precios; los nuevos se
        crean con sus precios; y <strong>a todos se les suma la cantidad al stock</strong> como compra.
      </p>
    </div>
  );
}

function ModoBtn({ activo, onClick, icon, titulo, desc }: { activo: boolean; onClick: () => void; icon: React.ReactNode; titulo: string; desc: string }) {
  return (
    <button type="button" onClick={onClick} className={`flex items-start gap-3 rounded-lg border p-4 text-left transition-colors ${activo ? "border-cyan-500 bg-cyan-50 ring-1 ring-cyan-500" : "border-line hover:bg-surface-2"}`}>
      <span className={activo ? "text-cyan-600" : "text-muted"}>{icon}</span>
      <span>
        <span className="block text-sm font-semibold text-ink">{titulo}</span>
        <span className="mt-0.5 block text-xs text-muted">{desc}</span>
      </span>
    </button>
  );
}

function Lbl({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-ink-soft">{children}</label>;
}
function Num({ label, value, onChange, step }: { label: string; value: string; onChange: (v: string) => void; step?: string }) {
  return (
    <div>
      <Lbl>{label}</Lbl>
      <input type="number" inputMode="decimal" step={step} value={value} onChange={(e) => onChange(e.target.value)} className="tabular w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500" />
    </div>
  );
}
