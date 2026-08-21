import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { logout } from "../actions";

export default function SinAccesoPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-pink-500/10 text-pink-600">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold text-ink">Sin acceso al panel</h1>
      <p className="mt-2 max-w-md text-muted">
        Tu cuenta no tiene permisos de administrador. Si crees que es un error, contacta al
        administrador para que te asigne el rol.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/"
          className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-brand-950 hover:bg-cyan-300"
        >
          Ir a la tienda
        </Link>
        <form action={logout}>
          <button className="rounded-lg px-4 py-2 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2">
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
