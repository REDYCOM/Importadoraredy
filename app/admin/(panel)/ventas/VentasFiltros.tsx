"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const CTRL = "rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500";

export default function VentasFiltros({
  vendedores,
  desde,
  hasta,
}: {
  vendedores: { id: string; nombre: string }[];
  desde: string;
  hasta: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const vendedor = sp.get("vendedor") ?? "";

  function push(cambios: Record<string, string | null>) {
    const params = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (v == null || v === "") params.delete(k);
      else params.set(k, v);
    }
    params.delete("pagina");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Desde
        <input type="date" value={desde} onChange={(e) => push({ desde: e.target.value })} className={CTRL} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Hasta
        <input type="date" value={hasta} onChange={(e) => push({ hasta: e.target.value })} className={CTRL} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Vendedor
        <select value={vendedor} onChange={(e) => push({ vendedor: e.target.value })} className={CTRL}>
          <option value="">Todos</option>
          {vendedores.map((v) => (
            <option key={v.id} value={v.id}>{v.nombre}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
