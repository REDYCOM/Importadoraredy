import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BannerForm, { type ValoresBanner } from "../BannerForm";
import { crearBanner } from "../actions";

export const metadata = { title: "Nueva promoción" };

const VACIO: ValoresBanner = {
  eyebrow: "", titulo: "", subtitulo: "", cta_texto: "", cta_url: "",
  imagen_url: "", color: "", activo: true, orden: "0", desde: "", hasta: "",
};

export default function NuevaPromocionPage() {
  return (
    <div>
      <Link href="/admin/promociones" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Promociones
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Nueva promoción</h1>
      <div className="mt-6">
        <BannerForm valores={VACIO} action={crearBanner} modo="crear" />
      </div>
    </div>
  );
}
