import { FINALIDADES } from './formulario';
import { aMs, fecha, HORA, numero, pesos } from './formato';
import {
  clienteDe,
  documentosExigidos,
  enLista,
  NOMBRE_ACTOR,
  pasoActual,
  plazo,
  plazoCaso,
  productoDe,
  usuarioDe,
  validaciones,
  vinculacionDe,
} from './reglas';
import type {
  Actor,
  AlertaSarlaft,
  Aviso,
  Caso,
  Cotizacion,
  Estado,
  PasoCaso,
  PasoFlujo,
  Prospecto,
  Relacion,
  Rol,
  TipoPersona,
  Vinculacion,
} from './tipos';

/**
 * Cambios de estado del CRM. Cada función recibe un borrador y lo modifica.
 * Es el lugar que reemplazaría la API: las pantallas no cambian el estado por su cuenta.
 */
export const nombreActor = (e: Estado, a: Actor) =>
  a === 'cliente' || a === 'sistema' ? NOMBRE_ACTOR[a] : usuarioDe(e, a).nombre;

const huella = (t: string) => {
  let h = 2166136261;
  for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
};
/** Cada registro incluye la huella del anterior: si alguien altera uno, la cadena se rompe. */
export function auditar(
  e: Estado,
  actor: Actor,
  accion: string,
  objeto: string,
  detalle = '',
  clienteId?: string,
) {
  const n = e.auditoria.length + 1;
  const previa = e.auditoria[0]?.huella ?? '';
  const por = nombreActor(e, actor);
  e.auditoria.unshift({
    n,
    fecha: e.ahora,
    por,
    actor,
    accion,
    objeto,
    detalle,
    clienteId,
    huella: huella(`${previa}|${n}|${e.ahora}|${por}|${accion}|${objeto}|${detalle}`),
  });
}
export function avisar(e: Estado, a: Omit<Aviso, 'id' | 'leido' | 'fecha'>) {
  e.avisos.unshift({ ...a, id: ++e.consecutivo, leido: false, fecha: e.ahora });
}
const folio = (e: Estado, pre: string) => `${pre}-${String(++e.consecutivo).padStart(4, '0')}`;
const tocar = (e: Estado, id: string) => {
  const i = e.integraciones.find((x) => x.id === id);
  if (i) i.ultima = e.ahora;
};

/* ---------- Comercial ---------- */
export function moverProspecto(e: Estado, actor: Actor, id: string, etapa: Prospecto['etapa']) {
  const p = e.prospectos.find((x) => x.id === id)!;
  if (p.etapa === etapa) return;
  auditar(e, actor, 'Cambió la etapa', p.nombre, `${p.etapa} → ${etapa}`);
  p.etapa = etapa;
  p.probabilidad = { Identificado: 10, Contactado: 30, Visita: 60, Propuesta: 75 }[etapa];
}
export function agendarActividad(
  e: Estado,
  actor: Actor,
  id: string,
  proxima: NonNullable<Prospecto['proxima']>,
) {
  const p = e.prospectos.find((x) => x.id === id)!;
  p.proxima = proxima;
  auditar(e, actor, 'Agendó una actividad', p.nombre, `${proxima.texto}, ${fecha(proxima.fecha)}`);
}
export function perderProspecto(e: Estado, actor: Actor, id: string, motivo: string) {
  const p = e.prospectos.find((x) => x.id === id)!;
  p.perdida = { motivo, fecha: e.ahora };
  auditar(e, actor, 'Marcó el negocio como perdido', p.nombre, motivo);
}
export function reabrirProspecto(e: Estado, actor: Actor, id: string) {
  const p = e.prospectos.find((x) => x.id === id)!;
  delete p.perdida;
  auditar(e, actor, 'Reabrió el negocio', p.nombre, `Vuelve a ${p.etapa}`);
}
export function crearProspecto(
  e: Estado,
  actor: Actor,
  p: Omit<Prospecto, 'id' | 'etapa' | 'probabilidad' | 'responsable' | 'entidad'>,
) {
  const id = `pr-${++e.consecutivo}`;
  e.prospectos.unshift({
    ...p,
    id,
    etapa: 'Identificado',
    probabilidad: 10,
    responsable: nombreActor(e, actor),
    entidad: 'matriz',
  });
  auditar(e, actor, 'Registró un prospecto', p.nombre, `Canal: ${p.canal}`);
  return id;
}

/** Convierte el prospecto: hereda el formato de prospección y las medidas intensificadas (REQ-003). */
export function convertir(e: Estado, actor: Actor, id: string) {
  const p = e.prospectos.find((x) => x.id === id)!;
  p.clienteId = p.id;
  const juridica = p.tipo === 'juridica';
  const [nombres, ...resto] = p.nombre.split(' ');
  e.clientes.unshift({
    id: p.id,
    nombre: p.nombre,
    tipo: p.tipo,
    tipoDoc: p.tipoDoc,
    documento: p.documento,
    estado: 'vinculacion',
    entidad: p.entidad,
    sector: p.sector,
    ciudad: p.ciudad,
    telefono: p.telefono,
    correo: p.correo,
    responsable: p.responsable,
    riesgo: p.medidas ? 'Alto' : 'Medio',
    // Lo que ya se conoce llega escrito al formulario del cliente
    datos: {
      ...(juridica
        ? { razon: p.nombre, nit: p.documento }
        : { nombres, apellidos: resto.join(' '), cedula: p.documento }),
      ciudad: p.ciudad,
      telefono: p.telefono,
      correo: p.correo,
    },
    relaciones: [],
    documentos: [],
    productos: [],
    cupos: [],
    autorizaciones: FINALIDADES.map((finalidad) => ({
      contacto: p.correo,
      finalidad,
      activa: false,
    })),
  });
  const nodo = e.grupo.find((n) => n.nombre === p.nombre);
  if (nodo) {
    nodo.clienteId = p.id;
    clienteDe(e, p.id).grupoId = 'andamar';
  }
  const flujo = e.flujo[0];
  const v: Vinculacion = {
    id: folio(e, 'VIN'),
    clienteId: p.id,
    productoId: p.productoId,
    version: flujo.version,
    pasos: flujo.pasos.map((x) => ({ ...x, estado: 'pendiente' })),
    severidad: 0,
    listas: { estado: 'pendiente' },
    devoluciones: [],
    tramos: [],
    estado: 'curso',
    inicio: e.ahora,
    avancePortal: 0,
    consentimientos: [],
  };
  e.vinculaciones.unshift(v);
  auditar(
    e,
    actor,
    'Convirtió el prospecto en cliente',
    p.nombre,
    `${v.id}, flujo versión ${flujo.version}`,
    p.id,
  );
  if (p.medidas)
    auditar(
      e,
      'sistema',
      'Heredó medidas intensificadas',
      p.nombre,
      'Vienen del formato de prospección',
      p.id,
    );
  activar(e, v, 0);
  return v.id;
}

/* ---------- Motor de la vinculación ---------- */
function cerrarPaso(e: Estado, v: Vinculacion, p: PasoCaso, actor: Actor, nota = '') {
  p.estado = 'hecho';
  p.hasta = e.ahora;
  p.por = nombreActor(e, actor);
  p.nota = nota;
  v.tramos.push({ paso: p.nombre, desde: p.desde!, hasta: e.ahora });
}
/** Abre el paso i. Los automáticos se resuelven solos y los que no aplican se omiten. */
function activar(e: Estado, v: Vinculacion, i: number): void {
  const c = clienteDe(e, v.clienteId);
  const p = v.pasos[i];
  if (!p) return finalizar(e, v);
  if (p.minSeveridad > Math.max(1, v.severidad)) {
    p.estado = 'omitido';
    p.nota = `Solo aplica desde severidad ${p.minSeveridad}`;
    return activar(e, v, i + 1);
  }
  p.estado = 'curso';
  p.desde = e.ahora;
  p.hasta = undefined;
  if (p.tipo === 'notificacion') {
    avisar(e, { para: 'cliente', clienteId: c.id, texto: p.nombre });
    cerrarPaso(e, v, p, 'sistema', 'Aviso enviado al cliente y al equipo comercial');
    return activar(e, v, i + 1);
  }
  if (p.tipo === 'listas') {
    tocar(e, 'listas');
    const hallazgo = enLista(c.relaciones);
    const yaDescartada =
      hallazgo && v.listas.estado === 'descartada' && v.listas.persona === hallazgo.persona;
    if (!hallazgo || yaDescartada) {
      if (!yaDescartada) v.listas = { estado: 'limpia' };
      auditar(
        e,
        'sistema',
        'Consultó listas restrictivas',
        c.nombre,
        yaDescartada ? 'Coincidencia ya descartada' : 'Sin coincidencias',
        c.id,
      );
      cerrarPaso(
        e,
        v,
        p,
        'sistema',
        yaDescartada ? 'Coincidencia ya descartada' : 'Sin coincidencias',
      );
      return activar(e, v, i + 1);
    }
    v.listas = {
      estado: 'posible',
      persona: hallazgo.persona,
      lista: hallazgo.lista,
      porcentaje: hallazgo.porcentaje,
    };
    auditar(
      e,
      'sistema',
      'Consultó listas restrictivas',
      c.nombre,
      `Posible coincidencia: ${hallazgo.persona}, ${hallazgo.porcentaje} %`,
      c.id,
    );
    avisar(e, {
      para: 'cumplimiento',
      texto: `Posible coincidencia en listas: ${c.nombre}`,
      ruta: `/vinculaciones/${v.id}`,
      urgente: true,
    });
    return;
  }
  if (p.responsable === 'cliente')
    avisar(e, {
      para: 'cliente',
      clienteId: c.id,
      texto:
        p.tipo === 'firma'
          ? 'Sus documentos están listos para firmar'
          : 'Complete su formulario y cargue sus documentos',
    });
  else
    avisar(e, {
      para: p.responsable,
      texto: `${p.nombre}: ${c.nombre}`,
      ruta: `/vinculaciones/${v.id}`,
    });
}
function avanzar(e: Estado, v: Vinculacion, actor: Actor, nota = '') {
  const i = v.pasos.findIndex((p) => p.estado === 'curso');
  cerrarPaso(e, v, v.pasos[i], actor, nota);
  activar(e, v, i + 1);
}
function finalizar(e: Estado, v: Vinculacion) {
  const c = clienteDe(e, v.clienteId);
  v.estado = 'finalizada';
  v.fin = e.ahora;
  c.estado = 'activo';
  c.kycVence = new Date(e.ahora + 365 * 24 * HORA).toISOString().slice(0, 10);
  c.documentos.forEach((d) => (d.estado = 'aprobado'));
  c.productos.push({
    productoId: v.productoId,
    numero: `${v.productoId.toUpperCase().slice(0, 3)}-${++e.consecutivo}`,
    estado: 'En apertura',
    saldo: 0,
  });
  ['calypso', 'onbase'].forEach((x) => tocar(e, x));
  auditar(
    e,
    'sistema',
    'Activó el cliente',
    c.nombre,
    'Novedad enviada a Calypso, AS400 y OnBase',
    c.id,
  );
  avisar(e, {
    para: 'comercial',
    texto: `${c.nombre} ya es cliente activo`,
    ruta: `/clientes/${c.id}`,
  });
}
const caso = (e: Estado, id: string) => e.vinculaciones.find((v) => v.id === id)!;

export function guardarFormulario(
  e: Estado,
  clienteId: string,
  datos: Record<string, string>,
  avance: number,
) {
  const c = clienteDe(e, clienteId);
  Object.assign(c.datos, datos);
  const v = vinculacionDe(e, clienteId)!;
  v.avancePortal = Math.max(v.avancePortal, avance);
}
export function guardarRelacion(
  e: Estado,
  actor: Actor,
  clienteId: string,
  r: Omit<Relacion, 'id'>,
) {
  const c = clienteDe(e, clienteId);
  c.relaciones.push({ ...r, id: `r${++e.consecutivo}` });
  auditar(e, actor, 'Agregó una relación', r.persona, r.rol, clienteId);
}
export function quitarRelacion(e: Estado, actor: Actor, clienteId: string, id: string) {
  const c = clienteDe(e, clienteId);
  const r = c.relaciones.find((x) => x.id === id)!;
  c.relaciones = c.relaciones.filter((x) => x.id !== id);
  auditar(e, actor, 'Quitó una relación', r.persona, r.rol, clienteId);
}
/** Una relación no se borra al terminar: queda con fecha de fin y se avisa a los sistemas (REQ-048). */
export function terminarRelacion(e: Estado, actor: Actor, clienteId: string, id: string) {
  const r = clienteDe(e, clienteId).relaciones.find((x) => x.id === id)!;
  r.hasta = new Date(e.ahora).toISOString().slice(0, 10);
  auditar(
    e,
    actor,
    'Terminó una relación',
    r.persona,
    `${r.rol}. Novedad enviada a los sistemas de registro`,
    clienteId,
  );
}
export function cargarDocumento(
  e: Estado,
  actor: Actor,
  clienteId: string,
  tipo: string,
  archivo: string,
) {
  const c = clienteDe(e, clienteId);
  c.documentos = [
    ...c.documentos.filter((d) => d.tipo !== tipo),
    { tipo, archivo, fecha: e.ahora, estado: 'cargado' },
  ];
  auditar(e, actor, 'Cargó un documento', tipo, archivo, clienteId);
}
export function consentir(e: Estado, clienteId: string, finalidades: string[]) {
  const c = clienteDe(e, clienteId);
  vinculacionDe(e, clienteId)!.consentimientos = finalidades;
  c.autorizaciones = FINALIDADES.map((finalidad) => ({
    contacto: c.correo,
    finalidad,
    activa: finalidades.includes(finalidad),
  }));
}
export function enviarFormulario(e: Estado, clienteId: string) {
  const v = vinculacionDe(e, clienteId)!;
  if (pasoActual(v)?.tipo !== 'registro') return;
  auditar(e, 'cliente', 'Envió el formulario', clienteDe(e, clienteId).nombre, v.id, clienteId);
  avanzar(e, v, 'cliente', 'Formulario y documentos recibidos por el portal');
}
/** Devuelve lo que bloquea, o cadena vacía si avanzó. */
export function aprobarDatos(e: Estado, actor: Actor, id: string): string {
  const v = caso(e, id);
  const c = clienteDe(e, v.clienteId);
  const mal = validaciones(e, c, v).filter((x) => !x.ok);
  if (mal.length) return mal.map((x) => x.texto).join(', ');
  c.documentos.forEach((d) => (d.estado = 'aprobado'));
  auditar(e, actor, 'Aprobó datos y documentos', c.nombre, v.id, c.id);
  avanzar(e, v, actor, 'Datos y documentos completos');
  return '';
}
export function devolver(
  e: Estado,
  actor: Actor,
  id: string,
  causa: string,
  detalle: string,
  documento?: string,
) {
  const v = caso(e, id);
  const c = clienteDe(e, v.clienteId);
  const p = pasoActual(v)!;
  v.devoluciones.push({ paso: p.nombre, causa, detalle, fecha: e.ahora });
  v.tramos.push({ paso: p.nombre, desde: p.desde!, hasta: e.ahora });
  const d = c.documentos.find((x) => x.tipo === documento);
  if (d) Object.assign(d, { estado: 'devuelto', motivo: `${causa}. ${detalle}` });
  v.pasos.forEach((x) =>
    Object.assign(x, {
      estado: 'pendiente',
      desde: undefined,
      hasta: undefined,
      por: undefined,
      nota: undefined,
    }),
  );
  v.severidad = 0;
  auditar(e, actor, 'Devolvió la solicitud', c.nombre, `${causa}. ${detalle}`, c.id);
  activar(
    e,
    v,
    Math.max(
      0,
      v.pasos.findIndex((x) => x.tipo === 'registro'),
    ),
  );
}
export function resolverListas(
  e: Estado,
  actor: Actor,
  id: string,
  esLaMisma: boolean,
  justificacion: string,
) {
  const v = caso(e, id);
  const c = clienteDe(e, v.clienteId);
  v.listas = { ...v.listas, estado: esLaMisma ? 'confirmada' : 'descartada', justificacion };
  auditar(
    e,
    actor,
    esLaMisma ? 'Confirmó la coincidencia en listas' : 'Descartó la coincidencia en listas',
    c.nombre,
    justificacion,
    c.id,
  );
  if (esLaMisma) rechazarCaso(e, actor, v, 'Coincidencia confirmada en listas restrictivas');
  else avanzar(e, v, actor, 'Coincidencia descartada: es un homónimo');
}
export function asignarSeveridad(
  e: Estado,
  actor: Actor,
  id: string,
  nivel: 1 | 2 | 3,
  concepto: string,
) {
  const v = caso(e, id);
  const c = clienteDe(e, v.clienteId);
  v.severidad = nivel;
  c.riesgo = ({ 1: 'Bajo', 2: 'Medio', 3: 'Alto' } as const)[nivel];
  auditar(e, actor, `Asignó severidad ${nivel}`, c.nombre, concepto, c.id);
  avanzar(e, v, actor, `Severidad ${nivel}. ${concepto}`);
}
export function aprobarPaso(e: Estado, actor: Actor, id: string, comentario: string) {
  const v = caso(e, id);
  const p = pasoActual(v)!;
  auditar(
    e,
    actor,
    `Aprobó: ${p.nombre}`,
    clienteDe(e, v.clienteId).nombre,
    comentario,
    v.clienteId,
  );
  avanzar(e, v, actor, comentario);
}
function rechazarCaso(e: Estado, actor: Actor, v: Vinculacion, motivo: string) {
  const p = pasoActual(v)!;
  cerrarPaso(e, v, p, actor, motivo);
  v.estado = 'rechazada';
  v.fin = e.ahora;
  clienteDe(e, v.clienteId).estado = 'bloqueado';
  auditar(
    e,
    actor,
    'Rechazó la vinculación',
    clienteDe(e, v.clienteId).nombre,
    motivo,
    v.clienteId,
  );
}
export const rechazar = (e: Estado, actor: Actor, id: string, motivo: string) =>
  rechazarCaso(e, actor, caso(e, id), motivo);
export function firmar(e: Estado, clienteId: string, firmante: string) {
  const v = vinculacionDe(e, clienteId)!;
  if (pasoActual(v)?.tipo !== 'firma') return;
  tocar(e, 'autentic');
  auditar(
    e,
    'cliente',
    'Firmó con AutenTIC',
    productoDe(e, v.productoId).contratos.join(', '),
    `Firmante: ${firmante}`,
    clienteId,
  );
  avanzar(e, v, 'cliente', `Firmó ${firmante}`);
}

/* ---------- Clientes ---------- */
export function cambiarDocumento(
  e: Estado,
  actor: Actor,
  id: string,
  tipoDoc: string,
  documento: string,
  motivo: string,
) {
  const c = clienteDe(e, id);
  auditar(
    e,
    actor,
    'Cambió el documento',
    c.nombre,
    `${c.tipoDoc} ${c.documento} → ${tipoDoc} ${documento}. ${motivo}`,
    id,
  );
  c.tipoDoc = tipoDoc;
  c.documento = documento;
}
export function pedirActualizacion(e: Estado, actor: Actor, id: string) {
  avisar(e, {
    para: 'cliente',
    clienteId: id,
    texto: 'Actualice sus datos: su información está por vencer',
  });
  auditar(
    e,
    actor,
    'Pidió actualizar datos',
    clienteDe(e, id).nombre,
    'Aviso enviado por correo',
    id,
  );
}
export function registrarInteraccion(
  e: Estado,
  actor: Actor,
  clienteId: string,
  i: { tipo: string; asunto: string; detalle: string; compromiso?: string },
) {
  e.interacciones.unshift({
    ...i,
    id: `i${++e.consecutivo}`,
    clienteId,
    fecha: e.ahora,
    por: nombreActor(e, actor),
  });
  auditar(e, actor, `Registró ${i.tipo.toLowerCase()}`, i.asunto, i.detalle, clienteId);
}
export function cambiarAutorizacion(
  e: Estado,
  actor: Actor,
  id: string,
  finalidad: string,
  activa: boolean,
) {
  const a = clienteDe(e, id).autorizaciones.find((x) => x.finalidad === finalidad)!;
  a.activa = activa;
  auditar(
    e,
    actor,
    activa ? 'Registró una autorización' : 'Revocó una autorización',
    clienteDe(e, id).nombre,
    finalidad,
    id,
  );
}
export function solicitarCupo(
  e: Estado,
  actor: Actor,
  clienteId: string,
  producto: string,
  monto: number,
) {
  const id = folio(e, 'CUP');
  e.cupos.unshift({
    id,
    clienteId,
    producto,
    monto,
    creada: e.ahora,
    estado: 'En análisis en Riesgos',
  });
  tocar(e, 'riesgos');
  auditar(
    e,
    actor,
    'Envió una solicitud de cupo a Riesgos',
    id,
    `${producto}, ${pesos(monto)}`,
    clienteId,
  );
}

/* ---------- Cotizaciones y catálogo ---------- */
/** Respuesta simulada del servicio de precios de Tesorería. El CRM no calcula precios. */
export function consultarPrecio(e: Estado, productoId: string, plazoDias: number) {
  tocar(e, 'tesoreria');
  const p = productoDe(e, productoId);
  return Number(
    (p.base * (1 + (plazoDias / 360) * (p.base > 100 ? 0.045 : 0.03))).toFixed(
      p.base > 100 ? 2 : 3,
    ),
  );
}
export function registrarCotizacion(
  e: Estado,
  actor: Actor,
  c: Pick<Cotizacion, 'clienteId' | 'productoId' | 'monto' | 'plazo' | 'precio' | 'canal'>,
) {
  const id = folio(e, 'COT');
  e.cotizaciones.unshift({
    ...c,
    id,
    consultada: e.ahora,
    vence: e.ahora + HORA,
    resultado: 'Vigente',
    por: nombreActor(e, actor),
  });
  auditar(
    e,
    actor,
    'Registró una cotización',
    id,
    `${productoDe(e, c.productoId).nombre}, precio de Tesorería ${c.precio.toLocaleString('es-CO')}`,
    c.clienteId,
  );
  return id;
}
export function cerrarCotizacion(
  e: Estado,
  actor: Actor,
  id: string,
  resultado: 'Ganada' | 'Perdida',
  motivo: string,
) {
  const c = e.cotizaciones.find((x) => x.id === id)!;
  Object.assign(c, { resultado, motivo });
  auditar(e, actor, `Cotización ${resultado.toLowerCase()}`, id, motivo, c.clienteId);
}
/** Pide un precio especial. Primero lo revisa Gerencia; el CRM no cambia el precio (REQ-079). */
export function pedirPrecioEspecial(
  e: Estado,
  actor: Actor,
  id: string,
  esperado: number,
  motivo: string,
) {
  const c = e.cotizaciones.find((x) => x.id === id)!;
  c.especial = { esperado, motivo, estado: 'Por aprobar', desde: e.ahora };
  auditar(e, actor, 'Pidió un precio especial', id, motivo, c.clienteId);
  avisar(e, {
    para: 'gerencia',
    texto: `${id}: solicitud de precio especial de ${clienteDe(e, c.clienteId).nombre}`,
    ruta: '/flujos?vista=aprobaciones',
  });
}
export function decidirPrecioEspecial(
  e: Estado,
  actor: Actor,
  id: string,
  decision: 'Aprobada' | 'Devuelta' | 'Rechazada',
  comentario: string,
) {
  const c = e.cotizaciones.find((x) => x.id === id)!;
  const s = c.especial!;
  Object.assign(s, { estado: decision, comentario });
  const verbo = { Aprobada: 'Aprobó', Devuelta: 'Devolvió', Rechazada: 'Rechazó' }[decision];
  auditar(e, actor, `${verbo} la solicitud de precio especial`, id, comentario, c.clienteId);
  if (decision === 'Aprobada') {
    // Respuesta simulada del servicio de Tesorería
    tocar(e, 'tesoreria');
    s.anterior = c.precio;
    c.precio = Number((c.precio + (s.esperado - c.precio) * 0.6).toFixed(c.precio > 100 ? 2 : 3));
    c.consultada = e.ahora;
    c.vence = e.ahora + HORA;
    auditar(
      e,
      'sistema',
      'Tesorería informó un precio nuevo',
      id,
      `${s.anterior.toLocaleString('es-CO')} → ${c.precio.toLocaleString('es-CO')}`,
      c.clienteId,
    );
  }
  avisar(e, {
    para: 'comercial',
    texto:
      decision === 'Aprobada'
        ? `${id}: Tesorería informó un precio nuevo`
        : `${id}: solicitud de precio especial ${decision.toLowerCase()}`,
    ruta: '/comercial?ver=cotizaciones',
  });
}
export function cambiarMeta(e: Estado, actor: Actor, id: string, objetivo: number) {
  const m = e.metas.find((x) => x.id === id)!;
  auditar(e, actor, 'Cambió una meta', m.nombre, `${numero(m.objetivo)} → ${numero(objetivo)}`);
  m.objetivo = objetivo;
}
export function guardarProducto(
  e: Estado,
  actor: Actor,
  id: string,
  documentos: string[],
  contratos: string[],
  condicion: string,
) {
  const p = productoDe(e, id);
  Object.assign(p, { documentos, contratos, condicion });
  auditar(
    e,
    actor,
    'Configuró un producto',
    p.nombre,
    `Documentos: ${documentos.join(', ') || 'los básicos'}. Contratos: ${contratos.join(', ')}`,
  );
}
export function enviarCampana(
  e: Estado,
  actor: Actor,
  id: string,
  enviados: number,
  excluidos: number,
) {
  const c = e.campanas.find((x) => x.id === id)!;
  Object.assign(c, { estado: 'Enviada', enviados });
  auditar(
    e,
    actor,
    'Envió una campaña',
    c.nombre,
    `${enviados} contactos. ${excluidos} excluidos por falta de autorización`,
  );
}

/* ---------- Servicio ---------- */
export function crearCaso(
  e: Estado,
  actor: Actor,
  c: Pick<Caso, 'tipo' | 'clienteId' | 'asunto' | 'causa' | 'canal'> & { texto: string },
) {
  const id = folio(e, 'PQR');
  const por = actor === 'cliente' ? clienteDe(e, c.clienteId).nombre : nombreActor(e, actor);
  const { texto, ...resto } = c;
  e.casos.unshift({
    ...resto,
    id,
    creado: e.ahora,
    horas: 48,
    estado: 'Abierto',
    responsable: 'servicio',
    mensajes: [{ por, texto, fecha: e.ahora }],
  });
  auditar(e, actor, `Creó ${c.tipo.toLowerCase()}`, id, c.asunto, c.clienteId);
  avisar(e, { para: 'servicio', texto: `${id}: ${c.asunto}`, ruta: `/servicio/${id}` });
  return id;
}
const pqr = (e: Estado, id: string) => e.casos.find((c) => c.id === id)!;
export function responderCaso(
  e: Estado,
  actor: Actor,
  id: string,
  texto: string,
  interno: boolean,
) {
  const c = pqr(e, id);
  c.mensajes.push({ por: nombreActor(e, actor), texto, interno, fecha: e.ahora });
  if (c.estado === 'Abierto') c.estado = 'En gestión';
  if (!interno)
    avisar(e, { para: 'cliente', clienteId: c.clienteId, texto: `Hay una respuesta en ${id}` });
  auditar(
    e,
    actor,
    interno ? 'Dejó una nota interna' : 'Respondió al cliente',
    id,
    texto,
    c.clienteId,
  );
}
export function escalarCaso(e: Estado, actor: Actor, id: string, motivo: string) {
  const c = pqr(e, id);
  c.estado = 'Escalado';
  c.responsable = 'gerencia';
  c.mensajes.push({
    por: nombreActor(e, actor),
    texto: `Escalado a Gerencia. ${motivo}`,
    interno: true,
    fecha: e.ahora,
  });
  avisar(e, {
    para: 'gerencia',
    texto: `${id} escalado: ${c.asunto}`,
    ruta: `/servicio/${id}`,
    urgente: true,
  });
  auditar(e, actor, 'Escaló el caso', id, motivo, c.clienteId);
}
export function cerrarCaso(e: Estado, actor: Actor, id: string, causa: string, solucion: string) {
  const c = pqr(e, id);
  Object.assign(c, { estado: 'Cerrado', cerrado: e.ahora, causa, solucion });
  c.mensajes.push({ por: nombreActor(e, actor), texto: solucion, fecha: e.ahora });
  avisar(e, { para: 'cliente', clienteId: c.clienteId, texto: `Cerramos ${id}: ${c.asunto}` });
  auditar(e, actor, 'Cerró el caso', id, `Causa: ${causa}`, c.clienteId);
}
export function gestionarAlerta(
  e: Estado,
  actor: Actor,
  id: string,
  estado: AlertaSarlaft['estado'],
  nota: string,
) {
  const a = e.alertas.find((x) => x.id === id)!;
  a.estado = estado;
  auditar(e, actor, `Alerta ${estado.toLowerCase()}`, id, nota, a.clienteId);
  if (estado === 'Escalada')
    avisar(e, {
      para: 'gerencia',
      texto: `Alerta escalada: ${a.texto}`,
      ruta: '/flujos?vista=alertas',
      urgente: true,
    });
}

/* ---------- Flujos y administración ---------- */
export function publicarFlujo(e: Estado, actor: Actor, pasos: PasoFlujo[], nota: string) {
  const version = e.flujo[0].version + 1;
  e.flujo.unshift({
    version,
    pasos: structuredClone(pasos),
    publicada: e.ahora,
    por: nombreActor(e, actor),
    nota,
  });
  auditar(e, actor, 'Publicó un flujo', `Vinculación, versión ${version}`, nota);
}
export function cambiarPermiso(
  e: Estado,
  actor: Actor,
  rol: Rol,
  permiso: Estado['permisos'][Rol][number],
  activo: boolean,
) {
  e.permisos[rol] = activo
    ? [...e.permisos[rol], permiso]
    : e.permisos[rol].filter((x) => x !== permiso);
  auditar(
    e,
    actor,
    activo ? 'Dio un permiso' : 'Quitó un permiso',
    NOMBRE_ACTOR[rol],
    permiso === 'sensible' ? 'Datos sensibles' : permiso,
  );
}
export function reintentar(e: Estado, actor: Actor, id: string) {
  const i = e.integraciones.find((x) => x.id === id)!;
  Object.assign(i, { estado: 'En línea', error: undefined, ultima: e.ahora });
  auditar(e, actor, 'Reintentó una integración', i.sistema, 'Las novedades pendientes se enviaron');
}
export function leerAvisos(e: Estado, rol: Rol) {
  e.avisos.forEach((a) => a.para === rol && (a.leido = true));
}

/* ---------- Reloj de la demostración ---------- */
/** Al pasar el tiempo, el CRM avisa al 80 %, escala lo vencido y recibe las decisiones de Riesgos. */
export function pasarTiempo(e: Estado, ms: number) {
  e.ahora += ms;
  for (const c of e.casos) {
    const z = plazoCaso(c, e.ahora);
    if (c.estado === 'Cerrado' || c.estado === 'Escalado') continue;
    if (z.nivel === 'vencido') escalarCaso(e, 'sistema', c.id, 'Se venció el tiempo de atención.');
    else if (z.nivel === 'aviso' && !c.avisado) {
      c.avisado = true;
      avisar(e, {
        para: c.responsable,
        texto: `${c.id} está por vencer`,
        ruta: `/servicio/${c.id}`,
        urgente: true,
      });
    }
  }
  for (const v of e.vinculaciones) {
    const p = v.estado === 'curso' && pasoActual(v);
    if (
      p &&
      !p.nota?.startsWith('Escalado') &&
      plazo(p.desde!, p.horas, e.ahora).nivel === 'vencido'
    ) {
      p.nota = `Escalado a ${NOMBRE_ACTOR[p.escala]}`;
      avisar(e, {
        para: p.escala,
        texto: `Tramo vencido: ${p.nombre}, ${clienteDe(e, v.clienteId).nombre}`,
        ruta: `/vinculaciones/${v.id}`,
        urgente: true,
      });
      auditar(
        e,
        'sistema',
        'Escaló un tramo vencido',
        v.id,
        `${p.nombre} a ${NOMBRE_ACTOR[p.escala]}`,
        v.clienteId,
      );
    }
  }
  for (const s of e.cupos)
    if (s.estado === 'En análisis en Riesgos' && e.ahora - s.creada >= 24 * HORA) {
      s.estado = 'Aprobada por Riesgos';
      const vence = new Date(e.ahora + 365 * 24 * HORA).toISOString().slice(0, 10);
      clienteDe(e, s.clienteId).cupos.push({
        producto: s.producto,
        aprobado: s.monto,
        usado: 0,
        vence,
      });
      auditar(
        e,
        'sistema',
        'Recibió la decisión de Riesgos',
        s.id,
        `Cupo aprobado por ${pesos(s.monto)}`,
        s.clienteId,
      );
      avisar(e, {
        para: 'comercial',
        texto: `Riesgos aprobó el cupo ${s.id}`,
        ruta: `/clientes/${s.clienteId}?ver=productos`,
      });
    }
}
export const prefiltroCupo = (e: Estado, clienteId: string) => {
  const c = clienteDe(e, clienteId);
  const v = vinculacionDe(e, clienteId);
  const exigidos = documentosExigidos(e, c.tipo as TipoPersona, v?.productoId ?? 'cdt').filter(
    (d) => d !== 'Contrato marco de derivados',
  );
  const faltan = exigidos.filter(
    (d) => !c.documentos.some((x) => x.tipo === d && x.estado === 'aprobado'),
  );
  return [
    { texto: 'Cliente activo', ok: c.estado === 'activo' },
    { texto: 'Datos al día', ok: !!c.kycVence && aMs(c.kycVence) > e.ahora },
    {
      texto: `Documentos ya entregados: se reutilizan ${exigidos.length - faltan.length} de ${exigidos.length}`,
      ok: !faltan.length,
    },
    {
      texto: 'Sin casos SARLAFT abiertos',
      ok: !e.alertas.some((a) => a.clienteId === clienteId && a.estado !== 'Cerrada'),
    },
  ];
};
