import Link from "next/link";
import { Settings } from "lucide-react";
import { getConfiguracion, getArbolCategorias } from "@/lib/queries";
import ImportacionForm from "./ImportacionForm";

export const metadata = { title: "Registrar importación" };

export default async function ImportacionPage() {
  const [config, arbol] = await Promise.all([getConfiguracion(), getArbolCategorias()]);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Registrar importación</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Carga un pedido completo: elige cómo llega (avión o barco), pon los datos del envío una sola
        vez, agrega los productos con su costo en USD y cantidad, y el sistema calcula el costo
        landed y suma todo al stock. Los precios de venta no se tocan: se revisan en Precios.
      </p>
      {!config.tipo_cambio && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-stock-low/10 px-3 py-2 text-sm text-stock-low">
          Sin tipo de cambio guardado.
          <Link href="/admin/configuracion" className="inline-flex items-center gap-1 font-medium underline">
            <Settings className="h-3.5 w-3.5" /> Configúralo
          </Link>
        </p>
      )}
      <div className="mt-6">
        <ImportacionForm
          arbol={arbol}
          tipoCambioInicial={config.tipo_cambio}
          tarifaInicial={config.tarifa_flete_gramo_usd}
          comisionInicial={config.comision_pct}
          impuestosInicial={config.impuestos_pct}
          margenes={config}
        />
      </div>
    </div>
  );
}
