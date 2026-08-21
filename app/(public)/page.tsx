import Link from "next/link";
import { ArrowRight, CircuitBoard, Cpu, RadioTower, Zap } from "lucide-react";
import { getArbolCategorias, getBannersPublicos, getDestacados, type BannerPublico } from "@/lib/queries";
import ProductCard from "@/components/ProductCard";
import HeroCarousel, { type HeroSlide } from "@/components/HeroCarousel";
import CategoriaSidebar from "@/components/CategoriaSidebar";
import Reveal from "@/components/Reveal";
import type { CategoriaConHijos, ProductoCard } from "@/lib/types";

const ICONOS: Record<string, React.ComponentType<{ className?: string }>> = {
  "placas-shields": Cpu,
  "control-potencia": CircuitBoard,
  "energia-conversion": Zap,
  instrumentos: CircuitBoard,
  comunicacion: RadioTower,
};

const GRADIENTES = [
  "linear-gradient(120deg, #0B1B4D 0%, #241a63 55%, #7423a8 120%)",
  "linear-gradient(120deg, #0B1B4D 0%, #1E3A8A 55%, #0891b2 125%)",
  "linear-gradient(120deg, #0B1B4D 0%, #7423a8 55%, #D93B7A 130%)",
  "linear-gradient(120deg, #0B1B4D 0%, #12266b 50%, #0891b2 125%)",
];

/** Genera los slides del hero a partir de las categorías y destacados reales. */
function construirSlides(destacados: ProductoCard[], arbol: CategoriaConHijos[]): HeroSlide[] {
  const slides: HeroSlide[] = [
    {
      id: "buscar",
      eyebrow: "Importadora de componentes · Bolivia",
      titulo: "Encuentra tu componente por",
      destacado: "número de parte",
      subtitulo:
        "Componentes electrónicos con precio y disponibilidad al instante. Arma tu pedido y cotiza por WhatsApp.",
      ctaLabel: "Explorar catálogo",
      ctaHref: "/catalogo",
      bg: GRADIENTES[0],
      imagen: destacados[0]?.imagen_url ?? null,
      thumb: "El catálogo",
    },
  ];

  arbol.slice(0, 3).forEach((c, i) => {
    slides.push({
      id: c.id,
      eyebrow: c.nombre,
      titulo: c.nombre,
      subtitulo:
        c.hijos.length > 0
          ? `${c.hijos.slice(0, 3).map((h) => h.nombre).join(" · ")}.`
          : `Todo en ${c.nombre.toLowerCase()}.`,
      ctaLabel: `Ver ${c.nombre}`,
      ctaHref: `/categoria/${c.slug}`,
      bg: GRADIENTES[(i + 1) % GRADIENTES.length],
      imagen: destacados[i + 1]?.imagen_url ?? destacados[0]?.imagen_url ?? null,
      thumb: c.nombre,
    });
  });

  return slides;
}

/** Convierte los banners editables (promos) en slides del hero. */
function slidesDeBanners(banners: BannerPublico[]): HeroSlide[] {
  return banners.map((b, i) => ({
    id: `promo-${b.id}`,
    eyebrow: b.eyebrow ?? "Promoción",
    titulo: b.titulo,
    subtitulo: b.subtitulo ?? "",
    ctaLabel: b.cta_texto || "Ver más",
    ctaHref: b.cta_url || "/catalogo",
    bg: b.color || GRADIENTES[i % GRADIENTES.length],
    imagen: b.imagen_url ?? null,
    thumb: b.eyebrow || b.titulo,
  }));
}

export default async function HomePage() {
  const [arbol, destacados, banners] = await Promise.all([
    getArbolCategorias(),
    getDestacados(8),
    getBannersPublicos(),
  ]);
  // Las promos activas van primero; luego el buscador y las categorías.
  const slides = [...slidesDeBanners(banners), ...construirSlides(destacados, arbol)];

  return (
    <>
      {/* Lista de categorías + hero */}
      <section className="mx-auto w-full max-w-[1400px] px-4 pt-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-[250px_1fr]">
          <aside className="hidden lg:block">
            <CategoriaSidebar arbol={arbol} />
          </aside>
          <div className="min-w-0">
            <HeroCarousel slides={slides} />
          </div>
        </div>
      </section>

      {/* Categorías */}
      <section className="mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        <Reveal className="mb-6 flex items-end justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Explora por categoría
          </h2>
          <Link
            href="/catalogo"
            className="inline-flex items-center gap-1 text-sm font-medium text-cyan-600 hover:text-cyan-500"
          >
            Ver todo <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {arbol.map((cat, i) => (
            <Reveal key={cat.id} delay={i * 80}>
              <TarjetaCategoria cat={cat} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Destacados */}
      {destacados.length > 0 && (
        <section className="mx-auto w-full max-w-[1400px] px-4 pb-6 sm:px-6 lg:px-8">
          <Reveal className="mb-6 flex items-end justify-between">
            <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">Destacados</h2>
            <Link
              href="/catalogo?orden=nuevo"
              className="inline-flex items-center gap-1 text-sm font-medium text-cyan-600 hover:text-cyan-500"
            >
              Novedades <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {destacados.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 70}>
                <ProductCard p={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function TarjetaCategoria({ cat }: { cat: CategoriaConHijos }) {
  const Icono = ICONOS[cat.slug] ?? CircuitBoard;
  return (
    <div className="group flex h-full flex-col rounded-card bg-paper p-5 ring-1 ring-line transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card hover:ring-line-strong">
      <div className="flex items-center gap-3">
        <div className="circuit-band grid h-11 w-11 place-items-center rounded-xl text-cyan-400">
          <Icono className="h-5 w-5" />
        </div>
        <Link
          href={`/categoria/${cat.slug}`}
          className="text-base font-semibold text-ink transition-colors group-hover:text-brand-800"
        >
          {cat.nombre}
        </Link>
      </div>
      {cat.hijos.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {cat.hijos.map((h) => (
            <li key={h.id}>
              <Link
                href={`/categoria/${h.slug}`}
                className="rounded-lg bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-brand-800 hover:text-white"
              >
                {h.nombre}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
