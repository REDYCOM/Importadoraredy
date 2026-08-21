import Link from "next/link";
import { CornerDownRight, Plus } from "lucide-react";
import { listarCategoriasAdmin, type CategoriaAdmin } from "@/lib/admin";
import AccionesCategoria from "./AccionesCategoria";

export const metadata = { title: "Categorías" };

export default async function CategoriasPage() {
  const cats = await listarCategoriasAdmin();
  const padres = cats
    .filter((c) => !c.categoria_padre_id)
    .sort((a, b) => a.orden - b.orden);
  const hijosDe = (id: string) =>
    cats.filter((c) => c.categoria_padre_id === id).sort((a, b) => a.orden - b.orden);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Categorías</h1>
          <p className="mt-0.5 text-sm text-muted">Jerarquía de dos niveles. Reordena con las flechas.</p>
        </div>
        <Link
          href="/admin/categorias/nueva"
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-brand-950 transition-colors hover:bg-cyan-300"
        >
          <Plus className="h-4 w-4" /> Nueva categoría
        </Link>
      </div>

      {padres.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
          Aún no hay categorías. Crea la primera.
        </div>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-card bg-paper ring-1 ring-line">
          {padres.map((p, i) => {
            const hijos = hijosDe(p.id);
            return (
              <div key={p.id}>
                <Fila cat={p} nivel={0} puedeSubir={i > 0} puedeBajar={i < padres.length - 1} />
                {hijos.map((h, j) => (
                  <Fila
                    key={h.id}
                    cat={h}
                    nivel={1}
                    puedeSubir={j > 0}
                    puedeBajar={j < hijos.length - 1}
                  />
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Fila({
  cat,
  nivel,
  puedeSubir,
  puedeBajar,
}: {
  cat: CategoriaAdmin;
  nivel: 0 | 1;
  puedeSubir: boolean;
  puedeBajar: boolean;
}) {
  return (
    <div className={nivel === 1 ? "bg-surface-2/30" : ""}>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className={`flex min-w-0 flex-1 items-center gap-2 ${nivel === 1 ? "pl-6" : ""}`}>
          {nivel === 1 && <CornerDownRight className="h-4 w-4 shrink-0 text-line-strong" />}
          <div className="min-w-0">
            <div className={`truncate ${nivel === 0 ? "font-semibold text-ink" : "text-ink-soft"}`}>
              {cat.nombre}
            </div>
            <div className="truncate font-mono text-xs text-muted">/{cat.slug}</div>
          </div>
        </div>
        <span className="tabular shrink-0 rounded-md bg-surface-2 px-2 py-0.5 text-xs text-muted">
          {cat.num_productos} prod.
        </span>
        <AccionesCategoria id={cat.id} puedeSubir={puedeSubir} puedeBajar={puedeBajar} />
      </div>
    </div>
  );
}
