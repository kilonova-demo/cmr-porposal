import { Form, Modal, type FormInstance } from 'antd';
import { useState, type ReactNode } from 'react';

interface Props<T> {
  titulo: string;
  abierto: boolean;
  boton: string;
  peligro?: boolean;
  inicial?: Partial<T>;
  alCerrar: () => void;
  /** Devolver false deja la ventana abierta */
  alGuardar: (v: T) => unknown;
  children: ReactNode | ((f: FormInstance<T>) => ReactNode);
}

/** Ventana con formulario. Se limpia al cerrar. */
export function DialogoForma<T extends object>({
  titulo,
  abierto,
  boton,
  peligro,
  inicial,
  alCerrar,
  alGuardar,
  children,
}: Props<T>) {
  const [f] = Form.useForm<T>();
  const [guardando, setGuardando] = useState(false);
  return (
    <Modal
      title={titulo}
      open={abierto}
      onCancel={alCerrar}
      okText={boton}
      cancelText="Cancelar"
      confirmLoading={guardando}
      okButtonProps={{ danger: peligro }}
      onOk={() => f.submit()}
      destroyOnHidden
    >
      <Form<T>
        form={f}
        layout="vertical"
        preserve={false}
        initialValues={inicial as never}
        requiredMark="optional"
        onFinish={async (v) => {
          setGuardando(true);
          try {
            if ((await alGuardar(v)) !== false) alCerrar();
          } catch {
            // El aviso ya salió: la ventana queda abierta para intentar de nuevo
          } finally {
            setGuardando(false);
          }
        }}
      >
        {typeof children === 'function' ? children(f) : children}
      </Form>
    </Modal>
  );
}
export const REQ = [{ required: true, message: 'Complete este dato' }];
export const listaDe = (l: readonly string[]) => l.map((value) => ({ value, label: value }));
