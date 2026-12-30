/**
 * Única puerta de la interfaz hacia los datos. Hoy responde el servidor simulado;
 * para conectar el backend, cambie el cuerpo de cada función por su llamada HTTP.
 */
import * as archivos from './mock/archivos';
import * as servidor from './mock/servidor';
import type { DatosDe, NombreAccion } from './mock/servidor';

export type { DatosDe, NombreAccion, RespuestaDe } from './mock/servidor';

/** Imita la espera de la red. */
const responderEn = <T>(ms: number, accion: () => T) =>
  new Promise<T>((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(accion());
      } catch (error) {
        reject(error);
      }
    }, ms);
  });
const LECTURA = 40;
const ESCRITURA = 160;

export const crmApi = {
  obtenerEstado: () => responderEn(LECTURA, servidor.obtenerEstado),
  /** Los datos son solo texto y números: se pueden enviar como JSON. */
  ejecutar: <K extends NombreAccion>(nombre: K, datos: DatosDe<K>) =>
    responderEn(ESCRITURA, () => servidor.aplicar(nombre, datos)),
  prepararEscena: (n: number) => responderEn(ESCRITURA, () => servidor.reiniciar(n)),
  obtenerArchivo: (clienteId: string, tipo: string) =>
    responderEn(LECTURA, () => archivos.archivoPropio(clienteId, tipo) ?? null),
  guardarArchivo: (clienteId: string, tipo: string, archivo: File) =>
    responderEn(ESCRITURA, () => archivos.guardarArchivo(clienteId, tipo, archivo)),
};
