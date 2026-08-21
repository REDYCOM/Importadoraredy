import Link from "next/link";
import { Suspense } from "react";
import Logo from "@/components/Logo";
import LoginForm from "./LoginForm";

export const metadata = { title: "Ingresar al panel" };

export default function LoginPage() {
  return (
    <div className="circuit-band circuit-traces flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <Logo className="mb-8" imgClassName="h-16 w-auto" />

      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-pop sm:p-8">
        <h1 className="text-xl font-semibold text-ink">Panel de administración</h1>
        <p className="mt-1 text-sm text-muted">Ingresa con tu cuenta autorizada.</p>
        <Suspense fallback={<div className="mt-6 h-56" />}>
          <LoginForm />
        </Suspense>
      </div>

      <Link href="/" className="mt-6 text-sm text-white/80 hover:text-white">
        ← Volver a la tienda
      </Link>
    </div>
  );
}
