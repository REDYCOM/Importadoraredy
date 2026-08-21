import { PackageSearch } from "lucide-react";
import Link from "next/link";
import type { FiltrosCatalogo } from "@/lib/types";
import { getCatalogo, getFacetas } from "@/lib/queries";
import ProductCard from "./ProductCard";
import Paginacion from "./Paginacion";
import BarraOrden from "./BarraOrden";
import FiltrosContenido from "./filtros/FiltrosContenido";
import FiltrosMovil from "./filtros/FiltrosMovil";
import Breadcrumb, { type Miga } from "./Breadcrumb";

interface Props {
  filtros: FiltrosCatalogo;
  titulo: string;
  descripcion?: string;
  migas?: Miga[];
}

export default async function Listado({ filtros, titulo, descripcion, migas }: Props) {
  const [resultado, facetasTodas] = await Promise.all([
    getCatalogo(filtros),
    getFacetas(filtros.cat),
  ]);
  // Las facetas por especificación solo tienen sentido dentro de una categoría.
  // No se expone "fabricante" (la mayoría son importados sin marca).
  const facetas = (filtros.cat ? facetasTodas : []).filter((g) => g.clave !== "fabricante");
  const { items, total, porPagina, pagina } = resultado;
  const desde = total === 0 ? 0 : (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {migas && migas.length > 0 && (
        <div className="mb-4">
          <Breadcrumb migas={migas} />
        </div>
      )}

      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{titulo}</h1>
        {descripcion && <p className="mt-1 max-w-2xl text-sm text-muted">{descripcion}</p>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[248px_1fr] lg:gap-8">
        {/* Filtros de escritorio */}
        <aside className="hidden lg:block">
          <div className="sticky top-32 rounded-card bg-paper p-4 ring-1 ring-line">
            <FiltrosContenido facetas={facetas} />
          </div>
        </aside>

        <div>
          {/* Barra de herramientas */}
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-paper px-3 py-2 ring-1 ring-line">
            <p className="text-sm text-ink-soft">
              {total > 0 ? (
                <>
                  <span className="tabular font-semibold text-ink">{total}</span> resultado
                  {total === 1 ? "" : "s"}
                  <span className="hidden text-muted sm:inline">
                    {" "}
                    · {desde}–{hasta}
                  </span>
                </>
              ) : (
                "Sin resultados"
              )}
            </p>
            <div className="flex items-center gap-2">
              <FiltrosMovil facetas={facetas} />
              <BarraOrden />
            </div>
          </div>

          {items.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                {items.map((p) => (
                  <ProductCard key={p.id} p={p} />
                ))}
              </div>
              <Paginacion total={total} porPagina={porPagina} pagina={pagina} />
            </>
          ) : (
            <VacioEstado />
          )}
        </div>
      </div>
    </div>
  );
}

function VacioEstado() {
  return (
    <div className="flex flex-col items-center justify-center rounded-card bg-paper px-6 py-20 text-center ring-1 ring-line">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-surface-2 text-brand-700">
        <PackageSearch className="h-7 w-7" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-ink">No encontramos componentes</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">
        Prueba con otro número de parte o quita algunos filtros. La búsqueda tolera espacios y
        guiones: <span className="font-mono text-ink-soft">LM 358</span> también encuentra{" "}
        <span className="font-mono text-ink-soft">LM358N</span>.
      </p>
      <Link
        href="/catalogo"
        className="mt-5 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-brand-950 transition-colors hover:bg-cyan-300"
      >
        Ver todo el catálogo
      </Link>
    </div>
  );
}
