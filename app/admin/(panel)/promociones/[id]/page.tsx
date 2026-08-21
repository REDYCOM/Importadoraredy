import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getBanner } from "@/lib/admin";
import BannerForm, { type ValoresBanner } from "../BannerForm";
import { actualizarBanner } from "../actions";

export const metadata = { title: "Editar promoción" };

export default async function EditarPromocionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await getBanner(id);
  if (!b) notFound();

  const valores: ValoresBanner = {
    id: b.id,
    eyebrow: b.eyebrow ?? "",
    titulo: b.titulo,
    subtitulo: b.subtitulo ?? "",
    cta_texto: b.cta_texto ?? "",
    cta_url: b.cta_url ?? "",
    imagen_url: b.imagen_url ?? "",
    color: b.color ?? "",
    activo: b.activo,
    orden: String(b.orden),
    desde: b.desde ? b.desde.slice(0, 10) : "",
    hasta: b.hasta ? b.hasta.slice(0, 10) : "",
  };

  return (
    <div>
      <Link href="/admin/promociones" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Promociones
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Editar promoción</h1>
      <div className="mt-6">
        <BannerForm valores={valores} action={actualizarBanner} modo="editar" />
      </div>
    </div>
  );
}
