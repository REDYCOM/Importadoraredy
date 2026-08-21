import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface Miga {
  label: string;
  href?: string;
}

export default function Breadcrumb({ migas }: { migas: Miga[] }) {
  return (
    <nav aria-label="Ruta" className="flex flex-wrap items-center gap-1 text-sm text-muted">
      {migas.map((m, i) => {
        const ultimo = i === migas.length - 1;
        return (
          <span key={i} className="inline-flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-line-strong" />}
            {m.href && !ultimo ? (
              <Link href={m.href} className="transition-colors hover:text-brand-700">
                {m.label}
              </Link>
            ) : (
              <span className={ultimo ? "font-medium text-ink-soft" : undefined}>{m.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
