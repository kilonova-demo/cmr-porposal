import { CompassOutlined } from '@ant-design/icons';
import { Button, ConfigProvider, Drawer, Popconfirm } from 'antd';
import { Selector } from '@/components/Selector';
import { useAvisos } from '@/hooks/useAvisos';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ESCENAS } from '@/domain/escenas';
import { DIA, fechaHora, HORA } from '@/domain/formato';
import { TEMA_BARRA } from '@/theme/antdTheme';
import type { Rol } from '@/domain/tipos';
import { useEjecutar, usePrepararEscena, useEstado } from '@/hooks/useCrm';
import { useCambiarSesion, useSesion } from '@/providers/SesionProvider';

/** Controles de la demostración: perfil, reloj y guía de escenas. No forma parte del producto. */
export function BarraDemo({ alOcultar }: { alOcultar: () => void }) {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const cambiarSesion = useCambiarSesion();
  const irAEscena = usePrepararEscena();
  const { rol } = useSesion();
  const navegar = useNavigate();
  const { message } = useAvisos();
  const [guia, setGuia] = useState(false);
  const adelantar = async (ms: number, texto: string) => {
    await ejecutar('pasarTiempo', ms);
    message.info(`El reloj avanzó ${texto}`);
  };
  const ir = async (p: { rol?: Rol; ruta: string }) => {
    if (p.rol) await cambiarSesion({ rol: p.rol });
    navegar(p.ruta);
    setGuia(false);
  };
  const preparar = async (n: number) => {
    await irAEscena(n);
    await cambiarSesion({ portal: null });
    await ir(ESCENAS[n].pasos[0]);
    message.success(n ? `Todo listo para la escena ${n + 1}` : 'La demostración empieza de nuevo');
  };
  return (
    <>
      <ConfigProvider theme={TEMA_BARRA}>
        <section className="demo" aria-label="Controles de la demostración">
          <Button
            size="small"
            type="primary"
            icon={<CompassOutlined />}
            onClick={() => setGuia(true)}
          >
            Guía
          </Button>
          {rol && (
            <Selector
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
      <Drawer title="Guía del recorrido" open={guia} onClose={() => setGuia(false)} width={520}>
        <p className="guia__intro suave">
          {ESCENAS.reduce((s, x) => s + x.minutos, 0)} minutos de recorrido y el resto de la hora
          para preguntas. «Preparar» reinicia los datos y deja hecho lo anterior a esa escena.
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
