const ZONA = 'America/Bogota';
const f = (o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-CO', { timeZone: ZONA, ...o });
const corta = f({ day: 'numeric', month: 'short', year: 'numeric' });
const conHora = f({ day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const larga = f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const HORA = 3_600_000;
export const DIA = 24 * HORA;
/** Las fechas sin hora se leen al mediodía para que la zona no cambie el día. */
export const aMs = (d: string) => Date.parse(`${d}T12:00:00-05:00`);
export const fecha = (d: string | number) =>
  corta.format(typeof d === 'string' ? aMs(d) : d).replace(/ de /g, ' ');
export const fechaHora = (d: number) => conHora.format(d).replace(/ de /g, ' ');
export const fechaLarga = (d: number) => larga.format(d).replace(/^./, (l) => l.toUpperCase());
export const pesos = (n: number) => `$ ${Math.round(n).toLocaleString('es-CO')}`;
/** 12.500.000.000 → $ 12.500 M */
export const millones = (n: number) => `$ ${Math.round(n / 1e6).toLocaleString('es-CO')} M`;
export const numero = (n: number, dec = 0) =>
  n.toLocaleString('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec });
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
export const iniciales = (n: string) =>
  n
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('');
export const llano = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export function duracion(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
  return `${Math.floor(h / 24)} días${h % 24 ? ` ${h % 24} h` : ''}`;
}
