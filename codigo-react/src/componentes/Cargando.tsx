import './Cargando.css';

/** Símbolo de ORION en movimiento. A pantalla completa solo al entrar. */
export const Cargando = ({ texto, pantalla }: { texto: string; pantalla?: boolean }) => (
  <div className={`cargando ${pantalla ? 'cargando--pantalla' : ''}`} role="status">
    <svg viewBox="0 0 70 70" aria-hidden>
      <circle className="cargando__aro" cx="35" cy="35" r="26" />
      <circle className="cargando__punto" cx="25" cy="43" r="3.4" />
      <circle className="cargando__punto" cx="35" cy="35" r="4.4" />
      <circle className="cargando__punto" cx="45" cy="27" r="3.4" />
    </svg>
    {texto}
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
    <span className="esqueleto__hoja" />
  </div>
);

/** Degradados que usan las gráficas en SVG. Se declaran una vez. */
export const Degradados = () => (
  <svg className="solo-lector" aria-hidden>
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
