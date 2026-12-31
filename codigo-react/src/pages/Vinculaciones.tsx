import { FileTextOutlined, SearchOutlined, WarningFilled } from '@ant-design/icons';
import { Alert, Button, Form, Input, Radio } from 'antd';
import { NotaApi } from '@/components/Ayuda';
import { InformeAgente } from '@/components/InformeAgente';
import { Selector } from '@/components/Selector';
import { VerDocumento } from '@/components/Visor';
import { useAvisos } from '@/hooks/useAvisos';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Avatar,
  Datos,
  Etiqueta,
  IndicadorPlazo,
  LineaDeTiempo,
  Pagina,
  Panel,
  Tabla,
  Verificacion,
} from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { Avance, RecorridoVinculacion } from '@/components/RecorridoVinculacion';
import { CAUSAS_DEVOLUCION } from '@/domain/datos';
import { duracion, fecha, llano } from '@/domain/formato';
import {
  clienteDe,
  documentosExigidos,
  NOMBRE_ACTOR,
  pasoActual,
  plazo,
  productoDe,
  puede,
  severidadSugerida,
  validaciones,
  visibles,
} from '@/domain/reglas';
import type { Vinculacion } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';

const ESTADO = {
  curso: ['En curso', 'azul'],
  finalizada: ['Finalizada', 'verde'],
  rechazada: ['Rechazada', 'rojo'],
} as const;

export function Vinculaciones() {
  const e = useEstado();
  const rol = useRol();
  const [estado, setEstado] = useState<Vinculacion['estado']>();
  const mios = new Set(visibles(e, rol).map((c) => c.id));
  const [q, setQ] = useState('');
  const lista = e.vinculaciones
    .filter(
      (v) =>
        mios.has(v.clienteId) &&
        (!estado || v.estado === estado) &&
        llano(`${clienteDe(e, v.clienteId).nombre} ${v.id}`).includes(llano(q.trim())),
    )
    .sort((a, b) => b.inicio - a.inicio);
  return (
    <Pagina titulo="Vinculación" subtitulo="Registro, validación y firmas de cada cliente nuevo.">
      <Panel>
        <div className="filtros">
          <Input
            className="filtros__buscar"
            prefix={<SearchOutlined />}
            placeholder="Cliente o número"
            aria-label="Buscar vinculación"
            value={q}
            onChange={(x) => setQ(x.target.value)}
            allowClear
          />
          <Selector
            className="filtros__lista"
            allowClear
            placeholder="Todos los estados"
            aria-label="Estado"
            value={estado}
            onChange={setEstado}
            options={Object.entries(ESTADO).map(([value, [label]]) => ({
              value: value as Vinculacion['estado'],
              label,
            }))}
          />
        </div>
        <Tabla<Vinculacion>
          rowKey="id"
          dataSource={lista}
          columns={[
            {
              title: 'Cliente',
              render: (_, v) => (
                <span className="con-avatar">
                  <Avatar nombre={clienteDe(e, v.clienteId).nombre} />
                  <span>
                    <Link to={`/vinculaciones/${v.id}`}>{clienteDe(e, v.clienteId).nombre}</Link>
                    <br />
                    <small>{v.id}</small>
                  </span>
                </span>
              ),
            },
            {
              title: 'Tipo',
              render: (_, v) =>
                clienteDe(e, v.clienteId).tipo === 'juridica' ? 'Empresa' : 'Persona natural',
            },
            { title: 'Producto', render: (_, v) => productoDe(e, v.productoId).nombre },
            { title: 'Avance', render: (_, v) => <Avance v={v} /> },
            {
              title: 'Paso actual',
              render: (_, v) => {
                const p = pasoActual(v);
                return p ? (
                  <>
                    {p.nombre}
                    <br />
                    <small>
                      {p.etapa} · {NOMBRE_ACTOR[p.responsable]}
                    </small>
                  </>
                ) : (
                  <Etiqueta tono={ESTADO[v.estado][1]}>{ESTADO[v.estado][0]}</Etiqueta>
                );
              },
            },
            {
              title: 'Severidad',
              render: (_, v) => v.severidad || <span className="suave">Sin asignar</span>,
            },
            {
              title: 'Tiempo del tramo',
              render: (_, v) => {
                const p = pasoActual(v);
                return p ? (
                  <IndicadorPlazo plazo={plazo(p.desde!, p.horas, e.ahora)} />
                ) : (
                  `Total ${duracion(v.fin! - v.inicio)}`
                );
              },
            },
          ]}
        />
      </Panel>
    </Pagina>
  );
}

export function DetalleVinculacion() {
  const { id } = useParams();
  const e = useEstado();
  const rol = useRol();
  const v = e.vinculaciones.find((x) => x.id === id);
  if (!v || !visibles(e, rol).some((c) => c.id === v.clienteId))
    return (
      <Pagina
        titulo="Vinculación no disponible"
        volver={{ a: '/vinculaciones', texto: 'Vinculación' }}
      />
    );
  const c = clienteDe(e, v.clienteId);
  const exigidos = documentosExigidos(e, c.tipo, v.productoId);
  return (
    <Pagina
      titulo={c.nombre}
      avatar={c.nombre}
      volver={{ a: '/vinculaciones', texto: 'Vinculación' }}
      subtitulo={
        <span className="acciones">
          <span>
            {v.id} · {productoDe(e, v.productoId).nombre} · flujo versión {v.version}
          </span>
          <Etiqueta tono={ESTADO[v.estado][1]}>{ESTADO[v.estado][0]}</Etiqueta>
          {!!v.severidad && <Etiqueta>Severidad {v.severidad}</Etiqueta>}
        </span>
      }
      extra={<Link to={`/clientes/${c.id}`}>Ver ficha del cliente</Link>}
    >
      <Panel>
        <RecorridoVinculacion v={v} />
      </Panel>
      <Accion v={v} />
      <div className="rejilla rejilla--dos">
        <Panel titulo="Documentos" extra={<NotaApi con="onbase" />}>
          <ul className="renglones">
            {exigidos.map((d) => {
              const x = c.documentos.find((y) => y.tipo === d);
              return (
                <li key={d}>
                  <span className="renglones__texto">
                    <strong>
                      <FileTextOutlined /> {d}
                    </strong>
                    <small>
                      {x
                        ? `${x.archivo}, ${fecha(x.fecha)}${x.motivo ? `. ${x.motivo}` : ''}`
                        : 'El cliente no lo ha cargado'}
                    </small>
                  </span>
                  {x && (
                    <VerDocumento
                      cliente={c}
                      tipo={d}
                      archivo={x.archivo}
                      propio={x.propio}
                      cargado={x.fecha}
                    />
                  )}
                  <Etiqueta
                    tono={
                      !x
                        ? 'gris'
                        : x.estado === 'aprobado'
                          ? 'verde'
                          : x.estado === 'devuelto'
                            ? 'ambar'
                            : 'azul'
                    }
                  >
                    {!x
                      ? 'Falta'
                      : { aprobado: 'Aprobado', cargado: 'Por revisar', devuelto: 'Devuelto' }[
                          x.estado
                        ]}
                  </Etiqueta>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel titulo="Personas relacionadas">
          {c.relaciones.length ? (
            <ul className="renglones">
              {c.relaciones.map((r) => (
                <li key={r.id}>
                  <Avatar nombre={r.persona} />
                  <span className="renglones__texto">
                    <strong>{r.persona}</strong>
                    <small>
                      {r.rol}
                      {r.participacion ? `, ${r.participacion} %` : ''}
                    </small>
                  </span>
                  <span className="acciones">
                    {r.beneficiario && <Etiqueta tono="azul">Beneficiario final</Etiqueta>}
                    {r.pep && <Etiqueta tono="violeta">{r.pep}</Etiqueta>}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="suave">
              {c.tipo === 'natural'
                ? 'No aplica para una persona natural.'
                : 'Las registra el cliente en su formulario.'}
            </p>
          )}
        </Panel>
        {!!v.devoluciones.length && (
          <Panel titulo="Devoluciones">
            <ul className="renglones">
              {v.devoluciones.map((d) => (
                <li key={d.fecha}>
                  <span className="renglones__texto">
                    <strong>{d.causa}</strong>
                    {d.detalle}
                    <br />
                    <small>
                      {d.paso}, {fecha(d.fecha)}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel titulo="Historial">
          <LineaDeTiempo eventos={e.auditoria.filter((x) => x.clienteId === c.id).slice(0, 12)} />
        </Panel>
      </div>
    </Pagina>
  );
}

/** Lo que se puede hacer en el paso actual. A quien no le corresponde, le dice a quién espera. */
function Accion({ v }: { v: Vinculacion }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [devuelve, setDevuelve] = useState(false);
  const [rechaza, setRechaza] = useState(false);
  const c = clienteDe(e, v.clienteId);
  const p = pasoActual(v);
  if (!p)
    return v.estado === 'rechazada' ? (
      <Alert type="error" showIcon message="La vinculación fue rechazada." />
    ) : (
      <Alert
        type="success"
        showIcon
        message="El cliente está activo."
        description="La novedad se envió a los sistemas de registro."
      />
    );
  const permitido = puede(
    e,
    rol,
    p.tipo === 'datos' ? 'vinculaciones:editar' : 'vinculaciones:aprobar',
  );
  if (p.responsable !== rol || !permitido)
    return (
      <Alert
        type="info"
        showIcon
        message={
          p.responsable === 'cliente'
            ? 'Esperamos al cliente.'
            : p.responsable === rol
              ? 'Su rol no tiene permiso para este paso. Lo da Administración.'
              : `Este paso le corresponde a ${NOMBRE_ACTOR[p.responsable]}.`
        }
        description={p.nombre}
      />
    );
  const listo = (t: string) => message.success(t);
  const sug = severidadSugerida(c, v);
  const revision = validaciones(e, c, v);
  const mal = revision.filter((x) => !x.ok).length;
  const botones = (
    <>
      <Button onClick={() => setDevuelve(true)}>Devolver al cliente</Button>
      {p.tipo !== 'datos' && (
        <Button danger onClick={() => setRechaza(true)}>
          Rechazar
        </Button>
      )}
    </>
  );
  return (
    <Panel
      titulo={`Su turno: ${p.nombre}`}
      extra={
        <span className="con-ayuda">
          <IndicadorPlazo plazo={plazo(p.desde!, p.horas, e.ahora)} />
          {['datos', 'listas'].includes(p.tipo) && <NotaApi con="listas" />}
        </span>
      }
    >
      <InformeAgente v={v} p={p} />
      {p.tipo === 'datos' && (
        <>
          <Verificacion lista={revision} />
          <br />
          <div className="acciones">
            <Button
              type="primary"
              disabled={!!mal}
              onClick={async () => {
                await ejecutar('aprobarDatos', rol, v.id);
                listo('Datos aprobados. El CRM consultó las listas restrictivas.');
              }}
            >
              Aprobar datos y documentos
            </Button>
            {botones}
          </div>
          {!!mal && (
            <p>
              <small>Corrija o devuelva lo que no cumple para poder aprobar.</small>
            </p>
          )}
        </>
      )}
      {p.tipo === 'listas' && (
        <Form
          layout="vertical"
          requiredMark="optional"
          onFinish={async (x: { misma: boolean; texto: string }) => {
            await ejecutar('resolverListas', rol, v.id, x.misma, x.texto);
            listo(x.misma ? 'Vinculación detenida' : 'Coincidencia descartada');
          }}
        >
          <Alert
            type="warning"
            showIcon
            icon={<WarningFilled />}
            message={`Posible coincidencia: ${v.listas.porcentaje} % de parecido`}
          />
          <br />
          <Datos
            campos={[
              ['Persona del cliente', v.listas.persona],
              ['Registro en la lista', 'Rodrigo A. Salas Molina'],
              ['Fuente', v.listas.lista],
            ]}
          />
          <br />
          <Form.Item name="misma" label="¿Es la misma persona?" rules={REQ}>
            <Radio.Group
              options={[
                { value: false, label: 'No, solo se parecen' },
                { value: true, label: 'Sí, detener la vinculación' },
              ]}
            />
          </Form.Item>
          <Form.Item name="texto" label="Justificación" rules={REQ}>
            <Input.TextArea
              rows={2}
              placeholder="Por ejemplo: el documento y la fecha de nacimiento son distintos"
            />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            Guardar decisión
          </Button>
        </Form>
      )}
      {p.tipo === 'severidad' && (
        <Form
          layout="vertical"
          requiredMark="optional"
          initialValues={{ nivel: sug.nivel }}
          onFinish={async (x: { nivel: 1 | 2 | 3; concepto: string }) => {
            await ejecutar('asignarSeveridad', rol, v.id, x.nivel, x.concepto);
            listo(`Severidad ${x.nivel} asignada`);
          }}
        >
          <Alert
            type="info"
            showIcon
            message={`El CRM sugiere severidad ${sug.nivel}`}
            description={
              <ul>
                {sug.motivos.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            }
          />
          <br />
          <Form.Item
            name="nivel"
            label="Severidad"
            rules={REQ}
            extra="Criterios de ejemplo. Deben validarse con la Unidad de Cumplimiento."
          >
            <Radio.Group
              options={[
                { value: 1, label: '1. Sin aprobación adicional' },
                { value: 2, label: '2. Aprueba Cumplimiento' },
                { value: 3, label: '3. Aprueban Cumplimiento y Gerencia' },
              ]}
            />
          </Form.Item>
          <Form.Item name="concepto" label="Concepto" rules={REQ}>
            <Input.TextArea rows={2} />
          </Form.Item>
          <div className="acciones">
            <Button type="primary" htmlType="submit">
              Asignar severidad
            </Button>
            {botones}
          </div>
        </Form>
      )}
      {(p.tipo === 'aprobacion' || p.tipo === 'tarea') && (
        <Form
          layout="vertical"
          requiredMark="optional"
          key={p.id}
          onFinish={async (x: { comentario: string }) => {
            await ejecutar('aprobarPaso', rol, v.id, x.comentario);
            listo('Paso aprobado');
          }}
        >
          <Datos
            campos={[
              ['Severidad', v.severidad || 'Sin asignar'],
              [
                'Listas restrictivas',
                {
                  limpia: 'Sin coincidencias',
                  descartada: 'Coincidencia descartada',
                  posible: 'Por resolver',
                  confirmada: 'Confirmada',
                  pendiente: 'Sin consultar',
                }[v.listas.estado],
              ],
              ['Justificación', v.listas.justificacion || 'No aplica'],
            ]}
          />
          <br />
          <Form.Item name="comentario" label="Comentario" rules={REQ}>
            <Input.TextArea rows={2} />
          </Form.Item>
          <div className="acciones">
            <Button type="primary" htmlType="submit">
              Aprobar
            </Button>
            {botones}
          </div>
        </Form>
      )}
      <DialogoForma<{ causa: string; detalle: string; documento?: string }>
        titulo="Devolver al cliente"
        boton="Devolver"
        abierto={devuelve}
        alCerrar={() => setDevuelve(false)}
        alGuardar={async (x) => {
          await ejecutar('devolver', rol, v.id, x.causa, x.detalle, x.documento);
          listo('Solicitud devuelta. El cliente ya recibió el aviso.');
        }}
      >
        <Form.Item name="causa" label="Causa" rules={REQ}>
          <Selector options={listaDe(CAUSAS_DEVOLUCION)} />
        </Form.Item>
        <Form.Item name="documento" label="Documento que debe cambiar">
          <Selector allowClear options={listaDe(c.documentos.map((d) => d.tipo))} />
        </Form.Item>
        <Form.Item name="detalle" label="Qué debe corregir" rules={REQ}>
          <Input.TextArea rows={2} />
        </Form.Item>
      </DialogoForma>
      <DialogoForma<{ motivo: string }>
        titulo="Rechazar la vinculación"
        boton="Rechazar"
        peligro
        abierto={rechaza}
        alCerrar={() => setRechaza(false)}
        alGuardar={(x) => ejecutar('rechazar', rol, v.id, x.motivo)}
      >
        <Form.Item name="motivo" label="Motivo" rules={REQ}>
          <Input.TextArea rows={2} />
        </Form.Item>
      </DialogoForma>
    </Panel>
  );
}
