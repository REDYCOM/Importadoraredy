import { GraduationCap } from "lucide-react";
import { misColegios } from "./actions";
import PanelProfesor from "./PanelProfesor";

export const metadata = { title: "Kits escolares" };

export default async function ProfesorPage() {
  const colegios = await misColegios();

  if (colegios.length === 0) {
    return (
      <div className="rounded-card bg-paper p-8 text-center ring-1 ring-line">
        <GraduationCap className="mx-auto h-8 w-8 text-muted" />
        <h1 className="mt-3 text-lg font-semibold text-ink">Sin colegio asignado</h1>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">
          Tu cuenta todavía no tiene un colegio asignado. Pídele al administrador que te lo asigne
          para poder cobrar y entregar kits.
        </p>
      </div>
    );
  }

  return <PanelProfesor colegios={colegios} />;
}
