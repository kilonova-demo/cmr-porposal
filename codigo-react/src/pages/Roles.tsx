import {
  ApartmentOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Alert, Button, Checkbox, Form, Input } from 'antd';
import { useState } from 'react';
import { Ayuda } from '@/components/Ayuda';
import { useAvisos } from '@/hooks/useAvisos';
import { Etiqueta, Icono, Panel, Tabla } from '@/components/comunes';
import { DialogoForma, REQ } from '@/components/DialogoForma';
import { Selector } from '@/components/Selector';
import { ENTIDADES } from '@/domain/datos';
import { plural } from '@/domain/formato';
import { ACCIONES_DE, conflictos, nombreRol, puede } from '@/domain/reglas';
import type { Accion, EntidadId, Modulo, Permiso, Persona, RolDefinido } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import './Roles.css';

const MODULOS: Record<Modulo, string> = {
  clientes: 'Clientes',
  comercial: 'Comercial',
  vinculaciones: 'Vinculación',
  flujos: 'Flujos',
  servicio: 'Servicio',
  conocimiento: 'Conocimiento',
  reportes: 'Reportes',
  administracion: 'Administración',
};
const ACCIONES: Record<Accion, string> = {
  crear: 'Crear',
  editar: 'Editar',
  aprobar: 'Aprobar',
  exportar: 'Exportar',
};
const CADENA = [
  [<UserOutlined key="i" />, 'Persona', 'Recibe un rol'],
  [<TeamOutlined key="i" />, 'Rol', 'Agrupa permisos'],
  [<KeyOutlined key="i" />, 'Permiso', 'Ver, crear, editar, aprobar o exportar'],
  [<ApartmentOutlined key="i" />, 'Alcance', 'Entidad y datos sensibles'],
] as const;

/** RBAC: los permisos se dan al rol, nunca a la persona. */
export function Roles() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [id, setId] = useState('comercial');
  const [nuevo, setNuevo] = useState(false);
  const edita = puede(e, rol, 'administracion:editar');
  const actual = e.roles.find((r) => r.id === id)!;
  const tiene = e.permisos[id];
  const fijo = !edita || id === 'admin';
  const choques = conflictos(tiene);
  const personas = (r: string) =>
    e.usuarios.filter((u) => u.rol === r).length + e.equipo.filter((p) => p.rol === r).length;
  const casilla = (p: Permiso, dice: string) => (
    <Checkbox
      checked={tiene.includes(p)}
      disabled={fijo}
      aria-label={`${dice} para ${actual.nombre}`}
      onChange={(ev) => ejecutar('cambiarPermiso', rol, id, p, ev.target.checked)}
    />
  );
  return (
    <div className="pagina">
      <ol className="rbac" aria-label="Cómo se asigna un permiso">
        {CADENA.map(([icono, nombre, texto]) => (
          <li key={nombre}>
            <Icono>{icono}</Icono>
            <span>
              <strong>{nombre}</strong>
              <small>{texto}</small>
            </span>
          </li>
        ))}
      </ol>
      <div className="roles">
        <Panel
          titulo="Roles"
          extra={
            edita && (
              <Button size="small" onClick={() => setNuevo(true)}>
                Crear rol
              </Button>
            )
          }
        >
          <ul className="roles__lista">
            {e.roles.map((r: RolDefinido) => (
              <li key={r.id}>
                <button
                  type="button"
                  className={`roles__uno ${id === r.id ? 'roles__uno--sel' : ''}`}
                  aria-pressed={id === r.id}
                  onClick={() => setId(r.id)}
                >
                  <strong>{r.nombre}</strong>
                  <small>{r.descripcion}</small>
                  <small>{plural(personas(r.id), 'persona', 'personas')}</small>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel
          titulo={`Permisos de ${actual.nombre}`}
          extra={
            <span className="con-ayuda">
              <small>El cambio se aplica al instante y queda en la auditoría</small>
              <Ayuda
                dice="Cómo funcionan los permisos"
                texto="Son permisos por rol (RBAC). Al quitar «Ver», el rol pierde también las acciones de ese módulo. Los permisos de Administración no se cambian desde su propia sesión."
              />
            </span>
          }
        >
          {!!choques.length && (
            <Alert
              type="warning"
              showIcon
              message={`Este rol crea y aprueba en ${choques.map((m) => MODULOS[m]).join(' y ')}`}
              description="Separe las dos funciones: quien crea no debería aprobar lo mismo."
            />
          )}
          <Tabla<{ m: Modulo }>
            rowKey="m"
            scroll={{ x: 560 }}
            dataSource={(Object.keys(MODULOS) as Modulo[]).map((m) => ({ m }))}
            columns={[
              { title: 'Módulo', render: (_, x) => <strong>{MODULOS[x.m]}</strong> },
              { title: 'Ver', render: (_, x) => casilla(x.m, `Ver ${MODULOS[x.m]}`) },
              ...(Object.keys(ACCIONES) as Accion[]).map((a) => ({
                title: ACCIONES[a],
                render: (_: unknown, x: { m: Modulo }) =>
                  ACCIONES_DE[x.m].includes(a) ? (
                    casilla(`${x.m}:${a}`, `${ACCIONES[a]} en ${MODULOS[x.m]}`)
                  ) : (
                    <span className="suave" aria-label="No aplica">
                      –
                    </span>
                  ),
              })),
            ]}
          />
          <div className="roles__sensible">
            {casilla('sensible', 'Ver datos sensibles')}
            <span>
              <strong>Ver datos sensibles</strong>
              <small>Correo, teléfono, ingresos y patrimonio. Sin él, salen ocultos.</small>
            </span>
          </div>
        </Panel>
      </div>
      <DialogoForma<{ nombre: string; descripcion: string; desde: string }>
        titulo="Crear rol"
        boton="Crear rol"
        abierto={nuevo}
        alCerrar={() => setNuevo(false)}
        inicial={{ desde: 'comercial' }}
        alGuardar={async (v) => {
          setId(await ejecutar('crearRol', rol, v.nombre, v.descripcion, v.desde));
          message.success('Rol creado. Ajuste sus permisos y asígnelo en Usuarios.');
        }}
      >
        <Form.Item name="nombre" label="Nombre" rules={REQ}>
          <Input maxLength={40} />
        </Form.Item>
        <Form.Item name="descripcion" label="Qué hace" rules={REQ}>
          <Input maxLength={90} />
        </Form.Item>
        <Form.Item name="desde" label="Empezar con los permisos de" rules={REQ}>
          <Selector options={e.roles.map((r) => ({ value: r.id, label: r.nombre }))} />
        </Form.Item>
      </DialogoForma>
    </div>
  );
}

interface Fila {
  id: string;
  nombre: string;
  rol: string;
  entidades: EntidadId[];
  persona?: Persona;
}
export function Usuarios() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [forma, setForma] = useState<Persona | 'nueva'>();
  const edita = puede(e, rol, 'administracion:editar');
  const filas: Fila[] = [
    ...e.usuarios.map((u) => ({ ...u, id: u.rol })),
    ...e.equipo.map((p) => ({ ...p, persona: p })),
  ];
  return (
    <Panel
      titulo="Usuarios"
      extra={
        edita && (
          <Button type="primary" onClick={() => setForma('nueva')}>
            Agregar persona
          </Button>
        )
      }
    >
      <Tabla<Fila>
        rowKey="id"
        dataSource={filas}
        columns={[
          { title: 'Nombre', dataIndex: 'nombre' },
          {
            title: 'Rol',
            render: (_, u) => <Etiqueta tono="azul">{nombreRol(e, u.rol)}</Etiqueta>,
          },
          {
            title: 'Entidades que ve',
            render: (_, u) => u.entidades.map((x) => ENTIDADES[x]).join(', '),
          },
          {
            title: 'Doble factor',
            render: () => (
              <Etiqueta tono="verde" icono={<SafetyCertificateOutlined />}>
                Activo
              </Etiqueta>
            ),
          },
          {
            title: 'Acciones',
            render: (_, u) =>
              u.persona ? (
                edita && (
                  <Button
                    type="link"
                    onClick={() => setForma(u.persona)}
                    aria-label={`Cambiar el rol de ${u.nombre}`}
                  >
                    Cambiar rol
                  </Button>
                )
              ) : (
                <small>Ingresa en la maqueta</small>
              ),
          },
        ]}
      />
      <DialogoForma<Omit<Persona, 'id'>>
        titulo={forma === 'nueva' ? 'Agregar persona' : 'Cambiar rol'}
        boton="Guardar"
        abierto={!!forma}
        alCerrar={() => setForma(undefined)}
        inicial={forma && forma !== 'nueva' ? forma : { entidades: ['matriz'] }}
        alGuardar={async (v) => {
          await ejecutar(
            'guardarPersona',
            rol,
            v,
            forma === 'nueva' ? undefined : (forma as Persona).id,
          );
          message.success('Los permisos llegan con el rol');
        }}
      >
        <Form.Item name="nombre" label="Nombre" rules={REQ}>
          <Input disabled={forma !== 'nueva'} />
        </Form.Item>
        <Form.Item name="rol" label="Rol" rules={REQ}>
          <Selector options={e.roles.map((r) => ({ value: r.id, label: r.nombre }))} />
        </Form.Item>
        <Form.Item name="entidades" label="Entidades que ve" rules={REQ}>
          <Selector
            mode="multiple"
            options={Object.entries(ENTIDADES).map(([value, label]) => ({
              value: value as EntidadId,
              label,
            }))}
          />
        </Form.Item>
      </DialogoForma>
    </Panel>
  );
}
