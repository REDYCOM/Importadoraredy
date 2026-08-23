import Link from "next/link";
import { Eye, EyeOff, ImagePlus, Pencil, Plus, Search, Upload } from "lucide-react";
import { listarProductosAdmin } from "@/lib/admin";
import { bs } from "@/lib/format";
import Paginacion from "@/components/Paginacion";
import ToggleEstado from "./ToggleEstado";

export const metadata = { title: "Productos" };

export default async function ProductosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; pagina?: string; inactivos?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const pagina = Math.max(1, Number(sp.pagina ?? "1") || 1);
  const verInactivos = sp.inactivos === "1";
  const { items, total, inactivos, porPagina } = await listarProductosAdmin({ q, pagina, verInactivos });

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Productos</h1>
          <p className="mt-0.5 text-sm text-muted">
            {total} {verInactivos ? "en total" : "en circulación"}
            {!verInactivos && inactivos > 0 && <span> · {inactivos} dado(s) de baja</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/productos/imagenes"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-brand-800 transition-colors hover:border-brand-800/40 hover:bg-surface-2"
          >
            <ImagePlus className="h-4 w-4" /> Cargar imágenes
          </Link>
          <Link
            href="/admin/productos/importar"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-brand-800 transition-colors hover:border-brand-800/40 hover:bg-surface-2"
          >
            <Upload className="h-4 w-4" /> Importar CSV
          </Link>
          <Link
            href="/admin/productos/nuevo"
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-brand-950 transition-colors hover:bg-cyan-300"
          >
            <Plus className="h-4 w-4" /> Nuevo producto
          </Link>
        </div>
      </div>

      <form method="get" className="mb-4 flex max-w-md items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar por código o nombre…"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm outline-none focus-visible:border-cyan-500"
          />
        </div>
        {verInactivos && <input type="hidden" name="inactivos" value="1" />}
        <button className="rounded-lg bg-brand-800 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Buscar
        </button>
        {(inactivos > 0 || verInactivos) && (
          <Link
            href={{ pathname: "/admin/productos", query: { ...(q ? { q } : {}), ...(verInactivos ? {} : { inactivos: "1" }) } }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted ring-1 ring-line hover:bg-surface-2"
          >
            {verInactivos ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {verInactivos ? "Ocultar de baja" : "Ver de baja"}
          </Link>
        )}
      </form>

      {items.length === 0 ? (
        <div className="rounded-card bg-paper px-6 py-16 text-center text-muted ring-1 ring-line">
          No hay productos {q && <>para «{q}»</>}.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-semibold">Producto</th>
                <th className="px-4 py-3 font-semibold">Categoría</th>
                <th className="px-4 py-3 font-semibold">Ubicación</th>
                <th className="px-4 py-3 text-center font-semibold">Rot.</th>
                <th className="px-4 py-3 text-right font-semibold">Precio</th>
                <th className="px-4 py-3 text-center font-semibold">Activo</th>
                <th className="px-4 py-3 text-center font-semibold">En web</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className="border-b border-line/60 last:border-b-0 hover:bg-surface-2/40">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs text-cyan-600">{p.sku}</div>
                    <div className="line-clamp-1 font-medium text-ink">{p.nombre}</div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{p.categorias?.nombre ?? "—"}</td>
                  <td className="px-4 py-3">
                    {p.ubicacion ? (
                      <span className="rounded-md bg-surface-2 px-2 py-0.5 text-sm font-medium text-ink-soft ring-1 ring-line">
                        {p.ubicacion}
                      </span>
                    ) : (
                      <span className="text-sm text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      title="Rotación: A rota mucho (margen bajo), C rota poco (margen alto)"
                      className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-bold ${
                        p.margen === "A"
                          ? "bg-stock-ok/10 text-stock-ok"
                          : p.margen === "C"
                            ? "bg-amber-500/10 text-amber-700"
                            : "bg-surface-2 text-muted"
                      }`}
                    >
                      {p.margen ?? "B"}
                    </span>
                  </td>
                  <td className="tabular px-4 py-3 text-right font-medium text-ink">
                    {bs(p.precio_venta)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center">
                      <ToggleEstado id={p.id} campo="activo" valor={p.activo} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center">
                      <ToggleEstado id={p.id} campo="visible" valor={p.visible_en_web} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/productos/${p.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-800 ring-1 ring-line hover:bg-surface-2"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Editar
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Paginacion total={total} porPagina={porPagina} pagina={pagina} />
    </div>
  );
}
