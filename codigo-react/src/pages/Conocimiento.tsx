import { SearchOutlined } from '@ant-design/icons';
import { Collapse, Input } from 'antd';
import { enPantalla } from '@/i18n/idioma';
import { Selector } from '@/components/Selector';
import { useState } from 'react';
import { Etiqueta, Pagina, Panel } from '@/components/comunes';
import { fecha, llano } from '@/domain/formato';
import { useEstado } from '@/hooks/useCrm';

export function Conocimiento() {
  const e = useEstado();
  const [q, setQ] = useState('');
  const [publico, setPublico] = useState<string>();
  const l = e.articulos.filter(
    (a) =>
      llano([a.titulo, a.texto, a.tema].map(enPantalla).join(' ')).includes(llano(q)) &&
      (!publico || a.publico === publico),
  );
  return (
    <Pagina
      titulo="Conocimiento"
      subtitulo="Guías de procesos y productos, y respuestas para los clientes."
    >
      <Panel>
        <div className="filtros">
          <Input
            className="filtros__buscar"
            prefix={<SearchOutlined />}
            placeholder="Buscar en las guías"
            aria-label="Buscar en las guías"
            value={q}
            onChange={(x) => setQ(x.target.value)}
            allowClear
          />
          <Selector
            className="filtros__lista"
            allowClear
            placeholder="Todos los públicos"
            aria-label="Público"
            value={publico}
            onChange={setPublico}
            options={[
              { value: 'Interno', label: 'Uso interno' },
              { value: 'Clientes', label: 'Visible en el portal' },
            ]}
          />
        </div>
        {l.length ? (
          <Collapse
            items={l.map((a) => ({
              key: a.id,
              label: <strong>{a.titulo}</strong>,
              extra: (
                <span className="acciones">
                  <Etiqueta>{a.tema}</Etiqueta>
                  <Etiqueta tono={a.publico === 'Clientes' ? 'azul' : 'gris'}>
                    {a.publico === 'Clientes' ? 'Visible en el portal' : 'Uso interno'}
                  </Etiqueta>
                </span>
              ),
              children: (
                <>
                  <p>{a.texto}</p>
                  <br />
                  <ul>
                    {a.versiones.map((v) => (
                      <li key={v.version}>
                        <small>
                          Versión {v.version}, {fecha(v.fecha)}: {v.nota}
                        </small>
                      </li>
                    ))}
                  </ul>
                </>
              ),
            }))}
          />
        ) : (
          <p className="vacio">Ninguna guía coincide con la búsqueda.</p>
        )}
      </Panel>
    </Pagina>
  );
}
