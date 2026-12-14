/* NO MOUSE: IB Analyst — componente de hoja de cálculo estilo Excel.
   Uso:  const xl = NoMouseExcel.create(elemento, opciones);
   API y eventos documentados en README.md (misma carpeta).            */
(function (global) {
'use strict';

/* ---------- utilidades de referencias ---------- */
const colName = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const colIndex = s => { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const parseRef = a => { const m = /^\$?([A-Z]+)\$?(\d+)$/.exec(String(a).trim().toUpperCase()); return m ? { r: +m[2] - 1, c: colIndex(m[1]) } : null; };
const ref = (r, c) => colName(c) + (r + 1);
const parseRange = s => { const [a, b] = String(s).split(':'); const p = parseRef(a), q = b ? parseRef(b) : p; if (!p || !q) return null; return { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) }; };
const esc = v => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const clone = o => JSON.parse(JSON.stringify(o));

const normCells = cs => { const o = {}; Object.keys(cs || {}).forEach(k => { const v = cs[k]; o[k.toUpperCase()] = v && typeof v === 'object' ? clone(v) : (typeof v === 'string' && v[0] === '=' ? { f: v } : { v }); }); return o; };

/* ---------- iconos originales (trazos simples) ---------- */
const P = d => `<svg viewBox="0 0 16 16">${d}</svg>`;
const T = (t, s = 9) => `<svg viewBox="0 0 16 16"><text x="8" y="11.5" text-anchor="middle" font-size="${s}" font-family="Segoe UI,system-ui" font-weight="600" fill="currentColor" stroke="none">${t}</text></svg>`;
const I = {
  paste: P('<rect x="3" y="2.5" width="8" height="11" rx="1"/><rect x="5" y="1.5" width="4" height="2" rx=".5"/><rect x="7.5" y="6.5" width="6" height="8" rx=".8" fill="#fff"/>'),
  cut: P('<circle cx="4.5" cy="12" r="2"/><circle cx="11.5" cy="12" r="2"/><path d="M6 10.5 11.5 2M10 10.5 4.5 2"/>'),
  copy: P('<rect x="2.5" y="2.5" width="8" height="9" rx="1"/><rect x="5.5" y="5" width="8" height="9" rx="1" fill="#fff"/>'),
  brush: P('<rect x="2.5" y="2" width="9" height="4" rx="1"/><path d="M11.5 4h2v3.5H8v2.5M7 10h2v4.5H7z"/>'),
  borders: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M8 2.5v11M2.5 8h11" stroke-dasharray="1.2 1.4"/>'),
  fill: P('<path d="M3 8.5 8 3.5l4.5 4.5L8 12.5z"/><path d="M13 10.5c0 1 .7 1.5.7 2.2a.7.7 0 0 1-1.4 0c0-.7.7-1.2.7-2.2"/>'),
  fontColor: T('A', 11),
  bold: T('N', 11), italic: '<svg viewBox="0 0 16 16"><text x="8" y="12" text-anchor="middle" font-size="11" font-style="italic" font-family="Georgia,serif" fill="currentColor" stroke="none">K</text></svg>',
  underline: '<svg viewBox="0 0 16 16"><text x="8" y="11" text-anchor="middle" font-size="10" font-family="Segoe UI,system-ui" fill="currentColor" stroke="none">S</text><path d="M4.5 13.5h7"/></svg>',
  grow: T('A<tspan font-size="6" dy="-4">▲</tspan>', 10), shrink: T('A<tspan font-size="6" dy="-4">▼</tspan>', 8),
  alignL: P('<path d="M2.5 4h11M2.5 7h7M2.5 10h11M2.5 13h7"/>'),
  alignC: P('<path d="M2.5 4h11M4.5 7h7M2.5 10h11M4.5 13h7"/>'),
  alignR: P('<path d="M2.5 4h11M6.5 7h7M2.5 10h11M6.5 13h7"/>'),
  vTop: P('<path d="M2.5 2.5h11M8 13V5.5M5.5 8 8 5.5 10.5 8"/>'),
  vMid: P('<path d="M2.5 8h11M8 2v3.5M8 14v-3.5M6 3.8 8 5.5l2-1.7M6 12.2l2-1.7 2 1.7"/>'),
  vBot: P('<path d="M2.5 13.5h11M8 3v7.5M5.5 8 8 10.5 10.5 8"/>'),
  orient: P('<path d="M3 13 12 4M9 4h3v3"/>'),
  indentL: P('<path d="M7 4h6.5M7 8h6.5M7 12h6.5M5 6 2.5 8 5 10"/>'),
  indentR: P('<path d="M7 4h6.5M7 8h6.5M7 12h6.5M2.5 6 5 8 2.5 10"/>'),
  wrap: P('<path d="M2.5 4h11M2.5 8h9a2 2 0 0 1 0 4H8M9.5 10.5 8 12l1.5 1.5M2.5 12h3"/>'),
  merge: P('<rect x="2.5" y="3.5" width="11" height="9"/><path d="M4.5 8h7M6 6.5 4.5 8 6 9.5M10 6.5l1.5 1.5L10 9.5"/>'),
  currency: T('€', 11), percent: T('%', 11), comma: T('000', 7),
  decInc: T('.0<tspan font-size="5">→.00</tspan>', 7), decDec: T('.00<tspan font-size="5">→.0</tspan>', 7),
  cond: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 6.2h11M2.5 9.8h11"/><path d="M4 4.4h6M4 8h3.5M4 11.6h8" stroke-width="1.8" stroke="#2f8f5b"/>'),
  table: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 6h11M2.5 9.5h11M6.5 6v7.5M10 6v7.5"/><path d="M2.5 2.5h11V6h-11z" fill="#2f8f5b" stroke="#2f8f5b"/>'),
  styles: P('<rect x="2.5" y="4" width="11" height="8"/><path d="M2.5 4h5.5v8H2.5z" fill="#cbe8d6"/>'),
  insCells: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 8h11M8 2.5v11"/><path d="M11 10.5v4M9 12.5h4" stroke="#2f8f5b" stroke-width="1.6"/>'),
  delCells: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 8h11M8 2.5v11"/><path d="M9.5 11l3 3M12.5 11l-3 3" stroke="#c0392b" stroke-width="1.5"/>'),
  format: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 6h11M6 2.5v11"/>'),
  sigma: T('Σ', 12), fillDown: P('<rect x="3.5" y="2.5" width="9" height="11"/><path d="M8 5v6M5.8 9 8 11.2 10.2 9"/>'),
  eraser: P('<path d="M6 13.5 2.5 10l7-7L13 6.5l-7 7zM9.5 13.5H14M4.8 7.7l3.5 3.5"/>'),
  sort: P('<path d="M4.5 2.5v11M2.5 11.5l2 2 2-2"/><text x="11" y="7" text-anchor="middle" font-size="5.5" fill="currentColor" stroke="none">A</text><text x="11" y="14" text-anchor="middle" font-size="5.5" fill="currentColor" stroke="none">Z</text>'),
  find: P('<circle cx="7" cy="7" r="4"/><path d="m10 10 3.5 3.5"/>'),
  ideas: P('<path d="M8 2a4 4 0 0 0-2.5 7.1V11h5V9.1A4 4 0 0 0 8 2zM6 13.5h4"/>'),
  pivot: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 6h11M6 2.5v11M8.5 8.5h3v3"/>'),
  chart: P('<path d="M2.5 13.5h11"/><rect x="3.5" y="8" width="2" height="5.5"/><rect x="7" y="4.5" width="2" height="9"/><rect x="10.5" y="6.5" width="2" height="7"/>'),
  line: P('<path d="M2.5 13.5h11M2.5 11 6 7l3 2.5 4.5-6"/>'),
  pie: P('<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5V8h5.5"/>'),
  image: P('<rect x="2.5" y="3" width="11" height="10" rx="1"/><circle cx="6" cy="6.5" r="1.2"/><path d="m2.5 11.5 3.5-3 3 2.5 2-1.5 2.5 2"/>'),
  shapes: P('<circle cx="5.5" cy="5.5" r="3"/><rect x="7.5" y="7.5" width="6" height="6"/>'),
  link: P('<path d="M6.5 9.5 9.5 6.5M7 4.5l1.2-1.2a2.5 2.5 0 0 1 3.5 3.5L10.5 8M9 11.5l-1.2 1.2a2.5 2.5 0 0 1-3.5-3.5L5.5 8"/>'),
  comment: P('<path d="M2.5 3.5h11v7.5H7L4 13.5V11H2.5z"/>'),
  text: T('A', 12),
  fx: '<svg viewBox="0 0 16 16"><text x="8" y="12" text-anchor="middle" font-size="11" font-style="italic" font-family="Georgia,serif" fill="currentColor" stroke="none">fx</text></svg>',
  book: P('<path d="M2.5 3.5h4.5a1 1 0 0 1 1 1v9a1 1 0 0 0-1-1H2.5zM13.5 3.5H9a1 1 0 0 0-1 1v9a1 1 0 0 1 1-1h4.5z"/>'),
  tag: P('<path d="M2.5 2.5h5l6 6-5 5-6-6z"/><circle cx="5.5" cy="5.5" r="1"/>'),
  trace: P('<rect x="2" y="3" width="4" height="3"/><rect x="10" y="10" width="4" height="3"/><path d="M6 4.5h2.5v7H10M8.5 10l1.5 1.5L8.5 13"/>'),
  calc: P('<rect x="3.5" y="2" width="9" height="12" rx="1"/><path d="M5.5 4.5h5M5.5 8h1M8 8h.5M10 8h.5M5.5 11h1M8 11h.5M10 11h.5"/>'),
  watch: P('<circle cx="5.5" cy="8.5" r="2.5"/><circle cx="11" cy="8.5" r="2.5"/><path d="M8 8.5h.5"/>'),
  data: P('<ellipse cx="8" cy="4" rx="5" ry="1.8"/><path d="M3 4v8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8V4M3 8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8"/>'),
  refresh: P('<path d="M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3"/>'),
  filter: P('<path d="M2.5 3h11L9.5 8v5l-3-1.5V8z"/>'),
  split: P('<rect x="2.5" y="3" width="11" height="10"/><path d="M8 3v10M5.5 6.5l-1.5 1.5L5.5 9.5M10.5 6.5 12 8l-1.5 1.5"/>'),
  valid: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="m5 8.2 2 2 4-4.2"/>'),
  whatif: T('?', 12), outline: P('<path d="M2.5 3h4M2.5 13h4M4.5 3v10M8 6h5.5M8 10h5.5"/>'),
  spell: P('<text x="7" y="8" text-anchor="middle" font-size="6" fill="currentColor" stroke="none">abc</text><path d="m6 11 2 2 4-4"/>'),
  thes: P('<path d="M2.5 3.5h11v9h-11zM8 3.5v9"/>'),
  protect: P('<rect x="3.5" y="7" width="9" height="6.5" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>'),
  normal: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 6h11M2.5 9.5h11M6 2.5v11M10 2.5v11"/>'),
  pageLay: P('<rect x="4" y="2" width="8" height="12"/><path d="M5.5 4.5h5M5.5 7h5M5.5 9.5h3"/>'),
  pageBrk: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M8 2.5v11M2.5 8h11" stroke-dasharray="2 1.5" stroke="#2f6fd6"/>'),
  freeze: P('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 6h11M6 2.5v11" stroke-width="2"/>'),
  grid: P('<path d="M2.5 5.5h11M2.5 10.5h11M5.5 2.5v11M10.5 2.5v11"/>'),
  zoom: P('<circle cx="7" cy="7" r="4"/><path d="m10 10 3.5 3.5M5 7h4M7 5v4"/>'),
  zoom100: T('100', 6.5), window: P('<rect x="2.5" y="3" width="11" height="10" rx="1"/><path d="M2.5 5.5h11"/>'),
  macro: P('<rect x="2.5" y="3" width="11" height="10" rx="1"/><path d="m6 6 2 2-2 2M9 10h2"/>'),
  margins: P('<rect x="3.5" y="2" width="9" height="12"/><path d="M5.5 2v12M10.5 2v12M3.5 4h9M3.5 12h9" stroke-dasharray="1 1"/>'),
  orientPg: P('<rect x="2.5" y="4.5" width="9" height="7"/><rect x="6" y="2" width="7" height="9" fill="#fff"/>'),
  size: P('<rect x="4" y="2" width="8" height="12"/><path d="M6 6h4M6 9h4"/>'),
  print: P('<rect x="4.5" y="2" width="7" height="4"/><rect x="2.5" y="6" width="11" height="5" rx="1"/><rect x="4.5" y="9.5" width="7" height="4.5" fill="#fff"/>'),
  theme: P('<circle cx="8" cy="8" r="5.5"/><circle cx="6" cy="6.5" r="1"/><circle cx="10" cy="6.5" r="1"/><circle cx="6.5" cy="10" r="1"/>'),
  help: T('?', 12), learn: P('<path d="M1.5 6.5 8 3.5l6.5 3L8 9.5z"/><path d="M4.5 8v3c1 1 2 1.5 3.5 1.5s2.5-.5 3.5-1.5V8"/>'),
  save: P('<path d="M3 2.5h8l2.5 2.5v8.5H3z"/><path d="M5 2.5V6h5V2.5M5 13.5v-4h6v4"/>'),
  undo: P('<path d="M5 3.5 2.5 6 5 8.5"/><path d="M2.5 6h7a3.5 3.5 0 0 1 0 7H6"/>'),
  redo: P('<path d="M11 3.5 13.5 6 11 8.5"/><path d="M13.5 6h-7a3.5 3.5 0 0 0 0 7H10"/>'),
  share: P('<path d="M8 10V2.5M5.5 5 8 2.5 10.5 5M4 7.5H3v6h10v-6h-1"/>'),
  chat: P('<path d="M2.5 3.5h11v7.5H7L4 13.5V11H2.5z"/>'),
  search: P('<circle cx="7" cy="7" r="4"/><path d="m10 10 3.5 3.5"/>'),
};

const FI = (typeof window !== 'undefined' && window.NoMouseExcelIcons) || {};
const icon = (n, lg) => (FI[n] ? FI[n][lg ? 'l' : 's'] : I[n]) || '';

/* ---------- datos de la cinta ---------- */
const B = (i, t, cmd, k, x) => Object.assign({ i, t, cmd, k }, x || {});
const RIBBON = [
  { id: 'file', name: 'Archivo', k: 'A', file: true, groups: [] },
  { id: 'home', name: 'Inicio', k: 'O', groups: [
    { name: 'Portapapeles', cols: [ B('paste', 'Pegar', 'paste', 'V', { lg: 1, dd: 1 }), [[B('cut', '', 'cut', 'X', { ic: 1 })], [B('copy', '', 'copy', 'C', { ic: 1, dd: 1 })], [B('brush', '', 'formatPainter', 'FP', { ic: 1 })]] ] },
    { name: 'Fuente', cols: [ [
      [{ sel: 'Aptos Narrow', w: 128, k: 'FF' }, { sel: '11', w: 44, k: 'FS' }, B('grow', '', 'fontGrow', 'FG', { ic: 1 }), B('shrink', '', 'fontShrink', 'FK', { ic: 1 })],
      [B('bold', '', 'bold', '1', { ic: 1, st: 'b' }), B('italic', '', 'italic', '2', { ic: 1, st: 'i' }), B('underline', '', 'underline', '3', { ic: 1, st: 'u', dd: 1 }), B('borders', '', 'borderBottom', 'B', { ic: 1, dd: 1 }), B('fill', '', 'fillYellow', 'S', { ic: 1, dd: 1, sw: '#ffe066' }), B('fontColor', '', 'fontBlue', 'FC', { ic: 1, dd: 1, sw: '#0000ff' })] ] ] },
    { name: 'Alineación', cols: [ [
      [B('vTop', '', 'vTop', 'AT', { ic: 1 }), B('vMid', '', 'vMid', 'AM', { ic: 1 }), B('vBot', '', 'vBot', 'AB', { ic: 1 }), B('orient', '', 'orient', 'FQ', { ic: 1, dd: 1 }), B('wrap', 'Ajustar texto', 'wrap', 'W')],
      [B('alignL', '', 'alignLeft', 'AL', { ic: 1, al: 'l' }), B('alignC', '', 'alignCenter', 'AC', { ic: 1, al: 'c' }), B('alignR', '', 'alignRight', 'AR', { ic: 1, al: 'r' }), B('indentL', '', 'indentDec', '5', { ic: 1 }), B('indentR', '', 'indentInc', '6', { ic: 1 }), B('merge', 'Combinar y centrar', 'merge', 'M', { dd: 1 })] ] ] },
    { name: 'Número', cols: [ [
      [{ sel: 'General', w: 120, k: 'N', fmtSel: 1 }],
      [B('currency', '', 'fmtCurrency', 'AN', { ic: 1, dd: 1 }), B('percent', '', 'fmtPercent', 'P', { ic: 1 }), B('comma', '', 'fmtNumber', 'K', { ic: 1 }), B('decInc', '', 'decInc', '0', { ic: 1 }), B('decDec', '', 'decDec', '9', { ic: 1 })] ] ] },
    { name: 'Estilos', cols: [ B('cond', 'Formato\ncondicional', 'condFormat', 'L', { lg: 1, dd: 1 }), B('table', 'Dar formato\ncomo tabla', 'formatTable', 'T', { lg: 1, dd: 1 }), B('styles', 'Estilos de\ncelda', 'cellStyles', 'J', { lg: 1, dd: 1 }) ] },
    { name: 'Celdas', cols: [ [[B('insCells', 'Insertar', 'insertCells', 'I', { dd: 1 })], [B('delCells', 'Eliminar', 'deleteCells', 'D', { dd: 1 })], [B('format', 'Formato', 'formatCells', 'O', { dd: 1 })]] ] },
    { name: 'Edición', cols: [ [[B('sigma', 'Autosuma', 'autosum', 'U', { dd: 1 })], [B('fillDown', 'Rellenar', 'fillDown', 'FI', { dd: 1 })], [B('eraser', 'Borrar', 'clear', 'E', { dd: 1 })]], B('sort', 'Ordenar\ny filtrar', 'sort', 'S', { lg: 1, dd: 1 }), B('find', 'Buscar y\nseleccionar', 'find', 'FD', { lg: 1, dd: 1 }) ] },
    { name: 'Análisis', cols: [ B('ideas', 'Analizar\ndatos', 'analyze', 'AZ', { lg: 1 }) ] },
  ] },
  { id: 'insert', name: 'Insertar', k: 'B', groups: [
    { name: 'Tablas', cols: [ B('pivot', 'Tabla\ndinámica', 'pivot', 'V', { lg: 1, dd: 1 }), B('table', 'Tabla', 'insertTable', 'T', { lg: 1 }) ] },
    { name: 'Ilustraciones', cols: [ B('image', 'Imágenes', 'image', 'P', { lg: 1, dd: 1 }), [[B('shapes', 'Formas', 'shapes', 'SH', { dd: 1 })], [B('ideas', 'Iconos', 'icons', 'IS')]] ] },
    { name: 'Gráficos', cols: [ B('chart', 'Gráficos\nrecomendados', 'chart', 'R', { lg: 1 }), [[B('chart', '', 'colChart', 'C', { ic: 1, dd: 1 }), B('line', '', 'lineChart', 'N', { ic: 1, dd: 1 })], [B('pie', '', 'pieChart', 'Q', { ic: 1, dd: 1 })]] ] },
    { name: 'Vínculos', cols: [ B('link', 'Vínculo', 'link', 'I', { lg: 1 }) ] },
    { name: 'Comentarios', cols: [ B('comment', 'Comentario', 'comment', 'M', { lg: 1 }) ] },
    { name: 'Texto', cols: [ B('text', 'Texto', 'textbox', 'X', { lg: 1, dd: 1 }) ] },
  ] },
  { id: 'layout', name: 'Disposición de página', k: 'C', groups: [
    { name: 'Temas', cols: [ B('theme', 'Temas', 'themes', 'TH', { lg: 1, dd: 1 }) ] },
    { name: 'Configurar página', cols: [ B('margins', 'Márgenes', 'margins', 'M', { lg: 1, dd: 1 }), B('orientPg', 'Orientación', 'orientation', 'O', { lg: 1, dd: 1 }), B('size', 'Tamaño', 'pageSize', 'SZ', { lg: 1, dd: 1 }), B('print', 'Área de\nimpresión', 'printArea', 'R', { lg: 1, dd: 1 }) ] },
    { name: 'Opciones de la hoja', cols: [ [[B('grid', 'Líneas de cuadrícula', 'toggleGridlines', 'VG')], [B('format', 'Encabezados', 'headings', 'VH')]] ] },
  ] },
  { id: 'formulas', name: 'Fórmulas', k: 'U', groups: [
    { name: 'Biblioteca de funciones', cols: [ B('fx', 'Insertar\nfunción', 'insertFunction', 'F', { lg: 1 }), B('sigma', 'Autosuma', 'autosum', 'U', { lg: 1, dd: 1 }), B('book', 'Financieras', 'finFunctions', 'I', { lg: 1, dd: 1 }), B('calc', 'Matemáticas y\ntrigonométricas', 'mathFunctions', 'G', { lg: 1, dd: 1 }) ] },
    { name: 'Nombres definidos', cols: [ B('tag', 'Administrador\nde nombres', 'nameManager', 'N', { lg: 1 }) ] },
    { name: 'Auditoría de fórmulas', cols: [ [[B('trace', 'Rastrear precedentes', 'tracePrecedents', 'P')], [B('trace', 'Rastrear dependientes', 'traceDependents', 'D')], [B('fx', 'Mostrar fórmulas', 'showFormulas', 'H')]], B('watch', 'Ventana\nInspección', 'watch', 'W', { lg: 1 }) ] },
    { name: 'Cálculo', cols: [ B('calc', 'Opciones para\nel cálculo', 'calcOptions', 'X', { lg: 1, dd: 1 }) ] },
  ] },
  { id: 'data', name: 'Datos', k: 'D', groups: [
    { name: 'Obtener y transformar datos', cols: [ B('data', 'Obtener\ndatos', 'getData', 'PN', { lg: 1, dd: 1 }) ] },
    { name: 'Consultas y conexiones', cols: [ B('refresh', 'Actualizar\ntodo', 'refresh', 'RA', { lg: 1, dd: 1 }) ] },
    { name: 'Ordenar y filtrar', cols: [ B('sort', 'Ordenar', 'sort', 'SS', { lg: 1 }), B('filter', 'Filtro', 'filter', 'T', { lg: 1 }) ] },
    { name: 'Herramientas de datos', cols: [ B('split', 'Texto en\ncolumnas', 'textToCols', 'E', { lg: 1 }), B('valid', 'Validación\nde datos', 'validation', 'V', { lg: 1, dd: 1 }) ] },
    { name: 'Previsión', cols: [ B('whatif', 'Análisis de\nhipótesis', 'whatIf', 'W', { lg: 1, dd: 1 }) ] },
    { name: 'Esquema', cols: [ B('outline', 'Agrupar', 'group', 'G', { lg: 1, dd: 1 }) ] },
  ] },
  { id: 'review', name: 'Revisar', k: 'R', groups: [
    { name: 'Revisión', cols: [ B('spell', 'Ortografía', 'spelling', 'S', { lg: 1 }), B('thes', 'Sinónimos', 'thesaurus', 'E', { lg: 1 }) ] },
    { name: 'Comentarios', cols: [ B('comment', 'Nuevo\ncomentario', 'comment', 'C', { lg: 1 }) ] },
    { name: 'Proteger', cols: [ B('protect', 'Proteger\nhoja', 'protectSheet', 'PS', { lg: 1 }), B('protect', 'Proteger\nlibro', 'protectBook', 'PW', { lg: 1 }) ] },
  ] },
  { id: 'view', name: 'Vista', k: 'N', groups: [
    { name: 'Vistas de libro', cols: [ B('normal', 'Normal', 'viewNormal', 'L', { lg: 1 }), B('pageBrk', 'Ver salt.\nPág.', 'viewBreak', 'I', { lg: 1 }), B('pageLay', 'Diseño de\npágina', 'viewLayout', 'P', { lg: 1 }) ] },
    { name: 'Mostrar', cols: [ [[B('grid', 'Líneas de cuadrícula', 'toggleGridlines', 'VG')], [B('fx', 'Barra de fórmulas', 'formulaBar', 'VF')], [B('format', 'Encabezados', 'headings', 'VH')]] ] },
    { name: 'Zoom', cols: [ B('zoom', 'Zoom', 'zoomDialog', 'Q', { lg: 1 }), B('zoom100', '100%', 'zoom100', 'J', { lg: 1 }) ] },
    { name: 'Ventana', cols: [ B('freeze', 'Inmovilizar', 'freeze', 'F', { lg: 1, dd: 1 }), B('window', 'Nueva\nventana', 'newWindow', 'N', { lg: 1 }) ] },
    { name: 'Macros', cols: [ B('macro', 'Macros', 'macros', 'M', { lg: 1, dd: 1 }) ] },
  ] },
  { id: 'help', name: 'Ayuda', k: 'Y', groups: [
    { name: 'Ayuda', cols: [ B('help', 'Ayuda', 'help', 'H', { lg: 1 }), B('learn', 'Formación', 'training', 'T', { lg: 1 }) ] },
  ] },
];

const MOUSE_LINES = [
  '¡Eh! ¿Qué haces tocando el ratón? Usa el teclado.',
  'Tu MD acaba de verte usar el ratón. Mal empezamos.',
  'Aquí los ratones solo se ven en el sótano. Teclado.',
  'Un analista de verdad no necesita ratón. Ni dormir.',
  'Clic detectado. Se ha notificado a Recursos Humanos.',
];

const FORMATS = { general: 'General', number: 'Número', currency: 'Moneda', percent: 'Porcentaje', multiple: 'Múltiplo (x)', text: 'Texto' };

/* ======================================================================= */
function create(host, opts) {
  opts = Object.assign({
    fileName: 'Libro1.xlsx', user: 'AN', rows: 100, cols: 26, colWidth: 72,
    sheets: [{ name: 'Hoja1', cells: {} }], activeSheet: 0, select: 'A1',
    keyboard: true, blockMouse: true, mouseMessages: MOUSE_LINES, locale: 'es-ES',
    shortcutSet: 'es', /* 'es' = Excel en español (por defecto) · 'en' = Excel en inglés */
    zoom: 100, ribbonTab: 'home', autofocus: false,
  }, opts || {});

  const st = {
    sheets: opts.sheets.map(s => ({ name: s.name, color: s.color || '', cells: normCells(s.cells), colW: Object.assign({}, s.colWidths || {}), gridlines: s.gridlines !== false })),
    si: opts.activeSheet, mode: 'ready', zoom: opts.zoom, tab: opts.ribbonTab, kt: 0, ktBuf: '',
    anchor: { r: 0, c: 0 }, ext: { r: 0, c: 0 }, act: { r: 0, c: 0 }, editBefore: null,
    clip: null, undo: [], redo: [], mouseAttempts: 0, focused: false, altAlone: false, lastToast: 0,
  };
  const L = {}; const handlers = {}; const keyHooks = [];
  const sheet = () => st.sheets[st.si];
  const on = (ev, fn) => { (handlers[ev] = handlers[ev] || []).push(fn); return () => off(ev, fn); };
  const off = (ev, fn) => { handlers[ev] = (handlers[ev] || []).filter(f => f !== fn); };
  const emit = (ev, d) => (handlers[ev] || []).forEach(f => { try { f(d, api); } catch (e) { console.error(e); } });

  /* ---------- valores y fórmulas ---------- */
  const cell = (r, c, sh) => (sh || sheet()).cells[ref(r, c)];
  const raw = (r, c) => { const x = cell(r, c); return x ? (x.f != null ? x.f : x.v) : undefined; };
  function value(r, c, sh, depth) {
    const x = cell(r, c, sh); if (!x) return null;
    if (x.f != null) return evalFormula(x.f, sh || sheet(), (depth || 0) + 1);
    return x.v == null ? null : x.v;
  }
  function rangeVals(a, b, sh, depth) {
    const g = parseRange(a + ':' + b), out = [];
    for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const v = value(r, c, sh, depth); if (typeof v === 'number') out.push(v); }
    return out;
  }
  const FN = {
    SUM: a => a.reduce((s, x) => s + x, 0), SUMA: a => FN.SUM(a),
    AVERAGE: a => a.length ? FN.SUM(a) / a.length : 0, PROMEDIO: a => FN.AVERAGE(a),
    MIN: a => a.length ? Math.min(...a) : 0, MAX: a => a.length ? Math.max(...a) : 0,
    COUNT: a => a.length, CONTAR: a => a.length,
  };
  function evalFormula(f, sh, depth) {
    if (depth > 40) return '#REF!';
    let ex = String(f).slice(1).toUpperCase();
    ex = opts.locale.startsWith('es') ? ex.replace(/,/g, '.').replace(/;/g, ',') : ex.replace(/;/g, ',');
    try {
      ex = ex.replace(/([A-Z]+)\(([^()]*)\)/g, (m, fn, args) => {
        if (!FN[fn]) throw 0;
        const nums = [];
        args.split(',').forEach(a => {
          a = a.trim(); if (!a) return;
          if (/^\$?[A-Z]+\$?\d+:\$?[A-Z]+\$?\d+$/.test(a)) { const [p, q] = a.replace(/\$/g, '').split(':'); nums.push(...rangeVals(p, q, sh, depth)); }
          else { const v = evalFormula('=' + a, sh, depth + 1); if (typeof v === 'number') nums.push(v); }
        });
        return '(' + FN[fn](nums) + ')';
      });
      ex = ex.replace(/\$?([A-Z]+)\$?(\d+)/g, (m, cc, rr) => { const v = value(+rr - 1, colIndex(cc), sh, depth); return '(' + (typeof v === 'number' ? v : 0) + ')'; });
      ex = ex.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)').replace(/\^/g, '**');
      if (!/^[\d+\-*/().\se]*$/.test(ex)) return '#¿NOMBRE?';
      const v = Function('"use strict";return (' + (ex || 0) + ')')();
      return isFinite(v) ? v : '#¡DIV/0!';
    } catch (e) { return '#¿NOMBRE?'; }
  }
  const nf = (v, d, grp) => new Intl.NumberFormat(opts.locale, { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: grp }).format(v);
  function display(r, c) {
    const x = cell(r, c); if (!x) return { t: '', num: false };
    const v = value(r, c); const s = x.s || {};
    if (st.showFormulas && x.f != null) return { t: x.f, num: false };
    if (typeof v === 'string' && v[0] === '#') return { t: v, num: false, err: true };
    if (typeof v !== 'number') return { t: v == null ? '' : String(v), num: false };
    const fmt = s.fmt || 'general', d = s.dec;
    let t;
    if (fmt === 'general') t = Number.isInteger(v) ? nf(v, 0, false) : new Intl.NumberFormat(opts.locale, { maximumSignificantDigits: 10, useGrouping: false }).format(v);
    else if (fmt === 'percent') t = nf(Math.abs(v * 100), d ?? 1, true) + '%';
    else if (fmt === 'multiple') t = nf(Math.abs(v), d ?? 1, true) + 'x';
    else if (fmt === 'currency') t = nf(Math.abs(v), d ?? 2, true) + ' €';
    else t = nf(Math.abs(v), d ?? 1, true);
    if (fmt !== 'general' && v < 0) t = '(' + t + ')';
    return { t, num: true };
  }

  /* ---------- construcción del DOM ---------- */
  const root = document.createElement('div');
  root.className = 'xl idle' + (opts.blockMouse ? ' nomouse-cursor' : '');
  root.tabIndex = 0; root.setAttribute('role', 'application');
  root.setAttribute('aria-label', 'Hoja de cálculo controlada solo con teclado');
  root.innerHTML = `
    <div class="xl-title">
      <div class="xl-logo">NM</div>
      <div class="xl-auto">Autoguardado <i></i></div>
      <div class="xl-qat"><b>${icon('save')}</b><b>${icon('undo')}</b><b>${icon('redo')}</b></div>
      <div class="xl-fname"></div>
      <div class="xl-search">${icon('search')}<span>Buscar (Alt+Q)</span></div>
      <div class="xl-avatar"></div>
      <div class="xl-win"><b>&#8212;</b><b>&#9633;</b><b>&#10005;</b></div>
    </div>
    <div class="xl-tabs"></div>
    <div class="xl-ribbon"></div>
    <div class="xl-fbar">
      <div class="xl-namebox"><span></span><span style="font-size:8px;color:#777">&#9660;</span></div>
      <div class="xl-fx"><b>&#10005;</b><b>&#10003;</b><i>fx</i></div>
      <div class="xl-formula"></div>
    </div>
    <div class="xl-scroller"><div class="xl-gridwrap"></div></div>
    <div class="xl-sheets">
      <div class="xl-snav"><b>&#9664;</b><b>&#9654;</b></div>
      <div class="xl-stabs" style="display:flex"></div>
      <div class="xl-sadd">+</div>
      <div class="xl-hscroll"></div>
    </div>
    <div class="xl-status">
      <span class="mode">Listo</span><span class="acc">Accesibilidad: todo correcto</span><span class="sp"></span>
      <span class="agg"></span>
      <span class="xl-views"><b class="on" title="Normal">${icon('normal')}</b><b title="Diseño de página">${icon('pageLay')}</b><b title="Ver saltos de página">${icon('pageBrk')}</b></span>
      <span class="xl-zoom"><span>&#8722;</span><span class="track"><i></i></span><span>+</span><span class="pct"></span></span>
    </div>
    <div class="xl-toast" role="status" aria-live="polite"></div>
    <div class="xl-hint">Haz clic una vez para darle el foco al teclado</div>`;
  host.appendChild(root);
  const $ = s => root.querySelector(s);
  Object.assign(L, { fname: $('.xl-fname'), avatar: $('.xl-avatar'), tabs: $('.xl-tabs'), ribbon: $('.xl-ribbon'), name: $('.xl-namebox span'), nameBox: $('.xl-namebox'), formula: $('.xl-formula'), scroller: $('.xl-scroller'), wrap: $('.xl-gridwrap'), stabs: $('.xl-stabs'), mode: $('.xl-status .mode'), agg: $('.xl-status .agg'), zoomPct: $('.xl-zoom .pct'), zoomKnob: $('.xl-zoom .track i'), toast: $('.xl-toast') });
  L.avatar.textContent = opts.user;

  /* --- cinta --- */
  function itemHTML(it) {
    if (it.sel) return `<div class="xl-sel" data-k="${esc(it.k || '')}" style="width:${it.w}px"${it.fmtSel ? ' data-fmtsel' : ''}><span>${esc(it.sel)}</span><span style="font-size:8px;color:#777">&#9660;</span></div>`;
    const cls = 'xl-btn' + (it.lg ? ' lg' : '') + (it.sw ? ' xl-swatch' : '');
    return `<div class="${cls}" data-cmd="${esc(it.cmd)}" data-k="${esc(it.k || '')}"${it.st ? ` data-st="${it.st}"` : ''}${it.al ? ` data-al="${it.al}"` : ''}${it.sw ? ` style="--sw:${it.sw}"` : ''} title="${esc((it.t || it.cmd).replace(/\n/g, ' '))}">${icon(it.i, it.lg)}${it.t ? `<span>${esc(it.t)}</span>` : ''}${it.dd ? '<span class="dd">&#9660;</span>' : ''}</div>`;
  }
  function renderTabs() {
    L.tabs.innerHTML = RIBBON.map(t => `<div class="xl-tab${t.file ? ' file' : ''}${t.id === st.tab ? ' on' : ''}" data-tab="${t.id}">${esc(t.name)}${st.kt === 1 ? `<span class="xl-kt">${t.k}</span>` : ''}</div>`).join('')
      + `<span class="sp"></span><span class="xl-pill">${icon('chat')}Comentarios</span><span class="xl-pill go">${icon('share')}Compartir</span>`;
  }
  function renderRibbon() {
    const tab = RIBBON.find(t => t.id === st.tab) || RIBBON[1];
    L.ribbon.innerHTML = tab.groups.map(g => `<div class="xl-grp"><div class="xl-grp-body">${g.cols.map(col => Array.isArray(col)
      ? `<div class="xl-col">${col.map(row => `<div class="xl-row">${row.map(itemHTML).join('')}</div>`).join('')}</div>`
      : itemHTML(col)).join('')}</div><div class="xl-grp-name">${esc(g.name)}</div></div>`).join('');
    if (st.kt === 2) L.ribbon.querySelectorAll('[data-k]').forEach(el => { if (el.dataset.k) el.insertAdjacentHTML('beforeend', `<span class="xl-kt">${esc(el.dataset.k)}</span>`); });
    syncRibbonState(); fitRibbon();
  }
  /* Como Excel: si la cinta no cabe, primero oculta las etiquetas de los botones pequeños y luego las de los grandes. */
  function fitRibbon() {
    root.classList.remove('rb1', 'rb2');
    if (L.ribbon.scrollWidth > L.ribbon.clientWidth + 1) root.classList.add('rb1');
    if (L.ribbon.scrollWidth > L.ribbon.clientWidth + 1) root.classList.add('rb2');
  }
  function syncRibbonState() {
    const s = (cell(st.act.r, st.act.c) || {}).s || {};
    L.ribbon.querySelectorAll('[data-st]').forEach(el => el.classList.toggle('active', !!s[el.dataset.st]));
    L.ribbon.querySelectorAll('[data-al]').forEach(el => el.classList.toggle('active', s.align === el.dataset.al));
    const fs = L.ribbon.querySelector('[data-fmtsel] span'); if (fs) fs.textContent = FORMATS[s.fmt || 'general'];
  }

  /* --- cuadrícula --- */
  let tds = [], colTh = [], rowTh = [], selBox, actBox, antsBox, editor;
  const colW = c => sheet().colW[colName(c)] || opts.colWidth;
  function buildGrid() {
    const R = opts.rows, C = opts.cols;
    let h = `<table class="xl-grid"><colgroup><col style="width:calc(var(--z)*42px)">`;
    for (let c = 0; c < C; c++) h += `<col style="width:calc(var(--z)*${colW(c)}px)">`;
    h += `</colgroup><thead><tr><th class="xl-corner"></th>`;
    for (let c = 0; c < C; c++) h += `<th>${colName(c)}</th>`;
    h += `</tr></thead><tbody>`;
    for (let r = 0; r < R; r++) { h += `<tr><th>${r + 1}</th>`; for (let c = 0; c < C; c++) h += '<td></td>'; h += '</tr>'; }
    h += `</tbody></table><div class="xl-ants" hidden></div><div class="xl-actbox"></div><div class="xl-selbox"><i></i></div><input class="xl-editor" spellcheck="false" autocomplete="off">`;
    L.wrap.innerHTML = h;
    const table = L.wrap.firstChild;
    let totalW = 42; for (let c = 0; c < C; c++) totalW += colW(c);
    table.style.width = `calc(var(--z)*${totalW}px)`;
    colTh = [...table.tHead.rows[0].cells].slice(1);
    tds = [...table.tBodies[0].rows].map(tr => [...tr.cells].slice(1));
    rowTh = [...table.tBodies[0].rows].map(tr => tr.cells[0]);
    selBox = L.wrap.querySelector('.xl-selbox'); actBox = L.wrap.querySelector('.xl-actbox');
    antsBox = L.wrap.querySelector('.xl-ants'); editor = L.wrap.querySelector('.xl-editor');
    editor.addEventListener('keydown', editorKey);
    editor.addEventListener('input', () => { L.formula.textContent = editor.value; emit('editinput', { value: editor.value }); });
    root.classList.toggle('nogrid', !sheet().gridlines);
    paintAll();
  }
  function paintCell(r, c) {
    const td = tds[r] && tds[r][c]; if (!td) return;
    const x = cell(r, c), s = (x && x.s) || {}, d = display(r, c);
    td.textContent = d.t;
    let cls = d.num ? 'num' : '';
    if (s.align) cls += ' ' + s.align;
    if (s.b) cls += ' b'; if (s.i) cls += ' i'; if (s.u) cls += ' u'; if (s.x) cls += ' x';
    if (s.bb) cls += ' bb'; if (s.bt) cls += ' bt'; if (d.err) cls += ' err';
    if (td.classList.contains('in')) cls += ' in';
    td.className = cls.trim();
    td.style.color = s.color || ''; td.style.backgroundColor = s.fill || '';
    td.style.paddingLeft = s.indent ? `calc(var(--z)*${3 + s.indent * 9}px)` : '';
  }
  function paintAll() { for (let r = 0; r < tds.length; r++) for (let c = 0; c < tds[r].length; c++) paintCell(r, c); paintSel(); }

  /* --- selección --- */
  const selRange = () => ({ r1: Math.min(st.anchor.r, st.ext.r), c1: Math.min(st.anchor.c, st.ext.c), r2: Math.max(st.anchor.r, st.ext.r), c2: Math.max(st.anchor.c, st.ext.c) });
  let painted = { cells: [], heads: [] };
  function box(el, g) {
    const a = tds[g.r1][g.c1], b = tds[g.r2][g.c2];
    el.style.left = (a.offsetLeft - 1) + 'px'; el.style.top = (a.offsetTop - 1) + 'px';
    el.style.width = (b.offsetLeft + b.offsetWidth - a.offsetLeft + 1) + 'px';
    el.style.height = (b.offsetTop + b.offsetHeight - a.offsetTop + 1) + 'px';
  }
  function paintSel() {
    if (!tds.length) return;
    painted.cells.forEach(td => td.classList.remove('in')); painted.heads.forEach(th => th.classList.remove('hl', 'full'));
    painted = { cells: [], heads: [] };
    const g = selRange(), multi = g.r1 !== g.r2 || g.c1 !== g.c2;
    const fullCol = g.r1 === 0 && g.r2 === opts.rows - 1, fullRow = g.c1 === 0 && g.c2 === opts.cols - 1;
    if (multi) for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { if (r === st.act.r && c === st.act.c) continue; const td = tds[r][c]; td.classList.add('in'); painted.cells.push(td); }
    for (let c = g.c1; c <= g.c2; c++) { colTh[c].classList.add('hl'); if (fullCol) colTh[c].classList.add('full'); painted.heads.push(colTh[c]); }
    for (let r = g.r1; r <= g.r2; r++) { rowTh[r].classList.add('hl'); if (fullRow) rowTh[r].classList.add('full'); painted.heads.push(rowTh[r]); }
    box(selBox, g);
    actBox.hidden = !multi; if (multi) box(actBox, { r1: st.act.r, c1: st.act.c, r2: st.act.r, c2: st.act.c });
    if (st.clip && st.clip.si === st.si) { antsBox.hidden = false; box(antsBox, st.clip.g); } else antsBox.hidden = true;
    L.name.textContent = ref(st.act.r, st.act.c);
    const rw = raw(st.act.r, st.act.c);
    if (st.mode === 'ready') L.formula.textContent = rawText(st.act.r, st.act.c);
    paintStatus(g, multi);
    syncRibbonState();
  }
  function rawText(r, c) {
    const x = cell(r, c); if (!x) return '';
    if (x.f != null) return x.f;
    if (typeof x.v !== 'number') return x.v == null ? '' : String(x.v);
    const pct = (x.s || {}).fmt === 'percent', n = pct ? x.v * 100 : x.v;
    return new Intl.NumberFormat(opts.locale, { maximumFractionDigits: 10, useGrouping: false }).format(n) + (pct ? '%' : '');
  }
  function paintStatus(g, multi) {
    const modes = { ready: 'Listo', enter: 'Introducir', edit: 'Modificar' };
    L.mode.textContent = modes[st.mode] + (st.f8 && st.mode === 'ready' ? '    Selección extendida' : '');
    let html = '';
    if (multi) {
      let n = 0, cnt = 0, sum = 0;
      for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const v = value(r, c); if (v != null && v !== '') cnt++; if (typeof v === 'number') { n++; sum += v; } }
      if (n) html = `<span>Promedio: ${nf(sum / n, 2, true)}</span><span>Recuento: ${cnt}</span><span>Suma: ${nf(sum, 2, true)}</span>`;
      else if (cnt > 1) html = `<span>Recuento: ${cnt}</span>`;
    }
    L.agg.innerHTML = html;
    L.zoomPct.textContent = st.zoom + ' %';
    L.zoomKnob.style.left = Math.max(0, Math.min(100, st.zoom <= 100 ? (st.zoom - 10) / 90 * 50 : 50 + (st.zoom - 100) / 300 * 50)) + '%';
  }
  function scrollToActive() {
    const t = tds[st.ext.r] && tds[st.ext.r][st.ext.c]; if (!t) return;
    const sc = L.scroller, top = parseFloat(getComputedStyle(sc).scrollPaddingTop) || 0, left = parseFloat(getComputedStyle(sc).scrollPaddingLeft) || 0;
    if (t.offsetTop - top < sc.scrollTop) sc.scrollTop = t.offsetTop - top;
    else if (t.offsetTop + t.offsetHeight > sc.scrollTop + sc.clientHeight) sc.scrollTop = t.offsetTop + t.offsetHeight - sc.clientHeight;
    if (t.offsetLeft - left < sc.scrollLeft) sc.scrollLeft = t.offsetLeft - left;
    else if (t.offsetLeft + t.offsetWidth > sc.scrollLeft + sc.clientWidth) sc.scrollLeft = t.offsetLeft + t.offsetWidth - sc.clientWidth;
  }
  function setSel(anchor, ext, act, how) {
    const clamp = p => ({ r: Math.max(0, Math.min(opts.rows - 1, p.r)), c: Math.max(0, Math.min(opts.cols - 1, p.c)) });
    st.anchor = clamp(anchor); st.ext = clamp(ext || anchor); st.act = clamp(act || anchor);
    paintSel(); scrollToActive();
    emit('selection', { active: ref(st.act.r, st.act.c), range: rangeName(), via: how || 'api' });
  }
  const rangeName = () => { const g = selRange(); const a = ref(g.r1, g.c1), b = ref(g.r2, g.c2); return a === b ? a : a + ':' + b; };

  /* --- pestañas de hoja --- */
  function renderSheets() {
    L.stabs.innerHTML = st.sheets.map((s, i) => `<div class="xl-stab${i === st.si ? ' on' : ''}"${s.color && i !== st.si ? ` style="--tab:${esc(s.color)}"` : ''}>${esc(s.name)}</div>`).join('');
  }
  function activateSheet(i, how) {
    if (i < 0 || i >= st.sheets.length || i === st.si) return;
    if (st.mode !== 'ready') commitEdit();
    sheet().sel = { anchor: st.anchor, ext: st.ext, act: st.act, sl: L.scroller.scrollLeft, stp: L.scroller.scrollTop };
    st.si = i; renderSheets(); buildGrid();
    const s = sheet().sel; if (s) { st.anchor = s.anchor; st.ext = s.ext; st.act = s.act; paintSel(); L.scroller.scrollLeft = s.sl; L.scroller.scrollTop = s.stp; }
    else setSel({ r: 0, c: 0 }, null, null, how);
    emit('sheet', { index: i, name: sheet().name, via: how || 'api' });
  }

  /* --- historial --- */
  function snapshot() { st.undo.push({ si: st.si, cells: clone(sheet().cells) }); if (st.undo.length > 100) st.undo.shift(); st.redo = []; }
  function undo(redo) {
    const from = redo ? st.redo : st.undo, to = redo ? st.undo : st.redo, snap = from.pop(); if (!snap) return false;
    to.push({ si: snap.si, cells: clone(st.sheets[snap.si].cells) });
    st.sheets[snap.si].cells = snap.cells; if (snap.si !== st.si) activateSheet(snap.si); paintAll(); return true;
  }

  /* --- edición --- */
  function setCellRaw(r, c, input) {
    const k = ref(r, c), cur = sheet().cells[k] || {}, s = cur.s;
    if (input == null || input === '') { if (s) sheet().cells[k] = { s }; else delete sheet().cells[k]; return; }
    let txt = String(input), nx = { s: s ? clone(s) : undefined };
    if (txt[0] === '=' && txt.length > 1) nx.f = txt;
    else {
      const t = txt.trim(); let m;
      const norm = opts.locale.startsWith('es') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
      if ((m = /^(-?\d+(?:\.\d+)?)\s*%$/.exec(norm))) { nx.v = +m[1] / 100; nx.s = Object.assign(nx.s || {}, { fmt: (nx.s && nx.s.fmt) || 'percent' }); }
      else if (/^-?\d+(?:\.\d+)?(e-?\d+)?$/i.test(norm)) nx.v = +norm;
      else nx.v = txt;
    }
    if (!nx.s) delete nx.s;
    sheet().cells[k] = nx;
  }
  function placeEditor() {
    const t = tds[st.act.r][st.act.c];
    editor.style.left = (t.offsetLeft - 1) + 'px'; editor.style.top = (t.offsetTop - 1) + 'px';
    editor.style.minWidth = (t.offsetWidth + 2) + 'px'; editor.style.width = Math.max(t.offsetWidth + 2, (editor.value.length + 2) * 8 * st.zoom / 100) + 'px';
    editor.style.height = (t.offsetHeight + 2) + 'px';
  }
  function beginEdit(mode, initial) {
    st.mode = mode; root.classList.add('editing');
    const rw = raw(st.act.r, st.act.c);
    editor.value = initial != null ? initial : rawText(st.act.r, st.act.c);
    st.editBefore = rw;
    placeEditor(); editor.focus({ preventScroll: true });
    const n = editor.value.length; editor.setSelectionRange(n, n);
    L.formula.textContent = editor.value; paintStatus(selRange(), false);
    emit('editstart', { cell: ref(st.act.r, st.act.c), mode });
  }
  function commitEdit() {
    if (st.mode === 'ready') return;
    const v = editor.value, k = ref(st.act.r, st.act.c);
    snapshot(); setCellRaw(st.act.r, st.act.c, v);
    endEdit(); paintAll();
    emit('commit', { cell: k, input: v, value: value(st.act.r, st.act.c) });
  }
  function cancelEdit() { if (st.mode === 'ready') return; endEdit(); paintSel(); emit('editcancel', {}); }
  function endEdit() { st.mode = 'ready'; root.classList.remove('editing'); editor.blur(); root.focus({ preventScroll: true }); }
  function editorKey(e) {
    e.stopPropagation();
    const k = e.key, inEnter = st.mode === 'enter';
    const pass = interceptKey(e); if (pass === false) return;
    if (k === 'Enter') { e.preventDefault(); if (e.ctrlKey) { commitEdit(); return; } commitEdit(); moveAfterEntry(e.shiftKey ? -1 : 1, 0); }
    else if (k === 'Tab') { e.preventDefault(); commitEdit(); moveAfterEntry(0, e.shiftKey ? -1 : 1); }
    else if (k === 'Escape') { e.preventDefault(); cancelEdit(); }
    else if (k === 'F2') { e.preventDefault(); st.mode = inEnter ? 'edit' : 'enter'; paintStatus(selRange(), false); }
    else if (inEnter && k.startsWith('Arrow') && !e.shiftKey) { e.preventDefault(); commitEdit(); const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k]; move(d[0], d[1], false, false, 'keyboard'); }
    else if (k === '=' && e.altKey) { e.preventDefault(); }
    else setTimeout(placeEditor, 0);
  }
  function moveAfterEntry(dr, dc) {
    const g = selRange();
    if (g.r1 !== g.r2 || g.c1 !== g.c2) { // recorre dentro de la selección
      let { r, c } = st.act;
      if (dr) { r += dr; if (r > g.r2) { r = g.r1; c = c + 1 > g.c2 ? g.c1 : c + 1; } if (r < g.r1) { r = g.r2; c = c - 1 < g.c1 ? g.c2 : c - 1; } }
      else { c += dc; if (c > g.c2) { c = g.c1; r = r + 1 > g.r2 ? g.r1 : r + 1; } if (c < g.c1) { c = g.c2; r = r - 1 < g.r1 ? g.r2 : r - 1; } }
      st.act = { r, c }; paintSel(); emit('selection', { active: ref(r, c), range: rangeName(), via: 'keyboard' }); return;
    }
    move(dr, dc, false, false, 'keyboard');
  }

  /* --- movimiento --- */
  const filled = (r, c) => { const v = raw(r, c); return v != null && v !== ''; };
  const inside = (r, c) => r >= 0 && c >= 0 && r < opts.rows && c < opts.cols;
  function jump(r, c, dr, dc) {
    let nr = r + dr, nc = c + dc; if (!inside(nr, nc)) return { r, c };
    if (filled(r, c) && filled(nr, nc)) { while (inside(nr + dr, nc + dc) && filled(nr + dr, nc + dc)) { nr += dr; nc += dc; } return { r: nr, c: nc }; }
    while (!filled(nr, nc)) { if (!inside(nr + dr, nc + dc)) return { r: nr, c: nc }; nr += dr; nc += dc; }
    return { r: nr, c: nc };
  }
  function move(dr, dc, extend, ctrl, how) {
    const from = extend ? st.ext : st.act;
    let to = ctrl ? jump(from.r, from.c, dr, dc) : { r: from.r + dr, c: from.c + dc };
    if (extend) setSel(st.anchor, to, st.act, how); else setSel(to, null, null, how);
  }
  function lastUsed() {
    let mr = 0, mc = 0; Object.keys(sheet().cells).forEach(k => { const p = parseRef(k); const x = sheet().cells[k]; if (x && (x.v != null || x.f != null)) { mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); } });
    return { r: mr, c: mc };
  }

  /* --- copiar / pegar / rellenar --- */
  const shiftFormula = (f, dr, dc) => f.replace(/(\$?)([A-Z]+)(\$?)(\d+)(?![A-Z(])/g, (m, ca, col, ra, row) => {
    const c = ca ? colIndex(col) : colIndex(col) + dc, r = ra ? +row : +row + dr;
    return c < 0 || r < 1 ? '#REF!' : ca + colName(c) + ra + r;
  });
  function copyCell(src, sr, sc, tr, tc, sh) {
    const x = src ? clone(src) : null, k = ref(tr, tc);
    if (!x) { delete sh.cells[k]; return; }
    if (x.f != null) x.f = shiftFormula(x.f, tr - sr, tc - sc);
    sh.cells[k] = x;
  }
  function doCopy(cut) { st.clip = { si: st.si, g: selRange(), cut, cells: clone(sheet().cells) }; paintSel(); }
  function doPaste() {
    if (!st.clip) return false;
    snapshot();
    const { g, cells, cut } = st.clip, h = g.r2 - g.r1, w = g.c2 - g.c1, src = st.sheets[st.clip.si];
    const t = selRange(), reps = (t.r2 - t.r1 + 1) % (h + 1) === 0 && (t.c2 - t.c1 + 1) % (w + 1) === 0 ? t : { r1: t.r1, c1: t.c1, r2: t.r1 + h, c2: t.c1 + w };
    if (cut) for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) delete src.cells[ref(r, c)];
    for (let r = reps.r1; r <= Math.min(reps.r2, opts.rows - 1); r++) for (let c = reps.c1; c <= Math.min(reps.c2, opts.cols - 1); c++) {
      const sr = g.r1 + (r - reps.r1) % (h + 1), sc = g.c1 + (c - reps.c1) % (w + 1);
      const x = cells[ref(sr, sc)];
      if (cut) { if (x) sheet().cells[ref(r, c)] = clone(x); else delete sheet().cells[ref(r, c)]; }
      else copyCell(x, sr, sc, r, c, sheet());
    }
    if (cut) st.clip = null;
    st.anchor = { r: reps.r1, c: reps.c1 }; st.ext = { r: Math.min(reps.r2, opts.rows - 1), c: Math.min(reps.c2, opts.cols - 1) }; st.act = st.anchor;
    paintAll(); return true;
  }
  function fill(dir) {
    const g = selRange(); snapshot();
    if (dir === 'down') { const r0 = g.r1 === g.r2 ? g.r1 - 1 : g.r1; if (r0 < 0) return; for (let c = g.c1; c <= g.c2; c++) for (let r = r0 + 1; r <= g.r2; r++) copyCell(cell(r0, c), r0, c, r, c, sheet()); }
    else { const c0 = g.c1 === g.c2 ? g.c1 - 1 : g.c1; if (c0 < 0) return; for (let r = g.r1; r <= g.r2; r++) for (let c = c0 + 1; c <= g.c2; c++) copyCell(cell(r, c0), r, c0, r, c, sheet()); }
    paintAll();
  }

  /* --- formato --- */
  function styleSel(fn) {
    snapshot(); const g = selRange();
    for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const k = ref(r, c), x = sheet().cells[k] || (sheet().cells[k] = {}); x.s = x.s || {}; fn(x.s, x); if (!Object.keys(x.s).length) delete x.s; if (!Object.keys(x).length) delete sheet().cells[k]; }
    paintAll();
  }
  const toggleStyle = p => { const on = !(((cell(st.act.r, st.act.c) || {}).s || {})[p]); styleSel(s => { if (on) s[p] = true; else delete s[p]; }); };

  /* --- comandos (los usan atajos, KeyTips y la API) --- */
  const COMMANDS = {
    bold: () => toggleStyle('b'), italic: () => toggleStyle('i'), underline: () => toggleStyle('u'), strike: () => toggleStyle('x'),
    newSheet: () => { st.sheets.push({ name: 'Hoja' + (st.sheets.length + 1), color: '', cells: {}, colW: {}, gridlines: true }); renderSheets(); activateSheet(st.sheets.length - 1, 'keyboard'); },
    save: () => toast('Libro guardado.', 'Ctrl+G, como en Excel en español.', 1400),
    borderBottom: () => toggleStyle('bb'),
    alignLeft: () => styleSel(s => { s.align = 'l'; }), alignCenter: () => styleSel(s => { s.align = 'c'; }), alignRight: () => styleSel(s => { s.align = 'r'; }),
    indentInc: () => styleSel(s => { s.indent = (s.indent || 0) + 1; }), indentDec: () => styleSel(s => { s.indent = Math.max(0, (s.indent || 0) - 1); if (!s.indent) delete s.indent; }),
    fmtNumber: () => styleSel(s => { s.fmt = 'number'; s.dec = 2; }), fmtCurrency: () => styleSel(s => { s.fmt = 'currency'; s.dec = 2; }),
    fmtPercent: () => styleSel(s => { s.fmt = 'percent'; s.dec = 0; }), fmtGeneral: () => styleSel(s => { delete s.fmt; delete s.dec; }),
    fmtMultiple: () => styleSel(s => { s.fmt = 'multiple'; s.dec = 1; }),
    decInc: () => styleSel(s => { if (!s.fmt) s.fmt = 'number'; s.dec = Math.min(10, (s.dec ?? 1) + 1); }),
    decDec: () => styleSel(s => { if (!s.fmt) s.fmt = 'number'; s.dec = Math.max(0, (s.dec ?? 1) - 1); }),
    fillYellow: () => styleSel(s => { if (s.fill) delete s.fill; else s.fill = '#ffe066'; }),
    fontBlue: () => styleSel(s => { if (s.color === '#0000ff') delete s.color; else s.color = '#0000ff'; }),
    clear: () => { snapshot(); const g = selRange(); for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const x = cell(r, c); if (x) { delete x.v; delete x.f; if (!x.s) delete sheet().cells[ref(r, c)]; } } paintAll(); },
    autosum: () => {
      const { r, c } = st.act; let r0 = r - 1; while (r0 >= 0 && typeof value(r0, c) === 'number') r0--;
      let f; if (r0 < r - 1) f = `=SUMA(${ref(r0 + 1, c)}:${ref(r - 1, c)})`;
      else { let c0 = c - 1; while (c0 >= 0 && typeof value(r, c0) === 'number') c0--; f = c0 < c - 1 ? `=SUMA(${ref(r, c0 + 1)}:${ref(r, c - 1)})` : '=SUMA()'; }
      beginEdit('enter', f);
    },
    fillDown: () => fill('down'), fillRight: () => fill('right'),
    copy: () => doCopy(false), cut: () => doCopy(true), paste: () => doPaste(),
    undo: () => undo(false), redo: () => undo(true),
    toggleGridlines: () => { sheet().gridlines = !sheet().gridlines; root.classList.toggle('nogrid', !sheet().gridlines); },
    showFormulas: () => { st.showFormulas = !st.showFormulas; paintAll(); },
    zoom100: () => setZoom(100), toggleRibbon: () => root.classList.toggle('collapsed'),
  };
  function runCommand(name, via) {
    const fn = COMMANDS[name]; let done = false;
    if (fn) { fn(); done = true; } else toast(`«${name}» no está disponible en esta demo.`, 'El juego puede implementarlo escuchando el evento command.');
    flashButton(name);
    emit('command', { name, via: via || 'api', implemented: done, range: rangeName(), active: ref(st.act.r, st.act.c) });
    return done;
  }
  function flashButton(name) { const b = L.ribbon.querySelector(`[data-cmd="${name}"]`); if (b) { b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 220); } }

  /* --- zoom --- */
  function setZoom(z) { st.zoom = Math.max(10, Math.min(400, Math.round(z))); root.style.setProperty('--z', st.zoom / 100); paintSel(); if (st.mode !== 'ready') placeEditor(); emit('zoom', { zoom: st.zoom }); }

  /* --- avisos --- */
  let toastTimer;
  function toast(msg, sub, ms) { L.toast.innerHTML = esc(msg) + (sub ? `<small>${esc(sub)}</small>` : ''); L.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => L.toast.classList.remove('show'), ms || 2200); }

  /* --- KeyTips (Alt) --- */
  function setKeyTips(level) { st.kt = level; st.ktBuf = ''; renderTabs(); renderRibbon(); emit('keytips', { level, tab: st.tab }); }
  function keyTipKey(e) {
    e.preventDefault();
    if (e.key === 'Escape') { setKeyTips(st.kt === 2 ? 1 : 0); return; }
    if (e.key.length !== 1) { if (e.key !== 'Alt' && e.key !== 'Shift') setKeyTips(0); return; }
    const ch = e.key.toUpperCase();
    if (st.kt === 1) {
      const t = RIBBON.find(x => x.k === ch);
      if (!t) return;
      if (t.file) { setKeyTips(0); runCommand('backstage', 'keytip'); return; }
      st.tab = t.id; root.classList.remove('collapsed'); setKeyTips(2); emit('tab', { tab: t.id, via: 'keytip' }); return;
    }
    st.ktBuf += ch;
    const els = [...L.ribbon.querySelectorAll('[data-k]')].filter(el => el.dataset.k);
    const exact = els.find(el => el.dataset.k === st.ktBuf), partial = els.filter(el => el.dataset.k.startsWith(st.ktBuf));
    if (exact) { const cmd = exact.dataset.cmd; setKeyTips(0); if (cmd) runCommand(cmd, 'keytip'); else toast('Desplegable no disponible en esta demo.'); return; }
    if (!partial.length) { st.ktBuf = ''; return; }
    L.ribbon.querySelectorAll('.xl-kt').forEach(k => { k.style.opacity = k.textContent.startsWith(st.ktBuf) ? 1 : .25; });
  }

  /* --- teclado principal --- */
  function interceptKey(e) {
    for (const h of keyHooks) { if (h(e, api) === false) { e.preventDefault(); return false; } }
    emit('key', { key: e.key, code: e.code, ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey, alt: e.altKey, mode: st.mode, combo: combo(e) });
    return true;
  }
  function combo(e) { const p = []; if (e.ctrlKey || e.metaKey) p.push('Ctrl'); if (e.altKey) p.push('Alt'); if (e.shiftKey) p.push('Shift'); let k = e.key.length === 1 ? e.key.toUpperCase() : e.key; if (/^Digit\d$/.test(e.code)) k = e.code.slice(5); if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) p.push(k === ' ' ? 'Space' : k); return p.join('+'); }
  const selectAll = () => setSel({ r: 0, c: 0 }, { r: opts.rows - 1, c: opts.cols - 1 }, { r: 0, c: 0 }, 'keyboard');
  function onKey(e) {
    if (e.target === editor) return;
    st.altAlone = e.key === 'Alt';
    if (st.kt) { keyTipKey(e); return; }
    if (interceptKey(e) === false) return;
    if (!opts.keyboard) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey, sh = e.shiftKey, alt = e.altKey, code = e.code;
    const es = opts.shortcutSet !== 'en', en = opts.shortcutSet !== 'es';
    const arrows = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const go = (fn) => { e.preventDefault(); fn(); };
    const cmd = (n) => go(() => runCommand(n, 'shortcut'));
    if (arrows[k] && !alt) return go(() => move(arrows[k][0], arrows[k][1], sh || st.f8, ctrl, 'keyboard'));
    if (ctrl && !alt && !sh) {
      const K = k.toLowerCase();
      if (code === 'Digit2' || (es && K === 'n') || (en && K === 'b')) return cmd('bold');
      if (code === 'Digit3' || (es && K === 'k') || (en && K === 'i')) return cmd('italic');
      if (code === 'Digit4' || (es && K === 's') || (en && K === 'u')) return cmd('underline');
      if (code === 'Digit5') return cmd('strike');
      if (code === 'Digit1') return cmd('formatCells');
      if (K === 'c') return cmd('copy'); if (K === 'x') return cmd('cut'); if (K === 'v') return cmd('paste');
      if (K === 'z') return cmd('undo'); if (K === 'y') return cmd('redo');
      if (es) {
        if (K === 'j') return cmd('fillDown'); if (K === 'd') return cmd('fillRight');
        if (K === 'e') return go(selectAll);
        if (K === 'g') return cmd('save'); if (K === 'b') return cmd('find'); if (K === 'l') return cmd('replace');
        if (K === 'i') return cmd('goTo'); if (K === 'a') return cmd('open'); if (K === 'u') return cmd('newBook');
      }
      if (en) {
        if (K === 'd') return cmd('fillDown'); if (K === 'r') return cmd('fillRight');
        if (K === 'a') return go(selectAll);
        if (K === 's') return cmd('save'); if (K === 'f') return cmd('find'); if (K === 'h') return cmd('replace');
        if (K === 'g') return cmd('goTo'); if (K === 'o') return cmd('open');
      }
      if (k === ' ') return go(() => setSel({ r: 0, c: st.act.c }, { r: opts.rows - 1, c: st.ext.c }, { r: 0, c: st.act.c }, 'keyboard'));
      if (k === 'Home') return go(() => setSel({ r: 0, c: 0 }, null, null, 'keyboard'));
      if (k === 'End') return go(() => setSel(lastUsed(), null, null, 'keyboard'));
      if (k === 'PageDown') return go(() => activateSheet(st.si + 1, 'keyboard'));
      if (k === 'PageUp') return go(() => activateSheet(st.si - 1, 'keyboard'));
      if (k === 'F1') return cmd('toggleRibbon');
      if (code === 'Backquote' || code === 'BracketLeft' || k === '`') return cmd('showFormulas');
    }
    if (ctrl && sh && !alt) {
      if (code === 'Digit1' || k === '!') return cmd('fmtNumber');
      if (code === 'Digit4' || k === '$') return cmd('fmtCurrency');
      if (code === 'Digit5' || k === '%') return cmd('fmtPercent');
      if (k === '~') return cmd('fmtGeneral');
      if (k === ' ') return go(selectAll);
      if (k === 'Home') return go(() => setSel(st.anchor, { r: 0, c: 0 }, st.act, 'keyboard'));
      if (k === 'End') return go(() => setSel(st.anchor, lastUsed(), st.act, 'keyboard'));
    }
    if (ctrl && alt && (k === '=' || k === '+' || code === 'Equal' || code === 'NumpadAdd')) return go(() => setZoom(st.zoom + 10));
    if (ctrl && alt && (k === '-' || code === 'Minus' || code === 'NumpadSubtract')) return go(() => setZoom(st.zoom - 10));
    if (alt && !ctrl && (k === '=' || (code === 'Digit0' && sh))) return cmd('autosum');
    if (sh && !ctrl && k === ' ') return go(() => setSel({ r: st.act.r, c: 0 }, { r: st.ext.r, c: opts.cols - 1 }, { r: st.act.r, c: 0 }, 'keyboard'));
    if (k === 'Home' && !ctrl) return go(() => sh ? setSel(st.anchor, { r: st.ext.r, c: 0 }, st.act, 'keyboard') : setSel({ r: st.act.r, c: 0 }, null, null, 'keyboard'));
    if (k === 'PageDown' || k === 'PageUp') { const n = Math.max(1, Math.floor(L.scroller.clientHeight / (21 * st.zoom / 100)) - 1); return go(() => move(k === 'PageDown' ? n : -n, 0, sh, false, 'keyboard')); }
    if (k === 'Tab') return go(() => moveAfterEntry(0, sh ? -1 : 1));
    if (k === 'Enter') return go(() => moveAfterEntry(sh ? -1 : 1, 0));
    if (k === 'F2' && !sh) return go(() => beginEdit('edit'));
    if (k === 'F5' && !ctrl) return cmd('goTo');
    if (k === 'F10' && !sh && !ctrl) return go(() => setKeyTips(st.kt ? 0 : 1));
    if (k === 'F8' && !sh) return go(() => { st.f8 = !st.f8; paintSel(); });
    if (k === 'F11' && sh) return cmd('newSheet');
    if (k === 'Escape') return go(() => { st.clip = null; st.f8 = false; paintSel(); });
    if (k === 'Delete' || k === 'Backspace') return go(() => { if (k === 'Backspace') { beginEdit('enter', ''); } else runCommand('clear', 'shortcut'); });
    if (k.length === 1 && !ctrl && !alt) return go(() => beginEdit('enter', k));
  }
  function onKeyUp(e) {
    if (e.key === 'Alt' && st.altAlone && opts.keyboard) { e.preventDefault(); if (st.mode !== 'ready') return; setKeyTips(st.kt ? 0 : 1); }
    st.altAlone = false;
  }

  /* --- ratón bloqueado --- */
  function onMouse(e) {
    const wasFocused = st.focused || document.activeElement === root || root.contains(document.activeElement);
    if (!opts.blockMouse) return;
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'mousedown') { (st.mode !== 'ready' ? editor : root).focus({ preventScroll: true }); }
    if (!wasFocused || e.type !== 'mousedown' && e.type !== 'wheel' && e.type !== 'contextmenu') return;
    st.mouseAttempts++;
    emit('mouse', { type: e.type, attempts: st.mouseAttempts });
    const now = Date.now(); if (now - st.lastToast < 900) return; st.lastToast = now;
    const lines = opts.mouseMessages; toast(lines[(st.mouseAttempts - 1) % lines.length], `Intentos con el ratón: ${st.mouseAttempts}`);
  }
  ['mousedown', 'dblclick', 'contextmenu', 'auxclick'].forEach(t => root.addEventListener(t, onMouse, true));
  root.addEventListener('wheel', onMouse, { capture: true, passive: false });
  root.addEventListener('keydown', onKey); root.addEventListener('keyup', onKeyUp);
  root.addEventListener('focusin', () => { st.focused = true; root.classList.remove('idle'); emit('focus', {}); });
  root.addEventListener('focusout', () => setTimeout(() => { if (!root.contains(document.activeElement)) { st.focused = false; root.classList.add('idle'); if (st.kt) setKeyTips(0); emit('blur', {}); } }, 0));

  /* --- arranque --- */
  L.fname.innerHTML = esc(opts.fileName) + '<small>· Guardado en este PC</small>';
  root.style.setProperty('--z', st.zoom / 100);
  renderTabs(); renderRibbon(); renderSheets(); buildGrid();
  const s0 = parseRange(opts.select) || { r1: 0, c1: 0, r2: 0, c2: 0 };
  setSel({ r: s0.r1, c: s0.c1 }, { r: s0.r2, c: s0.c2 }, null, 'init');
  if (opts.autofocus) root.focus({ preventScroll: true });
  const ribbonRO = new ResizeObserver(fitRibbon); ribbonRO.observe(L.ribbon);

  /* ---------- API pública ---------- */
  const api = {
    el: root, on, off,
    focus: () => root.focus({ preventScroll: true }),
    /** Devuelve false desde el hook para cancelar el comportamiento por defecto de una tecla. */
    addKeyHook: fn => { keyHooks.push(fn); return () => keyHooks.splice(keyHooks.indexOf(fn), 1); },
    getCell: (a, sheetIdx) => { const p = parseRef(a), sh = st.sheets[sheetIdx ?? st.si]; const x = sh.cells[ref(p.r, p.c)] || {}; return { ref: ref(p.r, p.c), value: value(p.r, p.c, sh), formula: x.f ?? null, style: clone(x.s || {}), text: sheetIdx == null || sheetIdx === st.si ? display(p.r, p.c).t : null }; },
    setCell: (a, input, style) => { const p = parseRef(a); if (input && typeof input === 'object') { sheet().cells[ref(p.r, p.c)] = clone(input); } else setCellRaw(p.r, p.c, input); if (style) { const x = sheet().cells[ref(p.r, p.c)] || (sheet().cells[ref(p.r, p.c)] = {}); x.s = Object.assign(x.s || {}, style); } paintAll(); },
    setCells: obj => { Object.keys(obj).forEach(k => { const v = obj[k]; if (v && typeof v === 'object') sheet().cells[k] = clone(v); else setCellRaw(parseRef(k).r, parseRef(k).c, v); }); paintAll(); },
    select: (range, active) => { const g = parseRange(range); const a = active ? parseRef(active) : { r: g.r1, c: g.c1 }; setSel({ r: g.r1, c: g.c1 }, { r: g.r2, c: g.c2 }, a, 'api'); },
    getSelection: () => ({ active: ref(st.act.r, st.act.c), range: rangeName(), sheet: sheet().name }),
    activateSheet: i => activateSheet(typeof i === 'string' ? st.sheets.findIndex(s => s.name === i) : i, 'api'),
    getSheets: () => st.sheets.map(s => s.name),
    run: name => runCommand(name, 'api'),
    registerCommand: (name, fn) => { COMMANDS[name] = () => fn(api); },
    setZoom, getZoom: () => st.zoom, toast,
    setRibbonTab: id => { st.tab = id; renderTabs(); renderRibbon(); },
    setKeyTips, getMode: () => st.mode, mouseAttempts: () => st.mouseAttempts,
    setBlockMouse: v => { opts.blockMouse = !!v; root.classList.toggle('nomouse-cursor', !!v); },
    setKeyboard: v => { opts.keyboard = !!v; },
    setFileName: n => { opts.fileName = n; L.fname.innerHTML = esc(n) + '<small>· Guardado en este PC</small>'; },
    exportSheet: i => clone(st.sheets[i ?? st.si]),
    destroy: () => { ribbonRO.disconnect(); root.remove(); Object.keys(handlers).forEach(k => delete handlers[k]); },
    util: { colName, colIndex, parseRef, parseRange, ref },
  };
  return api;
}

global.NoMouseExcel = { create, ICONS: I, RIBBON };
})(typeof window !== 'undefined' ? window : this);
