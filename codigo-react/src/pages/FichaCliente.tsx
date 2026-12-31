import {
  FileDoneOutlined,
  FileTextOutlined,
  LockOutlined,
  StarFilled,
  UserOutlined,
} from '@ant-design/icons';
import { Alert, Button, Form, Input, InputNumber, Switch, Tabs } from 'antd';
import { NotaApi } from '@/components/Ayuda';
import { Selector } from '@/components/Selector';
import { VerContrato, VerDocumento } from '@/components/Visor';
import { useAvisos } from '@/hooks/useAvisos';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Datos,
  EstadoDeCliente,
  Etiqueta,
  IndicadorPlazo,
  LineaDeTiempo,
  Pagina,
  Panel,
  Tabla,
  Verificacion,
} from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { MapaGrupo } from '@/components/MapaGrupo';
import * as A from '@/domain/acciones';
import { FORMULARIO } from '@/domain/formulario';
import { aMs, fecha, fechaHora, millones, pesos, plural } from '@/domain/formato';
import { pasoActual, plazoCaso, productoDe, puede, vinculacionDe, visibles } from '@/domain/reglas';
import type { Cliente, Contrato, Operacion, Relacion } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import { EstadoOperacion, MontoOperacion } from './Operaciones';
import { useVista } from '@/hooks/useVista';

type Ventana = 'interaccion' | 'documento' | 'relacion' | 'cupo' | null;

export function FichaCliente() {
  const ejecutar = useEjecutar();
  const { id } = useParams();
  const e = useEstado();
  const rol = useRol();
  const [vista, setVista] = useVista('ver', 'resumen');
  const [ventana, setVentana] = useState<Ventana>(null);
  const { message } = useAvisos();
  const c = visibles(e, rol).find((x) => x.id === id);
  if (!c)
    return (
      <Pagina titulo="Cliente no disponible" volver={{ a: '/clientes', texto: 'Clientes' }}>
        <Alert
          type="info"
          showIcon
          message="Este cliente no existe o pertenece a una entidad que no tiene asignada."
        />
      </Pagina>
    );

  const v = vinculacionDe(e, c.id);
  const paso = v && pasoActual(v);
  const sensible = puede(e, rol, 'sensible');
  const edita = puede(e, rol, 'clientes:editar');
  const vencido = c.kycVence && aMs(c.kycVence) < e.ahora;
  const abiertos = e.casos.filter((x) => x.clienteId === c.id && x.estado !== 'Cerrado');
  const pep =
    c.relaciones.find((r) => r.pep === 'PEP')?.pep ?? c.relaciones.find((r) => r.pep)?.pep;
  const cerrar = () => setVentana(null);
  const pestanas = [
    {
      key: 'resumen',
      label: 'Resumen',
      children: <Resumen c={c} sensible={sensible} edita={edita} />,
    },
    {
      key: 'relaciones',
      label: `Relaciones (${c.relaciones.length})`,
      children: <Relaciones c={c} edita={edita} alAgregar={() => setVentana('relacion')} />,
    },
    ...(c.grupoId
      ? [
          {
            key: 'grupo',
            label: 'Grupo económico',
            children: <MapaGrupo key={c.id} clienteId={c.id} />,
          },
        ]
      : []),
    {
      key: 'productos',
      label: 'Productos y cupos',
      children: <Productos c={c} edita={edita} alPedir={() => setVentana('cupo')} />,
    },
    {
      key: 'documentos',
      label: `Documentos (${c.documentos.length})`,
      children: <Documentos c={c} />,
    },
    {
      key: 'interacciones',
      label: 'Interacciones',
      children: <Interacciones c={c} alAgregar={() => setVentana('interaccion')} />,
    },
    { key: 'casos', label: `Casos (${abiertos.length})`, children: <Casos c={c} /> },
    {
      key: 'historial',
      label: 'Historial',
      children: (
        <Panel titulo="Historial">
          <LineaDeTiempo eventos={e.auditoria.filter((x) => x.clienteId === c.id)} />
        </Panel>
      ),
    },
  ];
  return (
    <Pagina
      titulo={c.nombre}
      avatar={c.nombre}
      volver={{ a: '/clientes', texto: 'Clientes' }}
      subtitulo={
        <span className="acciones">
          <span>
            {c.tipoDoc} {c.documento} · {c.sector} · {c.responsable}
          </span>
          <EstadoDeCliente estado={c.estado} />
          <Etiqueta>{`Riesgo ${c.riesgo.toLowerCase()}`}</Etiqueta>
          {pep && (
            <Etiqueta tono="violeta" icono={<StarFilled />}>
              {pep}
            </Etiqueta>
          )}
        </span>
      }
      extra={
        <div className="acciones">
          {edita && <Button onClick={() => setVentana('documento')}>Cambiar documento</Button>}
          {edita && c.estado === 'activo' && (
            <Button
              onClick={async () => {
                const r = await ejecutar('consultarListas', rol, c.id);
                if (r.ok) message.success(r.texto);
                else message.warning(r.texto);
              }}
            >
              Consultar listas
            </Button>
          )}
          {puede(e, rol, 'servicio:crear') && (
            <Link to={`/servicio?cliente=${c.id}`}>
              <Button tabIndex={-1}>Crear caso</Button>
            </Link>
          )}
          {puede(e, rol, 'comercial:crear') && c.estado === 'activo' && (
            <Link to={`/comercial?ver=cotizaciones&cliente=${c.id}`}>
              <Button tabIndex={-1}>Cotizar</Button>
            </Link>
          )}
          <Button type="primary" onClick={() => setVentana('interaccion')}>
            Registrar interacción
          </Button>
        </div>
      }
    >
      {v && paso && (
        <Alert
          type="info"
          showIcon
          message={`Vinculación en curso: ${paso.nombre}`}
          description={
            <IndicadorPlazo
              plazo={{ nivel: 'normal', restante: paso.desde! + paso.horas * 3_600_000 - e.ahora }}
            />
          }
          action={
            puede(e, rol, 'vinculaciones') && <Link to={`/vinculaciones/${v.id}`}>Ver {v.id}</Link>
          }
        />
      )}
      {vencido && c.estado === 'activo' && (
        <Alert
          type="warning"
          showIcon
          message={`Los datos vencieron el ${fecha(c.kycVence!)}`}
          action={
            edita && (
              <Button
                size="small"
                onClick={async () => {
                  await ejecutar('pedirActualizacion', rol, c.id);
                  message.success('Avisamos al cliente para que actualice sus datos');
                }}
              >
                Pedir actualización
              </Button>
            )
          }
        />
      )}
      {!!abiertos.length && (
        <Alert
          type="info"
          showIcon
          message={`${plural(abiertos.length, 'caso abierto', 'casos abiertos')}: ${abiertos[0].asunto}`}
          action={
            <Button size="small" onClick={() => setVista('casos')}>
              Ver casos
            </Button>
          }
        />
      )}
      <Tabs
        activeKey={pestanas.some((p) => p.key === vista) ? vista : 'resumen'}
        onChange={setVista}
        items={pestanas}
        destroyOnHidden
      />

      <DialogoForma<{ tipo: string; asunto: string; detalle: string; compromiso?: string }>
        titulo="Registrar interacción"
        boton="Guardar"
        abierto={ventana === 'interaccion'}
        alCerrar={cerrar}
        inicial={{ tipo: 'Reunión' }}
        alGuardar={async (x) => {
          await ejecutar('registrarInteraccion', rol, c.id, x);
          message.success('Interacción guardada');
        }}
      >
        <CamposInteraccion />
      </DialogoForma>
      <DialogoForma<{ tipoDoc: string; documento: string; motivo: string }>
        titulo="Cambiar tipo o número de documento"
        boton="Cambiar documento"
        abierto={ventana === 'documento'}
        alCerrar={cerrar}
        inicial={{ tipoDoc: c.tipoDoc, documento: c.documento }}
        alGuardar={async (x) => {
          await ejecutar('cambiarDocumento', rol, c.id, x.tipoDoc, x.documento, x.motivo);
          message.success('Documento cambiado. El cliente conserva su historia.');
        }}
      >
        <Alert
          type="info"
          showIcon
          message="El cliente no se cancela ni se crea de nuevo. El cambio queda en la auditoría."
        />
        <br />
        <Campo nombre="tipoDoc" etiqueta="Tipo">
          <Selector options={listaDe(['NIT', 'CC', 'CE', 'Pasaporte'])} />
        </Campo>
        <Campo nombre="documento" etiqueta="Número">
          <Input />
        </Campo>
        <Campo nombre="motivo" etiqueta="Motivo">
          <Input.TextArea rows={2} />
        </Campo>
      </DialogoForma>
      <DialogoForma<{ persona: string; documento: string; rol: string; participacion?: number }>
        titulo="Agregar relación"
        boton="Agregar"
        abierto={ventana === 'relacion'}
        alCerrar={cerrar}
        alGuardar={async (x) => {
          await ejecutar('guardarRelacion', rol, c.id, {
            ...x,
            desde: new Date(e.ahora).toISOString().slice(0, 10),
          });
          message.success('Relación agregada');
        }}
      >
        <Campo nombre="persona" etiqueta="Persona o empresa">
          <Input />
        </Campo>
        <Campo nombre="documento" etiqueta="Documento">
          <Input />
        </Campo>
        <Campo nombre="rol" etiqueta="Relación">
          <Selector
            options={listaDe([
              'Representante legal',
              'Accionista',
              'Ordenante',
              'Firmante',
              'Mandatario',
            ])}
          />
        </Campo>
        <Opcional nombre="participacion" etiqueta="Participación (%)">
          <InputNumber min={0} max={100} />
        </Opcional>
      </DialogoForma>
      <DialogoForma<{ producto: string; monto: number }>
        titulo="Solicitar cupo"
        boton="Enviar a Riesgos"
        abierto={ventana === 'cupo'}
        alCerrar={cerrar}
        inicial={{ producto: 'Derivados', monto: 10_000_000_000 }}
        alGuardar={async (x) => {
          await ejecutar('solicitarCupo', rol, c.id, x.producto, x.monto);
          message.success('Solicitud enviada a Riesgo de crédito');
        }}
      >
        <Verificacion lista={A.prefiltroCupo(e, c.id)} />
        <br />
        <Campo nombre="producto" etiqueta="Tipo de cupo">
          <Selector options={listaDe(['Derivados', 'Tesorería', 'Emisor'])} />
        </Campo>
        <Campo nombre="monto" etiqueta="Monto en pesos">
          <InputNumber<number>
            min={1}
            formatter={(n) => Number(n).toLocaleString('es-CO')}
            parser={(t) => Number((t ?? '').replace(/\D/g, ''))}
          />
        </Campo>
        <small>El CRM envía la solicitud. Riesgo de crédito analiza y decide.</small>
      </DialogoForma>
    </Pagina>
  );
}

const Opcional = ({
  nombre,
  etiqueta,
  children,
}: {
  nombre: string;
  etiqueta: string;
  children: React.ReactNode;
}) => (
  <Form.Item name={nombre} label={etiqueta}>
    {children}
  </Form.Item>
);
const Campo = ({
  nombre,
  etiqueta,
  children,
}: {
  nombre: string;
  etiqueta: string;
  children: React.ReactNode;
}) => (
  <Form.Item name={nombre} label={etiqueta} rules={REQ}>
    {children}
  </Form.Item>
);
const CamposInteraccion = () => (
  <>
    <Campo nombre="tipo" etiqueta="Tipo">
      <Selector
        options={listaDe([
          'Reunión',
          'Llamada',
          'Visita',
          'Correo',
          'WhatsApp Business',
          'Evento',
          'Nota',
        ])}
      />
    </Campo>
    <Campo nombre="asunto" etiqueta="Asunto">
      <Input />
    </Campo>
    <Campo nombre="detalle" etiqueta="Detalle">
      <Input.TextArea rows={3} />
    </Campo>
    <Opcional nombre="compromiso" etiqueta="Compromiso">
      <Input />
    </Opcional>
  </>
);

function Resumen({ c, sensible, edita }: { c: Cliente; sensible: boolean; edita: boolean }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const valor = (x: { id: string; tipo?: string; sensible?: boolean }) => {
    const t = c.datos[x.id];
    if (x.sensible && !sensible)
      return (
        <span className="suave">
          <LockOutlined /> Sin permiso para verlo
        </span>
      );
    return t && x.tipo === 'monto' ? pesos(Number(t)) : t && x.tipo === 'fecha' ? fecha(t) : t;
  };
  const ultimas = e.interacciones.filter((i) => i.clienteId === c.id).slice(0, 3);
  return (
    <div className="rejilla rejilla--lado">
      <div className="rejilla">
        {FORMULARIO[c.tipo].map((s) => (
          <Panel key={s.id} titulo={s.titulo}>
            <Datos campos={s.campos.map((x) => [x.etiqueta, valor(x)])} />
          </Panel>
        ))}
      </div>
      <div className="rejilla">
        <Panel titulo="En breve">
          <Datos
            campos={[
              ['Responsable', c.responsable],
              ['Productos', c.productos.length],
              ['Cupo disponible', millones(c.cupos.reduce((s, q) => s + q.aprobado - q.usado, 0))],
              ['Datos vigentes hasta', c.kycVence ? fecha(c.kycVence) : 'En trámite'],
            ]}
          />
        </Panel>
        <Panel titulo="Últimas interacciones">
          {ultimas.length ? (
            <ul className="renglones">
              {ultimas.map((i) => (
                <li key={i.id}>
                  <span className="renglones__texto">
                    <strong>{i.asunto}</strong>
                    <small>
                      {i.tipo}, {fecha(i.fecha)}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="suave">Sin interacciones.</p>
          )}
        </Panel>
        <Panel titulo="Autorizaciones de datos">
          <ul className="renglones">
            {c.autorizaciones.map((a) => (
              <li key={a.finalidad}>
                <span className="renglones__texto">
                  <strong>{a.finalidad}</strong>
                  <small>{a.contacto}</small>
                </span>
                <Switch
                  checked={a.activa}
                  disabled={!edita}
                  aria-label={a.finalidad}
                  onChange={(x) => ejecutar('cambiarAutorizacion', rol, c.id, a.finalidad, x)}
                />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function Relaciones({
  c,
  edita,
  alAgregar,
}: {
  c: Cliente;
  edita: boolean;
  alAgregar: () => void;
}) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const vigente = (r: Relacion) => !r.hasta || aMs(r.hasta) > e.ahora;
  return (
    <Panel
      titulo="Personas y empresas relacionadas"
      extra={edita && <Button onClick={alAgregar}>Agregar relación</Button>}
    >
      <Tabla<Relacion>
        rowKey="id"
        dataSource={c.relaciones}
        columns={[
          {
            title: 'Nombre',
            render: (_, r) => (
              <>
                <UserOutlined /> {r.persona}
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
            render: (_, r) => (
              <span className="acciones">
                {r.beneficiario && <Etiqueta tono="azul">Beneficiario final</Etiqueta>}
                {r.pep && <Etiqueta tono="violeta">{r.pep}</Etiqueta>}
              </span>
            ),
          },
          {
            title: 'Vigencia',
            render: (_, r) => `${fecha(r.desde)} a ${r.hasta ? fecha(r.hasta) : 'hoy'}`,
          },
          {
            title: 'Estado',
            render: (_, r) =>
              vigente(r) ? (
                <Etiqueta tono="verde">Vigente</Etiqueta>
              ) : (
                <Etiqueta>Terminada</Etiqueta>
              ),
          },
          ...(edita
            ? [
                {
                  title: 'Acciones',
                  render: (_: unknown, r: Relacion) =>
                    vigente(r) && (
                      <Button
                        type="link"
                        onClick={() => ejecutar('terminarRelacion', rol, c.id, r.id)}
                        aria-label={`Terminar la relación con ${r.persona}`}
                      >
                        Terminar
                      </Button>
                    ),
                },
              ]
            : []),
        ]}
      />
    </Panel>
  );
}

function Productos({ c, edita, alPedir }: { c: Cliente; edita: boolean; alPedir: () => void }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [abre, setAbre] = useState(false);
  const [comite, setComite] = useState<{ id: string; estado: 'Aprobada' | 'Negada' }>();
  const pedidos = e.cupos.filter((x) => x.clienteId === c.id);
  const contratos = e.contratos.filter((x) => x.clienteId === c.id);
  const decide = puede(e, rol, 'comercial:aprobar');
  const nuevos = e.productos.filter((p) => !c.productos.some((x) => x.productoId === p.id));
  return (
    <div className="rejilla">
      <Panel
        titulo="Productos"
        extra={
          <span className="con-ayuda">
            <small>Saldos de AS400 y Calypso (simulados)</small>
            <NotaApi con="as400" />
            {edita && c.estado === 'activo' && !!nuevos.length && (
              <Button onClick={() => setAbre(true)}>Abrir producto</Button>
            )}
          </span>
        }
      >
        <Tabla
          rowKey="numero"
          dataSource={c.productos}
          columns={[
            {
              title: 'Producto',
              render: (_, p) => (
                <>
                  {productoDe(e, p.productoId).nombre}
                  <br />
                  <small>{p.numero}</small>
                </>
              ),
            },
            {
              title: 'Saldo',
              align: 'right',
              render: (_, p) => <span className="cifra">{pesos(p.saldo)}</span>,
            },
            { title: 'Vence', render: (_, p) => (p.vence ? fecha(p.vence) : 'Sin vencimiento') },
            {
              title: 'Estado',
              render: (_, p) => (
                <Etiqueta tono={p.estado === 'Vigente' ? 'verde' : 'azul'}>{p.estado}</Etiqueta>
              ),
            },
          ]}
        />
      </Panel>
      <Panel titulo="Contratos" extra={<NotaApi con="autentic" />}>
        <Tabla<Contrato>
          rowKey="id"
          dataSource={contratos}
          columns={[
            {
              title: 'Contrato',
              render: (_, k) => (
                <>
                  {k.nombre}
                  <br />
                  <small>{productoDe(e, k.productoId).nombre}</small>
                </>
              ),
            },
            {
              title: 'Estado',
              render: (_, k) => (
                <Etiqueta tono={k.estado === 'Firmado' ? 'verde' : 'azul'}>{k.estado}</Etiqueta>
              ),
            },
            {
              title: 'Responsable',
              render: (_, k) => A.PASOS_CONTRATO.find((x) => x.estado === k.estado)!.responsable,
            },
            { title: 'Desde', render: (_, k) => fecha(k.fecha) },
            {
              title: 'Acciones',
              render: (_, k) => (
                <span className="acciones">
                  <VerContrato clienteId={c.id} tipo={k.nombre} />
                  {edita && c.estado === 'activo' && k.estado !== 'Firmado' && (
                    <Button
                      size="small"
                      aria-label={`Avanzar ${k.nombre}`}
                      onClick={() => ejecutar('avanzarContrato', rol, k.id)}
                    >
                      Avanzar
                    </Button>
                  )}
                </span>
              ),
            },
          ]}
        />
      </Panel>
      <Panel titulo="Operaciones" extra={<NotaApi con="calypso" />}>
        <Tabla<Operacion>
          rowKey="id"
          dataSource={e.operaciones.filter((x) => x.clienteId === c.id)}
          columns={[
            { title: 'Operación', dataIndex: 'id' },
            { title: 'Producto', render: (_, o) => productoDe(e, o.productoId).nombre },
            { title: 'Monto', align: 'right', render: (_, o) => <MontoOperacion o={o} /> },
            { title: 'Recibida', render: (_, o) => fechaHora(o.recibida) },
            { title: 'Estado', render: (_, o) => <EstadoOperacion o={o} /> },
          ]}
        />
      </Panel>
      <Panel titulo="Cotizaciones">
        <Tabla
          rowKey="id"
          dataSource={e.cotizaciones.filter((x) => x.clienteId === c.id)}
          columns={[
            { title: 'Cotización', dataIndex: 'id' },
            { title: 'Producto', render: (_, x) => productoDe(e, x.productoId).nombre },
            { title: 'Consultada', render: (_, x) => fechaHora(x.consultada) },
            {
              title: 'Resultado',
              render: (_, x) => (
                <>
                  <Etiqueta tono={x.resultado === 'Ganada' ? 'verde' : 'gris'}>
                    {x.resultado}
                  </Etiqueta>
                  {x.especial && <small> Precio especial, {x.especial.estado.toLowerCase()}</small>}
                </>
              ),
            },
          ]}
        />
      </Panel>
      <Panel
        titulo="Cupos"
        extra={
          <span className="con-ayuda">
            <NotaApi con="riesgos" />
            {edita && <Button onClick={alPedir}>Solicitar cupo</Button>}
          </span>
        }
      >
        <Tabla
          rowKey="producto"
          dataSource={c.cupos}
          columns={[
            { title: 'Cupo', dataIndex: 'producto' },
            {
              title: 'Aprobado',
              align: 'right',
              render: (_, q) => <span className="cifra">{millones(q.aprobado)}</span>,
            },
            {
              title: 'En uso',
              align: 'right',
              render: (_, q) => <span className="cifra">{millones(q.usado)}</span>,
            },
            { title: 'Vence', render: (_, q) => fecha(q.vence) },
          ]}
        />
        {!!pedidos.length && (
          <ul className="renglones">
            {pedidos.map((p) => (
              <li key={p.id}>
                <span className="renglones__texto">
                  <strong>
                    {p.id}, {p.producto}
                  </strong>
                  <small>
                    {millones(p.monto)}, enviada {fechaHora(p.creada)}
                    {p.acta && `. Acta ${p.acta}: ${p.comentario}`}
                  </small>
                </span>
                {decide && p.estado === 'En comité' && (
                  <span className="acciones">
                    <Button
                      size="small"
                      type="primary"
                      onClick={() => setComite({ id: p.id, estado: 'Aprobada' })}
                    >
                      Registrar aprobación
                    </Button>
                    <Button size="small" onClick={() => setComite({ id: p.id, estado: 'Negada' })}>
                      Registrar negación
                    </Button>
                  </span>
                )}
                <Etiqueta
                  tono={p.estado === 'Aprobada' ? 'verde' : p.estado === 'Negada' ? 'gris' : 'azul'}
                >
                  {p.estado}
                </Etiqueta>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <DialogoForma<{ productoId: string }>
        titulo="Abrir producto"
        boton="Iniciar apertura"
        abierto={abre}
        alCerrar={() => setAbre(false)}
        alGuardar={async (v) => {
          await ejecutar('abrirProducto', rol, c.id, v.productoId);
          message.success('Apertura iniciada. Los contratos quedaron en elaboración.');
        }}
      >
        <Campo nombre="productoId" etiqueta="Producto">
          <Selector options={nuevos.map((x) => ({ value: x.id, label: x.nombre }))} />
        </Campo>
      </DialogoForma>
      <DialogoForma<{ acta: string; comentario: string }>
        titulo={`Decisión del comité: ${comite?.estado.toLowerCase() ?? ''}`}
        boton="Registrar decisión"
        abierto={!!comite}
        alCerrar={() => setComite(undefined)}
        alGuardar={async (v) => {
          await ejecutar('decidirCupo', rol, comite!.id, comite!.estado, v.acta, v.comentario);
          message.success('Decisión registrada');
        }}
      >
        <Campo nombre="acta" etiqueta="Número de acta">
          <Input />
        </Campo>
        <Campo nombre="comentario" etiqueta="Motivo de la decisión">
          <Input.TextArea rows={2} />
        </Campo>
      </DialogoForma>
    </div>
  );
}

const Documentos = ({ c }: { c: Cliente }) => (
  <Panel
    titulo="Documentos"
    extra={
      <span className="con-ayuda">
        <small>Archivo en OnBase (simulado)</small>
        <NotaApi con="onbase" />
      </span>
    }
  >
    <Tabla
      rowKey="tipo"
      dataSource={c.documentos}
      columns={[
        {
          title: 'Documento',
          render: (_, d) => (
            <>
              {d.estado === 'aprobado' ? <FileDoneOutlined /> : <FileTextOutlined />} {d.tipo}
              <br />
              <small>{d.archivo}</small>
            </>
          ),
        },
        { title: 'Recibido', render: (_, d) => fecha(d.fecha) },
        {
          title: 'Estado',
          render: (_, d) => (
            <Etiqueta
              tono={d.estado === 'aprobado' ? 'verde' : d.estado === 'devuelto' ? 'ambar' : 'azul'}
            >
              {{ aprobado: 'Aprobado', cargado: 'Por revisar', devuelto: 'Devuelto' }[d.estado]}
            </Etiqueta>
          ),
        },
        {
          title: 'Acciones',
          render: (_, d) => (
            <VerDocumento
              cliente={c}
              tipo={d.tipo}
              archivo={d.archivo}
              propio={d.propio}
              cargado={d.fecha}
            />
          ),
        },
      ]}
    />
  </Panel>
);

function Interacciones({ c, alAgregar }: { c: Cliente; alAgregar: () => void }) {
  const l = useEstado().interacciones.filter((i) => i.clienteId === c.id);
  return (
    <Panel
      titulo="Interacciones"
      extra={
        <span className="con-ayuda">
          <NotaApi con="outlook" />
          <Button onClick={alAgregar}>Registrar interacción</Button>
        </span>
      }
    >
      {l.length ? (
        <ul className="renglones">
          {l.map((i) => (
            <li key={i.id}>
              <span className="renglones__texto">
                <strong>{i.asunto}</strong>
                {i.detalle}
                {i.compromiso && (
                  <>
                    <br />
                    Compromiso: {i.compromiso}
                  </>
                )}
                <br />
                <small>
                  {i.por}, {fechaHora(i.fecha)}
                </small>
              </span>
              <Etiqueta>{i.tipo}</Etiqueta>
            </li>
          ))}
        </ul>
      ) : (
        <p className="vacio">Registre la primera interacción con este cliente.</p>
      )}
    </Panel>
  );
}

function Casos({ c }: { c: Cliente }) {
  const e = useEstado();
  const ve = puede(e, useRol(), 'servicio');
  return (
    <Panel titulo="Casos y PQR">
      <Tabla
        rowKey="id"
        dataSource={e.casos.filter((x) => x.clienteId === c.id)}
        columns={[
          {
            title: 'Caso',
            render: (_, x) => (
              <>
                {ve ? <Link to={`/servicio/${x.id}`}>{x.asunto}</Link> : x.asunto}
                <br />
                <small>{x.id}</small>
              </>
            ),
          },
          { title: 'Tipo', dataIndex: 'tipo' },
          { title: 'Estado', dataIndex: 'estado' },
          { title: 'Tiempo', render: (_, x) => <IndicadorPlazo plazo={plazoCaso(x, e.ahora)} /> },
        ]}
      />
    </Panel>
  );
}
