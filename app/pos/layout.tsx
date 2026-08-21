import Link from "next/link";
import { GraduationCap, LogOut, RotateCcw, ShoppingCart, Wallet } from "lucide-react";
import { requireVendedor } from "@/lib/auth";
import { cajaAbiertaId } from "./actions";
import { logout } from "../admin/actions";

export default async function PosLayout({ children }: { children: React.ReactNode }) {
  const { email, perfil } = await requireVendedor();
  const cajaAbierta = !!(await cajaAbiertaId());

  return (
    <div className="min-h-dvh bg-surface">
      <header className="circuit-band sticky top-0 z-40 text-white">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-2 font-semibold sm:flex">
              Importadora<span className="text-cyan-400">REDY</span>
            </span>
            <nav className="flex items-center gap-1">
              {cajaAbierta && (
                <>
                  <Link href="/pos" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white/90 transition-colors hover:bg-white/10">
                    <ShoppingCart className="h-4 w-4" /> Vender
                  </Link>
                  <Link href="/pos/devoluciones" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white/90 transition-colors hover:bg-white/10">
                    <RotateCcw className="h-4 w-4" /> Devoluciones
                  </Link>
                  <Link href="/pos/kits" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white/90 transition-colors hover:bg-white/10">
                    <GraduationCap className="h-4 w-4" /> Kits
                  </Link>
                </>
              )}
              <Link href="/pos/caja" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white/90 transition-colors hover:bg-white/10">
                <Wallet className="h-4 w-4" /> Caja
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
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
