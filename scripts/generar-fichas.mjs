// ============================================================================
// Generador de fichas técnicas (imágenes de especificaciones) por producto.
// Lee un CSV (el mismo que usas para importar productos) y genera una imagen
// WebP por fila, nombrada <codigo>-<sufijo>.webp, lista para la carga masiva.
//
// Uso:
//   node scripts/generar-fichas.mjs <archivo.csv> [sufijo]
//   node scripts/generar-fichas.mjs productos.csv 1
//
// Columnas que entiende (con o sin acentos): codigo|sku, nombre,
// especificaciones (formato "clave: valor; clave: valor"), descripcion.
// ============================================================================
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const archivo = process.argv[2] || "productos.csv";
const sufijo = process.argv[3] || "1";
const OUT = "fichas";
const W = 1000, H = 1000;

// --- CSV robusto (comillas, comas, CRLF) ------------------------------------
function parseCSV(text) {
  const t = text.replace(/^﻿/, "");
  const regs = [];
  let campo = "", fila = [], q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else q = false; }
      else campo += c;
    } else if (c === '"') q = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\r") { /* nada */ }
    else if (c === "\n") { fila.push(campo); regs.push(fila); campo = ""; fila = []; }
    else campo += c;
  }
  if (campo !== "" || fila.length) { fila.push(campo); regs.push(fila); }
  const filas = regs.filter((r) => r.some((c) => c.trim() !== ""));
  if (!filas.length) return [];
  const norm = (s) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const headers = filas[0].map(norm);
  return filas.slice(1).map((r) => {
    const o = {};
    headers.forEach((h, i) => (o[h] = (r[i] ?? "").trim()));
    return o;
  });
}

const campo = (row, ...alias) => { for (const a of alias) if (row[a]) return row[a]; return ""; };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function wrap(text, maxChars, maxLines) {
  const palabras = String(text).split(/\s+/).filter(Boolean);
  const lineas = [];
  let linea = "";
  for (const p of palabras) {
    if ((linea + " " + p).trim().length <= maxChars) linea = (linea + " " + p).trim();
    else { if (linea) lineas.push(linea); linea = p.length > maxChars ? p.slice(0, maxChars - 1) + "…" : p; }
    if (lineas.length === maxLines) break;
  }
  if (linea && lineas.length < maxLines) lineas.push(linea);
  if (lineas.length === maxLines && palabras.length) {
    const last = lineas[maxLines - 1];
    if (last.length > maxChars - 1) lineas[maxLines - 1] = last.slice(0, maxChars - 1) + "…";
  }
  return lineas;
}

function parseSpecs(txt) {
  return String(txt)
    .split(/[;\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.indexOf(":");
      return i >= 0 ? { k: s.slice(0, i).trim(), v: s.slice(i + 1).trim() } : { k: "", v: s };
    });
}

function ficha({ codigo, nombre, specs, desc }) {
  const P = 64;
  const nameLines = wrap(nombre || codigo, 30, 3);
  const bandH = 300;
  // Header
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  s += `<rect width="${W}" height="${H}" fill="#ffffff"/>`;
  s += `<rect width="${W}" height="${bandH}" fill="#0f2740"/>`;
  s += `<rect x="0" y="${bandH - 6}" width="${W}" height="6" fill="#22d3ee"/>`;
  nameLines.forEach((l, i) => {
    s += `<text x="${P}" y="${96 + i * 58}" font-family="Arial, sans-serif" font-size="46" font-weight="700" fill="#ffffff">${esc(l)}</text>`;
  });
  s += `<text x="${P}" y="${bandH - 40}" font-family="Consolas, monospace" font-size="34" font-weight="700" fill="#22d3ee">${esc(codigo)}</text>`;

  // Body: specs
  let y = bandH + 70;
  const rowH = 58;
  const maxRows = Math.floor((H - y - 90) / rowH);
  if (specs.length > 0) {
    const visibles = specs.slice(0, maxRows);
    for (const { k, v } of visibles) {
      if (k) {
        s += `<text x="${P}" y="${y}" font-family="Arial, sans-serif" font-size="30" fill="#64748b">${esc(k)}</text>`;
        const val = v.length > 26 ? v.slice(0, 25) + "…" : v;
        s += `<text x="${W - P}" y="${y}" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#0f172a" text-anchor="end">${esc(val)}</text>`;
      } else {
        s += `<text x="${P}" y="${y}" font-family="Arial, sans-serif" font-size="30" fill="#0f172a">${esc(v.length > 60 ? v.slice(0, 59) + "…" : v)}</text>`;
      }
      s += `<line x1="${P}" y1="${y + 18}" x2="${W - P}" y2="${y + 18}" stroke="#e2e8f0" stroke-width="1"/>`;
      y += rowH;
    }
    if (specs.length > maxRows) s += `<text x="${P}" y="${y + 6}" font-family="Arial, sans-serif" font-size="26" fill="#94a3b8">+${specs.length - maxRows} más…</text>`;
  } else if (desc) {
    wrap(desc, 46, maxRows).forEach((l, i) => {
      s += `<text x="${P}" y="${y + i * 44}" font-family="Arial, sans-serif" font-size="30" fill="#334155">${esc(l)}</text>`;
    });
  } else {
    s += `<text x="${P}" y="${y}" font-family="Arial, sans-serif" font-size="30" fill="#94a3b8">Sin especificaciones cargadas.</text>`;
  }

  s += `<text x="${P}" y="${H - 40}" font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="#0f2740">Importadora</text>`;
  s += `<text x="${P + 152}" y="${H - 40}" font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="#22d3ee">REDY</text>`;
  s += `</svg>`;
  return s;
}

// --- Main -------------------------------------------------------------------
if (!existsSync(archivo)) {
  console.error(`No encuentro el archivo: ${archivo}`);
  console.error(`Uso: node scripts/generar-fichas.mjs <archivo.csv> [sufijo]`);
  process.exit(1);
}
await mkdir(OUT, { recursive: true });
const filas = parseCSV(await readFile(archivo, "utf8"));
let ok = 0, saltados = 0;
for (const row of filas) {
  const codigo = campo(row, "codigo", "sku", "código").trim();
  if (!codigo) { saltados++; continue; }
  const svg = ficha({
    codigo,
    nombre: campo(row, "nombre", "producto"),
    specs: parseSpecs(campo(row, "especificaciones", "especificacion", "especificaciones tecnicas")),
    desc: campo(row, "descripcion", "descripción"),
  });
  const buf = await sharp(Buffer.from(svg)).webp({ quality: 88 }).toBuffer();
  await writeFile(path.join(OUT, `${codigo}-${sufijo}.webp`), buf);
  ok++;
}
console.log(`Fichas generadas: ${ok}  (saltadas sin código: ${saltados})`);
console.log(`Carpeta: ${path.resolve(OUT)}`);
