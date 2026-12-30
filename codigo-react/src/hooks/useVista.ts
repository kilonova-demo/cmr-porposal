import { useSearchParams } from 'react-router-dom';

/**
 * Vista en la dirección: se puede enlazar y sobrevive a una recarga.
 * Cambiar de pestaña («ver») limpia lo demás; lo que se abre dentro conserva la pestaña.
 */
export function useVista(clave: string, inicial: string) {
  const [p, setP] = useSearchParams();
  const cambiar = (v: string) =>
    setP(
      (previo) => {
        const n = new URLSearchParams(clave === 'ver' ? undefined : previo);
        if (v) n.set(clave, v);
        else n.delete(clave);
        return n;
      },
      { replace: true },
    );
  return [p.get(clave) ?? inicial, cambiar] as const;
}
