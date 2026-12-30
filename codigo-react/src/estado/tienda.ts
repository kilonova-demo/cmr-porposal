import { useSyncExternalStore } from 'react';
import { prepararEscena } from '@/dominio/escenas';
import type { Estado, Rol } from '@/dominio/tipos';

/** Guarda todo en la pestaña: recargar no pierde el punto de la demostración. Sube la versión si cambia el modelo. */
const CLAVE = 'crm-corfi-v2';
/** Cada acción consume unos minutos del reloj simulado, para que los tramos se puedan medir. */
const POR_ACCION = 7 * 60_000;

export interface Sesion {
  rol: Rol | null;
  /** Cliente con sesión en el portal */
  portal: string | null;
}
interface Todo {
  estado: Estado;
  sesion: Sesion;
}

function leer(): Todo {
  try {
    const t = sessionStorage.getItem(CLAVE);
    if (t) return JSON.parse(t) as Todo;
  } catch {
    /* Sin almacenamiento se trabaja en memoria */
  }
  return { estado: prepararEscena(0), sesion: { rol: null, portal: null } };
}
let todo = leer();
const oyentes = new Set<() => void>();
function poner(t: Todo) {
  todo = t;
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(t));
  } catch {
    /* Igual que arriba */
  }
  oyentes.forEach((f) => f());
}
const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};

export const useEstado = () => useSyncExternalStore(suscribir, () => todo.estado);
export const useSesion = () => useSyncExternalStore(suscribir, () => todo.sesion);
export const useRol = () => useSesion().rol!;

/** Aplica una acción del dominio y devuelve su resultado. */
export function ejecutar<T>(accion: (e: Estado) => T, opciones: { sinReloj?: boolean } = {}): T {
  const estado = structuredClone(todo.estado);
  if (!opciones.sinReloj) estado.ahora += POR_ACCION;
  const r = accion(estado);
  poner({ ...todo, estado });
  return r;
}
export const cambiarSesion = (s: Partial<Sesion>) =>
  poner({ ...todo, sesion: { ...todo.sesion, ...s } });
export const irAEscena = (n: number) =>
  poner({ estado: prepararEscena(n), sesion: { ...todo.sesion, portal: null } });
