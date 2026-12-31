import { App, ConfigProvider } from 'antd';
import es from 'antd/locale/es_ES';
import 'dayjs/locale/es';
import type { PropsWithChildren } from 'react';
import { SimboloKorvus } from '@/components/Korvus/Korvus';
import { TEMA } from '@/theme/antdTheme';

/** Las listas se mueven con el lienzo, que tiene su propio desplazamiento. */
const contenedor = (n?: HTMLElement) =>
  n?.closest?.<HTMLElement>('.marco__lienzo') ?? document.body;

export const TemaProvider = ({ children }: PropsWithChildren) => (
  <ConfigProvider
    theme={TEMA}
    locale={es}
    getPopupContainer={contenedor}
    spin={{
      indicator: (
        <span className="korvus-espera">
          <SimboloKorvus movimiento="carga" />
        </span>
      ),
    }}
  >
    <App notification={{ top: 64 }}>{children}</App>
  </ConfigProvider>
);
