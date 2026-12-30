import {
  CheckOutlined,
  CloseOutlined,
  ExclamationOutlined,
  InfoOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { App } from 'antd';
import { useMemo } from 'react';

const ICONO = {
  success: <CheckOutlined />,
  info: <InfoOutlined />,
  warning: <WarningOutlined />,
  error: <ExclamationOutlined />,
};
type Tipo = keyof typeof ICONO;

/** Avisos emergentes. La primera frase es el título y el resto, la explicación. */
export function useAvisos() {
  const { notification, modal } = App.useApp();
  return useMemo(() => {
    const abrir = (tipo: Tipo) => (texto: string) => {
      const [, titulo, resto] = /^(.+?)(?:\.\s+(.+))?$/s.exec(texto)!;
      notification.open({
        message: titulo,
        className: `aviso aviso--${tipo}`,
        duration: 4.5,
        placement: 'topRight',
        closeIcon: <CloseOutlined aria-label="Cerrar el aviso" />,
        description: (
          <div className="aviso__cuerpo">
            <span className="aviso__icono" aria-hidden>
              {ICONO[tipo]}
            </span>
            <div>
              <strong>{titulo}</strong>
              {resto && <p>{resto}</p>}
            </div>
          </div>
        ),
      });
    };
    return {
      modal,
      message: {
        success: abrir('success'),
        info: abrir('info'),
        warning: abrir('warning'),
        error: abrir('error'),
      },
    };
  }, [notification, modal]);
}
