"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, GraduationCap, KeyRound, Loader2, ShoppingCart, Trash2, UserPlus } from "lucide-react";
import {
  alternarPersonal,
  asignarColegios,
  cambiarPassword,
  crearPersonal,
  eliminarPersonal,
  type ColegioRef,
  type Personal,
  type RolPersonal,
} from "./actions";

interface Props {
  inicial: Personal[];
  colegios: ColegioRef[];
}

export default function PersonalPanel({ inicial, colegios }: Props) {
  const router = useRouter();
  const [estado, action, pending] = useActionState(crearPersonal, null);
  const [rol, setRol] = useState<RolPersonal>("vendedor");
  // Las cuentas de baja se guardan para siempre (el historial las nombra), así
  // que la lista muestra por defecto solo a quienes trabajan hoy.
  const [verInactivos, setVerInactivos] = useState(false);
  const activos = inicial.filter((p) => p.activo);
  const inactivos = inicial.filter((p) => !p.activo);

  useEffect(() => {
    if (estado?.ok) router.refresh();
  }, [estado, router]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      {/* Crear */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
          <UserPlus className="h-4 w-4" /> Nueva cuenta
        </h2>
        <form action={action} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-soft">Tipo de cuenta</label>
            <div className="grid grid-cols-2 gap-2">
              <OpcionRol
                valor="vendedor"
                actual={rol}
                onSelect={setRol}
                icono={<ShoppingCart className="h-4 w-4" />}
                titulo="Vendedor"
                detalle="Usa el POS, abre caja y vende del inventario."
              />
              <OpcionRol
                valor="profesor"
                actual={rol}
                onSelect={setRol}
                icono={<GraduationCap className="h-4 w-4" />}
                titulo="Profesor"
                detalle="Cobra y entrega kits en su colegio. Sin caja."
              />
            </div>
            <input type="hidden" name="rol" value={rol} />
          </div>

          <Campo label="Nombre" name="nombre" placeholder="Juan Pérez" />
          <Campo label="Correo" name="email" type="email" required placeholder="persona@ejemplo.com" autoComplete="off" />
          <Campo label="Contraseña" name="password" type="password" required placeholder="Mínimo 6 caracteres" autoComplete="new-password" />

          {rol === "profesor" && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-soft">Colegios asignados</label>
              {colegios.length === 0 ? (
                <p className="rounded-lg bg-surface-2/60 px-3 py-2 text-xs text-muted">
                  Aún no hay colegios. Crea uno en la sección Colegios antes de dar de alta a un profesor.
                </p>
              ) : (
                <div className="space-y-1.5 rounded-lg bg-surface-2/40 p-3">
                  {colegios.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                      <input type="checkbox" name="colegios" value={c.id} className="h-4 w-4 accent-cyan-500" />
                      {c.nombre}
                    </label>
                  ))}
                </div>
              )}
              <p className="mt-1.5 text-xs text-muted">Solo verá los estudiantes de estos colegios.</p>
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Crear cuenta
          </button>
          {estado?.ok && (
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
              <Check className="h-4 w-4" /> Cuenta creada. Ya puede ingresar.
            </p>
          )}
          {estado?.error && <p className="text-sm text-pink-600">{estado.error}</p>}
        </form>
      </div>

      {/* Lista */}
      <div className="rounded-card bg-paper p-5 ring-1 ring-line">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">
            Personal ({activos.length}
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
            Aún no hay cuentas. Crea la primera a la izquierda.
          </p>
        ) : (
          <>
            {activos.length === 0 ? (
              <p className="rounded-lg bg-surface-2/50 px-4 py-6 text-center text-sm text-muted">
                Nadie en activo. Reactiva una cuenta o crea una nueva.
              </p>
            ) : (
              <div className="divide-y divide-line/60">
                {activos.map((p) => (
                  <Fila key={p.id} p={p} colegios={colegios} />
                ))}
              </div>
            )}

            {verInactivos && inactivos.length > 0 && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Dados de baja</p>
                <p className="mb-2 text-xs text-muted">
                  No pueden ingresar. Su nombre se conserva en ventas, cobros y reportes.
                </p>
                <div className="divide-y divide-line/60 opacity-70">
                  {inactivos.map((p) => (
                    <Fila key={p.id} p={p} colegios={colegios} />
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

function Fila({ p, colegios }: { p: Personal; colegios: ColegioRef[] }) {
  const router = useRouter();
  const [activo, setActivo] = useState(p.activo);
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [cambiando, setCambiando] = useState(false);
  const [clave, setClave] = useState("");

  const [editando, setEditando] = useState(false);
  const [sel, setSel] = useState<string[]>(p.colegios.map((c) => c.id));

  function limpiar() {
    setError(null);
    setOk(null);
  }

  function toggle() {
    const nuevo = !activo;
    setActivo(nuevo); // optimista
    start(async () => {
      const r = await alternarPersonal(p.id, nuevo);
      if (!r.ok) setActivo(!nuevo);
      else router.refresh();
    });
  }

  function guardarClave() {
    limpiar();
    start(async () => {
      const r = await cambiarPassword(p.id, clave);
      if (r.ok) {
        setOk("Contraseña actualizada. Ya puede entrar con la nueva.");
        setClave("");
        setCambiando(false);
      } else setError(r.error ?? "No se pudo cambiar la contraseña.");
    });
  }

  function guardarColegios() {
    limpiar();
    start(async () => {
      const r = await asignarColegios(p.id, sel);
      if (r.ok) {
        setOk("Colegios actualizados.");
        setEditando(false);
        router.refresh();
      } else setError(r.error ?? "No se pudo guardar.");
    });
  }

  function eliminar() {
    limpiar();
    start(async () => {
      const r = await eliminarPersonal(p.id);
      if (r.ok) router.refresh();
      else {
        setError(r.error ?? "No se pudo eliminar.");
        setConfirmar(false);
      }
    });
  }

  const esProfesor = p.rol === "profesor";

  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium text-ink">{p.nombre || "—"}</span>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                esProfesor ? "bg-violet-500/10 text-violet-700" : "bg-cyan-500/10 text-cyan-700"
              }`}
            >
              {esProfesor ? <GraduationCap className="h-3 w-3" /> : <ShoppingCart className="h-3 w-3" />}
              {esProfesor ? "Profesor" : "Vendedor"}
            </span>
          </div>
          <div className="truncate text-sm text-muted">{p.email}</div>
          {esProfesor && (
            <button
              onClick={() => { setEditando((e) => !e); limpiar(); }}
              className="mt-0.5 truncate text-xs text-brand-700 hover:underline"
            >
              {p.colegios.length > 0 ? p.colegios.map((c) => c.nombre).join(" · ") : "Sin colegio asignado"}
            </button>
          )}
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
            onClick={() => { setCambiando((c) => !c); limpiar(); }}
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

      {editando && (
        <div className="mt-2 rounded-lg bg-surface-2/60 px-3 py-2.5 ring-1 ring-line">
          <p className="mb-2 text-xs text-muted">Colegios que puede atender:</p>
          <div className="space-y-1.5">
            {colegios.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={sel.includes(c.id)}
                  onChange={(e) =>
                    setSel((s) => (e.target.checked ? [...s, c.id] : s.filter((x) => x !== c.id)))
                  }
                  className="h-4 w-4 accent-cyan-500"
                />
                {c.nombre}
              </label>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button
              onClick={guardarColegios}
              disabled={pending || sel.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Guardar
            </button>
            <button
              onClick={() => { setEditando(false); setSel(p.colegios.map((c) => c.id)); }}
              disabled={pending}
              className="rounded-lg px-2 py-1.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-white"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {cambiando && (
        <div className="mt-2 rounded-lg bg-surface-2/60 px-3 py-2.5 ring-1 ring-line">
          <p className="mb-2 text-xs text-muted">
            Escribe la contraseña nueva de {p.nombre || p.email} y dísela en persona. No hace falta la anterior.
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

      {confirmar && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-pink-500/5 px-3 py-2 text-sm ring-1 ring-pink-500/20">
          <span className="text-ink-soft">¿Eliminar la cuenta de {p.nombre || p.email}?</span>
          <button
            onClick={eliminar}
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-pink-600 px-3 py-1 text-sm font-semibold text-white hover:bg-pink-500 disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Sí, eliminar
          </button>
          <button
            onClick={() => setConfirmar(false)}
            disabled={pending}
            className="rounded-lg px-2 py-1 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2"
          >
            Cancelar
          </button>
        </div>
      )}

      {ok && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-stock-ok">
          <Check className="h-4 w-4" /> {ok}
        </p>
      )}
      {error && <p className="mt-2 text-sm text-pink-600">{error}</p>}
    </div>
  );
}

function OpcionRol({
  valor,
  actual,
  onSelect,
  icono,
  titulo,
  detalle,
}: {
  valor: RolPersonal;
  actual: RolPersonal;
  onSelect: (r: RolPersonal) => void;
  icono: React.ReactNode;
  titulo: string;
  detalle: string;
}) {
  const activo = actual === valor;
  return (
    <button
      type="button"
      onClick={() => onSelect(valor)}
      className={`rounded-lg p-3 text-left ring-1 transition-colors ${
        activo ? "bg-brand-800/5 ring-brand-700" : "bg-white ring-line hover:bg-surface-2"
      }`}
    >
      <span className={`flex items-center gap-1.5 text-sm font-semibold ${activo ? "text-brand-800" : "text-ink"}`}>
        {icono} {titulo}
      </span>
      <span className="mt-0.5 block text-xs text-muted">{detalle}</span>
    </button>
  );
}

function Campo({ label, ...rest }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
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
