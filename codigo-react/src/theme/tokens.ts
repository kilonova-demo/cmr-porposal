/**
 * Tokens de diseño: única fuente de colores, sombras y radios.
 * Los usa Ant Design (antdTheme.ts) y, como variables CSS, los archivos .css.
 * Para otro cliente, cambie el bloque «Marca». Rojo y ámbar significan urgencia y nada más.
 * `oscuro` solo trae lo que cambia en el tema oscuro.
 */
const claro = {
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
  // Tintes de las superficies, del más tenue al más marcado
  'azul-1': '#f3f5ff',
  'azul-2': '#e5ebff',
  'azul-3': '#dbe4ff',
  'azul-4': '#c6d3ff',
  'lila-1': '#f6f1ff',
  'lila-2': '#ebe3fe',
  'lila-3': '#ddd3fd',
  'menta-1': '#e6faf3',
  'menta-2': '#c5eee0',
  'ambar-1': '#fff4df',
  'ambar-2': '#ffe3b0',
  'rojo-1': '#fdecef',
  'rojo-2': '#fcd3d5',
  filo: '#c3cdf5',
  // Capas translúcidas: fondo sobre un tinte, reflejo de los bordes y barra superior
  velo: 'rgb(255 255 255 / 0.65)',
  reflejo: 'rgb(255 255 255 / 0.9)',
  barra: 'rgb(231 235 254 / 0.78)',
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
};

type Paleta = Record<keyof typeof claro, string>;
export type Tema = 'claro' | 'oscuro';

const oscuro: Partial<Paleta> = {
  'korvus-1': '#e6eeff',
  'korvus-2': '#8fd0ff',
  'deg-korvus':
    'radial-gradient(60vmax 46vmax at 12% 8%, #17306b 0%, transparent 70%), radial-gradient(56vmax 44vmax at 92% 14%, #2f2563 0%, transparent 70%), radial-gradient(60vmax 40vmax at 70% 104%, #3d2c2a 0%, transparent 70%), #0c1230',
  azul: '#6b8cff',
  'azul-texto': '#b1c2ff',
  'azul-suave': '#28356d',
  fondo: '#0e1433',
  panel: '#161e44',
  'panel-2': '#1c2550',
  'azul-1': '#1b2450',
  'azul-2': '#222d62',
  'azul-3': '#28356f',
  'azul-4': '#34448a',
  'lila-1': '#231f4f',
  'lila-2': '#2d275f',
  'lila-3': '#382f73',
  'menta-1': '#13373a',
  'menta-2': '#1a4a47',
  'ambar-1': '#3d3020',
  'ambar-2': '#4d3a1d',
  'rojo-1': '#3f2036',
  'rojo-2': '#55233a',
  filo: '#43539a',
  velo: 'rgb(255 255 255 / 0.08)',
  reflejo: 'rgb(255 255 255 / 0.12)',
  barra: 'rgb(18 25 60 / 0.82)',
  borde: '#2d3868',
  'borde-control': '#8490c4',
  tinta: '#eef1ff',
  'tinta-2': '#b6bfe3',
  rojo: '#ff9ca3',
  'rojo-suave': '#4b2036',
  ambar: '#ffc96b',
  'ambar-suave': '#46351c',
  verde: '#86e2b5',
  'verde-suave': '#17443f',
  violeta: '#d0baff',
  'violeta-suave': '#3a2e70',
  'deg-marco': 'linear-gradient(160deg, #070b1f 0%, #0f1842 58%, #1c2d74 100%)',
  'deg-cabeza': 'linear-gradient(110deg, #28356f 0%, #33296a 60%, #3a2d63 100%)',
  'deg-campo': 'linear-gradient(180deg, #111838 0%, #171f47 70%)',
  sombra: '0 1px 2px rgb(0 0 0 / 0.3), 0 0.75rem 2rem -0.75rem rgb(0 0 0 / 0.5)',
  'sombra-alta': '0 1.25rem 3rem -1rem rgb(0 0 0 / 0.7)',
};
const paletas: Record<Tema, Paleta> = { claro, oscuro: { ...claro, ...oscuro } };
export const tokensDe = (tema: Tema) => paletas[tema];

/** Escribe los tokens como variables CSS. Se llama antes de pintar y al cambiar de tema. */
export function aplicarTokens(tema: Tema) {
  const raiz = document.documentElement;
  Object.entries(paletas[tema]).forEach(([k, v]) => raiz.style.setProperty(`--${k}`, v));
  raiz.style.colorScheme = tema === 'oscuro' ? 'dark' : 'light';
  raiz.dataset.tema = tema;
}
