"use client";

import { useRef, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, FileUp, Loader2, Upload } from "lucide-react";
import { parseCSV } from "@/lib/csv";
import { procesarCSV, type ModoCSV, type ReporteImportacion } from "./actions";

export default function ImportarCliente() {
  const [modo, setModo] = useState<ModoCSV>("crear");
  const [texto, setTexto] = useState("");
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [totalFilas, setTotalFilas] = useState(0);
  const [reporte, setReporte] = useState<ReporteImportacion | null>(null);
  const [importado, setImportado] = useState(false);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  async function onArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const t = await file.text();
    setTexto(t);
    setNombreArchivo(file.name);
    setReporte(null);
    setImportado(false);
    try {
      setTotalFilas(parseCSV(t).filas.length);
    } catch {
      setTotalFilas(0);
    }
  }

  function cambiarModo(m: ModoCSV) {
    setModo(m);
    setReporte(null);
    setImportado(false);
  }
  function validar() {
    setImportado(false);
    start(async () => setReporte(await procesarCSV(texto, false, modo)));
  }
  function importar() {
    start(async () => {
      const r = await procesarCSV(texto, true, modo);
      setReporte(r);
      if (r.importadas && r.importadas > 0) setImportado(true);
    });
  }

  const conError = reporte?.filas.filter((f) => !f.ok) ?? [];
  const actualizando = (reporte?.modo ?? modo) === "actualizar";
  const verbo = actualizando ? "actualizado" : "importado";

  return (
    <div className="space-y-5">
      {/* Modo */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-3 text-sm font-semibold text-ink">¿Qué quieres hacer?</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <ModoBtn
            activo={modo === "crear"}
            onClick={() => cambiarModo("crear")}
            titulo="Crear nuevos"
            desc="Agrega productos que aún no existen. Falla si el código ya está."
          />
          <ModoBtn
            activo={modo === "actualizar"}
            onClick={() => cambiarModo("actualizar")}
            titulo="Actualizar existentes"
            desc="Cambia solo las columnas que incluyas (ej. peso, precios) de productos que ya existen. No toca el stock."
          />
        </div>
        {modo === "actualizar" && (
          <p className="mt-3 rounded-lg bg-surface-2/60 px-3 py-2 text-xs text-muted">
            Para cargar los pesos: un CSV con las columnas <span className="font-mono">codigo</span> y{" "}
            <span className="font-mono">peso</span> basta. Solo se actualizan las columnas presentes.
          </p>
        )}
      </div>

      {/* Paso 1: archivo */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={onArchivo}
          className="hidden"
        />
        <button
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line-strong py-10 text-center transition-colors hover:border-cyan-400 hover:bg-surface-2/50"
        >
          <FileUp className="h-8 w-8 text-brand-700" />
          <span className="text-sm font-medium text-ink">
            {nombreArchivo || "Elegir archivo CSV"}
          </span>
          {nombreArchivo && (
            <span className="text-xs text-muted">{totalFilas} filas detectadas</span>
          )}
        </button>

        {texto && !importado && (
          <button
            onClick={validar}
            disabled={pending}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
          >
            {pending && !reporte ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Validar
          </button>
        )}
      </div>

      {/* Paso 2: reporte */}
      {reporte && (
        <div className="rounded-card bg-paper p-5 ring-1 ring-line">
          {reporte.errorGeneral && (
            <p className="mb-4 rounded-lg bg-pink-500/10 px-3 py-2 text-sm text-pink-600">
              {reporte.errorGeneral}
            </p>
          )}

          {importado ? (
            <div className="flex items-center gap-3 rounded-lg bg-stock-ok/10 px-4 py-3">
              <CheckCircle2 className="h-6 w-6 text-stock-ok" />
              <div>
                <p className="font-semibold text-ink">
                  {reporte.importadas} producto{reporte.importadas === 1 ? "" : "s"} {verbo}
                  {reporte.importadas === 1 ? "" : "s"}.
                </p>
                {reporte.conError > 0 && (
                  <p className="text-sm text-muted">
                    {reporte.conError} fila{reporte.conError === 1 ? "" : "s"} se omitieron por errores.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-4">
                <Contador label="Total" valor={reporte.total} color="ink" />
                <Contador label="Válidas" valor={reporte.validas} color="stock-ok" />
                <Contador label="Con error" valor={reporte.conError} color="pink-600" />
              </div>

              {conError.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <AlertTriangle className="h-4 w-4 text-stock-low" />
                    Filas con error (corrígelas en tu planilla)
                  </p>
                  <div className="max-h-72 overflow-auto rounded-lg ring-1 ring-line">
                    <table className="w-full min-w-[560px] text-sm">
                      <thead className="sticky top-0 bg-surface-2">
                        <tr className="text-left text-xs uppercase tracking-wide text-muted">
                          <th className="px-3 py-2 font-semibold">Fila</th>
                          <th className="px-3 py-2 font-semibold">Código</th>
                          <th className="px-3 py-2 font-semibold">Problemas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {conError.map((f) => (
                          <tr key={f.fila} className="border-t border-line/60">
                            <td className="tabular px-3 py-2 text-muted">{f.fila}</td>
                            <td className="px-3 py-2 font-mono text-xs text-ink-soft">{f.sku || "—"}</td>
                            <td className="px-3 py-2 text-pink-600">{f.errores.join(" · ")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <button
                onClick={importar}
                disabled={pending || reporte.validas === 0}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-brand-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {actualizando ? "Actualizar" : "Importar"} {reporte.validas} válida{reporte.validas === 1 ? "" : "s"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ModoBtn({ activo, onClick, titulo, desc }: { activo: boolean; onClick: () => void; titulo: string; desc: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-4 text-left transition-colors ${
        activo ? "border-cyan-500 bg-cyan-50 ring-1 ring-cyan-500" : "border-line hover:bg-surface-2"
      }`}
    >
      <span className="block text-sm font-semibold text-ink">{titulo}</span>
      <span className="mt-0.5 block text-xs text-muted">{desc}</span>
    </button>
  );
}

function Contador({ label, valor, color }: { label: string; valor: number; color: string }) {
  return (
    <div className="rounded-lg bg-surface-2/60 px-4 py-2">
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div className="tabular text-2xl font-bold" style={{ color: `var(--color-${color})` }}>
        {valor}
      </div>
    </div>
  );
}
