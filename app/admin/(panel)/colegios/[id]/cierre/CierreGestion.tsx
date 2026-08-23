"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Loader2, TriangleAlert } from "lucide-react";
import { bs } from "@/lib/format";
import { cerrarGestion, exportarGestion, resumenCierre, type ResumenCierre } from "../../actions";

export default function CierreGestion({ colegioId }: { colegioId: string }) {
  const router = useRouter();
  const [datos, setDatos] = useState<ResumenCierre | null>(null);
  const [descargado, setDescargado] = useState(false);
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<number | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    start(async () => setDatos(await resumenCierre(colegioId)));
  }, [colegioId]);

  function descargar() {
    setError(null);
    start(async () => {
      const r = await exportarGestion(colegioId);
      if (!r.ok || !r.data) {
        setError(r.error ?? "No se pudo generar el archivo.");
        return;
      }
      const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const limpio = (datos?.colegio ?? "colegio").replace(/[^\w]+/g, "-").toLowerCase();
      a.href = url;
      a.download = `gestion-${limpio}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setDescargado(true);
    });
  }

  function cerrar() {
    setError(null);
    start(async () => {
      const r = await cerrarGestion(colegioId, nombre);
      if (!r.ok) {
        setError(r.error ?? "No se pudo cerrar la gestión.");
        return;
      }
      setHecho(r.borrados ?? 0);
      setNombre("");
      router.refresh();
    });
  }

  if (hecho !== null) {
    return (
      <div className="rounded-card bg-stock-ok/5 p-6 ring-1 ring-stock-ok/30">
        <p className="flex items-center gap-2 text-lg font-semibold text-stock-ok">
          <Check className="h-5 w-5" /> Gestión cerrada
        </p>
        <p className="mt-1 text-sm text-ink-soft">
          Se borraron {hecho} estudiante(s) con sus cobros y entregas. Los cursos y los kits siguen
          ahí, listos para la lista del año nuevo.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href={`/admin/colegios/${colegioId}/importar`}
            className="rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Importar la lista nueva
          </Link>
          <Link
            href={`/admin/colegios/${colegioId}`}
            className="rounded-lg px-4 py-2.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2"
          >
            Volver al colegio
          </Link>
        </div>
      </div>
    );
  }

  if (!datos) {
    return (
      <p className="rounded-card bg-paper px-4 py-8 text-center text-sm text-muted ring-1 ring-line">
        {pending ? "Revisando…" : "No encontré el colegio."}
      </p>
    );
  }

  const hayAvisos = datos.saldoPendiente > 0 || datos.sinEntregar > 0;

  return (
    <div className="space-y-5">
      {/* Qué se va */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-3 text-sm font-semibold text-ink">Qué se va a borrar</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Dato titulo="Estudiantes" valor={String(datos.estudiantes)} />
          <Dato titulo="Con cobro abierto" valor={String(datos.conCobro)} />
          <Dato titulo="Pagos registrados" valor={String(datos.pagos)} />
        </div>
        <p className="mt-3 text-sm text-muted">
          Se conservan <strong>{datos.cursos} curso(s)</strong>, el colegio y las definiciones de kits.
          Las ventas ya generadas y el inventario <strong>no se tocan</strong>: el historial de dinero
          se mantiene entero.
        </p>
      </div>

      {/* Avisos */}
      {hayAvisos && (
        <div className="rounded-card bg-amber-500/5 p-5 ring-1 ring-amber-500/30">
          <p className="flex items-center gap-2 font-medium text-amber-700">
            <TriangleAlert className="h-5 w-5" /> Revisa esto antes de cerrar
          </p>
          <ul className="mt-2 space-y-1 text-sm text-ink-soft">
            {datos.saldoPendiente > 0 && (
              <li>
                Hay <strong>{bs(datos.saldoPendiente)}</strong> de saldo pendiente sin cobrar. Al cerrar,
                esa deuda deja de figurar en el sistema.
              </li>
            )}
            {datos.sinEntregar > 0 && (
              <li>
                Quedan <strong>{datos.sinEntregar} kit(s) sin entregar</strong>. Si los entregas después
                de cerrar, ya no descontarán stock ni registrarán la venta.
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Paso 1 */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-1 text-sm font-semibold text-ink">Paso 1 · Guarda el respaldo</h2>
        <p className="mb-3 text-sm text-muted">
          Un archivo con todos los estudiantes, cobros y entregas de este colegio. Guárdalo donde
          guardas tus respaldos: es la única forma de consultar este año más adelante.
        </p>
        <button
          onClick={descargar}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Descargar respaldo del colegio
        </button>
        {descargado && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
            <Check className="h-4 w-4" /> Descargado. Guárdalo antes de continuar.
          </p>
        )}
      </div>

      {/* Paso 2 */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-1 text-sm font-semibold text-ink">Paso 2 · Cerrar la gestión</h2>
        <p className="mb-3 text-sm text-muted">
          {descargado
            ? <>Para confirmar, escribe el nombre del colegio: <strong>{datos.colegio}</strong></>
            : "Primero descarga el respaldo. Esto no se puede deshacer."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            disabled={!descargado || pending}
            placeholder={datos.colegio}
            className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus-visible:border-cyan-500 disabled:bg-surface-2 disabled:opacity-60"
          />
          <button
            onClick={cerrar}
            disabled={!descargado || pending || !nombre.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-pink-500 disabled:opacity-50"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Borrar {datos.estudiantes} estudiante(s)
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-pink-600">{error}</p>}
      </div>
    </div>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-xl bg-surface-2/40 p-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted">{titulo}</div>
      <div className="tabular mt-0.5 text-2xl font-semibold text-ink">{valor}</div>
    </div>
  );
}
