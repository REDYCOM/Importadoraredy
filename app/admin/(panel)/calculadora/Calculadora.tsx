"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { bs } from "@/lib/format";
import { aplicarPrecios, type EstadoAplicar } from "./actions";

function n(v: string): number {
  const x = Number(v.replace(",", "."));
  return Number.isFinite(x) ? x : 0;
}

export default function Calculadora({ tipoCambioInicial }: { tipoCambioInicial: number }) {
  // Costos de importación
  const [costoUsd, setCostoUsd] = useState("");
  const [tc, setTc] = useState(tipoCambioInicial ? String(tipoCambioInicial) : "");
  const [cantidad, setCantidad] = useState("1");
  const [flete, setFlete] = useState("0");
  const [impuestoPct, setImpuestoPct] = useState("0");
  const [otros, setOtros] = useState("0");
  // Recargos (%)
  const [rMenor, setRMenor] = useState("80");
  const [rMayor, setRMayor] = useState("40");
  const [rEscolar, setREscolar] = useState("25");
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

  const precio = (recargo: string) => costoUnit * (1 + n(recargo) / 100);
  const pMenor = precio(rMenor);
  const pMayor = precio(rMayor);
  const pEscolar = precio(rEscolar);

  function aplicar() {
    setEstado(null);
    start(async () => {
      const r = await aplicarPrecios({
        sku,
        precio_costo: costoUnit,
        costo_usd: n(costoUsd) || null,
        precio_venta: pMenor,
        precio_mayor: pMayor,
        precio_escolar: pEscolar,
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

        <Seccion titulo="Recargo de venta (% sobre el costo)">
          <div className="grid gap-4 sm:grid-cols-3">
            <NumInput label="Menor / público" value={rMenor} onChange={setRMenor} step="1" />
            <NumInput label="Por mayor" value={rMayor} onChange={setRMayor} step="1" />
            <NumInput label="Escolar" value={rEscolar} onChange={setREscolar} step="1" />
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
            <Precio etiqueta="Menor / público" valor={pMenor} recargo={rMenor} costo={costoUnit} destacado />
            <Precio etiqueta="Por mayor" valor={pMayor} recargo={rMayor} costo={costoUnit} />
            <Precio etiqueta="Escolar" valor={pEscolar} recargo={rEscolar} costo={costoUnit} />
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
  recargo,
  costo,
  destacado,
}: {
  etiqueta: string;
  valor: number;
  recargo: string;
  costo: number;
  destacado?: boolean;
}) {
  const margen = valor > 0 ? Math.round(((valor - costo) / valor) * 100) : 0;
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className={destacado ? "text-sm font-semibold" : "text-sm text-white/80"}>{etiqueta}</div>
        <div className="text-xs text-white/50">
          +{recargo || 0}% · margen {margen}%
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
