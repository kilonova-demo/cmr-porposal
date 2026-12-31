import { App, ConfigProvider } from 'antd';
import en from 'antd/locale/en_US';
import es from 'antd/locale/es_ES';
import 'dayjs/locale/es';
import { useMemo, type PropsWithChildren } from 'react';
import { SimboloKorvus } from '@/components/Korvus/Korvus';
import { crearTema } from '@/theme/antdTheme';
import { usePreferencias } from './PreferenciasProvider';

/** Las listas se mueven con el lienzo, que tiene su propio desplazamiento. */
const contenedor = (n?: HTMLElement) =>
  n?.closest?.<HTMLElement>('.marco__lienzo') ?? document.body;

export function TemaProvider({ children }: PropsWithChildren) {
  const { tema, idioma } = usePreferencias();
  return (
    <ConfigProvider
      theme={useMemo(() => crearTema(tema), [tema])}
      locale={idioma === 'en' ? en : es}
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
}
