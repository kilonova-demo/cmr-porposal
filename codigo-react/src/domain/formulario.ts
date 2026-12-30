import type { TipoPersona } from './tipos';

export interface Campo {
  id: string;
  etiqueta: string;
  tipo?: 'texto' | 'fecha' | 'lista' | 'monto' | 'correo';
  ops?: string[];
  req?: boolean;
  /** Solo lo ven los roles con permiso de datos sensibles */
  sensible?: boolean;
  /** Dato ficticio para completar durante la demostración */
  ejemplo: string;
}
export interface Seccion {
  id: string;
  titulo: string;
  campos: Campo[];
}

const SI_NO = ['No', 'Sí'];
const contacto: Campo[] = [
  { id: 'direccion', etiqueta: 'Dirección', req: true, ejemplo: 'Carrera 100 # 50-20, piso 8' },
  { id: 'ciudad', etiqueta: 'Ciudad', req: true, ejemplo: 'Barranquilla' },
  { id: 'telefono', etiqueta: 'Teléfono', req: true, ejemplo: '605 555 0142' },
  {
    id: 'correo',
    etiqueta: 'Correo',
    tipo: 'correo',
    req: true,
    ejemplo: 'tesoreria@ejemplo.test',
  },
];

/** Los campos cambian según el tipo de cliente. Propuesta: falta contrastarla con el FUC vigente. */
export const FORMULARIO: Record<TipoPersona, Seccion[]> = {
  juridica: [
    {
      id: 'general',
      titulo: 'Datos de la empresa',
      campos: [
        { id: 'razon', etiqueta: 'Razón social', req: true, ejemplo: 'Andamar Energía S.A.S.' },
        { id: 'nit', etiqueta: 'NIT', req: true, ejemplo: '' },
        {
          id: 'constitucion',
          etiqueta: 'Fecha de constitución',
          tipo: 'fecha',
          req: true,
          ejemplo: '2014-03-18',
        },
        {
          id: 'actividad',
          etiqueta: 'Actividad económica (CIIU)',
          req: true,
          ejemplo: '3511 Generación de energía eléctrica',
        },
        { id: 'empleados', etiqueta: 'Número de empleados', ejemplo: '240' },
        {
          id: 'regimen',
          etiqueta: 'Régimen tributario',
          tipo: 'lista',
          ops: ['Ordinario', 'Especial', 'Simple'],
          req: true,
          ejemplo: 'Ordinario',
        },
      ],
    },
    { id: 'contacto', titulo: 'Contacto', campos: contacto },
    {
      id: 'economica',
      titulo: 'Información financiera',
      campos: [
        {
          id: 'ingresos',
          etiqueta: 'Ingresos anuales',
          tipo: 'monto',
          req: true,
          sensible: true,
          ejemplo: '186000000000',
        },
        {
          id: 'activos',
          etiqueta: 'Activos',
          tipo: 'monto',
          req: true,
          sensible: true,
          ejemplo: '412000000000',
        },
        {
          id: 'pasivos',
          etiqueta: 'Pasivos',
          tipo: 'monto',
          req: true,
          sensible: true,
          ejemplo: '198000000000',
        },
        {
          id: 'origen',
          etiqueta: 'Origen de los fondos',
          req: true,
          ejemplo: 'Venta de energía en contratos de largo plazo',
        },
        {
          id: 'extranjera',
          etiqueta: '¿Opera en moneda extranjera?',
          tipo: 'lista',
          ops: SI_NO,
          req: true,
          ejemplo: 'Sí',
        },
      ],
    },
  ],
  natural: [
    {
      id: 'general',
      titulo: 'Datos personales',
      campos: [
        { id: 'nombres', etiqueta: 'Nombres', req: true, ejemplo: 'Laura Inés' },
        { id: 'apellidos', etiqueta: 'Apellidos', req: true, ejemplo: 'Botero Arango' },
        { id: 'cedula', etiqueta: 'Cédula de ciudadanía', req: true, ejemplo: '1000555010' },
        {
          id: 'expedicion',
          etiqueta: 'Fecha de expedición',
          tipo: 'fecha',
          req: true,
          ejemplo: '2006-05-12',
        },
        {
          id: 'nacimiento',
          etiqueta: 'Fecha de nacimiento',
          tipo: 'fecha',
          req: true,
          ejemplo: '1988-04-30',
        },
        { id: 'nacionalidad', etiqueta: 'Nacionalidad', req: true, ejemplo: 'Colombiana' },
        {
          id: 'civil',
          etiqueta: 'Estado civil',
          tipo: 'lista',
          ops: ['Soltería', 'Matrimonio', 'Unión libre', 'Divorcio', 'Viudez'],
          ejemplo: 'Soltería',
        },
      ],
    },
    { id: 'contacto', titulo: 'Contacto y residencia', campos: contacto },
    {
      id: 'economica',
      titulo: 'Información económica',
      campos: [
        {
          id: 'ocupacion',
          etiqueta: 'Ocupación',
          tipo: 'lista',
          ops: ['Trabajo dependiente', 'Trabajo independiente', 'Pensión', 'Rentas de capital'],
          req: true,
          ejemplo: 'Trabajo independiente',
        },
        {
          id: 'ingresos',
          etiqueta: 'Ingresos mensuales',
          tipo: 'monto',
          req: true,
          sensible: true,
          ejemplo: '28000000',
        },
        {
          id: 'patrimonio',
          etiqueta: 'Patrimonio',
          tipo: 'monto',
          req: true,
          sensible: true,
          ejemplo: '1450000000',
        },
        {
          id: 'origen',
          etiqueta: 'Origen de los fondos',
          req: true,
          ejemplo: 'Honorarios profesionales',
        },
        {
          id: 'pep',
          etiqueta: '¿Maneja o manejó recursos públicos?',
          tipo: 'lista',
          ops: SI_NO,
          req: true,
          ejemplo: 'No',
        },
      ],
    },
  ],
};

export const DOCUMENTOS_BASE: Record<TipoPersona, string[]> = {
  juridica: [
    'RUT',
    'Certificado de existencia y representación legal',
    'Composición accionaria hasta beneficiario final',
    'Estados financieros del último año',
    'Documento de identidad del representante legal',
  ],
  natural: ['Documento de identidad', 'RUT', 'Declaración de renta'],
};

/** Finalidades del tratamiento de datos. La primera es indispensable para vincularse. */
export const FINALIDADES = [
  'Vinculación y cumplimiento de obligaciones legales',
  'Contacto comercial y campañas',
  'Consulta en centrales de información',
];
