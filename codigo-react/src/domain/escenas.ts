import * as A from './acciones';
import { estadoInicial } from './datos';
import { conVolumen } from './volumen';
import { FINALIDADES, FORMULARIO } from './formulario';
import { HORA } from './formato';
import { documentosExigidos, vinculacionDe } from './reglas';
import type { Estado, Relacion, Rol } from './tipos';

export const PROTAGONISTA = 'andamar-energia';

export const RELACIONES_EJEMPLO: Omit<Relacion, 'id'>[] = [
  {
    persona: 'Andamar Holding S.A.S.',
    documento: 'NIT 900555101',
    rol: 'Accionista',
    participacion: 85,
    desde: '2014-03-18',
  },
  {
    persona: 'Tomás Quiroga Rincón',
    documento: 'CC 1000555015',
    rol: 'Accionista',
    participacion: 15,
    desde: '2018-07-01',
    pep: 'PEP relacionado',
  },
  {
    persona: 'Helena Quiroga Rincón',
    documento: 'CC 1000555001',
    rol: 'Beneficiario final',
    desde: '2014-03-18',
    beneficiario: true,
  },
  {
    persona: 'Rodrigo Salas Medina',
    documento: 'CC 1000555016',
    rol: 'Representante legal',
    desde: '2023-05-02',
  },
  {
    persona: 'Daniel Acosta Neira',
    documento: 'CC 1000555017',
    rol: 'Ordenante',
    desde: '2024-01-15',
    hasta: '2028-01-15',
  },
];

/** Completa el formulario y los documentos del cliente con datos ficticios. */
export function completarEjemplo(e: Estado, clienteId: string) {
  const c = e.clientes.find((x) => x.id === clienteId)!;
  const v = vinculacionDe(e, clienteId)!;
  const datos = Object.fromEntries(
    FORMULARIO[c.tipo]
      .flatMap((s) => s.campos)
      .filter((x) => !c.datos[x.id] && x.ejemplo)
      .map((x) => [x.id, x.ejemplo]),
  );
  A.guardarFormulario(e, clienteId, datos, 0);
  if (c.tipo === 'juridica' && !c.relaciones.length)
    (clienteId === PROTAGONISTA
      ? RELACIONES_EJEMPLO
      : [
          {
            persona: 'Persona de ejemplo',
            documento: 'CC 1000555099',
            rol: 'Accionista',
            participacion: 100,
            desde: '2020-01-01',
            beneficiario: true,
          },
        ]
    ).forEach((r) => A.guardarRelacion(e, 'cliente', clienteId, r));
  documentosExigidos(e, c.tipo, v.productoId).forEach((d) => {
    if (!c.documentos.some((x) => x.tipo === d && x.estado !== 'devuelto'))
      A.cargarDocumento(e, 'cliente', clienteId, d, 'archivo-de-ejemplo.pdf');
  });
}

const vin = (e: Estado) => vinculacionDe(e, PROTAGONISTA)!.id;
const pausa = (e: Estado, h: number) => (e.ahora += h * HORA);
/** Lo que ocurre en cada escena. Sirve para empezar la demostración en cualquiera de ellas. */
const GUION: ((e: Estado) => void)[] = [
  (e) => {
    A.moverProspecto(e, 'comercial', PROTAGONISTA, 'Propuesta');
    A.convertir(e, 'comercial', PROTAGONISTA);
  },
  (e) => {
    pausa(e, 3);
    completarEjemplo(e, PROTAGONISTA);
    A.consentir(e, PROTAGONISTA, FINALIDADES);
    A.guardarFormulario(e, PROTAGONISTA, {}, 5);
    A.enviarFormulario(e, PROTAGONISTA);
  },
  (e) => {
    pausa(e, 1);
    A.aprobarDatos(e, 'comercial', vin(e));
    pausa(e, 1);
    A.resolverListas(
      e,
      'cumplimiento',
      vin(e),
      false,
      'El documento y la fecha de nacimiento son distintos.',
    );
    A.asignarSeveridad(
      e,
      'cumplimiento',
      vin(e),
      3,
      'Accionista relacionado con una persona expuesta políticamente.',
    );
    pausa(e, 1);
    A.aprobarPaso(e, 'cumplimiento', vin(e), 'Debida diligencia completa.');
    pausa(e, 1);
    A.aprobarPaso(e, 'gerencia', vin(e), 'Aprobado con seguimiento semestral.');
    pausa(e, 1);
    A.firmar(e, PROTAGONISTA, 'Rodrigo Salas Medina');
  },
  () => undefined,
  (e) => {
    const precio = A.consultarPrecio(e, 'forward', 90);
    const id = A.registrarCotizacion(e, 'comercial', {
      clienteId: PROTAGONISTA,
      productoId: 'forward',
      monto: 500_000,
      plazo: 90,
      precio,
      canal: 'Teléfono',
    });
    A.pedirPrecioEspecial(e, 'comercial', id, 4110, 'Primera operación del cliente.');
    A.decidirPrecioEspecial(e, 'gerencia', id, 'Aprobada', 'Cliente estratégico del grupo.');
    A.cerrarCotizacion(e, 'comercial', id, 'Ganada', 'Precio');
  },
  () => undefined,
  () => undefined,
];

export function prepararEscena(n: number): Estado {
  const e = conVolumen(estadoInicial());
  GUION.slice(0, n).forEach((f) => f(e));
  e.avisos.forEach((a) => (a.leido = true));
  return e;
}

export interface Escena {
  titulo: string;
  minutos: number;
  pasos: { texto: string; rol?: Rol; ruta: string; portal?: boolean }[];
  requisitos: string;
}
/** 46 minutos de recorrido. Quedan 14 de la hora para preguntas. */
export const ESCENAS: Escena[] = [
  {
    titulo: 'Un prospecto se convierte en cliente',
    minutos: 7,
    requisitos: 'REQ-001, 003, 007, 018',
    pasos: [
      {
        texto: 'Registre un prospecto: el CRM valida listas y PEP a la vista de todos.',
        rol: 'comercial',
        ruta: '/comercial',
      },
      {
        texto: 'Marque varios prospectos y muévalos, reasígnelos o descártelos en grupo.',
        rol: 'comercial',
        ruta: '/comercial',
      },
      {
        texto: 'Lleve Andamar Energía a Propuesta y conviértala en cliente.',
        rol: 'comercial',
        ruta: '/comercial',
      },
    ],
  },
  {
    titulo: 'El cliente se registra y carga documentos',
    minutos: 6,
    requisitos: 'REQ-013 a 016, 049, 050',
    pasos: [
      {
        texto: 'Ingrese con el código por correo o SMS, complete el formulario y vea cada archivo.',
        ruta: '/portal',
        portal: true,
      },
      {
        texto: 'Muestre cómo cambian los datos con Laura Botero, persona natural.',
        ruta: '/portal',
        portal: true,
      },
    ],
  },
  {
    titulo: 'Listas, severidad, aprobación y firma',
    minutos: 8,
    requisitos: 'REQ-011, 014, 017 a 022',
    pasos: [
      {
        texto: 'Gestión comercial abre los documentos, lee lo que preparó el agente y aprueba.',
        rol: 'comercial',
        ruta: '/vinculaciones',
      },
      {
        texto: 'Cumplimiento descarta el homónimo, asigna severidad 3 y aprueba.',
        rol: 'cumplimiento',
        ruta: '/vinculaciones',
      },
      { texto: 'Gerencia aprueba.', rol: 'gerencia', ruta: '/flujos' },
      { texto: 'El cliente firma en el portal.', ruta: '/portal', portal: true },
    ],
  },
  {
    titulo: 'Ficha 360 y grupo económico',
    minutos: 5,
    requisitos: 'REQ-004 a 006, 008 a 010, 032',
    pasos: [
      {
        texto: 'Abra el mapa del grupo y siga la cadena hasta la persona natural.',
        rol: 'comercial',
        ruta: `/clientes/${PROTAGONISTA}?ver=grupo`,
      },
    ],
  },
  {
    titulo: 'Cotización con precio de Tesorería',
    minutos: 5,
    requisitos: 'REQ-034, 078, 079',
    pasos: [
      {
        texto: 'Consulte el precio, registre la cotización y pida un precio especial.',
        rol: 'comercial',
        ruta: '/comercial?ver=cotizaciones',
      },
      {
        texto: 'Gerencia aprueba la solicitud y Tesorería informa el precio nuevo.',
        rol: 'gerencia',
        ruta: '/flujos?vista=aprobaciones',
      },
      {
        texto: 'Marque la cotización como ganada y muestre cómo sube la meta en Inicio.',
        rol: 'comercial',
        ruta: '/comercial?ver=cotizaciones',
      },
    ],
  },
  {
    titulo: 'Una PQR de punta a punta',
    minutos: 5,
    requisitos: 'REQ-044, 045',
    pasos: [
      {
        texto: 'El cliente crea la solicitud desde el portal.',
        ruta: '/portal?ver=solicitudes',
        portal: true,
      },
      {
        texto: 'Adelante el reloj 2 días: el caso se escala solo a Gerencia.',
        rol: 'servicio',
        ruta: '/servicio',
      },
      { texto: 'Gerencia responde y cierra con su causa.', rol: 'gerencia', ruta: '/servicio' },
      {
        texto:
          'En la bandeja, agrupe por tarea, marque un grupo y respóndalo o ciérrelo de una vez.',
        rol: 'servicio',
        ruta: '/bandeja?tipo=Petición&por=tarea',
      },
    ],
  },
  {
    titulo: 'Una campaña con sus roles',
    minutos: 4,
    requisitos: 'REQ-051 a 053',
    pasos: [
      {
        texto: 'Cree la campaña, elija el segmento y quién la gestiona, la aprueba y la consulta.',
        rol: 'comercial',
        ruta: '/comercial?ver=campanas',
      },
      {
        texto: 'Gerencia la aprueba.',
        rol: 'gerencia',
        ruta: '/comercial?ver=campanas',
      },
      {
        texto: 'Envíela, adelante el reloj 1 día y muestre cuántos respondieron.',
        rol: 'comercial',
        ruta: '/comercial?ver=campanas',
      },
    ],
  },
  {
    titulo: 'Cierre: roles, agentes y un flujo en vivo',
    minutos: 6,
    requisitos: 'REQ-019, 025, 056, 057, 065',
    pasos: [
      {
        texto: 'Abra un rol, quite un permiso y muestre que la persona deja de ver esa acción.',
        rol: 'admin',
        ruta: '/administracion?ver=permisos',
      },
      {
        texto:
          'Agentes: elija un paso de validación y actívelo o desactívelo. Prepara el paso; la persona decide. La inteligencia la pone Kilonova.',
        rol: 'admin',
        ruta: '/flujos?vista=disenador',
      },
      {
        texto:
          'Agregue el visto bueno de ALM, publique la versión y convierta otro prospecto para verla en uso.',
        rol: 'admin',
        ruta: '/flujos?vista=disenador',
      },
    ],
  },
];
