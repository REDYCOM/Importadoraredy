import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listarCategoriasAdmin } from "@/lib/admin";
import CategoriaForm from "../CategoriaForm";
import { crearCategoria } from "../actions";

export const metadata = { title: "Nueva categoría" };

export default async function NuevaCategoriaPage() {
  const cats = await listarCategoriasAdmin();
  const padres = cats
    .filter((c) => !c.categoria_padre_id)
    .map((c) => ({ id: c.id, nombre: c.nombre }));

  return (
    <div>
      <Link
        href="/admin/categorias"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Categorías
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Nueva categoría</h1>
      <div className="mt-6">
        <CategoriaForm
          padres={padres}
          valores={{ nombre: "", categoria_padre_id: "", imagen_placeholder_url: "" }}
          action={crearCategoria}
          modo="crear"
        />
      </div>
    </div>
  );
}
