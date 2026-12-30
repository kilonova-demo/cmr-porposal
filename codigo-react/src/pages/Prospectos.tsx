import {
  AppstoreOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  LoadingOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  StarFilled,
  UnorderedListOutlined,
  WarningFilled,
} from '@ant-design/icons';
import { Alert, Button, Checkbox, Drawer, Form, Input, InputNumber, Modal, Segmented } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ayuda, NotaApi } from '@/components/Ayuda';
import { useAvisos } from '@/hooks/useAvisos';
import { Avatar, Datos, Etiqueta, LineaDeTiempo, Panel, Tabla } from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { Selector } from '@/components/Selector';
import * as A from '@/domain/acciones';
import { CANALES, ETAPAS_OPORTUNIDAD, TOPE_PROSPECTOS } from '@/domain/datos';
import { aMs, DIA, fecha, fechaHora, llano, millones, plural } from '@/domain/formato';
import { oportunidades } from '@/domain/metas';
import { duplicados, productoDe, puede, usuarioDe } from '@/domain/reglas';
import type { EtapaOportunidad, Prospecto } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import { useVista } from '@/hooks/useVista';

const MOTIVOS = [
  'Mejor tasa en otra entidad',
  'El cliente aplazó la decisión',
  'No cumple los requisitos',
  'No respondió',
];
const SEGUNDA =
  'Es una primera revisión, solo con el nombre y el documento. La segunda validación se hace en la etapa Validación de la vinculación, cuando ya están los documentos, socios y representantes.';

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

/** Resultado de la primera validación. */
function EstadoListas({ p }: { p: Prospecto }) {
  if (!p.listas) return <Etiqueta>Listas sin validar</Etiqueta>;
  if (p.listas.estado === 'limpia')
    return (
      <Etiqueta tono="verde" icono={<CheckCircleFilled />}>
        Sin coincidencias
      </Etiqueta>
    );
  return p.listas.estado === 'pep' ? (
    <Etiqueta tono="violeta" icono={<StarFilled />}>
      PEP
    </Etiqueta>
  ) : (
    <Etiqueta tono="ambar" icono={<WarningFilled />}>
      Posible coincidencia
    </Etiqueta>
  );
}

const CONSULTAS = ['Listas restrictivas y cautelares', 'Personas expuestas políticamente (PEP)'];
/** Muestra la consulta mientras ocurre y deja el resultado en el prospecto. */
function ValidacionInicial({ id, alCerrar }: { id: string; alCerrar: () => void }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const [n, setN] = useState(0);
  const p = e.prospectos.find((x) => x.id === id)!;
  const lista = n > CONSULTAS.length;
  useEffect(() => {
    if (n > CONSULTAS.length) return;
    const t = setTimeout(async () => {
      if (n === CONSULTAS.length) await ejecutar('validarProspecto', rol, id);
      setN(n + 1);
    }, 1100);
    return () => clearTimeout(t);
  }, [n, id, rol]);
  const r = lista ? p.listas : undefined;
  const alerta = (i: number) =>
    !!r && ((i === 0 && r.estado === 'posible') || (i === 1 && r.estado === 'pep'));
  return (
    <Modal
      open
      title={lista ? 'Validación terminada' : 'Validando al prospecto'}
      onCancel={alCerrar}
      closable={lista}
      maskClosable={false}
      keyboard={lista}
      footer={
        <Button type="primary" disabled={!lista} onClick={alCerrar}>
          Continuar
        </Button>
      }
    >
      <div className="pagina" aria-live="polite">
        <div className="con-avatar">
          <Avatar nombre={p.nombre} />
          <span>
            <strong>{p.nombre}</strong>
            <br />
            <small>
              {p.tipoDoc} {p.documento}
              {p.contacto !== p.nombre && ` · contacto ${p.contacto}`}
            </small>
          </span>
        </div>
        <ul className="consulta">
          {CONSULTAS.map((x, i) => (
            <li
              key={x}
              className={`consulta__fila ${!lista && n === i ? 'consulta__fila--curso' : ''}`}
            >
              {n <= i ? (
                <LoadingOutlined />
              ) : alerta(i) ? (
                <WarningFilled className="consulta__alerta" />
              ) : (
                <CheckCircleFilled className="consulta__ok" />
              )}
              <span>{x}</span>
              <small>
                {n < i
                  ? 'En espera'
                  : n === i
                    ? 'Consultando'
                    : alerta(i)
                      ? 'Por revisar'
                      : 'Consultada'}
              </small>
            </li>
          ))}
        </ul>
        {r && (
          <Alert
            showIcon
            type={r.estado === 'limpia' ? 'success' : 'warning'}
            message={
              {
                limpia: 'No encontramos coincidencias',
                posible: `Posible coincidencia: ${r.persona}`,
                pep: `Persona expuesta políticamente: ${r.persona}`,
              }[r.estado]
            }
            description={
              r.estado === 'limpia'
                ? undefined
                : `${r.detalle}. Queda con medidas intensificadas y Cumplimiento la revisa en la vinculación.`
            }
          />
        )}
        <div className="con-ayuda">
          <small>Primera validación. Habrá una segunda con los documentos.</small>
          <Ayuda dice="Cuándo se hace la segunda validación" texto={SEGUNDA} />
          <NotaApi con="listas" />
        </div>
      </div>
    </Modal>
  );
}

type Nuevo = Omit<
  Prospecto,
  'id' | 'etapa' | 'probabilidad' | 'responsable' | 'entidad' | 'listas' | 'perdida'
>;
export function Prospectos() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const navegar = useNavigate();
  const { message } = useAvisos();
  const [nuevo, setNuevo] = useState(false);
  const [valida, setValida] = useState<string>();
  const [convierte, setConvierte] = useState<string>();
  const [destino, setDestino] = useState<string>();
  const [elegido, elegir] = useVista('oportunidad', '');
  const [forma, setForma] = useState<'tablero' | 'lista'>('tablero');
  const [q, setQ] = useState('');
  const [producto, setProducto] = useState<string>();
  const [responsable, setResponsable] = useState<string>();
  const [cierre, setCierre] = useState<number>();
  const [marcados, setMarcados] = useState<string[]>([]);
  const [descarta, setDescarta] = useState<string[]>([]);
  const [agenda, setAgenda] = useState<string>();
  const crea = puede(e, rol, 'comercial:crear');
  const edita = puede(e, rol, 'comercial:editar');
  const yo = usuarioDe(e, rol).nombre;
  const todos = oportunidades(e, rol);
  const abiertos = todos.filter(
    (x) =>
      (!producto || x.productoId === producto) &&
      (!responsable || x.responsable === responsable) &&
      (!cierre || aMs(x.fechaEsperada) - e.ahora <= cierre * DIA) &&
      llano(`${x.nombre} ${x.documento} ${x.contacto}`).includes(llano(q.trim())),
  );
  const perdidas = e.prospectos.filter(
    (x) => x.perdida && (rol !== 'comercial' || x.responsable === yo),
  );
  // Solo cuentan los que siguen a la vista: un filtro no deja nada marcado por detrás
  const sel = marcados.filter((id) => abiertos.some((x) => x.id === id));
  const o = todos.find((x) => x.id === elegido);
  const personas = [...new Set(todos.map((x) => x.responsable))];
  const gestores = [
    usuarioDe(e, 'comercial').nombre,
    ...e.equipo.filter((x) => x.rol === 'comercial').map((x) => x.nombre),
  ];
  const mover = async (ids: string[], etapa: EtapaOportunidad) => {
    await ejecutar('moverProspectos', rol, ids, etapa);
    if (ids.length > 1) {
      message.success(`${ids.length} prospectos pasaron a ${etapa}`);
      setMarcados([]);
    }
  };
  const marcar = (ids: string[], si: boolean) =>
    setMarcados(si ? [...new Set([...sel, ...ids])] : sel.filter((id) => !ids.includes(id)));
  const p = e.prospectos.find((x) => x.id === convierte);
  const dup = p ? duplicados(e, p.documento, p.nombre) : [];
  const repetido = dup.some((d) => d.motivo === 'Mismo documento');
  const libres = A.cabenEn(e, yo);
  const accion = (x: Prospecto) => {
    if (!edita) return null;
    const i = ETAPAS_OPORTUNIDAD.indexOf(x.etapa);
    return i < 3 ? (
      <Button
        size="small"
        onClick={() => mover([x.id], ETAPAS_OPORTUNIDAD[i + 1])}
        aria-label={`Avanzar ${x.nombre} a ${ETAPAS_OPORTUNIDAD[i + 1]}`}
      >
        Avanzar
      </Button>
    ) : (
      <Button size="small" type="primary" onClick={() => setConvierte(x.id)}>
        Convertir en cliente
      </Button>
    );
  };
  return (
    <>
      <div className="panel__cabeza">
        <p className="suave">
          {plural(abiertos.length, 'prospecto', 'prospectos')} por{' '}
          {millones(abiertos.reduce((s, x) => s + x.valor, 0))}.
          {rol === 'comercial' && ` Puede llevar hasta ${TOPE_PROSPECTOS} a la vez.`}
        </p>
        {crea && (
          <Button type="primary" disabled={!libres} onClick={() => setNuevo(true)}>
            Registrar prospecto
          </Button>
        )}
      </div>
      <div className="filtros">
        <Input
          className="filtros__buscar"
          prefix={<SearchOutlined />}
          placeholder="Nombre, documento o contacto"
          aria-label="Buscar prospecto"
          value={q}
          onChange={(x) => setQ(x.target.value)}
          allowClear
        />
        <Selector
          className="filtros__lista"
          allowClear
          placeholder="Todos los productos"
          aria-label="Filtrar por producto"
          value={producto}
          onChange={setProducto}
          options={e.productos.map((x) => ({ value: x.id, label: x.nombre }))}
        />
        {personas.length > 1 && (
          <Selector
            className="filtros__lista"
            allowClear
            placeholder="Todo el equipo"
            aria-label="Filtrar por responsable"
            value={responsable}
            onChange={setResponsable}
            options={listaDe(personas)}
          />
        )}
        <Selector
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
        <Segmented
          className="filtros__final"
          aria-label="Forma de ver"
          value={forma}
          onChange={setForma}
          options={[
            { value: 'tablero', label: 'Tablero', icon: <AppstoreOutlined /> },
            { value: 'lista', label: 'Lista', icon: <UnorderedListOutlined /> },
          ]}
        />
      </div>

      {!!sel.length && edita && (
        <div className="grupal" role="region" aria-label="Acciones para los prospectos marcados">
          <strong role="status">{plural(sel.length, 'marcado', 'marcados')}</strong>
          <Selector
            className="grupal__lista"
            placeholder="Mover a"
            aria-label="Mover los marcados a"
            value={null}
            onChange={(x: EtapaOportunidad | null) => x && mover(sel, x)}
            options={ETAPAS_OPORTUNIDAD.map((value) => ({ value, label: value }))}
          />
          <Selector
            className="grupal__lista"
            placeholder="Asignar a"
            aria-label="Asignar los marcados a"
            value={null}
            onChange={async (x: string | null) => {
              if (!x) return;
              const n = await ejecutar('reasignarProspectos', rol, sel, x);
              setMarcados([]);
              if (n < sel.length)
                message.warning(
                  `Pasaron ${n} de ${sel.length} a ${x}. No puede superar ${TOPE_PROSPECTOS} prospectos o ya eran suyos.`,
                );
              else message.success(`${plural(n, 'prospecto pasó', 'prospectos pasaron')} a ${x}`);
            }}
            options={gestores.map((value) => ({
              value,
              label: `${value}, ${TOPE_PROSPECTOS - A.cabenEn(e, value)} de ${TOPE_PROSPECTOS}`,
            }))}
          />
          <Button danger onClick={() => setDescarta(sel)}>
            Descartar
          </Button>
          <Button type="text" onClick={() => setMarcados([])}>
            Quitar marcas
          </Button>
        </div>
      )}

      {forma === 'lista' ? (
        <Panel>
          <Tabla<Prospecto>
            rowKey="id"
            dataSource={abiertos}
            pagination={{
              defaultPageSize: 10,
              pageSizeOptions: [10, 25, 50],
              showSizeChanger: true,
            }}
            rowSelection={
              edita
                ? { selectedRowKeys: sel, onChange: (k) => setMarcados(k as string[]) }
                : undefined
            }
            columns={[
              {
                title: 'Prospecto',
                sorter: (a, b) => a.nombre.localeCompare(b.nombre),
                render: (_, x) => (
                  <>
                    <button type="button" className="embudo__nombre" onClick={() => elegir(x.id)}>
                      {x.nombre}
                    </button>
                    <small>{x.contacto}</small>
                  </>
                ),
              },
              { title: 'Etapa', render: (_, x) => <Etiqueta tono="azul">{x.etapa}</Etiqueta> },
              { title: 'Listas', render: (_, x) => <EstadoListas p={x} /> },
              {
                title: 'Valor',
                align: 'right',
                sorter: (a, b) => a.valor - b.valor,
                render: (_, x) => <span className="cifra">{millones(x.valor)}</span>,
              },
              {
                title: 'Próxima actividad',
                render: (_, x) =>
                  x.proxima ? (
                    <>
                      {x.proxima.texto}
                      <br />
                      <small>{fecha(x.proxima.fecha)}</small>
                    </>
                  ) : (
                    <span className="suave">Sin actividad</span>
                  ),
              },
              { title: 'Responsable', dataIndex: 'responsable' },
              { title: 'Acciones', render: (_, x) => accion(x) },
            ]}
          />
        </Panel>
      ) : (
        <div className="embudo">
          {ETAPAS_OPORTUNIDAD.map((etapa) => {
            const l = abiertos.filter((x) => x.etapa === etapa);
            const ids = l.map((x) => x.id);
            const suyos = ids.filter((id) => sel.includes(id)).length;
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
                  const id = ev.dataTransfer.getData('text');
                  if (edita && todos.some((x) => x.id === id))
                    mover(sel.includes(id) ? sel : [id], etapa);
                }}
              >
                <div className="embudo__cabeza">
                  {edita && !!l.length && (
                    <Checkbox
                      checked={suyos === l.length}
                      indeterminate={!!suyos && suyos < l.length}
                      aria-label={`Marcar todos los de ${etapa}`}
                      onChange={(ev) => marcar(ids, ev.target.checked)}
                    />
                  )}
                  <h3>{etapa}</h3>
                  <small>
                    {l.length} · {millones(l.reduce((s, x) => s + x.valor, 0))}
                  </small>
                </div>
                <div className="embudo__fichas">
                  {l.map((x) => (
                    <article
                      className={`embudo__ficha ${sel.includes(x.id) ? 'embudo__ficha--marcada' : ''}`}
                      key={x.id}
                      draggable={edita}
                      onDragStart={(ev) => ev.dataTransfer.setData('text', x.id)}
                    >
                      <div className="con-avatar">
                        <Avatar nombre={x.nombre} />
                        <div className="embudo__quien">
                          <button
                            type="button"
                            className="embudo__nombre"
                            onClick={() => elegir(x.id)}
                          >
                            {x.nombre}
                          </button>
                          <small>{x.responsable}</small>
                        </div>
                        {edita && (
                          <Checkbox
                            checked={sel.includes(x.id)}
                            aria-label={`Marcar ${x.nombre}`}
                            onChange={(ev) => marcar([x.id], ev.target.checked)}
                          />
                        )}
                      </div>
                      <div className="embudo__cifras">
                        <Aro valor={x.probabilidad} />
                        <strong className="cifra">{millones(x.valor)}</strong>
                      </div>
                      <small>
                        <CalendarOutlined />{' '}
                        {x.proxima
                          ? `${x.proxima.texto}, ${fecha(x.proxima.fecha)}`
                          : 'Sin próxima actividad'}
                      </small>
                      {(x.medidas || x.listas?.estado !== 'limpia') && (
                        <span className="acciones">
                          {x.listas?.estado !== 'limpia' && <EstadoListas p={x} />}
                          {x.medidas && (
                            <Etiqueta tono="violeta" icono={<SafetyCertificateOutlined />}>
                              Medidas intensificadas
                            </Etiqueta>
                          )}
                        </span>
                      )}
                      {accion(x)}
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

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
                {edita && (
                  <Button
                    size="small"
                    onClick={() => ejecutar('reabrirProspecto', rol, x.id)}
                    aria-label={`Reabrir ${x.nombre}`}
                  >
                    Reabrir
                  </Button>
                )}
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
          o &&
          edita && (
            <div className="acciones">
              <Button onClick={() => setAgenda(o.id)}>Agendar actividad</Button>
              <Button danger onClick={() => setDescarta([o.id])}>
                Descartar
              </Button>
            </div>
          )
        }
      >
        {o && (
          <div className="pagina">
            <div className="consulta__fila">
              <EstadoListas p={o} />
              <Ayuda dice="Cuándo se hace la segunda validación" texto={SEGUNDA} />
              <NotaApi con="listas" />
              {edita && (
                <Button size="small" onClick={() => setValida(o.id)}>
                  Validar de nuevo
                </Button>
              )}
            </div>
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
                ['Contacto comercial', o.autoriza ? 'Autorizado' : 'Sin autorización'],
                ['Listas consultadas', o.listas && fechaHora(o.listas.fecha)],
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
        titulo={
          descarta.length > 1 ? `Descartar ${descarta.length} prospectos` : 'Descartar prospecto'
        }
        boton="Descartar"
        peligro
        abierto={!!descarta.length}
        alCerrar={() => setDescarta([])}
        alGuardar={async (v) => {
          await ejecutar('perderProspectos', rol, descarta, v.motivo);
          setMarcados([]);
          elegir('');
          message.success('Quedan en «Negocios perdidos». Puede reabrirlos.');
        }}
      >
        <Form.Item name="motivo" label="Motivo" rules={REQ}>
          <Selector options={listaDe(MOTIVOS)} />
        </Form.Item>
      </DialogoForma>
      <DialogoForma<{ texto: string; fecha: string }>
        titulo="Agendar actividad"
        boton="Agendar"
        abierto={!!agenda}
        alCerrar={() => setAgenda(undefined)}
        alGuardar={async (v) => {
          await ejecutar('agendarActividad', rol, agenda!, v);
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
        onOk={async () => {
          const id = await ejecutar('convertir', rol, p!.id);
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
            <Alert
              type={!dup.length ? 'success' : repetido ? 'error' : 'warning'}
              showIcon
              message={
                dup.length
                  ? `${dup[0].motivo}: ${dup[0].cliente.nombre}`
                  : 'No hay otro cliente con este documento ni con un nombre parecido.'
              }
              description={
                dup.length
                  ? repetido
                    ? 'Use la ficha que ya existe.'
                    : 'Confirme que no es el mismo cliente.'
                  : undefined
              }
            />
          </div>
        )}
      </Modal>
      <DialogoForma<Nuevo>
        titulo="Registrar prospecto"
        boton="Registrar y validar"
        abierto={nuevo}
        alCerrar={() => setNuevo(false)}
        inicial={{
          tipo: 'juridica',
          canal: 'Referido',
          productoId: 'cdt',
          medidas: false,
          autoriza: false,
        }}
        alGuardar={async (v) =>
          setValida(
            await ejecutar('crearProspecto', rol, {
              ...v,
              tipoDoc: v.tipo === 'juridica' ? 'NIT' : 'CC',
              contacto: v.contacto || v.nombre,
              sector: v.tipo === 'juridica' ? 'Por definir' : 'Personas',
              fechaEsperada: '2027-03-31',
            }),
          )
        }
      >
        <Form.Item name="tipo" label="Tipo de cliente" rules={REQ}>
          <Selector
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
        <p className="con-ayuda formato-nota">
          <small>Al registrar, consultamos listas y PEP con estos datos.</small>
          <Ayuda dice="Cuándo se hace la segunda validación" texto={SEGUNDA} />
          <NotaApi con="listas" />
        </p>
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
          <Selector options={listaDe(CANALES)} />
        </Form.Item>
        <Form.Item name="productoId" label="Producto de interés" rules={REQ}>
          <Selector options={e.productos.map((x) => ({ value: x.id, label: x.nombre }))} />
        </Form.Item>
        <Form.Item name="valor" label="Valor estimado en pesos" rules={REQ}>
          <InputNumber min={1} />
        </Form.Item>
        <Form.Item name="proposito" label="Propósito de la relación" rules={REQ}>
          <Input.TextArea rows={2} />
        </Form.Item>
        <Form.Item name="autoriza" valuePropName="checked">
          <Checkbox>Autoriza el contacto comercial y las campañas</Checkbox>
        </Form.Item>
        <Form.Item name="medidas" valuePropName="checked">
          <Checkbox>Requiere medidas intensificadas</Checkbox>
        </Form.Item>
      </DialogoForma>
      {valida && (
        <ValidacionInicial key={valida} id={valida} alCerrar={() => setValida(undefined)} />
      )}
    </>
  );
}
