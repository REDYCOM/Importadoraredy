"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { EstadoCategoria } from "./actions";

export interface ValoresCategoria {
  id?: string;
  nombre: string;
  categoria_padre_id: string;
  imagen_placeholder_url: string;
}

export interface OpcionPadre {
  id: string;
  nombre: string;
}

export default function CategoriaForm({
  padres,
  valores,
  action,
  modo,
}: {
  padres: OpcionPadre[];
  valores: ValoresCategoria;
  action: (prev: EstadoCategoria | null, fd: FormData) => Promise<EstadoCategoria>;
  modo: "crear" | "editar";
}) {
  const [estado, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="max-w-xl space-y-5 rounded-card bg-paper p-5 ring-1 ring-line sm:p-6">
      {valores.id && <input type="hidden" name="id" value={valores.id} />}

      <div>
        <Etiqueta>Nombre</Etiqueta>
        <input
          name="nombre"
          required
          defaultValue={valores.nombre}
          placeholder="Ej: Sensores"
          className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
        />
      </div>

      <div>
        <Etiqueta>Categoría padre</Etiqueta>
        <select
          name="categoria_padre_id"
          defaultValue={valores.categoria_padre_id}
          className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
        >
          <option value="">— Categoría principal (nivel 1) —</option>
          {padres.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-muted">
          Déjalo en “principal” para una categoría de primer nivel, o elige un padre para crear una
          subcategoría.
        </p>
      </div>

      <div>
        <Etiqueta>Imagen placeholder (URL) · opcional</Etiqueta>
        <input
          name="imagen_placeholder_url"
          type="url"
          defaultValue={valores.imagen_placeholder_url}
          placeholder="https://…"
          className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
        />
        <p className="mt-1 text-xs text-muted">
          Se usa en los productos de esta categoría que no tengan foto.
        </p>
      </div>

      {estado?.error && (
        <p className="rounded-lg bg-pink-500/10 px-3 py-2 text-sm text-pink-600">{estado.error}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {modo === "crear" ? "Crear categoría" : "Guardar cambios"}
        </button>
        <Link
          href="/admin/categorias"
          className="rounded-lg px-4 py-2.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-ink-soft">{children}</label>;
}
