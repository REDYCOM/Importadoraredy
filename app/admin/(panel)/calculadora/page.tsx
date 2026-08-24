import Link from "next/link";
import { Settings } from "lucide-react";
import { getConfiguracion } from "@/lib/queries";
import Calculadora from "./Calculadora";

export const metadata = { title: "Calculadora de precios" };

export default async function CalculadoraPage() {
  const config = await getConfiguracion();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Calculadora de precios</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Calcula el costo real de importación (USD × tipo de cambio + gastos) y los precios que le
        corresponden según la rotación del producto. Luego aplícalos a un código con un clic.
      </p>
      {!config.tipo_cambio && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-stock-low/10 px-3 py-2 text-sm text-stock-low">
          Sin tipo de cambio guardado.
          <Link href="/admin/configuracion" className="inline-flex items-center gap-1 font-medium underline">
            <Settings className="h-3.5 w-3.5" /> Configúralo
          </Link>
          para que se cargue solo.
        </p>
      )}
      <div className="mt-6">
        <Calculadora tipoCambioInicial={config.tipo_cambio} margenes={config} />
      </div>
    </div>
  );
}
