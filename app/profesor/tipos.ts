/**
 * Tipos y constantes del panel del profesor. Viven aparte de actions.ts porque
 * un archivo "use server" solo puede exportar funciones asíncronas.
 */
import type { Cobro } from "../pos/kits/actions";

export type EstadoKit = "no_registrado" | "sin_pago" | "parcial" | "pagado";

export const POR_PAGINA = 50;

export interface ColegioAsignado {
  id: string;
  nombre: string;
  cursos: { id: string; nombre: string; nivel: string | null; estudiantes: number }[];
}

export interface FilaEstado {
  estudiante_id: string;
  estudiante: string;
  curso_id: string;
  curso: string;
  nivel: string | null;
  materiales_incluidos: number;
  materiales_total: number;
  total: number;
  pagado: number;
  saldo: number;
  armado: boolean;
  entregado: boolean;
  observacion: string;
  estado: EstadoKit;
}

export interface Resumen {
  filas: FilaEstado[];
  totalFilas: number;
  estudiantes: number;
  pagados: number;
  entregados: number;
}

export interface FiltrosResumen {
  colegioId: string;
  cursoId?: string;
  nivel?: string;
  estado?: EstadoKit | "";
  buscar?: string;
  pagina?: number;
}

export interface CobroProfesor extends Cobro {
  /** false = el estudiante aún no tiene cobro abierto; lo de abajo es la vista previa del kit. */
  registrado: boolean;
}

export interface ProductoSuelto {
  id: string;
  sku: string;
  nombre: string;
  stock: number;
  precio_venta: number;
  imagen_url: string | null;
  ubicacion: string | null;
}

export interface LineaSuelta extends ProductoSuelto {
  cantidad: number;
}
