import { LogOut } from "lucide-react";
import { requireProfesor } from "@/lib/auth";
import { logout } from "../admin/actions";

export default async function ProfesorLayout({ children }: { children: React.ReactNode }) {
  const { email, perfil } = await requireProfesor();

  return (
    <div className="min-h-dvh bg-surface">
      <header className="circuit-band sticky top-0 z-40 text-white">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3 px-4 py-3">
          <span className="flex items-center gap-2 font-semibold">
            Kits<span className="text-cyan-400">escolares</span>
          </span>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/90">
              Profesor
            </span>
            <span className="hidden text-sm text-white/80 sm:inline">{perfil.nombre ?? email}</span>
            <form action={logout}>
              <button className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/20">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] px-4 py-6">{children}</main>
    </div>
  );
}
