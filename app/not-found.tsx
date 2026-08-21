import Link from "next/link";
import { PackageSearch } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-24 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-surface-2 text-brand-700">
        <PackageSearch className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold text-ink">Página no encontrada</h1>
      <p className="mt-2 text-muted">
        El producto o la página que buscas no existe o dejó de estar disponible.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-brand-950 transition-colors hover:bg-cyan-300"
      >
        Volver al inicio
      </Link>
    </div>
  );
}
