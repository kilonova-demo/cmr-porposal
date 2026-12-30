import { Button, Form, InputNumber } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NotaApi } from '@/components/Ayuda';
import { useAvisos } from '@/hooks/useAvisos';
import { Etiqueta, Panel, Tabla, Verificacion } from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { Selector } from '@/components/Selector';
import { fechaHora, numero } from '@/domain/formato';
import { clienteDe, productoDe, puede, revisarInstruccion, visibles } from '@/domain/reglas';
import type { Operacion } from '@/domain/tipos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';

type Instruccion = Pick<Operacion, 'clienteId' | 'productoId' | 'monto' | 'ordenante' | 'canal'>;
const TONO = { 'Instrucción recibida': 'azul', Confirmada: 'violeta', Cumplida: 'verde' } as const;
export const EstadoOperacion = ({ o }: { o: Operacion }) => (
  <Etiqueta tono={TONO[o.estado]}>{o.estado}</Etiqueta>
);
export function MontoOperacion({ o }: { o: Operacion }) {
  const divisa = productoDe(useEstado(), o.productoId).base > 100;
  return (
    <span className="cifra">
      {divisa ? 'US$' : '$'} {numero(o.monto)}
    </span>
  );
}

/** Campos y revisión de quién ordena, mientras se escribe. */
function Campos() {
  const e = useEstado();
  const rol = useRol();
  const f = Form.useFormInstance<Instruccion>();
  const v = Form.useWatch([], f) as Partial<Instruccion> | undefined;
  const activos = visibles(e, rol).filter((c) => c.estado === 'activo');
  const c = e.clientes.find((x) => x.id === v?.clienteId);
  return (
    <>
      <Form.Item name="clienteId" label="Cliente" rules={REQ}>
        <Selector
          options={activos.map((x) => ({ value: x.id, label: x.nombre }))}
          onChange={() => f.setFieldValue('ordenante', undefined)}
        />
      </Form.Item>
      <Form.Item name="ordenante" label="Quién da la instrucción" rules={REQ}>
        <Selector
          disabled={!c}
          options={listaDe([...new Set(c?.relaciones.map((r) => r.persona) ?? [])])}
        />
      </Form.Item>
      <div className="forma__par">
        <Form.Item name="productoId" label="Producto" rules={REQ}>
          <Selector options={e.productos.map((x) => ({ value: x.id, label: x.nombre }))} />
        </Form.Item>
        <Form.Item name="monto" label="Monto" rules={REQ}>
          <InputNumber min={1} />
        </Form.Item>
      </div>
      <Form.Item name="canal" label="Canal" rules={REQ}>
        <Selector options={listaDe(['Correo', 'Teléfono', 'Portal', 'WhatsApp Business'])} />
      </Form.Item>
      {v?.ordenante && <Verificacion lista={revisarInstruccion(e, v)} />}
    </>
  );
}

export function Operaciones() {
  const ejecutar = useEjecutar();
  const e = useEstado();
  const rol = useRol();
  const { message } = useAvisos();
  const [nueva, setNueva] = useState(false);
  const mios = new Set(visibles(e, rol).map((c) => c.id));
  const edita = puede(e, rol, 'comercial:editar');
  return (
    <Panel
      titulo="Operaciones"
      extra={
        <span className="con-ayuda">
          <NotaApi con="calypso" />
          {puede(e, rol, 'comercial:crear') && (
            <Button type="primary" onClick={() => setNueva(true)}>
              Registrar instrucción
            </Button>
          )}
        </span>
      }
    >
      <Tabla<Operacion>
        rowKey="id"
        dataSource={e.operaciones.filter((o) => mios.has(o.clienteId))}
        columns={[
          {
            title: 'Operación',
            render: (_, o) => (
              <>
                {o.id}
                <br />
                <small>{fechaHora(o.recibida)}</small>
              </>
            ),
          },
          {
            title: 'Cliente',
            render: (_, o) => (
              <Link to={`/clientes/${o.clienteId}`}>{clienteDe(e, o.clienteId).nombre}</Link>
            ),
          },
          { title: 'Producto', render: (_, o) => productoDe(e, o.productoId).nombre },
          { title: 'Monto', align: 'right', render: (_, o) => <MontoOperacion o={o} /> },
          {
            title: 'Ordena',
            render: (_, o) => (
              <>
                {o.ordenante}
                <br />
                <small>{o.canal}</small>
              </>
            ),
          },
          {
            title: 'Estado',
            render: (_, o) => (
              <>
                <EstadoOperacion o={o} />
                <br />
                <small>{o.referencia ?? 'Sin enviar a Calypso'}</small>
              </>
            ),
          },
          {
            title: 'Acciones',
            render: (_, o) =>
              edita &&
              !o.referencia && (
                <Button
                  size="small"
                  onClick={async () => {
                    await ejecutar('confirmarOperacion', rol, o.id);
                    message.success('Operación confirmada. Calypso devolvió su número.');
                  }}
                >
                  Confirmar
                </Button>
              ),
          },
        ]}
      />
      <DialogoForma<Instruccion>
        titulo="Registrar instrucción"
        boton="Registrar"
        abierto={nueva}
        alCerrar={() => setNueva(false)}
        inicial={{ clienteId: 'andamar-puertos', productoId: 'forward', canal: 'Correo' }}
        alGuardar={async (v) => {
          const mal = revisarInstruccion(e, v).filter((x) => !x.ok);
          if (mal.length) {
            message.error(`No se registró. ${mal.map((x) => x.texto).join(', ')}: no cumple.`);
            return false;
          }
          await ejecutar('recibirInstruccion', rol, v);
          message.success('Instrucción registrada. Falta confirmarla.');
        }}
      >
        <Campos />
      </DialogoForma>
    </Panel>
  );
}
