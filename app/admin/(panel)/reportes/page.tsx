import { getReporteInventario } from "@/lib/admin";
import ReporteCliente from "./ReporteCliente";

export const metadata = { title: "Reporte de márgenes" };

export default async function ReportesPage() {
  const filas = await getReporteInventario();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Márgenes y valor de inventario</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Foto de tu inventario ahora mismo: cuánto tienes invertido, cuánto ganarías si vendes todo y
        qué productos tienen el margen apretado. Es ganancia <strong>potencial</strong> — no descuenta
        stock ni registra ventas.
      </p>
      <div className="mt-6">
        <ReporteCliente filas={filas} />
      </div>
    </div>
  );
}
