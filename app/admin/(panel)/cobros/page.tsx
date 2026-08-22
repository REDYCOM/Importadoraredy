import { listarPersonal } from "../vendedores/actions";
import { listarRendiciones } from "./actions";
import CobrosCliente from "./CobrosCliente";

export const metadata = { title: "Cobros" };

export default async function CobrosPage() {
  const [personal, rendiciones] = await Promise.all([listarPersonal(), listarRendiciones()]);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Cobros del personal</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Lo que recaudan los profesores en los colegios: abonos de kits y material extra, separado en
        efectivo y QR. Elige el periodo, cuenta el efectivo y guarda la rendición.
      </p>
      <div className="mt-6">
        <CobrosCliente
          personal={personal.map((p) => ({ id: p.id, nombre: p.nombre ?? p.email }))}
          rendiciones={rendiciones}
        />
      </div>
    </div>
  );
}
