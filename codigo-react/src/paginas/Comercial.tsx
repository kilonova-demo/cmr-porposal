import { CalendarOutlined, SafetyCertificateOutlined, SyncOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Checkbox,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Tabs,
} from 'antd';
import { useAvisos } from '@/componentes/avisos';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Datos,
  Etiqueta,
  LineaDeTiempo,
  Pagina,
  Panel,
  Tabla,
} from '@/componentes/comunes';
import { DialogoForma, listaDe, REQ } from '@/componentes/DialogoForma';
import * as A from '@/dominio/acciones';
import { CANALES, ETAPAS_OPORTUNIDAD } from '@/dominio/datos';
import { aMs, DIA, fecha, fechaHora, millones, numero, plural } from '@/dominio/formato';
import { oportunidades } from '@/dominio/metas';
import { clienteDe, duplicados, productoDe, usuarioDe, visibles } from '@/dominio/reglas';
import type { Campana, Cotizacion, EtapaOportunidad, Producto, Prospecto } from '@/dominio/tipos';
import { ejecutar, useEstado, useRol } from '@/estado/tienda';
import { useVista } from './usarVista';
import './Comercial.css';

export function Comercial() {
  const [vista, setVista] = useVista('ver', 'embudo');
  return (
    <Pagina titulo="Comercial" subtitulo="Del primer contacto a la negociación.">
      <Tabs
        activeKey={vista}
        onChange={setVista}
        destroyOnHidden
        items={[
          { key: 'embudo', label: 'Prospectos', children: <Embudo /> },
          { key: 'cotizaciones', label: 'Cotizaciones', children: <Cotizaciones /> },
          { key: 'productos', label: 'Productos', children: <Catalogo /> },
          { key: 'campanas', label: 'Campañas', children: <Campanas /> },
        ]}
      />
    </Pagina>
  );
}

/** Probabilidad de cierre. El número va escrito dentro del aro. */
const Aro = ({ valor }: { valor: number }) => (
  <span className="aro">
    <svg viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="21" />
      <circle cx="24" cy="24" r="21" pathLength={100} strokeDasharray={`${valor} 100`} />
    </svg>
    <span>
      <span className="solo-lector">Probabilidad </span>
      {valor} %
    </span>
  </span>
);

function Embudo() {
  const e = useEstado();
  const rol = useRol();
  const navegar = useNavigate();
  const { message } = useAvisos();
  const [nuevo, setNuevo] = useState(false);
  const [convierte, setConvierte] = useState<string>();
  const [destino, setDestino] = useState<string>();
  const [elegido, elegir] = useVista('oportunidad', '');
  const [producto, setProducto] = useState<string>();
  const [responsable, setResponsable] = useState<string>();
  const [cierre, setCierre] = useState<number>();
  const [pierde, setPierde] = useState<string>();
  const [agenda, setAgenda] = useState<string>();
  const todos = oportunidades(e, rol);
  const abiertos = todos.filter(
    (x) =>
      (!producto || x.productoId === producto) &&
      (!responsable || x.responsable === responsable) &&
      (!cierre || aMs(x.fechaEsperada) - e.ahora <= cierre * DIA),
  );
  const perdidas = e.prospectos.filter(
    (x) => x.perdida && (rol !== 'comercial' || x.responsable === usuarioDe(e, rol).nombre),
  );
  const o = todos.find((x) => x.id === elegido);
  const personas = [...new Set(todos.map((x) => x.responsable))];
  const mover = (id: string, etapa: EtapaOportunidad) =>
    ejecutar((x) => A.moverProspecto(x, rol, id, etapa));
  const p = e.prospectos.find((x) => x.id === convierte);
  const dup = p ? duplicados(e, p.documento, p.nombre) : [];
  const repetido = dup.some((d) => d.motivo === 'Mismo documento');
  return (
    <>
      <div className="panel__cabeza">
        <p className="suave">
          {plural(abiertos.length, 'prospecto', 'prospectos')} por{' '}
          {millones(abiertos.reduce((s, x) => s + x.valor, 0))}. Arrastre una tarjeta o use
          «Avanzar».
        </p>
        <Button type="primary" onClick={() => setNuevo(true)}>
          Registrar prospecto
        </Button>
      </div>
      <div className="filtros">
        <Select
          className="filtros__lista"
          allowClear
          placeholder="Todos los productos"
          aria-label="Filtrar por producto"
          value={producto}
          onChange={setProducto}
          options={e.productos.map((x) => ({ value: x.id, label: x.nombre }))}
        />
        {personas.length > 1 && (
          <Select
            className="filtros__lista"
            allowClear
            placeholder="Todo el equipo"
            aria-label="Filtrar por responsable"
            value={responsable}
            onChange={setResponsable}
            options={listaDe(personas)}
          />
        )}
        <Select
          className="filtros__lista"
          allowClear
          placeholder="Cualquier fecha"
          aria-label="Filtrar por fecha de cierre"
          value={cierre}
          onChange={setCierre}
          options={[
            { value: 30, label: 'Cierra en 30 días' },
            { value: 60, label: 'Cierra en 60 días' },
          ]}
        />
      </div>
      <div className="embudo">
        {ETAPAS_OPORTUNIDAD.map((etapa, i) => {
          const l = abiertos.filter((x) => x.etapa === etapa);
          return (
            <section
              key={etapa}
              aria-label={etapa}
              className={`embudo__columna ${destino === etapa ? 'embudo__columna--destino' : ''}`}
              onDragOver={(ev) => {
                ev.preventDefault();
                setDestino(etapa);
              }}
              onDragLeave={() => setDestino(undefined)}
              onDrop={(ev) => {
                setDestino(undefined);
                mover(ev.dataTransfer.getData('text'), etapa);
              }}
            >
              <div className="embudo__cabeza">
                <h3>{etapa}</h3>
                <small>
                  {l.length} · {millones(l.reduce((s, x) => s + x.valor, 0))}
                </small>
              </div>
              {l.map((x) => (
                <article
                  className="embudo__ficha"
                  key={x.id}
                  draggable
                  onDragStart={(ev) => ev.dataTransfer.setData('text', x.id)}
                >
                  <div className="con-avatar">
                    <Avatar nombre={x.nombre} />
                    <div>
                      <button type="button" className="embudo__nombre" onClick={() => elegir(x.id)}>
                        {x.nombre}
                      </button>
                      <small>{x.responsable}</small>
                    </div>
                  </div>
                  <div className="embudo__cifras">
                    <Aro valor={x.probabilidad} />
                    <strong className="cifra">{millones(x.valor)}</strong>
                  </div>
                  <small>
                    {productoDe(e, x.productoId).nombre}. Se espera para el {fecha(x.fechaEsperada)}
                  </small>
                  <small>
                    <CalendarOutlined />{' '}
                    {x.proxima
                      ? `${x.proxima.texto}, ${fecha(x.proxima.fecha)}`
                      : 'Sin próxima actividad'}
                  </small>
                  {x.medidas && (
                    <span>
                      <Etiqueta tono="violeta" icono={<SafetyCertificateOutlined />}>
                        Medidas intensificadas
                      </Etiqueta>
                    </span>
                  )}
                  <div className="acciones">
                    {i < 3 ? (
                      <Button
                        size="small"
                        onClick={() => mover(x.id, ETAPAS_OPORTUNIDAD[i + 1])}
                        aria-label={`Avanzar ${x.nombre} a ${ETAPAS_OPORTUNIDAD[i + 1]}`}
                      >
                        Avanzar
                      </Button>
                    ) : (
                      <Button size="small" type="primary" onClick={() => setConvierte(x.id)}>
                        Convertir en cliente
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>

      {!!perdidas.length && (
        <Panel titulo="Negocios perdidos">
          <ul className="renglones">
            {perdidas.map((x) => (
              <li key={x.id}>
                <span className="renglones__texto">
                  <strong>{x.nombre}</strong>
                  <small>
                    {millones(x.valor)}. {x.perdida!.motivo}, {fecha(x.perdida!.fecha)}
                  </small>
                </span>
                <Button
                  size="small"
                  onClick={() => ejecutar((s) => A.reabrirProspecto(s, rol, x.id))}
                  aria-label={`Reabrir ${x.nombre}`}
                >
                  Reabrir
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Drawer
        title={o?.nombre}
        open={!!o}
        onClose={() => elegir('')}
        width={480}
        footer={
          o && (
            <div className="acciones">
              <Button onClick={() => setAgenda(o.id)}>Agendar actividad</Button>
              <Button danger onClick={() => setPierde(o.id)}>
                Marcar como perdido
              </Button>
            </div>
          )
        }
      >
        {o && (
          <div className="pagina">
            <Datos
              campos={[
                ['Etapa', o.etapa],
                ['Probabilidad', `${o.probabilidad} %`],
                ['Valor', millones(o.valor)],
                ['Fecha esperada', fecha(o.fechaEsperada)],
                ['Producto', productoDe(e, o.productoId).nombre],
                ['Responsable', o.responsable],
                ['Contacto', o.contacto],
                ['Teléfono', o.telefono],
                ['Canal', o.canal],
                ['Próxima actividad', o.proxima && `${o.proxima.texto}, ${fecha(o.proxima.fecha)}`],
                ['Propósito', o.proposito],
              ]}
            />
            <h3>Historial</h3>
            <LineaDeTiempo eventos={e.auditoria.filter((x) => x.objeto === o.nombre)} />
          </div>
        )}
      </Drawer>
      <DialogoForma<{ motivo: string }>
        titulo="Marcar como perdido"
        boton="Marcar como perdido"
        peligro
        abierto={!!pierde}
        alCerrar={() => setPierde(undefined)}
        alGuardar={(v) => {
          ejecutar((x) => A.perderProspecto(x, rol, pierde!, v.motivo));
          elegir('');
          message.success('Queda en «Negocios perdidos». Puede reabrirlo.');
        }}
      >
        <Form.Item name="motivo" label="Motivo" rules={REQ}>
          <Select
            options={listaDe([
              'Mejor tasa en otra entidad',
              'El cliente aplazó la decisión',
              'No cumple los requisitos',
              'No respondió',
            ])}
          />
        </Form.Item>
      </DialogoForma>
      <DialogoForma<{ texto: string; fecha: string }>
        titulo="Agendar actividad"
        boton="Agendar"
        abierto={!!agenda}
        alCerrar={() => setAgenda(undefined)}
        alGuardar={(v) => {
          ejecutar((x) => A.agendarActividad(x, rol, agenda!, v));
          message.success('Actividad agendada');
        }}
      >
        <Form.Item name="texto" label="Actividad" rules={REQ}>
          <Input />
        </Form.Item>
        <Form.Item name="fecha" label="Fecha" rules={REQ}>
          <Input type="date" />
        </Form.Item>
      </DialogoForma>

      <Modal
        title="Convertir en cliente"
        open={!!p}
        onCancel={() => setConvierte(undefined)}
        okText="Convertir e iniciar vinculación"
        cancelText="Cancelar"
        okButtonProps={{ disabled: repetido }}
        onOk={() => {
          const id = ejecutar((x) => A.convertir(x, rol, p!.id));
          setConvierte(undefined);
          message.success('Cliente creado. Ya recibió la invitación al portal.');
          navegar(`/vinculaciones/${id}`);
        }}
      >
        {p && (
          <div className="pagina">
            <Datos
              campos={[
                ['Nombre', p.nombre],
                ['Documento', `${p.tipoDoc} ${p.documento}`],
                ['Contacto', p.contacto],
                ['Producto', productoDe(e, p.productoId).nombre],
                ['Propósito', p.proposito],
                ['Medidas intensificadas', p.medidas ? 'Sí, se heredan' : 'No'],
              ]}
            />
            {dup.length ? (
              <Alert
                type={repetido ? 'error' : 'warning'}
                showIcon
                message={`${dup[0].motivo}: ${dup[0].cliente.nombre}`}
                description={
                  repetido ? 'Use la ficha que ya existe.' : 'Confirme que no es el mismo cliente.'
                }
              />
            ) : (
              <Alert
                type="success"
                showIcon
                message="No hay otro cliente con este documento ni con un nombre parecido."
              />
            )}
          </div>
        )}
      </Modal>
      <DialogoForma<Omit<Prospecto, 'id' | 'etapa' | 'probabilidad' | 'responsable' | 'entidad'>>
        titulo="Registrar prospecto"
        boton="Registrar"
        abierto={nuevo}
        alCerrar={() => setNuevo(false)}
        inicial={{ tipo: 'juridica', canal: 'Referido', productoId: 'cdt', medidas: false }}
        alGuardar={(v) => {
          ejecutar((x) =>
            A.crearProspecto(x, rol, {
              ...v,
              tipoDoc: v.tipo === 'juridica' ? 'NIT' : 'CC',
              contacto: v.contacto || v.nombre,
              sector: v.tipo === 'juridica' ? 'Por definir' : 'Personas',
              fechaEsperada: '2027-03-31',
            }),
          );
          message.success('Prospecto registrado');
        }}
      >
        <Form.Item name="tipo" label="Tipo de cliente" rules={REQ}>
          <Select
            options={[
              { value: 'juridica', label: 'Empresa' },
              { value: 'natural', label: 'Persona natural' },
            ]}
          />
        </Form.Item>
        <Form.Item name="nombre" label="Nombre o razón social" rules={REQ}>
          <Input />
        </Form.Item>
        <Form.Item name="documento" label="NIT con dígito de verificación, o cédula" rules={REQ}>
          <Input />
        </Form.Item>
        <Form.Item name="contacto" label="Persona de contacto">
          <Input />
        </Form.Item>
        <Form.Item
          name="correo"
          label="Correo"
          rules={[...REQ, { type: 'email', message: 'Escriba un correo válido' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item name="telefono" label="Teléfono" rules={REQ}>
          <Input />
        </Form.Item>
        <Form.Item name="ciudad" label="Ciudad" rules={REQ}>
          <Input />
        </Form.Item>
        <Form.Item name="canal" label="Canal" rules={REQ}>
          <Select options={listaDe(CANALES)} />
        </Form.Item>
        <Form.Item name="productoId" label="Producto de interés" rules={REQ}>
          <Select options={e.productos.map((x) => ({ value: x.id, label: x.nombre }))} />
        </Form.Item>
        <Form.Item name="valor" label="Valor estimado en pesos" rules={REQ}>
          <InputNumber min={1} />
        </Form.Item>
        <Form.Item name="proposito" label="Propósito de la relación" rules={REQ}>
          <Input.TextArea rows={2} />
        </Form.Item>
        <Form.Item name="medidas" valuePropName="checked">
          <Checkbox>Requiere medidas intensificadas</Checkbox>
        </Form.Item>
      </DialogoForma>
    </>
  );
}

interface ValoresCotizacion {
  clienteId: string;
  productoId: string;
  monto: number;
  plazo: number;
  canal: string;
}
function Cotizaciones() {
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [f] = Form.useForm<ValoresCotizacion>();
  const [params] = useSearchParams();
  const [abierta, setAbierta] = useState(params.has('cliente'));
  const [especial, setEspecial] = useState<Cotizacion>();
  const [consultando, setConsultando] = useState(false);
  const [precio, setPrecio] = useState<number>();
  const [cierra, setCierra] = useState<{ id: string; resultado: 'Ganada' | 'Perdida' }>();
  const productoId = Form.useWatch('productoId', f);
  const activos = visibles(e, rol).filter((c) => c.estado === 'activo');
  const propias = e.cotizaciones.filter(
    (c) => rol !== 'comercial' || c.por === usuarioDe(e, rol).nombre,
  );
  const cerrar = () => {
    setAbierta(false);
    setPrecio(undefined);
    f.resetFields();
  };
  const consultar = async () => {
    const v = await f.validateFields().catch(() => null);
    if (!v) return;
    setPrecio(undefined);
    setConsultando(true);
    setTimeout(() => {
      setPrecio(ejecutar((x) => A.consultarPrecio(x, v.productoId, v.plazo)));
      setConsultando(false);
    }, 900);
  };
  const unidad = productoId ? productoDe(e, productoId).unidad : '';
  return (
    <Panel
      titulo="Cotizaciones"
      extra={
        <Button type="primary" onClick={() => setAbierta(true)}>
          Nueva cotización
        </Button>
      }
    >
      <Tabla<Cotizacion>
        rowKey="id"
        dataSource={propias}
        columns={[
          {
            title: 'Cotización',
            render: (_, c) => (
              <>
                {c.id}
                <br />
                <small>{fechaHora(c.consultada)}</small>
              </>
            ),
          },
          {
            title: 'Cliente',
            render: (_, c) => (
              <Link to={`/clientes/${c.clienteId}`}>{clienteDe(e, c.clienteId).nombre}</Link>
            ),
          },
          {
            title: 'Producto',
            render: (_, c) => (
              <>
                {productoDe(e, c.productoId).nombre}
                <br />
                <small>
                  {c.plazo} días · {c.canal}
                </small>
              </>
            ),
          },
          {
            title: 'Monto',
            align: 'right',
            render: (_, c) => (
              <span className="cifra">
                {c.productoId === 'forward' ? 'US$' : '$'} {numero(c.monto)}
              </span>
            ),
          },
          {
            title: 'Precio de Tesorería',
            align: 'right',
            render: (_, c) => (
              <span className="cifra">
                {numero(c.precio, 2)} {productoDe(e, c.productoId).unidad}
                {c.especial?.anterior && (
                  <>
                    <br />
                    <small>Antes, {numero(c.especial.anterior, 2)}</small>
                  </>
                )}
              </span>
            ),
          },
          {
            title: 'Resultado',
            render: (_, c) =>
              c.resultado === 'Vigente' ? (
                c.especial && c.especial.estado !== 'Aprobada' ? (
                  <>
                    <Etiqueta tono={c.especial.estado === 'Por aprobar' ? 'azul' : 'gris'}>
                      Precio especial: {c.especial.estado.toLowerCase()}
                    </Etiqueta>
                    <br />
                    <small>{c.especial.comentario ?? 'En revisión de Gerencia'}</small>
                  </>
                ) : e.ahora > c.vence ? (
                  <Etiqueta>Precio vencido</Etiqueta>
                ) : (
                  <Etiqueta tono="azul">Vigente hasta {fechaHora(c.vence)}</Etiqueta>
                )
              ) : (
                <>
                  <Etiqueta tono={c.resultado === 'Ganada' ? 'verde' : 'gris'}>
                    {c.resultado}
                  </Etiqueta>
                  <br />
                  <small>{c.motivo}</small>
                </>
              ),
          },
          {
            title: 'Acciones',
            render: (_, c) =>
              c.resultado === 'Vigente' && (
                <span className="acciones">
                  {(!c.especial || c.especial.estado === 'Devuelta') && (
                    <Button size="small" onClick={() => setEspecial(c)}>
                      {c.especial ? 'Ajustar solicitud' : 'Pedir precio especial'}
                    </Button>
                  )}
                  <Button
                    size="small"
                    disabled={e.ahora > c.vence || c.especial?.estado === 'Por aprobar'}
                    onClick={() => setCierra({ id: c.id, resultado: 'Ganada' })}
                  >
                    Ganada
                  </Button>
                  <Button
                    size="small"
                    onClick={() => setCierra({ id: c.id, resultado: 'Perdida' })}
                  >
                    Perdida
                  </Button>
                </span>
              ),
          },
        ]}
      />
      <Modal
        title="Nueva cotización"
        open={abierta}
        onCancel={cerrar}
        okText="Registrar cotización"
        cancelText="Cancelar"
        okButtonProps={{ disabled: precio === undefined }}
        onOk={() => {
          const v = f.getFieldsValue();
          ejecutar((x) => A.registrarCotizacion(x, rol, { ...v, precio: precio! }));
          cerrar();
          message.success('Cotización registrada. El precio vale por una hora.');
        }}
      >
        <Form
          form={f}
          layout="vertical"
          requiredMark="optional"
          onValuesChange={() => setPrecio(undefined)}
          initialValues={{
            productoId: 'forward',
            plazo: 90,
            monto: 500_000,
            canal: 'Teléfono',
            clienteId: activos.find((c) => c.id === (params.get('cliente') ?? 'andamar-energia'))
              ?.id,
          }}
        >
          <Form.Item name="clienteId" label="Cliente" rules={REQ}>
            <Select
              showSearch
              optionFilterProp="label"
              options={activos.map((c) => ({ value: c.id, label: c.nombre }))}
            />
          </Form.Item>
          <Form.Item name="productoId" label="Producto" rules={REQ}>
            <Select options={e.productos.map((p) => ({ value: p.id, label: p.nombre }))} />
          </Form.Item>
          <Form.Item
            name="monto"
            label={productoId === 'forward' ? 'Monto en dólares' : 'Monto en pesos'}
            rules={REQ}
          >
            <InputNumber min={1} />
          </Form.Item>
          <Form.Item name="plazo" label="Plazo en días" rules={REQ}>
            <InputNumber min={1} max={1800} />
          </Form.Item>
          <Form.Item name="canal" label="Canal" rules={REQ}>
            <Select options={listaDe(CANALES.slice(0, 4))} />
          </Form.Item>
        </Form>
        {precio !== undefined && (
          <div className="precio" role="status">
            <span>Precio informado por Tesorería</span>
            <strong>
              {numero(precio, 2)} {unidad}
            </strong>
            <small>Servicio simulado. El CRM no calcula ni modifica el precio.</small>
          </div>
        )}
        <Button
          icon={<SyncOutlined spin={consultando} />}
          onClick={consultar}
          loading={consultando}
        >
          {precio === undefined ? 'Consultar precio' : 'Consultar de nuevo'}
        </Button>
      </Modal>
      <DialogoForma<{ esperado: number; motivo: string }>
        titulo="Pedir precio especial"
        boton="Enviar a Gerencia"
        abierto={!!especial}
        inicial={
          especial && {
            esperado: especial.especial?.esperado ?? especial.precio,
            motivo: especial.especial?.motivo,
          }
        }
        alCerrar={() => setEspecial(undefined)}
        alGuardar={(v) => {
          ejecutar((x) => A.pedirPrecioEspecial(x, rol, especial!.id, v.esperado, v.motivo));
          message.success('Solicitud enviada a Gerencia');
        }}
      >
        <Alert
          type="info"
          showIcon
          message="Gerencia revisa la solicitud y Tesorería decide el precio."
        />
        <br />
        <Form.Item
          name="esperado"
          label={`Precio que espera el cliente${especial ? `, en ${productoDe(e, especial.productoId).unidad}` : ''}`}
          rules={REQ}
        >
          <InputNumber min={0.01} step={0.01} decimalSeparator="," />
        </Form.Item>
        <Form.Item name="motivo" label="Motivo" rules={REQ}>
          <Input.TextArea rows={2} />
        </Form.Item>
      </DialogoForma>
      <DialogoForma<{ motivo: string }>
        titulo={`Marcar como ${cierra?.resultado.toLowerCase()}`}
        boton="Guardar"
        abierto={!!cierra}
        alCerrar={() => setCierra(undefined)}
        alGuardar={(v) =>
          ejecutar((x) => A.cerrarCotizacion(x, rol, cierra!.id, cierra!.resultado, v.motivo))
        }
      >
        <Form.Item name="motivo" label="Motivo" rules={REQ}>
          <Select
            options={listaDe(
              cierra?.resultado === 'Ganada'
                ? ['Precio', 'Relación con el banco', 'Rapidez de respuesta']
                : [
                    'Mejor tasa en otra entidad',
                    'El cliente aplazó la operación',
                    'Plazo no disponible',
                  ],
            )}
          />
        </Form.Item>
      </DialogoForma>
    </Panel>
  );
}

function Catalogo() {
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [p, setP] = useState<Producto>();
  return (
    <Panel
      titulo="Catálogo de productos"
      extra={<small>Los documentos que marque aquí se le piden al cliente en el portal</small>}
    >
      <Tabla<Producto>
        rowKey="id"
        dataSource={e.productos}
        columns={[
          {
            title: 'Producto',
            render: (_, x) => (
              <>
                {x.nombre}
                <br />
                <small>{x.condicion}</small>
              </>
            ),
          },
          { title: 'Segmentos', render: (_, x) => x.segmentos.join(', ') },
          {
            title: 'Documentos propios',
            render: (_, x) =>
              x.documentos.join(', ') || <span className="suave">Solo los básicos</span>,
          },
          { title: 'Contratos', render: (_, x) => x.contratos.join(', ') },
          {
            title: 'Acciones',
            render: (_, x) => (
              <Button type="link" onClick={() => setP(x)} aria-label={`Configurar ${x.nombre}`}>
                Configurar
              </Button>
            ),
          },
        ]}
      />
      <DialogoForma<Pick<Producto, 'documentos' | 'contratos' | 'condicion'>>
        key={p?.id}
        titulo={`Configurar ${p?.nombre ?? ''}`}
        boton="Guardar"
        abierto={!!p}
        inicial={p}
        alCerrar={() => setP(undefined)}
        alGuardar={(v) => {
          ejecutar((x) => A.guardarProducto(x, rol, p!.id, v.documentos, v.contratos, v.condicion));
          message.success('Producto configurado');
        }}
      >
        <Form.Item name="documentos" label="Documentos que exige, además de los básicos">
          <Checkbox.Group
            options={[
              'Contrato marco de derivados',
              'ISDA firmado',
              'Tarjeta de firmas',
              'Acta de junta directiva',
            ]}
          />
        </Form.Item>
        <Form.Item name="contratos" label="Contratos que se firman" rules={REQ}>
          <Select mode="tags" />
        </Form.Item>
        <Form.Item name="condicion" label="Condición comercial" rules={REQ}>
          <Input />
        </Form.Item>
      </DialogoForma>
    </Panel>
  );
}

function Campanas() {
  const e = useEstado();
  const rol = useRol();
  const { modal, message } = useAvisos();
  const activos = visibles(e, rol).filter((c) => c.estado === 'activo');
  const con = activos.filter((c) =>
    c.autorizaciones.some((a) => a.finalidad.startsWith('Contacto comercial') && a.activa),
  );
  const fuera = activos.filter((c) => !con.includes(c));
  const enviar = (c: Campana) =>
    modal.confirm({
      title: `Enviar «${c.nombre}»`,
      okText: 'Enviar',
      cancelText: 'Cancelar',
      content: (
        <p>
          Llega a {plural(con.length, 'cliente', 'clientes')}.{' '}
          {fuera.length
            ? `Se excluye a ${fuera.map((x) => x.nombre).join(', ')} por falta de autorización.`
            : ''}
        </p>
      ),
      onOk: () => {
        ejecutar((x) => A.enviarCampana(x, rol, c.id, con.length, fuera.length));
        message.success('Campaña enviada (simulada)');
      },
    });
  const pct = (n: number, t: number) => (t ? `${n} (${Math.round((n / t) * 100)} %)` : '');
  return (
    <Panel
      titulo="Campañas"
      extra={<small>Solo se envía a quien autorizó el contacto comercial</small>}
    >
      <Tabla<Campana>
        rowKey="id"
        dataSource={e.campanas}
        columns={[
          { title: 'Campaña', dataIndex: 'nombre' },
          {
            title: 'Estado',
            render: (_, c) => (
              <Etiqueta tono={c.estado === 'Enviada' ? 'verde' : 'gris'}>{c.estado}</Etiqueta>
            ),
          },
          { title: 'Enviados', align: 'right', dataIndex: 'enviados' },
          { title: 'Aperturas', align: 'right', render: (_, c) => pct(c.aperturas, c.enviados) },
          { title: 'Respuestas', align: 'right', render: (_, c) => pct(c.respuestas, c.enviados) },
          {
            title: 'Conversiones',
            align: 'right',
            render: (_, c) => pct(c.conversiones, c.enviados),
          },
          {
            title: 'Acciones',
            render: (_, c) =>
              c.estado === 'Borrador' && (
                <Button size="small" onClick={() => enviar(c)}>
                  Enviar
                </Button>
              ),
          },
        ]}
      />
    </Panel>
  );
}
