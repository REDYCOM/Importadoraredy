import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getColegio } from "@/lib/kits";
import CierreGestion from "./CierreGestion";

export const metadata = { title: "Cerrar gestión" };

export default async function CierrePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const colegio = await getColegio(id);
  if (!colegio) notFound();

  return (
    <div>
      <Link
        href={`/admin/colegios/${id}`}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink"
      >
        <ChevronLeft className="h-4 w-4" /> {colegio.nombre}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Cerrar gestión</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Al terminar el año escolar, esto deja el colegio limpio para la promoción siguiente: borra los
        estudiantes con sus cobros y entregas, y conserva los cursos y los kits.
      </p>
      <div className="mt-6">
        <CierreGestion colegioId={id} />
      </div>
    </div>
  );
}
