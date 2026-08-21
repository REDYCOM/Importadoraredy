"use client";

import { useState, useTransition } from "react";
import { Download, Loader2, ShieldCheck } from "lucide-react";
import { generarBackup } from "./actions";

export default function BackupCard() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  function descargar() {
    setError(null);
    setOk(false);
    start(async () => {
      const r = await generarBackup();
      if (!r.ok) {
        setError(r.error ?? "No se pudo generar el respaldo.");
        return;
      }
      const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `respaldo-importadora-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setOk(true);
    });
  }

  return (
    <div className="mt-6 rounded-card bg-paper p-5 ring-1 ring-line sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <ShieldCheck className="h-4 w-4" /> Respaldo de seguridad
      </h2>
      <p className="mt-1 text-xs text-muted">
        Descarga una copia de todos tus datos (productos, inventario, ventas, importaciones, etc.) en un
        archivo. Guárdalo en un lugar seguro. Hazlo cada cierto tiempo.
      </p>
      <button
        onClick={descargar}
        disabled={pending}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {pending ? "Generando…" : "Descargar respaldo"}
      </button>
      {ok && <p className="mt-2 text-sm font-medium text-stock-ok">Respaldo descargado. ✔</p>}
      {error && <p className="mt-2 text-sm text-pink-600">{error}</p>}
    </div>
  );
}
