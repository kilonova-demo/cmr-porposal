import { enPantalla } from '@/i18n/idioma';

/** Descarga un archivo creado en el navegador. */
export function descargar(nombre: string, contenido: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  Object.assign(document.createElement('a'), { href: url, download: nombre }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Separado por punto y coma, como lo abre Excel en español. */
export function descargarCsv(nombre: string, filas: (string | number)[][]) {
  // Un texto que empieza como fórmula se neutraliza con un apóstrofo
  const celda = (x: string | number) =>
    `"${enPantalla(String(x))
      .replace(/^[=+\-@]/, "'$&")
      .replace(/"/g, '""')}"`;
  descargar(nombre, `\ufeff${filas.map((f) => f.map(celda).join(';')).join('\r\n')}`, 'text/csv');
}
