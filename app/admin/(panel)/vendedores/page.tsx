import { listarVendedores } from "./actions";
import VendedoresPanel from "./VendedoresPanel";

export const metadata = { title: "Vendedores" };

export default async function VendedoresPage() {
  const vendedores = await listarVendedores();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Vendedores</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Crea cuentas para tu personal de ventas. Cada vendedor ingresa con su correo y usa el POS para
        vender; no tiene acceso a la administración. Puedes desactivarlo cuando quieras.
      </p>
      <div className="mt-6">
        <VendedoresPanel inicial={vendedores} />
      </div>
    </div>
  );
}
