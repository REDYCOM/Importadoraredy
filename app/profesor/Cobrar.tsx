"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Banknote, Check, ChevronLeft, ChevronRight, Loader2, QrCode, Trash2 } from "lucide-react";
import { bs } from "@/lib/format";
import { EstadoBadge } from "./Resumen";
import {
  abonoProfesor,
  cobroDe,
  entregaProfesor,
  iniciarCobro,
  listaCurso,
  materialProfesor,
  observacionProfesor,
  quitarAbonoProfesor,
} from "./actions";
import type { ColegioAsignado, CobroProfesor, FilaEstado } from "./tipos";

interface Props {
  colegio: ColegioAsignado;
  cursoInicial?: string;
  estudianteInicial?: string;
}

export default function Cobrar({ colegio, cursoInicial, estudianteInicial }: Props) {
  const [cursoId, setCursoId] = useState(cursoInicial ?? "");
  const [lista, setLista] = useState<FilaEstado[]>([]);
  const [idx, setIdx] = useState(0);
  const [cobro, setCobro] = useState<CobroProfesor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const primeraCarga = useRef(true);

  // El curso entero se trae de una vez: moverse con ← → no vuelve al servidor
  // salvo para leer el detalle del estudiante que se muestra.
  useEffect(() => {
    if (!cursoId) { setLista([]); setCobro(null); return; }
    start(async () => {
      const filas = await listaCurso(cursoId);
      setLista(filas);
      const inicial = primeraCarga.current && estudianteInicial
        ? Math.max(0, filas.findIndex((f) => f.estudiante_id === estudianteInicial))
        : 0;
      primeraCarga.current = false;
      setIdx(inicial);
    });
  }, [cursoId, estudianteInicial]);

  const actual = lista[idx];

  const cargarCobro = useCallback((estudianteId: string) => {
    setError(null);
    start(async () => {
      try {
        setCobro(await cobroDe(estudianteId));
      } catch {
        setError("No se pudo cargar el cobro.");
      }
    });
  }, []);

  // Depende del id, no del objeto: al refrescar la lista tras cobrar, la fila
  // es un objeto nuevo y volvería a pedir el detalle que se acaba de traer.
  const actualId = actual?.estudiante_id;
  useEffect(() => {
    if (actualId) cargarCobro(actualId);
    else setCobro(null);
  }, [actualId, cargarCobro]);

  /** Reaplica el estado del estudiante en la lista para que el resumen no quede viejo. */
  function refrescar(c: CobroProfesor) {
    setCobro(c);
    setLista((prev) =>
      prev.map((f, i) =>
        i !== idx
          ? f
          : {
              ...f,
              total: c.total,
              pagado: c.pagado,
              saldo: c.saldo,
              armado: c.armado,
              entregado: c.entregado,
              observacion: c.observacion,
              materiales_incluidos: c.items.filter((x) => x.incluido).length,
              materiales_total: c.items.length,
              estado: !c.registrado
                ? "no_registrado"
                : c.total <= 0 || c.pagado <= 0
                  ? "sin_pago"
                  : c.pagado >= c.total
                    ? "pagado"
                    : "parcial",
            },
      ),
    );
  }

  function accion(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) { setError(r.error ?? "No se pudo completar."); return; }
      if (actual) refrescar(await cobroDe(actual.estudiante_id));
    });
  }

  if (colegio.cursos.length === 0) {
    return (
      <p className="rounded-card bg-paper px-4 py-8 text-center text-sm text-muted ring-1 ring-line">
        Este colegio aún no tiene cursos cargados.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {/* Curso + navegación entre estudiantes */}
      <div className="rounded-card bg-paper p-4 ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={cursoId}
            onChange={(e) => setCursoId(e.target.value)}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500"
          >
            <option value="">Elige un curso…</option>
            {colegio.cursos.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}{c.nivel ? ` · ${c.nivel}` : ""} ({c.estudiantes})</option>
            ))}
          </select>

          {lista.length > 0 && (
            <div className="flex flex-1 items-center gap-2">
              <button
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                disabled={idx <= 0 || pending}
                aria-label="Anterior"
                className="rounded-lg p-2 text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <select
                value={actual?.estudiante_id ?? ""}
                onChange={(e) => setIdx(lista.findIndex((f) => f.estudiante_id === e.target.value))}
                className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500"
              >
                {lista.map((f) => (
                  <option key={f.estudiante_id} value={f.estudiante_id}>{f.estudiante}</option>
                ))}
              </select>
              <button
                onClick={() => setIdx((i) => Math.min(lista.length - 1, i + 1))}
                disabled={idx >= lista.length - 1 || pending}
                aria-label="Siguiente"
                className="rounded-lg p-2 text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <span className="tabular shrink-0 text-sm text-muted">{idx + 1}/{lista.length}</span>
              {actual && <EstadoBadge estado={actual.estado} />}
              {pending && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
            </div>
          )}
        </div>
      </div>

      {error && <p className="rounded-lg bg-pink-500/5 px-3 py-2 text-sm text-pink-700 ring-1 ring-pink-500/20">{error}</p>}

      {!cursoId ? (
        <p className="rounded-card bg-paper px-4 py-10 text-center text-sm text-muted ring-1 ring-line">
          Elige un curso para empezar a cobrar.
        </p>
      ) : lista.length === 0 ? (
        <p className="rounded-card bg-paper px-4 py-10 text-center text-sm text-muted ring-1 ring-line">
          Este curso no tiene estudiantes.
        </p>
      ) : cobro && actual ? (
        <FichaCobro
          cobro={cobro}
          estudianteId={actual.estudiante_id}
          curso={actual.curso}
          pending={pending}
          onAccion={accion}
          onIniciar={() =>
            start(async () => {
              refrescar(await iniciarCobro(actual.estudiante_id));
            })
          }
        />
      ) : null}
    </div>
  );
}

function FichaCobro({
  cobro,
  estudianteId,
  curso,
  pending,
  onAccion,
  onIniciar,
}: {
  cobro: CobroProfesor;
  estudianteId: string;
  curso: string;
  pending: boolean;
  onAccion: (fn: () => Promise<{ ok: boolean; error?: string }>) => void;
  onIniciar: () => void;
}) {
  const [monto, setMonto] = useState("");
  const [obs, setObs] = useState(cobro.observacion);
  const [obsGuardada, setObsGuardada] = useState(false);

  useEffect(() => { setObs(cobro.observacion); setObsGuardada(false); setMonto(""); }, [cobro.ekId, cobro.observacion]);

  const num = (v: string) => Number((v || "").replace(",", ".")) || 0;
  const cobrar = (m: number, metodo: string) =>
    onAccion(() => abonoProfesor(estudianteId, cobro.ekId, m, metodo));

  return (
    <div className="space-y-4">
      {/* Cabecera del estudiante */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">{cobro.estudiante}</h2>
            <p className="mt-0.5 text-sm text-muted">
              {curso} · {cobro.kitNombre ?? "sin kit asignado"} ·{" "}
              {cobro.items.filter((i) => i.incluido).length}/{cobro.items.length} materiales
            </p>
          </div>
          {cobro.registrado && (
            <div className="flex items-center gap-2">
              <span
                title="Lo marca el administrador cuando arma el kit en bodega"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ${
                  cobro.armado ? "bg-stock-ok/10 text-stock-ok ring-stock-ok/30" : "bg-surface-2 text-muted ring-line"
                }`}
              >
                {cobro.armado ? <Check className="h-3.5 w-3.5" /> : null}
                {cobro.armado ? "Kit armado" : "Sin armar"}
              </span>
              <Marcador
                activo={cobro.entregado}
                label="Kit entregado"
                onClick={() => onAccion(() => entregaProfesor(estudianteId, cobro.ekId, !cobro.entregado))}
                disabled={pending}
              />
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Cifra titulo="A cobrar" valor={cobro.total} />
          <Cifra titulo="Pagado" valor={cobro.pagado} tono="ok" />
          <Cifra titulo="Saldo" valor={cobro.saldo} tono={cobro.saldo > 0 ? "alerta" : "ok"} />
        </div>
      </div>

      {!cobro.registrado ? (
        <div className="rounded-card bg-paper p-5 text-center ring-1 ring-line">
          <p className="text-sm text-muted">
            Este estudiante todavía no tiene cobro abierto. Abajo están los materiales que le tocan
            según el kit de su curso.
          </p>
          <button
            onClick={onIniciar}
            disabled={pending || cobro.items.length === 0}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Iniciar cobro
          </button>
          {cobro.items.length === 0 && (
            <p className="mt-2 text-xs text-pink-600">Su curso no tiene un kit asignado.</p>
          )}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* Cobro */}
        {cobro.registrado && (
          <div className="rounded-card bg-paper p-5 ring-1 ring-line">
            <h3 className="mb-3 text-sm font-semibold text-ink">Registrar pago</h3>

            {cobro.saldo > 0 && (
              <div className="mb-3 grid gap-2 sm:grid-cols-2">
                <button
                  onClick={() => cobrar(cobro.saldo, "efectivo")}
                  disabled={pending}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-800 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  <Banknote className="h-4 w-4" /> Todo en efectivo · {bs(cobro.saldo)}
                </button>
                <button
                  onClick={() => cobrar(cobro.saldo, "qr")}
                  disabled={pending}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-3 text-sm font-semibold text-brand-950 hover:bg-cyan-300 disabled:opacity-60"
                >
                  <QrCode className="h-4 w-4" /> Todo por QR · {bs(cobro.saldo)}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                placeholder="Pago parcial"
                className="tabular min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2.5 text-base outline-none focus-visible:border-cyan-500"
              />
              <button
                onClick={() => cobrar(num(monto), "efectivo")}
                disabled={pending || num(monto) <= 0}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-50"
              >
                <Banknote className="h-4 w-4" /> Efectivo
              </button>
              <button
                onClick={() => cobrar(num(monto), "qr")}
                disabled={pending || num(monto) <= 0}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-50"
              >
                <QrCode className="h-4 w-4" /> QR
              </button>
            </div>

            {cobro.pagos.length > 0 && (
              <ul className="mt-4 space-y-1.5 border-t border-line pt-3">
                {cobro.pagos.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-muted">
                      {new Date(p.creado_en).toLocaleDateString("es-BO")} · {p.metodo === "qr" ? "QR" : "Efectivo"}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular font-medium text-ink">{bs(p.monto)}</span>
                      <button
                        onClick={() => onAccion(() => quitarAbonoProfesor(estudianteId, p.id))}
                        disabled={pending}
                        aria-label="Quitar pago"
                        className="text-muted hover:text-pink-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 border-t border-line pt-3">
              <label className="mb-1.5 block text-sm font-medium text-ink-soft">Observaciones</label>
              <textarea
                value={obs}
                onChange={(e) => { setObs(e.target.value); setObsGuardada(false); }}
                rows={2}
                placeholder="Ej. le falta el cuaderno, paga el viernes…"
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus-visible:border-cyan-500"
              />
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={() =>
                    onAccion(async () => {
                      const r = await observacionProfesor(estudianteId, cobro.ekId, obs);
                      setObsGuardada(true);
                      return r;
                    })
                  }
                  disabled={pending || obs === cobro.observacion}
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-50"
                >
                  Guardar nota
                </button>
                {obsGuardada && (
                  <span className="inline-flex items-center gap-1 text-sm text-stock-ok">
                    <Check className="h-4 w-4" /> Guardada
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Materiales */}
        <div className="rounded-card bg-paper p-5 ring-1 ring-line">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">Materiales</h3>
            <span className="tabular text-sm text-muted">{bs(cobro.total)}</span>
          </div>
          {cobro.congelado && (
            <p className="mb-2 rounded-lg bg-surface-2/60 px-3 py-2 text-xs text-muted">
              El total quedó fijo al completarse el pago; ya no se puede cambiar la lista.
            </p>
          )}
          {cobro.items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Sin materiales.</p>
          ) : (
            <ul className="space-y-1">
              {cobro.items.map((i) => (
                <li key={i.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 ${
                      i.incluido ? "bg-stock-ok/5" : "opacity-60"
                    } ${cobro.registrado && !cobro.congelado ? "hover:bg-surface-2" : "cursor-default"}`}
                  >
                    <input
                      type="checkbox"
                      checked={i.incluido}
                      disabled={!cobro.registrado || cobro.congelado || pending}
                      onChange={(e) => onAccion(() => materialProfesor(estudianteId, i.id, e.target.checked))}
                      className="mt-0.5 h-4 w-4 accent-cyan-500"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-ink">{i.nombre}</span>
                      <span className="tabular text-xs text-muted">
                        x{i.cantidad} · {bs(i.precio)} = {bs(i.precio * i.cantidad)}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Cifra({ titulo, valor, tono }: { titulo: string; valor: number; tono?: "ok" | "alerta" }) {
  const color = tono === "ok" ? "text-stock-ok" : tono === "alerta" ? "text-pink-600" : "text-ink";
  return (
    <div className="rounded-xl bg-surface-2/40 p-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted">{titulo}</div>
      <div className={`tabular mt-0.5 text-xl font-semibold ${color}`}>{bs(valor)}</div>
    </div>
  );
}

function Marcador({ activo, label, onClick, disabled }: { activo: boolean; label: string; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 disabled:opacity-50 ${
        activo ? "bg-stock-ok/10 text-stock-ok ring-stock-ok/30" : "bg-surface-2 text-muted ring-line"
      }`}
    >
      {activo && <Check className="h-3.5 w-3.5" />} {label}
    </button>
  );
}
