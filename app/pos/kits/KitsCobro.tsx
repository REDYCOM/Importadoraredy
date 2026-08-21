"use client";

import { useState, useTransition } from "react";
import { Banknote, Check, ChevronRight, Loader2, QrCode, Trash2, Users } from "lucide-react";
import { bs } from "@/lib/format";
import {
  estudiantesCurso,
  getCobro,
  registrarAbono,
  eliminarAbono,
  toggleMaterial,
  marcarEstado,
  type Cobro,
  type ColegioPos,
  type CursoPos,
  type EstudianteEstado,
} from "./actions";

const FMT = new Intl.DateTimeFormat("es-BO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function KitsCobro({ colegios }: { colegios: ColegioPos[] }) {
  const [colegio, setColegio] = useState<ColegioPos | null>(null);
  const [curso, setCurso] = useState<CursoPos | null>(null);
  const [estudiantes, setEstudiantes] = useState<EstudianteEstado[]>([]);
  const [cobro, setCobro] = useState<Cobro | null>(null);
  const [cargando, setCargando] = useState(false);
  const [pending, start] = useTransition();

  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState<"efectivo" | "qr">("efectivo");
  const [error, setError] = useState<string | null>(null);

  async function abrirCurso(c: CursoPos) {
    setCurso(c); setEstudiantes([]); setCobro(null); setCargando(true);
    setEstudiantes(await estudiantesCurso(c.id));
    setCargando(false);
  }
  async function abrirEstudiante(id: string) {
    setCargando(true);
    setCobro(await getCobro(id));
    setCargando(false);
  }

  function volver(nivel: "colegios" | "cursos" | "estudiantes") {
    if (nivel === "colegios") { setColegio(null); setCurso(null); setCobro(null); }
    if (nivel === "cursos") { setCurso(null); setCobro(null); }
    if (nivel === "estudiantes") setCobro(null);
  }

  // Acciones sobre el cobro (recargan)
  function accion(fn: () => Promise<unknown>) {
    start(async () => { await fn(); if (cobro) setCobro(await getCobro(estudianteActual)); });
  }
  const [estudianteActual, setEstudianteActual] = useState("");

  async function seleccionarEstudiante(id: string) {
    setEstudianteActual(id);
    await abrirEstudiante(id);
  }
  function abono() {
    const m = Number(monto.replace(",", "."));
    if (!cobro || !(m > 0)) return;
    setError(null);
    start(async () => {
      const r = await registrarAbono(cobro.ekId, m, metodo);
      if (r.ok) setMonto("");
      else setError(r.error ?? "No se pudo registrar el abono.");
      setCobro(await getCobro(estudianteActual));
    });
  }
  function cambiarEntregado() {
    if (!cobro) return;
    setError(null);
    start(async () => {
      const r = await marcarEstado(cobro.ekId, "entregado", !cobro.entregado);
      if (!r.ok) setError(r.error ?? "No se pudo cambiar el estado.");
      setCobro(await getCobro(estudianteActual));
    });
  }

  // Migas
  const migas = (
    <div className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted">
      <button onClick={() => volver("colegios")} className="hover:text-brand-800">Colegios</button>
      {colegio && <><ChevronRight className="h-3.5 w-3.5" /><button onClick={() => volver("cursos")} className="hover:text-brand-800">{colegio.nombre}</button></>}
      {curso && <><ChevronRight className="h-3.5 w-3.5" /><button onClick={() => volver("estudiantes")} className="hover:text-brand-800">{curso.nombre}</button></>}
      {cobro && <><ChevronRight className="h-3.5 w-3.5" /><span className="font-medium text-ink">{cobro.estudiante}</span></>}
    </div>
  );

  return (
    <div>
      {migas}

      {/* 1. Colegios */}
      {!colegio && (
        colegios.length === 0 ? (
          <Vacio texto="No hay colegios configurados. Pídele al administrador que los cree." />
        ) : (
          <Grid>{colegios.map((c) => <Chip key={c.id} onClick={() => setColegio(c)} titulo={c.nombre} sub={`${c.cursos.length} curso(s)`} />)}</Grid>
        )
      )}

      {/* 2. Cursos */}
      {colegio && !curso && (
        colegio.cursos.length === 0 ? <Vacio texto="Este colegio no tiene cursos." /> :
        <Grid>{colegio.cursos.map((c) => <Chip key={c.id} onClick={() => abrirCurso(c)} titulo={c.nombre} sub={c.nivel ?? ""} />)}</Grid>
      )}

      {/* 3. Estudiantes */}
      {curso && !cobro && (
        cargando ? <Cargando /> :
        estudiantes.length === 0 ? <Vacio texto="Este curso no tiene estudiantes." /> :
        <div className="divide-y divide-line/60 overflow-hidden rounded-card bg-paper ring-1 ring-line">
          {estudiantes.map((e) => (
            <button key={e.id} onClick={() => seleccionarEstudiante(e.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2/50">
              <span className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-muted" />
                <span className="font-medium text-ink">{e.nombre}</span>
              </span>
              <span className="text-sm">
                {e.entregado ? <span className="text-stock-ok">entregado</span>
                  : !e.iniciado ? <span className="text-muted">sin iniciar</span>
                  : e.saldo > 0 ? <span className="text-pink-600">saldo {bs(e.saldo)}</span>
                  : <span className="text-stock-ok">pagado</span>}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* 4. Cobro del estudiante */}
      {cobro && (
        cargando ? <Cargando /> :
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          {/* Materiales */}
          <div className="rounded-card bg-paper p-5 ring-1 ring-line">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Kit: {cobro.kitNombre ?? "sin kit"}</h2>
              {cobro.congelado && <span className="rounded bg-surface-2 px-2 py-0.5 text-xs text-muted">precio fijado</span>}
            </div>
            {cobro.items.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Este curso no tiene un kit asignado, o el kit no tiene materiales.</p>
            ) : (
              <div className="space-y-1.5">
                {cobro.items.map((it) => (
                  <label key={it.id} className={`flex items-center gap-3 rounded-lg px-2 py-2 ${it.incluido ? "" : "opacity-50"} ${cobro.congelado ? "" : "hover:bg-surface-2/50"}`}>
                    <input type="checkbox" checked={it.incluido} disabled={cobro.congelado || pending} onChange={(e) => accion(() => toggleMaterial(it.id, e.target.checked))} className="h-4 w-4 accent-cyan-500" />
                    <span className="min-w-0 flex-1 truncate text-sm text-ink">{it.nombre}</span>
                    <span className="text-xs text-muted">{it.cantidad} × {bs(it.precio)}</span>
                    <span className="tabular w-20 text-right text-sm font-medium text-ink">{bs(it.precio * it.cantidad)}</span>
                  </label>
                ))}
              </div>
            )}
            {/* Estados */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <EstadoBtn activo={cobro.armado} label="Armado" onClick={() => accion(() => marcarEstado(cobro.ekId, "armado", !cobro.armado))} disabled={pending} />
              <EstadoBtn activo={cobro.entregado} label="Entregado" onClick={cambiarEntregado} disabled={pending} />
              {cobro.entregado && <span className="text-xs text-muted">Se descontó del stock y cuenta en la ganancia.</span>}
            </div>
            {error && <p className="mt-2 text-sm text-pink-600">{error}</p>}
          </div>

          {/* Totales + abonos */}
          <div className="rounded-card bg-paper p-5 ring-1 ring-line">
            <div className="space-y-1.5 border-b border-line pb-4">
              <Linea label="Total del kit" valor={bs(cobro.total)} />
              <Linea label="Pagado" valor={bs(cobro.pagado)} color="text-stock-ok" />
              <div className="flex items-center justify-between pt-1">
                <span className="font-medium text-ink">Saldo</span>
                <span className={`tabular text-2xl font-bold ${cobro.saldo > 0 ? "text-pink-600" : "text-stock-ok"}`}>{bs(cobro.saldo)}</span>
              </div>
            </div>

            {/* Registrar abono */}
            <div className="mt-4">
              <div className="mb-2 grid grid-cols-2 gap-2">
                <MetodoBtn activo={metodo === "efectivo"} onClick={() => setMetodo("efectivo")} icon={<Banknote className="h-4 w-4" />} label="Efectivo" />
                <MetodoBtn activo={metodo === "qr"} onClick={() => setMetodo("qr")} icon={<QrCode className="h-4 w-4" />} label="QR" />
              </div>
              <div className="flex gap-2">
                <input type="number" inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Monto del abono" className="tabular flex-1 rounded-lg border border-line bg-white px-3 py-2.5 text-base outline-none focus-visible:border-cyan-500" />
                <button onClick={abono} disabled={pending || !(Number(monto.replace(",", ".")) > 0)} className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-brand-950 hover:bg-cyan-300 disabled:opacity-50">
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Abonar
                </button>
              </div>
            </div>

            {/* Historial de abonos */}
            {cobro.pagos.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Abonos</p>
                <div className="space-y-1">
                  {cobro.pagos.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-muted">{FMT.format(new Date(p.creado_en))} · {p.metodo === "qr" ? "QR" : "Efectivo"}</span>
                      <span className="flex items-center gap-2">
                        <span className="tabular font-medium text-ink">{bs(p.monto)}</span>
                        <button onClick={() => accion(() => eliminarAbono(p.id))} disabled={pending} aria-label="Quitar" className="text-muted hover:text-pink-600"><Trash2 className="h-3.5 w-3.5" /></button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{children}</div>;
}
function Chip({ onClick, titulo, sub }: { onClick: () => void; titulo: string; sub: string }) {
  return (
    <button onClick={onClick} className="flex flex-col rounded-xl bg-paper p-4 text-left ring-1 ring-line transition-all hover:-translate-y-0.5 hover:shadow-card">
      <span className="font-semibold text-ink">{titulo}</span>
      {sub && <span className="mt-0.5 text-xs text-muted">{sub}</span>}
    </button>
  );
}
function Vacio({ texto }: { texto: string }) {
  return <div className="rounded-card bg-paper px-6 py-12 text-center text-sm text-muted ring-1 ring-line">{texto}</div>;
}
function Cargando() {
  return <div className="grid place-items-center py-12 text-muted"><Loader2 className="h-6 w-6 animate-spin" /></div>;
}
function Linea({ label, valor, color }: { label: string; valor: string; color?: string }) {
  return <div className="flex items-center justify-between text-sm"><span className="text-muted">{label}</span><span className={`tabular ${color ?? "text-ink-soft"}`}>{valor}</span></div>;
}
function EstadoBtn({ activo, label, onClick, disabled }: { activo: boolean; label: string; onClick: () => void; disabled: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 disabled:opacity-50 ${activo ? "bg-stock-ok/10 text-stock-ok ring-stock-ok/30" : "bg-surface-2 text-muted ring-line"}`}>
      {activo && <Check className="h-3.5 w-3.5" />} {label}
    </button>
  );
}
function MetodoBtn({ activo, onClick, icon, label }: { activo: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return <button onClick={onClick} className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${activo ? "bg-brand-800 text-white" : "bg-white text-ink-soft ring-1 ring-line hover:bg-surface-2"}`}>{icon} {label}</button>;
}
