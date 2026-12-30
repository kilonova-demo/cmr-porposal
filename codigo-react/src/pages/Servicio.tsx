import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  InboxOutlined,
  LockOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import { Alert, Button, Checkbox, Form, Input } from 'antd';
import { Selector } from '@/components/Selector';
import { useAvisos } from '@/hooks/useAvisos';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Barras,
  Cifras,
  Datos,
  Etiqueta,
  IndicadorPlazo,
  Pagina,
  Panel,
  Tabla,
  type Tono,
} from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import * as A from '@/domain/acciones';
import { CAUSAS_PQR } from '@/domain/datos';
import { fechaHora } from '@/domain/formato';
import { clienteDe, NOMBRE_ACTOR, plazoCaso, puede, visibles } from '@/domain/reglas';
import type { Caso, Estado } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import './Servicio.css';

const TONO: Record<Caso['estado'], Tono> = {
  Abierto: 'azul',
  'En gestión': 'azul',
  Escalado: 'violeta',
  Cerrado: 'verde',
};
export const porCausa = (cs: Estado['casos']) =>
  CAUSAS_PQR.map((nombre) => ({ nombre, valor: cs.filter((c) => c.causa === nombre).length }))
    .filter((b) => b.valor)
    .sort((a, b) => b.valor - a.valor)
    .map((b) => ({
      ...b,
      texto: `${b.valor}`,
      detalle: `${Math.round((b.valor / cs.length) * 100)} % de los casos`,
    }));
type NuevoCaso = Parameters<typeof A.crearCaso>[2];

export function Servicio() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const navegar = useNavigate();
  const { message } = useAvisos();
  const [estado, setEstado] = useState<string>('abiertos');
  const [params] = useSearchParams();
  const [nuevo, setNuevo] = useState(params.has('cliente'));
  const clientes = visibles(e, rol);
  const ids = new Set(clientes.map((c) => c.id));
  const todos = e.casos.filter((c) => ids.has(c.clienteId));
  const lista = todos
    .filter((c) =>
      estado === 'todos'
        ? true
        : estado === 'abiertos'
          ? c.estado !== 'Cerrado'
          : c.estado === estado,
    )
    .sort((a, b) => plazoCaso(a, e.ahora).restante - plazoCaso(b, e.ahora).restante);
  const abiertos = todos.filter((c) => c.estado !== 'Cerrado');
  const cerrados = todos.filter((c) => c.estado === 'Cerrado');
  return (
    <Pagina
      titulo="Servicio"
      subtitulo="Peticiones, quejas, reclamos y consultas."
      extra={
        puede(e, rol, 'servicio:crear') && (
          <Button type="primary" onClick={() => setNuevo(true)}>
            Crear caso
          </Button>
        )
      }
    >
      <Cifras
        cifras={[
          { nombre: 'Abiertos', valor: abiertos.length, icono: <InboxOutlined /> },
          {
            nombre: 'Escalados',
            valor: abiertos.filter((c) => c.estado === 'Escalado').length,
            icono: <RiseOutlined />,
          },
          {
            nombre: 'Por vencer o vencidos',
            icono: <ClockCircleOutlined />,
            valor: abiertos.filter((c) => plazoCaso(c, e.ahora).nivel !== 'normal').length,
          },
          {
            nombre: 'Cerrados a tiempo',
            icono: <CheckCircleOutlined />,
            valor: `${Math.round((cerrados.filter((c) => plazoCaso(c, e.ahora).restante >= 0).length / Math.max(1, cerrados.length)) * 100)} %`,
          },
        ]}
      />
      <div className="rejilla rejilla--lado">
        <Panel
          titulo="Bandeja"
          extra={
            <Selector
              className="filtros__lista"
              aria-label="Estado"
              value={estado}
              onChange={setEstado}
              options={[
                { value: 'abiertos', label: 'Sin cerrar' },
                { value: 'Escalado', label: 'Escalados' },
                { value: 'Cerrado', label: 'Cerrados' },
                { value: 'todos', label: 'Todos' },
              ]}
            />
          }
        >
          <Tabla<Caso>
            rowKey="id"
            dataSource={lista}
            columns={[
              {
                title: 'Caso',
                render: (_, c) => (
                  <>
                    <Link to={`/servicio/${c.id}`}>{c.asunto}</Link>
                    <br />
                    <small>
                      {c.id} · {c.tipo}
                    </small>
                  </>
                ),
              },
              { title: 'Cliente', render: (_, c) => clienteDe(e, c.clienteId).nombre },
              {
                title: 'Estado',
                render: (_, c) => <Etiqueta tono={TONO[c.estado]}>{c.estado}</Etiqueta>,
              },
              {
                title: 'Tiempo',
                render: (_, c) => <IndicadorPlazo plazo={plazoCaso(c, e.ahora)} />,
              },
            ]}
          />
        </Panel>
        <Panel titulo="Causas">
          <Barras dice="Casos por causa" barras={porCausa(todos)} />
        </Panel>
      </div>
      <DialogoForma<NuevoCaso>
        titulo="Crear caso"
        boton="Crear caso"
        abierto={nuevo}
        alCerrar={() => setNuevo(false)}
        inicial={{
          tipo: 'Petición',
          canal: 'Teléfono',
          clienteId: params.get('cliente') ?? undefined,
        }}
        alGuardar={async (v) => {
          const id = await ejecutar('crearCaso', rol, v);
          message.success(`Creamos ${id}`);
          navegar(`/servicio/${id}`);
        }}
      >
        <Form.Item name="clienteId" label="Cliente" rules={REQ}>
          <Selector options={clientes.map((c) => ({ value: c.id, label: c.nombre }))} />
        </Form.Item>
        <CamposCaso />
        <Form.Item name="canal" label="Canal" rules={REQ}>
          <Selector options={listaDe(['Teléfono', 'Correo', 'WhatsApp Business', 'Presencial'])} />
        </Form.Item>
      </DialogoForma>
    </Pagina>
  );
}
export const CamposCaso = () => (
  <>
    <Form.Item name="tipo" label="Tipo" rules={REQ}>
      <Selector options={listaDe(['Petición', 'Queja', 'Reclamo', 'Consulta'])} />
    </Form.Item>
    <Form.Item name="causa" label="Tema" rules={REQ}>
      <Selector options={listaDe(CAUSAS_PQR)} />
    </Form.Item>
    <Form.Item name="asunto" label="Asunto" rules={REQ}>
      <Input maxLength={80} />
    </Form.Item>
    <Form.Item name="texto" label="Cuéntenos qué pasó" rules={REQ}>
      <Input.TextArea rows={3} />
    </Form.Item>
  </>
);

export function CasoServicio() {
  const ejecutar = useEjecutar();
  const { id } = useParams();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [f] = Form.useForm<{ texto: string; interno: boolean }>();
  const [ventana, setVentana] = useState<'escalar' | 'cerrar' | null>(null);
  const c = e.casos.find((x) => x.id === id);
  if (!c || !visibles(e, rol).some((x) => x.id === c.clienteId))
    return <Pagina titulo="Caso no disponible" volver={{ a: '/servicio', texto: 'Servicio' }} />;
  const mio = c.responsable === rol && c.estado !== 'Cerrado' && puede(e, rol, 'servicio:editar');
  const guias = e.articulos.filter(
    (a) =>
      a.tema === 'Servicio' ||
      (c.causa === 'Liquidación de la operación' && a.tema === 'Productos'),
  );
  return (
    <Pagina
      titulo={c.asunto}
      volver={{ a: '/servicio', texto: 'Servicio' }}
      subtitulo={
        <span className="acciones">
          <span>
            {c.id} · {c.tipo}
          </span>
          <Etiqueta tono={TONO[c.estado]}>{c.estado}</Etiqueta>
          <IndicadorPlazo plazo={plazoCaso(c, e.ahora)} />
        </span>
      }
      extra={
        mio && (
          <div className="acciones">
            {rol === 'servicio' && <Button onClick={() => setVentana('escalar')}>Escalar</Button>}
            <Button type="primary" onClick={() => setVentana('cerrar')}>
              Resolver y cerrar
            </Button>
          </div>
        )
      }
    >
      <div className="rejilla rejilla--lado">
        <Panel titulo="Conversación">
          <ol className="hilo">
            {c.mensajes.map((m, i) => (
              <li key={i} className={m.interno ? 'hilo__interno' : ''}>
                <strong>{m.por}</strong> <small>{fechaHora(m.fecha)}</small>{' '}
                {m.interno && <Etiqueta icono={<LockOutlined />}>Nota interna</Etiqueta>}
                <p>{m.texto}</p>
              </li>
            ))}
          </ol>
          {c.estado === 'Cerrado' ? (
            <Alert
              type="success"
              showIcon
              message={`Cerrado. Causa: ${c.causa}`}
              description={c.solucion}
            />
          ) : mio ? (
            <Form
              form={f}
              layout="vertical"
              initialValues={{ interno: false }}
              onFinish={async (v) => {
                await ejecutar('responderCaso', rol, c.id, v.texto, v.interno);
                f.resetFields();
                message.success(v.interno ? 'Nota guardada' : 'Respuesta enviada al cliente');
              }}
            >
              <Form.Item name="texto" label="Respuesta" rules={REQ}>
                <Input.TextArea rows={3} />
              </Form.Item>
              <Form.Item name="interno" valuePropName="checked">
                <Checkbox>Nota interna, el cliente no la ve</Checkbox>
              </Form.Item>
              <Button htmlType="submit">Enviar</Button>
            </Form>
          ) : (
            <Alert type="info" showIcon message={`Lo atiende ${NOMBRE_ACTOR[c.responsable]}.`} />
          )}
        </Panel>
        <div className="rejilla">
          <Panel titulo="Datos del caso">
            <Datos
              campos={[
                [
                  'Cliente',
                  <Link key="c" to={`/clientes/${c.clienteId}`}>
                    {clienteDe(e, c.clienteId).nombre}
                  </Link>,
                ],
                ['Canal', c.canal],
                ['Recibido', fechaHora(c.creado)],
                ['Tiempo de atención', `${c.horas} horas`],
                ['Responsable', NOMBRE_ACTOR[c.responsable]],
              ]}
            />
          </Panel>
          <Panel titulo="Guías que pueden ayudar">
            <ul className="renglones">
              {guias.map((a) => (
                <li key={a.id}>
                  <span className="renglones__texto">
                    <strong>{a.titulo}</strong>
                    {a.texto}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
      <DialogoForma<{ motivo: string }>
        titulo="Escalar a Gerencia"
        boton="Escalar"
        abierto={ventana === 'escalar'}
        alCerrar={() => setVentana(null)}
        alGuardar={(v) => ejecutar('escalarCaso', rol, c.id, v.motivo)}
      >
        <Form.Item name="motivo" label="Motivo" rules={REQ}>
          <Input.TextArea rows={2} />
        </Form.Item>
      </DialogoForma>
      <DialogoForma<{ causa: string; solucion: string }>
        titulo="Resolver y cerrar"
        boton="Cerrar caso"
        abierto={ventana === 'cerrar'}
        alCerrar={() => setVentana(null)}
        inicial={{ causa: c.causa }}
        alGuardar={async (v) => {
          await ejecutar('cerrarCaso', rol, c.id, v.causa, v.solucion);
          message.success('Caso cerrado. El cliente recibió la solución.');
        }}
      >
        <Form.Item name="causa" label="Causa real" rules={REQ}>
          <Selector options={listaDe(CAUSAS_PQR)} />
        </Form.Item>
        <Form.Item name="solucion" label="Solución para el cliente" rules={REQ}>
          <Input.TextArea rows={3} />
        </Form.Item>
      </DialogoForma>
    </Pagina>
  );
}
