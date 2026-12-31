import { DegradadosKorvus, PalabraKorvus, SimboloKorvus } from './Korvus/Korvus';
import './Cargando.css';

/** Símbolo de Korvus en movimiento. A pantalla completa solo al entrar. */
export const Cargando = ({ texto, pantalla }: { texto: string; pantalla?: boolean }) => (
  <div className={`cargando ${pantalla ? 'cargando--pantalla' : ''}`} role="status">
    <SimboloKorvus movimiento="carga" />
    {pantalla && <PalabraKorvus />}
    <span className="cargando__texto">{texto}</span>
  </div>
);

/** Silueta de la página mientras llega su código. */
export const Esqueleto = () => (
  <div className="esqueleto" role="status" aria-label="Cargando">
    <span className="esqueleto__titulo" />
    <div className="esqueleto__fila">
      <span />
      <span />
      <span />
      <span />
    </div>
    <div className="esqueleto__hoja">
      <SimboloKorvus movimiento="carga" />
    </div>
  </div>
);

/** Degradados que usan las gráficas en SVG. Se declaran una vez. */
export const Degradados = () => (
  <svg className="solo-lector" aria-hidden>
    <DegradadosKorvus />
    <linearGradient id="deg-barra">
      <stop offset="0" stopColor="#7d9bff" />
      <stop offset="1" stopColor="#2746bd" />
    </linearGradient>
    <linearGradient id="deg-naranja" x2="1" y2="1">
      <stop offset="0" stopColor="#ffc766" />
      <stop offset="1" stopColor="#f28c28" />
    </linearGradient>
  </svg>
);
