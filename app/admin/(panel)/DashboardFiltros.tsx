"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const CTRL = "rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus-visible:border-cyan-500";

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function DashboardFiltros({ desde, hasta }: { desde: string; hasta: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  function push(d: string, h: string) {
    const params = new URLSearchParams(sp.toString());
    params.set("desde", d);
    params.set("hasta", h);
    router.push(`${pathname}?${params.toString()}`);
  }

  function preset(dias: number | "mes") {
    const hoy = new Date();
    if (dias === "mes") {
      push(ymd(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), ymd(hoy));
    } else {
      push(ymd(new Date(Date.now() - (dias - 1) * 86400000)), ymd(hoy));
    }
  }

  const btn = (activo: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${activo ? "bg-brand-800 text-white" : "text-ink-soft ring-1 ring-line hover:bg-surface-2"}`;

  const hoy = new Date();
  const esMes = desde === ymd(new Date(hoy.getFullYear(), hoy.getMonth(), 1)) && hasta === ymd(hoy);
  const esN = (n: number) => desde === ymd(new Date(Date.now() - (n - 1) * 86400000)) && hasta === ymd(hoy);

  return (
    <div className="mt-5 flex flex-wrap items-end gap-3">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => preset(7)} className={btn(esN(7))}>7 días</button>
        <button onClick={() => preset(30)} className={btn(esN(30))}>30 días</button>
        <button onClick={() => preset("mes")} className={btn(esMes)}>Este mes</button>
      </div>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Desde
        <input type="date" value={desde} max={hasta} onChange={(e) => push(e.target.value, hasta)} className={CTRL} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Hasta
        <input type="date" value={hasta} min={desde} onChange={(e) => push(desde, e.target.value)} className={CTRL} />
      </label>
    </div>
  );
}
