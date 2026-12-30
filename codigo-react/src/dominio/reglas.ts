import { digitoNit, LISTA_SIMULADA } from './datos';
import { DOCUMENTOS_BASE, FORMULARIO } from './formulario';
import { aMs, DIA, HORA, llano } from './formato';
import type {
  Actor,
  Caso,
  Cliente,
  Estado,
  NodoGrupo,
  PasoCaso,
  PasoFlujo,
  Relacion,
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
export const puede = (e: Estado, rol: Rol, p: Estado['permisos'][Rol][number]) =>
  e.permisos[rol].includes(p);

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

export interface Pendiente {
  clave: string;
  titulo: string;
  detalle: string;
  ruta: string;
  tipo: string;
  nivel: Nivel;
  restante?: number;
}

/** Lo que cada perfil tiene por hacer, de lo más urgente a lo menos. */
export function pendientes(e: Estado, rol: Rol): Pendiente[] {
  const mios = new Set(visibles(e, rol).map((c) => c.id));
  const nombre = (id: string) => clienteDe(e, id).nombre;
  const l: Pendiente[] = [];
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
        ruta: '/flujos?vista=alertas',
        tipo: 'Alerta SARLAFT',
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
      ruta: aprueba ? '/flujos?vista=aprobaciones' : '/comercial?ver=cotizaciones',
      tipo: 'Precio especial',
      nivel: z.nivel,
      restante: z.restante,
    });
  }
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
          nivel: 'aviso',
        });
  const peso = { vencido: 0, aviso: 1, normal: 2, cerrado: 3 };
  return l.sort((a, b) => peso[a.nivel] - peso[b.nivel] || (a.restante ?? 0) - (b.restante ?? 0));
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
