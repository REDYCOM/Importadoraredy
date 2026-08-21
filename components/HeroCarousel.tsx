"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { clsx } from "@/lib/clsx";

export interface HeroSlide {
  id: string;
  eyebrow?: string;
  titulo: string;
  destacado?: string;
  subtitulo: string;
  ctaLabel: string;
  ctaHref: string;
  bg: string;
  imagen?: string | null;
  thumb: string;
}

const DUR = 6500;

export default function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setReduced(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    if (reduced || paused || count <= 1) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), DUR);
    return () => clearTimeout(t);
  }, [index, paused, reduced, count]);

  const ir = (n: number) => setIndex(((n % count) + count) % count);

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Destacados"
      className="relative isolate h-[420px] overflow-hidden rounded-2xl ring-1 ring-white/10 sm:h-[460px] lg:h-[500px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {slides.map((s, i) => {
        const activa = i === index;
        return (
          <div
            key={s.id}
            aria-hidden={!activa}
            className={clsx(
              "absolute inset-0 transition-opacity duration-700 ease-out",
              activa ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            style={{ background: s.bg }}
          >
            <div className="circuit-traces absolute inset-0 opacity-45" />

            {/* Imagen grande a la derecha (aquí van tus banners) */}
            {s.imagen && (
              <div className="absolute right-0 top-0 hidden h-full w-[56%] md:block">
                <Image
                  src={s.imagen}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 60vw, 700px"
                  className={clsx(
                    "object-cover transition-transform duration-[1200ms] ease-out",
                    activa ? "scale-100" : "scale-105",
                  )}
                />
                {/* Fusión con el degradado del slide por el borde izquierdo */}
                <div className="absolute inset-0 bg-gradient-to-r from-brand-950 via-brand-950/45 to-transparent" />
              </div>
            )}

            {/* Texto */}
            <div
              className={clsx(
                "relative flex h-full max-w-lg flex-col justify-center gap-4 px-6 pb-16 sm:px-8 lg:px-10",
                "transition-all duration-700",
                activa ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
              )}
            >
              {s.eyebrow && (
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                  {s.eyebrow}
                </span>
              )}
              <h2 className="text-3xl font-bold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
                {s.titulo}
                {s.destacado && <span className="text-cyan-400"> {s.destacado}</span>}
              </h2>
              <p className="max-w-md text-pretty text-sm text-white/80 sm:text-base">{s.subtitulo}</p>
              <Link
                href={s.ctaHref}
                className="inline-flex w-fit items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-brand-950 shadow-pop transition-all hover:gap-3 hover:bg-cyan-300"
              >
                {s.ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        );
      })}

      {/* Flechas */}
      {count > 1 && (
        <>
          <button
            onClick={() => ir(index - 1)}
            aria-label="Anterior"
            className="absolute left-3 top-1/2 z-10 hidden -translate-y-1/2 place-items-center rounded-full bg-white/10 p-2 text-white backdrop-blur transition-colors hover:bg-white/20 lg:grid"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => ir(index + 1)}
            aria-label="Siguiente"
            className="absolute right-3 top-1/2 z-10 hidden -translate-y-1/2 place-items-center rounded-full bg-white/10 p-2 text-white backdrop-blur transition-colors hover:bg-white/20 lg:grid"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Rail de miniaturas */}
      {count > 1 && (
        <div className="absolute inset-x-0 bottom-0 px-4 pb-3 sm:px-6">
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {slides.map((s, i) => {
              const activa = i === index;
              return (
                <button
                  key={s.id}
                  onClick={() => setIndex(i)}
                  aria-label={`Ir a ${s.thumb}`}
                  aria-current={activa}
                  className={clsx(
                    "group relative min-w-36 flex-1 overflow-hidden rounded-lg px-3 py-2 text-left backdrop-blur transition-colors",
                    activa ? "bg-white/15" : "bg-black/15 hover:bg-white/10",
                  )}
                >
                  <span
                    className={clsx(
                      "block truncate text-xs font-semibold",
                      activa ? "text-white" : "text-white/70",
                    )}
                  >
                    {s.thumb}
                  </span>
                  <span className="mt-1.5 block h-0.5 w-full overflow-hidden rounded-full bg-white/20">
                    {activa && (
                      <span
                        key={index}
                        className={clsx("block h-full bg-cyan-400", !reduced && "hero-progress")}
                        style={
                          reduced
                            ? { transform: "scaleX(1)" }
                            : { animationDuration: `${DUR}ms`, animationPlayState: paused ? "paused" : "running" }
                        }
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
