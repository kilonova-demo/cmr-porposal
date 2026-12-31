import { LISTA_SIMULADA, PEP_SIMULADA, TOPE_PROSPECTOS } from './datos';
import { FINALIDADES } from './formulario';
import { aMs, DIA, fecha, HORA, llano, numero, pesos, plural } from './formato';
import {
  audiencia,
  clienteDe,
  documentosExigidos,
  enLista,
  NOMBRE_ACTOR,
  nombreRol,
  pasoActual,
  pendientes,
  plazo,
  plazoCaso,
  productoDe,
  usuarioDe,
  validaciones,
  vinculacionDe,
  type AccionGrupo,
  type Pendiente,
} from './reglas';
import type {
  Actor,
  AlertaSarlaft,
  Aviso,
  Campana,
  Caso,
  Contrato,
  Cotizacion,
  Estado,
  Operacion,
  PasoCaso,
  PasoFlujo,
  Permiso,
  Persona,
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
const abiertosDe = (e: Estado, nombre: string) =>
  e.prospectos.filter((p) => p.responsable === nombre && !p.perdida && !p.clienteId).length;
/** Cuántos prospectos más puede recibir una persona. */
export const cabenEn = (e: Estado, nombre: string) =>
  Math.max(0, TOPE_PROSPECTOS - abiertosDe(e, nombre));
/** Reasigna los que quepan en el tope y devuelve cuántos pasaron. */
export function reasignarProspectos(e: Estado, actor: Actor, ids: string[], nombre: string) {
  const l = e.prospectos.filter((p) => ids.includes(p.id) && p.responsable !== nombre);
  const pasan = l.slice(0, cabenEn(e, nombre));
  for (const p of pasan) {
    auditar(e, actor, 'Reasignó el prospecto', p.nombre, `${p.responsable} → ${nombre}`);
    p.responsable = nombre;
  }
  return pasan.length;
}
/** Consulta rápida al registrar, solo con el nombre y el contacto. No reemplaza la de la vinculación. */
export function validarProspecto(e: Estado, actor: Actor, id: string) {
  const p = e.prospectos.find((x) => x.id === id)!;
  const es = (n: string) => [p.nombre, p.contacto].some((x) => llano(x) === llano(n));
  const lista = LISTA_SIMULADA.find((x) => es(x.persona));
  const pep = PEP_SIMULADA.find((x) => es(x.persona));
  tocar(e, 'listas');
  p.listas = lista
    ? {
        estado: 'posible',
        persona: lista.persona,
        detalle: `${lista.porcentaje} % de parecido con ${lista.coincide}`,
        fecha: e.ahora,
      }
    : pep
      ? { estado: 'pep', persona: pep.persona, detalle: pep.cargo, fecha: e.ahora }
      : { estado: 'limpia', detalle: 'Sin coincidencias', fecha: e.ahora };
  if (lista || pep) p.medidas = true;
  auditar(e, actor, 'Validó listas y PEP del prospecto', p.nombre, p.listas.detalle);
  return p.listas;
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
  p: Omit<
    Prospecto,
    'id' | 'etapa' | 'probabilidad' | 'responsable' | 'entidad' | 'listas' | 'perdida'
  >,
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
  prepararContratos(e, p.id, p.productoId);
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
  if (p.tipo === 'firma')
    e.contratos.forEach((k) => {
      if (k.clienteId === c.id && k.productoId === v.productoId && k.estado !== 'Firmado')
        Object.assign(k, { estado: 'Por firmar', fecha: e.ahora });
    });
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
  propio = false,
) {
  const c = clienteDe(e, clienteId);
  c.documentos = [
    ...c.documentos.filter((d) => d.tipo !== tipo),
    { tipo, archivo, fecha: e.ahora, estado: 'cargado', propio },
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
  e.contratos.forEach((k) => {
    if (k.clienteId === clienteId && k.productoId === v.productoId)
      Object.assign(k, { estado: 'Firmado', fecha: e.ahora });
  });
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

/* ---------- Contratos ---------- */
export const PASOS_CONTRATO: { estado: Contrato['estado']; responsable: string }[] = [
  { estado: 'En elaboración', responsable: 'Comercial' },
  { estado: 'En revisión', responsable: 'Jurídica' },
  { estado: 'Por firmar', responsable: 'Cliente, con AutenTIC' },
  { estado: 'Firmado', responsable: 'Archivo en OnBase' },
];
function prepararContratos(e: Estado, clienteId: string, productoId: string) {
  for (const nombre of productoDe(e, productoId).contratos)
    e.contratos.push({
      id: `k${++e.consecutivo}`,
      clienteId,
      productoId,
      nombre,
      estado: 'En elaboración',
      fecha: e.ahora,
    });
}
export function abrirProducto(e: Estado, actor: Actor, clienteId: string, productoId: string) {
  const numero = `${productoId.toUpperCase().slice(0, 3)}-${++e.consecutivo}`;
  clienteDe(e, clienteId).productos.push({ productoId, numero, estado: 'En apertura', saldo: 0 });
  prepararContratos(e, clienteId, productoId);
  auditar(
    e,
    actor,
    'Inició la apertura de un producto',
    productoDe(e, productoId).nombre,
    `${numero}. Contratos: ${productoDe(e, productoId).contratos.join(', ')}`,
    clienteId,
  );
}
/** Pasa el contrato al estado siguiente. Con todos firmados, el producto queda vigente. */
export function avanzarContrato(e: Estado, actor: Actor, id: string) {
  const k = e.contratos.find((x) => x.id === id)!;
  const i = PASOS_CONTRATO.findIndex((x) => x.estado === k.estado);
  const sigue = PASOS_CONTRATO[i + 1];
  if (!sigue) return;
  auditar(e, actor, 'Avanzó un contrato', k.nombre, `${k.estado} → ${sigue.estado}`, k.clienteId);
  Object.assign(k, { estado: sigue.estado, fecha: e.ahora });
  if (sigue.estado === 'Firmado') tocar(e, 'autentic');
  const hermanos = e.contratos.filter(
    (x) => x.clienteId === k.clienteId && x.productoId === k.productoId,
  );
  if (hermanos.every((x) => x.estado === 'Firmado'))
    clienteDe(e, k.clienteId).productos.forEach((p) => {
      if (p.productoId === k.productoId && p.estado === 'En apertura') p.estado = 'Vigente';
    });
}

/* ---------- Instrucciones y operaciones ---------- */
export function recibirInstruccion(
  e: Estado,
  actor: Actor,
  o: Pick<Operacion, 'clienteId' | 'productoId' | 'monto' | 'ordenante' | 'canal'>,
) {
  const id = folio(e, 'OPE');
  e.operaciones.unshift({ ...o, id, recibida: e.ahora, estado: 'Instrucción recibida' });
  auditar(
    e,
    actor,
    'Recibió una instrucción',
    id,
    `${productoDe(e, o.productoId).nombre}. Ordena ${o.ordenante}`,
    o.clienteId,
  );
  return id;
}
export function confirmarOperacion(e: Estado, actor: Actor, id: string) {
  const o = e.operaciones.find((x) => x.id === id)!;
  // Con referencia ya quedó en el sistema transaccional: no se registra dos veces
  if (o.referencia) return;
  tocar(e, 'calypso');
  Object.assign(o, { estado: 'Confirmada', referencia: `CAL-${771_000 + ++e.consecutivo}` });
  auditar(e, actor, 'Confirmó la operación', id, `Calypso devolvió ${o.referencia}`, o.clienteId);
  avisar(e, { para: 'cliente', clienteId: o.clienteId, texto: `Confirmamos su operación ${id}` });
}

/* ---------- Clientes ---------- */
/** Consulta de listas durante la relación, no solo al vincular (REQ-018). */
export function consultarListas(e: Estado, actor: Actor, id: string) {
  const c = clienteDe(e, id);
  tocar(e, 'listas');
  const h = enLista(c.relaciones);
  const texto = h
    ? `Posible coincidencia: ${h.persona}, ${h.porcentaje} %`
    : `Sin coincidencias en ${plural(c.relaciones.length + 1, 'consulta', 'consultas')}`;
  auditar(e, actor, 'Consultó listas restrictivas', c.nombre, texto, id);
  return { ok: !h, texto };
}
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
/* ---------- Campañas ---------- */
export type DatosCampana = Pick<
  Campana,
  | 'nombre'
  | 'objetivo'
  | 'canal'
  | 'mensaje'
  | 'publico'
  | 'sector'
  | 'productoId'
  | 'riesgo'
  | 'grupoId'
  | 'gestiona'
  | 'aprueba'
  | 'consulta'
>;
const campana = (e: Estado, id: string) => e.campanas.find((x) => x.id === id)!;
const rutaCampana = (id: string) => `/comercial?ver=campanas&campana=${id}`;
export function guardarCampana(e: Estado, actor: Actor, d: DatosCampana, id?: string) {
  const roles = `Gestiona: ${d.gestiona.map((r) => nombreRol(e, r)).join(', ')}. Aprueba: ${nombreRol(e, d.aprueba)}`;
  if (id) {
    // Cambiar el segmento o el mensaje obliga a aprobar de nuevo
    Object.assign(campana(e, id), d, { estado: 'Borrador', comentario: undefined });
    auditar(e, actor, 'Cambió una campaña', d.nombre, roles);
    return id;
  }
  const nuevo = `c${++e.consecutivo}`;
  e.campanas.unshift({
    ...d,
    id: nuevo,
    estado: 'Borrador',
    por: nombreActor(e, actor),
    excluidos: 0,
    destinatarios: [],
  });
  auditar(e, actor, 'Creó una campaña', d.nombre, roles);
  return nuevo;
}
export function pedirAprobacionCampana(e: Estado, actor: Actor, id: string) {
  const c = campana(e, id);
  c.estado = 'Por aprobar';
  auditar(e, actor, 'Envió la campaña a aprobación', c.nombre, `A ${nombreRol(e, c.aprueba)}`);
  avisar(e, { para: c.aprueba, texto: `Campaña por aprobar: ${c.nombre}`, ruta: rutaCampana(id) });
}
export function decidirCampana(
  e: Estado,
  actor: Actor,
  id: string,
  estado: 'Aprobada' | 'Devuelta',
  comentario: string,
) {
  const c = campana(e, id);
  Object.assign(c, { estado, comentario });
  auditar(
    e,
    actor,
    estado === 'Aprobada' ? 'Aprobó la campaña' : 'Devolvió la campaña',
    c.nombre,
    comentario,
  );
  c.gestiona.forEach((para) =>
    avisar(e, {
      para,
      texto: `Campaña ${estado.toLowerCase()}: ${c.nombre}`,
      ruta: rutaCampana(id),
    }),
  );
}
export function enviarCampana(e: Estado, actor: Actor, id: string) {
  const c = campana(e, id);
  const { dentro, fuera } = audiencia(e, c);
  Object.assign(c, {
    estado: 'Enviada',
    enviada: e.ahora,
    destinatarios: dentro,
    excluidos: fuera.length,
  });
  auditar(
    e,
    actor,
    'Envió una campaña',
    c.nombre,
    `${plural(dentro.length, 'contacto', 'contactos')}. ${fuera.length} sin autorización, por fuera`,
  );
}
/** Los prospectos que respondieron pasan a Contactado. */
export function llevarRespuestas(e: Estado, actor: Actor, id: string) {
  const c = campana(e, id);
  const l = c.destinatarios
    .filter((d) => d.tipo === 'prospecto' && d.estado === 'Respondió')
    .map((d) => e.prospectos.find((p) => p.id === d.id)!)
    .filter((p) => p.etapa === 'Identificado' && !p.clienteId && !p.perdida);
  l.forEach((p) => moverProspecto(e, actor, p.id, 'Contactado'));
  return l.length;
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
  auditar(
    e,
    actor,
    'Publicó un flujo',
    `Vinculación, versión ${version}`,
    `${nota}. Agentes activos: ${
      pasos
        .filter((p) => p.agente)
        .map((p) => p.nombre)
        .join(', ') || 'ninguno'
    }`,
  );
}
export function cambiarPermiso(
  e: Estado,
  actor: Actor,
  rol: string,
  permiso: Permiso,
  activo: boolean,
) {
  const modulo = permiso.split(':')[0] as Permiso;
  // Actuar exige ver el módulo. Quitar el módulo quita también sus acciones.
  e.permisos[rol] = activo
    ? [...new Set([...e.permisos[rol], modulo, permiso])]
    : e.permisos[rol].filter((x) => x !== permiso && !x.startsWith(`${permiso}:`));
  auditar(
    e,
    actor,
    activo ? 'Dio un permiso' : 'Quitó un permiso',
    nombreRol(e, rol),
    permiso === 'sensible' ? 'Datos sensibles' : permiso.replace(':', ', '),
  );
}
/** Un rol nuevo empieza con los permisos de otro y se ajusta. */
export function crearRol(
  e: Estado,
  actor: Actor,
  nombre: string,
  descripcion: string,
  desde: string,
) {
  const id = `rol${++e.consecutivo}`;
  e.roles.push({ id, nombre, descripcion });
  e.permisos[id] = [...e.permisos[desde]];
  auditar(e, actor, 'Creó un rol', nombre, `Con los permisos de ${nombreRol(e, desde)}`);
  return id;
}
export function guardarPersona(e: Estado, actor: Actor, p: Omit<Persona, 'id'>, id?: string) {
  const x = e.equipo.find((y) => y.id === id);
  if (x) {
    auditar(e, actor, 'Cambió el rol', x.nombre, `${nombreRol(e, x.rol)} → ${nombreRol(e, p.rol)}`);
    Object.assign(x, p);
  } else {
    e.equipo.push({ ...p, id: `u${++e.consecutivo}` });
    auditar(e, actor, 'Agregó una persona', p.nombre, `Rol: ${nombreRol(e, p.rol)}`);
  }
}
export function configurarTablero(e: Estado, actor: Actor, rol: Rol, graficas: string[]) {
  e.tableros[rol] = graficas;
  auditar(e, actor, 'Configuró su tablero', nombreRol(e, rol), graficas.join(', '));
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
      s.estado = 'En comité';
      auditar(
        e,
        'sistema',
        'Recibió el concepto de Riesgos',
        s.id,
        `Favorable por ${pesos(s.monto)}. Pasa a comité`,
        s.clienteId,
      );
      avisar(e, {
        para: 'gerencia',
        texto: `Cupo ${s.id} listo para comité`,
        ruta: `/clientes/${s.clienteId}?ver=productos`,
      });
    }
  for (const o of e.operaciones)
    if (o.estado === 'Confirmada' && e.ahora - o.recibida >= 2 * DIA) {
      o.estado = 'Cumplida';
      auditar(e, 'sistema', 'Calypso informó el cumplimiento', o.id, o.referencia, o.clienteId);
    }
  // Aperturas y respuestas simuladas: 7 de cada 10 abren y 3 responden
  for (const c of e.campanas)
    if (c.enviada && !c.historico)
      c.destinatarios.forEach((d, i) => {
        const horas = (e.ahora - c.enviada!) / HORA;
        if (horas >= 24 && i % 10 < 3) d.estado = 'Respondió';
        else if (horas >= 4 && i % 10 < 7) d.estado = 'Abrió';
      });
}
/** Registra en el CRM lo que decidió el comité. El CRM no calcula ni aprueba el cupo. */
export function decidirCupo(
  e: Estado,
  actor: Actor,
  id: string,
  estado: 'Aprobada' | 'Negada',
  acta: string,
  comentario: string,
) {
  const s = e.cupos.find((x) => x.id === id)!;
  Object.assign(s, { estado, acta, comentario });
  tocar(e, 'riesgos');
  if (estado === 'Aprobada')
    clienteDe(e, s.clienteId).cupos.push({
      producto: s.producto,
      aprobado: s.monto,
      usado: 0,
      vence: new Date(e.ahora + 365 * DIA).toISOString().slice(0, 10),
    });
  auditar(
    e,
    actor,
    `Registró la decisión del comité: ${estado.toLowerCase()}`,
    id,
    `Acta ${acta}. ${comentario}`,
    s.clienteId,
  );
  avisar(e, {
    para: 'comercial',
    texto: `Cupo ${id}: solicitud ${estado.toLowerCase()} en comité`,
    ruta: `/clientes/${s.clienteId}?ver=productos`,
  });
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

/* ---------- Acciones en grupo ---------- */
/** Hace una acción de la bandeja. Devuelve el motivo si no se pudo. */
function resolver(
  e: Estado,
  rol: Rol,
  p: Pendiente,
  accion: AccionGrupo,
  d: { texto?: string; causa?: string; fecha?: string },
): string {
  const texto = d.texto ?? '';
  const id = p.clave;
  switch (accion) {
    case 'validar': {
      const falta = aprobarDatos(e, rol, id);
      return falta && `No cumple: ${falta.toLowerCase()}`;
    }
    case 'aprobar':
    case 'devolver': {
      const decision = accion === 'aprobar' ? 'Aprobada' : 'Devuelta';
      if (p.tipo === 'Vinculación') aprobarPaso(e, rol, id, texto);
      else if (p.tipo === 'Campaña') decidirCampana(e, rol, id, decision, texto);
      else decidirPrecioEspecial(e, rol, id, decision, texto);
      return '';
    }
    case 'responder':
      responderCaso(e, rol, id, texto, false);
      return '';
    case 'tomar':
      gestionarAlerta(e, rol, id, 'En gestión', 'Tomó la alerta');
      return '';
    case 'cerrar':
      if (p.pqr) cerrarCaso(e, rol, id, d.causa!, texto);
      else gestionarAlerta(e, rol, id, 'Cerrada', texto);
      return '';
    case 'escalar':
      if (p.pqr) escalarCaso(e, rol, id, texto);
      else gestionarAlerta(e, rol, id, 'Escalada', texto);
      return '';
    case 'enviar':
      if (p.tipo === 'Actualización') pedirActualizacion(e, rol, p.clienteId!);
      else {
        avisar(e, {
          para: 'cliente',
          clienteId: p.clienteId,
          texto: `Su producto ${id} está por vencer. Cuéntenos si lo renueva.`,
        });
        auditar(e, rol, 'Avisó un vencimiento', id, 'Aviso enviado por correo', p.clienteId);
      }
      e.enEspera[id] = e.ahora + 3 * DIA;
      return '';
    case 'completar':
      delete e.prospectos.find((x) => x.id === id)!.proxima;
      auditar(e, rol, 'Completó una actividad', p.cliente, p.titulo);
      return '';
    case 'reprogramar':
      agendarActividad(e, rol, id, { texto: p.titulo, fecha: d.fecha! });
      return '';
    case 'reintentar':
      reintentar(e, rol, id);
      return '';
  }
}
/**
 * Aplica una acción a varias tareas de la bandeja. Solo a las que siguen pendientes y la admiten:
 * así se respetan los permisos. Cada una queda en la auditoría por separado.
 */
export function resolverGrupo(
  e: Estado,
  rol: Rol,
  claves: string[],
  accion: AccionGrupo,
  d: { texto?: string; causa?: string; fecha?: string } = {},
) {
  const elegidas = new Set(claves);
  const fallidas: { clave: string; cliente: string; ruta: string; motivo: string }[] = [];
  let hechas = 0;
  for (const p of pendientes(e, rol)) {
    if (!elegidas.has(p.clave) || !p.acciones.includes(accion)) continue;
    const motivo = resolver(e, rol, p, accion, d);
    if (motivo) fallidas.push({ clave: p.clave, cliente: p.cliente, ruta: p.ruta, motivo });
    else hechas++;
  }
  return { hechas, fallidas };
}
export const moverProspectos = (
  e: Estado,
  actor: Actor,
  ids: string[],
  etapa: Prospecto['etapa'],
) => ids.forEach((id) => moverProspecto(e, actor, id, etapa));
export const perderProspectos = (e: Estado, actor: Actor, ids: string[], motivo: string) =>
  ids.forEach((id) => perderProspecto(e, actor, id, motivo));
export function autorizarYEnviar(e: Estado, clienteId: string, finalidades: string[]) {
  consentir(e, clienteId, finalidades);
  enviarFormulario(e, clienteId);
}
/** Cada ingreso queda en la auditoría (REQ-067). */
export const registrarIngreso = (e: Estado, quien: { rol?: Rol | null; portal?: string | null }) =>
  quien.portal
    ? auditar(
        e,
        'cliente',
        'Ingresó al portal',
        clienteDe(e, quien.portal).nombre,
        'Con doble factor',
        quien.portal,
      )
    : auditar(e, quien.rol!, 'Ingresó al CRM', nombreRol(e, quien.rol!), 'Con doble factor');
