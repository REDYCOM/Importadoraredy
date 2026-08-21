import { redirect } from "next/navigation";
import { requireVendedor } from "@/lib/auth";
import { cajaAbiertaId } from "../actions";
import { arbolColegios } from "./actions";
import KitsCobro from "./KitsCobro";

export const metadata = { title: "Kits escolares" };

export default async function KitsPosPage() {
  await requireVendedor();
  if (!(await cajaAbiertaId())) redirect("/pos/caja");
  const colegios = await arbolColegios();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Kits escolares</h1>
      <p className="mt-1 mb-6 text-sm text-muted">Elige colegio → curso → estudiante para cobrar su kit y registrar abonos.</p>
      <KitsCobro colegios={colegios} />
    </div>
  );
}
