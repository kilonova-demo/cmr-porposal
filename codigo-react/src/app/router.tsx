import { lazy, type ComponentType, type ReactNode } from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import type { Modulo } from '@/domain/tipos';
import { ConPermiso, CrmLayout } from '@/layouts/CrmLayout/CrmLayout';
import { MainLayout } from '@/layouts/MainLayout/MainLayout';

/** Cada página llega cuando se abre. Mientras tanto se ve su silueta. */
const pagina = <M extends Record<string, unknown>>(m: () => Promise<M>, nombre: keyof M) =>
  lazy(async () => ({ default: (await m())[nombre] as ComponentType }));
const Administracion = pagina(() => import('@/pages/Administracion'), 'Administracion');
const Bandeja = pagina(() => import('@/pages/Bandeja'), 'Bandeja');
const Clientes = pagina(() => import('@/pages/Clientes'), 'Clientes');
const Comercial = pagina(() => import('@/pages/Comercial'), 'Comercial');
const Conocimiento = pagina(() => import('@/pages/Conocimiento'), 'Conocimiento');
const FichaCliente = pagina(() => import('@/pages/FichaCliente'), 'FichaCliente');
const Flujos = pagina(() => import('@/pages/Flujos'), 'Flujos');
const Inicio = pagina(() => import('@/pages/Inicio'), 'Inicio');
const Portal = pagina(() => import('@/pages/Portal'), 'Portal');
const Reportes = pagina(() => import('@/pages/Reportes'), 'Reportes');
const Servicio = pagina(() => import('@/pages/Servicio'), 'Servicio');
const CasoServicio = pagina(() => import('@/pages/Servicio'), 'CasoServicio');
const Vinculaciones = pagina(() => import('@/pages/Vinculaciones'), 'Vinculaciones');
const DetalleVinculacion = pagina(() => import('@/pages/Vinculaciones'), 'DetalleVinculacion');

const con = (path: string, modulo: Modulo, el: ReactNode) => ({
  path,
  element: <ConPermiso modulo={modulo}>{el}</ConPermiso>,
});
/** Todas las rutas van dentro de MainLayout. Usan # para publicar sin configurar el servidor. */
export const router = createHashRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { path: 'portal', element: <Portal /> },
      {
        element: <CrmLayout />,
        children: [
          { path: 'inicio', element: <Inicio /> },
          { path: 'bandeja', element: <Bandeja /> },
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
