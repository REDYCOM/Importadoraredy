"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, QrCode, Trash2, Upload } from "lucide-react";
import { quitarQRPago, subirQRPago } from "./actions";

export default function QRUploader({ url }: { url: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  async function onArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setSubiendo(true);
    const fd = new FormData();
    fd.append("archivo", file);
    const r = await subirQRPago(fd);
    setSubiendo(false);
    if (r.ok) router.refresh();
    else setError(r.error ?? "No se pudo subir el QR.");
  }

  function quitar() {
    start(async () => {
      await quitarQRPago();
      router.refresh();
    });
  }

  return (
    <div className="mt-6 rounded-card bg-paper p-5 ring-1 ring-line sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <QrCode className="h-4 w-4" /> QR de pago
      </h2>
      <p className="mt-1 text-xs text-muted">
        Sube tu QR fijo (banco / QR Simple). Se muestra en el POS cuando el vendedor cobra por QR.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div className="grid h-40 w-40 place-items-center overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="QR de pago" className="h-full w-full object-contain" />
          ) : (
            <QrCode className="h-10 w-10 text-muted/40" />
          )}
        </div>
        <div className="space-y-2">
          <input ref={inputRef} type="file" accept="image/*" onChange={onArchivo} className="hidden" />
          <button
            onClick={() => inputRef.current?.click()}
            disabled={subiendo}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
          >
            {subiendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {url ? "Reemplazar QR" : "Subir QR"}
          </button>
          {url && (
            <button
              onClick={quitar}
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-pink-600 ring-1 ring-pink-500/30 hover:bg-pink-500/10 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" /> Quitar
            </button>
          )}
          {error && <p className="text-sm text-pink-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
