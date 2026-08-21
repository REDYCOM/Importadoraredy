"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownCircle, ArrowUpCircle, Check, Loader2, Lock, Wallet } from "lucide-react";
import { bs } from "@/lib/format";
import { abrirCajaPos, cerrarCajaPos, movimientoCajaPos, type CajaAbierta } from "../actions";

function n(v: string): number {
  const x = Number((v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : 0;
}
const FMT = new Intl.DateTimeFormat("es-BO", { hour: "2-digit", minute: "2-digit" });

export default function Caja({ caja }: { caja: CajaAbierta | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [cierre, setCierre] = useState<{ esperado: number; contado: number } | null>(null);

  // Abrir caja
  const [inicial, setInicial] = useState("");
  // Movimiento manual
  const [movTipo, setMovTipo] = useState<"entrada" | "salida">("salida");
  const [movMonto, setMovMonto] = useState("");
  const [movMotivo, setMovMotivo] = useState("");
  // Cierre
  const [contado, setContado] = useState("");

  function abrir() {
    setError(null);
    start(async () => {
      const r = await abrirCajaPos(n(inicial));
      if (r.ok) { setInicial(""); router.refresh(); } else setError(r.error ?? "Error");
    });
  }
  function agregarMov() {
    setError(null);
    start(async () => {
      const r = await movimientoCajaPos(movTipo, n(movMonto), movMotivo);
      if (r.ok) { setMovMonto(""); setMovMotivo(""); router.refresh(); } else setError(r.error ?? "Error");
    });
  }
  function cerrar() {
    if (!caja) return;
    setError(null);
    start(async () => {
      const r = await cerrarCajaPos(n(contado));
      if (r.ok) { setCierre({ esperado: caja.esperado, contado: n(contado) }); setContado(""); router.refresh(); }
      else setError(r.error ?? "Error");
    });
  }

  // Resultado del arqueo tras cerrar
  if (cierre) {
    const dif = cierre.contado - cierre.esperado;
    return (
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-stock-ok/15 text-stock-ok">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-semibold text-ink">Caja cerrada</h2>
        <div className="mt-4 space-y-1 rounded-card bg-paper p-5 text-left ring-1 ring-line">
          <Linea label="Efectivo esperado" valor={bs(cierre.esperado)} />
          <Linea label="Efectivo contado" valor={bs(cierre.contado)} />
          <div className="mt-1 border-t border-line pt-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-ink">Diferencia</span>
              <span className={`tabular text-lg font-bold ${dif === 0 ? "text-stock-ok" : dif > 0 ? "text-cyan-700" : "text-pink-600"}`}>
                {dif > 0 ? "+" : ""}{bs(dif)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              {dif === 0 ? "Cuadró exacto. 👌" : dif > 0 ? "Sobra efectivo." : "Falta efectivo."}
            </p>
          </div>
        </div>
        <button onClick={() => setCierre(null)} className="mt-5 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-brand-950 hover:bg-cyan-300">
          Abrir nueva caja
        </button>
      </div>
    );
  }

  // Sin caja abierta → abrir
  if (!caja) {
    return (
      <div className="mx-auto max-w-md">
        <div className="rounded-card bg-paper p-6 ring-1 ring-line">
          <div className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-cyan-400/15 text-cyan-600">
            <Wallet className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold text-ink">Abrir caja</h2>
          <p className="mt-1 text-sm text-muted">
            Debes abrir la caja para empezar a vender. Ingresa el efectivo con el que arrancas el turno (fondo).
          </p>
          <label className="mb-1.5 mt-4 block text-sm font-medium text-ink-soft">Fondo inicial (Bs)</label>
          <input
            type="number" inputMode="decimal" value={inicial} onChange={(e) => setInicial(e.target.value)} placeholder="0.00"
            className="tabular w-full rounded-xl border border-line bg-white px-4 py-3 text-lg outline-none focus-visible:border-cyan-500"
          />
          <button onClick={abrir} disabled={pending} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3.5 text-base font-semibold text-brand-950 hover:bg-cyan-300 disabled:opacity-50">
            {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Wallet className="h-5 w-5" />} Abrir caja
          </button>
          {error && <p className="mt-2 text-center text-sm text-pink-600">{error}</p>}
        </div>
      </div>
    );
  }

  // Caja abierta
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Kpi label="Fondo inicial" valor={bs(caja.monto_inicial)} />
          <Kpi label="Entradas" valor={bs(caja.entradas)} color="text-stock-ok" />
          <Kpi label="Salidas" valor={bs(caja.salidas)} color="text-pink-600" />
          <Kpi label="Efectivo esperado" valor={bs(caja.esperado)} destacado />
        </div>

        {/* Movimiento manual */}
        <div className="rounded-card bg-paper p-4 ring-1 ring-line">
          <h3 className="mb-3 text-sm font-semibold text-ink">Registrar movimiento</h3>
          <div className="mb-2 grid grid-cols-2 gap-2">
            <button onClick={() => setMovTipo("entrada")} className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium ${movTipo === "entrada" ? "bg-stock-ok/15 text-stock-ok ring-1 ring-stock-ok/30" : "ring-1 ring-line text-muted"}`}>
              <ArrowDownCircle className="h-4 w-4" /> Entrada
            </button>
            <button onClick={() => setMovTipo("salida")} className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium ${movTipo === "salida" ? "bg-pink-500/10 text-pink-600 ring-1 ring-pink-500/30" : "ring-1 ring-line text-muted"}`}>
              <ArrowUpCircle className="h-4 w-4" /> Salida
            </button>
          </div>
          <div className="flex gap-2">
            <input type="number" inputMode="decimal" value={movMonto} onChange={(e) => setMovMonto(e.target.value)} placeholder="Monto Bs" className="tabular w-28 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus-visible:border-cyan-500" />
            <input value={movMotivo} onChange={(e) => setMovMotivo(e.target.value)} placeholder="Motivo (ej. retiro, gasto)" className="flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus-visible:border-cyan-500" />
            <button onClick={agregarMov} disabled={pending || !(n(movMonto) > 0)} className="rounded-lg bg-brand-800 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">Agregar</button>
          </div>
        </div>

        {/* Cerrar */}
        <div className="rounded-card bg-paper p-4 ring-1 ring-line">
          <h3 className="mb-1 text-sm font-semibold text-ink">Cerrar caja (arqueo)</h3>
          <p className="mb-3 text-xs text-muted">Cuenta el efectivo físico e ingrésalo para ver la diferencia.</p>
          <div className="flex items-center gap-3">
            <input type="number" inputMode="decimal" value={contado} onChange={(e) => setContado(e.target.value)} placeholder="Efectivo contado Bs" className="tabular flex-1 rounded-lg border border-line bg-white px-3 py-2.5 text-base outline-none focus-visible:border-cyan-500" />
            <div className="text-right text-xs text-muted">
              Diferencia
              <div className={`tabular text-base font-bold ${n(contado) - caja.esperado === 0 ? "text-ink" : n(contado) - caja.esperado > 0 ? "text-cyan-700" : "text-pink-600"}`}>
                {contado ? bs(n(contado) - caja.esperado) : "—"}
              </div>
            </div>
          </div>
          <button onClick={cerrar} disabled={pending || !contado} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white hover:bg-pink-500 disabled:opacity-50">
            {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-5 w-5" />} Cerrar caja
          </button>
        </div>
        {error && <p className="text-center text-sm text-pink-600">{error}</p>}
      </div>

      {/* Movimientos */}
      <div className="rounded-card bg-paper p-4 ring-1 ring-line">
        <h3 className="mb-3 text-sm font-semibold text-ink">Movimientos del turno</h3>
        {caja.movimientos.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">Sin movimientos todavía.</p>
        ) : (
          <div className="max-h-[60vh] divide-y divide-line/60 overflow-auto">
            {caja.movimientos.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-2">
                  {m.tipo === "entrada" ? <ArrowDownCircle className="h-4 w-4 text-stock-ok" /> : <ArrowUpCircle className="h-4 w-4 text-pink-600" />}
                  <div>
                    <div className="text-sm text-ink">{m.motivo || (m.tipo === "entrada" ? "Entrada" : "Salida")}</div>
                    <div className="text-xs text-muted">{FMT.format(new Date(m.creado_en))}</div>
                  </div>
                </div>
                <span className={`tabular text-sm font-semibold ${m.tipo === "entrada" ? "text-stock-ok" : "text-pink-600"}`}>
                  {m.tipo === "entrada" ? "+" : "−"}{bs(m.monto)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Kpi({ label, valor, color, destacado }: { label: string; valor: string; color?: string; destacado?: boolean }) {
  return (
    <div className={`rounded-card p-4 ring-1 ${destacado ? "bg-cyan-400/10 ring-cyan-500/20" : "bg-paper ring-line"}`}>
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
      <div className={`tabular mt-0.5 text-xl font-bold ${color ?? (destacado ? "text-cyan-700" : "text-ink")}`}>{valor}</div>
    </div>
  );
}
function Linea({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted">{label}</span>
      <span className="tabular text-ink">{valor}</span>
    </div>
  );
}
