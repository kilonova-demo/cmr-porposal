import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import type { Rol } from '@/domain/tipos';
import { useEjecutar } from '@/hooks/useCrm';

export interface Sesion {
  rol: Rol | null;
  /** Cliente con sesión en el portal */
  portal: string | null;
}
interface Contexto {
  sesion: Sesion;
  cambiar: (s: Partial<Sesion>) => Promise<void>;
}
const CLAVE = 'crm-corfi-sesion';
const VACIA: Sesion = { rol: null, portal: null };
function leer(): Sesion {
  try {
    return { ...VACIA, ...JSON.parse(sessionStorage.getItem(CLAVE) ?? '{}') };
  } catch {
    return VACIA;
  }
}
const SesionContexto = createContext<Contexto | null>(null);

/** Quién está usando el CRM y quién el portal. En producción lo dará el proveedor de identidad. */
export function SesionProvider({ children }: PropsWithChildren) {
  const [sesion, setSesion] = useState(leer);
  const ejecutar = useEjecutar();
  const cambiar = useCallback(
    async (s: Partial<Sesion>) => {
      if ((s.rol && s.rol !== sesion.rol) || (s.portal && s.portal !== sesion.portal))
        await ejecutar('registrarIngreso', s);
      const nueva = { ...sesion, ...s };
      setSesion(nueva);
      try {
        sessionStorage.setItem(CLAVE, JSON.stringify(nueva));
      } catch {
        /* Sin almacenamiento, la sesión dura hasta recargar */
      }
    },
    [ejecutar, sesion],
  );
  const valor = useMemo(() => ({ sesion, cambiar }), [sesion, cambiar]);
  return <SesionContexto.Provider value={valor}>{children}</SesionContexto.Provider>;
}

function useContexto() {
  const c = useContext(SesionContexto);
  if (!c) throw new Error('La sesión se usa dentro de SesionProvider.');
  return c;
}
export const useSesion = () => useContexto().sesion;
export const useRol = () => useSesion().rol!;
export const useCambiarSesion = () => useContexto().cambiar;
