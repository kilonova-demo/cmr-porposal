import { Select, type SelectProps } from 'antd';
import { llano } from '@/domain/formato';
import { enPantalla } from '@/i18n/idioma';

/**
 * Lista desplegable del CRM. Siempre se puede escribir para buscar: encuentra el texto
 * en cualquier parte del nombre, sin distinguir tildes ni mayúsculas.
 */
export const Selector = <V,>(p: SelectProps<V>) => (
  <Select<V>
    showSearch
    filterOption={(q, o) =>
      llano(enPantalla(String(o?.label ?? o?.value ?? ''))).includes(llano(q.trim()))
    }
    notFoundContent="Ninguna opción contiene ese texto"
    {...p}
  />
);
