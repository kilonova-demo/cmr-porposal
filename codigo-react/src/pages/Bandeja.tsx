import { ArrowRightOutlined, CheckCircleOutlined, SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Checkbox, Form, Input, Pagination, Segmented } from 'antd';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Etiqueta, IndicadorPlazo, Pagina, Panel } from '@/components/comunes';
import { DialogoForma, listaDe, REQ } from '@/components/DialogoForma';
import { Selector } from '@/components/Selector';
import {
  ACCIONES_GRUPO,
  agrupar,
  AGRUPAR,
  ORDEN_ACCIONES,
  PLAZOS,
  type Agrupar,
  type NivelBandeja,
} from '@/domain/bandeja';
import { CAUSAS_PQR } from '@/domain/datos';
import { DIA, llano, plural } from '@/domain/formato';
import { pendientes, type AccionGrupo, type Pendiente } from '@/domain/reglas';
import { enPantalla } from '@/i18n/idioma';
import { useAvisos } from '@/hooks/useAvisos';
import { useEjecutar, useEstado } from '@/hooks/useCrm';
import { useRol } from '@/providers/SesionProvider';
import './Bandeja.css';

interface DatosGrupo {
  texto?: string;
  causa?: string;
  fecha?: string;
}
interface Resultado {
  hechas: number;
  fallidas: { clave: string; cliente: string; ruta: string; motivo: string }[];
}
const TAMANOS = [10, 25, 50];
const contar = (l: Pendiente[], de: (p: Pendiente) => string) => {
  const m = new Map<string, number>();
  l.forEach((p) => m.set(de(p), (m.get(de(p)) ?? 0) + 1));
  return [...m].sort((a, b) => b[1] - a[1]);
};

/** Todo lo que el perfil tiene por hacer. Los filtros van en la dirección: al volver de una tarea siguen puestos. */
export function Bandeja() {
  const e = useEstado();
  const rol = useRol();
  const [params, setParams] = useSearchParams();
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [accion, setAccion] = useState<AccionGrupo>();
  const [resultado, setResultado] = useState<Resultado>();
  const lee = (k: string) => params.get(k) ?? '';
  /** Cambiar un filtro vuelve a la primera página. */
  const poner = (cambios: Record<string, string | undefined>) =>
    setParams(
      (previo) => {
        const n = new URLSearchParams(previo);
        n.delete('pagina');
        Object.entries(cambios).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
        return n;
      },
      { replace: true },
    );

  const todas = pendientes(e, rol);
  const tipo = lee('tipo');
  const tarea = lee('tarea');
  const cliente = lee('cliente');
  const nivel = lee('plazo');
  const por = lee('por') in AGRUPAR ? (lee('por') as Agrupar) : undefined;
  const q = llano(lee('q').trim());

  const delTipo = todas.filter((p) => !tipo || p.tipo === tipo);
  const antesDePlazo = delTipo.filter(
    (p) =>
      (!tarea || p.tarea === tarea) &&
      (!cliente || p.cliente === cliente) &&
      llano(`${enPantalla(p.titulo)} ${p.detalle} ${p.cliente}`).includes(q),
  );
  const filtradas = antesDePlazo.filter((p) => !nivel || p.nivel === nivel);
  const grupos = por ? agrupar(filtradas, por) : [{ nombre: '', tareas: filtradas }];
  const enOrden = grupos.flatMap((g) => g.tareas);

  const porPagina = Number(lee('ver')) || TAMANOS[0];
  const paginas = Math.max(1, Math.ceil(enOrden.length / porPagina));
  const pagina = Math.min(Number(lee('pagina')) || 1, paginas);
  const enPagina = new Set(enOrden.slice((pagina - 1) * porPagina, pagina * porPagina));

  // Solo cuentan las que siguen a la vista: un filtro no deja nada marcado por detrás
  const elegibles = filtradas.filter((p) => p.acciones.length);
  const sel = elegibles.filter((p) => marcadas.includes(p.clave));
  const claves = new Set(sel.map((p) => p.clave));
  const marcar = (l: Pendiente[], si: boolean) => {
    const ids = l.map((p) => p.clave);
    setMarcadas(
      si ? [...new Set([...claves, ...ids])] : [...claves].filter((x) => !ids.includes(x)),
    );
  };
  const admiten = (a: AccionGrupo) => sel.filter((p) => p.acciones.includes(a));
  const acciones = ORDEN_ACCIONES.filter((a) => admiten(a).length);
  const hayFiltros = [tarea, cliente, nivel, q].some(Boolean);

  /** Marca todas las de una lista, estén o no en esta página. */
  const casilla = (l: Pendiente[], dice: string, texto?: string) => {
    const pueden = l.filter((p) => p.acciones.length);
    const n = pueden.filter((p) => claves.has(p.clave)).length;
    return (
      <Checkbox
        disabled={!pueden.length}
        checked={!!n && n === pueden.length}
        indeterminate={!!n && n < pueden.length}
        onChange={(x) => marcar(pueden, x.target.checked)}
        aria-label={dice}
      >
        {texto}
      </Checkbox>
    );
  };

  return (
    <Pagina
      titulo="Bandeja"
      subtitulo={
        todas.length
          ? `${plural(todas.length, 'tarea', 'tareas')} por hacer, de la más urgente a la menos.`
          : 'Está al día.'
      }
    >
      <div className="bandeja">
        <nav className="bandeja__tipos" aria-label="Tipología">
          {[['', todas.length] as const, ...contar(todas, (p) => p.tipo)].map(([t, n]) => (
            <button
              type="button"
              key={t}
              className={`bandeja__tipo ${t === tipo ? 'bandeja__tipo--activo' : ''}`}
              aria-pressed={t === tipo}
              onClick={() => poner({ tipo: t, tarea: undefined, cliente: undefined })}
            >
              <span>{t || 'Todas'}</span>
              <strong>{n}</strong>
            </button>
          ))}
        </nav>
        <Panel>
          <div className="bandeja__filtros">
            <Input
              className="bandeja__buscar"
              prefix={<SearchOutlined />}
              placeholder="Cliente, tarea o número"
              aria-label="Buscar en la bandeja"
              value={lee('q')}
              onChange={(x) => poner({ q: x.target.value })}
              allowClear
            />
            <Selector
              className="bandeja__lista"
              allowClear
              placeholder="Todas las tareas"
              aria-label="Filtrar por tarea"
              value={tarea || undefined}
              onChange={(x: string) => poner({ tarea: x })}
              options={contar(delTipo, (p) => p.tarea).map(([value, n]) => ({
                value,
                label: `${value} (${n})`,
              }))}
            />
            <Selector
              className="bandeja__lista"
              allowClear
              placeholder="Todos los clientes"
              aria-label="Filtrar por cliente"
              value={cliente || undefined}
              onChange={(x: string) => poner({ cliente: x })}
              options={contar(delTipo, (p) => p.cliente)
                .sort((a, b) => a[0].localeCompare(b[0], 'es'))
                .map(([value, n]) => ({ value, label: `${value} (${n})` }))}
            />
            <Selector
              className="bandeja__lista"
              allowClear
              placeholder="Sin agrupar"
              aria-label="Agrupar por"
              value={por}
              onChange={(x: string) => poner({ por: x })}
              options={Object.entries(AGRUPAR).map(([value, { nombre }]) => ({
                value,
                label: `Por ${nombre.toLowerCase()}`,
              }))}
            />
            <Segmented
              className="bandeja__plazos"
              aria-label="Vencimiento"
              value={nivel}
              onChange={(x) => poner({ plazo: x })}
              options={[
                { value: '', label: `Todas ${antesDePlazo.length}` },
                ...(Object.keys(PLAZOS) as NivelBandeja[]).map((value) => ({
                  value,
                  label: `${PLAZOS[value]} ${antesDePlazo.filter((p) => p.nivel === value).length}`,
                })),
              ]}
            />
          </div>

          {resultado && (
            <Alert
              className="bandeja__resultado"
              type="warning"
              showIcon
              closable
              onClose={() => setResultado(undefined)}
              message={`${plural(resultado.fallidas.length, 'tarea sigue', 'tareas siguen')} en su bandeja`}
              description={
                <ul>
                  {resultado.fallidas.map((f) => (
                    <li key={f.clave}>
                      <Link to={f.ruta}>{f.cliente}</Link>: {f.motivo.toLowerCase()}
                    </li>
                  ))}
                </ul>
              }
            />
          )}

          {!!filtradas.length && (
            <div className="bandeja__cabeza">
              {casilla(
                filtradas,
                'Marcar todas las tareas filtradas',
                `Marcar las ${elegibles.length} que se resuelven en grupo`,
              )}
              {elegibles.length < filtradas.length && (
                <small>
                  {plural(filtradas.length - elegibles.length, 'se abre', 'se abren')} y se{' '}
                  {filtradas.length - elegibles.length === 1 ? 'decide' : 'deciden'} una a una
                </small>
              )}
            </div>
          )}

          {!!sel.length && (
            <div className="grupal" role="region" aria-label="Acciones para las tareas marcadas">
              <strong role="status">{plural(sel.length, 'marcada', 'marcadas')}</strong>
              {acciones.map((a, i) => (
                <Button key={a} type={i ? 'default' : 'primary'} onClick={() => setAccion(a)}>
                  {ACCIONES_GRUPO[a].boton} {admiten(a).length}
                </Button>
              ))}
              <Button type="text" onClick={() => setMarcadas([])}>
                Quitar marcas
              </Button>
            </div>
          )}

          {grupos.map((g) => {
            const visibles = g.tareas.filter((p) => enPagina.has(p));
            if (!visibles.length) return null;
            const urgentes = g.tareas.filter((p) => p.nivel !== 'normal').length;
            return (
              <section className="bandeja__grupo" key={g.nombre} aria-label={g.nombre || 'Tareas'}>
                {por && (
                  <header className="bandeja__titulo">
                    {casilla(g.tareas, `Marcar el grupo ${g.nombre}`)}
                    <h3>{g.nombre}</h3>
                    <small>
                      {plural(g.tareas.length, 'tarea', 'tareas')}
                      {!!urgentes && `, ${plural(urgentes, 'urgente', 'urgentes')}`}
                    </small>
                  </header>
                )}
                <ul className="bandeja__tareas">
                  {visibles.map((p) => (
                    <li
                      key={p.clave}
                      className={`tarea ${claves.has(p.clave) ? 'tarea--marcada' : ''}`}
                    >
                      {p.acciones.length ? (
                        <Checkbox
                          checked={claves.has(p.clave)}
                          onChange={(x) => marcar([p], x.target.checked)}
                          aria-label={`Marcar ${p.titulo}, ${p.cliente}`}
                        />
                      ) : (
                        <span className="tarea__sin" />
                      )}
                      <span className="tarea__texto">
                        <Link to={p.ruta}>{p.titulo}</Link>
                        <small>{p.detalle}</small>
                      </span>
                      <Etiqueta>{p.tipo}</Etiqueta>
                      <IndicadorPlazo plazo={p} />
                      <ArrowRightOutlined className="tarea__flecha" aria-hidden />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          {!filtradas.length && (
            <div className="vacio">
              <p>
                {todas.length ? (
                  'Ninguna tarea coincide con estos filtros.'
                ) : (
                  <>
                    <CheckCircleOutlined /> No tiene nada pendiente.
                  </>
                )}
              </p>
              {(hayFiltros || tipo) && (
                <Button onClick={() => setParams({}, { replace: true })}>Quitar filtros</Button>
              )}
            </div>
          )}
          <Pagination
            className="bandeja__paginas"
            current={pagina}
            pageSize={porPagina}
            total={enOrden.length}
            showSizeChanger
            pageSizeOptions={TAMANOS}
            hideOnSinglePage={enOrden.length <= TAMANOS[0]}
            showTotal={(t, [a, b]) => `${a} a ${b} de ${t}`}
            onChange={(n, ver) =>
              poner({
                ver: ver === TAMANOS[0] ? undefined : String(ver),
                pagina: n > 1 && ver === porPagina ? String(n) : undefined,
              })
            }
          />
        </Panel>
      </div>
      {accion && (
        <DialogoGrupo
          accion={accion}
          tareas={admiten(accion)}
          marcadas={sel.length}
          alCerrar={() => setAccion(undefined)}
          alTerminar={(r) => {
            // Las que no pasaron quedan marcadas para abrirlas o devolverlas
            setMarcadas(r.fallidas.map((f) => f.clave));
            setResultado(r.fallidas.length ? r : undefined);
          }}
        />
      )}
    </Pagina>
  );
}

function DialogoGrupo({
  accion,
  tareas,
  marcadas,
  alCerrar,
  alTerminar,
}: {
  accion: AccionGrupo;
  tareas: Pendiente[];
  marcadas: number;
  alCerrar: () => void;
  alTerminar: (r: Resultado) => void;
}) {
  const e = useEstado();
  const rol = useRol();
  const ejecutar = useEjecutar();
  const { message } = useAvisos();
  const { boton, hecho, explica } = ACCIONES_GRUPO[accion];
  const conTexto = {
    aprobar: 'Comentario',
    devolver: 'Motivo',
    escalar: 'Motivo',
    responder: 'Respuesta para los clientes',
    cerrar: 'Solución o justificación',
  }[accion as string];
  const fuera = marcadas - tareas.length;
  return (
    <DialogoForma<DatosGrupo>
      abierto
      titulo={`${boton}: ${plural(tareas.length, 'tarea', 'tareas')}`}
      boton={`${boton} ${tareas.length}`}
      alCerrar={alCerrar}
      alGuardar={async (d) => {
        const r = await ejecutar(
          'resolverGrupo',
          rol,
          tareas.map((p) => p.clave),
          accion,
          d,
        );
        if (r.hechas) message.success(plural(r.hechas, ...hecho));
        alTerminar(r);
      }}
    >
      <ul className="resumen-grupo">
        {contar(tareas, (p) => p.tarea).map(([nombre, n]) => (
          <li key={nombre}>
            <span>{nombre}</span>
            <strong>{n}</strong>
          </li>
        ))}
      </ul>
      <p className="resumen-grupo__nota">
        {explica}
        {!!fuera &&
          ` ${plural(fuera, 'tarea marcada no admite', 'tareas marcadas no admiten')} esta acción y no ${fuera === 1 ? 'cambia' : 'cambian'}.`}
      </p>
      {accion === 'cerrar' && tareas.some((p) => p.pqr) && (
        <Form.Item name="causa" label="Causa de las PQR" rules={REQ}>
          <Selector options={listaDe(CAUSAS_PQR)} />
        </Form.Item>
      )}
      {accion === 'reprogramar' && (
        <Form.Item name="fecha" label="Nueva fecha" rules={REQ}>
          <Input type="date" min={new Date(e.ahora + DIA).toISOString().slice(0, 10)} />
        </Form.Item>
      )}
      {conTexto && (
        <Form.Item name="texto" label={conTexto} rules={REQ}>
          <Input.TextArea rows={3} />
        </Form.Item>
      )}
    </DialogoForma>
  );
}
