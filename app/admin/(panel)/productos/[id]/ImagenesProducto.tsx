"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { aWebp } from "@/lib/imagen";
import { eliminarImagen, marcarPrincipal, subirImagen, type Imagen } from "./imagenes-actions";

const MAX = 4;

export default function ImagenesProducto({
  productoId,
  iniciales,
}: {
  productoId: string;
  iniciales: Imagen[];
}) {
  const [imagenes, setImagenes] = useState<Imagen[]>(iniciales);
  const [error, setError] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const libres = MAX - imagenes.length;

  async function onArchivos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (files.length === 0) return;
    setError(null);
    setSubiendo(true);
    let restantes = MAX - imagenes.length;
    for (const file of files) {
      if (restantes <= 0) {
        setError(`Solo se permiten ${MAX} imágenes por producto.`);
        break;
      }
      try {
        const webp = await aWebp(file);
        const fd = new FormData();
        fd.append("archivo", new File([webp], "imagen.webp", { type: "image/webp" }));
        const r = await subirImagen(productoId, fd);
        if (r.ok && r.imagen) {
          setImagenes((prev) => [...prev, r.imagen!]);
          restantes--;
        } else {
          setError(r.error ?? "No se pudo subir la imagen.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al procesar la imagen.");
      }
    }
    setSubiendo(false);
  }

  function eliminar(id: string) {
    start(async () => {
      const r = await eliminarImagen(id);
      if (r.ok) {
        setImagenes((prev) => {
          const quitada = prev.find((x) => x.id === id);
          const resto = prev.filter((x) => x.id !== id);
          // Si borré la principal, la primera restante pasa a principal (refleja el server).
          if (quitada?.es_principal && resto[0]) resto[0] = { ...resto[0], es_principal: true };
          return resto;
        });
      } else setError(r.error ?? "No se pudo eliminar.");
    });
  }

  function hacerPrincipal(id: string) {
    start(async () => {
      const r = await marcarPrincipal(id);
      if (r.ok) setImagenes((prev) => prev.map((x) => ({ ...x, es_principal: x.id === id })));
      else setError(r.error ?? "No se pudo marcar como principal.");
    });
  }

  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">Imágenes</h2>
        <span className="text-xs text-muted">{imagenes.length}/{MAX}</span>
      </div>
      <p className="mb-4 text-xs text-muted">
        Hasta {MAX} imágenes. Se reducen a 1200px y se guardan en WebP automáticamente. La ⭐ es la
        que se ve en el catálogo.
      </p>

      <div className="flex flex-wrap gap-3">
        {imagenes.map((img) => (
          <div key={img.id} className="group relative h-28 w-28 overflow-hidden rounded-lg ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt="" className="h-full w-full object-cover" />
            {img.es_principal && (
              <span className="absolute left-1 top-1 inline-flex items-center gap-1 rounded-md bg-cyan-500/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                <Star className="h-3 w-3 fill-current" /> Principal
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-black/45 p-1 opacity-0 transition-opacity group-hover:opacity-100">
              {!img.es_principal && (
                <button
                  onClick={() => hacerPrincipal(img.id)}
                  disabled={pending}
                  title="Marcar como principal"
                  className="rounded p-1 text-white hover:bg-white/20 disabled:opacity-50"
                >
                  <Star className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => eliminar(img.id)}
                disabled={pending}
                title="Eliminar"
                className="ml-auto rounded p-1 text-white hover:bg-pink-600/80 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        {libres > 0 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={subiendo}
            className="flex h-28 w-28 flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-line-strong text-muted transition-colors hover:border-cyan-400 hover:bg-surface-2/50 disabled:opacity-60"
          >
            {subiendo ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
            <span className="text-xs">{subiendo ? "Subiendo…" : "Agregar"}</span>
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" multiple onChange={onArchivos} className="hidden" />

      {error && <p className="mt-3 text-sm text-pink-600">{error}</p>}
    </div>
  );
}
