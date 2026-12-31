/**
 * Tokens de diseño: única fuente de colores, sombras y radios.
 * Los usa Ant Design (antdTheme.ts) y, como variables CSS, los archivos .css.
 * Para otro cliente, cambie el bloque «Marca». Rojo y ámbar significan urgencia y nada más.
 */
export const tokens = {
  // Marca
  'marca-1': '#101c4d',
  'marca-2': '#2746bd',
  'marca-3': '#4f74f5',
  naranja: '#f39a2d',
  'naranja-claro': '#ffc766',
  // Korvus: azules de Kilonova y un naranja cálido. No cambian por cliente
  'korvus-1': '#000050',
  'korvus-2': '#003d8e',
  'korvus-3': '#2ea3f2',
  'korvus-4': '#8fd0ff',
  'korvus-calido': '#f28c28',
  'deg-korvus':
    'radial-gradient(60vmax 46vmax at 12% 8%, #cfe6ff 0%, transparent 70%), radial-gradient(56vmax 44vmax at 92% 14%, #e4dbff 0%, transparent 70%), radial-gradient(60vmax 40vmax at 70% 104%, #ffe9cf 0%, transparent 70%), #f5f8ff',
  // Neutros con tinte de marca
  marino: '#1b2150',
  'marino-2': '#2746bd',
  azul: '#2f55e0',
  'azul-texto': '#2746bd',
  'azul-suave': '#e3e9ff',
  fondo: '#eef0fc',
  panel: '#fff',
  'panel-2': '#f5f6fe',
  borde: '#dcdff3',
  'borde-control': '#7f87ab',
  tinta: '#1b2150',
  'tinta-2': '#525a80',
  // Estados
  rojo: '#b3222b',
  'rojo-suave': '#fde6e7',
  ambar: '#854a00',
  'ambar-suave': '#fff0d2',
  verde: '#0b6338',
  'verde-suave': '#d8f5e6',
  violeta: '#5b30ab',
  'violeta-suave': '#ebe2ff',
  // Degradados
  'deg-marco': 'linear-gradient(160deg, #101c4d 0%, #2341ab 58%, #4f74f5 100%)',
  'deg-marca': 'linear-gradient(145deg, #4f74f5 0%, #2f55e0 45%, #1c348f 100%)',
  'deg-boton': 'linear-gradient(180deg, #4368ee 0%, #2746bd 100%)',
  'deg-naranja': 'linear-gradient(145deg, #ffd48a 0%, #f39a2d 100%)',
  'deg-cabeza': 'linear-gradient(110deg, #dbe4ff 0%, #e9defe 60%, #f7eefc 100%)',
  'deg-campo': 'linear-gradient(180deg, #f3f5ff 0%, #fff 70%)',
  letra: "'Hanken Grotesk Variable', 'Segoe UI', system-ui, sans-serif",
  'letra-titulo': "'Familjen Grotesk Variable', 'Hanken Grotesk Variable', 'Segoe UI', sans-serif",
  radio: '1.25rem',
  // Esquinas opuestas: el rasgo que se repite en etiquetas, iconos y tarjetas
  'radio-marca': '0.75rem 0.25rem 0.75rem 0.25rem',
  sombra: '0 1px 2px rgb(27 33 80 / 0.05), 0 0.75rem 2rem -0.75rem rgb(39 70 189 / 0.16)',
  'sombra-alta': '0 1.25rem 3rem -1rem rgb(39 70 189 / 0.32)',
  suave: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const;

/** Escribe los tokens como variables CSS. Se llama antes de pintar. */
export const aplicarTokens = () =>
  Object.entries(tokens).forEach(([k, v]) =>
    document.documentElement.style.setProperty(`--${k}`, v),
  );
