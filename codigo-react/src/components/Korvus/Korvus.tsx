import {
  ANILLO,
  CINTA,
  CINTA_INICIO,
  CINTA_INTERIOR,
  PALABRA,
  PALABRA_ALTO,
  PALABRA_ANCHO,
} from './trazos';
import './Korvus.css';

interface SimboloProps {
  /** Para fondos oscuros. */
  negativo?: boolean;
  /** «carga» gira sin parar; «entrada» aparece girando una vez. */
  movimiento?: 'carga' | 'entrada';
}

const GIROS = [0, 120, 240];

/**
 * Símbolo de Korvus: tres cintas suaves giran alrededor de un anillo y se desvanecen.
 * Los azules vienen de Kilonova.
 */
export const SimboloKorvus = ({ negativo, movimiento }: SimboloProps) => (
  <svg
    className={`korvus ${negativo ? 'korvus--negativo' : ''} ${movimiento ? `korvus--${movimiento}` : ''}`}
    viewBox="-104 -104 208 208"
    aria-hidden
  >
    <g className="korvus__giro">
      {GIROS.map((g) => (
        <path key={g} className="korvus__cinta" d={CINTA} transform={`rotate(${g})`} />
      ))}
      <path className="korvus__cinta" d={CINTA_INICIO} />
      <circle className="korvus__anillo" r={ANILLO.radio} strokeWidth={ANILLO.grosor} />
      {GIROS.map((g) => (
        <path key={g} className="korvus__interior" d={CINTA_INTERIOR} transform={`rotate(${g})`} />
      ))}
    </g>
  </svg>
);

/** La palabra «Korvus» en la letra de los títulos. */
export const PalabraKorvus = () => (
  <svg
    className="korvus-palabra"
    viewBox={`0 ${-PALABRA_ALTO - 3} ${PALABRA_ANCHO} ${PALABRA_ALTO + 7}`}
    role="img"
    aria-label="Korvus"
  >
    <path d={PALABRA} />
  </svg>
);

/** Logo horizontal, con la firma de Kilonova debajo. */
export const LogoKorvus = ({ negativo, movimiento }: SimboloProps) => (
  <span className={`korvus-logo ${negativo ? 'korvus-logo--negativo' : ''}`}>
    <SimboloKorvus negativo={negativo} movimiento={movimiento} />
    <span className="korvus-logo__texto">
      <PalabraKorvus />
      <small>Con tecnología de Kilonova</small>
    </span>
  </span>
);

/** Degradados del símbolo. Se declaran una sola vez, junto a los de las gráficas. */
export const DegradadosKorvus = () => (
  <>
    {['', '-negativo'].map((tono) =>
      [
        { parte: 'cinta', inicio: -44, fin: 29, medio: 0.42 },
        { parte: 'interior', inicio: -29, fin: 10, medio: 0.4 },
      ].map(({ parte, inicio, fin, medio }) => (
        <linearGradient
          key={parte + tono}
          id={`korvus-${parte}${tono}`}
          className={`korvus-tono korvus-tono--${parte} ${tono && 'korvus-tono--negativo'}`}
          gradientUnits="userSpaceOnUse"
          x1={inicio}
          y1={inicio}
          x2={fin}
          y2={fin}
        >
          <stop />
          <stop offset={medio} />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
      )),
    )}
  </>
);
