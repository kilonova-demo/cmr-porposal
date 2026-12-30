import { EyeOutlined, ZoomInOutlined, ZoomOutOutlined } from '@ant-design/icons';
import { Button, Modal } from 'antd';
import { useState } from 'react';
import { fecha, pesos } from '@/domain/formato';
import type { Cliente } from '@/domain/tipos';
import { useArchivo } from '@/hooks/useCrm';
import { useEstado } from '@/hooks/useCrm';
import { Datos } from './comunes';
import './Visor.css';

interface Hoja {
  titulo: string;
  filas: [string, string][];
  texto?: string;
}
/** Contenido ficticio de cada documento, con los datos del cliente. No imita formatos oficiales. */
function hojas(tipo: string, c: Cliente): Hoja[] {
  const d = c.datos;
  const plata = (x?: string) => (x ? pesos(Number(x)) : 'Sin dato');
  const base: [string, string][] = [
    ['Nombre', c.nombre],
    ['Documento', `${c.tipoDoc} ${c.documento}`],
  ];
  const rep = c.relaciones.find((r) => r.rol === 'Representante legal');
  const socios = c.relaciones.filter((r) => r.participacion || r.beneficiario);
  const t = tipo.toLowerCase();
  if (t.includes('accionaria'))
    return [
      {
        titulo: tipo,
        filas: socios.map((r) => [
          r.persona,
          [r.participacion && `${r.participacion} %`, r.beneficiario && 'beneficiario final']
            .filter(Boolean)
            .join(', '),
        ]),
        texto: 'La participación se presenta hasta llegar a la persona natural.',
      },
    ];
  if (t.includes('financier'))
    return [
      {
        titulo: tipo,
        filas: [
          ...base,
          ['Ingresos anuales', plata(d.ingresos)],
          ['Activos', plata(d.activos)],
          ['Pasivos', plata(d.pasivos)],
        ],
      },
      {
        titulo: 'Notas',
        filas: [['Origen de los fondos', d.origen ?? 'Sin dato']],
        texto: 'Cifras ficticias para la demostración.',
      },
    ];
  if (t.includes('identidad'))
    return [
      {
        titulo: tipo,
        filas: rep
          ? [
              ['Nombre', rep.persona],
              ['Documento', rep.documento],
              ['Relación', rep.rol],
            ]
          : base,
      },
    ];
  if (/contrato|anexo|isda|reglamento/.test(t))
    return [
      {
        titulo: tipo,
        filas: [...base, ['Firma', rep?.persona ?? c.nombre]],
        texto:
          'Las partes acuerdan las condiciones generales del producto, sus obligaciones y la forma de terminarlo. El texto definitivo lo entrega el área Jurídica.',
      },
      {
        titulo: 'Condiciones y firma',
        filas: [['Medio de firma', 'Firma electrónica con AutenTIC']],
        texto: 'Espacio reservado para la firma del cliente y de la entidad.',
      },
    ];
  return [
    {
      titulo: tipo,
      filas: [
        ...base,
        ['Actividad', d.actividad ?? d.ocupacion ?? c.sector],
        ['Dirección', d.direccion ?? 'Sin dato'],
        ['Ciudad', d.ciudad ?? c.ciudad],
        ['Representante legal', rep?.persona ?? 'No aplica'],
      ],
    },
  ];
}

interface Props {
  tipo: string;
  cliente: Cliente;
  archivo?: string;
  /** El documento lo cargó quien usa la maqueta */
  propio?: boolean;
  cargado?: number;
}
function Contenido({ tipo, cliente: c, archivo, propio, cargado }: Props) {
  const [zoom, setZoom] = useState(1);
  const { data: mio, isPending } = useArchivo(c.id, tipo, !!propio);
  const l = hojas(tipo, c);
  return (
    <div className="visor">
      <div className="visor__mesa" tabIndex={0} role="region" aria-label={`Contenido de ${tipo}`}>
        {mio ? (
          mio.tipo === 'application/pdf' ? (
            <iframe className="visor__archivo" src={mio.url} title={tipo} />
          ) : (
            <img className={`visor__imagen visor__zoom--${zoom}`} src={mio.url} alt={tipo} />
          )
        ) : propio && isPending ? (
          <p className="vacio">Abriendo el archivo.</p>
        ) : propio ? (
          <p className="vacio">
            El archivo se perdió al recargar la página, porque nunca sale de su equipo. Cárguelo de
            nuevo para verlo.
          </p>
        ) : (
          l.map((h, i) => (
            <article className={`visor__hoja visor__zoom--${zoom}`} key={h.titulo}>
              <span className="visor__marca" aria-hidden>
                Ejemplo
              </span>
              <h3>{h.titulo}</h3>
              <dl>
                {h.filas.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              {h.texto && <p>{h.texto}</p>}
              <small>
                Documento ficticio. Página {i + 1} de {l.length}
              </small>
            </article>
          ))
        )}
      </div>
      <aside className="visor__lado">
        <div className="acciones">
          <Button
            icon={<ZoomOutOutlined />}
            aria-label="Alejar"
            disabled={zoom === 0 || mio?.tipo === 'application/pdf'}
            onClick={() => setZoom(zoom - 1)}
          />
          <Button
            icon={<ZoomInOutlined />}
            aria-label="Acercar"
            disabled={zoom === 2 || mio?.tipo === 'application/pdf'}
            onClick={() => setZoom(zoom + 1)}
          />
        </div>
        <h3>Compare con los datos registrados</h3>
        <Datos
          campos={[
            ['Cliente', c.nombre],
            ['Documento', `${c.tipoDoc} ${c.documento}`],
            ['Archivo', archivo],
            ['Cargado', cargado && fecha(cargado)],
          ]}
        />
      </aside>
    </div>
  );
}

/** Botón «Ver» de cualquier documento. Abre el contenido sin descargarlo. */
export function VerDocumento(p: Props) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button
        size="small"
        icon={<EyeOutlined />}
        onClick={() => setAbierto(true)}
        aria-label={`Ver ${p.tipo}`}
      >
        Ver
      </Button>
      <Modal
        title={p.tipo}
        open={abierto}
        onCancel={() => setAbierto(false)}
        footer={null}
        width={920}
        destroyOnHidden
      >
        <Contenido {...p} />
      </Modal>
    </>
  );
}

/** Mismo botón cuando solo se conoce el cliente. */
export function VerContrato({ clienteId, tipo }: { clienteId: string; tipo: string }) {
  const c = useEstado().clientes.find((x) => x.id === clienteId)!;
  return <VerDocumento cliente={c} tipo={tipo} archivo={`${tipo}.pdf`} />;
}
