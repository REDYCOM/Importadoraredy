import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurso, listarKitsSimple } from "@/lib/kits";
import CursoDetalle from "./CursoDetalle";

export const metadata = { title: "Curso" };

export default async function CursoPage({ params }: { params: Promise<{ id: string; cursoId: string }> }) {
  const { id, cursoId } = await params;
  const [curso, kits] = await Promise.all([getCurso(cursoId), listarKitsSimple()]);
  if (!curso) notFound();

  return (
    <div>
      <Link href={`/admin/colegios/${id}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"><ArrowLeft className="h-4 w-4" /> {curso.colegio_nombre}</Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">{curso.nombre} {curso.nivel && <span className="text-lg font-normal text-muted">· {curso.nivel}</span>}</h1>
      <p className="mt-1 mb-6 text-sm text-muted">Asigna el kit y gestiona los estudiantes de este curso.</p>
      <CursoDetalle cursoId={curso.id} kitId={curso.kit_id} kits={kits} estudiantes={curso.estudiantes} />
    </div>
  );
}
