import 'antd/dist/reset.css';
import '@fontsource-variable/familjen-grotesk';
import '@fontsource-variable/hanken-grotesk';
import './tema/global.css';
import './tema/controles.css';
import { App as AntApp, ConfigProvider } from 'antd';
import es from 'antd/locale/es_ES';
import 'dayjs/locale/es';
import { lazy, StrictMode, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, Navigate, RouterProvider } from 'react-router-dom';
import type { Modulo } from './dominio/tipos';
import { ConDemo, ConPermiso, Marco } from './layouts/Marco';
import { TEMA } from './tema/antd';

/** Cada página llega cuando se abre. Mientras tanto se ve su silueta. */
const pagina = <M extends Record<string, unknown>>(m: () => Promise<M>, nombre: keyof M) =>
  lazy(async () => ({ default: (await m())[nombre] as ComponentType }));
const Administracion = pagina(() => import('./paginas/Administracion'), 'Administracion');
const Clientes = pagina(() => import('./paginas/Clientes'), 'Clientes');
const Comercial = pagina(() => import('./paginas/Comercial'), 'Comercial');
const Conocimiento = pagina(() => import('./paginas/Conocimiento'), 'Conocimiento');
const FichaCliente = pagina(() => import('./paginas/FichaCliente'), 'FichaCliente');
const Flujos = pagina(() => import('./paginas/Flujos'), 'Flujos');
const Inicio = pagina(() => import('./paginas/Inicio'), 'Inicio');
const Portal = pagina(() => import('./paginas/Portal'), 'Portal');
const Reportes = pagina(() => import('./paginas/Reportes'), 'Reportes');
const Servicio = pagina(() => import('./paginas/Servicio'), 'Servicio');
const CasoServicio = pagina(() => import('./paginas/Servicio'), 'CasoServicio');
const Vinculaciones = pagina(() => import('./paginas/Vinculaciones'), 'Vinculaciones');
const DetalleVinculacion = pagina(() => import('./paginas/Vinculaciones'), 'DetalleVinculacion');

/** Las listas se mueven con el lienzo, que tiene su propio desplazamiento. */
const contenedor = (n?: HTMLElement) =>
  n?.closest?.<HTMLElement>('.marco__lienzo') ?? document.body;

const con = (path: string, modulo: Modulo, el: ReactNode) => ({
  path,
  element: <ConPermiso modulo={modulo}>{el}</ConPermiso>,
});
const router = createHashRouter([
  {
    element: <ConDemo />,
    children: [
      { path: 'portal', element: <Portal /> },
      {
        path: '/',
        element: <Marco />,
        children: [
          { path: 'inicio', element: <Inicio /> },
          con('clientes', 'clientes', <Clientes />),
          con('clientes/:id', 'clientes', <FichaCliente />),
          con('comercial', 'comercial', <Comercial />),
          con('vinculaciones', 'vinculaciones', <Vinculaciones />),
          con('vinculaciones/:id', 'vinculaciones', <DetalleVinculacion />),
          con('flujos', 'flujos', <Flujos />),
          con('servicio', 'servicio', <Servicio />),
          con('servicio/:id', 'servicio', <CasoServicio />),
          con('conocimiento', 'conocimiento', <Conocimiento />),
          con('reportes', 'reportes', <Reportes />),
          con('administracion', 'administracion', <Administracion />),
          { index: true, element: <Navigate to="/inicio" replace /> },
          { path: '*', element: <Navigate to="/inicio" replace /> },
        ],
      },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider theme={TEMA} locale={es} getPopupContainer={contenedor}>
      <AntApp notification={{ top: 64 }}>
        <RouterProvider router={router} />
      </AntApp>
    </ConfigProvider>
  </StrictMode>,
);
