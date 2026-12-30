/** Consultas y acciones del CRM. Todo acceso a datos pasa por TanStack Query. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { crmApi, type DatosDe, type NombreAccion, type RespuestaDe } from '@/services/crmApi';
import { useAvisos } from './useAvisos';

/** Todas las claves empiezan por "crm": una acción las refresca juntas. */
export const claves = {
  todo: ['crm'] as const,
  estado: ['crm', 'estado'] as const,
  archivo: (clienteId: string, tipo: string) => ['crm', 'archivo', clienteId, tipo] as const,
};

export const useEstadoQuery = () =>
  useQuery({ queryKey: claves.estado, queryFn: crmApi.obtenerEstado });

/** Para componentes dentro de MainLayout, que solo se muestran con los datos cargados. */
export function useEstado() {
  const { data } = useEstadoQuery();
  if (!data) throw new Error('useEstado se usa dentro de MainLayout.');
  return data;
}

export const useArchivo = (clienteId: string, tipo: string, activo: boolean) =>
  useQuery({
    queryKey: claves.archivo(clienteId, tipo),
    queryFn: () => crmApi.obtenerArchivo(clienteId, tipo),
    enabled: activo,
  });

/** Mutación que avisa si falla y termina cuando los datos en pantalla ya están al día. */
function useCambio<V, R>(mutationFn: (v: V) => Promise<R>) {
  const cliente = useQueryClient();
  const { message } = useAvisos();
  return useMutation({
    mutationFn,
    onSuccess: () => cliente.invalidateQueries({ queryKey: claves.todo }),
    onError: () => message.error('No se guardó el cambio. Intente de nuevo.'),
  });
}
export const usePrepararEscena = () => useCambio(crmApi.prepararEscena).mutateAsync;
export const useGuardarArchivo = () =>
  useCambio((a: { clienteId: string; tipo: string; archivo: File }) =>
    crmApi.guardarArchivo(a.clienteId, a.tipo, a.archivo),
  );

/** Acciones en camino: un doble clic no envía dos veces lo mismo. */
const enCamino = new Map<string, Promise<unknown>>();

/** Envía una acción del dominio y devuelve su respuesta: `await ejecutar('firmar', id, quien)`. */
export function useEjecutar() {
  const { mutateAsync } = useCambio((v: { nombre: NombreAccion; datos: unknown[] }) =>
    crmApi.ejecutar(v.nombre, v.datos as DatosDe<NombreAccion>),
  );
  return useCallback(
    <K extends NombreAccion>(nombre: K, ...datos: DatosDe<K>): Promise<RespuestaDe<K>> => {
      const clave = JSON.stringify([nombre, datos]);
      const previa = enCamino.get(clave);
      const envio = previa ?? mutateAsync({ nombre, datos }).finally(() => enCamino.delete(clave));
      enCamino.set(clave, envio);
      return envio as Promise<RespuestaDe<K>>;
    },
    [mutateAsync],
  );
}
