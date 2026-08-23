"use client";

import { useActionState } from "react";
import { Check, Loader2 } from "lucide-react";
import type { Configuracion } from "@/lib/types";
import { guardarConfiguracion } from "./actions";

export default function ConfigForm({ inicial }: { inicial: Configuracion }) {
  const [estado, action, pending] = useActionState(guardarConfiguracion, null);

  return (
    <form action={action} className="max-w-xl space-y-5">
      <Campo
        id="whatsapp"
        label="Número de WhatsApp"
        ayuda="Formato internacional sin + ni espacios. Ej: 59171234567"
        defaultValue={inicial.whatsapp}
        placeholder="59171234567"
        inputMode="numeric"
      />
      <Campo
        id="facebook_url"
        label="URL de Facebook"
        defaultValue={inicial.facebook_url}
        placeholder="https://facebook.com/tunegocio"
        type="url"
      />
      <Campo
        id="tiktok_url"
        label="URL de TikTok"
        defaultValue={inicial.tiktok_url}
        placeholder="https://tiktok.com/@tunegocio"
        type="url"
      />
      <Campo
        id="direccion"
        label="Dirección de la tienda física"
        defaultValue={inicial.direccion}
        placeholder="Av. Ejemplo #123, Ciudad"
      />
      <Campo
        id="horario"
        label="Horario de atención"
        defaultValue={inicial.horario}
        placeholder="Lun a Sáb · 9:00–19:00"
      />
      <Campo
        id="tipo_cambio"
        label="Tipo de cambio (Bs por USD)"
        ayuda="Usado por la calculadora y las importaciones. Actualízalo cuando el dólar cambie."
        defaultValue={inicial.tipo_cambio ? String(inicial.tipo_cambio) : ""}
        placeholder="6.96"
        type="number"
        step="0.0001"
        inputMode="decimal"
      />

      <div className="border-t border-line pt-5">
        <p className="mb-1 text-sm font-semibold text-ink">Importación (valores por defecto)</p>
        <p className="mb-4 text-xs text-muted">
          Se cargan automáticamente al registrar una importación; puedes cambiarlos en cada envío.
        </p>
        <div className="grid gap-5 sm:grid-cols-3">
          <Campo
            id="tarifa_flete_gramo_usd"
            label="Flete aéreo (USD/gramo)"
            ayuda="Precio de envío por gramo."
            defaultValue={inicial.tarifa_flete_gramo_usd ? String(inicial.tarifa_flete_gramo_usd) : ""}
            placeholder="0.013"
            type="number"
            step="0.000001"
            inputMode="decimal"
          />
          <Campo
            id="comision_pct"
            label="Comisión transf. (%)"
            defaultValue={inicial.comision_pct ? String(inicial.comision_pct) : ""}
            placeholder="5"
            type="number"
            step="0.001"
            inputMode="decimal"
          />
          <Campo
            id="impuestos_pct"
            label="Impuestos (%)"
            ayuda="IVA, ICE, arancel."
            defaultValue={inicial.impuestos_pct ? String(inicial.impuestos_pct) : ""}
            placeholder="14.86"
            type="number"
            step="0.001"
            inputMode="decimal"
          />
        </div>
      </div>

      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="text-sm font-semibold text-ink">Margen de ganancia por rotación</h2>
        <p className="mb-1 text-xs text-muted">
          Cada producto lleva una letra según lo rápido que se vende. Lo que rota mucho vive con
          menos margen; lo que se queda meses en el estante necesita más porque te tiene el capital
          parado.
        </p>
        <p className="mb-4 text-xs text-muted">
          Es margen <strong>sobre el precio de venta</strong>: 40% significa que de cada Bs 100
          vendidos, Bs 40 son ganancia (el precio sale de <code>costo ÷ (1 − margen)</code>).
        </p>
        <div className="space-y-4">
          {([
            ["a", "A", "Rota mucho — resistencias, LEDs, lo que vendes por cientos"],
            ["b", "B", "Rotación media — la mayoría del catálogo"],
            ["c", "C", "Rota poco — lo caro o especializado que espera su comprador"],
          ] as const).map(([k, letra, detalle]) => (
            <div key={k} className="rounded-lg bg-surface-2/40 p-3">
              <div className="mb-2 flex items-baseline gap-2">
                <span className="rounded-md bg-brand-800 px-2 py-0.5 text-sm font-bold text-white">{letra}</span>
                <span className="text-xs text-muted">{detalle}</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  id={`margen_${k}_unidad`}
                  label="Por unidad (%)"
                  defaultValue={String(Math.round((inicial[`margen_${k}_unidad`] ?? 0) * 1000) / 10)}
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                />
                <Campo
                  id={`margen_${k}_mayor`}
                  label="Por mayor (%)"
                  defaultValue={String(Math.round((inicial[`margen_${k}_mayor`] ?? 0) * 1000) / 10)}
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <p className="mb-1 text-sm font-semibold text-ink">Recibo del POS</p>
        <p className="mb-3 text-xs text-muted">Si tienes impresora térmica, elige el ancho del papel. Desactivado oculta el botón de imprimir.</p>
        <div>
          <label htmlFor="recibo_ancho_mm" className="mb-1.5 block text-sm font-medium text-ink-soft">Recibo térmico</label>
          <select
            id="recibo_ancho_mm"
            name="recibo_ancho_mm"
            defaultValue={String(inicial.recibo_ancho_mm ?? 80)}
            className="w-full max-w-xs rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
          >
            <option value="80">80 mm (ej. Epson TM-T20IV)</option>
            <option value="58">58 mm</option>
            <option value="0">Desactivado</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
        {estado?.ok && (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
            <Check className="h-4 w-4" /> Guardado
          </span>
        )}
        {estado?.error && <span className="text-sm text-pink-600">Error: {estado.error}</span>}
      </div>
    </form>
  );
}

function Campo({
  id,
  label,
  ayuda,
  ...rest
}: {
  id: string;
  label: string;
  ayuda?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-soft">
        {label}
      </label>
      <input
        id={id}
        name={id}
        className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none transition-colors focus-visible:border-cyan-500"
        {...rest}
      />
      {ayuda && <p className="mt-1 text-xs text-muted">{ayuda}</p>}
    </div>
  );
}
