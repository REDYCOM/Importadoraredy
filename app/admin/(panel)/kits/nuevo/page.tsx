import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import KitForm, { type ValoresKit } from "../KitForm";

export const metadata = { title: "Nuevo kit" };

const VACIO: ValoresKit = { nombre: "", grado: "", precio: "0", items: [] };

export default function NuevoKitPage() {
  return (
    <div>
      <Link href="/admin/kits" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"><ArrowLeft className="h-4 w-4" /> Kits</Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Nuevo kit</h1>
      <div className="mt-6"><KitForm valores={VACIO} modo="crear" /></div>
    </div>
  );
}
