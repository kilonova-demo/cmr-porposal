/**
 * Versión en inglés de la maqueta. La interfaz se escribe en español; en inglés, un observador
 * traduce los textos visibles y los atributos accesibles con el diccionario de en.ts. Al volver a
 * español se restauran los originales. Los nombres, montos y números de trámite no se traducen.
 * Con un backend real esto se reemplaza por react-i18next y archivos de recursos.
 */
import { EN, EN_PLANTILLAS } from './en';

export type Idioma = 'es' | 'en';

const ATRIBUTOS = ['aria-label', 'placeholder', 'title', 'alt'];
const OPCIONES: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ATRIBUTOS,
};
/** Lo que se cambió y por qué: si React escribe otra cosa, el original se descarta. */
const originalTexto = new WeakMap<Node, { es: string; en: string }>();
const originalAtributo = new WeakMap<Element, Record<string, { es: string; en: string }>>();
let observador: MutationObserver | null = null;

const inicialMinuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const inicialMayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** También por frases sueltas: los avisos muestran la primera oración como título. */
const porMinuscula = new Map<string, string>();
Object.entries(EN).forEach(([k, v]) => porMinuscula.set(k.toLowerCase(), v));
Object.entries(EN).forEach(([k, v]) => {
  const es = k.split(/(?<=\.) /);
  const en = v.split(/(?<=\.) /);
  if (es.length < 2 || es.length !== en.length) return;
  es.forEach((frase, i) => {
    const clave = frase.replace(/\.$/, '').toLowerCase();
    if (!porMinuscula.has(clave)) porMinuscula.set(clave, en[i].replace(/\.$/, ''));
  });
});

/** «{} de {}» se vuelve una expresión regular. Las más específicas van primero. */
const plantillas = Object.entries(EN_PLANTILLAS)
  .sort((a, b) => b[0].replace(/\{#?\}/g, '').length - a[0].replace(/\{#?\}/g, '').length)
  .map(([es, en]) => ({
    re: new RegExp(
      `^${es
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\\\{#\\\}/g, '([\\d.,]+)')
        .replace(/\\\{\\\}/g, '(.+?)')}$`,
    ),
    en,
    /** Lleva su propia puntuación: se prueba antes de partir el texto. */
    puntuada: /[·.:,]/.test(es.replace(/\.$/, '')),
  }));

const MESES: Record<string, string> = {
  ene: 'Jan',
  feb: 'Feb',
  mar: 'Mar',
  abr: 'Apr',
  may: 'May',
  jun: 'Jun',
  jul: 'Jul',
  ago: 'Aug',
  sep: 'Sep',
  sept: 'Sep',
  oct: 'Oct',
  nov: 'Nov',
  dic: 'Dec',
};
const LARGOS =
  'enero,febrero,marzo,abril,mayo,junio,julio,agosto,septiembre,octubre,noviembre,diciembre'.split(
    ',',
  );
const MONTHS =
  'January,February,March,April,May,June,July,August,September,October,November,December'.split(
    ',',
  );
const DIAS: Record<string, string> = {
  lunes: 'Monday',
  martes: 'Tuesday',
  miércoles: 'Wednesday',
  jueves: 'Thursday',
  viernes: 'Friday',
  sábado: 'Saturday',
  domingo: 'Sunday',
};
const fechas = (t: string) =>
  t
    .replace(
      /(\p{L}+), (\d{1,2}) de (\p{L}+) de (\d{4})/gu,
      (m, d: string, n: string, mes: string, a: string) =>
        DIAS[d.toLowerCase()]
          ? `${DIAS[d.toLowerCase()]}, ${n} ${MONTHS[LARGOS.indexOf(mes)]} ${a}`
          : m,
    )
    .replace(
      /\b(\d{1,2}) (ene|feb|mar|abr|may|jun|jul|ago|sept|sep|oct|nov|dic)\b\.?/g,
      (_, n: string, mes: string) => `${n} ${MESES[mes]}`,
    )
    .replace(/\b([ap])\.\s?m\./g, '$1.m.')
    .replace(/\b(\d+) días?\b/g, (_, n: string) => `${n} ${n === '1' ? 'day' : 'days'}`);

const cache = new Map<string, string>();
/** Texto completo, luego plantillas, luego por partes conocidas. Lo desconocido queda igual. */
function traducir(t: string): string {
  let r = cache.get(t);
  if (r === undefined) {
    r = fechas(resolver(t));
    if (cache.size > 5000) cache.clear();
    cache.set(t, r);
  }
  return r;
}
function resolver(t: string): string {
  if (!/\p{L}/u.test(t)) return t;
  if (EN[t] !== undefined) return EN[t];
  const casi = porMinuscula.get(t.toLowerCase());
  if (casi !== undefined)
    return /^\p{Lu}/u.test(t) ? inicialMayuscula(casi) : inicialMinuscula(casi);
  const conPlantilla = (puntuada: boolean) => {
    for (const p of plantillas) {
      const m = p.puntuada === puntuada && p.re.exec(t);
      if (!m) continue;
      let i = 0;
      return p.en.replace(/\{(\d?)\}/g, (_, n: string) => traducir(m[n ? Number(n) : ++i]));
    }
  };
  const especial = conPlantilla(true);
  if (especial !== undefined) return especial;
  // «Conocido, resto»: lo conocido manda sobre las plantillas
  const corte = /^(.+?)( · |\. |: |, )(.+)$/.exec(t);
  if (corte && porMinuscula.has(corte[1].toLowerCase()))
    return traducir(corte[1]) + corte[2] + traducir(corte[3]);
  const comun = conPlantilla(false);
  if (comun !== undefined) return comun;
  if (/[^.]\.$/.test(t)) {
    const sin = t.slice(0, -1);
    const r = traducir(sin);
    if (r !== sin) return `${r}.`;
  }
  const cuenta = /^(\+?\d[\d.,]*) (.+)$/.exec(t);
  if (cuenta) return `${cuenta[1]} ${traducir(cuenta[2])}`;
  for (const s of [' · ', '. ', ': ', '; ', ' / ', ' → ', ', '])
    if (t.includes(s)) {
      const partes = t.split(s);
      const r = partes.map(traducir).join(s);
      if (r !== partes.join(s)) return r;
    }
  return t;
}

/** Conserva los espacios de los bordes. Devuelve null si no hay nada que cambiar. */
function enIngles(texto: string): string | null {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (!limpio) return null;
  const r = traducir(limpio);
  return r === limpio
    ? null
    : (/^\s*/.exec(texto)?.[0] ?? '') + r + (/\s*$/.exec(texto)?.[0] ?? '');
}
/** Para lo que no pasa por la pantalla: archivos que se descargan y búsquedas. */
export const enPantalla = (texto: string) =>
  document.documentElement.lang === 'en' ? (enIngles(texto) ?? texto) : texto;

const EXCLUIDO = 'script, style, textarea, [data-sin-traducir]';
function traducirNodo(n: Node) {
  if (n instanceof Text) {
    const actual = n.data;
    if (originalTexto.get(n)?.en === actual) return;
    originalTexto.delete(n);
    if (n.parentElement?.closest(EXCLUIDO)) return;
    const en = enIngles(actual);
    if (en !== null) {
      originalTexto.set(n, { es: actual, en });
      n.data = en;
    }
    return;
  }
  if (!(n instanceof Element) || n.matches('script, style, [data-sin-traducir]')) return;
  ATRIBUTOS.forEach((a) => {
    const actual = n.getAttribute(a);
    const mapa = originalAtributo.get(n) ?? {};
    if (actual === null || mapa[a]?.en === actual) return;
    const en = enIngles(actual);
    if (en === null) delete mapa[a];
    else {
      mapa[a] = { es: actual, en };
      n.setAttribute(a, en);
    }
    originalAtributo.set(n, mapa);
  });
  n.childNodes.forEach(traducirNodo);
}

function restaurar(raiz: Node) {
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n: Node | null = w.currentNode; n; n = w.nextNode()) {
    if (n instanceof Text) {
      const o = originalTexto.get(n);
      if (o?.en === n.data) n.data = o.es;
      originalTexto.delete(n);
    } else if (n instanceof Element) {
      const e = n;
      Object.entries(originalAtributo.get(e) ?? {}).forEach(
        ([a, o]) => e.getAttribute(a) === o.en && e.setAttribute(a, o.es),
      );
      originalAtributo.delete(e);
    }
  }
}

export function aplicarIdioma(l: Idioma) {
  observador?.disconnect();
  observador = null;
  document.documentElement.lang = l;
  document.title = document.title.replace(
    ...((l === 'en' ? ['Maqueta', 'Demo'] : ['Demo', 'Maqueta']) as [string, string]),
  );
  if (l === 'es') {
    restaurar(document.body);
    return;
  }
  traducirNodo(document.body);
  const o = new MutationObserver((cambios) => {
    cambios.forEach((c) =>
      c.type === 'childList' ? c.addedNodes.forEach(traducirNodo) : traducirNodo(c.target),
    );
    // Los cambios propios no se vuelven a revisar
    o.takeRecords();
  });
  o.observe(document.body, OPCIONES);
  observador = o;
}

/** Preferencia guardada, o ?lang=en en la dirección. */
export function idiomaInicial(guardado: string | null): Idioma {
  const url = new URLSearchParams(location.search).get('lang');
  return (url ?? guardado) === 'en' ? 'en' : 'es';
}
