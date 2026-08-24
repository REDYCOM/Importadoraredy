"use client";

import { useEffect, useState, useTransition } from "react";
import { Loader2, Search, X } from "lucide-react";
import { bs } from "@/lib/format";
import { resumenEstudiantes } from "./actions";
import { POR_PAGINA, type ColegioAsignado, type EstadoKit, type FilaEstado, type Resumen as DatosResumen } from "./tipos";

const ETIQUETA: Record<EstadoKit, { texto: string; clase: string }> = {
  no_registrado: { texto: "No registrado", clase: "bg-surface-2 text-muted" },
  sin_pago: { texto: "Sin pago", clase: "bg-pink-500/10 text-pink-700" },
  parcial: { texto: "Parcial", clase: "bg-amber-500/10 text-amber-700" },
  pagado: { texto: "Pagado", clase: "bg-stock-ok/10 text-stock-ok" },
};

export function EstadoBadge({ estado }: { estado: EstadoKit }) {
  const e = ETIQUETA[estado];
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${e.clase}`}>{e.texto}</span>;
}

interface Props {
  colegio: ColegioAsignado;
  onAbrir: (fila: FilaEstado) => void;
}

export default function Resumen({ colegio, onAbrir }: Props) {
  const [cursoId, setCursoId] = useState("");
  const [estado, setEstado] = useState<EstadoKit | "">("");
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [datos, setDatos] = useState<DatosResumen | null>(null);
  const [pending, start] = useTransition();

  // Cambiar un filtro vuelve a la primera página en el mismo evento. Si se
  // hiciera en un efecto aparte, la primera consulta pediría una página que ya
  // no existe en el nuevo resultado y la tabla parpadearía vacía.
  function filtrar(aplicar: () => void) {
    aplicar();
    setPagina(1);
  }

  // Un respiro antes de consultar: el buscador no dispara una consulta por tecla.
  useEffect(() => {
    const t = setTimeout(() => {
      start(async () => {
        setDatos(await resumenEstudiantes({ colegioId: colegio.id, cursoId: cursoId || undefined, estado, buscar, pagina }));
      });
    }, buscar ? 250 : 0);
    return () => clearTimeout(t);
  }, [colegio.id, cursoId, estado, buscar, pagina]);


  const paginas = datos ? Math.max(1, Math.ceil(datos.totalFilas / POR_PAGINA)) : 1;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi titulo="Estudiantes" valor={datos ? String(datos.estudiantes) : "—"} />
        <Kpi titulo="Pagados" valor={datos ? `${datos.pagados}/${datos.estudiantes}` : "—"} tono="ok" />
        <Kpi titulo="Entregados" valor={datos ? `${datos.entregados}/${datos.estudiantes}` : "—"} tono="brand" />
      </div>

      <div className="rounded-card bg-paper p-4 ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={buscar}
              onChange={(e) => filtrar(() => setBuscar(e.target.value))}
              placeholder="Buscar estudiante…"
              className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-8 text-sm outline-none focus-visible:border-cyan-500"
            />
            {buscar && (
              <button onClick={() => filtrar(() => setBuscar(""))} aria-label="Limpiar" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted hover:bg-surface-2">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <select
            value={cursoId}
            onChange={(e) => filtrar(() => setCursoId(e.target.value))}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500"
          >
            <option value="">Todos los cursos</option>
            {colegio.cursos.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
          <select
            value={estado}
            onChange={(e) => filtrar(() => setEstado(e.target.value as EstadoKit | ""))}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500"
          >
            <option value="">Todos los estados</option>
            <option value="no_registrado">No registrado</option>
            <option value="sin_pago">Sin pago</option>
            <option value="parcial">Parcial</option>
            <option value="pagado">Pagado</option>
          </select>
          {pending && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
        </div>
      </div>

      <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Estudiante</th>
              <th className="px-3 py-3 font-semibold">Curso</th>
              <th className="px-3 py-3 font-semibold">Estado pago</th>
              <th className="px-3 py-3 font-semibold">Materiales</th>
              <th className="px-3 py-3 text-right font-semibold">Saldo</th>
              <th className="px-3 py-3 font-semibold">Armado</th>
              <th className="px-3 py-3 font-semibold">Entregado</th>
            </tr>
          </thead>
          <tbody>
            {(datos?.filas ?? []).map((f) => (
              <tr key={f.estudiante_id} className="border-b border-line/50 last:border-0 hover:bg-surface-2/40">
                <td className="px-4 py-2.5">
                  <button onClick={() => onAbrir(f)} className="text-left font-medium text-brand-700 hover:underline">
                    {f.estudiante}
                  </button>
                  {f.observacion && <div className="truncate text-xs text-muted">{f.observacion}</div>}
                </td>
                <td className="px-3 py-2.5 text-muted">{f.curso}</td>
                <td className="px-3 py-2.5"><EstadoBadge estado={f.estado} /></td>
                <td className="tabular px-3 py-2.5 text-muted">{f.materiales_incluidos}/{f.materiales_total}</td>
                <td className="tabular px-3 py-2.5 text-right font-medium text-ink">{f.saldo > 0 ? bs(f.saldo) : "—"}</td>
                <td className="px-3 py-2.5 text-muted">{f.armado ? "Sí" : "—"}</td>
                <td className="px-3 py-2.5 text-muted">{f.entregado ? "Sí" : "—"}</td>
              </tr>
            ))}
            {datos && datos.filas.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted">
                  Ningún estudiante con esos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {paginas > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button
            onClick={() => setPagina((p) => Math.max(1, p - 1))}
            disabled={pagina <= 1 || pending}
            className="rounded-lg px-3 py-1.5 font-medium text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="tabular text-muted">Página {pagina} de {paginas}</span>
          <button
            onClick={() => setPagina((p) => Math.min(paginas, p + 1))}
            disabled={pagina >= paginas || pending}
            className="rounded-lg px-3 py-1.5 font-medium text-ink-soft ring-1 ring-line hover:bg-surface-2 disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}

function Kpi({ titulo, valor, tono }: { titulo: string; valor: string; tono?: "ok" | "brand" }) {
  const color = tono === "ok" ? "text-stock-ok" : tono === "brand" ? "text-brand-700" : "text-ink";
  return (
    <div className="rounded-card bg-paper p-4 ring-1 ring-line">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted">{titulo}</div>
      <div className={`tabular mt-1 text-2xl font-semibold ${color}`}>{valor}</div>
    </div>
  );
}
