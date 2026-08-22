import { listarColegios, getColegio } from "@/lib/kits";
import ArmadoCliente from "./ArmadoCliente";

export const metadata = { title: "Armado de kits" };

export default async function ArmadoPage() {
  const lista = await listarColegios();
  const conCursos = await Promise.all(
    lista.map(async (c) => {
      const detalle = await getColegio(c.id);
      return {
        id: c.id,
        nombre: c.nombre,
        cursos: (detalle?.cursos ?? []).map((cu) => ({ id: cu.id, nombre: cu.nombre })),
      };
    }),
  );

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Armado de kits</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Los kits se arman aquí, en bodega. Abajo tienes el total de cada material que hay que preparar
        y la lista de estudiantes; al marcarlos como armados, el profesor lo ve en su panel y solo le
        queda entregarlos.
      </p>
      <div className="mt-6">
        <ArmadoCliente colegios={conCursos} />
      </div>
    </div>
  );
}
