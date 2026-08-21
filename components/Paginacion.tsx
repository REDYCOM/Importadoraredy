"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { clsx } from "@/lib/clsx";

interface Props {
  total: number;
  porPagina: number;
  pagina: number;
}

export default function Paginacion({ total, porPagina, pagina }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  if (totalPaginas <= 1) return null;

  function href(p: number): string {
    const params = new URLSearchParams(searchParams.toString());
    if (p <= 1) params.delete("pagina");
    else params.set("pagina", String(p));
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  const paginas = rango(pagina, totalPaginas);

  return (
    <nav aria-label="Paginación" className="mt-10 flex items-center justify-center gap-1.5">
      <FlechaLink habilitado={pagina > 1} href={href(pagina - 1)} label="Anterior">
        <ChevronLeft className="h-4 w-4" />
      </FlechaLink>

      {paginas.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="px-1.5 text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-current={p === pagina ? "page" : undefined}
            scroll={false}
            className={clsx(
              "grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-medium tabular transition-colors",
              p === pagina
                ? "bg-brand-800 text-white"
                : "bg-white text-ink-soft ring-1 ring-line hover:ring-line-strong",
            )}
          >
            {p}
          </Link>
        ),
      )}

      <FlechaLink habilitado={pagina < totalPaginas} href={href(pagina + 1)} label="Siguiente">
        <ChevronRight className="h-4 w-4" />
      </FlechaLink>
    </nav>
  );
}

function FlechaLink({
  habilitado,
  href,
  label,
  children,
}: {
  habilitado: boolean;
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  if (!habilitado) {
    return (
      <span
        aria-disabled
        className="grid h-9 w-9 cursor-not-allowed place-items-center rounded-lg text-line-strong ring-1 ring-line"
      >
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label={label}
      scroll={false}
      className="grid h-9 w-9 place-items-center rounded-lg bg-white text-ink-soft ring-1 ring-line transition-colors hover:ring-line-strong"
    >
      {children}
    </Link>
  );
}

function rango(actual: number, total: number): (number | "…")[] {
  const paginas: (number | "…")[] = [];
  const push = (p: number) => paginas.push(p);
  const cerca = (p: number) => Math.abs(p - actual) <= 1;

  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || cerca(p)) push(p);
    else if (paginas[paginas.length - 1] !== "…") paginas.push("…");
  }
  return paginas;
}
