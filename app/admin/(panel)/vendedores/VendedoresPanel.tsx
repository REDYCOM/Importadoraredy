"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, KeyRound, Loader2, Trash2, UserPlus } from "lucide-react";
import {
  alternarVendedor,
  cambiarPasswordVendedor,
  crearVendedor,
  eliminarVendedor,
  type Vendedor,
} from "./actions";

export default function VendedoresPanel({ inicial }: { inicial: Vendedor[] }) {
  const router = useRouter();
  const [estado, action, pending] = useActionState(crearVendedor, null);
  // Las cuentas de baja se guardan para siempre (el historial las nombra), así
  // que la lista muestra por defecto solo a quienes trabajan hoy.
  const [verInactivos, setVerInactivos] = useState(false);
  const activos = inicial.filter((v) => v.activo);
  const inactivos = inicial.filter((v) => !v.activo);

  // Refresca la lista cuando se crea un vendedor.
  useEffect(() => {
    if (estado?.ok) router.refresh();
  }, [estado, router]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      {/* Crear */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
          <UserPlus className="h-4 w-4" /> Nueva cuenta de vendedor
        </h2>
        <form action={action} className="space-y-4">
          <Campo label="Nombre" name="nombre" placeholder="Juan Pérez" />
          <Campo label="Correo" name="email" type="email" required placeholder="vendedor@ejemplo.com" autoComplete="off" />
          <Campo label="Contraseña" name="password" type="password" required placeholder="Mínimo 6 caracteres" autoComplete="new-password" />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Crear vendedor
          </button>
          {estado?.ok && (
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
              <Check className="h-4 w-4" /> Cuenta creada. Ya puede ingresar y vender.
            </p>
          )}
          {estado?.error && <p className="text-sm text-pink-600">{estado.error}</p>}
        </form>
        <p className="mt-4 text-xs text-muted">
          El vendedor ingresa con ese correo y contraseña y entra directo al POS (no ve el panel de
          administración).
        </p>
      </div>

      {/* Lista */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">
            Vendedores ({activos.length}
            {inactivos.length > 0 && <span className="font-normal text-muted"> · {inactivos.length} de baja</span>})
          </h2>
          {inactivos.length > 0 && (
            <button
              onClick={() => setVerInactivos((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted ring-1 ring-line hover:bg-surface-2"
            >
              {verInactivos ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {verInactivos ? "Ocultar de baja" : "Mostrar de baja"}
            </button>
          )}
        </div>

        {inicial.length === 0 ? (
          <p className="rounded-lg bg-surface-2/50 px-4 py-6 text-center text-sm text-muted">
            Aún no hay vendedores. Crea el primero a la izquierda.
          </p>
        ) : (
          <>
            {activos.length === 0 ? (
              <p className="rounded-lg bg-surface-2/50 px-4 py-6 text-center text-sm text-muted">
                Ningún vendedor en activo. Reactiva uno o crea una cuenta nueva.
              </p>
            ) : (
              <div className="divide-y divide-line/60">
                {activos.map((v) => (
                  <FilaVendedor key={v.id} v={v} />
                ))}
              </div>
            )}

            {verInactivos && inactivos.length > 0 && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">
                  Dados de baja
                </p>
                <p className="mb-2 text-xs text-muted">
                  No pueden ingresar al POS. Su nombre se conserva en ventas, movimientos y reportes.
                </p>
                <div className="divide-y divide-line/60 opacity-70">
                  {inactivos.map((v) => (
                    <FilaVendedor key={v.id} v={v} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function FilaVendedor({ v }: { v: Vendedor }) {
  const router = useRouter();
  const [activo, setActivo] = useState(v.activo);
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [cambiando, setCambiando] = useState(false);
  const [clave, setClave] = useState("");
  const [claveOk, setClaveOk] = useState(false);

  function guardarClave() {
    setError(null);
    setClaveOk(false);
    start(async () => {
      const r = await cambiarPasswordVendedor(v.id, clave);
      if (r.ok) {
        setClaveOk(true);
        setClave("");
        setCambiando(false);
      } else setError(r.error ?? "No se pudo cambiar la contraseña.");
    });
  }

  function toggle() {
    const nuevo = !activo;
    setActivo(nuevo); // optimista
    start(async () => {
      const r = await alternarVendedor(v.id, nuevo);
      if (!r.ok) setActivo(!nuevo);
      else router.refresh();
    });
  }

  function eliminar() {
    setError(null);
    start(async () => {
      const r = await eliminarVendedor(v.id);
      if (r.ok) router.refresh();
      else {
        setError(r.error ?? "No se pudo eliminar.");
        setConfirmar(false);
      }
    });
  }

  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-medium text-ink">{v.nombre || "—"}</div>
          <div className="truncate text-sm text-muted">{v.email}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            disabled={pending}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition-colors disabled:opacity-50 ${
              activo ? "bg-stock-ok/10 text-stock-ok ring-stock-ok/30" : "bg-surface-2 text-muted ring-line"
            }`}
          >
            {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {activo ? "Activo" : "Inactivo"}
          </button>
          <button
            onClick={() => { setCambiando((c) => !c); setError(null); setClaveOk(false); }}
            disabled={pending}
            aria-label="Cambiar contraseña"
            title="Cambiar contraseña"
            className="rounded-lg p-1.5 text-muted ring-1 ring-line hover:bg-surface-2 hover:text-ink disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" />
          </button>
          <button
            onClick={() => setConfirmar(true)}
            disabled={pending}
            aria-label="Eliminar"
            className="rounded-lg p-1.5 text-muted ring-1 ring-line hover:bg-pink-500/10 hover:text-pink-600 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {cambiando && (
        <div className="mt-2 rounded-lg bg-surface-2/60 px-3 py-2.5 ring-1 ring-line">
          <p className="mb-2 text-xs text-muted">
            Escribe la contraseña nueva de {v.nombre || v.email} y dísela en persona. No hace falta la anterior.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-1.5 text-sm outline-none focus-visible:border-cyan-500"
            />
            <button
              onClick={guardarClave}
              disabled={pending || clave.length < 6}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Guardar
            </button>
            <button
              onClick={() => { setCambiando(false); setClave(""); }}
              disabled={pending}
              className="rounded-lg px-2 py-1.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-white"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
      {claveOk && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
          <Check className="h-4 w-4" /> Contraseña actualizada. Ya puede entrar con la nueva.
        </p>
      )}

      {confirmar && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-pink-500/5 px-3 py-2 text-sm ring-1 ring-pink-500/20">
          <span className="text-ink-soft">¿Eliminar la cuenta de {v.nombre || v.email}?</span>
          <button onClick={eliminar} disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg bg-pink-600 px-3 py-1 text-sm font-semibold text-white hover:bg-pink-500 disabled:opacity-60">
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Sí, eliminar
          </button>
          <button onClick={() => setConfirmar(false)} disabled={pending} className="rounded-lg px-2 py-1 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2">Cancelar</button>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-pink-600">{error}</p>}
    </div>
  );
}

function Campo({
  label,
  ...rest
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink-soft">{label}</label>
      <input
        {...rest}
        className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
      />
    </div>
  );
}
