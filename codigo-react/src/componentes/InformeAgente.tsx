import { RobotOutlined } from '@ant-design/icons';
import { Etiqueta, Icono } from '@/componentes/comunes';
import { AGENTES, informeAgente } from '@/dominio/reglas';
import type { PasoFlujo, Vinculacion } from '@/dominio/tipos';
import { useEstado } from '@/estado/tienda';
import './InformeAgente.css';

/** Lo que preparó el agente del paso. Solo aparece si el flujo lo tiene activo. */
export function InformeAgente({ v, p }: { v: Vinculacion; p: PasoFlujo }) {
  const e = useEstado();
  const agente = AGENTES[p.tipo];
  if (!p.agente || !agente) return null;
  const { puntos, sugiere } = informeAgente(e, v, p);
  return (
    <section className="agente" aria-label={agente.nombre}>
      <Icono>
        <RobotOutlined />
      </Icono>
      <div>
        <div className="agente__cabeza">
          <h3>{agente.nombre}</h3>
          <Etiqueta tono="violeta">Informe simulado</Etiqueta>
        </div>
        <ul>
          {puntos.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p>
          <strong>Sugiere:</strong> {sugiere}
        </p>
        <small>El agente prepara el paso. La decisión es suya y queda a su nombre.</small>
      </div>
    </section>
  );
}
