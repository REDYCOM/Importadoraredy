/**
 * Descarga TODAS las imágenes del almacenamiento (fotos de productos, banners y
 * el QR de pago) a una carpeta local.
 *
 * El respaldo que se baja desde Configuración guarda los datos, pero las fotos
 * son archivos y pesan demasiado para meterlas ahí. Este script las trae.
 *
 *   node scripts/respaldo-imagenes.mjs [carpeta]
 *
 * Sin carpeta usa `respaldo-imagenes/FECHA`. Lee las claves de .env.local.
 */
import { createClient } from "@supabase/supabase-js";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const BUCKET = "productos";

async function claves() {
  const env = await readFile(new URL("../.env.local", import.meta.url), "utf8");
  const leer = (k) => env.match(new RegExp(`^${k}=(.*)$`, "m"))?.[1]?.trim();
  const url = leer("NEXT_PUBLIC_SUPABASE_URL");
  const key = leer("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  return { url, key };
}

/** Recorre el bucket entero: la API lista una carpeta por vez. */
async function listarTodo(supabase, prefijo = "") {
  const salida = [];
  let desde = 0;
  for (;;) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .list(prefijo, { limit: 100, offset: desde, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(`No se pudo listar ${prefijo || "/"}: ${error.message}`);
    if (!data || data.length === 0) break;

    for (const item of data) {
      const ruta = prefijo ? `${prefijo}/${item.name}` : item.name;
      // Sin metadata = es carpeta.
      if (item.id === null || !item.metadata) salida.push(...(await listarTodo(supabase, ruta)));
      else salida.push({ ruta, bytes: item.metadata.size ?? 0 });
    }
    if (data.length < 100) break;
    desde += data.length;
  }
  return salida;
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;

async function main() {
  const destino = process.argv[2] ?? join("respaldo-imagenes", new Date().toISOString().slice(0, 10));
  const { url, key } = await claves();
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  console.log(`Listando el almacenamiento…`);
  const archivos = await listarTodo(supabase);
  if (archivos.length === 0) {
    console.log("No hay imágenes guardadas todavía.");
    return;
  }
  const total = archivos.reduce((s, a) => s + a.bytes, 0);
  console.log(`${archivos.length} archivo(s), ${kb(total)} en total. Guardando en ${destino}\n`);

  let ok = 0;
  const fallos = [];
  for (const [i, a] of archivos.entries()) {
    const { data, error } = await supabase.storage.from(BUCKET).download(a.ruta);
    if (error || !data) {
      fallos.push(`${a.ruta}: ${error?.message ?? "sin datos"}`);
      continue;
    }
    const salida = join(destino, a.ruta);
    await mkdir(dirname(salida), { recursive: true });
    await writeFile(salida, Buffer.from(await data.arrayBuffer()));
    ok++;
    process.stdout.write(`\r  ${i + 1}/${archivos.length}  ${a.ruta.slice(0, 60)}`.padEnd(80));
  }

  console.log(`\n\nListo: ${ok} archivo(s) descargado(s) en ${destino}`);
  if (fallos.length > 0) {
    console.log(`\n${fallos.length} no se pudieron bajar:`);
    for (const f of fallos.slice(0, 20)) console.log(`  - ${f}`);
  }
}

main().catch((e) => {
  console.error("Error:", e.message);
  process.exit(1);
});
