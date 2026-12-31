import { digitoNit, LISTA_SIMULADA } from './datos';
import { DOCUMENTOS_BASE, FORMULARIO } from './formulario';
import { aMs, DIA, HORA, llano } from './formato';
import type {
  Accion,
  Actor,
  Campana,
  Caso,
  Cliente,
  Destinatario,
  Estado,
  Modulo,
  NodoGrupo,
  Operacion,
  PasoCaso,
  PasoFlujo,
  Permiso,
  Relacion,
  Resultados,
  Rol,
  TipoPersona,
  Vinculacion,
} from './tipos';

export const NOMBRE_ACTOR: Record<Actor, string> = {
  comercial: 'Comercial',
  cumplimiento: 'Cumplimiento',
  gerencia: 'Gerencia',
  servicio: 'Servicio al cliente',
  admin: 'Administración',
  cliente: 'Cliente',
  sistema: 'Automático',
};

export type Nivel = 'normal' | 'aviso' | 'vencido' | 'cerrado';
export interface Plazo {
  nivel: Nivel;
  restante: number;
  porcentaje: number;
}

/** Semáforo de tiempos. Al 80 % avisa y al 100 % está vencido. Horas corridas: falta definir el horario hábil. */
export function plazo(desde: number, horas: number, ahora: number): Plazo {
  const total = horas * HORA;
  const p = (ahora - desde) / total;
  return {
    nivel: p >= 1 ? 'vencido' : p >= 0.8 ? 'aviso' : 'normal',
    restante: desde + total - ahora,
    porcentaje: Math.min(100, Math.round(p * 100)),
  };
}
export const plazoCaso = (c: Caso, ahora: number): Plazo =>
  c.cerrado
    ? { nivel: 'cerrado', restante: c.creado + c.horas * HORA - c.cerrado, porcentaje: 100 }
    : plazo(c.creado, c.horas, ahora);

export const clienteDe = (e: Estado, id: string) => e.clientes.find((c) => c.id === id)!;
export const productoDe = (e: Estado, id: string) => e.productos.find((p) => p.id === id)!;
export const vinculacionDe = (e: Estado, clienteId: string) =>
  e.vinculaciones.find((v) => v.clienteId === clienteId);
export const pasoActual = (v: Vinculacion): PasoCaso | undefined =>
  v.pasos.find((p) => p.estado === 'curso');
export const usuarioDe = (e: Estado, rol: Rol) => e.usuarios.find((u) => u.rol === rol)!;
export const puede = (e: Estado, rol: Rol, p: Permiso) => e.permisos[rol].includes(p);
export const nombreRol = (e: Estado, id: string) => e.roles.find((r) => r.id === id)?.nombre ?? id;

/** Acciones que cada módulo controla además de verlo. */
export const ACCIONES_DE: Record<Modulo, Accion[]> = {
  clientes: ['editar'],
  comercial: ['crear', 'editar', 'aprobar'],
  vinculaciones: ['editar', 'aprobar'],
  flujos: ['editar'],
  servicio: ['crear', 'editar'],
  conocimiento: [],
  reportes: ['exportar'],
  administracion: ['editar'],
};
/** Separación de funciones: quien crea no debería aprobar lo mismo. */
export const conflictos = (ps: Permiso[]) =>
  (Object.keys(ACCIONES_DE) as Modulo[]).filter(
    (m) => ps.includes(`${m}:crear`) && ps.includes(`${m}:aprobar`),
  );

/** Segregación: nadie ve clientes de una entidad que no tiene asignada (REQ-066). */
export const visibles = (e: Estado, rol: Rol) => {
  const { entidades } = usuarioDe(e, rol);
  return e.clientes.filter((c) => entidades.includes(c.entidad));
};

export const documentosExigidos = (e: Estado, tipo: TipoPersona, productoId: string) => [
  ...new Set([...DOCUMENTOS_BASE[tipo], ...productoDe(e, productoId).documentos]),
];

export interface Validacion {
  texto: string;
  ok: boolean;
  detalle: string;
}

/** Calidad de datos y documentos antes de la firma (REQ-014). */
export function validaciones(e: Estado, c: Cliente, v: Vinculacion): Validacion[] {
  const campos = FORMULARIO[c.tipo].flatMap((s) => s.campos);
  const faltan = campos.filter((x) => x.req && !c.datos[x.id]?.trim());
  const exigidos = documentosExigidos(e, c.tipo, v.productoId);
  const pendientes = exigidos.filter(
    (d) => !c.documentos.some((x) => x.tipo === d && x.estado !== 'devuelto'),
  );
  const l: Validacion[] = [
    {
      texto: 'Datos obligatorios',
      ok: !faltan.length,
      detalle: faltan.length ? `Falta: ${faltan.map((x) => x.etiqueta).join(', ')}` : 'Completos',
    },
    {
      texto: 'Correo',
      ok: /^\S+@\S+\.\S+$/.test(c.datos.correo ?? ''),
      detalle: c.datos.correo || 'Sin correo',
    },
    {
      texto: 'Lista de documentos',
      ok: !pendientes.length,
      detalle: pendientes.length
        ? `Falta: ${pendientes.join(', ')}`
        : `${exigidos.length} de ${exigidos.length}`,
    },
    {
      texto: 'Registro único',
      ok: !duplicados(e, c.documento, c.nombre, c.id).some((d) => d.motivo === 'Mismo documento'),
      detalle: 'Sin otro cliente con el mismo documento',
    },
  ];
  if (c.tipo === 'juridica') {
    const [n, dv] = (c.datos.nit ?? '').split('-');
    const okNit = /^\d{9}$/.test(n ?? '') && Number(dv) === digitoNit(n);
    const suma = c.relaciones.reduce((s, r) => s + (r.participacion ?? 0), 0);
    const benef = c.relaciones.some((r) => r.beneficiario);
    l.push(
      {
        texto: 'Dígito de verificación del NIT',
        ok: okNit,
        detalle: okNit ? c.datos.nit : 'El dígito no corresponde al número',
      },
      { texto: 'Participación accionaria', ok: suma > 0 && suma <= 100, detalle: `Suma ${suma} %` },
      {
        texto: 'Beneficiario final',
        ok: benef,
        detalle: benef
          ? c.relaciones
              .filter((r) => r.beneficiario)
              .map((r) => r.persona)
              .join(', ')
          : 'Sin identificar',
      },
    );
  }
  return l;
}

/** Duplicados por documento o por nombre parecido, sin tildes ni tipo de sociedad (REQ-007). */
export function duplicados(e: Estado, documento: string, nombre: string, excluir?: string) {
  const limpio = (t: string) =>
    llano(t)
      .replace(/\b(s\.?a\.?s?\.?|ltda\.?)(?=\s|$)/g, '')
      .replace(/[^a-z0-9]/g, '');
  const solo = (d: string) => d.replace(/\D/g, '').slice(0, 9);
  return e.clientes
    .filter((c) => c.id !== excluir)
    .flatMap((c) =>
      solo(c.documento) === solo(documento)
        ? [{ cliente: c, motivo: 'Mismo documento' }]
        : limpio(c.nombre) === limpio(nombre)
          ? [{ cliente: c, motivo: 'Mismo nombre' }]
          : [],
    );
}

/** A quién llega una campaña. Sin autorización de contacto, queda por fuera (REQ-052). */
export function audiencia(e: Estado, c: Campana) {
  const dentro: Destinatario[] = [];
  const fuera: string[] = [];
  const poner = (x: { id: string; nombre: string }, tipo: Destinatario['tipo'], ok?: boolean) =>
    ok
      ? dentro.push({ id: x.id, nombre: x.nombre, tipo, estado: 'Enviado' })
      : fuera.push(x.nombre);
  if (c.publico !== 'Prospectos')
    for (const x of e.clientes) {
      if (x.estado !== 'activo' || x.entidad !== 'matriz') continue;
      if (c.sector && x.sector !== c.sector) continue;
      if (c.riesgo && x.riesgo !== c.riesgo) continue;
      if (c.grupoId && x.grupoId !== c.grupoId) continue;
      if (c.productoId && !x.productos.some((p) => p.productoId === c.productoId)) continue;
      poner(
        x,
        'cliente',
        x.autorizaciones.some((a) => a.finalidad.startsWith('Contacto comercial') && a.activa),
      );
    }
  // El riesgo y el grupo solo se conocen cuando ya es cliente
  if (c.publico !== 'Clientes' && !c.riesgo && !c.grupoId)
    for (const x of e.prospectos) {
      if (x.clienteId || x.perdida) continue;
      if (c.sector && x.sector !== c.sector) continue;
      if (c.productoId && x.productoId !== c.productoId) continue;
      poner(x, 'prospecto', x.autoriza);
    }
  return { dentro, fuera };
}
export function resultados(e: Estado, c: Campana): Resultados {
  if (c.historico) return c.historico;
  const l = c.destinatarios;
  const suyos = l
    .filter((d) => d.tipo === 'prospecto' && d.estado === 'Respondió')
    .map((d) => e.prospectos.find((p) => p.id === d.id)!);
  return {
    enviados: l.length,
    aperturas: l.filter((d) => d.estado !== 'Enviado').length,
    respuestas: l.filter((d) => d.estado === 'Respondió').length,
    prospectos: suyos.filter((p) => p.etapa !== 'Identificado' || p.clienteId).length,
    clientes: suyos.filter((p) => p.clienteId).length,
  };
}

/** Quién puede dar instrucciones: ordenante o representante legal, con la relación vigente. */
export function revisarInstruccion(
  e: Estado,
  o: Partial<Pick<Operacion, 'clienteId' | 'productoId' | 'monto' | 'ordenante'>>,
) {
  const c = e.clientes.find((x) => x.id === o.clienteId);
  const suyas = c?.relaciones.filter((r) => r.persona === o.ordenante) ?? [];
  const autorizada = suyas.filter((r) => ['Ordenante', 'Representante legal'].includes(r.rol));
  const vigente = autorizada.some((r) => !r.hasta || aMs(r.hasta) > e.ahora);
  const igual = e.operaciones.find(
    (x) =>
      x.clienteId === o.clienteId &&
      x.productoId === o.productoId &&
      x.monto === o.monto &&
      e.ahora - x.recibida < DIA,
  );
  return [
    {
      texto: 'Persona autorizada para ordenar',
      ok: !!autorizada.length,
      detalle: suyas.map((r) => r.rol).join(', ') || 'Elija quién da la instrucción',
    },
    {
      texto: 'Autorización vigente',
      ok: vigente,
      detalle: vigente ? 'Al día' : 'Terminada o sin registrar',
    },
    {
      texto: 'Sin una instrucción igual en las últimas 24 horas',
      ok: !igual,
      detalle: igual ? `Ya existe ${igual.id}` : 'No está duplicada',
    },
  ];
}

/** Agentes disponibles según el tipo de paso. Preparan el trabajo; no deciden. */
export const AGENTES: Partial<Record<PasoFlujo['tipo'], { nombre: string; hace: string }>> = {
  datos: {
    nombre: 'Agente de documentos',
    hace: 'Lee los archivos, los compara con el formulario y señala lo que no coincide.',
  },
  listas: {
    nombre: 'Agente de listas',
    hace: 'Compara la coincidencia con los datos del cliente y dice si parece un homónimo.',
  },
  severidad: {
    nombre: 'Agente de riesgo',
    hace: 'Reúne los factores de riesgo y propone una severidad con sus motivos.',
  },
  aprobacion: {
    nombre: 'Agente de resumen',
    hace: 'Prepara el resumen del caso para quien aprueba.',
  },
  tarea: { nombre: 'Agente de apoyo', hace: 'Reúne la información que necesita la tarea.' },
};
/** Informe simulado del agente para el paso en curso. */
export function informeAgente(e: Estado, v: Vinculacion, p: PasoFlujo) {
  const c = clienteDe(e, v.clienteId);
  if (p.tipo === 'datos') {
    const l = validaciones(e, c, v);
    return {
      puntos: [
        `Leyó ${c.documentos.length} documentos`,
        `Comparó ${l.length} validaciones: ${l.filter((x) => x.ok).length} cumplen`,
      ],
      sugiere: l.every((x) => x.ok)
        ? 'Aprobar. Los datos coinciden con los documentos.'
        : `Devolver al cliente. Falla: ${l
            .filter((x) => !x.ok)
            .map((x) => x.texto.toLowerCase())
            .join(', ')}.`,
    };
  }
  if (p.tipo === 'listas')
    return {
      puntos: [
        `Nombre: ${v.listas.porcentaje} % de parecido`,
        'Número de documento: distinto',
        'Fecha de nacimiento: distinta',
      ],
      sugiere: 'Parece un homónimo. Confírmelo con el documento de identidad.',
    };
  if (p.tipo === 'severidad') {
    const s = severidadSugerida(c, v);
    return { puntos: s.motivos, sugiere: `Severidad ${s.nivel}.` };
  }
  return {
    puntos: [
      `Severidad ${v.severidad || 'sin asignar'}`,
      v.listas.estado === 'descartada'
        ? `Coincidencia en listas descartada: ${v.listas.justificacion}`
        : 'Listas sin coincidencias',
      `${c.documentos.length} documentos y ${v.devoluciones.length} devoluciones`,
    ],
    sugiere: 'Revisar el concepto de Cumplimiento antes de decidir.',
  };
}

/** Severidad que sugiere el CRM. La confirma Cumplimiento. */
export function severidadSugerida(
  c: Cliente,
  v: Vinculacion,
): { nivel: 1 | 2 | 3; motivos: string[] } {
  const motivos: string[] = [];
  const pep = c.relaciones.some((r) => r.pep) || c.datos.pep === 'Sí';
  if (pep) motivos.push('Hay una persona expuesta políticamente o relacionada');
  if (v.listas.estado === 'descartada')
    motivos.push('Hubo una posible coincidencia en listas, ya descartada');
  if (c.datos.extranjera === 'Sí') motivos.push('Opera en moneda extranjera');
  if (c.riesgo === 'Alto') motivos.push('Medidas intensificadas desde la prospección');
  return {
    nivel: pep ? 3 : motivos.length ? 2 : 1,
    motivos: motivos.length ? motivos : ['Sin factores de mayor riesgo'],
  };
}

export const enLista = (rs: Relacion[]) =>
  LISTA_SIMULADA.find((l) => rs.some((r) => llano(r.persona) === llano(l.persona)));

/** Revisión antes de publicar un flujo. Un flujo con errores no se publica. */
export function revisarFlujo(ps: PasoFlujo[]): string[] {
  const i = (t: PasoFlujo['tipo']) => ps.findIndex((p) => p.tipo === t);
  const orden = { Registro: 0, Validación: 1, Firmas: 2 };
  const l: string[] = [];
  if (ps[0]?.tipo !== 'registro') l.push('El primer paso debe ser el formulario del cliente.');
  if (ps.filter((p) => p.tipo === 'registro').length > 1)
    l.push('Solo puede haber un formulario del cliente.');
  if (i('listas') < 0) l.push('Falta la consulta de listas restrictivas.');
  if (i('firma') < 0) l.push('Falta la firma con AutenTIC.');
  if (ps.some((p, k) => k && orden[p.etapa] < orden[ps[k - 1].etapa]))
    l.push('Los pasos deben seguir el orden Registro, Validación y Firmas.');
  if (i('listas') > i('firma') && i('firma') >= 0)
    l.push('Las listas deben consultarse antes de la firma.');
  if (ps.some((p, k) => p.minSeveridad > 1 && (i('severidad') < 0 || k < i('severidad'))))
    l.push(
      'Un paso que depende de la severidad debe ir después de «Debida diligencia y severidad».',
    );
  if (ps.some((p) => !p.nombre.trim())) l.push('Todos los pasos necesitan un nombre.');
  return l;
}

export const hijos = (e: Estado, id: string) => e.grupo.filter((n) => n.padre === id);
/** Cadena hacia arriba con la participación acumulada, hasta la persona natural (REQ-006). */
export function cadena(e: Estado, nodo: NodoGrupo) {
  const l: { nombre: string; tipo: string; directa?: number; acumulada: number }[] = [];
  let n: NodoGrupo | undefined = nodo;
  let acumulada = 100;
  while (n && n.tipo !== 'Grupo') {
    l.push({ nombre: n.nombre, tipo: n.tipo, directa: n.participacion, acumulada });
    acumulada = (acumulada * (n.participacion ?? 100)) / 100;
    n = e.grupo.find((x) => x.id === n!.padre);
  }
  const holding = e.grupo.find((x) => x.tipo === 'Holding');
  const dueno =
    holding?.clienteId && clienteDe(e, holding.clienteId).relaciones.find((r) => r.beneficiario);
  if (dueno)
    l.push({
      nombre: dueno.persona,
      tipo: 'Persona natural',
      directa: dueno.participacion,
      acumulada: (acumulada * dueno.participacion!) / 100,
    });
  return l;
}

/** Tiempo de Gerencia para revisar una solicitud de precio. Es un supuesto. */
const HORAS_PRECIO = 4;

/** Acciones que admiten varias tareas a la vez. */
export type AccionGrupo =
  | 'validar'
  | 'aprobar'
  | 'devolver'
  | 'responder'
  | 'cerrar'
  | 'escalar'
  | 'tomar'
  | 'enviar'
  | 'completar'
  | 'reprogramar'
  | 'reintentar';

export interface Pendiente {
  clave: string;
  titulo: string;
  detalle: string;
  ruta: string;
  /** Tipología de la bandeja */
  tipo: string;
  /** Qué hay que hacer, dentro de la tipología */
  tarea: string;
  cliente: string;
  clienteId?: string;
  /** Es una petición, queja, reclamo o consulta */
  pqr?: boolean;
  /** Vacío: se decide abriéndola */
  acciones: AccionGrupo[];
  nivel: Nivel;
  restante?: number;
}

/** Lo que cada perfil tiene por hacer, de lo más urgente a lo menos. */
export function pendientes(e: Estado, rol: Rol): Pendiente[] {
  const mios = new Set(visibles(e, rol).map((c) => c.id));
  const nombre = (id: string) => clienteDe(e, id).nombre;
  const l: Pendiente[] = [];
  /** Solo las acciones que su rol tiene permitidas */
  const si = (permiso: Permiso, ...a: AccionGrupo[]) => (puede(e, rol, permiso) ? a : []);
  for (const v of e.vinculaciones) {
    const p = v.estado === 'curso' && pasoActual(v);
    if (!p || !mios.has(v.clienteId)) continue;
    const z = plazo(p.desde!, p.horas, e.ahora);
    if (p.responsable === rol || (z.nivel === 'vencido' && p.escala === rol))
      l.push({
        clave: v.id,
        titulo: p.nombre,
        detalle: `${nombre(v.clienteId)} · ${v.id}`,
        ruta: `/vinculaciones/${v.id}`,
        tipo: 'Vinculación',
        tarea: p.nombre,
        cliente: nombre(v.clienteId),
        clienteId: v.clienteId,
        acciones:
          p.responsable !== rol
            ? []
            : p.tipo === 'datos'
              ? si('vinculaciones:editar', 'validar')
              : p.tipo === 'aprobacion' || p.tipo === 'tarea'
                ? si('vinculaciones:aprobar', 'aprobar')
                : [],
        nivel: z.nivel,
        restante: z.restante,
      });
  }
  for (const c of e.casos)
    if (c.estado !== 'Cerrado' && c.responsable === rol && mios.has(c.clienteId)) {
      const z = plazoCaso(c, e.ahora);
      l.push({
        clave: c.id,
        titulo: c.asunto,
        detalle: `${nombre(c.clienteId)} · ${c.id}`,
        ruta: `/servicio/${c.id}`,
        tipo: c.tipo,
        pqr: true,
        tarea: c.asunto,
        cliente: nombre(c.clienteId),
        clienteId: c.clienteId,
        acciones: si(
          'servicio:editar',
          'responder',
          'cerrar',
          ...(c.estado === 'Escalado' ? [] : (['escalar'] as const)),
        ),
        nivel: z.nivel,
        restante: z.restante,
      });
    }
  for (const a of e.alertas)
    if (
      mios.has(a.clienteId) &&
      a.estado !== 'Cerrada' &&
      rol === (a.estado === 'Escalada' ? 'gerencia' : 'cumplimiento')
    ) {
      const z = plazo(a.recibida, a.horas, e.ahora);
      l.push({
        clave: a.id,
        titulo: a.texto,
        detalle: `${nombre(a.clienteId)} · ${a.id}`,
        ruta: `/flujos?vista=alertas&alerta=${a.id}`,
        tipo: 'Alerta SARLAFT',
        tarea: a.texto,
        cliente: nombre(a.clienteId),
        clienteId: a.clienteId,
        acciones: si(
          'flujos',
          ...(a.estado === 'Recibida'
            ? (['tomar'] as const)
            : a.estado === 'En gestión'
              ? (['cerrar', 'escalar'] as const)
              : (['cerrar'] as const)),
        ),
        nivel: z.nivel,
        restante: z.restante,
      });
    }
  for (const c of e.cotizaciones) {
    const s = c.especial;
    if (!s || c.resultado !== 'Vigente' || !mios.has(c.clienteId)) continue;
    const aprueba = s.estado === 'Por aprobar' && rol === 'gerencia';
    const ajusta = s.estado === 'Devuelta' && rol === 'comercial';
    if (!aprueba && !ajusta) continue;
    const z = plazo(s.desde, HORAS_PRECIO, e.ahora);
    l.push({
      clave: c.id,
      titulo: aprueba ? 'Solicitud de precio especial' : 'Ajustar la solicitud de precio',
      detalle: `${nombre(c.clienteId)} · ${c.id}`,
      ruta: aprueba
        ? `/flujos?vista=aprobaciones&cotizacion=${c.id}`
        : '/comercial?ver=cotizaciones',
      tipo: 'Precio especial',
      tarea: aprueba ? 'Solicitud de precio especial' : 'Ajustar la solicitud',
      cliente: nombre(c.clienteId),
      clienteId: c.clienteId,
      acciones: aprueba ? si('comercial:aprobar', 'aprobar', 'devolver') : [],
      nivel: z.nivel,
      restante: z.restante,
    });
  }
  for (const c of e.campanas) {
    const aprueba = c.estado === 'Por aprobar' && c.aprueba === rol;
    const ajusta = c.estado === 'Devuelta' && c.gestiona.includes(rol);
    if (aprueba || ajusta)
      l.push({
        clave: c.id,
        titulo: aprueba ? 'Aprobar una campaña' : 'Ajustar una campaña',
        detalle: c.nombre,
        ruta: `/comercial?ver=campanas&campana=${c.id}`,
        tipo: 'Campaña',
        tarea: aprueba ? 'Aprobar una campaña' : 'Ajustar una campaña',
        cliente: 'Varios clientes',
        acciones: aprueba ? si('comercial:aprobar', 'aprobar', 'devolver') : [],
        nivel: 'normal',
      });
  }
  if (rol === 'gerencia')
    for (const s of e.cupos)
      if (s.estado === 'En comité')
        l.push({
          clave: s.id,
          titulo: 'Decidir un cupo en comité',
          detalle: `${nombre(s.clienteId)} · ${s.id}`,
          ruta: `/clientes/${s.clienteId}?ver=productos`,
          tipo: 'Cupo',
          tarea: 'Decidir en comité',
          cliente: nombre(s.clienteId),
          clienteId: s.clienteId,
          acciones: [],
          nivel: 'normal',
        });
  if (rol === 'comercial')
    for (const p of e.prospectos) {
      if (!p.proxima || p.clienteId || p.perdida || p.responsable !== usuarioDe(e, rol).nombre)
        continue;
      const r = aMs(p.proxima.fecha) - e.ahora;
      if (r < 2 * DIA)
        l.push({
          clave: p.id,
          titulo: p.proxima.texto,
          detalle: p.nombre,
          ruta: `/comercial?oportunidad=${p.id}`,
          tipo: 'Actividad',
          tarea: p.proxima.texto,
          cliente: p.nombre,
          acciones: si('comercial:editar', 'completar', 'reprogramar'),
          nivel: r < 0 ? 'vencido' : 'normal',
          restante: r,
        });
    }
  if (rol === 'comercial')
    for (const c of visibles(e, rol)) {
      if (c.kycVence && c.estado === 'activo' && aMs(c.kycVence) - e.ahora < 15 * DIA) {
        const r = aMs(c.kycVence) - e.ahora;
        l.push({
          clave: `kyc-${c.id}`,
          titulo: 'Actualizar datos del cliente',
          detalle: c.nombre,
          ruta: `/clientes/${c.id}`,
          tipo: 'Actualización',
          tarea: 'Actualizar datos del cliente',
          cliente: c.nombre,
          clienteId: c.id,
          acciones: si('clientes:editar', 'enviar'),
          nivel: r < 0 ? 'vencido' : 'aviso',
          restante: r,
        });
      }
      for (const p of c.productos)
        if (p.vence && p.estado === 'Vigente' && aMs(p.vence) - e.ahora < 20 * DIA)
          l.push({
            clave: p.numero,
            titulo: `Vence ${p.numero}`,
            detalle: c.nombre,
            ruta: `/clientes/${c.id}?ver=productos`,
            tipo: 'Renovación',
            tarea: 'Avisar el vencimiento',
            cliente: c.nombre,
            clienteId: c.id,
            acciones: si('clientes:editar', 'enviar'),
            nivel: 'normal',
            restante: aMs(p.vence) - e.ahora,
          });
    }
  if (rol === 'admin')
    for (const i of e.integraciones)
      if (i.estado === 'Con errores')
        l.push({
          clave: i.id,
          titulo: `Revisar ${i.sistema}`,
          detalle: i.error ?? '',
          ruta: '/administracion?ver=integraciones',
          tipo: 'Integración',
          tarea: 'Revisar un error',
          cliente: 'Sin cliente',
          acciones: si('administracion:editar', 'reintentar'),
          nivel: 'aviso',
        });
  const peso = { vencido: 0, aviso: 1, normal: 2, cerrado: 3 };
  return l
    .filter((x) => !(e.enEspera[x.clave] > e.ahora))
    .sort((a, b) => peso[a.nivel] - peso[b.nivel] || (a.restante ?? 0) - (b.restante ?? 0));
}

/** Completitud, exactitud y oportunidad del dato (REQ-060). */
export function calidad(e: Estado, cs: Cliente[]) {
  const activos = cs.filter((c) => c.estado !== 'inactivo');
  const pct = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);
  const campos = activos.flatMap((c) =>
    FORMULARIO[c.tipo]
      .flatMap((s) => s.campos)
      .filter((x) => x.req)
      .map((x) => !!c.datos[x.id]),
  );
  const exactos = activos.filter((c) => {
    const [n, dv] = c.documento.split('-');
    return c.tipoDoc !== 'NIT' || Number(dv) === digitoNit(n);
  });
  const conKyc = activos.filter((c) => c.kycVence);
  return [
    {
      nombre: 'Completitud',
      valor: pct(campos.filter(Boolean).length, campos.length),
      detalle: 'Campos obligatorios con dato',
    },
    {
      nombre: 'Exactitud',
      valor: pct(exactos.length, activos.length),
      detalle: 'Documentos con dígito válido',
    },
    {
      nombre: 'Oportunidad',
      valor: pct(conKyc.filter((c) => aMs(c.kycVence!) > e.ahora).length, conKyc.length),
      detalle: 'Clientes con datos al día',
    },
  ];
}
