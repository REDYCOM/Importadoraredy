"use client";

import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileUp, Loader2, Upload } from "lucide-react";
import { aWebp, parseNombreImagen } from "@/lib/imagen";
import { infoLoteImagenes, subirImagenMasiva } from "./actions";

const MAX = 4;

type Estado = "ok" | "error" | "subido" | "fallo";
interface Entrada {
  key: string;
  file: File;
  nombre: string;
  sku: string | null;
  index: number | null;
  productoId?: string;
  estado: Estado;
  motivo?: string;
}

export default function ImagenesMasivo() {
  const [entradas, setEntradas] = useState<Entrada[]>([]);
  const [validando, setValidando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [terminado, setTerminado] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onArchivos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setTerminado(false);
    setValidando(true);

    const base: Entrada[] = files.map((file, i) => {
      const p = parseNombreImagen(file.name);
      return {
        key: `${i}-${file.name}`,
        file,
        nombre: file.name,
        sku: p?.sku ?? null,
        index: p?.index ?? null,
        estado: "ok" as Estado,
      };
    });

    const skus = [...new Set(base.map((e) => e.sku).filter((s): s is string => !!s))];
    const info = await infoLoteImagenes(skus);
    setEntradas(validar(base, info));
    setValidando(false);
  }

  async function subir() {
    setSubiendo(true);
    // Orden por código y número → el -1 se sube primero (queda principal).
    const orden = [...entradas]
      .map((e, i) => ({ e, i }))
      .filter(({ e }) => e.estado === "ok" || e.estado === "fallo")
      .sort((a, b) => (a.e.sku! + String(a.e.index).padStart(3, "0")).localeCompare(b.e.sku! + String(b.e.index).padStart(3, "0")));

    for (const { e } of orden) {
      try {
        const webp = await aWebp(e.file);
        const fd = new FormData();
        fd.append("archivo", new File([webp], "imagen.webp", { type: "image/webp" }));
        const r = await subirImagenMasiva(e.productoId!, e.index!, e.index === 1, fd);
        actualizar(e.key, r.ok ? { estado: "subido" } : { estado: "fallo", motivo: r.error });
      } catch (err) {
        actualizar(e.key, { estado: "fallo", motivo: err instanceof Error ? err.message : "Error al procesar" });
      }
    }
    setSubiendo(false);
    setTerminado(true);
  }

  function actualizar(key: string, cambios: Partial<Entrada>) {
    setEntradas((prev) => prev.map((e) => (e.key === key ? { ...e, ...cambios } : e)));
  }

  const validas = entradas.filter((e) => e.estado === "ok").length;
  const conError = entradas.filter((e) => e.estado === "error");
  const subidas = entradas.filter((e) => e.estado === "subido").length;
  const fallidas = entradas.filter((e) => e.estado === "fallo").length;

  return (
    <div className="space-y-5">
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <p className="mb-4 text-sm text-muted">
          Nombra cada archivo como <span className="font-mono text-ink">CÓDIGO-número</span> (ej.{" "}
          <span className="font-mono text-ink">IT0001-1.jpg</span>, <span className="font-mono text-ink">IT0001-2.jpg</span>).
          El <span className="font-mono text-ink">-1</span> será la imagen principal. Máximo {MAX} por producto.
        </p>
        <input ref={inputRef} type="file" accept="image/*" multiple onChange={onArchivos} className="hidden" />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={validando || subiendo}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line-strong py-10 text-center transition-colors hover:border-cyan-400 hover:bg-surface-2/50 disabled:opacity-60"
        >
          {validando ? <Loader2 className="h-8 w-8 animate-spin text-brand-700" /> : <FileUp className="h-8 w-8 text-brand-700" />}
          <span className="text-sm font-medium text-ink">{validando ? "Revisando…" : "Elegir imágenes"}</span>
        </button>
      </div>

      {entradas.length > 0 && (
        <div className="rounded-card bg-paper p-5 ring-1 ring-line">
          <div className="mb-4 flex flex-wrap gap-4">
            <Contador label="Total" valor={entradas.length} color="ink" />
            <Contador label={terminado ? "Subidas" : "Válidas"} valor={terminado ? subidas : validas} color="stock-ok" />
            <Contador label={terminado ? "Fallidas" : "Con error"} valor={terminado ? fallidas + conError.length : conError.length} color="pink-600" />
          </div>

          <div className="max-h-80 overflow-auto rounded-lg ring-1 ring-line">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="sticky top-0 bg-surface-2">
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-3 py-2 font-semibold">Archivo</th>
                  <th className="px-3 py-2 font-semibold">Código</th>
                  <th className="px-3 py-2 text-center font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody>
                {entradas.map((e) => (
                  <tr key={e.key} className="border-t border-line/60">
                    <td className="px-3 py-2 font-mono text-xs text-ink-soft">{e.nombre}</td>
                    <td className="px-3 py-2 font-mono text-xs text-cyan-600">{e.sku ?? "—"}</td>
                    <td className="px-3 py-2 text-center tabular text-ink-soft">
                      {e.index ?? "—"}
                      {e.index === 1 && <span className="ml-1 text-[10px] font-semibold text-cyan-600">principal</span>}
                    </td>
                    <td className="px-3 py-2">
                      <EstadoCelda e={e} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!terminado && (
            <button
              onClick={subir}
              disabled={subiendo || validas === 0}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-brand-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {subiendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Subir {validas} imagen{validas === 1 ? "" : "es"}
            </button>
          )}
          {terminado && (
            <div className="mt-5 flex items-center gap-3 rounded-lg bg-stock-ok/10 px-4 py-3">
              <CheckCircle2 className="h-6 w-6 text-stock-ok" />
              <p className="text-sm text-ink">
                <span className="font-semibold">{subidas}</span> imagen{subidas === 1 ? "" : "es"} subida
                {subidas === 1 ? "" : "s"}
                {fallidas + conError.length > 0 && (
                  <> · {fallidas + conError.length} con problema{fallidas + conError.length === 1 ? "" : "s"} (ver arriba)</>
                )}.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function validar(base: Entrada[], info: { sku: string; id: string; imagenes: number }[]): Entrada[] {
  const infoPorSku = new Map(info.map((x) => [x.sku.toLowerCase(), x]));
  // Duplicados: mismo código + número dentro de la selección.
  const cuenta = new Map<string, number>();
  for (const e of base) {
    if (e.sku && e.index != null) {
      const k = `${e.sku.toLowerCase()}|${e.index}`;
      cuenta.set(k, (cuenta.get(k) ?? 0) + 1);
    }
  }
  // Asigna cupos (4 − existentes) prefiriendo los índices menores.
  const ordenados = [...base].sort((a, b) => (a.index ?? 999) - (b.index ?? 999));
  const usados = new Map<string, number>();
  const resultado = new Map<string, Entrada>();

  for (const e of ordenados) {
    let estado: Estado = "ok";
    let motivo: string | undefined;
    let productoId: string | undefined;

    if (!e.sku || e.index == null) {
      estado = "error";
      motivo = "Nombre inválido (usa CÓDIGO-número, ej. IT0001-1)";
    } else {
      const inf = infoPorSku.get(e.sku.toLowerCase());
      if (!inf) {
        estado = "error";
        motivo = "El código no existe";
      } else if ((cuenta.get(`${e.sku.toLowerCase()}|${e.index}`) ?? 0) > 1) {
        estado = "error";
        motivo = "Imagen duplicada (mismo código y número)";
      } else {
        const libres = MAX - inf.imagenes;
        const yaUsados = usados.get(e.sku.toLowerCase()) ?? 0;
        if (yaUsados >= libres) {
          estado = "error";
          motivo = inf.imagenes > 0 ? `Excede el máximo de ${MAX} (ya tiene ${inf.imagenes})` : `Excede el máximo de ${MAX}`;
        } else {
          usados.set(e.sku.toLowerCase(), yaUsados + 1);
          productoId = inf.id;
        }
      }
    }
    resultado.set(e.key, { ...e, estado, motivo, productoId });
  }

  // Devuelve en el orden original de selección.
  return base.map((e) => resultado.get(e.key)!);
}

function EstadoCelda({ e }: { e: Entrada }) {
  if (e.estado === "subido")
    return (
      <span className="inline-flex items-center gap-1 text-stock-ok">
        <CheckCircle2 className="h-4 w-4" /> Subida
      </span>
    );
  if (e.estado === "fallo")
    return <span className="text-pink-600">{e.motivo ?? "Falló"}</span>;
  if (e.estado === "error")
    return (
      <span className="inline-flex items-center gap-1 text-pink-600">
        <AlertTriangle className="h-3.5 w-3.5" /> {e.motivo}
      </span>
    );
  return <span className="text-muted">Lista para subir</span>;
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
