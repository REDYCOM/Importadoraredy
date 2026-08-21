import { redirect } from "next/navigation";
import { requireVendedor } from "@/lib/auth";
import { cajaAbiertaId, ventasRecientesPos } from "../actions";
import Devoluciones from "./Devoluciones";

export const metadata = { title: "Devoluciones" };

export default async function DevolucionesPage() {
  await requireVendedor();
  if (!(await cajaAbiertaId())) redirect("/pos/caja");
  const ventas = await ventasRecientesPos();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Devoluciones</h1>
      <p className="mt-1 mb-6 text-sm text-muted">Elige una venta reciente y devuelve los productos que trae el cliente.</p>
      <Devoluciones inicial={ventas} />
    </div>
  );
}
