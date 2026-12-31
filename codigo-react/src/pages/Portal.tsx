import {
  CheckCircleFilled,
  CloudUploadOutlined,
  FileTextOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Checkbox,
  Collapse,
  Form,
  Input,
  InputNumber,
  Modal,
  Steps,
  Tabs,
  Upload,
} from 'antd';
import { NotaApi } from '@/components/Ayuda';
import { VerDocumento } from '@/components/Visor';
import { useGuardarArchivo } from '@/hooks/useCrm';
import { MenuPreferencias } from '@/components/MenuPreferencias';
import { Selector } from '@/components/Selector';
import { useAvisos } from '@/hooks/useAvisos';
import { useState } from 'react';
import { DobleFactor, Etiqueta, Pagina, Panel, Tabla } from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { RecorridoVinculacion } from '@/components/RecorridoVinculacion';
import * as A from '@/domain/acciones';
import { FINALIDADES, FORMULARIO, type Campo } from '@/domain/formulario';
import { fecha, fechaHora } from '@/domain/formato';
import {
  documentosExigidos,
  pasoActual,
  productoDe,
  validaciones,
  vinculacionDe,
} from '@/domain/reglas';
import type { Cliente, Vinculacion } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useCambiarSesion, useSesion } from '@/providers/SesionProvider';
import { PantallaAcceso } from './Acceso';
import { CamposCaso } from './Servicio';
import { useVista } from '@/hooks/useVista';
import './Portal.css';

/** Portal del cliente. Nunca muestra listas, severidad, alertas ni notas internas. */
export function Portal() {
  const cambiarSesion = useCambiarSesion();
  const e = useEstado();
  const { portal } = useSesion();
  const c = e.clientes.find((x) => x.id === portal);
  const contacto = (id: string) => e.prospectos.find((p) => p.id === id)?.contacto;
  if (!c) {
    // Primero la empresa de la historia, si ya se convirtió en cliente
    const cuentas = e.clientes
      .filter((x) => x.entidad === 'matriz' && x.estado !== 'inactivo')
      .sort(
        (a, b) =>
          Number(b.id === 'andamar-energia') - Number(a.id === 'andamar-energia') ||
          Number(b.estado === 'vinculacion') - Number(a.estado === 'vinculacion'),
      );
    return (
      <PantallaAcceso
        key={cuentas[0].id}
        titulo="Ingrese al portal de clientes"
        lema="Su vinculación, sin filas ni papeles"
        texto="Complete sus datos, cargue los documentos y firme desde aquí. Puede detenerse y seguir después."
        etiqueta="Cuenta"
        opciones={cuentas.map((x) => ({
          value: x.id,
          label:
            contacto(x.id) && contacto(x.id) !== x.nombre
              ? `${contacto(x.id)} · ${x.nombre}`
              : x.nombre,
        }))}
        alEntrar={(id) => cambiarSesion({ portal: id })}
      />
    );
  }
  return <Dentro key={c.id} c={c} contacto={contacto(c.id)} />;
}

function Dentro({ c, contacto }: { c: Cliente; contacto?: string }) {
  const cambiarSesion = useCambiarSesion();
  const e = useEstado();
  const [vista, setVista] = useVista('ver', 'tramite');
  const v = vinculacionDe(e, c.id);
  const avisos = e.avisos.filter((a) => a.para === 'cliente' && a.clienteId === c.id).slice(0, 5);
  return (
    <div className="portal">
      <header className="portal__barra">
        <img
          src="./img/corficolombiana_logo.png"
          alt="Corficolombiana, Grupo Aval"
          width={337}
          height={89}
        />
        <span>Portal de clientes</span>
        <span className="portal__quien">
          <strong>{contacto ?? c.nombre}</strong>
          <br />
          <small>{contacto ? c.nombre : 'Sesión verificada'}</small>
        </span>
        <MenuPreferencias />
        <Button icon={<LogoutOutlined />} onClick={() => cambiarSesion({ portal: null })}>
          Salir
        </Button>
      </header>
      <main className="portal__contenido">
        <Tabs
          activeKey={vista}
          onChange={setVista}
          destroyOnHidden
          items={[
            {
              key: 'tramite',
              label: 'Mi vinculación',
              children: v ? (
                <Tramite c={c} v={v} />
              ) : (
                <Pagina titulo="Ya es cliente">
                  <Alert
                    type="success"
                    showIcon
                    message="No tiene trámites de vinculación en curso."
                  />
                </Pagina>
              ),
            },
            {
              key: 'productos',
              label: 'Mis productos',
              children: (
                <Panel
                  titulo="Mis productos"
                  extra={<small>Datos simulados de los sistemas del banco</small>}
                >
                  <Tabla
                    rowKey="numero"
                    dataSource={c.productos}
                    columns={[
                      { title: 'Producto', render: (_, p) => productoDe(e, p.productoId).nombre },
                      { title: 'Número', dataIndex: 'numero' },
                      {
                        title: 'Saldo',
                        align: 'right',
                        render: (_, p) => `$ ${p.saldo.toLocaleString('es-CO')}`,
                      },
                      {
                        title: 'Vence',
                        render: (_, p) => (p.vence ? fecha(p.vence) : 'Sin vencimiento'),
                      },
                      { title: 'Estado', dataIndex: 'estado' },
                    ]}
                  />
                </Panel>
              ),
            },
            { key: 'solicitudes', label: 'Mis solicitudes', children: <Solicitudes c={c} /> },
            {
              key: 'avisos',
              label: 'Avisos',
              children: (
                <Panel titulo="Avisos">
                  {avisos.length ? (
                    <ul className="renglones">
                      {avisos.map((a) => (
                        <li key={a.id}>
                          <span className="renglones__texto">
                            {a.texto}
                            <br />
                            <small>{fechaHora(a.fecha)}</small>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="vacio">No tiene avisos.</p>
                  )}
                </Panel>
              ),
            },
            {
              key: 'ayuda',
              label: 'Ayuda',
              children: (
                <Panel titulo="Preguntas frecuentes">
                  <Collapse
                    items={e.articulos
                      .filter((a) => a.publico === 'Clientes')
                      .map((a) => ({ key: a.id, label: a.titulo, children: a.texto }))}
                  />
                </Panel>
              ),
            },
          ]}
        />
      </main>
    </div>
  );
}

function Tramite({ c, v }: { c: Cliente; v: Vinculacion }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const [firma, setFirma] = useState(false);
  const { message } = useAvisos();
  const p = pasoActual(v);
  const contratos = productoDe(e, v.productoId).contratos;
  const firmante = c.relaciones.find((r) => r.rol === 'Representante legal')?.persona ?? c.nombre;
  const devuelta = p?.tipo === 'registro' ? v.devoluciones.at(-1) : undefined;
  const titulo =
    v.estado === 'finalizada'
      ? 'Su vinculación terminó'
      : v.estado === 'rechazada'
        ? 'No pudimos continuar con su vinculación'
        : p?.tipo === 'registro'
          ? 'Complete su vinculación'
          : p?.tipo === 'firma'
            ? 'Sus documentos están listos para firmar'
            : 'Estamos revisando su información';
  return (
    <Pagina titulo={titulo} subtitulo={`${productoDe(e, v.productoId).nombre} · ${v.id}`}>
      <Panel>
        <RecorridoVinculacion v={v} publico />
      </Panel>
      {devuelta && (
        <Alert
          type="warning"
          showIcon
          message={`Necesitamos una corrección: ${devuelta.causa.toLowerCase()}`}
          description={devuelta.detalle}
        />
      )}
      {v.estado === 'finalizada' && (
        <Alert type="success" showIcon message="Ya puede usar sus productos." />
      )}
      {v.estado === 'rechazada' && (
        <Alert type="info" showIcon message="Su gestor comercial se comunicará con usted." />
      )}
      {p?.tipo === 'registro' && <Asistente c={c} v={v} />}
      {p && !['registro', 'firma'].includes(p.tipo) && (
        <Alert
          type="info"
          showIcon
          message="No tiene que hacer nada por ahora"
          description="Cuando pueda firmar, le enviaremos un correo y un SMS con el enlace."
        />
      )}
      {p?.tipo === 'firma' && (
        <Panel titulo="Documentos para firmar" extra={<NotaApi con="autentic" />}>
          <ul className="renglones">
            {contratos.map((x) => (
              <li key={x}>
                <span className="renglones__texto">
                  <strong>
                    <FileTextOutlined /> {x}
                  </strong>
                </span>
                <VerDocumento cliente={c} tipo={x} archivo={`${x}.pdf`} />
                <Etiqueta tono="azul">Por firmar</Etiqueta>
              </li>
            ))}
          </ul>
          <div className="portal__pie">
            <small>Firma {firmante}. La firma se hace con AutenTIC (simulado).</small>
            <Button type="primary" onClick={() => setFirma(true)}>
              Firmar documentos
            </Button>
          </div>
        </Panel>
      )}
      <Modal
        title="Firmar con AutenTIC"
        open={firma}
        onCancel={() => setFirma(false)}
        footer={null}
        destroyOnHidden
      >
        <DobleFactor
          boton="Firmar"
          alVerificar={async () => {
            await ejecutar('firmar', c.id, firmante);
            setFirma(false);
            message.success('Documentos firmados');
          }}
        />
      </Modal>
    </Pagina>
  );
}

const Entrada = ({ campo }: { campo: Campo }) => (
  <Form.Item
    name={campo.id}
    label={campo.etiqueta}
    rules={[
      ...(campo.req ? REQ : []),
      ...(campo.tipo === 'correo'
        ? [{ type: 'email' as const, message: 'Escriba un correo válido' }]
        : []),
    ]}
  >
    {campo.tipo === 'lista' ? (
      <Selector options={listaDe(campo.ops!)} />
    ) : campo.tipo === 'monto' ? (
      <InputNumber<number>
        min={0}
        prefix="$"
        formatter={(n) =>
          n === undefined || (n as unknown) === '' ? '' : Number(n).toLocaleString('es-CO')
        }
        parser={(t) => Number((t ?? '').replace(/\D/g, ''))}
      />
    ) : (
      <Input type={campo.tipo === 'fecha' ? 'date' : 'text'} />
    )}
  </Form.Item>
);

/** Formulario por pasos. Cada cambio se guarda, así que se puede salir y retomar. */
function Asistente({ c, v }: { c: Cliente; v: Vinculacion }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const { message } = useAvisos();
  const [f] = Form.useForm<Record<string, string | number | null>>();
  const secciones = FORMULARIO[c.tipo];
  const pasos = [
    ...secciones.map((s) => ({ id: s.id, titulo: s.titulo })),
    ...(c.tipo === 'juridica' ? [{ id: 'relaciones', titulo: 'Socios y representantes' }] : []),
    { id: 'documentos', titulo: 'Documentos' },
    { id: 'envio', titulo: 'Autorizar y enviar' },
  ];
  const [n, setN] = useState(Math.min(v.avancePortal, pasos.length - 1));
  const [vuelta, setVuelta] = useState(0);
  const [finalidades, setFinalidades] = useState<string[]>(v.consentimientos);
  const seccion = secciones.find((s) => s.id === pasos[n].id);
  const guardar = async (avance = n) => {
    const datos = Object.fromEntries(
      Object.entries(f.getFieldsValue())
        .filter(([, x]) => x !== undefined && x !== null)
        .map(([k, x]) => [k, String(x)]),
    );
    await ejecutar('guardarFormulario', c.id, datos, avance);
  };
  const seguir = async () => {
    if (
      seccion &&
      !(await f.validateFields().then(
        () => true,
        () => false,
      ))
    )
      return;
    guardar(n + 1);
    setN(n + 1);
  };
  const faltan = validaciones(e, c, v).filter((x) => !x.ok);
  return (
    <Panel
      titulo={pasos[n].titulo}
      extra={
        <span className="con-ayuda">
          <NotaApi con="formulario" />
          <Button
            size="small"
            type="dashed"
            onClick={async () => {
              await ejecutar('completarEjemplo', c.id);
              setVuelta(vuelta + 1);
              message.success('Formulario completo con datos ficticios');
            }}
          >
            Llenar con datos de ejemplo
          </Button>
        </span>
      }
    >
      <Steps
        className="portal__pasos"
        size="small"
        labelPlacement="vertical"
        current={n}
        onChange={(k) => {
          if (k <= v.avancePortal) {
            if (seccion) guardar();
            setN(k);
          }
        }}
        items={pasos.map((p, k) => ({ title: p.titulo, disabled: k > v.avancePortal }))}
      />
      {seccion && (
        <Form
          form={f}
          key={`${seccion.id}-${vuelta}`}
          layout="vertical"
          requiredMark="optional"
          initialValues={c.datos}
          preserve={false}
          onBlur={() => guardar()}
        >
          <div className="portal__campos">
            {seccion.campos.map((x) => (
              <Entrada campo={x} key={x.id} />
            ))}
          </div>
        </Form>
      )}
      {pasos[n].id === 'relaciones' && <Socios c={c} />}
      {pasos[n].id === 'documentos' && <Cargas c={c} v={v} />}
      {pasos[n].id === 'envio' && (
        <div className="pagina">
          {faltan.length ? (
            <Alert
              type="warning"
              showIcon
              message="Antes de enviar, complete esto"
              description={
                <ul>
                  {faltan.map((x) => (
                    <li key={x.texto}>
                      {x.texto}. {x.detalle}
                    </li>
                  ))}
                </ul>
              }
            />
          ) : (
            <Alert type="success" showIcon message="La información está completa." />
          )}
          <fieldset className="panel portal__consentimientos">
            <legend>Autorizo el tratamiento de mis datos para:</legend>
            {FINALIDADES.map((x, i) => (
              <Checkbox
                key={x}
                checked={finalidades.includes(x)}
                onChange={(ev) =>
                  setFinalidades(
                    ev.target.checked ? [...finalidades, x] : finalidades.filter((y) => y !== x),
                  )
                }
              >
                {x}
                {!i && ' (necesaria para vincularse)'}
              </Checkbox>
            ))}
          </fieldset>
        </div>
      )}
      <div className="portal__pie">
        <Button
          disabled={!n}
          onClick={() => {
            if (seccion) guardar();
            setN(n - 1);
          }}
        >
          Anterior
        </Button>
        <small>
          <CheckCircleFilled /> Se guarda solo. Puede salir y continuar después.
        </small>
        {n < pasos.length - 1 ? (
          <Button type="primary" onClick={seguir}>
            Siguiente
          </Button>
        ) : (
          <Button
            type="primary"
            disabled={!!faltan.length || !finalidades.includes(FINALIDADES[0])}
            onClick={async () => {
              await ejecutar('autorizarYEnviar', c.id, finalidades);
              message.success('Recibimos su información');
            }}
          >
            Enviar
          </Button>
        )}
      </div>
    </Panel>
  );
}

interface ValoresSocio {
  persona: string;
  documento: string;
  rol: string;
  participacion?: number;
  beneficiario?: boolean;
  pep?: boolean;
}
function Socios({ c }: { c: Cliente }) {
  const { ahora } = useEstado();
  const ejecutar = useEjecutar();
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <p className="suave">
        Incluya representantes, accionistas y personas autorizadas. Indique quién es el beneficiario
        final: la persona natural que controla la empresa.
      </p>
      <br />
      <Tabla
        rowKey="id"
        dataSource={c.relaciones}
        columns={[
          {
            title: 'Nombre',
            render: (_, r) => (
              <>
                {r.persona}
                <br />
                <small>{r.documento}</small>
              </>
            ),
          },
          { title: 'Relación', dataIndex: 'rol' },
          {
            title: 'Participación',
            align: 'right',
            render: (_, r) => (r.participacion ? `${r.participacion} %` : ''),
          },
          {
            title: 'Condición',
            render: (_, r) =>
              [r.beneficiario && 'Beneficiario final', r.pep].filter(Boolean).join(', '),
          },
          {
            title: 'Acciones',
            render: (_, r) => (
              <Button
                type="link"
                aria-label={`Quitar a ${r.persona}`}
                onClick={() => ejecutar('quitarRelacion', 'cliente', c.id, r.id)}
              >
                Quitar
              </Button>
            ),
          },
        ]}
      />
      <br />
      <Button onClick={() => setAbierto(true)}>Agregar persona o empresa</Button>
      <DialogoForma<ValoresSocio>
        titulo="Agregar persona o empresa"
        boton="Agregar"
        abierto={abierto}
        alCerrar={() => setAbierto(false)}
        alGuardar={({ pep, ...r }) =>
          ejecutar('guardarRelacion', 'cliente', c.id, {
            ...r,
            pep: pep ? 'PEP' : undefined,
            desde: new Date(ahora).toISOString().slice(0, 10),
          })
        }
      >
        <Form.Item name="persona" label="Nombre completo o razón social" rules={REQ}>
          <Input />
        </Form.Item>
        <Form.Item name="documento" label="Documento" rules={REQ}>
          <Input />
        </Form.Item>
        <Form.Item name="rol" label="Relación" rules={REQ}>
          <Selector
            options={listaDe([
              'Representante legal',
              'Accionista',
              'Beneficiario final',
              'Ordenante',
              'Firmante',
              'Mandatario',
            ])}
          />
        </Form.Item>
        <Form.Item name="participacion" label="Participación (%)">
          <InputNumber min={0} max={100} />
        </Form.Item>
        <Form.Item name="beneficiario" valuePropName="checked">
          <Checkbox>Es beneficiario final</Checkbox>
        </Form.Item>
        <Form.Item name="pep" valuePropName="checked">
          <Checkbox>Es una persona expuesta políticamente</Checkbox>
        </Form.Item>
      </DialogoForma>
    </>
  );
}

const PERMITIDOS = ['pdf', 'jpg', 'jpeg', 'png'];
function Cargas({ c, v }: { c: Cliente; v: Vinculacion }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const { message } = useAvisos();
  const { mutateAsync: guardarArchivo } = useGuardarArchivo();
  const cargar = async (tipo: string, a: File) => {
    if (!PERMITIDOS.includes(a.name.split('.').pop()?.toLowerCase() ?? ''))
      message.error('Use un archivo PDF, JPG o PNG');
    else if (a.size > 10 * 1024 * 1024) message.error('El archivo supera los 10 MB');
    else {
      await guardarArchivo({ clienteId: c.id, tipo, archivo: a });
      await ejecutar('cargarDocumento', 'cliente', c.id, tipo, a.name, true);
      message.success('Documento cargado');
    }
    // El archivo queda en la memoria de la pestaña para verlo: nunca sale del equipo
    return false;
  };
  return (
    <>
      <p className="suave">
        PDF, JPG o PNG de hasta 10 MB. La lista depende de su tipo de cliente y del producto.
      </p>
      <br />
      <ul className="renglones">
        {documentosExigidos(e, c.tipo, v.productoId).map((d) => {
          const x = c.documentos.find((y) => y.tipo === d);
          return (
            <li key={d}>
              <span className="renglones__texto">
                <strong>{d}</strong>
                <small>
                  {x
                    ? x.estado === 'devuelto'
                      ? `Cárguelo de nuevo. ${x.motivo}`
                      : x.archivo
                    : 'Falta cargarlo'}
                </small>
              </span>
              <span className="acciones">
                {x && (
                  <Etiqueta tono={x.estado === 'devuelto' ? 'ambar' : 'verde'}>
                    {x.estado === 'devuelto' ? 'Devuelto' : 'Cargado'}
                  </Etiqueta>
                )}
                {x && (
                  <VerDocumento
                    cliente={c}
                    tipo={d}
                    archivo={x.archivo}
                    propio={x.propio}
                    cargado={x.fecha}
                  />
                )}
                <Upload
                  accept=".pdf,.jpg,.jpeg,.png"
                  showUploadList={false}
                  beforeUpload={(a) => cargar(d, a)}
                >
                  <Button size="small" icon={<CloudUploadOutlined />} aria-label={`Cargar ${d}`}>
                    {x ? 'Cambiar' : 'Cargar'}
                  </Button>
                </Upload>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Solicitudes({ c }: { c: Cliente }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const { message } = useAvisos();
  const [abierta, setAbierta] = useState(false);
  const l = e.casos.filter((x) => x.clienteId === c.id);
  return (
    <Panel
      titulo="Mis solicitudes"
      extra={
        <Button type="primary" onClick={() => setAbierta(true)}>
          Nueva solicitud
        </Button>
      }
    >
      {l.length ? (
        <Collapse
          items={l.map((x) => ({
            key: x.id,
            label: x.asunto,
            extra: (
              <Etiqueta tono={x.estado === 'Cerrado' ? 'verde' : 'azul'}>
                {x.estado === 'Cerrado' ? 'Resuelta' : 'En trámite'}
              </Etiqueta>
            ),
            children: (
              <>
                <small>
                  {x.id}, {fechaHora(x.creado)}
                </small>
                {x.mensajes
                  .filter((m) => !m.interno)
                  .map((m, i) => (
                    <p key={i}>
                      <strong>{m.por}:</strong> {m.texto}
                    </p>
                  ))}
              </>
            ),
          }))}
        />
      ) : (
        <p className="vacio">Todavía no tiene solicitudes.</p>
      )}
      <DialogoForma<Parameters<typeof A.crearCaso>[2]>
        titulo="Nueva solicitud"
        boton="Enviar"
        abierto={abierta}
        alCerrar={() => setAbierta(false)}
        inicial={{ tipo: 'Reclamo' }}
        alGuardar={async (x) => {
          const id = await ejecutar('crearCaso', 'cliente', {
            ...x,
            clienteId: c.id,
            canal: 'Portal',
          });
          message.success(`Recibimos su solicitud ${id}`);
        }}
      >
        <CamposCaso />
      </DialogoForma>
    </Panel>
  );
}
