"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import { clsx } from "@/lib/clsx";
import { eliminarCategoria, moverCategoria } from "./actions";

export default function AccionesCategoria({
  id,
  puedeSubir,
  puedeBajar,
}: {
  id: string;
  puedeSubir: boolean;
  puedeBajar: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function mover(dir: "arriba" | "abajo") {
    start(() => moverCategoria(id, dir));
  }

  function borrar() {
    setError(null);
    if (!confirm("¿Eliminar esta categoría? (No se puede si tiene productos o subcategorías)")) return;
    start(async () => {
      const r = await eliminarCategoria(id);
      if (!r.ok) setError(r.error ?? "No se pudo eliminar.");
    });
  }

  const btn = "grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors";

  return (
    <div className="flex items-center justify-end gap-1">
      {error && <span className="mr-2 max-w-[180px] text-right text-xs text-pink-600">{error}</span>}
      <button
        onClick={() => mover("arriba")}
        disabled={!puedeSubir || pending}
        aria-label="Subir"
        className={clsx(btn, puedeSubir ? "hover:bg-surface-2 hover:text-ink" : "opacity-30")}
      >
        <ChevronUp className="h-4 w-4" />
      </button>
      <button
        onClick={() => mover("abajo")}
        disabled={!puedeBajar || pending}
        aria-label="Bajar"
        className={clsx(btn, puedeBajar ? "hover:bg-surface-2 hover:text-ink" : "opacity-30")}
      >
        <ChevronDown className="h-4 w-4" />
      </button>
      <Link href={`/admin/categorias/${id}`} aria-label="Editar" className={clsx(btn, "hover:bg-surface-2 hover:text-brand-800")}>
        <Pencil className="h-4 w-4" />
      </Link>
      <button
        onClick={borrar}
        disabled={pending}
        aria-label="Eliminar"
        className={clsx(btn, "hover:bg-pink-500/10 hover:text-pink-600")}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
