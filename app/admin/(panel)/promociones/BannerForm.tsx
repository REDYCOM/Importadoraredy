"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { subirImagenBanner, type EstadoBanner } from "./actions";

export const FONDOS = [
  { label: "Azul · Morado", css: "linear-gradient(120deg, #0B1B4D 0%, #241a63 55%, #7423a8 120%)" },
  { label: "Azul · Cian", css: "linear-gradient(120deg, #0B1B4D 0%, #1E3A8A 55%, #0891b2 125%)" },
  { label: "Azul · Rosa", css: "linear-gradient(120deg, #0B1B4D 0%, #7423a8 55%, #D93B7A 130%)" },
  { label: "Azul profundo", css: "linear-gradient(120deg, #0B1B4D 0%, #12266b 50%, #0891b2 125%)" },
];

export interface ValoresBanner {
  id?: string;
  eyebrow: string;
  titulo: string;
  subtitulo: string;
  cta_texto: string;
  cta_url: string;
  imagen_url: string;
  color: string;
  activo: boolean;
  orden: string;
  desde: string;
  hasta: string;
}

export default function BannerForm({
  valores,
  action,
  modo,
}: {
  valores: ValoresBanner;
  action: (prev: EstadoBanner | null, fd: FormData) => Promise<EstadoBanner>;
  modo: "crear" | "editar";
}) {
  const [estado, formAction, pending] = useActionState(action, null);
  const [imagen, setImagen] = useState(valores.imagen_url);
  const [subiendo, setSubiendo] = useState(false);
  const [errImg, setErrImg] = useState<string | null>(null);
  const [color, setColor] = useState(valores.color || FONDOS[0].css);
  const [titulo, setTitulo] = useState(valores.titulo);
  const [eyebrow, setEyebrow] = useState(valores.eyebrow);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErrImg(null);
    setSubiendo(true);
    const fd = new FormData();
    fd.append("archivo", f);
    const r = await subirImagenBanner(fd);
    setSubiendo(false);
    if (r.ok && r.url) setImagen(r.url);
    else setErrImg(r.error ?? "No se pudo subir.");
  }

  return (
    <form action={formAction} className="space-y-6">
      {valores.id && <input type="hidden" name="id" value={valores.id} />}
      <input type="hidden" name="imagen_url" value={imagen} />
      <input type="hidden" name="color" value={color} />

      {/* Vista previa */}
      <div className="overflow-hidden rounded-2xl ring-1 ring-line" style={{ background: color }}>
        <div className="relative flex h-40 items-center">
          {imagen && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imagen} alt="" className="absolute right-0 top-0 h-full w-1/2 object-cover" />
          )}
          <div className="relative z-10 max-w-[60%] px-6">
            {eyebrow && <div className="text-[10px] font-semibold uppercase tracking-widest text-cyan-300">{eyebrow}</div>}
            <div className="mt-1 text-xl font-bold text-white">{titulo || "Título de la promoción"}</div>
          </div>
          {imagen && <div className="absolute inset-0 bg-gradient-to-r from-brand-950/80 via-brand-950/30 to-transparent" />}
        </div>
      </div>

      <Seccion titulo="Contenido">
        <Campo label="Etiqueta (arriba del título)" name="eyebrow" defaultValue={valores.eyebrow} onValue={setEyebrow} placeholder="Oferta de temporada" />
        <Campo label="Título" name="titulo" defaultValue={valores.titulo} onValue={setTitulo} required placeholder="20% en sensores" />
        <div>
          <Etiqueta>Texto</Etiqueta>
          <textarea name="subtitulo" defaultValue={valores.subtitulo} rows={2} placeholder="Solo por esta semana…" className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Texto del botón" name="cta_texto" defaultValue={valores.cta_texto} placeholder="Ver ofertas" />
          <Campo label="Enlace del botón" name="cta_url" defaultValue={valores.cta_url} placeholder="/catalogo" />
        </div>
      </Seccion>

      <Seccion titulo="Imagen y color">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid h-24 w-40 place-items-center overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line">
            {imagen ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imagen} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus className="h-7 w-7 text-muted/40" />
            )}
          </div>
          <div className="space-y-2">
            <input ref={inputRef} type="file" accept="image/*" onChange={onArchivo} className="hidden" />
            <button type="button" onClick={() => inputRef.current?.click()} disabled={subiendo} className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
              {subiendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {imagen ? "Cambiar imagen" : "Subir imagen"}
            </button>
            {imagen && (
              <button type="button" onClick={() => setImagen("")} className="ml-2 inline-flex items-center gap-1 text-sm text-pink-600 hover:underline">
                <X className="h-3.5 w-3.5" /> Quitar
              </button>
            )}
            {errImg && <p className="text-sm text-pink-600">{errImg}</p>}
          </div>
        </div>
        <div>
          <Etiqueta>Color de fondo</Etiqueta>
          <div className="flex flex-wrap gap-2">
            {FONDOS.map((f) => (
              <button key={f.css} type="button" onClick={() => setColor(f.css)} title={f.label} className={`h-9 w-16 rounded-lg ring-2 ${color === f.css ? "ring-cyan-500" : "ring-transparent"}`} style={{ background: f.css }} />
            ))}
          </div>
        </div>
      </Seccion>

      <Seccion titulo="Publicación">
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo label="Orden" name="orden" defaultValue={valores.orden} type="number" ayuda="Menor = primero." />
          <Campo label="Desde (opcional)" name="desde" defaultValue={valores.desde} type="date" ayuda="Programar inicio." />
          <Campo label="Hasta (opcional)" name="hasta" defaultValue={valores.hasta} type="date" ayuda="Programar fin." />
        </div>
        <label className="flex items-center gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" name="activo" defaultChecked={valores.activo} className="h-4 w-4 accent-cyan-500" />
          Activo (visible en la portada)
        </label>
      </Seccion>

      {estado?.error && <p className="rounded-lg bg-pink-500/10 px-3 py-2 text-sm text-pink-600">{estado.error}</p>}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {modo === "crear" ? "Crear promoción" : "Guardar cambios"}
        </button>
        <Link href="/admin/promociones" className="rounded-lg px-4 py-2.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2">Cancelar</Link>
      </div>
    </form>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <h2 className="mb-4 text-sm font-semibold text-ink">{titulo}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}
function Etiqueta({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-ink-soft">{children}</label>;
}
function Campo({
  label,
  ayuda,
  onValue,
  ...rest
}: { label: string; ayuda?: string; onValue?: (v: string) => void } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <Etiqueta>{label}</Etiqueta>
      <input {...rest} onChange={(e) => onValue?.(e.target.value)} className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500" />
      {ayuda && <p className="mt-1 text-xs text-muted">{ayuda}</p>}
    </div>
  );
}
