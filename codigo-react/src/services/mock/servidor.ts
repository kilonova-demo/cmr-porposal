/** Servidor simulado. Guarda los datos en la pestaña: recargar no pierde el punto de la demostración. */
import * as dominio from '@/domain/acciones';
import { completarEjemplo, prepararEscena } from '@/domain/escenas';
import type { Estado } from '@/domain/tipos';

/** Suba la versión si cambia el modelo. */
const CLAVE = 'crm-corfi-v4';
/** Cada acción consume unos minutos del reloj simulado, para que los tramos se puedan medir. */
const POR_ACCION = 7 * 60_000;

const todas = { ...dominio, completarEjemplo };
/** Funciones del dominio que reciben el estado como primer dato. */
export type Acciones = {
  [
    K in keyof typeof todas as (typeof todas)[K] extends (e: Estado, ...datos: never[]) => unknown
      ? K
      : never
  ]: (typeof todas)[K];
};
export type NombreAccion = keyof Acciones;
export type DatosDe<K extends NombreAccion> = Acciones[K] extends (
  e: Estado,
  ...datos: infer D
) => unknown
  ? D
  : never;
export type RespuestaDe<K extends NombreAccion> = ReturnType<Acciones[K]>;

const SIN_RELOJ = new Set<string>([
  'cargarDocumento',
  'guardarFormulario',
  'leerAvisos',
  'pasarTiempo',
  'quitarRelacion',
  'registrarIngreso',
] satisfies NombreAccion[]);

function leer(): Estado {
  try {
    const t = sessionStorage.getItem(CLAVE);
    if (t) return JSON.parse(t) as Estado;
  } catch {
    /* Sin almacenamiento se trabaja en memoria */
  }
  return prepararEscena(0);
}
let estado = leer();
function guardar(e: Estado) {
  estado = e;
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(e));
  } catch {
    /* Igual que arriba */
  }
}

export const obtenerEstado = () => estado;
export const reiniciar = (escena: number) => guardar(prepararEscena(escena));
/** Aplica la acción sobre una copia: si falla, los datos quedan como estaban. */
export function aplicar<K extends NombreAccion>(nombre: K, datos: DatosDe<K>): RespuestaDe<K> {
  const copia = structuredClone(estado);
  if (!SIN_RELOJ.has(nombre)) copia.ahora += POR_ACCION;
  const accion = todas[nombre] as unknown as (e: Estado, ...d: unknown[]) => RespuestaDe<K>;
  const r = accion(copia, ...(datos as unknown[]));
  guardar(copia);
  return r;
}
