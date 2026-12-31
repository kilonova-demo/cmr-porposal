import { AppstoreOutlined, SearchOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { Input, Segmented, Pagination } from 'antd';
import { Selector } from '@/components/Selector';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, EstadoDeCliente, NOMBRE_ESTADO, Pagina, Panel, Tabla } from '@/components/comunes';
import { ENTIDADES } from '@/domain/datos';
import { fecha, llano, plural } from '@/domain/formato';
import { usuarioDe, visibles } from '@/domain/reglas';
import type { Cliente, EstadoCliente } from '@/domain/tipos';
import { useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import { useVista } from '@/hooks/useVista';
import './Clientes.css';

const POR_PAGINA = 12;

export function Clientes() {
  const e = useEstado();
  const rol = useRol();
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState<EstadoCliente>();
  const [sector, setSector] = useState<string>();
  const [vista, setVista] = useVista('vista', 'tabla');
  const todos = visibles(e, rol);
  const lista = todos.filter(
    (c) =>
      llano(`${c.nombre} ${c.documento}`).includes(llano(q)) &&
      (!estado || c.estado === estado) &&
      (!sector || c.sector === sector),
  );
  const [elegida, setPagina] = useState(1);
  const pagina = Math.min(elegida, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));
  const unicos = <T,>(l: T[]) => [...new Set(l)];
  return (
    <Pagina
      titulo="Clientes"
      subtitulo={`${plural(lista.length, 'cliente', 'clientes')}. Ve los de ${usuarioDe(e, rol)
        .entidades.map((x) => ENTIDADES[x])
        .join(' y ')}.`}
    >
      <Panel>
        <div className="filtros">
          <Input
            className="filtros__buscar"
            prefix={<SearchOutlined />}
            placeholder="Nombre o documento"
            aria-label="Buscar por nombre o documento"
            value={q}
            onChange={(x) => setQ(x.target.value)}
            allowClear
          />
          <Selector
            className="filtros__lista"
            allowClear
            placeholder="Todos los estados"
            aria-label="Estado"
            value={estado}
            onChange={setEstado}
            options={unicos(todos.map((c) => c.estado)).map((value) => ({
              value,
              label: NOMBRE_ESTADO(value),
            }))}
          />
          <Selector
            className="filtros__lista"
            allowClear
            placeholder="Todos los sectores"
            aria-label="Sector"
            value={sector}
            onChange={setSector}
            options={unicos(todos.map((c) => c.sector)).map((value) => ({ value, label: value }))}
          />
          <Segmented
            className="clientes__vista"
            aria-label="Forma de ver"
            value={vista}
            onChange={setVista}
            options={[
              { value: 'tabla', label: 'Tabla', icon: <UnorderedListOutlined /> },
              { value: 'tarjetas', label: 'Tarjetas', icon: <AppstoreOutlined /> },
            ]}
          />
        </div>
        {vista === 'tarjetas' ? (
          lista.length ? (
            <>
              <div className="clientes__tarjetas">
                {lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((c) => (
                  <Link className="tarjeta-cliente" key={c.id} to={`/clientes/${c.id}`}>
                    <span className="tarjeta-cliente__cabeza">
                      <Avatar nombre={c.nombre} grande />
                      <EstadoDeCliente estado={c.estado} />
                    </span>
                    <span>
                      <strong>{c.nombre}</strong>
                      <small>
                        {c.tipoDoc} {c.documento}
                      </small>
                    </span>
                    <span className="tarjeta-cliente__pie">
                      <small>{c.sector}</small>
                      <small>{c.responsable}</small>
                    </span>
                  </Link>
                ))}
              </div>
              <Pagination
                className="clientes__paginas"
                current={pagina}
                pageSize={POR_PAGINA}
                total={lista.length}
                hideOnSinglePage
                showSizeChanger={false}
                onChange={setPagina}
              />
            </>
          ) : (
            <p className="vacio">No hay clientes con estos filtros.</p>
          )
        ) : (
          <Tabla<Cliente>
            rowKey="id"
            dataSource={lista}
            columns={[
              {
                title: 'Cliente',
                sorter: (a, b) => a.nombre.localeCompare(b.nombre),
                render: (_, c) => (
                  <span className="con-avatar">
                    <Avatar nombre={c.nombre} />
                    <span>
                      <Link to={`/clientes/${c.id}`}>{c.nombre}</Link>
                      <br />
                      <small>
                        {c.tipoDoc} {c.documento}
                      </small>
                    </span>
                  </span>
                ),
              },
              {
                title: 'Grupo económico',
                render: (_, c) =>
                  c.grupoId ? (
                    <Link to={`/clientes/${c.id}?ver=grupo`}>Grupo Andamar</Link>
                  ) : (
                    <span className="suave">Sin grupo</span>
                  ),
              },
              { title: 'Sector', dataIndex: 'sector' },
              { title: 'Responsable', dataIndex: 'responsable' },
              {
                title: 'Datos vigentes hasta',
                render: (_, c) =>
                  c.kycVence ? fecha(c.kycVence) : <span className="suave">En trámite</span>,
              },
              { title: 'Estado', render: (_, c) => <EstadoDeCliente estado={c.estado} /> },
            ]}
          />
        )}
      </Panel>
    </Pagina>
  );
}
