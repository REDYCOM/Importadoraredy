"use client";

import { useState } from "react";
import Image from "next/image";
import { clsx } from "@/lib/clsx";
import type { ImagenProducto } from "@/lib/types";

interface Props {
  imagenes: ImagenProducto[];
  fallback: string | null;
  alt: string;
}

export default function Galeria({ imagenes, fallback, alt }: Props) {
  const urls = imagenes.length > 0 ? imagenes.map((i) => i.url) : fallback ? [fallback] : [];
  const [activa, setActiva] = useState(0);
  const src = urls[activa] ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-card bg-white p-6 ring-1 ring-line">
        {src ? (
          <Image
            src={src}
            alt={alt}
            fill
            sizes="(max-width: 1024px) 100vw, 560px"
            priority
            className="object-contain"
          />
        ) : (
          <Placeholder />
        )}
      </div>

      {urls.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {urls.map((u, i) => (
            <button
              key={i}
              onClick={() => setActiva(i)}
              aria-label={`Ver imagen ${i + 1}`}
              className={clsx(
                "relative h-16 w-16 overflow-hidden rounded-lg bg-white p-1.5 ring-1 transition-all",
                i === activa ? "ring-2 ring-cyan-500" : "ring-line hover:ring-line-strong",
              )}
            >
              <Image src={u} alt="" fill sizes="64px" className="object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Placeholder() {
  return (
    <div className="flex h-full items-center justify-center text-line-strong">
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={1.2} className="h-24 w-24">
        <rect x="9" y="9" width="14" height="14" rx="2" />
        <path d="M13 9V5M19 9V5M13 27v-4M19 27v-4M9 13H5M9 19H5M27 13h-4M27 19h-4" />
      </svg>
    </div>
  );
}
