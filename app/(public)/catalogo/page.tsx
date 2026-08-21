import Listado from "@/components/Listado";
import { parseSearchParams, type SearchParams } from "@/lib/params";

export const metadata = {
  title: "Catálogo",
};

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const filtros = parseSearchParams(sp);

  const buscando = Boolean(filtros.q);
  const titulo = buscando ? `Resultados para «${filtros.q}»` : "Catálogo";
  const descripcion = buscando
    ? undefined
    : "Todos los componentes disponibles. Filtra por especificación, fabricante o precio.";

  return (
    <Listado
      filtros={filtros}
      titulo={titulo}
      descripcion={descripcion}
      migas={[{ label: "Inicio", href: "/" }, { label: buscando ? "Búsqueda" : "Catálogo" }]}
    />
  );
}
