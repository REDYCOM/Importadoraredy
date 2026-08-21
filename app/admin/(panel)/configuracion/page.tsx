import { getConfiguracion } from "@/lib/queries";
import { productoEjemploPrecio } from "@/lib/admin";
import Link from "next/link";
import { ArrowRight, Megaphone } from "lucide-react";
import BackupCard from "./BackupCard";
import ConfigForm from "./ConfigForm";
import QRUploader from "./QRUploader";
import ReajusteTC from "./ReajusteTC";

export const metadata = { title: "Configuración" };

export default async function ConfiguracionPage() {
  const [config, ejemplo] = await Promise.all([getConfiguracion(), productoEjemploPrecio()]);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Configuración</h1>
      <p className="mt-1 text-muted">
        Estos datos alimentan el carrito, los botones de WhatsApp y los widgets sociales del sitio.
      </p>
      <Link
        href="/admin/promociones"
        className="mt-6 flex items-center gap-4 rounded-card bg-paper p-5 ring-1 ring-line transition-all hover:-translate-y-0.5 hover:shadow-card"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-400/15 text-cyan-600">
          <Megaphone className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">Panel principal de la tienda</span>
          <span className="block text-sm text-muted">Crea y edita las promociones/banners de la portada (imágenes, títulos, textos).</span>
        </span>
        <ArrowRight className="h-5 w-5 text-cyan-600" />
      </Link>

      <div className="mt-6 rounded-card bg-paper p-5 ring-1 ring-line sm:p-6">
        <ConfigForm inicial={config} />
      </div>
      <QRUploader url={config.qr_pago_url} />
      <ReajusteTC tcActual={config.tipo_cambio} ejemplo={ejemplo} />
      <BackupCard />
    </div>
  );
}
