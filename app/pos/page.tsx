import { redirect } from "next/navigation";
import { requireVendedor } from "@/lib/auth";
import { getConfiguracion } from "@/lib/queries";
import { cajaAbiertaId } from "./actions";
import VenderPos from "./VenderPos";

export const metadata = { title: "Vender" };

export default async function PosHome() {
  const { email, perfil } = await requireVendedor();
  // Obligatorio: sin caja abierta no se puede vender.
  if (!(await cajaAbiertaId())) redirect("/pos/caja");
  const config = await getConfiguracion();
  return (
    <VenderPos
      qrUrl={config.qr_pago_url}
      vendedor={perfil.nombre ?? email}
      direccion={config.direccion}
      reciboAnchoMm={config.recibo_ancho_mm}
    />
  );
}
