/**
 * Lectura de la planilla de estudiantes de un colegio.
 *
 * Puro: no toca la base. Una fila por estudiante; el curso va en la misma fila
 * porque así salen las listas del colegio (y así se exporta desde Excel).
 *
 *   curso,nivel,estudiante
 *   1ro P.Azul,Primaria,ABDIEL LEANDRO GUZMAN ROSALES
 *
 * El nivel es opcional y solo se usa al crear el curso.
 */
import { parseCSV } from "./csv";

export interface FilaEstudiante {
  linea: number;
  curso: string;
  nivel: string;
  estudiante: string;
  error?: string;
}

/** Encabezados aceptados, para no obligar a nadie a renombrar su planilla. */
const ALIAS: Record<string, string> = {
  curso: "curso",
  cursos: "curso",
  grado: "curso",
  paralelo: "curso",
  seccion: "curso",
  aula: "curso",
  nivel: "nivel",
  ciclo: "nivel",
  estudiante: "estudiante",
  estudiantes: "estudiante",
  alumno: "estudiante",
  alumna: "estudiante",
  nombre: "estudiante",
  nombres: "estudiante",
  "nombre completo": "estudiante",
  "apellidos y nombres": "estudiante",
  "nombres y apellidos": "estudiante",
};

function clave(k: string): string {
  const norm = k
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  return ALIAS[norm] ?? norm;
}

/** Colapsa espacios repetidos: las listas del colegio vienen con tabulaciones y dobles espacios. */
function limpiar(v: string | undefined): string {
  return (v ?? "").replace(/\s+/g, " ").trim();
}

export interface LecturaEstudiantes {
  filas: FilaEstudiante[];
  /** Cursos distintos mencionados, en el orden en que aparecen. */
  cursos: { nombre: string; nivel: string; cantidad: number }[];
  faltanColumnas: string[];
}

export function leerEstudiantes(texto: string): LecturaEstudiantes {
  const { headers, filas } = parseCSV(texto);
  const claves = headers.map(clave);
  const faltanColumnas = ["curso", "estudiante"].filter((c) => !claves.includes(c));
  if (faltanColumnas.length > 0) return { filas: [], cursos: [], faltanColumnas };

  const vistos = new Set<string>();
  const cursos = new Map<string, { nombre: string; nivel: string; cantidad: number }>();

  const leidas = filas.map((cruda, i): FilaEstudiante => {
    const f: Record<string, string> = {};
    for (const [k, v] of Object.entries(cruda)) f[clave(k)] = v;

    const curso = limpiar(f.curso);
    const nivel = limpiar(f.nivel);
    const estudiante = limpiar(f.estudiante);
    const linea = i + 2; // +1 por el encabezado, +1 porque las hojas empiezan en 1

    if (!estudiante) return { linea, curso, nivel, estudiante, error: "Falta el nombre del estudiante." };
    if (!curso) return { linea, curso, nivel, estudiante, error: "Falta el curso." };

    // Un mismo nombre repetido en el mismo curso casi siempre es un error de la
    // planilla; en cursos distintos puede ser legítimo, así que se deja pasar.
    const huella = `${curso.toLowerCase()}|${estudiante.toLowerCase()}`;
    if (vistos.has(huella)) {
      return { linea, curso, nivel, estudiante, error: "Repetido en el archivo (mismo curso y nombre)." };
    }
    vistos.add(huella);

    const c = cursos.get(curso.toLowerCase()) ?? { nombre: curso, nivel, cantidad: 0 };
    c.cantidad += 1;
    if (!c.nivel && nivel) c.nivel = nivel;
    cursos.set(curso.toLowerCase(), c);

    return { linea, curso, nivel, estudiante };
  });

  return { filas: leidas, cursos: [...cursos.values()], faltanColumnas: [] };
}
