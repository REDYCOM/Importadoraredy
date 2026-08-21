"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { alternarBanner, eliminarBanner } from "./actions";
import type { BannerAdmin } from "@/lib/admin";

const FMT = new Intl.DateTimeFormat("es-BO", { day: "2-digit", month: "short" });

export default function BannerFila({ b }: { b: BannerAdmin }) {
  const router = useRouter();
  const [activo, setActivo] = useState(b.activo);
  const [confirmar, setConfirmar] = useState(false);
  const [pending, start] = useTransition();

  function toggle() {
    const nuevo = !activo;
    setActivo(nuevo);
    start(async () => {
      const r = await alternarBanner(b.id, nuevo);
      if (!r.ok) setActivo(!nuevo);
      else router.refresh();
    });
  }
  function eliminar() {
    start(async () => {
      const r = await eliminarBanner(b.id);
      if (r.ok) router.refresh();
    });
  }

  const rango = b.desde || b.hasta
    ? `${b.desde ? FMT.format(new Date(b.desde)) : "…"} → ${b.hasta ? FMT.format(new Date(b.hasta)) : "…"}`
    : null;

  return (
    <div className="flex flex-wrap items-center gap-3 p-3">
      <div className="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-lg ring-1 ring-line" style={{ background: b.color || "#0B1B4D" }}>
        {b.imagen_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.imagen_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="px-1 text-[9px] font-semibold uppercase text-white/80">{b.eyebrow || "promo"}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium text-ink">{b.titulo}</div>
        <div className="text-xs text-muted">
          orden {b.orden}{rango ? ` · ${rango}` : ""}
        </div>
      </div>

      <button onClick={toggle} disabled={pending} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 disabled:opacity-50 ${activo ? "bg-stock-ok/10 text-stock-ok ring-stock-ok/30" : "bg-surface-2 text-muted ring-line"}`}>
        {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {activo ? "Activo" : "Inactivo"}
      </button>
      <Link href={`/admin/promociones/${b.id}`} className="rounded-lg p-2 text-brand-800 ring-1 ring-line hover:bg-surface-2" aria-label="Editar">
        <Pencil className="h-4 w-4" />
      </Link>
      {confirmar ? (
        <span className="flex items-center gap-1.5">
          <button onClick={eliminar} disabled={pending} className="rounded-lg bg-pink-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-pink-500">Eliminar</button>
          <button onClick={() => setConfirmar(false)} className="rounded-lg px-2 py-1.5 text-sm text-muted ring-1 ring-line">No</button>
        </span>
      ) : (
        <button onClick={() => setConfirmar(true)} className="rounded-lg p-2 text-muted ring-1 ring-line hover:bg-pink-500/10 hover:text-pink-600" aria-label="Eliminar">
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
