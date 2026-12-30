/** Archivos que carga quien usa la maqueta. Viven en la memoria de la pestaña: nunca se envían. */
const archivos = new Map<string, { url: string; tipo: string }>();
const clave = (clienteId: string, tipo: string) => `${clienteId}|${tipo}`;

export function guardarArchivo(clienteId: string, tipo: string, a: File) {
  const k = clave(clienteId, tipo);
  const previo = archivos.get(k);
  if (previo) URL.revokeObjectURL(previo.url);
  // El tipo sale de la extensión permitida, no de lo que declare el archivo
  const mime = /\.pdf$/i.test(a.name)
    ? 'application/pdf'
    : /\.png$/i.test(a.name)
      ? 'image/png'
      : 'image/jpeg';
  archivos.set(k, { url: URL.createObjectURL(new Blob([a], { type: mime })), tipo: mime });
}
export const archivoPropio = (clienteId: string, tipo: string) =>
  archivos.get(clave(clienteId, tipo));
