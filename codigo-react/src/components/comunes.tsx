import {
  ApartmentOutlined,
  ArrowLeftOutlined,
  ArrowUpOutlined,
  AuditOutlined,
  BankOutlined,
  BarChartOutlined,
  BellOutlined,
  BulbOutlined,
  CheckCircleFilled,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleFilled,
  CustomerServiceOutlined,
  DollarOutlined,
  ExclamationCircleFilled,
  FileTextOutlined,
  HistoryOutlined,
  InboxOutlined,
  MessageOutlined,
  RiseOutlined,
  RollbackOutlined,
  SafetyOutlined,
  TeamOutlined,
  TrophyOutlined,
  WarningFilled,
} from '@ant-design/icons';
import { Button, Input, Segmented, Table, Timeline, Tooltip, type TableProps } from 'antd';
import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { duracion, fechaHora } from '@/domain/formato';
import type { Plazo } from '@/domain/reglas';
import type { EstadoCliente, Evento } from '@/domain/tipos';
import './comunes.css';

interface PropsPagina {
  titulo: string;
  subtitulo?: ReactNode;
  extra?: ReactNode;
  volver?: { a: string; texto: string };
  /** Nombre de la persona o empresa que protagoniza la página */
  avatar?: string;
}
export const Pagina = ({
  titulo,
  subtitulo,
  extra,
  volver,
  avatar,
  children,
}: PropsWithChildren<PropsPagina>) => (
  <div className="pagina">
    <header className="pagina__cabeza">
      <div>
        {volver && (
          <p className="pagina__volver">
            <Link to={volver.a}>
              <ArrowLeftOutlined /> {volver.texto}
            </Link>
          </p>
        )}
        <div className="pagina__identidad">
          {avatar && <Avatar nombre={avatar} grande />}
          <div>
            <h1>{titulo}</h1>
            {subtitulo && <div className="pagina__subtitulo">{subtitulo}</div>}
          </div>
        </div>
      </div>
      {extra}
    </header>
    {children}
  </div>
);

/** Icono según lo que contiene el panel. Los títulos que no están aquí van sin icono. */
const ICONOS: Record<string, ReactNode> = {
  'Mis pendientes': <InboxOutlined />,
  'Mis metas': <TrophyOutlined />,
  'Estado del sistema': <SafetyOutlined />,
  'Cerrado en el mes, por persona': <RiseOutlined />,
  Casos: <InboxOutlined />,
  Causas: <BarChartOutlined />,
  'Causas de las PQR': <BarChartOutlined />,
  'Causas de devolución': <RollbackOutlined />,
  'Calidad del dato': <SafetyOutlined />,
  'Embudo por valor': <RiseOutlined />,
  'Tiempo promedio por tramo': <ClockCircleOutlined />,
  Conversación: <MessageOutlined />,
  'Datos del caso': <FileTextOutlined />,
  'Guías que pueden ayudar': <BulbOutlined />,
  Documentos: <FileTextOutlined />,
  'Documentos para firmar': <FileTextOutlined />,
  Historial: <HistoryOutlined />,
  Devoluciones: <RollbackOutlined />,
  'Personas relacionadas': <TeamOutlined />,
  'Personas y empresas relacionadas': <TeamOutlined />,
  Usuarios: <TeamOutlined />,
  Roles: <TeamOutlined />,
  Contratos: <FileTextOutlined />,
  Operaciones: <DollarOutlined />,
  'API del CRM': <ApartmentOutlined />,
  'Eventos que envía': <BellOutlined />,
  'Últimos envíos': <HistoryOutlined />,
  'Permisos por perfil': <SafetyOutlined />,
  'Metas por perfil': <TrophyOutlined />,
  Auditoría: <AuditOutlined />,
  Integraciones: <ApartmentOutlined />,
  'Mapa del grupo económico': <ApartmentOutlined />,
  'Cadena de propiedad': <TeamOutlined />,
  Cupos: <BankOutlined />,
  'Cupos del grupo': <BankOutlined />,
  Productos: <BankOutlined />,
  'Mis productos': <BankOutlined />,
  Cotizaciones: <DollarOutlined />,
  'Catálogo de productos': <BankOutlined />,
  Campañas: <BellOutlined />,
  'Negocios perdidos': <HistoryOutlined />,
  Interacciones: <MessageOutlined />,
  'Últimas interacciones': <MessageOutlined />,
  'Autorizaciones de datos': <SafetyOutlined />,
  'En breve': <BulbOutlined />,
  'Casos y PQR': <CustomerServiceOutlined />,
  'Mis solicitudes': <CustomerServiceOutlined />,
  'Preguntas frecuentes': <BulbOutlined />,
  Avisos: <BellOutlined />,
  'Mis aprobaciones': <CheckOutlined />,
  Decisiones: <AuditOutlined />,
  'Alertas del monitoreo transaccional': <WarningFilled />,
  Versiones: <HistoryOutlined />,
  'Paso elegido': <ApartmentOutlined />,
};
export const Icono = ({ children }: PropsWithChildren) => (
  <span className="icono" aria-hidden>
    {children}
  </span>
);

export const Panel = ({
  titulo,
  extra,
  children,
}: PropsWithChildren<{ titulo?: ReactNode; extra?: ReactNode }>) => (
  <section className="panel">
    {titulo && (
      <div className="panel__cabeza">
        <div className="panel__titulo">
          {typeof titulo === 'string' && ICONOS[titulo] && <Icono>{ICONOS[titulo]}</Icono>}
          <h2>{titulo}</h2>
        </div>
        {extra}
      </div>
    )}
    {children}
  </section>
);

export type Tono = 'gris' | 'azul' | 'verde' | 'ambar' | 'rojo' | 'violeta';
export const Etiqueta = ({
  tono = 'gris',
  icono,
  children,
}: PropsWithChildren<{ tono?: Tono; icono?: ReactNode }>) => (
  <span className={`etiqueta etiqueta--${tono}`}>
    {icono}
    {children}
  </span>
);

/** Iniciales sobre un disco de color. El color sale del nombre y no comunica un estado. */
export function Avatar({ nombre, grande }: { nombre: string; grande?: boolean }) {
  const letras = nombre
    .split(' ')
    .filter((p) => /^[A-ZÁÉÍÓÚÑ]/.test(p))
    .slice(0, 2)
    .map((p) => p[0])
    .join('');
  const tono = [...nombre].reduce((s, l) => s + l.charCodeAt(0), 0) % 5;
  return (
    <span className={`avatar avatar--${tono} ${grande ? 'avatar--grande' : ''}`} aria-hidden>
      {letras}
    </span>
  );
}

const ESTADOS: Record<EstadoCliente | 'prospecto', [string, Tono]> = {
  prospecto: ['Prospecto', 'gris'],
  vinculacion: ['En vinculación', 'azul'],
  activo: ['Activo', 'verde'],
  inactivo: ['Inactivo', 'gris'],
  integracion: ['En integración', 'violeta'],
  bloqueado: ['Bloqueado', 'rojo'],
};
export const EstadoDeCliente = ({ estado }: { estado: EstadoCliente | 'prospecto' }) => (
  <Etiqueta
    tono={ESTADOS[estado][1]}
    icono={estado === 'bloqueado' ? <CloseCircleFilled /> : undefined}
  >
    {ESTADOS[estado][0]}
  </Etiqueta>
);
export const NOMBRE_ESTADO = (e: EstadoCliente) => ESTADOS[e][0];

/** Tiempo de atención: icono, texto y, si urge, color. */
export function IndicadorPlazo({ plazo }: { plazo: Pick<Plazo, 'nivel'> & { restante?: number } }) {
  const { nivel, restante } = plazo;
  if (nivel === 'cerrado')
    return (
      <span className="plazo">
        <CheckOutlined /> {(restante ?? 0) >= 0 ? 'A tiempo' : 'Fuera de tiempo'}
      </span>
    );
  const Icono =
    nivel === 'vencido'
      ? ExclamationCircleFilled
      : nivel === 'aviso'
        ? WarningFilled
        : ClockCircleOutlined;
  const texto =
    restante === undefined
      ? 'Requiere atención'
      : restante < 0
        ? `Vencido hace ${duracion(-restante)}`
        : `${nivel === 'aviso' ? 'Por vencer, quedan' : 'Quedan'} ${duracion(restante)}`;
  return (
    <span className={`plazo plazo--${nivel}`}>
      <Icono /> {texto}
    </span>
  );
}

export const Datos = ({ campos }: { campos: [string, ReactNode][] }) => (
  <dl className="datos">
    {campos.map(([k, v]) => (
      <div className="datos__campo" key={k}>
        <dt>{k}</dt>
        <dd>{v || 'Sin dato'}</dd>
      </div>
    ))}
  </dl>
);
export interface Cifra {
  nombre: string;
  valor: ReactNode;
  detalle?: string;
  icono: ReactNode;
  /** Adónde lleva el botón de la esquina */
  ruta?: string;
}
export const Cifras = ({ cifras }: { cifras: Cifra[] }) => (
  <ul className="cifras">
    {cifras.map((c) => (
      <li className="cifras__una" key={c.nombre}>
        <span className="cifras__nombre">
          <Icono>{c.icono}</Icono>
          {c.nombre}
        </span>
        <span className="cifras__valor">
          {c.detalle && <small>{c.detalle}</small>}
          <strong className={String(c.valor).length > 5 ? 'cifras__larga' : ''}>{c.valor}</strong>
        </span>
        {c.ruta && (
          <Link className="cifras__ir" to={c.ruta} aria-label={`Ver ${c.nombre.toLowerCase()}`}>
            <ArrowUpOutlined rotate={45} />
          </Link>
        )}
      </li>
    ))}
  </ul>
);

export interface Barra {
  nombre: string;
  valor: number;
  texto: string;
  detalle?: string;
}
/** Magnitudes en un solo tono, con el valor escrito. El detalle sale al pasar el cursor o con Tab. */
export function Barras({ barras, max, dice }: { barras: Barra[]; max?: number; dice: string }) {
  const tope = max ?? Math.max(1, ...barras.map((b) => b.valor));
  return (
    <ul className="barras" aria-label={dice}>
      {barras.map((b) => (
        <Tooltip key={b.nombre} title={b.detalle}>
          <li className="barras__fila" tabIndex={b.detalle ? 0 : undefined}>
            <span>{b.nombre}</span>
            <svg aria-hidden preserveAspectRatio="none">
              <rect className="barras__pista" width="100%" height="100%" rx="9" />
              {b.valor > 0 && (
                <rect
                  className="barras__valor"
                  width={`${(b.valor / tope) * 100}%`}
                  height="100%"
                  rx="9"
                />
              )}
            </svg>
            <span className="barras__cifra">{b.texto}</span>
          </li>
        </Tooltip>
      ))}
    </ul>
  );
}

export function Tabla<T extends object>(p: TableProps<T>) {
  return (
    <Table<T>
      size="middle"
      pagination={{
        defaultPageSize: 10,
        pageSizeOptions: [10, 25, 50],
        showSizeChanger: true,
        hideOnSinglePage: (p.dataSource?.length ?? 0) <= 10,
      }}
      scroll={{ x: 640 }}
      locale={{ emptyText: <p className="vacio">No hay registros con estos filtros.</p> }}
      {...p}
    />
  );
}

export const LineaDeTiempo = ({ eventos }: { eventos: Evento[] }) =>
  eventos.length ? (
    <Timeline
      items={eventos.map((v) => ({
        key: v.n,
        children: (
          <>
            <span className="linea__que">{v.accion}</span> <span>{v.objeto}</span>
            {v.detalle && <p className="suave">{v.detalle}</p>}
            <small className="linea__meta">
              {v.por}, {fechaHora(v.fecha)}
            </small>
          </>
        ),
      }))}
    />
  ) : (
    <p className="vacio">Todavía no hay movimientos en esta sesión.</p>
  );

export const Verificacion = ({
  lista,
}: {
  lista: { texto: string; ok: boolean; detalle?: string }[];
}) => (
  <ul className="verifica">
    {lista.map((x) => (
      <li key={x.texto}>
        {x.ok ? (
          <CheckCircleFilled className="verifica__icono verifica__icono--ok" />
        ) : (
          <CloseCircleFilled className="verifica__icono verifica__icono--mal" />
        )}
        <span>
          <span className="solo-lector">{x.ok ? 'Cumple: ' : 'No cumple: '}</span>
          {x.texto}
          {x.detalle && <small>{x.detalle}</small>}
        </span>
      </li>
    ))}
  </ul>
);

const nuevoCodigo = () => String(Math.floor(100000 + Math.random() * 900000));
const MEDIOS = { correo: 'correo', sms: 'SMS' } as const;
/** Código de un solo uso, simulado: aparece en pantalla porque no se envía ningún mensaje. */
export function DobleFactor({
  alVerificar,
  boton = 'Verificar',
}: {
  alVerificar: () => void;
  boton?: string;
}) {
  const [codigo, setCodigo] = useState(nuevoCodigo);
  const [medio, setMedio] = useState<keyof typeof MEDIOS>('correo');
  const [valor, setValor] = useState('');
  const [error, setError] = useState('');
  const [intentos, setIntentos] = useState(3);
  const verificar = () => {
    if (valor === codigo) return alVerificar();
    setValor('');
    if (intentos === 1) {
      setCodigo(nuevoCodigo());
      setIntentos(3);
      return setError('Tres intentos fallidos. Generamos un código nuevo.');
    }
    setIntentos(intentos - 1);
    setError(
      `El código no coincide. ${intentos - 1 === 1 ? 'Le queda 1 intento' : `Le quedan ${intentos - 1} intentos`}.`,
    );
  };
  return (
    <form
      className="doble-factor"
      onSubmit={(ev) => {
        ev.preventDefault();
        verificar();
      }}
    >
      <p>
        <SafetyOutlined /> Enviamos un código de 6 dígitos a{' '}
        <strong>{medio === 'correo' ? 'm•••••@ejemplo.test' : '••• ••• 42 18'}</strong>.
      </p>
      <Segmented<keyof typeof MEDIOS>
        block
        aria-label="Cómo recibir el código"
        value={medio}
        onChange={(m) => {
          setMedio(m);
          setCodigo(nuevoCodigo());
          setValor('');
          setError('');
        }}
        options={[
          { value: 'correo', label: 'Por correo' },
          { value: 'sms', label: 'Por SMS' },
        ]}
      />
      <Input.OTP
        key={`${codigo}-${intentos}`}
        length={6}
        value={valor}
        onChange={setValor}
        onInput={(v) => setValor(v.join(''))}
        autoFocus
        formatter={(t) => t.replace(/\D/g, '')}
        aria-label="Código de verificación"
      />
      {error && (
        <p className="doble-factor__error" role="alert">
          <CloseCircleFilled /> {error}
        </p>
      )}
      <p className="doble-factor__demo">
        <small>Código simulado. No enviamos ningún {MEDIOS[medio]}</small>
        <br />
        <span className="doble-factor__codigo">{codigo}</span>
      </p>
      <Button type="primary" htmlType="submit" block disabled={valor.length < 6}>
        {boton}
      </Button>
    </form>
  );
}
