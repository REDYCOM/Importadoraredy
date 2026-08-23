"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArchiveRestore, ArrowRight, FileSpreadsheet, Loader2, Plus, Trash2, Users } from "lucide-react";
import { crearCurso, eliminarCurso } from "../actions";
import type { CursoResumen } from "@/lib/kits";

export default function CursosPanel({
  colegioId,
  cursos,
  kits,
}: {
  colegioId: string;
  cursos: CursoResumen[];
  kits: { id: string; nombre: string }[];
}) {
  const router = useRouter();
  const [estado, action, pending] = useActionState(crearCurso, null);

  useEffect(() => {
    if (estado?.ok) router.refresh();
  }, [estado, router]);

  return (
    <div className="space-y-5">
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Nuevo curso</h2>
          <Link
            href={`/admin/colegios/${colegioId}/importar`}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-ink-soft ring-1 ring-line hover:bg-surface-2"
          >
            <FileSpreadsheet className="h-4 w-4" /> Importar lista del colegio
          </Link>
          <Link
            href={`/admin/colegios/${colegioId}/cierre`}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2"
          >
            <ArchiveRestore className="h-4 w-4" /> Cerrar gestión
          </Link>
        </div>
        <form action={action} className="grid gap-3 sm:grid-cols-[1fr_auto_1.4fr_auto]">
          <input type="hidden" name="colegio_id" value={colegioId} />
          <input name="nombre" required placeholder="Curso (ej. 1ro S.Azul)" className="rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus-visible:border-cyan-500" />
          <select name="nivel" defaultValue="" className="rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500">
            <option value="">Nivel…</option>
            <option value="Primaria">Primaria</option>
            <option value="Secundaria">Secundaria</option>
          </select>
          <select name="kit_id" defaultValue="" className="rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500">
            <option value="">Sin kit asignado…</option>
            {kits.map((k) => <option key={k.id} value={k.id}>{k.nombre}</option>)}
          </select>
          <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Agregar
          </button>
        </form>
        {estado?.error && <p className="mt-2 text-sm text-pink-600">{estado.error}</p>}
        {kits.length === 0 && <p className="mt-2 text-xs text-amber-600">No hay kits todavía. Crea kits en la sección “Kits” para asignarlos.</p>}
      </div>

      {cursos.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-12 text-center text-muted ring-1 ring-line">Aún no hay cursos en este colegio.</div>
      ) : (
        <div className="divide-y divide-line/60 overflow-hidden rounded-card bg-paper ring-1 ring-line">
          {cursos.map((c) => <CursoFila key={c.id} c={c} colegioId={colegioId} />)}
        </div>
      )}
    </div>
  );
}

function CursoFila({ c, colegioId }: { c: CursoResumen; colegioId: string }) {
  const router = useRouter();
  const [confirmar, setConfirmar] = useState(false);
  const [pending, start] = useTransition();
  function eliminar() { start(async () => { const r = await eliminarCurso(c.id, colegioId); if (r.ok) router.refresh(); }); }
  return (
    <div className="flex flex-wrap items-center gap-3 p-3">
      <Link href={`/admin/colegios/${colegioId}/${c.id}`} className="min-w-0 flex-1">
        <div className="truncate font-medium text-ink hover:text-brand-800">{c.nombre} {c.nivel && <span className="text-xs font-normal text-muted">· {c.nivel}</span>}</div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {c.num_estudiantes}</span>
          <span>· Kit: {c.kit_nombre ?? <span className="text-amber-600">sin asignar</span>}</span>
        </div>
      </Link>
      <Link href={`/admin/colegios/${colegioId}/${c.id}`} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-800 ring-1 ring-line hover:bg-surface-2">Abrir <ArrowRight className="h-3.5 w-3.5" /></Link>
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
