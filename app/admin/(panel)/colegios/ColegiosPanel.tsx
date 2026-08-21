"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, GraduationCap, Loader2, Plus, Trash2 } from "lucide-react";
import { crearColegio, eliminarColegio } from "./actions";
import type { ColegioResumen } from "@/lib/kits";

export default function ColegiosPanel({ inicial }: { inicial: ColegioResumen[] }) {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function crear() {
    setError(null);
    start(async () => {
      const r = await crearColegio(nombre);
      if (r.ok) { setNombre(""); router.refresh(); } else setError(r.error ?? "Error");
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-3 text-sm font-semibold text-ink">Nuevo colegio</h2>
        <div className="flex flex-wrap gap-2">
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === "Enter" && crear()} placeholder="Nombre del colegio" className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus-visible:border-cyan-500 sm:max-w-md" />
          <button onClick={crear} disabled={pending || !nombre.trim()} className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Agregar
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-pink-600">{error}</p>}
      </div>

      {inicial.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-12 text-center text-muted ring-1 ring-line">Aún no hay colegios.</div>
      ) : (
        <div className="divide-y divide-line/60 overflow-hidden rounded-card bg-paper ring-1 ring-line">
          {inicial.map((c) => <ColegioFila key={c.id} c={c} />)}
        </div>
      )}
    </div>
  );
}

function ColegioFila({ c }: { c: ColegioResumen }) {
  const router = useRouter();
  const [confirmar, setConfirmar] = useState(false);
  const [pending, start] = useTransition();
  function eliminar() { start(async () => { const r = await eliminarColegio(c.id); if (r.ok) router.refresh(); }); }
  return (
    <div className="flex items-center gap-3 p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-400/15 text-cyan-600"><GraduationCap className="h-5 w-5" /></span>
      <Link href={`/admin/colegios/${c.id}`} className="min-w-0 flex-1">
        <div className="truncate font-medium text-ink hover:text-brand-800">{c.nombre}</div>
        <div className="text-xs text-muted">{c.num_cursos} curso{c.num_cursos === 1 ? "" : "s"}</div>
      </Link>
      <Link href={`/admin/colegios/${c.id}`} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-800 ring-1 ring-line hover:bg-surface-2">Abrir <ArrowRight className="h-3.5 w-3.5" /></Link>
      {confirmar ? (
        <span className="flex items-center gap-1.5">
          <button onClick={eliminar} disabled={pending} className="rounded-lg bg-pink-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-pink-500">Eliminar</button>
          <button onClick={() => setConfirmar(false)} className="rounded-lg px-2 py-1.5 text-sm text-muted ring-1 ring-line">No</button>
        </span>
      ) : (
        <button onClick={() => setConfirmar(true)} className="rounded-lg p-2 text-muted ring-1 ring-line hover:bg-pink-500/10 hover:text-pink-600" aria-label="Eliminar"><Trash2 className="h-4 w-4" /></button>
      )}
    </div>
  );
}
