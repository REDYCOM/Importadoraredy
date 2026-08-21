"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Trash2, UserPlus } from "lucide-react";
import { actualizarCurso, agregarEstudiantes, eliminarEstudiante } from "../../actions";
import type { EstudianteRow } from "@/lib/kits";

export default function CursoDetalle({
  cursoId,
  kitId,
  kits,
  estudiantes,
}: {
  cursoId: string;
  kitId: string | null;
  kits: { id: string; nombre: string }[];
  estudiantes: EstudianteRow[];
}) {
  const router = useRouter();
  const [kit, setKit] = useState(kitId ?? "");
  const [guardadoKit, setGuardadoKit] = useState(false);
  const [texto, setTexto] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function cambiarKit(v: string) {
    setKit(v);
    setGuardadoKit(false);
    start(async () => {
      const r = await actualizarCurso(cursoId, { kit_id: v || null });
      if (r.ok) { setGuardadoKit(true); router.refresh(); }
    });
  }
  function agregar() {
    setError(null); setMsg(null);
    start(async () => {
      const r = await agregarEstudiantes(cursoId, texto);
      if (r.ok) { setMsg(`${r.agregados} estudiante(s) agregado(s).`); setTexto(""); router.refresh(); }
      else setError(r.error ?? "Error");
    });
  }

  return (
    <div className="space-y-5">
      {/* Kit del curso */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-3 text-sm font-semibold text-ink">Kit del curso</h2>
        <div className="flex flex-wrap items-center gap-3">
          <select value={kit} onChange={(e) => cambiarKit(e.target.value)} className="rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500 sm:min-w-72">
            <option value="">Sin kit asignado</option>
            {kits.map((k) => <option key={k.id} value={k.id}>{k.nombre}</option>)}
          </select>
          {guardadoKit && <span className="inline-flex items-center gap-1 text-sm text-stock-ok"><Check className="h-4 w-4" /> Guardado</span>}
        </div>
      </div>

      {/* Estudiantes */}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div className="rounded-card bg-paper p-5 ring-1 ring-line">
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-ink"><UserPlus className="h-4 w-4" /> Agregar estudiantes</h2>
          <p className="mb-3 text-xs text-muted">Uno por línea (pega la lista del curso).</p>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} placeholder={"Juan Pérez\nMaría López\n…"} className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus-visible:border-cyan-500" />
          <button onClick={agregar} disabled={pending || !texto.trim()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Agregar
          </button>
          {msg && <p className="mt-2 text-sm text-stock-ok">{msg}</p>}
          {error && <p className="mt-2 text-sm text-pink-600">{error}</p>}
        </div>

        <div className="rounded-card bg-paper p-5 ring-1 ring-line">
          <h2 className="mb-3 text-sm font-semibold text-ink">Estudiantes ({estudiantes.length})</h2>
          {estudiantes.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Aún no hay estudiantes.</p>
          ) : (
            <div className="max-h-[50vh] divide-y divide-line/60 overflow-auto">
              {estudiantes.map((e) => <EstudianteFila key={e.id} e={e} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EstudianteFila({ e }: { e: EstudianteRow }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  function eliminar() { start(async () => { const r = await eliminarEstudiante(e.id); if (r.ok) router.refresh(); }); }
  return (
    <div className="flex items-center justify-between gap-2 py-2">
      <span className="truncate text-sm text-ink">{e.nombre}</span>
      <button onClick={eliminar} disabled={pending} aria-label="Quitar" className="rounded p-1 text-muted hover:text-pink-600 disabled:opacity-50">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
      </button>
    </div>
  );
}
