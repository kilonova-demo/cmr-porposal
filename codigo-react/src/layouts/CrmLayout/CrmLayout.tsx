import {
  ApartmentOutlined,
  AppstoreOutlined,
  BarChartOutlined,
  BellOutlined,
  BookOutlined,
  CustomerServiceOutlined,
  FunnelPlotOutlined,
  InboxOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  SettingOutlined,
  TeamOutlined,
  WarningFilled,
} from '@ant-design/icons';
import { AutoComplete, Badge, Button, Drawer, Input, Tooltip } from 'antd';
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Esqueleto } from '@/components/Cargando';
import { LogoKorvus } from '@/components/Korvus/Korvus';
import { Avatar, Icono } from '@/components/comunes';
import { fechaHora, llano } from '@/domain/formato';
import { pendientes, puede, usuarioDe, visibles } from '@/domain/reglas';
import type { Modulo } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useCambiarSesion, useRol, useSesion } from '@/providers/SesionProvider';
import { Acceso } from '@/pages/Acceso';

const MENU: { a: string; texto: string; icono: ReactNode; modulo?: Modulo }[] = [
  { a: '/inicio', texto: 'Inicio', icono: <AppstoreOutlined /> },
  { a: '/bandeja', texto: 'Bandeja', icono: <InboxOutlined /> },
  { a: '/clientes', texto: 'Clientes', icono: <TeamOutlined />, modulo: 'clientes' },
  { a: '/comercial', texto: 'Comercial', icono: <FunnelPlotOutlined />, modulo: 'comercial' },
  {
    a: '/vinculaciones',
    texto: 'Vinculación',
    icono: <SafetyCertificateOutlined />,
    modulo: 'vinculaciones',
  },
  { a: '/flujos', texto: 'Flujos', icono: <ApartmentOutlined />, modulo: 'flujos' },
  { a: '/servicio', texto: 'Servicio', icono: <CustomerServiceOutlined />, modulo: 'servicio' },
  { a: '/conocimiento', texto: 'Conocimiento', icono: <BookOutlined />, modulo: 'conocimiento' },
  { a: '/reportes', texto: 'Reportes', icono: <BarChartOutlined />, modulo: 'reportes' },
  {
    a: '/administracion',
    texto: 'Administración',
    icono: <SettingOutlined />,
    modulo: 'administracion',
  },
];

/** Una ruta sin permiso lleva a Inicio, aunque se escriba la dirección. */
export function ConPermiso({ modulo, children }: { modulo: Modulo; children: ReactNode }) {
  const e = useEstado();
  return puede(e, useRol(), modulo) ? children : <Navigate to="/inicio" replace />;
}

/** Marco del CRM: menú, buscador y avisos. Sin sesión muestra el ingreso. */
export function CrmLayout() {
  const { rol } = useSesion();
  return rol ? <Interior /> : <Acceso />;
}

function Interior() {
  const cambiarSesion = useCambiarSesion();
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const [avisos, setAvisos] = useState(false);
  const [busca, setBusca] = useState('');
  const contenido = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLDivElement>(null);
  const usuario = usuarioDe(e, rol);
  const tareas = pendientes(e, rol).length;
  const mios = e.avisos.filter((a) => a.para === rol);
  const nuevos = mios.filter((a) => !a.leido).length;

  useEffect(() => {
    window.scrollTo(0, 0);
    lienzo.current?.scrollTo(0, 0);
    contenido.current?.focus({ preventScroll: true });
  }, [pathname]);

  const q = llano(busca);
  const hallados =
    q.length > 1
      ? visibles(e, rol)
          .filter((c) => llano(`${c.nombre} ${c.documento}`).includes(q))
          .slice(0, 6)
      : [];
  const cerrarAvisos = async () => {
    setAvisos(false);
    await ejecutar('leerAvisos', rol);
  };
  return (
    <div className="marco__cuerpo">
      <nav className="marco__menu" aria-label="Principal">
        <div className="marco__logo">
          <img
            src="./img/corficolombiana_logo.png"
            alt="Corficolombiana, Grupo Aval"
            width={337}
            height={89}
          />
        </div>
        <div className="marco__enlaces">
          {MENU.filter((m) => !m.modulo || puede(e, rol, m.modulo)).map((m) => (
            <NavLink className="marco__enlace" key={m.a} to={m.a}>
              {m.icono}
              {m.texto}
              {m.a === '/bandeja' && !!tareas && (
                <span className="marco__cuenta" aria-label={`${tareas} por hacer`}>
                  {tareas}
                </span>
              )}
            </NavLink>
          ))}
        </div>
        <div className="marco__pie">
          <LogoKorvus negativo />
        </div>
      </nav>
      <div className="marco__lienzo" ref={lienzo}>
        <header className="marco__barra">
          <AutoComplete
            className="marco__buscar"
            value={busca}
            onChange={setBusca}
            onSelect={(id: string) => {
              setBusca('');
              navegar(`/clientes/${id}`);
            }}
            options={hallados.map((c) => ({ value: c.id, label: `${c.nombre} · ${c.documento}` }))}
            notFoundContent={q.length > 1 ? 'Ningún cliente coincide' : null}
          >
            <Input
              prefix={<SearchOutlined />}
              placeholder="Buscar cliente por nombre o documento"
              aria-label="Buscar cliente"
            />
          </AutoComplete>
          <div className="marco__derecha">
            <Badge count={nuevos} size="small">
              <Button
                shape="circle"
                icon={<BellOutlined />}
                onClick={() => setAvisos(true)}
                aria-label={`Avisos, ${nuevos} sin leer`}
              />
            </Badge>
            <span className="marco__usuario">
              <Avatar nombre={usuario.nombre} />
              <span>
                <strong>{usuario.nombre}</strong>
                <small>{usuario.cargo}</small>
              </span>
            </span>
            <Tooltip title="Cerrar sesión">
              <Button
                type="text"
                icon={<LogoutOutlined />}
                aria-label="Cerrar sesión"
                onClick={() => cambiarSesion({ rol: null })}
              />
            </Tooltip>
          </div>
        </header>
        <main className="marco__contenido" ref={contenido} tabIndex={-1}>
          <Suspense fallback={<Esqueleto />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <Drawer title="Avisos" open={avisos} onClose={cerrarAvisos}>
        {mios.length ? (
          mios.map((a) => (
            <button
              type="button"
              key={a.id}
              className={`marco__aviso ${a.leido ? '' : 'marco__aviso--nuevo'}`}
              onClick={() => {
                cerrarAvisos();
                if (a.ruta) navegar(a.ruta);
              }}
            >
              <Icono>{a.urgente ? <WarningFilled /> : <BellOutlined />}</Icono>
              <span>
                {a.urgente && (
                  <span className="marco__aviso-urgente">
                    <WarningFilled /> Urgente.{' '}
                  </span>
                )}
                {a.texto}
                <br />
                <small>{fechaHora(a.fecha)}</small>
              </span>
            </button>
          ))
        ) : (
          <p className="vacio">No tiene avisos.</p>
        )}
      </Drawer>
    </div>
  );
}
