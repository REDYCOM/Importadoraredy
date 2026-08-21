import { requireVendedor } from "@/lib/auth";
import { getCajaAbierta } from "../actions";
import Caja from "./Caja";

export const metadata = { title: "Caja" };

export default async function CajaPage() {
  await requireVendedor();
  const caja = await getCajaAbierta();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Caja</h1>
      <p className="mt-1 mb-6 text-sm text-muted">Abre tu caja al empezar el turno; las ventas en efectivo entran solas. Al cerrar, cuenta el efectivo para el arqueo.</p>
      <Caja caja={caja} />
    </div>
  );
}
