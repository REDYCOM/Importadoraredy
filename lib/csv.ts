export interface CSVParseado {
  headers: string[];
  filas: Record<string, string>[];
}

/**
 * Detecta el separador mirando SOLO la linea de encabezados (fuera de comillas),
 * porque los datos si pueden contener comas o punto y coma.
 * Excel en espanol guarda los CSV con punto y coma, no con coma.
 */
export function detectarDelimitador(text: string): string {
  const cabecera = text.replace(/^\ufeff/, "").split(/\r?\n/, 1)[0] ?? "";
  let fuera = "";
  let enComillas = false;
  for (const c of cabecera) {
    if (c === '"') enComillas = !enComillas;
    else if (!enComillas) fuera += c;
  }
  const cuenta = (d: string) => fuera.split(d).length - 1;
  const candidatos = [",", ";", "\t"];
  const mejor = candidatos.reduce((a, b) => (cuenta(b) > cuenta(a) ? b : a), ",");
  return cuenta(mejor) > 0 ? mejor : ",";
}

/** Parser CSV que respeta comillas, comillas escapadas (""), el separador y CRLF/LF. */
export function parseCSV(text: string, delimitador?: string): CSVParseado {
  const limpio = text.replace(/^﻿/, ""); // quita BOM
  const sep = delimitador ?? detectarDelimitador(text);
  const registros: string[][] = [];
  let campo = "";
  let fila: string[] = [];
  let enComillas = false;

  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i];
    if (enComillas) {
      if (c === '"') {
        if (limpio[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          enComillas = false;
        }
      } else {
        campo += c;
      }
    } else {
      if (c === '"') enComillas = true;
      else if (c === sep) {
        fila.push(campo);
        campo = "";
      } else if (c === "\r") {
        // ignora
      } else if (c === "\n") {
        fila.push(campo);
        registros.push(fila);
        campo = "";
        fila = [];
      } else {
        campo += c;
      }
    }
  }
  if (campo !== "" || fila.length > 0) {
    fila.push(campo);
    registros.push(fila);
  }

  const noVacios = registros.filter((r) => r.some((c) => c.trim() !== ""));
  if (noVacios.length === 0) return { headers: [], filas: [] };

  const headers = noVacios[0].map((h) => h.trim());
  const filas = noVacios.slice(1).map((r) => {
    const o: Record<string, string> = {};
    headers.forEach((h, idx) => {
      o[h] = (r[idx] ?? "").trim();
    });
    return o;
  });
  return { headers, filas };
}

// Alias de encabezados -> campo canónico
const ALIAS: Record<string, string> = {
  codigo: "sku",
  sku: "sku",
  categoria: "categoria",
  nombre: "nombre",
  descripcion: "descripcion",
  fabricante: "fabricante",
  "precio de compra": "precio_costo",
  precio_compra: "precio_costo",
  precio_costo: "precio_costo",
  costo: "precio_costo",
  precio_publico: "precio_venta",
  "precio publico": "precio_venta",
  precio_menor: "precio_venta",
  precio_mayoreo: "precio_mayor",
  precio_mayor: "precio_mayor",
  precio_colegio: "precio_escolar",
  precio_escolar: "precio_escolar",
  stock_inicial: "stock_inicial",
  "stock inicial": "stock_inicial",
  stock_minimo: "stock_minimo",
  "stock minimo": "stock_minimo",
  peso: "peso_gramos",
  peso_gramos: "peso_gramos",
  "peso gramos": "peso_gramos",
  "peso en gramos": "peso_gramos",
  "peso en gramos por unidad": "peso_gramos",
  gramos: "peso_gramos",
  ubicacion: "ubicacion",
  margen: "margen",
  rotacion: "margen",
  "categoria de margen": "margen",
  visible_en_web: "visible_en_web",
  "visible en web": "visible_en_web",
  visible: "visible_en_web",
  destacado: "destacado",
  datasheet_url: "datasheet_url",
  datasheet: "datasheet_url",
  especificaciones: "especificaciones",
};

/** Normaliza los acentos y espacios de una clave de encabezado. */
function normalizarClave(k: string): string {
  return k
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Reescribe una fila usando nombres de campo canónicos. */
export function canonizarFila(fila: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(fila)) {
    const norm = normalizarClave(k);
    const clave = ALIAS[norm] ?? norm;
    out[clave] = v;
  }
  return out;
}
