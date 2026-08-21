import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Listado from "@/components/Listado";
import { getCategorias } from "@/lib/queries";
import { parseSearchParams, type SearchParams } from "@/lib/params";
import type { Miga } from "@/components/Breadcrumb";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cats = await getCategorias();
  const cat = cats.find((c) => c.slug === slug);
  return { title: cat ? cat.nombre : "Categoría" };
}

export default async function CategoriaPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const cats = await getCategorias();
  const categoria = cats.find((c) => c.slug === slug);
  if (!categoria) notFound();

  const padre = categoria.categoria_padre_id
    ? cats.find((c) => c.id === categoria.categoria_padre_id)
    : null;

  const filtros = parseSearchParams(sp, slug);

  const migas: Miga[] = [{ label: "Inicio", href: "/" }];
  if (padre) migas.push({ label: padre.nombre, href: `/categoria/${padre.slug}` });
  migas.push({ label: categoria.nombre });

  const buscando = Boolean(filtros.q);

  return (
    <Listado
      filtros={filtros}
      titulo={buscando ? `«${filtros.q}» en ${categoria.nombre}` : categoria.nombre}
      descripcion={
        buscando ? undefined : `Componentes en la categoría ${categoria.nombre}.`
      }
      migas={migas}
    />
  );
}
