import Link from "next/link";
import { LogOut, Store } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";
import AdminNav from "@/components/AdminNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { email, perfil } = await requireAdmin();

  return (
    <div className="min-h-dvh bg-surface">
      <header className="circuit-band sticky top-0 z-40 text-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/admin" className="flex items-center gap-2 font-semibold">
            Importadora<span className="text-cyan-400">REDY</span>
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs font-medium text-white/80">
              Admin
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden text-sm text-white/80 sm:inline">{perfil.nombre ?? email}</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-white/90 transition-colors hover:bg-white/10"
            >
              <Store className="h-4 w-4" />
              <span className="hidden sm:inline">Ver tienda</span>
            </Link>
            <form action={logout}>
              <button className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/20">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
        <aside className="lg:w-56 lg:shrink-0">
          <div className="lg:sticky lg:top-24">
            <AdminNav />
          </div>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
