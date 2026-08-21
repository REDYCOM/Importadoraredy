"use client";

import { useState, useTransition } from "react";
import { Ban, Loader2 } from "lucide-react";
import { anularVenta } from "../actions";

export default function AnularBoton({ id }: { id: string }) {
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function anular() {
    setError(null);
    start(async () => {
      const r = await anularVenta(id);
      if (!r.ok) setError(r.error ?? "No se pudo anular.");
    });
  }

  if (!confirmar) {
    return (
      <button
        onClick={() => setConfirmar(true)}
        className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-pink-600 ring-1 ring-pink-500/30 transition-colors hover:bg-pink-500/10"
      >
        <Ban className="h-4 w-4" /> Anular venta
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm text-ink-soft">¿Anular esta venta y devolver el stock?</span>
      <button
        onClick={anular}
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-500 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Sí, anular
      </button>
      <button onClick={() => setConfirmar(false)} disabled={pending} className="rounded-lg px-3 py-2 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2">
        Cancelar
      </button>
      {error && <span className="text-sm text-pink-600">{error}</span>}
    </div>
  );
}
