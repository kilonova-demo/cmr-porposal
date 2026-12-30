import { ArrowRightOutlined } from '@ant-design/icons';
import { Alert, Button, Drawer, Form, Input } from 'antd';
import { useState } from 'react';
import { NotaApi } from '@/components/Ayuda';
import { useAvisos } from '@/hooks/useAvisos';
import {
  Barras,
  Datos,
  Etiqueta,
  LineaDeTiempo,
  Panel,
  Tabla,
  type Tono,
} from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { Selector } from '@/components/Selector';
import * as A from '@/domain/acciones';
import { fechaHora, plural } from '@/domain/formato';
import { audiencia, nombreRol, productoDe, puede, resultados } from '@/domain/reglas';
import type { Campana, Destinatario, Rol } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import { useVista } from '@/hooks/useVista';

const TONO: Record<Campana['estado'], Tono> = {
  Borrador: 'gris',
  'Por aprobar': 'azul',
  Devuelta: 'gris',
  Aprobada: 'violeta',
  Enviada: 'verde',
};
const ROLES: Rol[] = ['comercial', 'cumplimiento', 'gerencia', 'servicio', 'admin'];

export function Campanas() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [abierta, abrir] = useVista('campana', '');
  const [forma, setForma] = useState<Campana | 'nueva'>();
  const [decide, setDecide] = useState<'Aprobada' | 'Devuelta'>();
  const [envia, setEnvia] = useState(false);
  const crea = puede(e, rol, 'comercial:crear');
  const lista = e.campanas.filter(
    (c) => [...c.gestiona, c.aprueba, ...c.consulta].includes(rol) || rol === 'admin',
  );
  const c = lista.find((x) => x.id === abierta);
  const ver = (id: string) => abrir(id);
  const gestiona = !!c && c.gestiona.includes(rol) && puede(e, rol, 'comercial:editar');
  const aprueba = !!c && c.aprueba === rol && puede(e, rol, 'comercial:aprobar');
  const llega = c && audiencia(e, c);
  const r = c && resultados(e, c);
  const pct = (n: number, t: number) => (t ? `${n} (${Math.round((n / t) * 100)} %)` : '0');
  const porMover = c
    ? c.destinatarios.filter(
        (d) =>
          d.tipo === 'prospecto' &&
          d.estado === 'Respondió' &&
          e.prospectos.some((p) => p.id === d.id && p.etapa === 'Identificado' && !p.perdida),
      ).length
    : 0;
  const segmento = (x: Campana) =>
    [
      x.publico,
      x.sector,
      x.productoId && productoDe(e, x.productoId).nombre,
      x.riesgo && `riesgo ${x.riesgo.toLowerCase()}`,
      x.grupoId && e.grupo.find((g) => g.id === x.grupoId)?.nombre,
    ]
      .filter(Boolean)
      .join(' · ');
  /** Solo se pueden elegir roles que ya tienen ese permiso en Administración. */
  const conPermiso = (p: 'comercial' | 'comercial:editar' | 'comercial:aprobar') =>
    ROLES.filter((x) => puede(e, x, p)).map((value) => ({ value, label: nombreRol(e, value) }));
  const sectores = [...new Set([...e.clientes, ...e.prospectos].map((x) => x.sector))].sort();
  return (
    <Panel
      titulo="Campañas"
      extra={
        crea && (
          <Button type="primary" onClick={() => setForma('nueva')}>
            Crear campaña
          </Button>
        )
      }
    >
      <Tabla<Campana>
        rowKey="id"
        dataSource={lista}
        columns={[
          {
            title: 'Campaña',
            render: (_, x) => (
              <>
                <button type="button" className="embudo__nombre" onClick={() => ver(x.id)}>
                  {x.nombre}
                </button>
                <small>{segmento(x)}</small>
              </>
            ),
          },
          {
            title: 'Roles',
            render: (_, x) => (
              <>
                {x.gestiona.map((y) => nombreRol(e, y)).join(', ')}
                <br />
                <small>Aprueba {nombreRol(e, x.aprueba)}</small>
              </>
            ),
          },
          {
            title: 'Estado',
            render: (_, x) => <Etiqueta tono={TONO[x.estado]}>{x.estado}</Etiqueta>,
          },
          { title: 'Enviados', align: 'right', render: (_, x) => resultados(e, x).enviados },
          { title: 'Respondieron', align: 'right', render: (_, x) => resultados(e, x).respuestas },
          { title: 'Prospectos', align: 'right', render: (_, x) => resultados(e, x).prospectos },
          { title: 'Clientes', align: 'right', render: (_, x) => resultados(e, x).clientes },
        ]}
      />
      <Drawer
        title={c?.nombre}
        open={!!c}
        onClose={() => abrir('')}
        width={620}
        footer={
          c && (
            <div className="acciones">
              {gestiona && ['Borrador', 'Devuelta'].includes(c.estado) && (
                <>
                  <Button
                    type="primary"
                    onClick={async () => {
                      await ejecutar('pedirAprobacionCampana', rol, c.id);
                      message.success(`Enviada a aprobación de ${nombreRol(e, c.aprueba)}`);
                    }}
                  >
                    Enviar a aprobación
                  </Button>
                  <Button onClick={() => setForma(c)}>Editar</Button>
                </>
              )}
              {aprueba && c.estado === 'Por aprobar' && (
                <>
                  <Button type="primary" onClick={() => setDecide('Aprobada')}>
                    Aprobar
                  </Button>
                  <Button onClick={() => setDecide('Devuelta')}>Devolver</Button>
                </>
              )}
              {gestiona && c.estado === 'Aprobada' && (
                <Button
                  type="primary"
                  disabled={!llega!.dentro.length}
                  onClick={() => setEnvia(true)}
                >
                  Enviar campaña
                </Button>
              )}
              {gestiona && c.estado === 'Enviada' && !!porMover && (
                <Button
                  type="primary"
                  icon={<ArrowRightOutlined />}
                  onClick={async () => {
                    const n = await ejecutar('llevarRespuestas', rol, c.id);
                    message.success(
                      `${plural(n, 'prospecto pasó', 'prospectos pasaron')} a Contactado`,
                    );
                  }}
                >
                  Llevar {porMover} a Contactado
                </Button>
              )}
            </div>
          )
        }
      >
        {c && (
          <div className="pagina">
            <span className="con-ayuda">
              <Etiqueta tono={TONO[c.estado]}>{c.estado}</Etiqueta>
              {c.enviada && <small>{fechaHora(c.enviada)}</small>}
              <NotaApi con="mensajeria" />
            </span>
            {c.comentario && (
              <Alert type="info" showIcon message={`${nombreRol(e, c.aprueba)}: ${c.comentario}`} />
            )}
            {c.estado === 'Por aprobar' && !aprueba && (
              <Alert
                type="info"
                showIcon
                message={`Espera la aprobación de ${nombreRol(e, c.aprueba)}.`}
              />
            )}
            <Datos
              campos={[
                ['Objetivo', c.objetivo],
                ['Segmento', segmento(c)],
                ['Canal', c.canal],
                ['Mensaje', c.mensaje],
                ['Gestiona', c.gestiona.map((x) => nombreRol(e, x)).join(', ')],
                ['Aprueba', nombreRol(e, c.aprueba)],
                ['Consulta', c.consulta.map((x) => nombreRol(e, x)).join(', ') || 'Nadie más'],
                ['Creada por', c.por],
              ]}
            />
            {c.estado === 'Enviada' ? (
              <>
                <h3>Resultados</h3>
                <Barras
                  dice="Resultados de la campaña"
                  max={r!.enviados}
                  barras={[
                    { nombre: 'Enviados', valor: r!.enviados, texto: `${r!.enviados}` },
                    {
                      nombre: 'Abrieron',
                      valor: r!.aperturas,
                      texto: pct(r!.aperturas, r!.enviados),
                    },
                    {
                      nombre: 'Respondieron',
                      valor: r!.respuestas,
                      texto: pct(r!.respuestas, r!.enviados),
                    },
                    {
                      nombre: 'Prospectos en gestión',
                      valor: r!.prospectos,
                      texto: pct(r!.prospectos, r!.enviados),
                    },
                    {
                      nombre: 'Clientes nuevos',
                      valor: r!.clientes,
                      texto: pct(r!.clientes, r!.enviados),
                    },
                  ]}
                />
                <small>
                  {plural(c.excluidos, 'contacto quedó', 'contactos quedaron')} por fuera por falta
                  de autorización.
                </small>
                {!!c.destinatarios.length && (
                  <Tabla<Destinatario>
                    rowKey="id"
                    scroll={undefined}
                    pagination={{ pageSize: 6, hideOnSinglePage: true, size: 'small' }}
                    dataSource={c.destinatarios}
                    columns={[
                      { title: 'Destinatario', dataIndex: 'nombre' },
                      {
                        title: 'Estado',
                        render: (_, d) => (
                          <Etiqueta tono={d.estado === 'Respondió' ? 'verde' : 'gris'}>
                            {d.estado}
                          </Etiqueta>
                        ),
                      },
                    ]}
                  />
                )}
              </>
            ) : (
              <Alert
                type={llega!.dentro.length ? 'success' : 'warning'}
                showIcon
                message={`Llega a ${plural(llega!.dentro.length, 'contacto', 'contactos')}`}
                description={
                  llega!.fuera.length
                    ? `${plural(llega!.fuera.length, 'queda', 'quedan')} por fuera por falta de autorización: ${llega!.fuera.slice(0, 4).join(', ')}${llega!.fuera.length > 4 ? ' y otros' : ''}.`
                    : 'Todos autorizaron el contacto comercial.'
                }
              />
            )}
            <h3>Historial</h3>
            <LineaDeTiempo eventos={e.auditoria.filter((x) => x.objeto === c.nombre)} />
          </div>
        )}
      </Drawer>

      <DialogoForma<A.DatosCampana>
        titulo={forma === 'nueva' ? 'Crear campaña' : 'Editar campaña'}
        boton={forma === 'nueva' ? 'Crear campaña' : 'Guardar'}
        abierto={!!forma}
        alCerrar={() => setForma(undefined)}
        inicial={
          forma && forma !== 'nueva'
            ? forma
            : {
                canal: 'Correo',
                publico: 'Prospectos',
                gestiona: ['comercial'],
                aprueba: 'gerencia',
                consulta: [],
              }
        }
        alGuardar={async (v) => {
          const id = await ejecutar(
            'guardarCampana',
            rol,
            v,
            forma === 'nueva' ? undefined : (forma as Campana).id,
          );
          message.success('Campaña guardada. Falta enviarla a aprobación.');
          ver(id);
        }}
      >
        <Form.Item name="nombre" label="Nombre" rules={REQ}>
          <Input maxLength={60} />
        </Form.Item>
        <Form.Item name="objetivo" label="Objetivo" rules={REQ}>
          <Input />
        </Form.Item>
        <h3 className="forma__titulo">A quién llega</h3>
        <div className="forma__par">
          <Form.Item name="publico" label="Público" rules={REQ}>
            <Selector options={listaDe(['Prospectos', 'Clientes', 'Clientes y prospectos'])} />
          </Form.Item>
          <Form.Item name="canal" label="Canal" rules={REQ}>
            <Selector options={listaDe(['Correo', 'WhatsApp Business', 'SMS'])} />
          </Form.Item>
          <Form.Item name="sector" label="Sector">
            <Selector allowClear placeholder="Todos" options={listaDe(sectores)} />
          </Form.Item>
          <Form.Item name="productoId" label="Producto">
            <Selector
              allowClear
              placeholder="Todos"
              options={e.productos.map((x) => ({ value: x.id, label: x.nombre }))}
            />
          </Form.Item>
          <Form.Item name="riesgo" label="Riesgo, solo clientes">
            <Selector allowClear placeholder="Todos" options={listaDe(['Bajo', 'Medio', 'Alto'])} />
          </Form.Item>
          <Form.Item name="grupoId" label="Grupo, solo clientes">
            <Selector
              allowClear
              placeholder="Todos"
              options={e.grupo
                .filter((g) => g.tipo === 'Grupo')
                .map((g) => ({ value: g.id, label: g.nombre }))}
            />
          </Form.Item>
        </div>
        <Form.Item name="mensaje" label="Mensaje" rules={REQ}>
          <Input.TextArea rows={3} maxLength={300} showCount />
        </Form.Item>
        <h3 className="forma__titulo">Roles de la campaña</h3>
        <p className="suave">Aparecen los roles que tienen el permiso en Administración.</p>
        <Form.Item name="gestiona" label="Gestiona: edita, envía y hace seguimiento" rules={REQ}>
          <Selector mode="multiple" options={conPermiso('comercial:editar')} />
        </Form.Item>
        <Form.Item name="aprueba" label="Aprueba antes de enviar" rules={REQ}>
          <Selector options={conPermiso('comercial:aprobar')} />
        </Form.Item>
        <Form.Item name="consulta" label="Solo consulta los resultados">
          <Selector mode="multiple" options={conPermiso('comercial')} />
        </Form.Item>
      </DialogoForma>
      <DialogoForma<{ comentario: string }>
        titulo={decide === 'Aprobada' ? 'Aprobar la campaña' : 'Devolver la campaña'}
        boton={decide === 'Aprobada' ? 'Aprobar' : 'Devolver'}
        abierto={!!decide}
        alCerrar={() => setDecide(undefined)}
        alGuardar={async (v) => {
          await ejecutar('decidirCampana', rol, c!.id, decide!, v.comentario);
          message.success(`Campaña ${decide!.toLowerCase()}`);
        }}
      >
        <Form.Item name="comentario" label="Comentario" rules={REQ}>
          <Input.TextArea rows={2} />
        </Form.Item>
      </DialogoForma>
      <DialogoForma<object>
        titulo={`Enviar «${c?.nombre ?? ''}»`}
        boton="Enviar"
        abierto={envia}
        alCerrar={() => setEnvia(false)}
        alGuardar={async () => {
          await ejecutar('enviarCampana', rol, c!.id);
          message.success('Campaña enviada. Es una simulación: no sale ningún mensaje.');
        }}
      >
        <p>
          Llega a {plural(llega?.dentro.length ?? 0, 'contacto', 'contactos')} por{' '}
          {c?.canal ?? 'correo'}. {llega?.fuera.length ?? 0} quedan por fuera porque no autorizaron
          el contacto comercial.
        </p>
      </DialogoForma>
    </Panel>
  );
}
