"use client";

import { useState } from "react";
import { ClipboardList, GraduationCap, Package, Wallet } from "lucide-react";
import Resumen from "./Resumen";
import Cobrar from "./Cobrar";
import VentaSuelta from "./VentaSuelta";
import type { ColegioAsignado, FilaEstado } from "./tipos";

export default function PanelProfesor({ colegios }: { colegios: ColegioAsignado[] }) {
  const [colegioId, setColegioId] = useState(colegios[0]?.id ?? "");
  const [vista, setVista] = useState<"resumen" | "cobrar" | "suelto">("resumen");
  const [destino, setDestino] = useState<{ cursoId: string; estudianteId: string } | null>(null);

  const colegio = colegios.find((c) => c.id === colegioId) ?? colegios[0];
  if (!colegio) return null;

  function abrir(f: FilaEstado) {
    setDestino({ cursoId: f.curso_id, estudianteId: f.estudiante_id });
    setVista("cobrar");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <GraduationCap className="h-5 w-5 text-brand-700" />
          {colegios.length > 1 ? (
            <select
              value={colegioId}
              onChange={(e) => { setColegioId(e.target.value); setDestino(null); }}
              className="rounded-lg border border-line bg-white px-2 py-1 text-base font-semibold text-ink outline-none focus-visible:border-cyan-500"
            >
              {colegios.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          ) : (
            colegio.nombre
          )}
        </h1>

        <div className="flex gap-1 rounded-lg bg-surface-2 p-1">
          <Pestana activo={vista === "cobrar"} onClick={() => setVista("cobrar")} icono={<Wallet className="h-4 w-4" />} label="Cobrar" />
          <Pestana activo={vista === "resumen"} onClick={() => setVista("resumen")} icono={<ClipboardList className="h-4 w-4" />} label="Resumen" />
          <Pestana activo={vista === "suelto"} onClick={() => setVista("suelto")} icono={<Package className="h-4 w-4" />} label="Material extra" />
        </div>
      </div>

      {vista === "resumen" ? (
        <Resumen colegio={colegio} onAbrir={abrir} />
      ) : vista === "suelto" ? (
        <VentaSuelta />
      ) : (
        <Cobrar
          key={`${colegio.id}-${destino?.estudianteId ?? ""}`}
          colegio={colegio}
          cursoInicial={destino?.cursoId}
          estudianteInicial={destino?.estudianteId}
        />
      )}
    </div>
  );
}

function Pestana({ activo, onClick, icono, label }: { activo: boolean; onClick: () => void; icono: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        activo ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
      }`}
    >
      {icono} {label}
    </button>
  );
}
