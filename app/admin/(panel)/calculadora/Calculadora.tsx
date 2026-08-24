"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { bs } from "@/lib/format";
import { aplicarPrecios, type EstadoAplicar } from "./actions";
import { LETRAS, margenesDe, preciosDe, type LetraMargen, type TablaMargenes } from "@/lib/margenes";

function n(v: string): number {
  const x = Number(v.replace(",", "."));
  return Number.isFinite(x) ? x : 0;
}

export default function Calculadora({
  tipoCambioInicial,
  margenes,
}: {
  tipoCambioInicial: number;
  margenes: TablaMargenes;
}) {
  // Costos de importación
  const [costoUsd, setCostoUsd] = useState("");
  const [tc, setTc] = useState(tipoCambioInicial ? String(tipoCambioInicial) : "");
  const [cantidad, setCantidad] = useState("1");
  const [flete, setFlete] = useState("0");
  const [impuestoPct, setImpuestoPct] = useState("0");
  const [otros, setOtros] = useState("0");
  // La rotacion define los margenes; el escolar se pone a mano porque no sigue
  // la formula (ahi se cobra tambien el armado del kit).
  const [letra, setLetra] = useState<LetraMargen>("B");
  const [pEscolarTexto, setPEscolarTexto] = useState("");
  // Aplicar
  const [sku, setSku] = useState("");
  const [estado, setEstado] = useState<EstadoAplicar | null>(null);
  const [pending, start] = useTransition();

  const cant = Math.max(1, n(cantidad));
  const valorMerc = n(costoUsd) * cant * n(tc);
  const cif = valorMerc + n(flete);
  const impuestos = cif * (n(impuestoPct) / 100);
  const costoTotal = cif + impuestos + n(otros);
  const costoUnit = costoTotal / cant;

  // Margen SOBRE EL PRECIO de venta: precio = costo / (1 - margen).
  const sugeridos = preciosDe(costoUnit, letra, margenes);
  const objetivo = margenesDe(letra, margenes);
  const pMenor = sugeridos.unidad;
  const pMayor = sugeridos.mayor;
  const pEscolar = n(pEscolarTexto);

  function aplicar() {
    setEstado(null);
    start(async () => {
      const r = await aplicarPrecios({
        sku,
        precio_costo: costoUnit,
        costo_usd: n(costoUsd) || null,
        precio_venta: pMenor,
        precio_mayor: pMayor,
        precio_escolar: pEscolar > 0 ? pEscolar : null,
      });
      setEstado(r);
      if (r.ok) setSku("");
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      {/* Entradas */}
      <div className="space-y-5">
        <Seccion titulo="Costo de importación">
          <div className="grid gap-4 sm:grid-cols-2">
            <NumInput label="Costo en USD (por unidad)" value={costoUsd} onChange={setCostoUsd} step="0.01" />
            <NumInput label="Tipo de cambio (Bs por USD)" value={tc} onChange={setTc} step="0.0001" />
            <NumInput label="Cantidad" value={cantidad} onChange={setCantidad} step="1" />
            <NumInput label="Flete (Bs, total)" value={flete} onChange={setFlete} step="0.01" />
            <NumInput label="Impuestos / aranceles (% del CIF)" value={impuestoPct} onChange={setImpuestoPct} step="0.1" />
            <NumInput label="Otros gastos (Bs, total)" value={otros} onChange={setOtros} step="0.01" />
          </div>
        </Seccion>

        <Seccion titulo="Rotación del producto">
          <div className="grid gap-2 sm:grid-cols-3">
            {LETRAS.map((l) => {
              const m = margenesDe(l, margenes);
              const activo = letra === l;
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLetra(l)}
                  className={`rounded-lg p-3 text-left ring-1 transition-colors ${
                    activo ? "bg-brand-800/5 ring-brand-700" : "bg-white ring-line hover:bg-surface-2"
                  }`}
                >
                  <span className={`text-sm font-bold ${activo ? "text-brand-800" : "text-ink"}`}>
                    Rotación {l}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {Math.round(m.unidad * 100)}% unidad · {Math.round(m.mayor * 100)}% mayor
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">
            Los porcentajes son márgenes sobre el precio de venta y se editan en Configuración. El
            precio sale de <span className="font-mono">costo ÷ (1 − margen)</span>.
          </p>
          <div className="mt-4 max-w-xs">
            <NumInput
              label="Precio escolar / kit (opcional)"
              value={pEscolarTexto}
              onChange={setPEscolarTexto}
              step="0.01"
            />
            <p className="mt-1 text-xs text-muted">
              Este no sale de la fórmula: en el kit se cobra además el armado, así que lo defines tú.
              Déjalo vacío para no tocarlo.
            </p>
          </div>
        </Seccion>

        <Seccion titulo="Aplicar a un producto">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <label className="mb-1.5 block text-sm font-medium text-ink-soft">
                Código del producto (SKU)
              </label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Ej: IT0006"
                className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
              />
            </div>
            <button
              onClick={aplicar}
              disabled={pending || !sku.trim() || costoUnit <= 0}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Aplicar precios
            </button>
          </div>
          {estado?.ok && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
              <Check className="h-4 w-4" /> Precios aplicados a «{estado.nombre}».
            </p>
          )}
          {estado?.error && <p className="mt-3 text-sm text-pink-600">{estado.error}</p>}
          <p className="mt-3 text-xs text-muted">
            Actualiza el costo y los 3 precios de venta de ese producto. No modifica el stock.
          </p>
        </Seccion>
      </div>

      {/* Resultado */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="circuit-band rounded-card p-5 text-white">
          <div className="text-xs uppercase tracking-wider text-cyan-400">Costo unitario final</div>
          <div className="tabular mt-0.5 text-3xl font-bold">{bs(costoUnit)}</div>
          <p className="mt-1 text-xs text-white/60">Costo landed por unidad (con gastos incluidos).</p>

          <div className="mt-5 space-y-2 border-t border-white/15 pt-4">
            <Precio etiqueta="Público / por unidad" valor={pMenor} margen={objetivo.unidad} costo={costoUnit} destacado />
            <Precio etiqueta="Por mayor" valor={pMayor} margen={objetivo.mayor} costo={costoUnit} />
            {pEscolar > 0 && <Precio etiqueta="Escolar (a mano)" valor={pEscolar} costo={costoUnit} />}
          </div>
        </div>
        {(!n(tc) || !n(costoUsd)) && (
          <p className="mt-3 text-xs text-muted">
            Ingresa el costo en USD y el tipo de cambio para calcular.
          </p>
        )}
      </aside>
    </div>
  );
}

function Precio({
  etiqueta,
  valor,
  margen,
  costo,
  destacado,
}: {
  etiqueta: string;
  valor: number;
  /** Margen objetivo de la letra; si no viene, se calcula el real. */
  margen?: number;
  costo: number;
  destacado?: boolean;
}) {
  const real = valor > 0 ? (valor - costo) / valor : 0;
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className={destacado ? "text-sm font-semibold" : "text-sm text-white/80"}>{etiqueta}</div>
        <div className="text-xs text-white/50">
          margen {Math.round((margen ?? real) * 100)}% · ganas {bs(valor - costo)}
        </div>
      </div>
      <div className="tabular text-lg font-bold">{bs(valor)}</div>
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <h2 className="mb-4 text-sm font-semibold text-ink">{titulo}</h2>
      {children}
    </div>
  );
}

function NumInput({
  label,
  value,
  onChange,
  step,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink-soft">{label}</label>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="tabular w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
      />
    </div>
  );
}
