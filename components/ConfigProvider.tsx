"use client";

import { createContext, useContext } from "react";
import type { Configuracion } from "@/lib/types";

const VACIA: Configuracion = {
  whatsapp: "",
  facebook_url: "",
  tiktok_url: "",
  direccion: "",
  horario: "",
  tipo_cambio: 0,
  tarifa_flete_gramo_usd: 0,
  comision_pct: 0,
  impuestos_pct: 0,
  qr_pago_url: null,
  recibo_ancho_mm: 80,
};

const Ctx = createContext<Configuracion>(VACIA);

export function ConfigProvider({
  value,
  children,
}: {
  value: Configuracion;
  children: React.ReactNode;
}) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConfig(): Configuracion {
  return useContext(Ctx);
}
