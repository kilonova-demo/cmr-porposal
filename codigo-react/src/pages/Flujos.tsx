import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  DeleteOutlined,
  PlusOutlined,
  RobotOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Dropdown,
  Form,
  Input,
  InputNumber,
  Modal,
  Switch,
  Tabs,
  Tooltip,
} from 'antd';
import { Ayuda } from '@/components/Ayuda';
import { Selector } from '@/components/Selector';
import { useAvisos } from '@/hooks/useAvisos';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Datos,
  Etiqueta,
  IndicadorPlazo,
  LineaDeTiempo,
  Pagina,
  Panel,
  Tabla,
} from '@/components/comunes';
import { DialogoForma, REQ } from '@/components/DialogoForma';
import { fechaHora, numero, plural } from '@/domain/formato';
import {
  clienteDe,
  NOMBRE_ACTOR,
  pendientes,
  plazo,
  productoDe,
  revisarFlujo,
  visibles,
  AGENTES,
  puede,
} from '@/domain/reglas';
import type {
  Actor,
  AlertaSarlaft,
  EtapaVinculacion,
  PasoFlujo,
  Rol,
  VersionFlujo,
} from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import { useVista } from '@/hooks/useVista';
import './Flujos.css';

export function Flujos() {
  const rol = useRol();
  const e = useEstado();
  const [vista, setVista] = useVista('vista', rol === 'admin' ? 'disenador' : 'aprobaciones');
  const mios = pendientes(e, rol).filter(
    (p) => p.tipo === 'Vinculación' || (p.tipo === 'Precio especial' && rol === 'gerencia'),
  );
  const [cotizacion, setCotizacion] = useVista('cotizacion', '');
  return (
    <Pagina titulo="Flujos" subtitulo="Aprobaciones, alertas y diseño de los procesos.">
      <Tabs
        activeKey={vista}
        onChange={setVista}
        destroyOnHidden
        items={[
          {
            key: 'aprobaciones',
            label: `Mis aprobaciones (${mios.length})`,
            children: (
              <Panel titulo="Mis aprobaciones">
                <Tabla
                  rowKey="clave"
                  dataSource={mios}
                  columns={[
                    {
                      title: 'Paso',
                      render: (_, p) =>
                        p.tipo === 'Precio especial' ? (
                          <Button type="link" onClick={() => setCotizacion(p.clave)}>
                            {p.titulo}
                          </Button>
                        ) : (
                          <Link to={p.ruta}>{p.titulo}</Link>
                        ),
                    },
                    { title: 'Cliente', dataIndex: 'detalle' },
                    { title: 'Tiempo', render: (_, p) => <IndicadorPlazo plazo={p} /> },
                  ]}
                />
              </Panel>
            ),
          },
          { key: 'alertas', label: 'Alertas SARLAFT', children: <Alertas /> },
          { key: 'disenador', label: 'Diseñador', children: <Disenador /> },
          {
            key: 'historial',
            label: 'Historial',
            children: (
              <Panel titulo="Decisiones">
                <LineaDeTiempo
                  eventos={e.auditoria.filter((x) =>
                    /Aprob|Asign|Devolv|Rechaz|precio especial|coincidencia|Public|Escal|Alerta/.test(
                      x.accion,
                    ),
                  )}
                />
              </Panel>
            ),
          },
        ]}
      />
      {mios.some((p) => p.clave === cotizacion) && (
        <RevisarPrecio id={cotizacion} alCerrar={() => setCotizacion('')} />
      )}
    </Pagina>
  );
}

/** Gerencia aprueba que se le pida el precio a Tesorería. No fija el precio. */
function RevisarPrecio({ id, alCerrar }: { id: string; alCerrar: () => void }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [f] = Form.useForm<{ comentario: string }>();
  const c = e.cotizaciones.find((x) => x.id === id)!;
  const p = productoDe(e, c.productoId);
  const decidir = async (d: 'Aprobada' | 'Devuelta' | 'Rechazada') => {
    const v = await f.validateFields().catch(() => null);
    if (!v) return;
    await ejecutar('decidirPrecioEspecial', rol, id, d, v.comentario);
    message.success(
      d === 'Aprobada'
        ? 'Aprobada. Tesorería ya informó el precio.'
        : `Solicitud ${d.toLowerCase()}`,
    );
    alCerrar();
  };
  return (
    <Modal
      open
      title="Solicitud de precio especial"
      onCancel={alCerrar}
      footer={
        <>
          <Button danger onClick={() => decidir('Rechazada')}>
            Rechazar
          </Button>
          <Button onClick={() => decidir('Devuelta')}>Devolver</Button>
          <Button type="primary" onClick={() => decidir('Aprobada')}>
            Aprobar
          </Button>
        </>
      }
    >
      <div className="pagina">
        <Datos
          campos={[
            ['Cliente', clienteDe(e, c.clienteId).nombre],
            ['Cotización', c.id],
            ['Producto', `${p.nombre}, ${c.plazo} días`],
            ['Monto', `${p.base > 100 ? 'US$' : '$'} ${numero(c.monto)}`],
            ['Precio de Tesorería', `${numero(c.precio, 2)} ${p.unidad}`],
            ['Precio que espera el cliente', `${numero(c.especial!.esperado, 2)} ${p.unidad}`],
            ['Lo pide', c.por],
            ['Motivo', c.especial!.motivo],
          ]}
        />
        <Alert
          type="info"
          showIcon
          message="Al aprobar, la solicitud va a Tesorería, que decide e informa el precio."
        />
        <Form form={f} layout="vertical" requiredMark="optional">
          <Form.Item name="comentario" label="Comentario" rules={REQ}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
}

function Alertas() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const [accion, setAccion] = useState<{ a: AlertaSarlaft; estado: AlertaSarlaft['estado'] }>();
  const mios = new Set(visibles(e, rol).map((c) => c.id));
  const [una, setUna] = useVista('alerta', '');
  const mia = (a: AlertaSarlaft) =>
    a.estado !== 'Cerrada' && rol === (a.estado === 'Escalada' ? 'gerencia' : 'cumplimiento');
  return (
    <Panel
      titulo="Alertas del monitoreo transaccional"
      extra={
        una ? (
          <Button onClick={() => setUna('')}>Ver todas las alertas</Button>
        ) : (
          <small>Las genera el sistema corporativo. Aquí se gestionan.</small>
        )
      }
    >
      <Tabla<AlertaSarlaft>
        rowKey="id"
        dataSource={e.alertas.filter((a) => mios.has(a.clienteId) && (!una || a.id === una))}
        columns={[
          {
            title: 'Alerta',
            render: (_, a) => (
              <>
                {a.texto}
                <br />
                <small>{a.id}</small>
              </>
            ),
          },
          {
            title: 'Cliente',
            render: (_, a) => (
              <Link to={`/clientes/${a.clienteId}`}>{clienteDe(e, a.clienteId).nombre}</Link>
            ),
          },
          {
            title: 'Estado',
            render: (_, a) => (
              <Etiqueta tono={a.estado === 'Cerrada' ? 'verde' : 'azul'}>{a.estado}</Etiqueta>
            ),
          },
          {
            title: 'Tiempo',
            render: (_, a) =>
              a.estado !== 'Cerrada' && (
                <IndicadorPlazo plazo={plazo(a.recibida, a.horas, e.ahora)} />
              ),
          },
          {
            title: 'Acciones',
            render: (_, a) =>
              mia(a) ? (
                <span className="acciones">
                  {a.estado === 'Recibida' && (
                    <Button
                      size="small"
                      onClick={() =>
                        ejecutar('gestionarAlerta', rol, a.id, 'En gestión', 'Tomó la alerta')
                      }
                    >
                      Tomar
                    </Button>
                  )}
                  {a.estado === 'En gestión' && (
                    <Button size="small" onClick={() => setAccion({ a, estado: 'Escalada' })}>
                      Escalar
                    </Button>
                  )}
                  {a.estado !== 'Recibida' && (
                    <Button size="small" onClick={() => setAccion({ a, estado: 'Cerrada' })}>
                      Cerrar
                    </Button>
                  )}
                </span>
              ) : null,
          },
        ]}
      />
      <DialogoForma<{ nota: string }>
        titulo={accion?.estado === 'Escalada' ? 'Escalar a Gerencia' : 'Cerrar la alerta'}
        boton="Guardar"
        abierto={!!accion}
        alCerrar={() => setAccion(undefined)}
        alGuardar={(v) => ejecutar('gestionarAlerta', rol, accion!.a.id, accion!.estado, v.nota)}
      >
        <Form.Item name="nota" label="Justificación" rules={REQ}>
          <Input.TextArea rows={3} />
        </Form.Item>
      </DialogoForma>
    </Panel>
  );
}

const ETAPAS: EtapaVinculacion[] = ['Registro', 'Validación', 'Firmas'];
const TIPOS: Record<PasoFlujo['tipo'], string> = {
  registro: 'Formulario del cliente',
  datos: 'Validación de datos',
  listas: 'Servicio externo: listas restrictivas',
  severidad: 'Debida diligencia',
  aprobacion: 'Aprobación',
  tarea: 'Tarea',
  firma: 'Servicio externo: AutenTIC',
  notificacion: 'Aviso automático',
};
const base = { minSeveridad: 1, escala: 'gerencia' } as const;
const PLANTILLAS: Record<string, Omit<PasoFlujo, 'id' | 'etapa'>> = {
  alm: {
    ...base,
    nombre: 'Visto bueno de ALM',
    tipo: 'aprobacion',
    responsable: 'gerencia',
    horas: 8,
  },
  aprobacion: {
    ...base,
    nombre: 'Aprobación nueva',
    tipo: 'aprobacion',
    responsable: 'gerencia',
    horas: 8,
  },
  tarea: { ...base, nombre: 'Tarea nueva', tipo: 'tarea', responsable: 'comercial', horas: 8 },
  listas: {
    ...base,
    nombre: 'Listas restrictivas',
    tipo: 'listas',
    responsable: 'cumplimiento',
    horas: 4,
  },
  firma: {
    ...base,
    nombre: 'Firma con AutenTIC',
    tipo: 'firma',
    responsable: 'cliente',
    horas: 48,
  },
  notificacion: {
    ...base,
    nombre: 'Aviso al cliente',
    tipo: 'notificacion',
    responsable: 'sistema',
    horas: 1,
  },
};
const roles = (l: Actor[]) => l.map((value) => ({ value, label: NOMBRE_ACTOR[value] }));
const INTERNOS: Rol[] = ['comercial', 'cumplimiento', 'gerencia', 'servicio', 'admin'];

function Disenador() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const edita = puede(e, rol, 'flujos:editar');
  const vigente = e.flujo[0];
  const [pasos, setPasos] = useState<PasoFlujo[]>(() => structuredClone(vigente.pasos));
  const [sel, setSel] = useState<string>();
  const [publica, setPublica] = useState(false);
  const cambio = JSON.stringify(pasos) !== JSON.stringify(vigente.pasos);
  const errores = revisarFlujo(pasos);
  const paso = pasos.find((p) => p.id === sel);
  const editar = (d: Partial<PasoFlujo>) =>
    setPasos(pasos.map((p) => (p.id === sel ? { ...p, ...d } : p)));
  const mover = (id: string, d: number) => {
    const l = [...pasos];
    const i = l.findIndex((p) => p.id === id);
    [l[i], l[i + d]] = [l[i + d], l[i]];
    setPasos(l);
  };
  const agregar = (etapa: EtapaVinculacion, clave: string) => {
    const id = `n${Date.now()}`;
    const ultimo = pasos.reduce(
      (k, p, i) => (ETAPAS.indexOf(p.etapa) <= ETAPAS.indexOf(etapa) ? i : k),
      -1,
    );
    setPasos([
      ...pasos.slice(0, ultimo + 1),
      { ...PLANTILLAS[clave], id, etapa },
      ...pasos.slice(ultimo + 1),
    ]);
    setSel(id);
  };
  return (
    <div className="rejilla rejilla--lado">
      <div className="disenador">
        <div className="panel__cabeza">
          <p>
            Vinculación de clientes, <strong>versión {vigente.version}</strong>
            {cambio && ' con cambios sin publicar'}.{' '}
            {plural(pasos.filter((p) => p.agente).length, 'paso con agente', 'pasos con agente')}.
          </p>
          {edita && (
            <div className="acciones">
              <Button
                disabled={!cambio}
                onClick={() => {
                  setPasos(structuredClone(vigente.pasos));
                  setSel(undefined);
                }}
              >
                Descartar cambios
              </Button>
              <Button
                type="primary"
                disabled={!cambio || !!errores.length}
                onClick={() => setPublica(true)}
              >
                Publicar versión
              </Button>
            </div>
          )}
        </div>
        {!edita && (
          <Alert
            type="info"
            showIcon
            message="Puede consultar el flujo. Lo modifica Administración."
          />
        )}
        {!!errores.length && (
          <Alert
            type="error"
            showIcon
            message="Corrija esto antes de publicar"
            description={
              <ul>
                {errores.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            }
          />
        )}
        {ETAPAS.map((etapa) => {
          const l = pasos.filter((p) => p.etapa === etapa);
          return (
            <section className="disenador__etapa" key={etapa}>
              <h3>{etapa}</h3>
              <ol className="disenador__pasos">
                {l.map((p, i) => (
                  <li
                    className={`disenador__paso ${sel === p.id ? 'disenador__paso--sel' : ''}`}
                    key={p.id}
                  >
                    <button
                      type="button"
                      className="disenador__abrir"
                      aria-pressed={sel === p.id}
                      onClick={() => setSel(p.id)}
                    >
                      <small>{TIPOS[p.tipo]}</small>
                      <strong>{p.nombre || 'Sin nombre'}</strong>
                      <small>
                        {NOMBRE_ACTOR[p.responsable]} · {p.horas} h
                        {p.minSeveridad > 1 ? ` · desde severidad ${p.minSeveridad}` : ''}
                      </small>
                      {p.agente && !edita && (
                        <Etiqueta tono="violeta" icono={<RobotOutlined />}>
                          Con agente
                        </Etiqueta>
                      )}
                    </button>
                    {edita && AGENTES[p.tipo] && (
                      <label className="disenador__interruptor">
                        <Switch
                          size="small"
                          checked={!!p.agente}
                          onChange={(agente) =>
                            setPasos(pasos.map((x) => (x.id === p.id ? { ...x, agente } : x)))
                          }
                          aria-label={`${AGENTES[p.tipo]!.nombre} en ${p.nombre}`}
                        />
                        <RobotOutlined /> {p.agente ? 'Agente activo' : 'Sin agente'}
                      </label>
                    )}
                    {edita && (
                      <div className="disenador__botones">
                        <Tooltip title="Mover antes">
                          <Button
                            size="small"
                            type="text"
                            icon={<ArrowLeftOutlined />}
                            aria-label={`Mover antes ${p.nombre}`}
                            disabled={!i}
                            onClick={() => mover(p.id, -1)}
                          />
                        </Tooltip>
                        <Tooltip title="Mover después">
                          <Button
                            size="small"
                            type="text"
                            icon={<ArrowRightOutlined />}
                            aria-label={`Mover después ${p.nombre}`}
                            disabled={i === l.length - 1}
                            onClick={() => mover(p.id, 1)}
                          />
                        </Tooltip>
                        <Tooltip title="Quitar">
                          <Button
                            size="small"
                            type="text"
                            icon={<DeleteOutlined />}
                            aria-label={`Quitar ${p.nombre}`}
                            onClick={() => {
                              setPasos(pasos.filter((x) => x.id !== p.id));
                              setSel(undefined);
                            }}
                          />
                        </Tooltip>
                      </div>
                    )}
                  </li>
                ))}
                {edita && etapa !== 'Registro' && (
                  <li className="disenador__agregar">
                    <Dropdown
                      trigger={['click']}
                      menu={{
                        onClick: ({ key }) => agregar(etapa, key),
                        items: Object.entries(PLANTILLAS).map(([key, p]) => ({
                          key,
                          label:
                            key === 'aprobacion'
                              ? 'Aprobación'
                              : key === 'tarea'
                                ? 'Tarea'
                                : p.nombre,
                        })),
                      }}
                    >
                      <Button icon={<PlusOutlined />}>Agregar paso</Button>
                    </Dropdown>
                  </li>
                )}
              </ol>
            </section>
          );
        })}
      </div>
      <div className="rejilla">
        <Panel titulo="Paso elegido">
          {paso ? (
            <Form layout="vertical" disabled={!edita}>
              <Form.Item label="Nombre" htmlFor="paso-nombre">
                <Input
                  id="paso-nombre"
                  value={paso.nombre}
                  onChange={(x) => editar({ nombre: x.target.value })}
                />
              </Form.Item>
              <Form.Item label="Responsable" htmlFor="paso-rol">
                <Selector
                  id="paso-rol"
                  value={paso.responsable}
                  disabled={!edita || ['registro', 'firma', 'notificacion'].includes(paso.tipo)}
                  onChange={(responsable) => editar({ responsable })}
                  options={roles(
                    ['registro', 'firma'].includes(paso.tipo)
                      ? ['cliente']
                      : paso.tipo === 'notificacion'
                        ? ['sistema']
                        : ['comercial', 'cumplimiento', 'gerencia'],
                  )}
                />
              </Form.Item>
              <Form.Item label="Tiempo de atención, en horas" htmlFor="paso-horas">
                <InputNumber
                  id="paso-horas"
                  min={1}
                  max={720}
                  value={paso.horas}
                  onChange={(n) => editar({ horas: n ?? 1 })}
                />
              </Form.Item>
              <Form.Item label="Si se vence, escala a" htmlFor="paso-escala">
                <Selector
                  id="paso-escala"
                  value={paso.escala}
                  onChange={(escala) => editar({ escala })}
                  options={roles(INTERNOS)}
                />
              </Form.Item>
              {AGENTES[paso.tipo] && (
                <div className="disenador__agente">
                  <Switch
                    id="paso-agente"
                    checked={!!paso.agente}
                    onChange={(agente) => editar({ agente })}
                    aria-describedby="paso-agente-hace"
                  />
                  <div>
                    <label htmlFor="paso-agente">
                      <strong>{AGENTES[paso.tipo]!.nombre}</strong>
                    </label>
                    <Ayuda
                      dice="De dónde sale el agente"
                      texto="La inteligencia la pone Kilonova y se adapta a los criterios de Corficolombiana. El agente prepara el paso; aprobar o rechazar sigue en manos de la persona responsable."
                    />
                    <small id="paso-agente-hace">{AGENTES[paso.tipo]!.hace}</small>
                  </div>
                </div>
              )}
              {(paso.tipo === 'aprobacion' || paso.tipo === 'tarea') && (
                <Form.Item label="Se ejecuta" htmlFor="paso-sev">
                  <Selector
                    id="paso-sev"
                    value={paso.minSeveridad}
                    onChange={(minSeveridad) => editar({ minSeveridad })}
                    options={[
                      { value: 1, label: 'Siempre' },
                      { value: 2, label: 'Desde severidad 2' },
                      { value: 3, label: 'Solo en severidad 3' },
                    ]}
                  />
                </Form.Item>
              )}
            </Form>
          ) : (
            <p className="suave">Elija un paso para ver o cambiar sus reglas.</p>
          )}
        </Panel>
        <Panel titulo="Versiones">
          <ul className="renglones">
            {e.flujo.map((x: VersionFlujo, i) => (
              <li key={x.version}>
                <span className="renglones__texto">
                  <strong>
                    Versión {x.version}
                    {!i && ', vigente'}
                  </strong>
                  {x.nota}
                  <br />
                  <small>
                    {x.por}, {fechaHora(x.publicada)}
                  </small>
                </span>
                {edita && !!i && (
                  <Button
                    size="small"
                    onClick={() => {
                      setPasos(structuredClone(x.pasos));
                      setSel(undefined);
                    }}
                    aria-label={`Cargar la versión ${x.version}`}
                  >
                    Cargar
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <DialogoForma<{ nota: string }>
        titulo={`Publicar la versión ${vigente.version + 1}`}
        boton="Publicar"
        abierto={publica}
        alCerrar={() => setPublica(false)}
        alGuardar={async (v) => {
          await ejecutar('publicarFlujo', rol, pasos, v.nota);
          message.success('Versión publicada. Las vinculaciones nuevas ya la usan.');
        }}
      >
        <p className="suave">Los trámites en curso siguen con la versión con la que empezaron.</p>
        <br />
        <Form.Item name="nota" label="¿Qué cambió?" rules={REQ}>
          <Input />
        </Form.Item>
      </DialogoForma>
    </div>
  );
}
