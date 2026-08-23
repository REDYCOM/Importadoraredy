import PreciosCliente from "./PreciosCliente";

export const metadata = { title: "Precios" };

export default function PreciosPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Precios</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Aquí se deciden los precios de venta, no en Importación: registrar mercadería actualiza el
        costo, y tú eliges después si el precio acompaña. La lista muestra los productos cuyo precio
        se apartó del margen que les toca por su rotación, empezando por donde más plata está en juego.
      </p>
      <div className="mt-6">
        <PreciosCliente />
      </div>
    </div>
  );
}
