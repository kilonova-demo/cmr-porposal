import { DownloadOutlined } from '@ant-design/icons';
import { Button, Modal } from 'antd';
import { useState } from 'react';
import { Datos, Etiqueta, Panel, Tabla } from '@/components/comunes';
import { EVENTOS, openApi, PUNTOS, type Punto } from '@/domain/api';
import { fechaHora } from '@/domain/formato';
import { useEstado } from '@/hooks/useCrm';
import { descargar } from '@/services/descargar';
import './ApiEventos.css';

/** Lo que el CRM ofrece a otros sistemas y canales. Es una propuesta: no hay un servidor detrás. */
export function ApiEventos() {
  const e = useEstado();
  const [punto, setPunto] = useState<Punto>();
  const envios = e.auditoria
    .flatMap((x) => {
      const ev = EVENTOS.find((y) => y.acciones.includes(x.accion));
      return ev ? [{ ...x, evento: ev.id }] : [];
    })
    .slice(0, 8);
  return (
    <div className="pagina">
      <Panel
        titulo="API del CRM"
        extra={
          <Button
            icon={<DownloadOutlined />}
            onClick={() =>
              descargar('crm-openapi.json', JSON.stringify(openApi(e), null, 2), 'application/json')
            }
          >
            Descargar OpenAPI
          </Button>
        }
      >
        <p className="suave">
          Para que Corficolombiana conecte sus canales. Los valores son una propuesta y se acuerdan
          en el diseño.
        </p>
        <br />
        <Datos
          campos={[
            ['Acceso', 'OAuth 2.0, con un alcance por aplicación'],
            ['Límite propuesto', '600 solicitudes por minuto'],
            ['Versiones', 'En la ruta: /v1. Una versión anterior convive 12 meses'],
            ['Ambiente de pruebas', 'Separado, con datos ficticios'],
          ]}
        />
        <br />
        <Tabla<Punto>
          rowKey="ruta"
          dataSource={PUNTOS}
          columns={[
            {
              title: 'Punto de acceso',
              render: (_, p) => (
                <span className="punto">
                  <Etiqueta tono={p.metodo === 'GET' ? 'azul' : 'violeta'}>{p.metodo}</Etiqueta>
                  <code>{p.ruta}</code>
                </span>
              ),
            },
            { title: 'Para qué', dataIndex: 'uso' },
            { title: 'Alcance', render: (_, p) => <code>{p.alcance}</code> },
            {
              title: 'Acciones',
              render: (_, p) => (
                <Button size="small" onClick={() => setPunto(p)} aria-label={`Probar ${p.ruta}`}>
                  Probar
                </Button>
              ),
            },
          ]}
        />
      </Panel>
      <div className="rejilla rejilla--dos">
        <Panel titulo="Eventos que envía">
          <ul className="renglones">
            {EVENTOS.map((x) => (
              <li key={x.id}>
                <span className="renglones__texto">
                  <code>{x.id}</code>
                  <small>{x.cuando}</small>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel titulo="Últimos envíos">
          {envios.length ? (
            <ul className="renglones">
              {envios.map((x) => (
                <li key={x.n}>
                  <span className="renglones__texto">
                    <code>{x.evento}</code>
                    <small>
                      {x.objeto}, {fechaHora(x.fecha)}
                    </small>
                  </span>
                  <Etiqueta tono="verde">Simulado</Etiqueta>
                </li>
              ))}
            </ul>
          ) : (
            <p className="vacio">
              Convierta un prospecto o confirme una operación para ver un envío.
            </p>
          )}
        </Panel>
      </div>
      <Modal
        title={punto?.uso}
        open={!!punto}
        onCancel={() => setPunto(undefined)}
        footer={null}
        width={640}
      >
        {punto && (
          <div className="pagina">
            <span className="punto">
              <Etiqueta tono="verde">200</Etiqueta>
              <code>
                {punto.metodo} {punto.ruta}
              </code>
            </span>
            <pre className="respuesta" tabIndex={0}>
              {JSON.stringify(punto.ejemplo(e), null, 2)}
            </pre>
            <small>Respuesta simulada con los datos de esta sesión.</small>
          </div>
        )}
      </Modal>
    </div>
  );
}
