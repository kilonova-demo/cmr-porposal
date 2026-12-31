import { Button, Form } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cargando } from '@/components/Cargando';
import { DobleFactor } from '@/components/comunes';
import { LogoKorvus } from '@/components/Korvus/Korvus';
import { MenuPreferencias } from '@/components/MenuPreferencias';
import { Selector } from '@/components/Selector';
import type { Rol } from '@/domain/tipos';
import { useEstado } from '@/hooks/useCrm';
import { useCambiarSesion } from '@/providers/SesionProvider';
import './Acceso.css';

interface Props {
  titulo: string;
  lema: string;
  texto: string;
  etiqueta: string;
  opciones: { value: string; label: string }[];
  alEntrar: (v: string) => void;
}

/** Dos pasos: identidad y código. En producción el primero sería el inicio de sesión corporativo (SSO). */
export function PantallaAcceso({ titulo, lema, texto, etiqueta, opciones, alEntrar }: Props) {
  const [quien, setQuien] = useState(opciones[0]?.value);
  const [paso, setPaso] = useState(1);
  const [entrando, setEntrando] = useState(false);
  useEffect(() => {
    if (!entrando) return;
    const t = setTimeout(() => alEntrar(quien), 1500);
    return () => clearTimeout(t);
    // Solo depende de la entrada: alEntrar cambia en cada pintura
  }, [entrando]);
  return (
    <main className="acceso">
      {entrando && <Cargando pantalla texto="Preparando su espacio de trabajo" />}
      <div className="acceso__lado">
        <img className="acceso__foto" src="./img/edificio.webp" alt="" />
        <div className="acceso__firma">
          <LogoKorvus negativo movimiento="entrada" />
        </div>
        <div>
          <h1>{lema}</h1>
          <p>{texto}</p>
        </div>
      </div>
      <div className="acceso__panel">
        <div className="acceso__preferencias">
          <MenuPreferencias />
        </div>
        <div className="acceso__forma">
          <img
            className="acceso__logo"
            src="./img/corficolombiana_logo.png"
            alt="Corficolombiana, Grupo Aval"
            width={337}
            height={89}
          />
          <div>
            <div className="acceso__paso">
              <i className="acceso__hecho" />
              <i className={paso === 2 ? 'acceso__hecho' : ''} />
              <small>Paso {paso} de 2</small>
            </div>
            <h2>{paso === 1 ? titulo : 'Verifique su identidad'}</h2>
          </div>
          {paso === 1 ? (
            <Form layout="vertical" onFinish={() => setPaso(2)}>
              <Form.Item
                label={etiqueta}
                htmlFor="quien"
                extra="Maqueta con usuarios ficticios. No pide contraseñas reales."
              >
                <Selector id="quien" value={quien} onChange={setQuien} options={opciones} />
              </Form.Item>
              <Button type="primary" htmlType="submit" block>
                Continuar
              </Button>
            </Form>
          ) : (
            <>
              <DobleFactor boton="Ingresar" alVerificar={() => setEntrando(true)} />
              <Button type="link" onClick={() => setPaso(1)}>
                Cambiar de usuario
              </Button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export function Acceso() {
  const cambiarSesion = useCambiarSesion();
  const e = useEstado();
  const navegar = useNavigate();
  return (
    <PantallaAcceso
      titulo="Ingrese a Korvus"
      lema="Cada cliente, una sola historia"
      texto="Prospección, vinculación, negociación y servicio en un mismo lugar, con el rastro de cada decisión."
      etiqueta="Usuario corporativo"
      opciones={e.usuarios.map((u) => ({ value: u.rol, label: `${u.nombre} · ${u.cargo}` }))}
      alEntrar={async (r) => {
        await cambiarSesion({ rol: r as Rol });
        navegar('/inicio');
      }}
    />
  );
}
