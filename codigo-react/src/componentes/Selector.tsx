import { Select, type SelectProps } from 'antd';
import { llano } from '@/dominio/formato';

/**
 * Lista desplegable del CRM. Siempre se puede escribir para buscar: encuentra el texto
 * en cualquier parte del nombre, sin distinguir tildes ni mayúsculas.
 */
export const Selector = <V,>(p: SelectProps<V>) => (
  <Select<V>
    showSearch
    filterOption={(q, o) => llano(String(o?.label ?? o?.value ?? '')).includes(llano(q.trim()))}
    notFoundContent="Ninguna opción contiene ese texto"
    {...p}
  />
);
