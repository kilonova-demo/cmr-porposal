import './Cargando.css';

/** Símbolo del CRM en movimiento. A pantalla completa solo al entrar. */
export const Cargando = ({ texto, pantalla }: { texto: string; pantalla?: boolean }) => (
  <div className={`cargando ${pantalla ? 'cargando--pantalla' : ''}`} role="status">
    <svg viewBox="0 0 64 64" aria-hidden>
      <path
        className="cargando__trazo"
        pathLength={100}
        d="M24 4h36v36a20 20 0 0 1-20 20H4V24A20 20 0 0 1 24 4z"
      />
      <path className="cargando__hoja" d="M28 20h16v8a16 16 0 0 1-16 16h-8v-8a16 16 0 0 1 8-16z" />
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
