import type { Especificaciones } from "./types";

/** {voltaje:"5V", pines:"14"} -> "voltaje: 5V\npines: 14" */
export function especificacionesATexto(esp: Especificaciones | null | undefined): string {
  if (!esp) return "";
  return Object.entries(esp)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}

/** "voltaje: 5V\npines: 14" -> {voltaje:"5V", pines:"14"} */
export function textoAEspecificaciones(texto: string): Especificaciones {
  const out: Especificaciones = {};
  for (const linea of texto.split(/\n|;/)) {
    const i = linea.indexOf(":");
    if (i === -1) continue;
    const clave = linea.slice(0, i).trim();
    const valor = linea.slice(i + 1).trim();
    if (clave && valor) out[clave] = valor;
  }
  return out;
}
