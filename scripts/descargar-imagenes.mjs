// ============================================================================
// Descargador de imágenes por código. Lee un CSV con (codigo, url, [n]) y baja
// cada imagen a la carpeta imagenes/ nombrada <codigo>-<n>.<ext>, lista para la
// carga masiva del panel (Productos → Cargar imágenes).
//
// Uso:
//   node scripts/descargar-imagenes.mjs <archivo.csv>
//
// Columnas (con o sin acentos): codigo|sku|it, url|link|imagen, n|numero (opcional).
// Si no pones "n", numera 1,2,3… por producto en el orden del archivo.
// El link debe ser el DIRECTO de la imagen (clic derecho → copiar dirección de imagen).
// ============================================================================
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

const archivo = process.argv[2] || "imagenes.csv";
const OUT = "imagenes";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";

function parseCSV(text) {
  const t = text.replace(/^﻿/, "");
  const regs = [];
  let campo = "", fila = [], q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else q = false; } else campo += c; }
    else if (c === '"') q = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\r") {} else if (c === "\n") { fila.push(campo); regs.push(fila); campo = ""; fila = []; }
    else campo += c;
  }
  if (campo !== "" || fila.length) { fila.push(campo); regs.push(fila); }
  const filas = regs.filter((r) => r.some((c) => c.trim() !== ""));
  if (!filas.length) return [];
  const norm = (s) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const headers = filas[0].map(norm);
  return filas.slice(1).map((r) => { const o = {}; headers.forEach((h, i) => (o[h] = (r[i] ?? "").trim())); return o; });
}
const campo = (row, ...alias) => { for (const a of alias) if (row[a]) return row[a]; return ""; };

function extDe(contentType, url) {
  const ct = (contentType || "").toLowerCase();
  if (ct.includes("webp")) return "webp";
  if (ct.includes("png")) return "png";
  if (ct.includes("gif")) return "gif";
  if (ct.includes("jpeg") || ct.includes("jpg")) return "jpg";
  const m = url.split("?")[0].match(/\.(jpe?g|png|webp|gif)$/i);
  return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
}

async function descargar(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "image/*" }, signal: ctrl.signal });
    if (!r.ok) return { error: `HTTP ${r.status}` };
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 100) return { error: "archivo muy pequeño / vacío" };
    return { buf, ext: extDe(r.headers.get("content-type"), url) };
  } catch (e) {
    return { error: e.name === "AbortError" ? "tiempo agotado" : e.message };
  } finally { clearTimeout(t); }
}

// --- Main -------------------------------------------------------------------
if (!existsSync(archivo)) {
  console.error(`No encuentro el archivo: ${archivo}`);
  console.error(`Uso: node scripts/descargar-imagenes.mjs <archivo.csv>`);
  process.exit(1);
}
await mkdir(OUT, { recursive: true });
const filas = parseCSV(await readFile(archivo, "utf8"));
const contador = new Map();
let ok = 0;
const fallos = [];

for (const [idx, row] of filas.entries()) {
  const codigo = campo(row, "codigo", "sku", "it", "código").trim();
  const url = campo(row, "url", "link", "imagen", "enlace").trim();
  if (!codigo || !url) { fallos.push(`fila ${idx + 2}: falta código o url`); continue; }
  let n = campo(row, "n", "numero", "número").trim();
  if (!n) { const c = (contador.get(codigo) ?? 0) + 1; contador.set(codigo, c); n = String(c); }
  else contador.set(codigo, Math.max(contador.get(codigo) ?? 0, Number(n) || 0));

  const res = await descargar(url);
  if (res.error) { fallos.push(`${codigo}-${n}: ${res.error}`); process.stdout.write("✗"); }
  else { await writeFile(path.join(OUT, `${codigo}-${n}.${res.ext}`), res.buf); ok++; process.stdout.write("."); }
  await new Promise((r) => setTimeout(r, 300)); // pausa cortés entre descargas
}

console.log(`\n\nDescargadas: ${ok}/${filas.length}`);
console.log(`Carpeta: ${path.resolve(OUT)}`);
if (fallos.length) {
  console.log(`\nCon problemas (${fallos.length}):`);
  fallos.slice(0, 40).forEach((f) => console.log("  - " + f));
  if (fallos.length > 40) console.log(`  … y ${fallos.length - 40} más`);
}
