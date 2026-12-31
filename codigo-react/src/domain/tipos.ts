/** Modelo del CRM. Los nombres siguen el vocabulario del anexo técnico. */
export type Rol = 'comercial' | 'cumplimiento' | 'gerencia' | 'servicio' | 'admin';
export type Actor = Rol | 'cliente' | 'sistema';
export type EntidadId = 'matriz' | 'filial';
export type TipoPersona = 'juridica' | 'natural';
export type EstadoCliente = 'vinculacion' | 'activo' | 'inactivo' | 'integracion' | 'bloqueado';
export type Modulo =
  | 'clientes'
  | 'comercial'
  | 'vinculaciones'
  | 'flujos'
  | 'servicio'
  | 'conocimiento'
  | 'reportes'
  | 'administracion';
export type Accion = 'crear' | 'editar' | 'aprobar' | 'exportar';
/** El módulo solo es verlo. Las acciones van aparte: «comercial:crear». */
export type Permiso = Modulo | `${Modulo}:${Accion}` | 'sensible';

/** RBAC: la persona recibe un rol y el rol trae los permisos. */
export interface RolDefinido {
  id: string;
  nombre: string;
  descripcion: string;
  /** Los cinco roles de la demostración no se borran */
  base?: boolean;
}
/** Resto del equipo. No inicia sesión en la demostración. */
export interface Persona {
  id: string;
  nombre: string;
  rol: string;
  entidades: EntidadId[];
}

export interface Usuario {
  rol: Rol;
  nombre: string;
  cargo: string;
  entidades: EntidadId[];
}

export interface Relacion {
  id: string;
  persona: string;
  documento: string;
  rol: string;
  participacion?: number;
  desde: string;
  hasta?: string;
  pep?: 'PEP' | 'PEP relacionado';
  beneficiario?: boolean;
}

export interface Documento {
  tipo: string;
  archivo: string;
  fecha: number;
  estado: 'cargado' | 'aprobado' | 'devuelto';
  motivo?: string;
  /** Lo cargó quien usa la maqueta. El contenido vive solo en su pestaña. */
  propio?: boolean;
}

export interface ProductoCliente {
  productoId: string;
  numero: string;
  estado: 'Vigente' | 'En apertura' | 'Cancelado';
  saldo: number;
  vence?: string;
}

export interface Cupo {
  producto: string;
  aprobado: number;
  usado: number;
  vence: string;
}

export interface SolicitudCupo {
  id: string;
  clienteId: string;
  monto: number;
  producto: string;
  creada: number;
  estado: 'En análisis en Riesgos' | 'En comité' | 'Aprobada' | 'Negada';
  acta?: string;
  comentario?: string;
}

/** Contrato marco, anexos, ISDA y Corfidiario, con estado y responsable (REQ-023). */
export interface Contrato {
  id: string;
  clienteId: string;
  productoId: string;
  nombre: string;
  estado: 'En elaboración' | 'En revisión' | 'Por firmar' | 'Firmado';
  fecha: number;
}

/** Instrucción de un ordenante y su operación (REQ-038 a REQ-040). */
export interface Operacion {
  id: string;
  clienteId: string;
  productoId: string;
  monto: number;
  ordenante: string;
  canal: string;
  recibida: number;
  estado: 'Instrucción recibida' | 'Confirmada' | 'Cumplida';
  /** Número que devuelve el sistema transaccional */
  referencia?: string;
}

export interface Autorizacion {
  contacto: string;
  finalidad: string;
  activa: boolean;
}

export interface Cliente {
  id: string;
  nombre: string;
  tipo: TipoPersona;
  tipoDoc: string;
  documento: string;
  estado: EstadoCliente;
  entidad: EntidadId;
  sector: string;
  ciudad: string;
  telefono: string;
  correo: string;
  responsable: string;
  /** Nodo que lo controla dentro del grupo económico */
  controla?: string;
  grupoId?: string;
  riesgo: 'Bajo' | 'Medio' | 'Alto';
  kycVence?: string;
  datos: Record<string, string>;
  relaciones: Relacion[];
  documentos: Documento[];
  productos: ProductoCliente[];
  cupos: Cupo[];
  autorizaciones: Autorizacion[];
}

export interface NodoGrupo {
  id: string;
  nombre: string;
  tipo: 'Grupo' | 'Holding' | 'Subsidiaria' | 'Contraparte';
  padre?: string;
  participacion?: number;
  clienteId?: string;
}

export type EtapaOportunidad = 'Identificado' | 'Contactado' | 'Visita' | 'Propuesta';

/** Primera validación, solo con nombre y documento. La completa se hace en la vinculación. */
export interface RevisionListas {
  estado: 'limpia' | 'posible' | 'pep';
  persona?: string;
  detalle: string;
  fecha: number;
}

export interface Prospecto {
  id: string;
  nombre: string;
  tipo: TipoPersona;
  tipoDoc: string;
  documento: string;
  contacto: string;
  correo: string;
  telefono: string;
  ciudad: string;
  sector: string;
  canal: string;
  etapa: EtapaOportunidad;
  probabilidad: number;
  valor: number;
  fechaEsperada: string;
  responsable: string;
  entidad: EntidadId;
  productoId: string;
  medidas: boolean;
  proposito: string;
  /** Autorizó el contacto comercial */
  autoriza?: boolean;
  listas?: RevisionListas;
  proxima?: { texto: string; fecha: string };
  perdida?: { motivo: string; fecha: number };
  clienteId?: string;
}

export type EtapaVinculacion = 'Registro' | 'Validación' | 'Firmas';
export type TipoPaso =
  'registro' | 'datos' | 'listas' | 'severidad' | 'aprobacion' | 'tarea' | 'firma' | 'notificacion';

export interface PasoFlujo {
  id: string;
  nombre: string;
  etapa: EtapaVinculacion;
  tipo: TipoPaso;
  responsable: Actor;
  /** ANS del tramo, en horas */
  horas: number;
  /** El paso solo corre desde esta severidad. 1: siempre. */
  minSeveridad: 1 | 2 | 3;
  escala: Rol;
  /** Un agente prepara el paso. La decisión es de la persona responsable. */
  agente?: boolean;
}

export interface VersionFlujo {
  version: number;
  pasos: PasoFlujo[];
  publicada: number;
  por: string;
  nota: string;
}

export interface PasoCaso extends PasoFlujo {
  estado: 'pendiente' | 'curso' | 'hecho' | 'omitido';
  desde?: number;
  hasta?: number;
  por?: string;
  nota?: string;
}

export interface Tramo {
  paso: string;
  desde: number;
  hasta: number;
}

export interface Vinculacion {
  id: string;
  clienteId: string;
  productoId: string;
  version: number;
  pasos: PasoCaso[];
  severidad: 0 | 1 | 2 | 3;
  listas: {
    estado: 'pendiente' | 'limpia' | 'posible' | 'descartada' | 'confirmada';
    persona?: string;
    lista?: string;
    porcentaje?: number;
    justificacion?: string;
  };
  devoluciones: { paso: string; causa: string; detalle: string; fecha: number }[];
  tramos: Tramo[];
  estado: 'curso' | 'finalizada' | 'rechazada';
  inicio: number;
  fin?: number;
  /** Paso del formulario en el que quedó el cliente */
  avancePortal: number;
  consentimientos: string[];
}

export interface Caso {
  id: string;
  tipo: 'Petición' | 'Queja' | 'Reclamo' | 'Consulta';
  clienteId: string;
  asunto: string;
  causa: string;
  canal: string;
  creado: number;
  horas: number;
  estado: 'Abierto' | 'En gestión' | 'Escalado' | 'Cerrado';
  responsable: Rol;
  cerrado?: number;
  solucion?: string;
  avisado?: boolean;
  mensajes: { por: string; texto: string; fecha: number; interno?: boolean }[];
}

export interface Cotizacion {
  id: string;
  clienteId: string;
  productoId: string;
  monto: number;
  plazo: number;
  precio: number;
  consultada: number;
  vence: number;
  canal: string;
  resultado: 'Vigente' | 'Ganada' | 'Perdida';
  motivo?: string;
  por: string;
  especial?: PrecioEspecial;
}

/** Gerencia aprueba que se pida. El precio siempre lo informa Tesorería. */
export interface PrecioEspecial {
  esperado: number;
  motivo: string;
  estado: 'Por aprobar' | 'Devuelta' | 'Rechazada' | 'Aprobada';
  desde: number;
  comentario?: string;
  /** Precio que tenía antes de la nueva respuesta de Tesorería */
  anterior?: number;
}

export interface Meta {
  id: string;
  rol: Rol;
  nombre: string;
  objetivo: number;
  unidad: 'pesos' | 'cantidad' | 'porcentaje' | 'horas';
  /** Se cumple al quedar en el objetivo o por debajo */
  maximo?: boolean;
  ruta: string;
}

export interface Producto {
  id: string;
  nombre: string;
  segmentos: string[];
  documentos: string[];
  contratos: string[];
  condicion: string;
  /** Precio base que devuelve el servicio simulado de Tesorería */
  base: number;
  unidad: string;
}

export interface Interaccion {
  id: string;
  clienteId: string;
  tipo: string;
  asunto: string;
  detalle: string;
  fecha: number;
  por: string;
  compromiso?: string;
}

export interface AlertaSarlaft {
  id: string;
  clienteId: string;
  texto: string;
  recibida: number;
  horas: number;
  estado: 'Recibida' | 'En gestión' | 'Escalada' | 'Cerrada';
}

export interface Articulo {
  id: string;
  titulo: string;
  tema: string;
  publico: 'Interno' | 'Clientes';
  texto: string;
  versiones: { version: number; fecha: string; nota: string }[];
}

export interface Destinatario {
  id: string;
  tipo: 'cliente' | 'prospecto';
  nombre: string;
  estado: 'Enviado' | 'Abrió' | 'Respondió';
}
export interface Campana {
  id: string;
  nombre: string;
  objetivo: string;
  canal: string;
  mensaje: string;
  publico: 'Clientes' | 'Prospectos' | 'Clientes y prospectos';
  /** Segmento. Vacío: todos. */
  sector?: string;
  productoId?: string;
  riesgo?: Cliente['riesgo'];
  grupoId?: string;
  /** Roles de la campaña */
  gestiona: Rol[];
  aprueba: Rol;
  consulta: Rol[];
  estado: 'Borrador' | 'Por aprobar' | 'Devuelta' | 'Aprobada' | 'Enviada';
  comentario?: string;
  por: string;
  enviada?: number;
  excluidos: number;
  destinatarios: Destinatario[];
  /** Cifras de una campaña anterior a la demostración */
  historico?: Resultados;
}
export interface Resultados {
  enviados: number;
  aperturas: number;
  respuestas: number;
  prospectos: number;
  clientes: number;
}

export interface Integracion {
  id: string;
  sistema: string;
  uso: string;
  estado: 'En línea' | 'Con errores';
  ultima: number;
  error?: string;
}

export interface Evento {
  n: number;
  fecha: number;
  por: string;
  actor: Actor;
  accion: string;
  objeto: string;
  clienteId?: string;
  detalle: string;
  huella: string;
}

export interface Aviso {
  id: number;
  para: Actor;
  clienteId?: string;
  texto: string;
  ruta?: string;
  urgente?: boolean;
  leido: boolean;
  fecha: number;
}

export interface Estado {
  ahora: number;
  consecutivo: number;
  /** Tareas de la bandeja que esperan al cliente, y hasta cuándo */
  enEspera: Record<string, number>;
  usuarios: Usuario[];
  roles: RolDefinido[];
  equipo: Persona[];
  permisos: Record<string, Permiso[]>;
  /** Gráficas que cada rol eligió ver en Reportes */
  tableros: Record<string, string[]>;
  clientes: Cliente[];
  grupo: NodoGrupo[];
  prospectos: Prospecto[];
  vinculaciones: Vinculacion[];
  flujo: VersionFlujo[];
  casos: Caso[];
  cotizaciones: Cotizacion[];
  productos: Producto[];
  interacciones: Interaccion[];
  alertas: AlertaSarlaft[];
  articulos: Articulo[];
  campanas: Campana[];
  integraciones: Integracion[];
  cupos: SolicitudCupo[];
  contratos: Contrato[];
  operaciones: Operacion[];
  auditoria: Evento[];
  avisos: Aviso[];
  metas: Meta[];
}
