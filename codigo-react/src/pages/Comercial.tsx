import { SyncOutlined } from '@ant-design/icons';
import { Alert, Button, Checkbox, Form, Input, InputNumber, Modal, Tabs } from 'antd';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { NotaApi } from '@/components/Ayuda';
import { useAvisos } from '@/hooks/useAvisos';
import { Etiqueta, Pagina, Panel, Tabla } from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { Selector } from '@/components/Selector';
import { CANALES } from '@/domain/datos';
import { fechaHora, numero } from '@/domain/formato';
import { clienteDe, productoDe, puede, usuarioDe, visibles } from '@/domain/reglas';
import type { Cotizacion, Producto } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import { Campanas } from './Campanas';
import { Operaciones } from './Operaciones';
import { Prospectos } from './Prospectos';
import { useVista } from '@/hooks/useVista';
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
          { key: 'embudo', label: 'Prospectos', children: <Prospectos /> },
          { key: 'cotizaciones', label: 'Cotizaciones', children: <Cotizaciones /> },
          { key: 'operaciones', label: 'Operaciones', children: <Operaciones /> },
          { key: 'productos', label: 'Productos', children: <Catalogo /> },
          { key: 'campanas', label: 'Campañas', children: <Campanas /> },
        ]}
      />
    </Pagina>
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
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [f] = Form.useForm<ValoresCotizacion>();
  const [params] = useSearchParams();
  const [abierta, setAbierta] = useState(params.has('cliente'));
  const [especial, setEspecial] = useState<Cotizacion>();
  const [consultando, setConsultando] = useState(false);
  const [precio, setPrecio] = useState<number>();
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [compara, setCompara] = useState(false);
  const crea = puede(e, rol, 'comercial:crear');
  const elegidas = e.cotizaciones.filter((c) => marcadas.includes(c.id));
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
    setTimeout(async () => {
      try {
        setPrecio(await ejecutar('consultarPrecio', v.productoId, v.plazo));
      } finally {
        setConsultando(false);
      }
    }, 900);
  };
  const unidad = productoId ? productoDe(e, productoId).unidad : '';
  return (
    <Panel
      titulo="Cotizaciones"
      extra={
        <span className="con-ayuda">
          <NotaApi con="tesoreria" />
          <Button disabled={marcadas.length < 2} onClick={() => setCompara(true)}>
            Comparar{marcadas.length > 1 && ` ${marcadas.length}`}
          </Button>
          {crea && (
            <Button type="primary" onClick={() => setAbierta(true)}>
              Nueva cotización
            </Button>
          )}
        </span>
      }
    >
      <Tabla<Cotizacion>
        rowKey="id"
        dataSource={propias}
        rowSelection={{
          selectedRowKeys: marcadas,
          hideSelectAll: true,
          onChange: (k) => setMarcadas(k as string[]),
          getCheckboxProps: (c) => ({
            disabled: marcadas.length === 3 && !marcadas.includes(c.id),
            'aria-label': `Comparar ${c.id}`,
          }),
        }}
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
              crea &&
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
        onOk={async () => {
          const v = f.getFieldsValue();
          await ejecutar('registrarCotizacion', rol, { ...v, precio: precio! });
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
            <Selector options={activos.map((c) => ({ value: c.id, label: c.nombre }))} />
          </Form.Item>
          <Form.Item name="productoId" label="Producto" rules={REQ}>
            <Selector options={e.productos.map((p) => ({ value: p.id, label: p.nombre }))} />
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
            <Selector options={listaDe(CANALES.slice(0, 4))} />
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
      <Modal
        title="Comparar cotizaciones"
        open={compara}
        onCancel={() => setCompara(false)}
        footer={null}
        width={760}
      >
        <Tabla<[string, (c: Cotizacion) => React.ReactNode]>
          rowKey={(x) => x[0]}
          dataSource={[
            ['Cliente', (c) => clienteDe(e, c.clienteId).nombre],
            ['Producto', (c) => productoDe(e, c.productoId).nombre],
            [
              'Precio de Tesorería',
              (c) => `${numero(c.precio, 2)} ${productoDe(e, c.productoId).unidad}`,
            ],
            ['Monto', (c) => numero(c.monto)],
            ['Plazo', (c) => `${c.plazo} días`],
            ['Consultada', (c) => fechaHora(c.consultada)],
            ['Vigencia', (c) => (e.ahora > c.vence ? 'Vencida' : `Hasta ${fechaHora(c.vence)}`)],
            ['Resultado', (c) => c.resultado],
          ]}
          columns={[
            { title: 'Dato', render: (_, x) => <strong>{x[0]}</strong> },
            ...elegidas.map((c) => ({
              title: c.id,
              render: (_: unknown, x: [string, (c: Cotizacion) => React.ReactNode]) => x[1](c),
            })),
          ]}
        />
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
        alGuardar={async (v) => {
          await ejecutar('pedirPrecioEspecial', rol, especial!.id, v.esperado, v.motivo);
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
          ejecutar('cerrarCotizacion', rol, cierra!.id, cierra!.resultado, v.motivo)
        }
      >
        <Form.Item name="motivo" label="Motivo" rules={REQ}>
          <Selector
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
  const ejecutar = useEjecutar();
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
            render: (_, x) =>
              puede(e, rol, 'administracion:editar') && (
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
        alGuardar={async (v) => {
          await ejecutar('guardarProducto', rol, p!.id, v.documentos, v.contratos, v.condicion);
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
          <Selector mode="tags" />
        </Form.Item>
        <Form.Item name="condicion" label="Condición comercial" rules={REQ}>
          <Input />
        </Form.Item>
      </DialogoForma>
    </Panel>
  );
}
