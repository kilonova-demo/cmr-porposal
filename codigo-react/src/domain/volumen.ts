import { CAUSAS_PQR, cliente, cursoEn, DOCS_EMPRESA, INICIO, nit, RAMOS, rel } from './datos';
import { DIA, HORA } from './formato';
import type { Caso, Estado } from './tipos';

/*
 * Volumen ficticio para ver la bandeja como en una operación real: 50 clientes con trámites,
 * casos, alertas y solicitudes. La historia de la demostración no los usa.
 */
const EMPRESAS = ['Arvenal', 'Quimbara', 'Lontano', 'Mirabel', 'Serranía Alta'];
const PERSONAS = ['Olga Rentería', 'Darío Mosquera', 'Lina Bustos', 'Hernán Vidal', 'Rosa Quijano'];
const SEDES = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Pereira'];
const EN_VINCULACION = 32;
const TOTAL = 50;

const CASOS: [Caso['tipo'], string, number][] = [
  ['Petición', 'Certificación de saldos', 2],
  ['Petición', 'Extracto del último trimestre', 2],
  ['Consulta', 'Condiciones para renovar un CDT', 1],
  ['Reclamo', 'Diferencia en la liquidación', 3],
  ['Queja', 'Demora en la respuesta a una solicitud', 0],
  ['Petición', 'Cambio de correo de contacto', 4],
];
const ALERTAS = [
  'Operación por encima del promedio del cliente',
  'Varios giros al mismo beneficiario en un día',
  'Contraparte nueva en jurisdicción de mayor riesgo',
  'Movimiento sin relación con la actividad declarada',
];
const MOTIVOS = ['Oferta de otra entidad', 'Cliente recurrente', 'Monto mayor al habitual'];

/** Paso en el que va cada trámite: 14 en calidad de datos, 10 en aprobación, 3 en severidad y 5 en Gerencia. */
const pasoDe = (i: number) => (i < 14 ? 1 : i < 24 ? 4 : i < 27 ? 3 : 5);

export function conVolumen(e: Estado): Estado {
  const dia = (n: number) => new Date(INICIO + n * DIA).toISOString().slice(0, 10);
  for (let i = 0; i < TOTAL; i++) {
    const [ramo, sector] = RAMOS[i % RAMOS.length];
    const id = `cv${i + 1}`;
    const tramite = i < EN_VINCULACION;
    const persona = PERSONAS[i % PERSONAS.length];
    const k = i - EN_VINCULACION;
    const c = cliente({
      id,
      nombre: `${ramo} ${EMPRESAS[Math.floor(i / RAMOS.length)]} S.A.S.`,
      documento: nit(`9005557${String(i + 1).padStart(2, '0')}`),
      sector,
      ciudad: SEDES[i % SEDES.length],
      correo: `contacto@${id}.test`,
      estado: tramite ? 'vinculacion' : 'activo',
      kycVence: tramite ? undefined : k % 2 ? dia(60 + k * 9) : dia(k - 3),
      relaciones: [
        rel('r1', persona, `CC 10005560${String(i).padStart(2, '0')}`, 'Representante legal'),
        rel('r2', persona, `CC 10005560${String(i).padStart(2, '0')}`, 'Accionista', {
          participacion: 100,
          beneficiario: true,
        }),
      ],
      productos: tramite
        ? []
        : [
            {
              productoId: 'cdt',
              numero: `CDT-91${String(i).padStart(3, '0')}`,
              estado: 'Vigente',
              saldo: (6 + ((i * 3) % 11)) * 100_000_000,
              vence: dia(k % 2 ? 3 + k : 70 + k),
            },
          ],
    });
    // A 3 de los que están en revisión les falta un documento: no se pueden validar en grupo
    if (i < 14 && i % 5 === 3)
      c.documentos = c.documentos.filter((d) => d.tipo !== DOCS_EMPRESA[3]);
    e.clientes.push(c);
    if (!tramite) continue;
    const paso = pasoDe(i);
    const horas = i % 7 === 6 ? 9 : 1 + ((i * 3) % 7);
    e.vinculaciones.push({
      id: `VIN-02${String(i + 1).padStart(2, '0')}`,
      clienteId: id,
      productoId: 'cdt',
      version: 3,
      pasos: cursoEn(paso, horas),
      severidad: paso === 5 ? 3 : paso === 4 ? 2 : 0,
      listas: { estado: paso > 2 ? 'limpia' : 'pendiente' },
      devoluciones: [],
      tramos: [],
      estado: 'curso',
      inicio: INICIO - (horas + paso * 5) * HORA,
      avancePortal: 5,
      consentimientos: [],
    });
  }
  const activos = e.clientes.filter((c) => c.id.startsWith('cv') && c.estado === 'activo');
  const de = (i: number) => activos[i % activos.length];

  for (let i = 0; i < 42; i++) {
    const [tipo, asunto, causa] = CASOS[i % CASOS.length];
    const escalado = i >= 36;
    const c = de(i);
    const creado = INICIO - (escalado ? 122 + i : 3 + ((i * 17) % 112)) * HORA;
    e.casos.push({
      id: `PQR-05${String(i + 1).padStart(2, '0')}`,
      tipo,
      clienteId: c.id,
      asunto,
      causa: CAUSAS_PQR[causa],
      canal: ['Correo', 'Portal', 'Teléfono'][i % 3],
      creado,
      horas: 120,
      estado: escalado ? 'Escalado' : i % 3 ? 'Abierto' : 'En gestión',
      responsable: escalado ? 'gerencia' : 'servicio',
      mensajes: [{ por: c.nombre, texto: `${asunto}. Quedamos atentos.`, fecha: creado }],
    });
  }
  for (let i = 0; i < 24; i++)
    e.alertas.push({
      id: `ALR-1${String(i + 1).padStart(2, '0')}`,
      clienteId: de(i * 5).id,
      texto: ALERTAS[i % ALERTAS.length],
      recibida: INICIO - (1 + ((i * 7) % 26)) * HORA,
      horas: 24,
      estado: i % 3 === 2 ? 'En gestión' : 'Recibida',
    });
  for (let i = 0; i < 16; i++)
    e.cotizaciones.push({
      id: `COT-04${String(i + 1).padStart(2, '0')}`,
      clienteId: de(i * 7).id,
      productoId: 'cdt',
      monto: (5 + i) * 100_000_000,
      plazo: [90, 180, 360][i % 3],
      precio: 9.35,
      consultada: INICIO - (i % 5) * HORA,
      vence: INICIO + 8 * HORA,
      canal: 'Correo',
      resultado: 'Vigente',
      por: 'Camila Torres',
      especial: {
        esperado: Number((9.5 + (i % 4) * 0.05).toFixed(2)),
        motivo: MOTIVOS[i % 3],
        estado: 'Por aprobar',
        desde: INICIO - (i % 5) * HORA,
      },
    });
  // Algunas actividades de los prospectos caen en estos días
  e.prospectos
    .filter((p) => p.id.startsWith('v') && p.proxima && p.responsable === 'Camila Torres')
    .slice(0, 14)
    .forEach((p, i) => (p.proxima!.fecha = dia((i % 4) - 1)));
  return e;
}
