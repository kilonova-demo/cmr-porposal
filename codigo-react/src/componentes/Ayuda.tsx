import { InfoCircleOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import type { ReactNode } from 'react';
import { CONEXIONES } from '@/dominio/api';
import './Ayuda.css';

/** Explicación corta detrás de un icono. Sale al pasar el cursor, con Tab o al tocar. */
export const Ayuda = ({
  texto,
  dice,
  icono = <InfoCircleOutlined />,
}: {
  texto: ReactNode;
  dice: string;
  icono?: ReactNode;
}) => (
  <Tooltip title={texto} trigger={['hover', 'focus', 'click']} classNames={{ root: 'ayuda-globo' }}>
    <button type="button" className="ayuda" aria-label={dice} onClick={(ev) => ev.preventDefault()}>
      {icono}
    </button>
  </Tooltip>
);

/** Señala los puntos donde se conecta un sistema de Corficolombiana. */
export function NotaApi({ con }: { con: keyof typeof CONEXIONES }) {
  const { sistema, detalle } = CONEXIONES[con];
  return (
    <Ayuda
      dice={`Aquí se conecta la API de ${sistema}`}
      icono={<QuestionCircleOutlined />}
      texto={
        <>
          <strong>Aquí va la API de {sistema}.</strong>
          <br />
          {detalle} La adaptamos a su operación y a sus reglas.
        </>
      }
    />
  );
}
