import { useSearchParams } from 'react-router-dom';

/** Pestaña en la dirección: se puede enlazar y sobrevive a una recarga. */
export function useVista(clave: string, inicial: string) {
  const [p, setP] = useSearchParams();
  return [p.get(clave) ?? inicial, (v: string) => setP({ [clave]: v }, { replace: true })] as const;
}
