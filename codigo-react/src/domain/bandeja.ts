import type { AccionGrupo, Pendiente } from './reglas';

/** Lo que se puede hacer con varias tareas a la vez. Lo demás se abre y se decide una a una. */
export const ACCIONES_GRUPO: Record<
  AccionGrupo,
  { boton: string; hecho: [string, string]; explica: string }
> = {
  validar: {
    boton: 'Validar',
    hecho: ['tarea validada', 'tareas validadas'],
    explica:
      'Las completas pasan al siguiente paso. Las que tengan datos o documentos pendientes se quedan en su bandeja.',
  },
  aprobar: {
    boton: 'Aprobar',
    hecho: ['tarea aprobada', 'tareas aprobadas'],
    explica: 'Cada una pasa a su siguiente paso con este comentario.',
  },
  responder: {
    boton: 'Responder',
    hecho: ['caso respondido', 'casos respondidos'],
    explica: 'Cada cliente recibe esta respuesta en su propio caso. Los casos siguen abiertos.',
  },
  tomar: {
    boton: 'Tomar',
    hecho: ['alerta en gestión', 'alertas en gestión'],
    explica: 'Quedan en gestión a su nombre.',
  },
  enviar: {
    boton: 'Enviar aviso',
    hecho: ['aviso enviado', 'avisos enviados'],
    explica:
      'Cada cliente recibe su aviso. Si no responde en 3 días, la tarea vuelve a la bandeja.',
  },
  completar: {
    boton: 'Marcar como hechas',
    hecho: ['actividad hecha', 'actividades hechas'],
    explica: 'Salen de la bandeja y quedan en el historial de cada prospecto.',
  },
  reprogramar: {
    boton: 'Reprogramar',
    hecho: ['actividad reprogramada', 'actividades reprogramadas'],
    explica: 'Todas pasan a la fecha que elija.',
  },
  reintentar: {
    boton: 'Reintentar',
    hecho: ['integración en línea', 'integraciones en línea'],
    explica: 'Se envían de nuevo las novedades pendientes.',
  },
  cerrar: {
    boton: 'Cerrar',
    hecho: ['tarea cerrada', 'tareas cerradas'],
    explica: 'Este texto queda en cada una. En las PQR, el cliente lo recibe como solución.',
  },
  escalar: {
    boton: 'Escalar',
    hecho: ['tarea escalada', 'tareas escaladas'],
    explica: 'Pasan a Gerencia con este motivo.',
  },
  devolver: {
    boton: 'Devolver',
    hecho: ['tarea devuelta', 'tareas devueltas'],
    explica: 'Vuelven a quien las pidió, con este motivo.',
  },
};
export const ORDEN_ACCIONES = Object.keys(ACCIONES_GRUPO) as AccionGrupo[];

export const PLAZOS = { vencido: 'Vencidas', aviso: 'Por vencer', normal: 'A tiempo' } as const;
export type NivelBandeja = keyof typeof PLAZOS;

/** Campos por los que se agrupa. */
export const AGRUPAR = {
  tipo: { nombre: 'Tipología', de: (p: Pendiente) => p.tipo },
  tarea: { nombre: 'Tarea', de: (p: Pendiente) => p.tarea },
  cliente: { nombre: 'Cliente', de: (p: Pendiente) => p.cliente },
  plazo: { nombre: 'Vencimiento', de: (p: Pendiente) => PLAZOS[p.nivel as NivelBandeja] },
};
export type Agrupar = keyof typeof AGRUPAR;

export interface Grupo {
  nombre: string;
  tareas: Pendiente[];
}
/** Los grupos salen en el orden de su primera tarea: el más urgente va primero. */
export function agrupar(l: Pendiente[], por: Agrupar): Grupo[] {
  const m = new Map<string, Pendiente[]>();
  l.forEach((p) => {
    const k = AGRUPAR[por].de(p);
    m.set(k, [...(m.get(k) ?? []), p]);
  });
  return [...m].map(([nombre, tareas]) => ({ nombre, tareas }));
}
