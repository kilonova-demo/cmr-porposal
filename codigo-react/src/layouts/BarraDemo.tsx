import { CompassOutlined } from '@ant-design/icons';
import { Button, ConfigProvider, Drawer, Popconfirm, Select, theme } from 'antd';
import { useAvisos } from '@/componentes/avisos';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { pasarTiempo } from '@/dominio/acciones';
import { ESCENAS } from '@/dominio/escenas';
import { DIA, fechaHora, HORA } from '@/dominio/formato';
import type { Rol } from '@/dominio/tipos';
import { cambiarSesion, ejecutar, irAEscena, useEstado, useSesion } from '@/estado/tienda';

const OSCURO = {
  algorithm: theme.darkAlgorithm,
  token: {
    controlHeightSM: 30,
    fontSize: 12,
    colorPrimary: '#1f5fc4',
    colorText: '#ffffff',
    colorBgContainer: '#1a2542',
    colorBgElevated: '#1a2542',
    colorBorder: '#7f92be',
  },
};

/** Controles de la demostración: perfil, reloj y guía de escenas. No forma parte del producto. */
export function BarraDemo({ alOcultar }: { alOcultar: () => void }) {
  const e = useEstado();
  const { rol } = useSesion();
  const navegar = useNavigate();
  const { message } = useAvisos();
  const [guia, setGuia] = useState(false);
  const adelantar = (ms: number, texto: string) => {
    ejecutar((x) => pasarTiempo(x, ms), { sinReloj: true });
    message.info(`El reloj avanzó ${texto}`);
  };
  const ir = (p: { rol?: Rol; ruta: string }) => {
    if (p.rol) cambiarSesion({ rol: p.rol });
    navegar(p.ruta);
    setGuia(false);
  };
  const preparar = (n: number) => {
    irAEscena(n);
    ir(ESCENAS[n].pasos[0]);
    message.success(n ? `Todo listo para la escena ${n + 1}` : 'La demostración empieza de nuevo');
  };
  return (
    <>
      <ConfigProvider theme={OSCURO}>
        <section className="demo" aria-label="Controles de la demostración">
          <span className="demo__marca">Demo</span>
          <Button
            size="small"
            type="primary"
            icon={<CompassOutlined />}
            onClick={() => setGuia(true)}
          >
            Guía
          </Button>
          {rol && (
            <Select
              className="demo__quien"
              size="small"
              value={rol}
              aria-label="Ver como"
              onChange={(r: Rol) => ir({ rol: r, ruta: '/inicio' })}
              options={e.usuarios.map((u) => ({ value: u.rol, label: `${u.nombre} · ${u.cargo}` }))}
            />
          )}
          <Button size="small" onClick={() => navegar('/portal')}>
            Portal del cliente
          </Button>
          <span className="demo__hora">
            Reloj simulado <strong>{fechaHora(e.ahora)}</strong>
          </span>
          <Button size="small" onClick={() => adelantar(4 * HORA, '4 horas')}>
            +4 h
          </Button>
          <Button size="small" onClick={() => adelantar(DIA, '1 día')}>
            +1 día
          </Button>
          <Button size="small" onClick={() => adelantar(2 * DIA, '2 días')}>
            +2 días
          </Button>
          <Button size="small" onClick={alOcultar}>
            Ocultar
          </Button>
        </section>
      </ConfigProvider>
      <Drawer
        title="Guía de la demostración"
        open={guia}
        onClose={() => setGuia(false)}
        width={520}
      >
        <p className="guia__intro suave">
          {ESCENAS.reduce((s, x) => s + x.minutos, 0)} minutos de recorrido y 15 para preguntas.
          «Preparar» reinicia los datos y deja hecho lo anterior a esa escena.
        </p>
        <ol>
          {ESCENAS.map((s, n) => (
            <li className="guia__escena" key={s.titulo}>
              <div className="guia__cabeza">
                <h3>
                  {n + 1}. {s.titulo}
                </h3>
                <small>{s.minutos} min</small>
              </div>
              <small>{s.requisitos}</small>
              <ul className="guia__pasos">
                {s.pasos.map((p) => (
                  <li key={p.texto}>
                    <span>{p.texto}</span>
                    <Button size="small" onClick={() => ir(p)}>
                      Ir
                    </Button>
                  </li>
                ))}
              </ul>
              <Popconfirm
                title="Se reinician los datos de la demostración"
                okText="Preparar"
                cancelText="Cancelar"
                onConfirm={() => preparar(n)}
              >
                <Button size="small" type="link">
                  Preparar desde aquí
                </Button>
              </Popconfirm>
            </li>
          ))}
        </ol>
      </Drawer>
    </>
  );
}
