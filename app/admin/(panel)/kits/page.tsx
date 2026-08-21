import Link from "next/link";
import { Plus } from "lucide-react";
import { listarKits } from "@/lib/kits";
import KitFila from "./KitFila";

export const metadata = { title: "Kits" };

export default async function KitsPage() {
  const kits = await listarKits();
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Kits escolares</h1>
          <p className="mt-0.5 max-w-2xl text-sm text-muted">Plantillas de kit: los materiales son productos reales del inventario. Luego asignas un kit a cada curso.</p>
        </div>
        <Link href="/admin/kits/nuevo" className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-brand-950 hover:bg-cyan-300"><Plus className="h-4 w-4" /> Nuevo kit</Link>
      </div>
      {kits.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">Aún no hay kits. Crea el primero.</div>
      ) : (
        <div className="divide-y divide-line/60 overflow-hidden rounded-card bg-paper px-4 ring-1 ring-line">
          {kits.map((k) => <KitFila key={k.id} k={k} />)}
        </div>
      )}
    </div>
  );
}
