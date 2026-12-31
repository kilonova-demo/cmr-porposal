import { RouterProvider } from 'react-router-dom';
import { PreferenciasProvider } from '@/providers/PreferenciasProvider';
import { QueryProvider } from '@/providers/QueryProvider';
import { SesionProvider } from '@/providers/SesionProvider';
import { TemaProvider } from '@/providers/TemaProvider';
import { router } from './router';

export const App = () => (
  <QueryProvider>
    <PreferenciasProvider>
      <TemaProvider>
        <SesionProvider>
          <RouterProvider router={router} />
        </SesionProvider>
      </TemaProvider>
    </PreferenciasProvider>
  </QueryProvider>
);
