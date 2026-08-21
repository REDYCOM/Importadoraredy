"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { registrarMovimiento } from "./actions";

export default function MovimientoForm({ productoId }: { productoId: string }) {
  const [estado, action, pending] = useActionState(registrarMovimiento, null);
  const [tipo, setTipo] = useState("compra");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (estado?.ok) {
      formRef.current?.reset();
      setTipo("compra");
    }
  }, [estado]);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      <input type="hidden" name="producto_id" value={productoId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Etiqueta>Tipo de movimiento</Etiqueta>
          <select
            name="tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
          >
            <option value="compra">Compra (entrada)</option>
            <option value="ajuste">Ajuste manual</option>
            <option value="devolucion">Devolución (entrada)</option>
          </select>
        </div>

        {tipo === "ajuste" && (
          <div>
            <Etiqueta>Operación</Etiqueta>
            <select
              name="operacion"
              className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
            >
              <option value="sumar">Sumar al stock</option>
              <option value="restar">Restar del stock</option>
            </select>
          </div>
        )}

        <div>
          <Etiqueta>Cantidad</Etiqueta>
          <input
            name="cantidad"
            type="number"
            min={1}
            step="1"
            required
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
          />
        </div>

        {tipo === "compra" && (
          <div>
            <Etiqueta>Costo unitario (Bs) · opcional</Etiqueta>
            <input
              name="costo_unitario"
              type="number"
              min={0}
              step="0.01"
              className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
            />
          </div>
        )}
      </div>

      <div>
        <Etiqueta>
          Motivo {tipo === "ajuste" ? <span className="text-pink-600">(obligatorio)</span> : "· opcional"}
        </Etiqueta>
        <input
          name="motivo"
          required={tipo === "ajuste"}
          placeholder={tipo === "ajuste" ? "Ej: conteo físico, merma, error de carga…" : "Ej: compra a proveedor X"}
          className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
        />
      </div>

      {estado?.error && (
        <p className="rounded-lg bg-pink-500/10 px-3 py-2 text-sm text-pink-600">{estado.error}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          Registrar movimiento
        </button>
        {estado?.ok && (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
            <Check className="h-4 w-4" /> Registrado
          </span>
        )}
      </div>
    </form>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-ink-soft">{children}</label>;
}
