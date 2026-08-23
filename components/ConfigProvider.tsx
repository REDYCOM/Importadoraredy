"use client";

import { createContext, useContext } from "react";
import type { Configuracion } from "@/lib/types";
import { CONFIG_VACIA } from "@/lib/queries";

const VACIA: Configuracion = CONFIG_VACIA;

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
