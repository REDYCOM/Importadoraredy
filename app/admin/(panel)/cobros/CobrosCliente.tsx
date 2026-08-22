"use client";

import { useEffect, useState, useTransition } from "react";
import { Banknote, Check, Loader2, QrCode, Trash2 } from "lucide-react";
import { bs } from "@/lib/format";
import {
  eliminarRendicion,
  guardarRendicion,
  resumenCobros,
  type Rendicion,
  type ResumenCobros,
} from "./actions";

interface Props {
  personal: { id: string; nombre: string }[];
  rendiciones: Rendicion[];
}

/** Lunes de la semana en curso y hoy: el periodo que el usuario concilia. */
function semanaActual() {
  const hoy = new Date();
  const lunes = new Date(hoy);
  lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { desde: iso(lunes), hasta: iso(hoy) };
}

export default function CobrosCliente({ personal, rendiciones }: Props) {
  const inicial = semanaActual();
  const [desde, setDesde] = useState(inicial.desde);
  const [hasta, setHasta] = useState(inicial.hasta);
  const [quien, setQuien] = useState("");
  const [datos, setDatos] = useState<ResumenCobros | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    start(async () => setDatos(await resumenCobros(desde, hasta, quien || undefined)));
  }, [desde, hasta, quien]);

  return (
    <div className="space-y-5">
      {/* Filtros */}
      <div className="rounded-card bg-paper p-4 ring-1 ring-line">
        <div className="flex flex-wrap items-end gap-3">
          <Campo label="Desde" value={desde} onChange={setDesde} />
          <Campo label="Hasta" value={hasta} onChange={setHasta} />
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted">Persona</label>
            <select
              value={quien}
              onChange={(e) => setQuien(e.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500"
            >
              <option value="">Todo el personal</option>
              {personal.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </div>
          {pending && <Loader2 className="mb-2 h-4 w-4 animate-spin text-muted" />}
        </div>
      </div>

      {/* Totales */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi titulo="Efectivo" valor={datos ? bs(datos.efectivo) : "—"} icono={<Banknote className="h-4 w-4" />} />
        <Kpi titulo="QR" valor={datos ? bs(datos.qr) : "—"} icono={<QrCode className="h-4 w-4" />} tono="brand" />
        <Kpi titulo="Total cobrado" valor={datos ? bs(datos.total) : "—"} detalle={datos ? `${datos.cobros} cobros` : undefined} />
      </div>

      {/* Por persona */}
      {datos && datos.porPersona.length > 0 && (
        <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-semibold">Persona</th>
                <th className="px-3 py-3 text-right font-semibold">Efectivo</th>
                <th className="px-3 py-3 text-right font-semibold">QR</th>
                <th className="px-3 py-3 text-right font-semibold">Total</th>
                <th className="px-3 py-3 text-right font-semibold">Cobros</th>
              </tr>
            </thead>
            <tbody>
              {datos.porPersona.map((p) => (
                <tr key={p.usuario_id ?? "—"} className="border-b border-line/50 last:border-0">
                  <td className="px-4 py-2.5 font-medium text-ink">{p.usuario}</td>
                  <td className="tabular px-3 py-2.5 text-right">{bs(p.efectivo)}</td>
                  <td className="tabular px-3 py-2.5 text-right">{bs(p.qr)}</td>
                  <td className="tabular px-3 py-2.5 text-right font-semibold text-ink">{bs(p.total)}</td>
                  <td className="tabular px-3 py-2.5 text-right text-muted">{p.cobros}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {datos && <Arqueo datos={datos} desde={desde} hasta={hasta} usuarioId={quien} />}

      {/* Detalle */}
      <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Fecha</th>
              <th className="px-3 py-3 font-semibold">Concepto</th>
              <th className="px-3 py-3 font-semibold">Colegio</th>
              <th className="px-3 py-3 font-semibold">Cobró</th>
              <th className="px-3 py-3 font-semibold">Método</th>
              <th className="px-3 py-3 text-right font-semibold">Monto</th>
            </tr>
          </thead>
          <tbody>
            {(datos?.filas ?? []).map((f) => (
              <tr key={f.pago_id} className="border-b border-line/50 last:border-0">
                <td className="px-4 py-2.5 text-muted">{new Date(f.fecha).toLocaleDateString("es-BO")}</td>
                <td className="px-3 py-2.5 text-ink">
                  {f.detalle}
                  {f.origen === "venta" && <span className="ml-1.5 text-xs text-muted">(material extra)</span>}
                </td>
                <td className="px-3 py-2.5 text-muted">{f.colegio ?? "—"}</td>
                <td className="px-3 py-2.5 text-muted">{f.usuario ?? "—"}</td>
                <td className="px-3 py-2.5">{f.metodo === "qr" ? "QR" : "Efectivo"}</td>
                <td className="tabular px-3 py-2.5 text-right font-medium text-ink">{bs(f.monto)}</td>
              </tr>
            ))}
            {datos && datos.filas.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                  No hubo cobros en este periodo.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Historial rendiciones={rendiciones} />
    </div>
  );
}

function Arqueo({ datos, desde, hasta, usuarioId }: { datos: ResumenCobros; desde: string; hasta: string; usuarioId: string }) {
  const [contado, setContado] = useState("");
  const [notas, setNotas] = useState("");
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();

  const num = Number((contado || "").replace(",", ".")) || 0;
  const diferencia = Math.round((num - datos.efectivo) * 100) / 100;

  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <h2 className="mb-1 text-sm font-semibold text-ink">Rendición del periodo</h2>
      <p className="mb-4 text-xs text-muted">
        Cuenta el efectivo que recogiste y anótalo aquí. El QR se compara contra lo que muestre tu banco.
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">Efectivo esperado</label>
          <div className="tabular rounded-lg bg-surface-2/60 px-3 py-2 text-sm font-semibold text-ink">
            {bs(datos.efectivo)}
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">Efectivo contado</label>
          <input
            type="number"
            step="0.01"
            value={contado}
            onChange={(e) => { setContado(e.target.value); setOk(false); }}
            placeholder="0.00"
            className="tabular w-32 rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus-visible:border-cyan-500"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">Diferencia</label>
          <div
            className={`tabular rounded-lg px-3 py-2 text-sm font-semibold ${
              !contado ? "bg-surface-2/60 text-muted" : diferencia === 0 ? "bg-stock-ok/10 text-stock-ok" : "bg-pink-500/10 text-pink-700"
            }`}
          >
            {contado ? bs(diferencia) : "—"}
          </div>
        </div>
        <div className="min-w-[180px] flex-1">
          <label className="mb-1.5 block text-xs font-medium text-muted">Notas (opcional)</label>
          <input
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Ej. faltan Bs 5 del jueves"
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus-visible:border-cyan-500"
          />
        </div>
        <button
          onClick={() =>
            start(async () => {
              const r = await guardarRendicion({
                usuarioId: usuarioId || undefined,
                desde,
                hasta,
                efectivoEsperado: datos.efectivo,
                efectivoContado: num,
                qrEsperado: datos.qr,
                notas,
              });
              if (r.ok) { setOk(true); setContado(""); setNotas(""); }
            })
          }
          disabled={pending || !contado}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar rendición
        </button>
      </div>

      {ok && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
          <Check className="h-4 w-4" /> Rendición registrada. Recarga para verla en el historial.
        </p>
      )}
    </div>
  );
}

function Historial({ rendiciones }: { rendiciones: Rendicion[] }) {
  const [pending, start] = useTransition();
  if (rendiciones.length === 0) return null;

  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <h2 className="mb-3 text-sm font-semibold text-ink">Rendiciones anteriores</h2>
      <ul className="divide-y divide-line/60">
        {rendiciones.map((r) => {
          const dif = Math.round((r.efectivo_contado - r.efectivo_esperado) * 100) / 100;
          return (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div className="min-w-0">
                <span className="text-ink">
                  {new Date(`${r.desde}T00:00:00`).toLocaleDateString("es-BO")} –{" "}
                  {new Date(`${r.hasta}T00:00:00`).toLocaleDateString("es-BO")}
                </span>
                <span className="ml-2 text-muted">{r.usuario ?? "Todo el personal"}</span>
                {r.notas && <div className="truncate text-xs text-muted">{r.notas}</div>}
              </div>
              <div className="flex items-center gap-4">
                <span className="tabular text-muted">Efectivo {bs(r.efectivo_contado)}</span>
                <span className="tabular text-muted">QR {bs(r.qr_esperado)}</span>
                <span className={`tabular font-medium ${dif === 0 ? "text-stock-ok" : "text-pink-600"}`}>
                  {dif === 0 ? "Cuadra" : bs(dif)}
                </span>
                <button
                  onClick={() => start(async () => { await eliminarRendicion(r.id); })}
                  disabled={pending}
                  aria-label="Eliminar"
                  className="text-muted hover:text-pink-600 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Kpi({ titulo, valor, detalle, icono, tono }: { titulo: string; valor: string; detalle?: string; icono?: React.ReactNode; tono?: "brand" }) {
  return (
    <div className="rounded-card bg-paper p-4 ring-1 ring-line">
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
        {icono} {titulo}
      </div>
      <div className={`tabular mt-1 text-2xl font-semibold ${tono === "brand" ? "text-brand-700" : "text-ink"}`}>{valor}</div>
      {detalle && <div className="text-xs text-muted">{detalle}</div>}
    </div>
  );
}

function Campo({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-muted">{label}</label>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500"
      />
    </div>
  );
}
