import type { Estado } from './tipos';

/** Qué se conectaría con cada sistema. Lo que no está confirmado lo define Corficolombiana. */
export const CONEXIONES: Record<string, { sistema: string; detalle: string }> = {
  listas: {
    sistema: 'el servicio corporativo de listas',
    detalle: 'Consulta por nombre y documento, y devuelve coincidencias y PEP.',
  },
  autentic: {
    sistema: 'AutenTIC',
    detalle: 'Envía los contratos a firma y recibe el documento firmado.',
  },
  tesoreria: {
    sistema: 'precios de Tesorería',
    detalle: 'Trae el precio en línea. El CRM no lo calcula ni lo cambia.',
  },
  formulario: {
    sistema: 'su formulario de vinculación',
    detalle: 'Recibe datos, documentos y estado, y entrega lo que ya se conoce del cliente.',
  },
  riesgos: {
    sistema: 'riesgo de crédito',
    detalle: 'Envía la solicitud de cupo y recibe el concepto.',
  },
  calypso: {
    sistema: 'Calypso',
    detalle: 'Registra la operación y devuelve su número y su estado.',
  },
  as400: {
    sistema: 'AS400',
    detalle: 'Trae productos y saldos, y recibe las novedades del cliente.',
  },
  bizagi: {
    sistema: 'Bizagi',
    detalle: 'Consulta los procesos vigentes y recibe el avance de cada caso.',
  },
  onbase: {
    sistema: 'OnBase',
    detalle: 'Guarda los documentos y los trae para verlos sin descargarlos.',
  },
  outlook: {
    sistema: 'Outlook y Teams',
    detalle: 'Registra correos, reuniones y compromisos en la ficha del cliente.',
  },
  powerbi: {
    sistema: 'Power BI',
    detalle: 'Entrega los datos del CRM a los tableros corporativos.',
  },
  mensajeria: {
    sistema: 'su correo y su servicio de SMS',
    detalle: 'Envía códigos, avisos y campañas por los canales autorizados.',
  },
};

export interface Punto {
  metodo: 'GET' | 'POST';
  ruta: string;
  uso: string;
  alcance: string;
  ejemplo: (e: Estado) => unknown;
}
/** API que el CRM ofrece a los canales de Corficolombiana (REQ-015, 061, 062 y 077). */
export const PUNTOS: Punto[] = [
  {
    metodo: 'GET',
    ruta: '/v1/clientes/{id}/prellenado',
    uso: 'Datos conocidos para llenar el formulario',
    alcance: 'clientes.leer',
    ejemplo: (e) => {
      const c = e.clientes.find((x) => x.id === 'andamar-puertos')!;
      return { id: c.id, tipo: c.tipo, documento: c.documento, ciudad: c.datos.ciudad };
    },
  },
  {
    metodo: 'GET',
    ruta: '/v1/vinculaciones/{id}',
    uso: 'Estado del trámite y paso en curso',
    alcance: 'vinculaciones.leer',
    ejemplo: (e) => {
      const v = e.vinculaciones[0];
      const p = v.pasos.find((x) => x.estado === 'curso');
      return { id: v.id, estado: v.estado, etapa: p?.etapa ?? null, paso: p?.nombre ?? null };
    },
  },
  {
    metodo: 'POST',
    ruta: '/v1/vinculaciones/{id}/documentos',
    uso: 'Recibir documentos de un canal propio',
    alcance: 'documentos.escribir',
    ejemplo: () => ({ documento: 'RUT', estado: 'cargado' }),
  },
  {
    metodo: 'POST',
    ruta: '/v1/clientes/{id}/consentimientos',
    uso: 'Registrar o revocar autorizaciones de datos',
    alcance: 'clientes.escribir',
    ejemplo: () => ({ finalidad: 'Contacto comercial y campañas', activa: true }),
  },
  {
    metodo: 'GET',
    ruta: '/v1/clientes/{id}/productos',
    uso: 'Productos, saldos e inversiones autorizados',
    alcance: 'productos.leer',
    ejemplo: (e) =>
      e.clientes
        .find((x) => x.id === 'andamar-puertos')!
        .productos.map((p) => ({ numero: p.numero, estado: p.estado, vence: p.vence ?? null })),
  },
  {
    metodo: 'GET',
    ruta: '/v1/operaciones/{id}',
    uso: 'Estado de una operación',
    alcance: 'operaciones.leer',
    ejemplo: (e) => {
      const { id, estado, referencia } = e.operaciones.at(-1)!;
      return { id, estado, referencia };
    },
  },
];
/** Eventos que se envían a los sistemas suscritos (REQ-063). Salen de lo que registra la auditoría. */
export const EVENTOS: { id: string; cuando: string; acciones: string[] }[] = [
  {
    id: 'vinculacion.iniciada',
    cuando: 'Un prospecto pasa a cliente',
    acciones: ['Convirtió el prospecto en cliente'],
  },
  {
    id: 'cliente.activado',
    cuando: 'Termina la vinculación',
    acciones: ['Activó el cliente'],
  },
  {
    id: 'documento.cargado',
    cuando: 'El cliente carga un documento',
    acciones: ['Cargó un documento'],
  },
  {
    id: 'operacion.confirmada',
    cuando: 'Se confirma una operación',
    acciones: ['Confirmó la operación'],
  },
  {
    id: 'relacion.terminada',
    cuando: 'Cambia un representante, firmante u ordenante',
    acciones: ['Terminó una relación', 'Agregó una relación'],
  },
];

/** Descripción en OpenAPI de los puntos anteriores, para descargar. */
export const openApi = (e: Estado) => ({
  openapi: '3.1.0',
  info: {
    title: 'API del CRM',
    version: '1.0.0',
    description: 'Borrador de la maqueta. No hay un servidor detrás.',
  },
  servers: [{ url: 'https://sandbox.crm.example/api', description: 'Ambiente de pruebas' }],
  components: {
    securitySchemes: {
      oauth: {
        type: 'oauth2',
        flows: {
          clientCredentials: {
            tokenUrl: 'https://sandbox.crm.example/oauth/token',
            scopes: Object.fromEntries(PUNTOS.map((p) => [p.alcance, p.uso])),
          },
        },
      },
    },
  },
  paths: Object.fromEntries(
    PUNTOS.map((p) => [
      p.ruta,
      {
        [p.metodo.toLowerCase()]: {
          summary: p.uso,
          security: [{ oauth: [p.alcance] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          ...(p.metodo === 'POST' && {
            requestBody: { content: { 'application/json': { schema: { type: 'object' } } } },
          }),
          responses: {
            '200': {
              description: 'Correcto',
              content: { 'application/json': { example: p.ejemplo(e) } },
            },
            '401': { description: 'Credencial vencida o sin alcance' },
            '429': { description: 'Superó el límite de uso' },
          },
        },
      },
    ]),
  ),
});
