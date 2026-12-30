import {
  ClockCircleOutlined,
  DownloadOutlined,
  FilePdfOutlined,
  RollbackOutlined,
  SettingOutlined,
  TeamOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { Button, Form } from 'antd';
import { useState, type ReactNode } from 'react';
import { NotaApi } from '@/components/Ayuda';
import { Barras, Cifras, Pagina, Panel } from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { Selector } from '@/components/Selector';
import { ETAPAS_OPORTUNIDAD } from '@/domain/datos';
import { duracion, HORA, millones, plural } from '@/domain/formato';
import { oportunidades } from '@/domain/metas';
import { calidad, clienteDe, productoDe, puede, visibles } from '@/domain/reglas';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import { descargarCsv } from '@/services/descargar';
import { porCausa } from './Servicio';

export function Reportes() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const [arma, setArma] = useState(false);
  const clientes = visibles(e, rol);
  const ids = new Set(clientes.map((c) => c.id));
  const vin = e.vinculaciones.filter((v) => ids.has(v.clienteId));
  const fin = vin.filter((v) => v.fin && v.estado === 'finalizada');
  const casos = e.casos.filter((c) => ids.has(c.clienteId));
  const prom = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
  const tramos = e.flujo[0].pasos
    .filter((p) => p.tipo !== 'notificacion')
    .map((p) => {
      const l = vin.flatMap((v) =>
        v.tramos.filter((t) => t.paso === p.nombre).map((t) => t.hasta - t.desde),
      );
      const m = prom(l);
      return {
        nombre: p.nombre,
        valor: m,
        texto: l.length ? duracion(m) : 'Sin datos',
        detalle: `${plural(l.length, 'medición', 'mediciones')}. Tiempo acordado: ${p.horas} h`,
      };
    });
  const dev = vin.flatMap((v) => v.devoluciones);
  const causas = [...new Set(dev.map((d) => d.causa))].map((nombre) => {
    const valor = dev.filter((d) => d.causa === nombre).length;
    return { nombre, valor, texto: `${valor}` };
  });
  const embudo = [
    ...ETAPAS_OPORTUNIDAD.map((n) => {
      const l = oportunidades(e, rol).filter((p) => p.etapa === n);
      return {
        nombre: n as string,
        valor: l.reduce((s, p) => s + p.valor, 0),
        detalle: plural(l.length, 'prospecto', 'prospectos'),
      };
    }),
  ].map((b) => ({ ...b, texto: millones(b.valor) }));
  const cerradas = e.cotizaciones.filter((c) => c.resultado !== 'Vigente');

  const exportar = () => {
    descargarCsv('vinculaciones-por-tramo.csv', [
      ['Vinculación', 'Cliente', 'Producto', 'Severidad', 'Estado', 'Tramo', 'Horas'],
      ...vin.flatMap((v) =>
        v.tramos.map((t) => [
          v.id,
          clienteDe(e, v.clienteId).nombre,
          productoDe(e, v.productoId).nombre,
          v.severidad,
          v.estado,
          t.paso,
          ((t.hasta - t.desde) / HORA).toFixed(1).replace('.', ','),
        ]),
      ),
    ]);
  };
  const graficas: Record<string, ReactNode> = {
    'Tiempo promedio por tramo': <Barras dice="Tiempo promedio por tramo" barras={tramos} />,
    'Embudo por valor': <Barras dice="Valor por etapa del embudo" barras={embudo} />,
    'Causas de las PQR': <Barras dice="PQR por causa" barras={porCausa(casos)} />,
    'Calidad del dato': (
      <Barras
        dice="Calidad del dato"
        max={100}
        barras={calidad(e, clientes).map((c) => ({ ...c, texto: `${c.valor} %` }))}
      />
    ),
    'Causas de devolución': causas.length ? (
      <Barras dice="Devoluciones por causa" barras={causas} />
    ) : (
      <p className="vacio">Todavía no hay devoluciones.</p>
    ),
  };
  const elegidas = e.tableros[rol] ?? Object.keys(graficas);
  return (
    <Pagina
      titulo="Reportes"
      subtitulo="Tablero gerencial con los datos de la demostración."
      extra={
        <span className="con-ayuda no-imprimir">
          <NotaApi con="powerbi" />
          <Button icon={<SettingOutlined />} onClick={() => setArma(true)}>
            Configurar tablero
          </Button>
          {puede(e, rol, 'reportes:exportar') && (
            <>
              <Button icon={<DownloadOutlined />} onClick={exportar}>
                Exportar tiempos (CSV)
              </Button>
              <Button icon={<FilePdfOutlined />} onClick={() => print()}>
                Guardar en PDF
              </Button>
            </>
          )}
        </span>
      }
    >
      <Cifras
        cifras={[
          {
            nombre: 'Clientes activos',
            valor: clientes.filter((c) => c.estado === 'activo').length,
            icono: <TeamOutlined />,
          },
          {
            nombre: 'Tiempo para vincular',
            icono: <ClockCircleOutlined />,
            valor: fin.length ? duracion(prom(fin.map((v) => v.fin! - v.inicio))) : 'Sin datos',
            detalle: 'Promedio, de registro a firma',
          },
          {
            nombre: 'Cotizaciones ganadas',
            icono: <TrophyOutlined />,
            valor: `${cerradas.length ? Math.round((cerradas.filter((c) => c.resultado === 'Ganada').length / cerradas.length) * 100) : 0} %`,
            detalle: `de ${cerradas.length} cerradas`,
          },
          {
            nombre: 'Devoluciones',
            valor: dev.length,
            detalle: 'en vinculaciones',
            icono: <RollbackOutlined />,
          },
        ]}
      />
      <div className="rejilla rejilla--dos">
        {elegidas.map((g) => (
          <Panel titulo={g} key={g}>
            {graficas[g]}
          </Panel>
        ))}
      </div>
      <DialogoForma<{ graficas: string[] }>
        titulo="Configurar tablero"
        boton="Guardar"
        abierto={arma}
        alCerrar={() => setArma(false)}
        inicial={{ graficas: elegidas }}
        alGuardar={(v) => ejecutar('configurarTablero', rol, rol, v.graficas)}
      >
        <Form.Item name="graficas" label="Gráficas, en el orden en que las quiere ver" rules={REQ}>
          <Selector mode="multiple" options={listaDe(Object.keys(graficas))} />
        </Form.Item>
      </DialogoForma>
    </Pagina>
  );
}
