"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { CategoriaConHijos } from "@/lib/types";
import type { EstadoProducto } from "./actions";

export interface ValoresForm {
  id?: string;
  sku: string;
  nombre: string;
  descripcion: string;
  categoria_id: string;
  precio_costo: string;
  precio_venta: string;
  precio_mayor: string;
  precio_escolar: string;
  stock_minimo: string;
  peso_gramos: string;
  ubicacion: string;
  margen: string;
  encapsulado: string;
  datasheet_url: string;
  unidad_de_venta: string;
  especificacionesTexto: string;
  visible_en_web: boolean;
  destacado: boolean;
}

export default function ProductoForm({
  arbol,
  valores,
  action,
  modo,
}: {
  arbol: CategoriaConHijos[];
  valores: ValoresForm;
  action: (prev: EstadoProducto | null, fd: FormData) => Promise<EstadoProducto>;
  modo: "crear" | "editar";
}) {
  const [estado, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="space-y-6">
      {valores.id && <input type="hidden" name="id" value={valores.id} />}

      <Seccion titulo="Datos básicos">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Código (SKU)" name="sku" defaultValue={valores.sku} required />
          <div>
            <Etiqueta>Categoría</Etiqueta>
            <select
              name="categoria_id"
              defaultValue={valores.categoria_id}
              className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
            >
              <option value="">— Sin categoría —</option>
              {arbol.map((p) => (
                <optgroup key={p.id} label={p.nombre}>
                  {p.hijos.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.nombre}
                    </option>
                  ))}
                  <option value={p.id}>{p.nombre} (general)</option>
                </optgroup>
              ))}
            </select>
          </div>
        </div>
        <Campo label="Nombre" name="nombre" defaultValue={valores.nombre} required />
        <div>
          <Etiqueta>Descripción</Etiqueta>
          <textarea
            name="descripcion"
            defaultValue={valores.descripcion}
            rows={3}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
          />
        </div>
      </Seccion>

      <Seccion titulo="Precios y stock">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            label="Precio de compra (Bs)"
            name="precio_costo"
            defaultValue={valores.precio_costo}
            type="number"
            step="0.01"
            ayuda="Solo visible en el admin; nunca al público."
          />
          <Campo label="Stock mínimo" name="stock_minimo" defaultValue={valores.stock_minimo} type="number" />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
            Precios de venta (Bs)
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo
              label="Menor / público"
              name="precio_venta"
              defaultValue={valores.precio_venta}
              type="number"
              step="0.01"
              ayuda="El que ve la web."
            />
            <Campo label="Por mayor" name="precio_mayor" defaultValue={valores.precio_mayor} type="number" step="0.01" />
            <Campo label="Escolar" name="precio_escolar" defaultValue={valores.precio_escolar} type="number" step="0.01" />
          </div>
          <p className="mt-1 text-xs text-muted">
            “Por mayor” y “Escolar” son opcionales; déjalos vacíos si no aplican a este producto.
          </p>
        </div>

        {modo === "crear" && (
          <Campo
            label="Stock inicial"
            name="stock_inicial"
            defaultValue="0"
            type="number"
            ayuda="Se registra como un movimiento de ajuste. El stock luego se gestiona en Inventario."
          />
        )}
      </Seccion>

      <Seccion titulo="Detalles">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            label="Peso por unidad (gramos)"
            name="peso_gramos"
            defaultValue={valores.peso_gramos}
            type="number"
            step="0.01"
            placeholder="24"
            ayuda="Para calcular el flete aéreo en las importaciones."
          />
          <Campo label="Ubicación" name="ubicacion" defaultValue={valores.ubicacion} placeholder="CAJA 1" />
        </div>
        <div>
          <Etiqueta>Rotación (margen de ganancia)</Etiqueta>
          <select
            name="margen"
            defaultValue={valores.margen || "B"}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
          >
            <option value="A">A — rota mucho, margen bajo</option>
            <option value="B">B — rotación media</option>
            <option value="C">C — rota poco, margen alto</option>
          </select>
          <p className="mt-1 text-xs text-muted">
            Define los márgenes con los que Importación y la Calculadora sugieren sus precios. Los
            porcentajes de cada letra se editan en Configuración.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Encapsulado" name="encapsulado" defaultValue={valores.encapsulado} placeholder="DIP-8" />
          <Campo label="Unidad de venta" name="unidad_de_venta" defaultValue={valores.unidad_de_venta} placeholder="unidad" />
        </div>
        <Campo label="URL del datasheet" name="datasheet_url" defaultValue={valores.datasheet_url} type="url" placeholder="https://…" />
        <div>
          <Etiqueta>Especificaciones</Etiqueta>
          <textarea
            name="especificaciones"
            defaultValue={valores.especificacionesTexto}
            rows={5}
            placeholder={"voltaje: 5V\npines: 14\nchip: ATMEGA328P"}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 font-mono text-sm text-ink outline-none focus-visible:border-cyan-500"
          />
          <p className="mt-1 text-xs text-muted">
            Una por línea, en formato <span className="font-mono">clave: valor</span>. Alimentan los
            filtros del catálogo.
          </p>
        </div>
      </Seccion>

      <Seccion titulo="Publicación">
        <label className="flex items-center gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" name="visible_en_web" defaultChecked={valores.visible_en_web} className="h-4 w-4 accent-cyan-500" />
          Visible en la web (el público lo puede ver)
        </label>
        <label className="flex items-center gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" name="destacado" defaultChecked={valores.destacado} className="h-4 w-4 accent-cyan-500" />
          Destacado (aparece en la portada)
        </label>
      </Seccion>

      {estado?.error && (
        <p className="rounded-lg bg-pink-500/10 px-3 py-2 text-sm text-pink-600">{estado.error}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {modo === "crear" ? "Crear producto" : "Guardar cambios"}
        </button>
        <Link
          href="/admin/productos"
          className="rounded-lg px-4 py-2.5 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card bg-paper p-5 ring-1 ring-line">
      <h2 className="mb-4 text-sm font-semibold text-ink">{titulo}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-ink-soft">{children}</label>;
}

function Campo({
  label,
  ayuda,
  ...rest
}: { label: string; ayuda?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <Etiqueta>{label}</Etiqueta>
      <input
        {...rest}
        className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus-visible:border-cyan-500"
      />
      {ayuda && <p className="mt-1 text-xs text-muted">{ayuda}</p>}
    </div>
  );
}
