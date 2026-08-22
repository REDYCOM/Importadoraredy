/**
 * Lectura de una lista de materiales pegada en bloque (una línea por material).
 * Puro: no toca la base. La resolución contra el catálogo vive en la acción.
 *
 * Formatos aceptados por línea:
 *   IT0006                 → cantidad 1, precio del producto
 *   IT0006, 2              → cantidad 2
 *   IT0006, 2, 24.50       → cantidad y precio explícitos
 *   IT0006 x 2             → alternativa sin separador
 * Separadores: coma, punto y coma o tabulación (pegar desde Excel funciona).
 */

export interface LineaParseada {
  linea: number;
  texto: string;
  clave: string;
  cantidad: number;
  precio: number | null;
  error?: string;
}

function num(v: string | undefined): number | null {
  if (!v) return null;
  const limpio = v.trim().replace(",", ".");
  // Se exige un número completo: "abc" o "2x" no valen cero, son error.
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(limpio)) return null;
  const x = Number(limpio);
  return Number.isFinite(x) ? x : null;
}

export function parsearLinea(texto: string, linea: number): LineaParseada {
  const base = { linea, texto, clave: "", cantidad: 1, precio: null as number | null };
  // Si la línea trae tabulación o punto y coma, esos mandan y la coma queda
  // libre para ser decimal ("10,50"), que es como pega Excel en español.
  const sep = /[\t;]/.test(texto) ? /[\t;]/ : /,/;
  let campos = texto.split(sep).map((s) => s.trim());
  // Deja caer las columnas vacías del final (Excel suele pegar de más).
  while (campos.length > 1 && campos[campos.length - 1] === "") campos.pop();

  if (campos.length === 1) {
    const m = campos[0].match(/^(.+?)\s+x\s*(\d+(?:[.,]\d+)?)$/i);
    if (m) campos = [m[1].trim(), m[2]];
  }

  const clave = (campos[0] ?? "").trim();
  if (!clave) return { ...base, error: "Línea vacía." };

  const cantidad = campos.length > 1 ? num(campos[1]) : 1;
  if (cantidad === null || cantidad <= 0) {
    return { ...base, clave, error: `Cantidad inválida: "${campos[1]}".` };
  }
  const precio = campos.length > 2 ? num(campos[2]) : null;
  if (campos.length > 2 && (precio === null || precio < 0)) {
    return { ...base, clave, error: `Precio inválido: "${campos[2]}".` };
  }
  return { linea, texto, clave, cantidad, precio };
}

/** Numera respetando la línea real del textarea, saltando las vacías. */
export function parsearBloque(texto: string): LineaParseada[] {
  return texto
    .split(/\r?\n/)
    .map((t, i) => ({ t: t.trim(), n: i + 1 }))
    .filter(({ t }) => t !== "")
    .map(({ t, n }) => parsearLinea(t, n));
}
