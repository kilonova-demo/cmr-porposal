import {
  AlertOutlined,
  ApartmentOutlined,
  BankOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Alert } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fecha, millones, numero, plural } from '@/dominio/formato';
import { cadena, clienteDe, hijos } from '@/dominio/reglas';
import type { NodoGrupo } from '@/dominio/tipos';
import { useEstado } from '@/estado/tienda';
import { Avatar, Cifras, Datos, EstadoDeCliente, Panel, Tabla } from './comunes';
import './MapaGrupo.css';

/** Grupo económico en varios niveles, con la vista consolidada y la cadena de propiedad. */
export function MapaGrupo({ clienteId }: { clienteId: string }) {
  const e = useEstado();
  const [sel, setSel] = useState(
    () => e.grupo.find((n) => n.clienteId === clienteId)?.id ?? 'andamar',
  );
  const nodo = e.grupo.find((n) => n.id === sel)!;
  const ruta = cadena(e, nodo);
  const enCadena = new Set(ruta.map((r) => r.nombre));
  const miembros = e.grupo.flatMap((n) => (n.clienteId ? [clienteDe(e, n.clienteId)] : []));
  const ids = new Set(miembros.map((c) => c.id));
  const cupos = miembros.flatMap((c) =>
    c.cupos.map((q) => ({ ...q, empresa: c.nombre, clave: c.id + q.producto })),
  );
  const suma = (l: number[]) => l.reduce((a, b) => a + b, 0);
  const aprobado = suma(cupos.map((c) => c.aprobado));
  const usado = suma(cupos.map((c) => c.usado));

  const pintar = (n: NodoGrupo) => {
    const c = n.clienteId ? clienteDe(e, n.clienteId) : undefined;
    const bajo = hijos(e, n.id);
    return (
      <li key={n.id}>
        <button
          type="button"
          aria-pressed={sel === n.id}
          onClick={() => setSel(n.id)}
          className={`mapa__nodo ${n.tipo === 'Grupo' ? 'mapa__nodo--grupo' : ''} ${n.tipo === 'Contraparte' ? 'mapa__nodo--externo' : ''} ${enCadena.has(n.nombre) && sel !== n.id ? 'mapa__nodo--cadena' : ''}`}
        >
          <small>
            {n.tipo}
            {n.participacion ? ` · ${n.participacion} %` : ''}
          </small>
          <strong>{n.nombre}</strong>
          {n.tipo !== 'Grupo' &&
            (c ? <EstadoDeCliente estado={c.estado} /> : <small>Sin vínculo con el banco</small>)}
        </button>
        {!!bajo.length && <ul>{bajo.map(pintar)}</ul>}
      </li>
    );
  };
  const c = nodo.clienteId ? clienteDe(e, nodo.clienteId) : undefined;
  const pep = miembros.filter((m) => m.relaciones.some((r) => r.pep));
  return (
    <div className="pagina">
      <Cifras
        cifras={[
          {
            nombre: 'Empresas vinculadas',
            valor: miembros.filter((m) => m.estado === 'activo').length,
            detalle: `de ${e.grupo.filter((n) => n.tipo !== 'Grupo').length} en el grupo`,
            icono: <ApartmentOutlined />,
          },
          {
            nombre: 'Saldo en productos',
            valor: millones(suma(miembros.flatMap((m) => m.productos.map((p) => p.saldo)))),
            icono: <BankOutlined />,
          },
          {
            nombre: 'Cupo del grupo',
            valor: millones(aprobado),
            detalle: `${numero((usado / aprobado) * 100)} % en uso`,
            icono: <SafetyCertificateOutlined />,
          },
          {
            nombre: 'Casos y alertas abiertas',
            icono: <AlertOutlined />,
            valor:
              e.casos.filter((x) => ids.has(x.clienteId) && x.estado !== 'Cerrado').length +
              e.alertas.filter((x) => ids.has(x.clienteId) && x.estado !== 'Cerrada').length,
          },
        ]}
      />
      {!!pep.length && (
        <Alert
          type="info"
          showIcon
          message={`${plural(pep.length, 'empresa del grupo tiene', 'empresas del grupo tienen')} una persona expuesta políticamente o relacionada: ${pep.map((m) => m.nombre).join(', ')}`}
        />
      )}
      <Panel
        titulo="Mapa del grupo económico"
        extra={<small>Elija una empresa para ver quién la controla</small>}
      >
        <div className="mapa" tabIndex={0} role="group" aria-label="Mapa del grupo económico">
          <ul>{e.grupo.filter((n) => !n.padre).map(pintar)}</ul>
        </div>
      </Panel>
      <div className="rejilla rejilla--dos">
        <Panel
          titulo={nodo.tipo === 'Grupo' ? 'Cadena de propiedad' : `¿Quién controla ${nodo.nombre}?`}
        >
          {ruta.length && nodo.tipo !== 'Grupo' ? (
            <ol className="cadena">
              {ruta.map((r, i) => (
                <li key={r.nombre}>
                  <Avatar nombre={r.nombre} />
                  <span>
                    <strong>{r.nombre}</strong>
                    {r.tipo === 'Persona natural' ? 'Beneficiario final, persona natural' : r.tipo}
                    {i > 0 &&
                      ` · ${numero(r.acumulada, r.acumulada % 1 ? 1 : 0)} % de ${nodo.nombre}`}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="suave">Elija una empresa del mapa.</p>
          )}
        </Panel>
        <Panel
          titulo={c ? c.nombre : 'Detalle'}
          extra={c && c.id !== clienteId && <Link to={`/clientes/${c.id}`}>Abrir ficha</Link>}
        >
          {c ? (
            <Datos
              campos={[
                ['Documento', `${c.tipoDoc} ${c.documento}`],
                ['Sector', c.sector],
                ['Riesgo', c.riesgo],
                ['Productos', c.productos.length],
                ['Datos vigentes hasta', c.kycVence ? fecha(c.kycVence) : 'En trámite'],
              ]}
            />
          ) : (
            <p className="suave">
              Esta empresa hace parte del grupo, pero no tiene ficha en el CRM.
            </p>
          )}
        </Panel>
      </div>
      <Panel titulo="Cupos del grupo" extra={<small>Datos de Riesgo de crédito (simulados)</small>}>
        <Tabla
          rowKey="clave"
          dataSource={cupos}
          columns={[
            { title: 'Empresa', dataIndex: 'empresa' },
            { title: 'Cupo', dataIndex: 'producto' },
            {
              title: 'Aprobado',
              align: 'right',
              render: (_, q) => <span className="cifra">{millones(q.aprobado)}</span>,
            },
            {
              title: 'En uso',
              align: 'right',
              render: (_, q) => <span className="cifra">{millones(q.usado)}</span>,
            },
            {
              title: 'Disponible',
              align: 'right',
              render: (_, q) => <span className="cifra">{millones(q.aprobado - q.usado)}</span>,
            },
            { title: 'Vence', render: (_, q) => fecha(q.vence) },
          ]}
        />
      </Panel>
    </div>
  );
}
