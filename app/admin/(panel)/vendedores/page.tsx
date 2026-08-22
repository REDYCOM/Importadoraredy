import { listarPersonal } from "./actions";
import { listarColegios } from "@/lib/kits";
import PersonalPanel from "./PersonalPanel";

export const metadata = { title: "Personal" };

export default async function PersonalPage() {
  const [personal, colegios] = await Promise.all([listarPersonal(), listarColegios()]);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Personal</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Cuentas para tu equipo. Los <strong>vendedores</strong> usan el POS con caja y arqueo; los{" "}
        <strong>profesores</strong> cobran y entregan kits escolares en los colegios que les asignes.
        Ninguno de los dos ve el panel de administración.
      </p>
      <div className="mt-6">
        <PersonalPanel inicial={personal} colegios={colegios.map((c) => ({ id: c.id, nombre: c.nombre }))} />
      </div>
    </div>
  );
}
