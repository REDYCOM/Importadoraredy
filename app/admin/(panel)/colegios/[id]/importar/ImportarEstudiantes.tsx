"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, FileSpreadsheet, Loader2, TriangleAlert, Upload } from "lucide-react";
import { importarEstudiantes, type ResultadoImportEstudiantes } from "../../actions";

interface Props {
  colegioId: string;
  colegioNombre: string;
}

export default function ImportarEstudiantes({ colegioId, colegioNombre }: Props) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [previa, setPrevia] = useState<ResultadoImportEstudiantes | null>(null);
  const [hecho, setHecho] = useState<ResultadoImportEstudiantes | null>(null);
  const [pending, start] = useTransition();
  const archivo = useRef<HTMLInputElement>(null);

  async function elegir(f: File | undefined) {
    if (!f) return;
    setNombreArchivo(f.name);
    setPrevia(null);
    setHecho(null);
    setTexto(await f.text());
  }

  function revisar() {
    setHecho(null);
    start(async () => setPrevia(await importarEstudiantes(colegioId, texto, false)));
  }

  function confirmar() {
    start(async () => {
      const r = await importarEstudiantes(colegioId, texto, true);
      if (r.insertados != null) {
        setHecho(r);
        setPrevia(null);
        setTexto("");
        setNombreArchivo("");
        router.refresh();
      } else setPrevia(r);
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-ink">
          <FileSpreadsheet className="h-4 w-4" /> La planilla
        </h2>
        <p className="mb-3 text-sm text-muted">
          Una fila por estudiante. Solo hacen falta dos columnas: <strong>curso</strong> y{" "}
          <strong>estudiante</strong>. El <strong>nivel</strong> es opcional y sirve para agrupar.
        </p>
        <pre className="overflow-x-auto rounded-lg bg-surface-2/60 p-3 font-mono text-xs text-ink-soft">
{`curso,nivel,estudiante
1ro P.Azul,Primaria,ABDIEL LEANDRO GUZMAN ROSALES
1ro P.Azul,Primaria,ADRIANA AREVALO CARVAJAL
2do P.Rojo,Primaria,BRUNO DIAZ RAMOS`}
        </pre>
        <p className="mt-3 text-xs text-muted">
          Los <strong>cursos que no existan se crean solos</strong>. Si vuelves a subir la misma planilla,
          los estudiantes ya cargados se omiten en vez de duplicarse. Desde Excel: <em>Archivo → Guardar
          como → CSV</em>. También sirven los encabezados <code>grado</code>, <code>paralelo</code>,{" "}
          <code>alumno</code> o <code>nombre</code>.
        </p>
        <a
          href="/plantilla-estudiantes.csv"
          download
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
        >
          Descargar plantilla de ejemplo
        </a>
      </div>

      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={archivo}
            type="file"
            accept=".csv,text/csv,text/plain"
            onChange={(e) => elegir(e.target.files?.[0])}
            className="hidden"
          />
          <button
            onClick={() => archivo.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-ink-soft ring-1 ring-line hover:bg-surface-2"
          >
            <Upload className="h-4 w-4" /> Elegir archivo CSV
          </button>
          {nombreArchivo && <span className="text-sm text-muted">{nombreArchivo}</span>}
          <button
            onClick={revisar}
            disabled={pending || !texto.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Revisar
          </button>
        </div>

        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-muted">O pegar el contenido a mano</summary>
          <textarea
            value={texto}
            onChange={(e) => { setTexto(e.target.value); setPrevia(null); setHecho(null); }}
            rows={8}
            placeholder={"curso,nivel,estudiante\n1ro P.Azul,Primaria,JUAN PEREZ"}
            className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-mono text-xs outline-none focus-visible:border-cyan-500"
          />
        </details>
      </div>

      {previa && (
        <div className="rounded-card bg-paper p-5 ring-1 ring-line">
          <h2 className="mb-3 text-sm font-semibold text-ink">Revisión</h2>

          {previa.error && (
            <p className="mb-3 rounded-lg bg-pink-500/5 px-3 py-2 text-sm text-pink-700 ring-1 ring-pink-500/20">
              {previa.error}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <Dato titulo="Se agregarán" valor={previa.validas} tono="ok" />
            <Dato titulo="Ya estaban" valor={previa.yaExisten} />
            <Dato titulo="Con problema" valor={previa.errores.length} tono={previa.errores.length ? "alerta" : undefined} />
          </div>

          {(previa.cursosNuevos.length > 0 || previa.cursosExistentes.length > 0) && (
            <div className="mt-4 space-y-1.5 text-sm">
              {previa.cursosNuevos.length > 0 && (
                <p className="text-ink-soft">
                  <strong>Cursos que se crearán ({previa.cursosNuevos.length}):</strong>{" "}
                  <span className="text-muted">{previa.cursosNuevos.join(" · ")}</span>
                </p>
              )}
              {previa.cursosExistentes.length > 0 && (
                <p className="text-ink-soft">
                  <strong>Cursos que ya existen ({previa.cursosExistentes.length}):</strong>{" "}
                  <span className="text-muted">{previa.cursosExistentes.join(" · ")}</span>
                </p>
              )}
            </div>
          )}

          {previa.errores.length > 0 && (
            <div className="mt-4 rounded-lg bg-pink-500/5 p-3 ring-1 ring-pink-500/20">
              <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-pink-700">
                <TriangleAlert className="h-4 w-4" /> Filas que no se van a cargar
              </p>
              <ul className="max-h-48 space-y-1 overflow-y-auto text-xs text-pink-700">
                {previa.errores.slice(0, 100).map((e) => (
                  <li key={e.linea}>
                    <span className="font-mono">Fila {e.linea}</span> · {e.estudiante || "(sin nombre)"} · {e.error}
                  </li>
                ))}
                {previa.errores.length > 100 && <li>…y {previa.errores.length - 100} más.</li>}
              </ul>
            </div>
          )}

          {previa.validas > 0 && (
            <button
              onClick={confirmar}
              disabled={pending}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Cargar {previa.validas} estudiante(s) a {colegioNombre}
            </button>
          )}
        </div>
      )}

      {hecho && (
        <div className="rounded-card bg-stock-ok/5 p-5 ring-1 ring-stock-ok/30">
          <p className="flex items-center gap-2 font-medium text-stock-ok">
            <Check className="h-5 w-5" />
            {hecho.insertados} estudiante(s) cargado(s)
            {hecho.cursosCreados ? ` y ${hecho.cursosCreados} curso(s) creado(s)` : ""}.
          </p>
          {hecho.yaExisten > 0 && (
            <p className="mt-1 text-sm text-muted">{hecho.yaExisten} ya estaban y se omitieron.</p>
          )}
          <Link
            href={`/admin/colegios/${colegioId}`}
            className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline"
          >
            Ver los cursos de {colegioNombre}
          </Link>
        </div>
      )}
    </div>
  );
}

function Dato({ titulo, valor, tono }: { titulo: string; valor: number; tono?: "ok" | "alerta" }) {
  const color = tono === "ok" ? "text-stock-ok" : tono === "alerta" ? "text-pink-600" : "text-ink";
  return (
    <div className="rounded-xl bg-surface-2/40 p-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted">{titulo}</div>
      <div className={`tabular mt-0.5 text-2xl font-semibold ${color}`}>{valor}</div>
    </div>
  );
}
