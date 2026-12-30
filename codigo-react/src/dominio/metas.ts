import { DIA, HORA, millones, numero } from './formato';
import { calidad, plazoCaso, productoDe, usuarioDe, visibles } from './reglas';
import type { Cotizacion, Estado, Meta, Rol } from './tipos';

/** Primer instante del mes en curso, hora de Bogotá. */
const inicioDeMes = (ahora: number) => {
  const d = new Date(ahora - 5 * HORA);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) + 5 * HORA;
};
const finDeTrimestre = (ahora: number) => {
  const d = new Date(ahora - 5 * HORA);
  return Date.UTC(d.getUTCFullYear(), Math.floor(d.getUTCMonth() / 3) * 3 + 3, 1) + 5 * HORA;
};
const promedio = (l: number[]) => (l.length ? l.reduce((s, x) => s + x, 0) / l.length : undefined);
const porcentaje = (n: number, t: number) => (t ? Math.round((n / t) * 100) : undefined);

/** Valor de la cotización en pesos. El forward se cotiza en dólares. */
const enPesos = (e: Estado, c: Cotizacion) =>
  productoDe(e, c.productoId).base > 100 ? c.monto * c.precio : c.monto;
const ganadasDelMes = (e: Estado) =>
  e.cotizaciones.filter((c) => c.resultado === 'Ganada' && c.consultada >= inicioDeMes(e.ahora));

export const cerradoPor = (e: Estado) => {
  const m = new Map<string, number>();
  ganadasDelMes(e).forEach((c) => m.set(c.por, (m.get(c.por) ?? 0) + enPesos(e, c)));
  return [...m].sort((a, b) => b[1] - a[1]);
};

/** El avance sale de los datos del CRM. Nadie lo escribe a mano. */
const MEDIDAS: Record<string, (e: Estado) => number | undefined> = {
  cerrado: (e) => new Map(cerradoPor(e)).get(usuarioDe(e, 'comercial').nombre) ?? 0,
  embudo: (e) => oportunidades(e, 'comercial').reduce((s, p) => s + p.valor, 0),
  reuniones: (e) =>
    e.interacciones.filter(
      (i) =>
        ['Reunión', 'Visita'].includes(i.tipo) &&
        i.por === usuarioDe(e, 'comercial').nombre &&
        i.fecha >= inicioDeMes(e.ahora),
    ).length,
  cartera: (e) =>
    calidad(e, visibles(e, 'comercial')).find((c) => c.nombre === 'Oportunidad')?.valor,
  equipo: (e) => cerradoPor(e).reduce((s, [, v]) => s + v, 0),
  pronostico: (e) =>
    oportunidades(e, 'gerencia')
      .filter((p) => Date.parse(p.fechaEsperada) < finDeTrimestre(e.ahora))
      .reduce((s, p) => s + (p.valor * p.probabilidad) / 100, 0),
  conversion: (e) => {
    const l = e.cotizaciones.filter((c) => c.resultado !== 'Vigente');
    return porcentaje(l.filter((c) => c.resultado === 'Ganada').length, l.length);
  },
  aprobacion: (e) =>
    promedio(
      e.vinculaciones
        .flatMap((v) => v.pasos)
        .filter((p) => p.responsable === 'gerencia' && p.desde && p.hasta)
        .map((p) => (p.hasta! - p.desde!) / HORA),
    ),
  vincular: (e) =>
    promedio(
      e.vinculaciones
        .filter((v) => v.estado === 'finalizada')
        .map((v) => (v.fin! - v.inicio) / HORA),
    ),
  tramos: (e) => {
    const l = e.vinculaciones
      .flatMap((v) => v.pasos)
      .filter((p) => p.estado === 'hecho' && p.desde && p.hasta);
    return porcentaje(l.filter((p) => p.hasta! - p.desde! <= p.horas * HORA).length, l.length);
  },
  devueltas: (e) => e.vinculaciones.filter((v) => v.devoluciones.length).length,
  vencidos: (e) =>
    visibles(e, 'cumplimiento').filter(
      (c) => c.estado === 'activo' && c.kycVence && Date.parse(c.kycVence) + DIA < e.ahora,
    ).length,
  respuesta: (e) => {
    const l = e.casos.filter((c) => c.cerrado);
    return porcentaje(l.filter((c) => plazoCaso(c, e.ahora).restante >= 0).length, l.length);
  },
  demora: (e) =>
    promedio(e.casos.filter((c) => c.cerrado).map((c) => (c.cerrado! - c.creado) / HORA)),
  porVencer: (e) =>
    e.casos.filter((c) => ['aviso', 'vencido'].includes(plazoCaso(c, e.ahora).nivel)).length,
};

/** Negocios abiertos. Gestión comercial ve los suyos y los demás perfiles, los de todo el equipo. */
export const oportunidades = (e: Estado, rol: Rol) =>
  e.prospectos.filter(
    (p) =>
      !p.clienteId &&
      !p.perdida &&
      (rol !== 'comercial' || p.responsable === usuarioDe(e, rol).nombre),
  );

export const conUnidad = (m: Meta, n: number) =>
  ({
    pesos: millones(n),
    cantidad: numero(n),
    porcentaje: `${Math.round(n)} %`,
    horas: `${numero(n)} h`,
  })[m.unidad];

export interface Avance {
  meta: Meta;
  /** De 0 a 100 */
  avance: number;
  cumplida: boolean;
  valor: string;
  objetivo: string;
}
export function avances(e: Estado, rol: Rol): Avance[] {
  return e.metas
    .filter((m) => m.rol === rol)
    .map((meta) => {
      const v = MEDIDAS[meta.id](e);
      const cumplida = v !== undefined && (meta.maximo ? v <= meta.objetivo : v >= meta.objetivo);
      return {
        meta,
        cumplida,
        avance:
          v === undefined
            ? 0
            : cumplida
              ? 100
              : Math.min(
                  99,
                  Math.round((meta.maximo ? meta.objetivo / v : v / meta.objetivo) * 100),
                ),
        valor: v === undefined ? 'Sin datos' : conUnidad(meta, v),
        objetivo: `Meta: ${meta.maximo ? 'máximo ' : ''}${conUnidad(meta, meta.objetivo)}`,
      };
    });
}
