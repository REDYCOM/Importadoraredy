import Link from "next/link";
import { Plus } from "lucide-react";
import { listarBanners } from "@/lib/admin";
import BannerFila from "./BannerFila";

export const metadata = { title: "Promociones" };

export default async function PromocionesPage() {
  const banners = await listarBanners();

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Promociones del panel principal</h1>
          <p className="mt-0.5 max-w-2xl text-sm text-muted">
            Crea banners para el carrusel de la portada (ofertas de temporada, eventos). Actívalos, ordénalos
            o prográmalos por fechas. Los activos y vigentes aparecen primero.
          </p>
        </div>
        <Link href="/admin/promociones/nueva" className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-brand-950 hover:bg-cyan-300">
          <Plus className="h-4 w-4" /> Nueva promoción
        </Link>
      </div>

      {banners.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
          Aún no hay promociones. El panel muestra el hero por defecto (categorías y destacados).
        </div>
      ) : (
        <div className="divide-y divide-line/60 overflow-hidden rounded-card bg-paper ring-1 ring-line">
          {banners.map((b) => (
            <BannerFila key={b.id} b={b} />
          ))}
        </div>
      )}
    </div>
  );
}
