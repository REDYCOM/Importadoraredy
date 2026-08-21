import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCategoriaAdmin, listarCategoriasAdmin } from "@/lib/admin";
import CategoriaForm from "../CategoriaForm";
import { actualizarCategoria } from "../actions";

export const metadata = { title: "Editar categoría" };

export default async function EditarCategoriaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [cat, todas] = await Promise.all([getCategoriaAdmin(id), listarCategoriasAdmin()]);
  if (!cat) notFound();

  // Padres posibles: categorías de primer nivel, excepto la propia.
  const padres = todas
    .filter((c) => !c.categoria_padre_id && c.id !== id)
    .map((c) => ({ id: c.id, nombre: c.nombre }));

  return (
    <div>
      <Link
        href="/admin/categorias"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Categorías
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Editar categoría</h1>
      <div className="mt-6">
        <CategoriaForm
          padres={padres}
          valores={{
            id: cat.id,
            nombre: cat.nombre,
            categoria_padre_id: cat.categoria_padre_id ?? "",
            imagen_placeholder_url: cat.imagen_placeholder_url ?? "",
          }}
          action={actualizarCategoria}
          modo="editar"
        />
      </div>
    </div>
  );
}
