import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getColegio } from "@/lib/kits";
import ImportarEstudiantes from "./ImportarEstudiantes";

export const metadata = { title: "Importar estudiantes" };

export default async function ImportarPage({ params }: { params: Promise<{ id: string }> }) {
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
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Importar estudiantes</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Carga la lista completa del colegio desde una planilla. Para uno o dos alumnos nuevos es más
        rápido agregarlos a mano dentro del curso.
      </p>
      <div className="mt-6">
        <ImportarEstudiantes colegioId={id} colegioNombre={colegio.nombre} />
      </div>
    </div>
  );
}
