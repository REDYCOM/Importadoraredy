import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getKit } from "@/lib/kits";
import KitForm, { type ValoresKit } from "../KitForm";

export const metadata = { title: "Editar kit" };

export default async function EditarKitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kit = await getKit(id);
  if (!kit) notFound();

  const valores: ValoresKit = {
    id: kit.id,
    nombre: kit.nombre,
    grado: kit.grado ?? "",
    precio: String(kit.precio),
    items: kit.items.map((it) => ({
      producto_id: it.producto_id ?? "",
      sku: it.sku ?? "",
      nombre: it.nombre,
      cantidad: String(it.cantidad),
      precio: String(it.precio),
    })),
  };

  return (
    <div>
      <Link href="/admin/kits" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"><ArrowLeft className="h-4 w-4" /> Kits</Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Editar kit</h1>
      <div className="mt-6"><KitForm valores={valores} modo="editar" /></div>
    </div>
  );
}
