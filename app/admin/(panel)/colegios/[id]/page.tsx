import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getColegio, listarKitsSimple } from "@/lib/kits";
import CursosPanel from "./CursosPanel";

export const metadata = { title: "Colegio" };

export default async function ColegioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [colegio, kits] = await Promise.all([getColegio(id), listarKitsSimple()]);
  if (!colegio) notFound();

  return (
    <div>
      <Link href="/admin/colegios" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"><ArrowLeft className="h-4 w-4" /> Colegios</Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">{colegio.nombre}</h1>
      <p className="mt-1 mb-6 text-sm text-muted">Cursos del colegio. Cada curso tiene su kit y sus estudiantes.</p>
      <CursosPanel colegioId={colegio.id} cursos={colegio.cursos} kits={kits} />
    </div>
  );
}
