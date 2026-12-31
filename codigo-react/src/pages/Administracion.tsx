import { CheckCircleFilled, DownloadOutlined, WarningFilled } from '@ant-design/icons';
import { Button, Form, Input, InputNumber, Tabs } from 'antd';
import { enPantalla } from '@/i18n/idioma';
import { useAvisos } from '@/hooks/useAvisos';
import { useState } from 'react';
import { NotaApi } from '@/components/Ayuda';
import { Etiqueta, Pagina, Panel, Tabla } from '@/components/comunes';
import { DialogoForma, REQ } from '@/components/DialogoForma';
import { fechaHora, llano } from '@/domain/formato';
import { conUnidad } from '@/domain/metas';
import { NOMBRE_ACTOR, puede } from '@/domain/reglas';
import type { Evento, Integracion, Meta } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import { ApiEventos } from './ApiEventos';
import { Roles, Usuarios } from './Roles';
import { descargarCsv } from '@/services/descargar';
import { useVista } from '@/hooks/useVista';

export function Administracion() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [vista, setVista] = useVista('ver', 'usuarios');
  const [q, setQ] = useState('');
  const [meta, setMeta] = useState<Meta>();
  const escala = meta?.unidad === 'pesos' ? 1e6 : 1;
  const edita = puede(e, rol, 'administracion:editar');
  return (
    <Pagina titulo="Administración" subtitulo="Usuarios, roles, metas, auditoría e integraciones.">
      <Tabs
        activeKey={vista}
        onChange={setVista}
        items={[
          { key: 'usuarios', label: 'Usuarios', children: <Usuarios /> },
          { key: 'permisos', label: 'Roles y permisos', children: <Roles /> },
          {
            key: 'metas',
            label: 'Metas',
            children: (
              <Panel
                titulo="Metas por perfil"
                extra={<small>Usted define el valor. El avance lo calcula el CRM</small>}
              >
                <Tabla<Meta>
                  rowKey="id"
                  dataSource={e.metas}
                  columns={[
                    { title: 'Perfil', render: (_, m) => NOMBRE_ACTOR[m.rol] },
                    { title: 'Indicador', dataIndex: 'nombre' },
                    {
                      title: 'Valor',
                      render: (_, m) =>
                        `${m.maximo ? 'Máximo' : 'Mínimo'} ${conUnidad(m, m.objetivo)}`,
                    },
                    {
                      title: 'Acciones',
                      render: (_, m) => (
                        <Button
                          type="link"
                          disabled={!edita}
                          onClick={() => setMeta(m)}
                          aria-label={`Cambiar ${m.nombre}`}
                        >
                          Cambiar
                        </Button>
                      ),
                    },
                  ]}
                />
              </Panel>
            ),
          },
          {
            key: 'auditoria',
            label: 'Auditoría',
            children: (
              <Panel
                titulo="Auditoría"
                extra={
                  <span className="con-ayuda">
                    <Button
                      icon={<DownloadOutlined />}
                      onClick={() =>
                        descargarCsv('auditoria.csv', [
                          ['N.º', 'Fecha', 'Quién', 'Acción', 'Objeto', 'Detalle', 'Huella'],
                          ...e.auditoria.map((x) => [
                            x.n,
                            new Date(x.fecha).toISOString(),
                            x.por,
                            x.accion,
                            x.objeto,
                            x.detalle ?? '',
                            x.huella,
                          ]),
                        ])
                      }
                    >
                      Exportar (CSV)
                    </Button>
                    <Input.Search
                      className="filtros__buscar"
                      placeholder="Persona, acción o cliente"
                      aria-label="Buscar en la auditoría"
                      allowClear
                      value={q}
                      onChange={(x) => setQ(x.target.value)}
                    />
                  </span>
                }
              >
                <p className="suave">
                  No se puede editar ni borrar. Cada registro guarda la huella del anterior.
                </p>
                <br />
                <Tabla<Evento>
                  rowKey="n"
                  pagination={{ pageSize: 12, hideOnSinglePage: true }}
                  dataSource={e.auditoria.filter((x) =>
                    llano(
                      [x.por, x.accion, x.objeto, x.detalle].map(enPantalla).join(' '),
                    ).includes(llano(q)),
                  )}
                  columns={[
                    { title: 'N.º', dataIndex: 'n' },
                    { title: 'Fecha', render: (_, x) => fechaHora(x.fecha) },
                    { title: 'Quién', dataIndex: 'por' },
                    {
                      title: 'Qué hizo',
                      render: (_, x) => (
                        <>
                          {x.accion}: {x.objeto}
                          <br />
                          <small>{x.detalle}</small>
                        </>
                      ),
                    },
                    { title: 'Huella', render: (_, x) => <code>{x.huella}</code> },
                  ]}
                />
              </Panel>
            ),
          },
          {
            key: 'integraciones',
            label: 'Integraciones',
            children: (
              <Panel
                titulo="Integraciones"
                extra={<small>Todas son simuladas en esta maqueta</small>}
              >
                <Tabla<Integracion>
                  rowKey="id"
                  dataSource={e.integraciones}
                  columns={[
                    {
                      title: 'Sistema',
                      render: (_, i) => (
                        <>
                          <span className="con-ayuda">
                            {i.sistema}
                            <NotaApi con={i.id} />
                          </span>
                          <br />
                          <small>{i.uso}</small>
                        </>
                      ),
                    },
                    {
                      title: 'Estado',
                      render: (_, i) =>
                        i.estado === 'En línea' ? (
                          <Etiqueta tono="verde" icono={<CheckCircleFilled />}>
                            En línea
                          </Etiqueta>
                        ) : (
                          <>
                            <Etiqueta tono="ambar" icono={<WarningFilled />}>
                              Con errores
                            </Etiqueta>
                            <br />
                            <small>{i.error}</small>
                          </>
                        ),
                    },
                    { title: 'Última comunicación', render: (_, i) => fechaHora(i.ultima) },
                    {
                      title: 'Acciones',
                      render: (_, i) =>
                        i.estado === 'Con errores' && (
                          <Button
                            size="small"
                            disabled={!edita}
                            onClick={async () => {
                              await ejecutar('reintentar', rol, i.id);
                              message.success('Novedades enviadas');
                            }}
                          >
                            Reintentar
                          </Button>
                        ),
                    },
                  ]}
                />
              </Panel>
            ),
          },
          { key: 'api', label: 'API y eventos', children: <ApiEventos /> },
        ]}
      />
      <DialogoForma<{ objetivo: number }>
        titulo={meta?.nombre ?? ''}
        boton="Guardar"
        abierto={!!meta}
        inicial={meta && { objetivo: meta.objetivo / escala }}
        alCerrar={() => setMeta(undefined)}
        alGuardar={async (v) => {
          await ejecutar('cambiarMeta', rol, meta!.id, v.objetivo * escala);
          message.success('Meta cambiada');
        }}
      >
        <Form.Item
          name="objetivo"
          label={
            meta &&
            {
              pesos: 'Valor en millones de pesos',
              cantidad: 'Cantidad',
              porcentaje: 'Porcentaje',
              horas: 'Horas',
            }[meta.unidad]
          }
          rules={REQ}
        >
          <InputNumber
            min={meta?.maximo ? 0 : 1}
            max={meta?.unidad === 'porcentaje' ? 100 : undefined}
          />
        </Form.Item>
      </DialogoForma>
    </Pagina>
  );
}
