import { Button, Result } from 'antd';
import { Suspense, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Cargando, Degradados } from '@/components/Cargando';
import { useEstadoQuery } from '@/hooks/useCrm';
import { BarraDemo } from './BarraDemo';
import './MainLayout.css';

const guardado = () => localStorage.getItem('crm-barra-demo') !== 'no';
/** Contiene todas las rutas, del CRM y del portal. Espera los datos antes de mostrarlas. */
export function MainLayout() {
  const { data, isError, refetch } = useEstadoQuery();
  const [visible, setVisible] = useState(guardado);
  const cambiar = (v: boolean) => {
    localStorage.setItem('crm-barra-demo', v ? 'si' : 'no');
    setVisible(v);
  };
  useEffect(() => {
    const f = (ev: KeyboardEvent) =>
      ev.altKey && ev.key.toLowerCase() === 'd' && cambiar(!guardado());
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
  if (isError)
    return (
      <Result
        status="error"
        title="No se pudieron cargar los datos"
        extra={<Button onClick={() => void refetch()}>Reintentar</Button>}
      />
    );
  if (!data)
    return (
      <>
        <Degradados />
        <Cargando pantalla texto="Abriendo" />
      </>
    );
  return (
    <div className={`marco ${visible ? 'marco--demo' : ''}`}>
      {visible && <BarraDemo alOcultar={() => cambiar(false)} />}
      <Degradados />
      <Suspense fallback={<Cargando pantalla texto="Abriendo" />}>
        <Outlet />
      </Suspense>
    </div>
  );
}
