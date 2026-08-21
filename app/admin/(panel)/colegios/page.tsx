import { listarColegios } from "@/lib/kits";
import ColegiosPanel from "./ColegiosPanel";

export const metadata = { title: "Colegios" };

export default async function ColegiosPage() {
  const colegios = await listarColegios();
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Colegios</h1>
      <p className="mt-1 mb-6 max-w-2xl text-sm text-muted">
        Colegios a los que vendes kits. Dentro de cada uno defines sus cursos, el kit de cada curso y los estudiantes.
      </p>
      <ColegiosPanel inicial={colegios} />
    </div>
  );
}
