import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  CustomerServiceOutlined,
  FunnelPlotOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Link } from 'react-router-dom';
import {
  Barras,
  Cifras,
  Etiqueta,
  IndicadorPlazo,
  Panel,
  type Barra,
  type Cifra,
} from '@/components/comunes';
import { DIA, fechaLarga, millones, plural } from '@/domain/formato';
import { avances, cerradoPor, oportunidades } from '@/domain/metas';
import { calidad, pasoActual, pendientes, puede, usuarioDe, visibles } from '@/domain/reglas';
import type { Estado, Modulo } from '@/domain/tipos';
import { useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import './Inicio.css';

/** Los más urgentes. El resto está en la bandeja. */
const EN_INICIO = 6;
/** Administración no tiene metas: ve si el sistema está bien. */
const sistema = (e: Estado): Barra[] => {
  const bien = e.integraciones.filter((i) => i.estado === 'En línea').length;
  return [
    {
      nombre: 'Integraciones en línea',
      valor: (bien / e.integraciones.length) * 100,
      texto: `${bien} de ${e.integraciones.length}`,
    },
    ...calidad(e, e.clientes).map((c) => ({ ...c, texto: `${c.valor} %` })),
  ];
};

function Metas() {
  const e = useEstado();
  const [principal, ...l] = avances(e, useRol());
  return (
    <>
      {principal && (
        <Link className="medidor" to={principal.meta.ruta}>
          <svg viewBox="0 0 200 112" aria-hidden>
            <path className="medidor__pista" pathLength={100} d="M16 100a84 84 0 0 1 168 0" />
            {principal.avance > 0 && (
              <path
                className="medidor__valor"
                pathLength={100}
                strokeDasharray={`${principal.avance} 200`}
                d="M16 100a84 84 0 0 1 168 0"
              />
            )}
          </svg>
          <strong>{principal.valor}</strong>
          <span className="medidor__nombre">{principal.meta.nombre}</span>
          <small>
            {principal.objetivo}
            {principal.cumplida && ', cumplida'}
          </small>
        </Link>
      )}
      <ul className="metas">
        {l.map(({ meta, avance, cumplida, valor, objetivo }) => (
          <li key={meta.id}>
            <Link className="metas__una" to={meta.ruta}>
              <span className="metas__cabeza">
                <span>{meta.nombre}</span>
                <strong>{valor}</strong>
              </span>
              <progress max={100} value={avance} aria-label={meta.nombre} />
              <span className="metas__cabeza">
                <small>{objetivo}</small>
                {cumplida && (
                  <Etiqueta tono="verde" icono={<CheckCircleOutlined />}>
                    Cumplida
                  </Etiqueta>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Inicio() {
  const e = useEstado();
  const rol = useRol();
  const l = pendientes(e, rol);
  const urgentes = l.filter((p) => p.nivel !== 'normal').length;
  const clientes = visibles(e, rol);
  const abiertos = oportunidades(e, rol);
  /** El botón solo sale si el perfil puede abrir el módulo */
  const lleva = (m: Modulo, ruta = `/${m}`) => (puede(e, rol, m) ? ruta : undefined);
  const cifras: Cifra[] = [
    {
      nombre: 'Clientes activos',
      valor: clientes.filter((c) => c.estado === 'activo').length,
      detalle: `de ${clientes.length} a su alcance`,
      icono: <TeamOutlined />,
      ruta: lleva('clientes'),
    },
    {
      nombre: 'En vinculación',
      valor: e.vinculaciones.filter((v) => pasoActual(v) && v.estado === 'curso').length,
      detalle: 'trámites en curso',
      icono: <SafetyCertificateOutlined />,
      ruta: lleva('vinculaciones'),
    },
    rol === 'servicio'
      ? {
          nombre: 'PQR abiertas',
          valor: e.casos.filter((c) => c.estado !== 'Cerrado').length,
          icono: <FunnelPlotOutlined />,
          ruta: lleva('servicio'),
        }
      : {
          nombre: 'Oportunidades',
          valor: abiertos.length,
          detalle: `por ${millones(abiertos.reduce((s, p) => s + p.valor, 0))}`,
          icono: <FunnelPlotOutlined />,
          ruta: lleva('comercial'),
        },
    {
      nombre: 'PQR del último mes',
      valor: e.casos.filter((c) => e.ahora - c.creado < 30 * DIA).length,
      detalle: 'recibidas',
      icono: <CustomerServiceOutlined />,
      ruta: lleva('servicio'),
    },
  ];
  return (
    <div className="pagina">
      <div className="inicio__mosaico">
        <header className="portada">
          <img className="portada__foto" src="./img/edificio.webp" alt="" />
          <span className="portada__fecha">{fechaLarga(e.ahora)}</span>
          <div>
            <h1>Hola, {usuarioDe(e, rol).nombre.split(' ')[0]}</h1>
            <p>
              {l.length
                ? `Tiene ${plural(l.length, 'pendiente', 'pendientes')}${urgentes ? `, ${plural(urgentes, 'urgente', 'urgentes')}` : ''}.`
                : 'Está al día.'}
            </p>
          </div>
          {l[0] && (
            <Link className="portada__accion" to={l[0].ruta}>
              {urgentes ? 'Atender lo más urgente' : 'Empezar por el primero'}
              <ArrowRightOutlined />
            </Link>
          )}
        </header>
        <Cifras cifras={cifras} />
      </div>
      <div className="rejilla rejilla--lado">
        <Panel
          titulo="Mis pendientes"
          extra={
            l.length > EN_INICIO && <Link to="/bandeja">Ver los {l.length} en la bandeja</Link>
          }
        >
          {l.length ? (
            <ul className="pendientes">
              {l.slice(0, EN_INICIO).map((p) => (
                <li className="pendiente" key={p.clave}>
                  <span>
                    <Etiqueta>{p.tipo}</Etiqueta>
                  </span>
                  <span>
                    <strong>{p.titulo}</strong>
                    <small>{p.detalle}</small>
                  </span>
                  <IndicadorPlazo plazo={p} />
                  <Link className="pendiente__abrir" to={p.ruta} aria-label={`Abrir ${p.titulo}`}>
                    <ArrowRightOutlined />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="vacio">
              <CheckCircleOutlined /> No tiene nada pendiente.
            </p>
          )}
        </Panel>
        <div className="rejilla">
          <Panel titulo={rol === 'admin' ? 'Estado del sistema' : 'Mis metas'}>
            {rol === 'admin' ? (
              <Barras barras={sistema(e)} max={100} dice="Estado del sistema" />
            ) : (
              <Metas />
            )}
          </Panel>
          {rol === 'gerencia' && (
            <Panel titulo="Cerrado en el mes, por persona">
              <Barras
                dice="Monto cerrado por persona"
                barras={cerradoPor(e).map(([nombre, valor]) => ({
                  nombre,
                  valor,
                  texto: millones(valor),
                }))}
              />
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
