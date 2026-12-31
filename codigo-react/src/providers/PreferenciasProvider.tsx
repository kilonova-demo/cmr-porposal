import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { flushSync } from 'react-dom';
import { aplicarIdioma, idiomaInicial, type Idioma } from '@/i18n/idioma';
import { aplicarTokens, type Tema } from '@/theme/tokens';

interface Preferencias {
  tema: Tema;
  cambiarTema: (t: Tema) => void;
  /** Español o inglés: la maqueta se traduce al vuelo. */
  idioma: Idioma;
  cambiarIdioma: (l: Idioma) => void;
  menuAngosto: boolean;
  plegarMenu: (angosto: boolean) => void;
}
const Contexto = createContext<Preferencias | null>(null);

/** El almacenamiento puede estar bloqueado: en ese caso dura lo que dure la página. */
const leer = (clave: string) => {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
};
const guardar = (clave: string, valor: string) => {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    /* sin almacenamiento */
  }
};

/** Tema, idioma y menú. Se recuerdan en este navegador. */
export function PreferenciasProvider({ children }: PropsWithChildren) {
  const [elegido, setTema] = useState<Tema>(() =>
    leer('crm-tema') === 'oscuro' ? 'oscuro' : 'claro',
  );
  const [idioma, setIdioma] = useState<Idioma>(() => idiomaInicial(leer('crm-idioma')));
  const [menuAngosto, setAngosto] = useState(() => leer('crm-menu') === 'angosto');
  const [imprime, setImprime] = useState(false);
  // En papel siempre va el tema claro
  const tema = imprime ? 'claro' : elegido;

  useLayoutEffect(() => aplicarTokens(tema), [tema]);
  useLayoutEffect(() => aplicarIdioma(idioma), [idioma]);
  useEffect(() => {
    const antes = () => flushSync(() => setImprime(true));
    const despues = () => setImprime(false);
    window.addEventListener('beforeprint', antes);
    window.addEventListener('afterprint', despues);
    return () => {
      window.removeEventListener('beforeprint', antes);
      window.removeEventListener('afterprint', despues);
    };
  }, []);

  const valor = useMemo<Preferencias>(
    () => ({
      tema,
      cambiarTema: (t) => {
        setTema(t);
        guardar('crm-tema', t);
      },
      idioma,
      cambiarIdioma: (l) => {
        setIdioma(l);
        guardar('crm-idioma', l);
      },
      menuAngosto,
      plegarMenu: (angosto) => {
        setAngosto(angosto);
        guardar('crm-menu', angosto ? 'angosto' : 'ancho');
      },
    }),
    [tema, idioma, menuAngosto],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function usePreferencias() {
  const c = useContext(Contexto);
  if (!c) throw new Error('usePreferencias se usa dentro de PreferenciasProvider.');
  return c;
}
