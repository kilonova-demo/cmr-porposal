import { CheckCircleFilled, WarningFilled } from '@ant-design/icons';
import { Button, Checkbox, Form, Input, InputNumber, Tabs } from 'antd';
import { useAvisos } from '@/componentes/avisos';
import { useState } from 'react';
import { Etiqueta, Pagina, Panel, Tabla } from '@/componentes/comunes';
import { DialogoForma, REQ } from '@/componentes/DialogoForma';
import * as A from '@/dominio/acciones';
import { ENTIDADES } from '@/dominio/datos';
import { fechaHora, llano } from '@/dominio/formato';
import { conUnidad } from '@/dominio/metas';
import { NOMBRE_ACTOR } from '@/dominio/reglas';
import type { Evento, Integracion, Meta, Permiso, Rol } from '@/dominio/tipos';
import { ejecutar, useEstado, useRol } from '@/estado/tienda';
import { useVista } from './usarVista';

const PERMISOS: Record<Permiso, string> = {
  clientes: 'Clientes',
  comercial: 'Comercial',
  vinculaciones: 'Vinculación',
  flujos: 'Flujos',
  servicio: 'Servicio',
  conocimiento: 'Conocimiento',
  reportes: 'Reportes',
  administracion: 'Administración',
  sensible: 'Ver datos sensibles',
};

export function Administracion() {
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [vista, setVista] = useVista('ver', 'usuarios');
  const [q, setQ] = useState('');
  const [meta, setMeta] = useState<Meta>();
  const escala = meta?.unidad === 'pesos' ? 1e6 : 1;
  const roles = e.usuarios.map((u) => u.rol);
  return (
    <Pagina
      titulo="Administración"
      subtitulo="Usuarios, permisos, metas, auditoría e integraciones."
    >
      <Tabs
        activeKey={vista}
        onChange={setVista}
        items={[
          {
            key: 'usuarios',
            label: 'Usuarios',
            children: (
              <Panel titulo="Usuarios">
                <Tabla
                  rowKey="rol"
                  dataSource={e.usuarios}
                  columns={[
                    { title: 'Nombre', dataIndex: 'nombre' },
                    { title: 'Perfil', dataIndex: 'cargo' },
                    {
                      title: 'Entidades que ve',
                      render: (_, u) => u.entidades.map((x) => ENTIDADES[x]).join(', '),
                    },
                    {
                      title: 'Doble factor',
                      render: () => (
                        <Etiqueta tono="verde" icono={<CheckCircleFilled />}>
                          Activo
                        </Etiqueta>
                      ),
                    },
                  ]}
                />
              </Panel>
            ),
          },
          {
            key: 'permisos',
            label: 'Permisos',
            children: (
              <Panel
                titulo="Permisos por perfil"
                extra={<small>El cambio se aplica al instante y queda en la auditoría</small>}
              >
                <Tabla
                  rowKey="p"
                  dataSource={(Object.keys(PERMISOS) as Permiso[]).map((p) => ({ p }))}
                  columns={[
                    { title: 'Permiso', render: (_, x) => PERMISOS[x.p] },
                    ...roles.map((r: Rol) => ({
                      title: NOMBRE_ACTOR[r],
                      render: (_: unknown, x: { p: Permiso }) => (
                        <Checkbox
                          checked={e.permisos[r].includes(x.p)}
                          disabled={r === 'admin'}
                          aria-label={`${PERMISOS[x.p]} para ${NOMBRE_ACTOR[r]}`}
                          onChange={(ev) =>
                            ejecutar((s) => A.cambiarPermiso(s, rol, r, x.p, ev.target.checked))
                          }
                        />
                      ),
                    })),
                  ]}
                />
              </Panel>
            ),
          },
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
                  <Input.Search
                    className="filtros__buscar"
                    placeholder="Persona, acción o cliente"
                    aria-label="Buscar en la auditoría"
                    allowClear
                    value={q}
                    onChange={(x) => setQ(x.target.value)}
                  />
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
                    llano(`${x.por} ${x.accion} ${x.objeto} ${x.detalle}`).includes(llano(q)),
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
                          {i.sistema}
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
                            onClick={() => {
                              ejecutar((s) => A.reintentar(s, rol, i.id));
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
        ]}
      />
      <DialogoForma<{ objetivo: number }>
        titulo={meta?.nombre ?? ''}
        boton="Guardar"
        abierto={!!meta}
        inicial={meta && { objetivo: meta.objetivo / escala }}
        alCerrar={() => setMeta(undefined)}
        alGuardar={(v) => {
          ejecutar((x) => A.cambiarMeta(x, rol, meta!.id, v.objetivo * escala));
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
