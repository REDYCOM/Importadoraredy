"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { bs } from "@/lib/format";
import { alternarKit, eliminarKit } from "./actions";
import type { KitResumen } from "@/lib/kits";

export default function KitFila({ k }: { k: KitResumen }) {
  const router = useRouter();
  const [activo, setActivo] = useState(k.activo);
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function toggle() {
    const nuevo = !activo;
    setActivo(nuevo);
    start(async () => { const r = await alternarKit(k.id, nuevo); if (!r.ok) setActivo(!nuevo); else router.refresh(); });
  }
  function eliminar() {
    setError(null);
    start(async () => { const r = await eliminarKit(k.id); if (r.ok) router.refresh(); else { setError(r.error ?? "Error"); setConfirmar(false); } });
  }

  return (
    <div className="py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium text-ink">{k.nombre}</div>
          <div className="text-xs text-muted">{k.grado ? `${k.grado} · ` : ""}{k.num_items} material{k.num_items === 1 ? "" : "es"} · ref {bs(k.precio)}</div>
        </div>
        <button onClick={toggle} disabled={pending} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 disabled:opacity-50 ${activo ? "bg-stock-ok/10 text-stock-ok ring-stock-ok/30" : "bg-surface-2 text-muted ring-line"}`}>
          {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{activo ? "Activo" : "Inactivo"}
        </button>
        <Link href={`/admin/kits/${k.id}`} className="rounded-lg p-2 text-brand-800 ring-1 ring-line hover:bg-surface-2" aria-label="Editar"><Pencil className="h-4 w-4" /></Link>
        {confirmar ? (
          <span className="flex items-center gap-1.5">
            <button onClick={eliminar} disabled={pending} className="rounded-lg bg-pink-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-pink-500">Eliminar</button>
            <button onClick={() => setConfirmar(false)} className="rounded-lg px-2 py-1.5 text-sm text-muted ring-1 ring-line">No</button>
          </span>
        ) : (
          <button onClick={() => setConfirmar(true)} className="rounded-lg p-2 text-muted ring-1 ring-line hover:bg-pink-500/10 hover:text-pink-600" aria-label="Eliminar"><Trash2 className="h-4 w-4" /></button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-pink-600">{error}</p>}
    </div>
  );
}
