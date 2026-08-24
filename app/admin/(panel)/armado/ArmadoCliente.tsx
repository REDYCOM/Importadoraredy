"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, ClipboardList, Loader2, MapPin, Package, Printer } from "lucide-react";
import { bs } from "@/lib/format";
import { marcarArmados, paraArmar, type DatosArmado } from "./actions";

interface Props {
  colegios: { id: string; nombre: string; cursos: { id: string; nombre: string }[] }[];
}

export default function ArmadoCliente({ colegios }: Props) {
  const [colegioId, setColegioId] = useState("");
  const [cursoId, setCursoId] = useState("");
  const [soloPagados, setSoloPagados] = useState(true);
  const [incluirArmados, setIncluirArmados] = useState(false);
  const [datos, setDatos] = useState<DatosArmado | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const cursos = colegios.find((c) => c.id === colegioId)?.cursos ?? [];

  function recargar() {
    start(async () => {
      setDatos(await paraArmar({ colegioId: colegioId || undefined, cursoId: cursoId || undefined, soloPagados, incluirArmados }));
      setSel([]);
    });
  }

  useEffect(recargar, [colegioId, cursoId, soloPagados, incluirArmados]);

  const kits = datos?.kits ?? [];
  const todos = kits.length > 0 && sel.length === kits.length;

  function aplicar(valor: boolean) {
    setError(null);
    start(async () => {
      const r = await marcarArmados(sel, valor);
      if (!r.ok) { setError(r.error ?? "No se pudo guardar."); return; }
      recargar();
    });
  }

  return (
    <div id="hoja-armado" className="space-y-5">
      {/* Filtros */}
      <div className="rounded-card bg-paper p-4 ring-1 ring-line no-print">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={colegioId}
            // El curso se limpia en el mismo evento: si se hiciera en un efecto
            // aparte, la primera consulta mezclaría el colegio nuevo con el curso viejo.
            onChange={(e) => { setColegioId(e.target.value); setCursoId(""); }}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500"
          >
            <option value="">Todos los colegios</option>
            {colegios.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
          <select
            value={cursoId}
            onChange={(e) => setCursoId(e.target.value)}
            disabled={!colegioId}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500 disabled:opacity-50"
          >
            <option value="">Todos los cursos</option>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" checked={soloPagados} onChange={(e) => setSoloPagados(e.target.checked)} className="h-4 w-4 accent-cyan-500" />
            Solo pagados
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" checked={incluirArmados} onChange={(e) => setIncluirArmados(e.target.checked)} className="h-4 w-4 accent-cyan-500" />
            Mostrar ya armados
          </label>
          {pending && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
        </div>
      </div>

      {error && <p className="rounded-lg bg-pink-500/5 px-3 py-2 text-sm text-pink-700 ring-1 ring-pink-500/20">{error}</p>}

      {/* Material a preparar */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Package className="h-4 w-4" /> Material a preparar
            <span className="font-normal text-muted">· {kits.length} kit(s)</span>
          </h2>
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-ink-soft ring-1 ring-line hover:bg-surface-2"
          >
            <Printer className="h-4 w-4" /> Imprimir
          </button>
        </div>
        {(datos?.preparar ?? []).length === 0 ? (
          <p className="rounded-lg bg-surface-2/50 px-4 py-6 text-center text-sm text-muted">
            No hay kits pendientes con esos filtros.
          </p>
        ) : (
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {datos!.preparar.map((m) => (
              <li key={m.nombre} className="flex items-center justify-between gap-3 rounded-lg bg-surface-2/40 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{m.nombre}</span>
                  {m.ubicacion && (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-700">
                      <MapPin className="h-3 w-3" /> {m.ubicacion}
                    </span>
                  )}
                </span>
                <span className="tabular shrink-0 text-sm font-semibold text-ink">{m.cantidad}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Kits */}
      <div className="rounded-card bg-paper ring-1 ring-line">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3 no-print">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ClipboardList className="h-4 w-4" /> Kits por armar
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSel(todos ? [] : kits.map((k) => k.ekId))}
              disabled={kits.length === 0}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-50"
            >
              {todos ? "Quitar selección" : "Seleccionar todos"}
            </button>
            <button
              onClick={() => aplicar(true)}
              disabled={pending || sel.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Marcar armados ({sel.length})
            </button>
            {incluirArmados && (
              <button
                onClick={() => aplicar(false)}
                disabled={pending || sel.length === 0}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2 disabled:opacity-50"
              >
                Desmarcar
              </button>
            )}
          </div>
        </div>

        {kits.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Nada pendiente.</p>
        ) : (
          <ul className="divide-y divide-line/60">
            {kits.map((k) => (
              <li key={k.ekId} className="px-5 py-3">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={sel.includes(k.ekId)}
                    onChange={(e) => setSel((s) => (e.target.checked ? [...s, k.ekId] : s.filter((x) => x !== k.ekId)))}
                    className="mt-1 h-4 w-4 accent-cyan-500 no-print"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-ink">{k.estudiante}</span>
                      <span className="text-xs text-muted">{k.colegio} · {k.curso}</span>
                      {k.armado && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-stock-ok/10 px-2 py-0.5 text-xs font-medium text-stock-ok">
                          <Check className="h-3 w-3" /> Armado
                        </span>
                      )}
                      {k.saldo > 0 && (
                        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700">
                          Debe {bs(k.saldo)}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {k.materiales.map((m) => `${m.nombre} x${m.cantidad}`).join(" · ") || "Sin materiales"}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
