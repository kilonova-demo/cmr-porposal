import {
  CheckCircleFilled,
  ClockCircleFilled,
  MinusCircleOutlined,
  RightCircleFilled,
} from '@ant-design/icons';
import { duracion } from '@/dominio/formato';
import { NOMBRE_ACTOR, plazo } from '@/dominio/reglas';
import type { Vinculacion } from '@/dominio/tipos';
import { useEstado } from '@/estado/tienda';
import { IndicadorPlazo } from './comunes';
import './RecorridoVinculacion.css';

const ICONO = {
  hecho: CheckCircleFilled,
  curso: RightCircleFilled,
  pendiente: ClockCircleFilled,
  omitido: MinusCircleOutlined,
};
const DICE = {
  hecho: 'Terminado',
  curso: 'En curso',
  pendiente: 'Pendiente',
  omitido: 'No aplica',
};

const ETAPAS = ['Registro', 'Validación', 'Firmas'] as const;
const resumen = (v: Vinculacion, etapa: (typeof ETAPAS)[number]) => {
  const ps = v.pasos.filter((p) => p.etapa === etapa);
  const estado = ps.some((p) => p.estado === 'curso')
    ? 'curso'
    : ps.length && ps.every((p) => p.estado === 'hecho' || p.estado === 'omitido')
      ? 'hecho'
      : 'pendiente';
  return { ps, estado } as const;
};

/** Las tres etapas en una línea, para las tablas. */
export const Avance = ({ v }: { v: Vinculacion }) => (
  <span
    className="avance"
    role="img"
    aria-label={ETAPAS.map((x) => `${x}: ${DICE[resumen(v, x).estado]}`).join(', ')}
  >
    {ETAPAS.map((x) => (
      <i key={x} className={`avance--${resumen(v, x).estado}`} />
    ))}
  </span>
);

/** Las tres etapas y los pasos de cada una, con sus tiempos. En el portal va sin detalles internos. */
export function RecorridoVinculacion({ v, publico }: { v: Vinculacion; publico?: boolean }) {
  const { ahora } = useEstado();
  return (
    <ol className="recorrido">
      {ETAPAS.map((etapa, n) => {
        const { ps, estado } = resumen(v, etapa);
        return (
          <li
            className={`recorrido__etapa recorrido__etapa--${estado}`}
            key={etapa}
            aria-current={estado === 'curso' ? 'step' : undefined}
          >
            <div className="recorrido__cabeza">
              <span className="recorrido__numero">{n + 1}</span>
              <div>
                <h3>{etapa}</h3>
                <small>{DICE[estado]}</small>
              </div>
            </div>
            {!publico && (
              <ul className="recorrido__pasos">
                {ps.map((p) => {
                  const Icono = ICONO[p.estado];
                  return (
                    <li className={`recorrido__paso recorrido__paso--${p.estado}`} key={p.id}>
                      <Icono aria-label={DICE[p.estado]} />
                      <span>
                        <strong>{p.nombre}</strong>
                        {p.estado === 'curso' && (
                          <>
                            <small>
                              {NOMBRE_ACTOR[p.responsable]} · {p.horas} h
                            </small>
                            <IndicadorPlazo plazo={plazo(p.desde!, p.horas, ahora)} />
                          </>
                        )}
                        {p.estado === 'hecho' && (
                          <small>
                            {p.por}, en {duracion(p.hasta! - p.desde!)}
                          </small>
                        )}
                        {p.nota && <small>{p.nota}</small>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
