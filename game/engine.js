/* NO MOUSE: IB Analyst — motor de hoja de cálculo (Excel para Windows en español).
   Atajos españoles: Ctrl+N/Ctrl+2 negrita, Ctrl+K/3 cursiva, Ctrl+S/4 subrayado, Ctrl+J rellenar abajo,
   Ctrl+D rellenar a la derecha, Ctrl+E seleccionar todo, Ctrl+G guardar, Ctrl+I/F5 ir a, Ctrl+B buscar,
   Ctrl+L reemplazar, Alt,O = pestaña Inicio. Fórmulas con ; como separador y coma decimal.
   Las combinaciones con Ctrl/Mayús se leen por tecla física (event.code) para que funcionen igual
   con teclado español o inglés. */
(function () {
'use strict';
const ROWS = 40, COLS = 14, RH = 22, HW = 40;
const CL = n => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - 1 - m) / 26; } return s; };
const CI = s => { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const AD = (r, c) => CL(c) + (r + 1);
const PR = s => { const m = /^\$?([A-Z]{1,3})\$?(\d+)$/.exec(String(s).toUpperCase().trim()); return m ? { r: +m[2] - 1, c: CI(m[1]) } : null; };
const PRG = s => { const [a, b] = String(s).toUpperCase().replace(/\s/g, '').split(':'); const p = PR(a), q = b ? PR(b) : p; if (!p || !q) return null; return { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) }; };
const inb = (r, c) => r >= 0 && c >= 0 && r < ROWS && c < COLS;
const K = (r, c) => r + ',' + c;
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const clone = o => JSON.parse(JSON.stringify(o));
const ERR = { div: '#¡DIV/0!', ref: '#¡REF!', val: '#¡VALOR!', name: '#¿NOMBRE?', num: '#¡NUM!' };
const isErr = v => v && typeof v === 'object' && v.e;
const BLUE = '#0000ff';

/* ================= números en formato español ================= */
function pnum(s) {
  s = String(s).trim(); if (!s) return null;
  let pct = false; if (s.endsWith('%')) { pct = true; s = s.slice(0, -1).trim(); }
  s = s.replace(/\s*€$/, '');
  let t = null;
  if (/^[-+]?\d+(,\d+)?$/.test(s)) t = s.replace(',', '.');
  else if (/^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) t = s.replace(/\./g, '').replace(',', '.');
  else if (/^[-+]?\d*\.\d+$/.test(s)) t = s;
  else if (/^[-+]?,\d+$/.test(s)) t = s.replace(',', '.');
  if (t === null) return null;
  const n = parseFloat(t); if (!isFinite(n)) return null;
  return { n: pct ? n / 100 : n, pct };
}
function grp(x, d) {
  const s = Math.abs(x).toFixed(d); let [i, f] = s.split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (x < 0 && +s !== 0 ? '-' : '') + i + (f ? ',' + f : '');
}
function gen(x) {
  if (Number.isInteger(x) && Math.abs(x) < 1e11) return String(x);
  let s = String(+x.toPrecision(9));
  if (/e/i.test(s)) return x.toExponential(2).replace('.', ',').toUpperCase();
  return s.replace('.', ',');
}
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function fmtNum(x, nf) {
  if (typeof x === 'boolean') return x ? 'VERDADERO' : 'FALSO';
  if (typeof x !== 'number') return String(x);
  if (!isFinite(x)) return ERR.num;
  const t = nf && nf.t, d = nf && nf.d != null ? nf.d : 0;
  switch (t) {
    case 'num': return grp(x, d);
    case 'fix': return x.toFixed(d).replace('.', ',');
    case 'cur': return grp(x, d) + ' €';
    case 'pct': return grp(x * 100, d) + '%';
    case 'mult': return grp(x, d) + 'x';
    case 'sci': return x.toExponential(d).replace('.', ',').toUpperCase().replace(/E([+-])(\d)$/, 'E$10$2');
    case 'date': { const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(x) * 864e5); return dt.getUTCDate() + '-' + MES[dt.getUTCMonth()] + '-' + String(dt.getUTCFullYear()).slice(2); }
    case 'time': { const m = Math.round((x % 1) * 1440); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
    default: return gen(x);
  }
}

/* ================= referencias en fórmulas ================= */
const RX = /(?<![A-Z0-9_$.¡])(\$?)([A-Z]{1,3})(\$?)(\d+)(?::(\$?)([A-Z]{1,3})(\$?)(\d+))?(?![A-Z0-9(])/g;
const rs = o => (o.ac ? '$' : '') + CL(o.c) + (o.ar ? '$' : '') + (o.r + 1);
function mapRefs(f, fn) {
  return f.replace(RX, (m, a1, c1, a2, r1, b1, c2, b2, r2) => {
    const s = { r: +r1 - 1, c: CI(c1), ac: !!a1, ar: !!a2 };
    if (c2 === undefined) { const o = fn(s, 'one'); return o ? rs(o) : '#¡REF!'; }
    const e = { r: +r2 - 1, c: CI(c2), ac: !!b1, ar: !!b2 };
    const o1 = fn(s, 'start'), o2 = fn(e, 'end'); return o1 && o2 ? rs(o1) + ':' + rs(o2) : '#¡REF!';
  });
}
function shiftF(f, dr, dc) { return mapRefs(f, o => { const n = Object.assign({}, o); if (!o.ar) n.r += dr; if (!o.ac) n.c += dc; return inb(n.r, n.c) ? n : null; }); }
function refsIn(f) { const out = []; f.replace(RX, (m, a1, c1, a2, r1, b1, c2, b2, r2) => { out.push(c2 === undefined ? { r1: +r1 - 1, c1: CI(c1), r2: +r1 - 1, c2: CI(c1) } : { r1: Math.min(+r1, +r2) - 1, c1: Math.min(CI(c1), CI(c2)), r2: Math.max(+r1, +r2) - 1, c2: Math.max(CI(c1), CI(c2)) }); return m; }); return out; }

/* ================= estado ================= */
let wb = null;            // { file, sheets:[{name, cells:{}, colW:[], hc:{}, hr:{}}], si }
let act, anc, end, ed = null, clip = null, undoS = [], redoS = [], showF = false;
let modal = null, kt = null, altClean = false, prevPos = null, lastFind = '';
const hooks = { action() {}, mouse() {}, key() {}, intercept: null };
const sh = () => wb.sheets[wb.si];
const cell = (r, c, s) => (s || sh()).cells[K(r, c)];
const cellW = (r, c) => sh().cells[K(r, c)] || (sh().cells[K(r, c)] = { v: '' });
const raw = (r, c) => { const x = cell(r, c); return x && x.v != null ? x.v : ''; };
const filled = (r, c) => raw(r, c) !== '';
let cache = {};

/* ================= evaluación ================= */
function val(r, c, s, depth) {
  s = s || sh(); depth = depth || 0;
  const key = s.name + '!' + K(r, c);
  if (key in cache) return cache[key];
  const x = s.cells[K(r, c)]; let v;
  if (!x || x.v == null || x.v === '') v = null;
  else if (x.v[0] === '=') {
    if (depth > 80) v = { e: ERR.ref };
    else { try { v = evalF(x.v.slice(1), s, depth + 1); if (v === null) v = 0; } catch (err) { v = isErr(err) ? err : { e: ERR.name }; } }
  } else if (x.v[0] === "'") v = x.v.slice(1);
  else { const p = pnum(x.v); v = p ? p.n : x.v; }
  cache[key] = v; return v;
}
const N = v => { if (typeof v === 'number') return v; if (v === null || v === '') return 0; if (typeof v === 'boolean') return v ? 1 : 0; const p = pnum(v); if (p) return p.n; throw { e: ERR.val }; };
const TX = v => v === null ? '' : typeof v === 'number' ? gen(v) : typeof v === 'boolean' ? (v ? 'VERDADERO' : 'FALSO') : String(v);
const FN = {
  SUMA: a => a.flat().reduce((s, x) => s + x, 0),
  PROMEDIO: a => { const f = a.flat(); if (!f.length) throw { e: ERR.div }; return f.reduce((s, x) => s + x, 0) / f.length; },
  MEDIANA: a => { const f = a.flat().sort((x, y) => x - y); if (!f.length) throw { e: ERR.num }; const m = f.length >> 1; return f.length % 2 ? f[m] : (f[m - 1] + f[m]) / 2; },
  MAX: a => { const f = a.flat(); return f.length ? Math.max(...f) : 0; },
  MIN: a => { const f = a.flat(); return f.length ? Math.min(...f) : 0; },
  CONTAR: a => a.flat().length,
  ABS: a => Math.abs(a.flat()[0] || 0),
};
const ALIAS = { SUM: 'SUMA', AVERAGE: 'PROMEDIO', MEDIAN: 'MEDIANA', COUNT: 'CONTAR', ROUND: 'REDONDEAR', IF: 'SI' };
function evalF(src, s, depth) {
  const toks = []; let i = 0;
  const re = /\s*(?:([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ0-9.]*)\s*\(|(#¡REF!)|(\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?)|(\d+(?:[.,]\d+)?(?:E[+-]?\d+)?)|("(?:[^"]|"")*")|(VERDADERO|FALSO)|(<=|>=|<>|[-+*\/^();:%<>=&,]))/y;
  while (i < src.length) {
    re.lastIndex = i; const m = re.exec(src);
    if (!m) { if (/^\s*$/.test(src.slice(i))) break; throw { e: ERR.name }; }
    i = re.lastIndex;
    if (m[1]) toks.push({ t: 'fn', v: m[1] }); else if (m[2]) toks.push({ t: 'err' }); else if (m[3]) toks.push({ t: 'ref', v: m[3] });
    else if (m[4]) toks.push({ t: 'num', v: parseFloat(m[4].replace(',', '.')) }); else if (m[5]) toks.push({ t: 'str', v: m[5].slice(1, -1).replace(/""/g, '"') });
    else if (m[6]) toks.push({ t: 'bool', v: m[6] === 'VERDADERO' }); else toks.push({ t: 'op', v: m[7] });
  }
  let p = 0;
  const pk = () => toks[p], isOp = v => toks[p] && toks[p].t === 'op' && toks[p].v === v;
  const cellV = (q) => { if (!q || !inb(q.r, q.c)) throw { e: ERR.ref }; const v = val(q.r, q.c, s, depth); if (isErr(v)) throw v; return v; };
  function cmp() { let a = cat(); while (pk() && pk().t === 'op' && ['=', '<', '>', '<=', '>=', '<>'].includes(pk().v)) { const o = toks[p++].v, b = cat(); const x = typeof a === 'string' || typeof b === 'string' ? [TX(a), TX(b)] : [N(a), N(b)]; a = o === '=' ? x[0] === x[1] : o === '<>' ? x[0] !== x[1] : o === '<' ? x[0] < x[1] : o === '>' ? x[0] > x[1] : o === '<=' ? x[0] <= x[1] : x[0] >= x[1]; } return a; }
  function cat() { let a = add(); while (isOp('&')) { p++; a = TX(a) + TX(add()); } return a; }
  function add() { let a = mul(); while (isOp('+') || isOp('-')) { const o = toks[p++].v, b = mul(); a = o === '+' ? N(a) + N(b) : N(a) - N(b); } return a; }
  function mul() { let a = pw(); while (isOp('*') || isOp('/')) { const o = toks[p++].v, b = pw(); if (o === '*') a = N(a) * N(b); else { const d = N(b); if (d === 0) throw { e: ERR.div }; a = N(a) / d; } } return a; }
  function pw() { let a = un(); while (isOp('^')) { p++; a = Math.pow(N(a), N(un())); } return a; }
  function un() { if (isOp('-')) { p++; return -N(un()); } if (isOp('+')) { p++; return N(un()); } let a = prim(); while (isOp('%')) { p++; a = N(a) / 100; } return a; }
  function prim() {
    const t = toks[p++]; if (!t) throw { e: ERR.name };
    if (t.t === 'num' || t.t === 'str' || t.t === 'bool') return t.v;
    if (t.t === 'err') throw { e: ERR.ref };
    if (t.t === 'ref') { if (t.v.includes(':')) throw { e: ERR.val }; return cellV(PR(t.v)); }
    if (t.t === 'fn') {
      const name = ALIAS[t.v] || t.v; const args = [];
      if (!isOp(')')) { do { args.push(arg()); } while ((isOp(';') || isOp(',')) && ++p); }
      if (!isOp(')')) throw { e: ERR.name }; p++;
      return call(name, args);
    }
    if (t.t === 'op' && t.v === '(') { const a = cmp(); if (!isOp(')')) throw { e: ERR.name }; p++; return a; }
    throw { e: ERR.name };
  }
  function arg() {
    const t = pk(), n = toks[p + 1];
    if (t && t.t === 'ref' && t.v.includes(':') && (!n || n.t === 'op' && [';', ',', ')'].includes(n.v))) {
      p++; const g = PRG(t.v); if (!g || !inb(g.r2, g.c2)) throw { e: ERR.ref }; const out = [];
      for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const v = val(r, c, s, depth); if (isErr(v)) throw v; if (typeof v === 'number') out.push(v); }
      return { range: out };
    }
    return cmp();
  }
  function call(name, args) {
    if (name === 'SI') { const c = args[0]; return (c && c.range ? c.range.length : N(c)) ? (args[1] ?? true) : (args[2] ?? false); }
    if (name === 'REDONDEAR') { const d = N(args[1] || 0), f = Math.pow(10, d); return Math.round(N(args[0]) * f) / f; }
    const f = FN[name]; if (!f) throw { e: ERR.name };
    return f(args.map(a => a && a.range ? a.range : [N(a)]));
  }
  const out = cmp(); if (p < toks.length) throw { e: ERR.name };
  return out;
}

/* ================= rejilla visible ================= */
const hidC = c => !!sh().hc[c], hidR = r => !!sh().hr[r];
const colW = c => hidC(c) ? 0 : sh().colW[c] || 80;
function xOf(c) { let x = HW; for (let i = 0; i < c; i++) x += colW(i); return x; }
function yOf(r) { let y = RH; for (let i = 0; i < r; i++) if (!hidR(i)) y += RH; return y; }
const rng = () => [Math.min(anc.r, end.r), Math.min(anc.c, end.c), Math.max(anc.r, end.r), Math.max(anc.c, end.c)];
const rngName = () => { const [r1, c1, r2, c2] = rng(); return r1 === r2 && c1 === c2 ? AD(r1, c1) : AD(r1, c1) + ':' + AD(r2, c2); };

function display(r, c) {
  const x = cell(r, c);
  if (showF && x && x.v && x.v[0] === '=') return { t: x.v, k: 'f' };
  const v = val(r, c);
  if (v === null) return { t: '', k: '' };
  if (isErr(v)) return { t: v.e, k: 'e' };
  if (typeof v === 'string') return { t: v, k: 's' };
  return { t: fmtNum(v, x && x.nf), k: typeof v === 'boolean' ? 'e' : 'n' };
}

let G = {}; // nodos DOM
function mount(root) {
  root.innerHTML = `
  <div class="xl" id="xl">
    <div class="xl-title"><span class="xl-logo">X</span><span id="xl-file"></span><span class="xl-saved" id="xl-saved"></span><span class="xl-user">Analista · Bastida &amp; Llorente</span></div>
    <div class="xl-tabs" id="xl-tabs"></div>
    <div class="xl-ribbon" id="xl-ribbon"></div>
    <div class="xl-fbar"><div id="xl-nbox"></div><div class="xl-fx">fx</div><div id="xl-fv"></div></div>
    <div class="xl-sheet" id="xl-sheet"><div class="xl-gw" id="xl-gw"><div class="xl-grid" id="xl-grid"></div>
      <div class="ov sel" id="ov-sel"><i></i></div><div class="ov ants" id="ov-ants" hidden></div><div class="ov pt" id="ov-pt" hidden></div><div class="ov prc" id="ov-prc" hidden></div>
      <input id="xl-ed" autocomplete="off" spellcheck="false" tabindex="-1"></div></div>
    <div class="xl-sheets"><span class="nav">◀ ▶</span><span id="xl-stabs"></span><span class="plus">⊕</span></div>
    <div class="xl-status"><span id="xl-mode">Listo</span><span id="xl-note"></span><span id="xl-agg"></span><span class="zoom">100%</span></div>
  </div>`;
  ['xl', 'xl-file', 'xl-saved', 'xl-tabs', 'xl-ribbon', 'xl-nbox', 'xl-fv', 'xl-sheet', 'xl-gw', 'xl-grid', 'ov-sel', 'ov-ants', 'ov-pt', 'ov-prc', 'xl-ed', 'xl-stabs', 'xl-mode', 'xl-note', 'xl-agg'].forEach(id => G[id.replace(/-/g, '_')] = document.getElementById(id));
  G.xl_ed.addEventListener('input', () => { if (ed) { ed.pStart = null; G.ov_pt.hidden = true; syncEd(); } });
  G.xl_sheet.addEventListener('wheel', e => { e.preventDefault(); hooks.mouse(e); }, { passive: false });
}

/* ---------- cinta (decorativa, con KeyTips reales) ---------- */
const RIB = [
  { g: 'Portapapeles', b: [['Pegar', 'V', 'big'], ['Cortar', 'X'], ['Copiar', 'C']] },
  { g: 'Fuente', b: [['N', '1', 'b'], ['K', '2', 'i'], ['S', '3', 'u'], ['Bordes', 'B'], ['Relleno', 'SO'], ['Color de fuente', 'FC']] },
  { g: 'Alineación', b: [['Izquierda', 'AL'], ['Centrar', 'AC'], ['Derecha', 'AR']] },
  { g: 'Número', b: [['General'], ['€', 'AN'], ['%', 'P'], ['000', 'K'], [',0→,00', '0'], [',00→,0', '9']] },
  { g: 'Celdas', b: [['Insertar', 'I'], ['Eliminar', 'E'], ['Formato', 'O']] },
  { g: 'Edición', b: [['Σ Autosuma', 'US'], ['Rellenar', 'RE'], ['Buscar', 'BU']] },
];
function renderRibbon() {
  const T = window.KEYTIPS || { tabs: {} };
  const tabs = Object.entries(T.tabs);
  G.xl_tabs.innerHTML = tabs.map(([k, n]) => `<span class="${k === 'O' ? 'on' : ''}">${esc(n)}${kt ? `<b class="kt${kt.tab ? ' dim' : ''}">${k}</b>` : ''}</span>`).join('');
  const seqs = T.O || {};
  G.xl_ribbon.innerHTML = RIB.map(gr => `<div class="grp"><div class="btns">${gr.b.map(([lab, code, cls]) => {
    const e = code && seqs[code];
    let tip = '';
    if (kt && kt.tab === 'O' && e) { const typed = kt.buf; tip = code.startsWith(typed) ? `<b class="kt">${esc(code)}</b>` : ''; }
    return `<span class="rb ${cls || ''}">${esc(lab)}${tip}</span>`;
  }).join('')}</div><div class="gl">${gr.g}</div></div>`).join('');
}

/* ---------- pintar ---------- */
function render() {
  cache = {};
  const s = sh(); const [r1, c1, r2, c2] = rng();
  const vis = []; for (let c = 0; c < COLS; c++) if (!hidC(c)) vis.push(c);
  const visR = []; for (let r = 0; r < ROWS; r++) if (!hidR(r)) visR.push(r);
  let h = '<div class="ch corner"></div>';
  for (const c of vis) h += `<div class="ch${c >= c1 && c <= c2 ? ' hl' : ''}${r1 === 0 && r2 === ROWS - 1 && c >= c1 && c <= c2 ? ' full' : ''}">${CL(c)}</div>`;
  for (const r of visR) {
    h += `<div class="rh${r >= r1 && r <= r2 ? ' hl' : ''}${c1 === 0 && c2 === COLS - 1 && r >= r1 && r <= r2 ? ' full' : ''}">${r + 1}</div>`;
    for (let vi = 0; vi < vis.length; vi++) {
      const c = vis[vi], x = cell(r, c) || {}, d = display(r, c);
      const insel = r >= r1 && r <= r2 && c >= c1 && c <= c2 && !(r === act.r && c === act.c) && (r1 !== r2 || c1 !== c2);
      let cls = 'c', st = '';
      if (d.k === 'n' || d.k === 'e') cls += ' n';
      if (x.al) cls += ' a' + x.al;
      if (insel) cls += ' s';
      if (x.b) st += 'font-weight:700;'; if (x.i) st += 'font-style:italic;';
      if (x.u || x.st) st += `text-decoration:${x.u ? 'underline ' : ''}${x.st ? 'line-through' : ''};`;
      if (x.color) st += `color:${x.color};`; if (x.fill) st += `background:${x.fill};`;
      if (x.bd) { const b = []; if (x.bd.t) b.push('inset 0 1px 0 #111'); if (x.bd.b) b.push('inset 0 -1px 0 #111'); if (x.bd.l) b.push('inset 1px 0 0 #111'); if (x.bd.r) b.push('inset -1px 0 0 #111'); if (b.length) st += `box-shadow:${b.join(',')};`; }
      let t = d.t;
      if (d.k === 'n' && t.length * 7.2 > colW(c) - 6) {
        const v = val(r, c), maxc = Math.floor((colW(c) - 6) / 7.2);
        if ((!x.nf || !x.nf.t) && typeof v === 'number') for (let p = 9; p >= 1; p--) { const s2 = String(+v.toPrecision(p)).replace('.', ','); if (s2.length <= maxc && !/e/i.test(s2)) { t = s2; break; } }
        if (t.length * 7.2 > colW(c) - 6) t = '#'.repeat(Math.max(3, maxc));
      }
      if ((d.k === 's' || d.k === 'f') && t) { const nx = vis[vi + 1]; if (nx === undefined || !filled(r, nx)) cls += ' ovf'; }
      if (x.note) cls += ' note';
      h += `<div class="${cls}" style="${st}">${esc(t)}</div>`;
    }
  }
  G.xl_grid.style.gridTemplateColumns = `${HW}px ` + vis.map(c => colW(c) + 'px').join(' ');
  G.xl_grid.innerHTML = h;
  box(G.ov_sel, r1, c1, r2, c2);
  G.ov_sel.classList.toggle('one', r1 === r2 && c1 === c2);
  const ai = G.ov_sel.firstChild; // celda activa dentro de la selección
  if (r1 !== r2 || c1 !== c2) { ai.style.display = 'block'; ai.style.left = (xOf(act.c) - xOf(c1)) + 'px'; ai.style.top = (yOf(act.r) - yOf(r1)) + 'px'; ai.style.width = colW(act.c) + 'px'; ai.style.height = RH + 'px'; } else ai.style.display = 'none';
  if (clip && clip.si === wb.si) { G.ov_ants.hidden = false; box(G.ov_ants, clip.r1, clip.c1, clip.r2, clip.c2); } else G.ov_ants.hidden = true;
  G.xl_nbox.textContent = AD(act.r, act.c);
  if (!ed) G.xl_fv.textContent = raw(act.r, act.c);
  G.xl_stabs.innerHTML = wb.sheets.map((x, i) => `<span class="${i === wb.si ? 'on' : ''}">${esc(x.name)}</span>`).join('');
  G.xl_file.textContent = wb.file + ' - Excel';
  renderStatus();
}
function box(el, r1, c1, r2, c2) {
  el.style.left = xOf(c1) + 'px'; el.style.top = yOf(r1) + 'px';
  let w = 0; for (let c = c1; c <= c2; c++) w += colW(c);
  let hh = 0; for (let r = r1; r <= r2; r++) if (!hidR(r)) hh += RH;
  el.style.width = w + 'px'; el.style.height = hh + 'px';
}
function renderStatus() {
  G.xl_mode.textContent = ed ? (ed.pStart != null ? 'Señalar' : ed.mode === 'edit' ? 'Modificar' : 'Introducir') : 'Listo';
  const x = cell(act.r, act.c); G.xl_note.textContent = x && x.note ? 'Nota: ' + x.note : '';
  const [r1, c1, r2, c2] = rng(); let n = 0, cnt = 0, sum = 0;
  if (r1 !== r2 || c1 !== c2) for (let r = r1; r <= Math.min(r2, ROWS - 1); r++) for (let c = c1; c <= c2; c++) { const v = val(r, c); if (v !== null) cnt++; if (typeof v === 'number') { n++; sum += v; } }
  G.xl_agg.textContent = n > 1 ? `Promedio: ${gen(+(sum / n).toFixed(4))}   Recuento: ${cnt}   Suma: ${gen(+sum.toFixed(4))}` : cnt > 1 ? `Recuento: ${cnt}` : '';
}
function reveal(r, c) {
  const sc = G.xl_sheet; const x = xOf(c), y = yOf(r), w = colW(c);
  if (x - HW < sc.scrollLeft) sc.scrollLeft = x - HW;
  else if (x + w > sc.scrollLeft + sc.clientWidth) { let c0 = 0; while (c0 < c && x + w - (xOf(c0) - HW) > sc.clientWidth) c0++; sc.scrollLeft = xOf(c0) - HW; }
  if (y - RH < sc.scrollTop) sc.scrollTop = y - RH; else if (y + RH > sc.scrollTop + sc.clientHeight) sc.scrollTop = y + RH - sc.clientHeight;
}

/* ================= acciones ================= */
function A_(name, data) { hooks.action(name, data || {}); }
function snap() { undoS.push(JSON.stringify({ wb, act, anc, end })); if (undoS.length > 120) undoS.shift(); redoS = []; }
function restore(sj) { const o = JSON.parse(sj); wb = o.wb; act = o.act; anc = o.anc; end = o.end; }
function setAct(r, c) { act = { r, c }; anc = { r, c }; end = { r, c }; }
function step(r, c, dr, dc) { let nr = r + dr, nc = c + dc; while (inb(nr, nc) && (hidR(nr) || hidC(nc))) { nr += dr; nc += dc; } return inb(nr, nc) ? { r: nr, c: nc } : null; }
function jump(r, c, dr, dc) {
  let n = step(r, c, dr, dc); if (!n) return { r, c };
  if (filled(r, c) && filled(n.r, n.c)) { let q = step(n.r, n.c, dr, dc); while (q && filled(q.r, q.c)) { n = q; q = step(n.r, n.c, dr, dc); } return n; }
  while (!filled(n.r, n.c)) { const q = step(n.r, n.c, dr, dc); if (!q) return n; n = q; }
  return n;
}
function lastUsed() { let mr = 0, mc = 0; for (const k in sh().cells) { const x = sh().cells[k]; if (!x.v && !x.b && !x.nf && !x.color && !x.bd) continue; const [r, c] = k.split(',').map(Number); mr = Math.max(mr, r); mc = Math.max(mc, c); } return { r: mr, c: mc }; }
function region(r, c) {
  let r1 = r, c1 = c, r2 = r, c2 = c, grow = true;
  while (grow) { grow = false;
    for (let rr = r1 - 1; rr <= r2 + 1; rr++) for (let cc = c1 - 1; cc <= c2 + 1; cc++) {
      if (!inb(rr, cc) || (rr >= r1 && rr <= r2 && cc >= c1 && cc <= c2)) continue;
      if (filled(rr, cc)) { r1 = Math.min(r1, rr); r2 = Math.max(r2, rr); c1 = Math.min(c1, cc); c2 = Math.max(c2, cc); grow = true; }
    } }
  return [r1, c1, r2, c2];
}
function move(dr, dc, ctrl, shift) {
  const from = shift ? end : act; let to;
  if (ctrl) { to = jump(from.r, from.c, dr, dc); } else to = step(from.r, from.c, dr, dc) || from;
  if (shift) { end = to; A_(ctrl ? 'ctrlShiftArrow' : 'shiftArrow'); } else { setAct(to.r, to.c); if (ctrl) A_('ctrlArrow', { dr, dc }); else A_('arrow'); }
  reveal(to.r, to.c); render();
}
function go(r, c, shift, name) { r = Math.max(0, Math.min(ROWS - 1, r)); c = Math.max(0, Math.min(COLS - 1, c)); if (shift) end = { r, c }; else setAct(r, c); reveal(r, c); render(); if (name) A_(name); }
function moveIn(dr, dc) { // Enter/Tab dentro de una selección
  const [r1, c1, r2, c2] = rng();
  if (r1 === r2 && c1 === c2) { const n = step(act.r, act.c, dr, dc) || act; return go(n.r, n.c, false); }
  let { r, c } = act;
  if (dr) { r += dr; if (r > r2) { r = r1; c = c + 1 > c2 ? c1 : c + 1; } if (r < r1) { r = r2; c = c - 1 < c1 ? c2 : c - 1; } }
  if (dc) { c += dc; if (c > c2) { c = c1; r = r + 1 > r2 ? r1 : r + 1; } if (c < c1) { c = c2; r = r - 1 < r1 ? r2 : r - 1; } }
  act = { r, c }; reveal(r, c); render();
}
function setRaw(r, c, v) {
  const x = cellW(r, c);
  if (v && v[0] === '=') v = normF(v);
  x.v = v;
  const p = v && v[0] !== '=' ? pnum(v) : null;
  if (p && p.pct && (!x.nf || x.nf.t !== 'pct')) x.nf = { t: 'pct', d: /,\d+%$/.test(v.trim()) ? v.trim().split(',')[1].length - 1 : 0 };
}
function normF(f) {
  let out = '', q = false;
  for (const ch of f) { if (ch === '"') q = !q; out += q ? ch : ch.toUpperCase(); }
  const open = (out.match(/\(/g) || []).length - (out.match(/\)/g) || []).length;
  if (open > 0) out += ')'.repeat(open);
  return out;
}
function eachSel(fn) { const [r1, c1, r2, c2] = rng(); for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) fn(r, c); }
function fmtSel(fn, name, data) { snap(); eachSel((r, c) => fn(cellW(r, c), r, c)); render(); A_(name, data); }
function toggle(p, name) { const on = !(cell(act.r, act.c) || {})[p]; fmtSel(x => { if (on) x[p] = true; else delete x[p]; }, name, { on }); }
function setNF(nf, name) { fmtSel(x => { if (nf) x.nf = Object.assign({}, nf); else delete x.nf; }, name, { nf }); }
function decimals(delta) {
  fmtSel((x, r, c) => {
    if (!x.nf || !x.nf.t) { const v = val(r, c); const cur = typeof v === 'number' ? ((gen(v).split(',')[1] || '').length) : 0; x.nf = { t: 'fix', d: cur }; }
    x.nf.d = Math.max(0, Math.min(10, (x.nf.d || 0) + delta));
  }, delta > 0 ? 'decInc' : 'decDec');
}
function outline(on) {
  const [r1, c1, r2, c2] = rng();
  fmtSel((x, r, c) => {
    if (!on) { delete x.bd; return; }
    x.bd = x.bd || {};
    if (r === r1) x.bd.t = 1; if (r === r2) x.bd.b = 1; if (c === c1) x.bd.l = 1; if (c === c2) x.bd.r = 1;
  }, on ? 'border' : 'noBorder');
}
function clearSel() { snap(); eachSel((r, c) => { const x = cell(r, c); if (x) x.v = ''; }); render(); A_('delete', { range: rngName() }); }
function fill(dir) {
  const [r1, c1, r2, c2] = rng(); snap();
  if (dir === 'down') { const r0 = r1 === r2 ? r1 - 1 : r1; if (r0 < 0) return; for (let c = c1; c <= c2; c++) for (let r = r0 + 1; r <= r2; r++) copyCell(r0, c, r, c); }
  else { const c0 = c1 === c2 ? c1 - 1 : c1; if (c0 < 0) return; for (let r = r1; r <= r2; r++) for (let c = c0 + 1; c <= c2; c++) copyCell(r, c0, r, c); }
  render(); A_(dir === 'down' ? 'fillDown' : 'fillRight', { range: rngName() });
}
function copyCell(sr, sc, tr, tc, src) {
  const x = src ? src[K(sr, sc)] : cell(sr, sc);
  if (!x) { delete sh().cells[K(tr, tc)]; return; }
  const y = clone(x); if (y.v && y.v[0] === '=') y.v = shiftF(y.v, tr - sr, tc - sc);
  sh().cells[K(tr, tc)] = y;
}
function doCopy(cut) { const [r1, c1, r2, c2] = rng(); clip = { si: wb.si, r1, c1, r2, c2, cut, cells: clone(sh().cells) }; render(); A_(cut ? 'cut' : 'copy', { range: rngName() }); }
function doPaste(mode) {
  if (!clip) { hooks.toast && hooks.toast('No hay nada copiado. Primero Ctrl+C.'); return; }
  snap();
  const h = clip.r2 - clip.r1 + 1, w = clip.c2 - clip.c1 + 1; const [r1, c1, r2, c2] = rng();
  const tr2 = (r2 - r1 + 1) % h === 0 && r2 > r1 ? r2 : r1 + h - 1, tc2 = (c2 - c1 + 1) % w === 0 && c2 > c1 ? c2 : c1 + w - 1;
  const srcSheet = wb.sheets[clip.si];
  const srcVals = {};
  if (mode === 'values') { const keep = wb.si; wb.si = clip.si; cache = {}; for (let r = clip.r1; r <= clip.r2; r++) for (let c = clip.c1; c <= clip.c2; c++) srcVals[K(r, c)] = val(r, c); wb.si = keep; cache = {}; }
  if (clip.cut) { for (let r = clip.r1; r <= clip.r2; r++) for (let c = clip.c1; c <= clip.c2; c++) delete srcSheet.cells[K(r, c)]; }
  for (let r = r1; r <= Math.min(tr2, ROWS - 1); r++) for (let c = c1; c <= Math.min(tc2, COLS - 1); c++) {
    const sr = clip.r1 + (r - r1) % h, sc = clip.c1 + (c - c1) % w; const x = clip.cells[K(sr, sc)];
    if (mode === 'values') { const v = srcVals[K(sr, sc)]; const y = cellW(r, c); y.v = v === null || isErr(v) ? (isErr(v) ? v.e : '') : typeof v === 'number' ? String(v).replace('.', ',') : String(v); }
    else if (mode === 'formats') { const y = cellW(r, c); const v = y.v; Object.keys(y).forEach(k => delete y[k]); Object.assign(y, x ? clone(x) : {}); y.v = v; }
    else if (clip.cut) { if (x) sh().cells[K(r, c)] = clone(x); else delete sh().cells[K(r, c)]; }
    else copyCell(sr, sc, r, c, clip.cells);
  }
  anc = { r: r1, c: c1 }; end = { r: Math.min(tr2, ROWS - 1), c: Math.min(tc2, COLS - 1) }; act = { r: r1, c: c1 };
  const wasCut = clip.cut; if (wasCut) clip = null;
  render(); A_(mode === 'values' ? 'pasteValues' : 'paste', { cut: wasCut, range: rngName() });
}
function autosum() {
  const [r1, c1, r2, c2] = rng();
  const sumFor = (r, c) => {
    if (r > 0 && typeof val(r - 1, c) === 'number') { let t = r - 1; while (t - 1 >= 0 && (typeof val(t - 1, c) === 'number')) t--; return `=SUMA(${AD(t, c)}:${AD(r - 1, c)})`; }
    if (c > 0 && typeof val(r, c - 1) === 'number') { let t = c - 1; while (t - 1 >= 0 && typeof val(r, t - 1) === 'number') t--; return `=SUMA(${AD(r, t)}:${AD(r, c - 1)})`; }
    return null;
  };
  if (r1 !== r2 || c1 !== c2) {
    snap(); let n = 0;
    eachSel((r, c) => { if (!filled(r, c)) { const f = sumFor(r, c); if (f) { setRaw(r, c, f); n++; } } });
    render(); A_('autosum', { multi: true, n }); return;
  }
  const f = sumFor(act.r, act.c) || '=SUMA()';
  startEdit('enter', f); if (f === '=SUMA()') { G.xl_ed.setSelectionRange(6, 6); }
  A_('autosum', { multi: false });
}
/* insertar / eliminar filas y columnas */
function struct(axis, idx, n, count) {
  snap();
  for (let k = 0; k < count; k++) structOne(axis, n > 0 ? idx : idx, n);
  render(); A_(n > 0 ? (axis === 'r' ? 'insertRow' : 'insertCol') : (axis === 'r' ? 'deleteRow' : 'deleteCol'), { idx, count });
}
function structOne(axis, idx, n) {
  for (const s of wb.sheets) {
    const nc = {};
    for (const k in s.cells) {
      let [r, c] = k.split(',').map(Number); const p = axis === 'r' ? r : c;
      if (s === sh()) {
        if (n < 0 && p === idx) continue;
        let q = p; if (n > 0 && p >= idx) q = p + 1; if (n < 0 && p > idx) q = p - 1;
        if ((axis === 'r' ? q >= ROWS : q >= COLS)) continue;
        if (axis === 'r') r = q; else c = q;
      }
      nc[K(r, c)] = s.cells[k];
    }
    s.cells = nc;
  }
  const s = sh();
  for (const k in s.cells) { const x = s.cells[k]; if (x.v && x.v[0] === '=') x.v = mapRefs(x.v, (o, role) => {
    const key = axis === 'r' ? 'r' : 'c'; const q = Object.assign({}, o); const p = o[key];
    if (n > 0) { if (p >= idx) q[key] = p + 1; }
    else { if (p === idx) { if (role === 'one') return null; if (role === 'end') q[key] = p - 1; } else if (p > idx) q[key] = p - 1; }
    return inb(q.r, q.c) && q[key] >= 0 ? q : null; }); }
  if (axis === 'c') { if (n > 0) s.colW.splice(idx, 0, 80); else s.colW.splice(idx, 1); s.colW.length = COLS; for (let i = 0; i < COLS; i++) if (!s.colW[i]) s.colW[i] = 80; }
  const hk = axis === 'r' ? 'hr' : 'hc'; const nh = {}; for (const k in s[hk]) { const p = +k; if (n < 0 && p === idx) continue; nh[n > 0 ? (p >= idx ? p + 1 : p) : (p > idx ? p - 1 : p)] = 1; } s[hk] = nh;
}
function insertDel(ins) {
  const [r1, c1, r2, c2] = rng();
  if (c1 === 0 && c2 === COLS - 1) return ins ? struct('r', r1, 1, r2 - r1 + 1) : struct('r', r1, -1, r2 - r1 + 1);
  if (r1 === 0 && r2 === ROWS - 1) return ins ? struct('c', c1, 1, c2 - c1 + 1) : struct('c', c1, -1, c2 - c1 + 1);
  const opts = ins ? ['Desplazar las celdas hacia la derecha', 'Desplazar las celdas hacia abajo', 'Insertar toda una fila', 'Insertar toda una columna'] : ['Desplazar las celdas hacia la izquierda', 'Desplazar las celdas hacia arriba', 'Toda la fila', 'Toda la columna'];
  listDialog(ins ? 'Insertar celdas' : 'Eliminar celdas', opts, ins ? 1 : 1, i => {
    if (i === 2) { anc = { r: r1, c: 0 }; end = { r: r2, c: COLS - 1 }; struct('r', r1, ins ? 1 : -1, r2 - r1 + 1); }
    else if (i === 3) { anc = { r: 0, c: c1 }; end = { r: ROWS - 1, c: c2 }; struct('c', c1, ins ? 1 : -1, c2 - c1 + 1); }
    else hooks.toast && hooks.toast('Desplazar celdas no está en el simulador: elige fila o columna entera.');
  });
}
function hide(axis, on) {
  snap(); const [r1, c1, r2, c2] = rng(); const s = sh();
  if (axis === 'c') for (let c = c1; c <= c2; c++) { if (on) s.hc[c] = 1; else delete s.hc[c]; }
  else for (let r = r1; r <= r2; r++) { if (on) s.hr[r] = 1; else delete s.hr[r]; }
  if (on) { let n = axis === 'c' ? step(act.r, c2, 0, 1) || step(act.r, c1, 0, -1) : step(r2, act.c, 1, 0) || step(r1, act.c, -1, 0); if (n) setAct(n.r, n.c); }
  render(); A_(on ? (axis === 'c' ? 'hideCol' : 'hideRow') : (axis === 'c' ? 'unhideCol' : 'unhideRow'));
}
function switchSheet(d) {
  const i = wb.si + d; if (i < 0 || i >= wb.sheets.length) return;
  wb.si = i; const p = wb.sheets[i].pos || { r: 0, c: 0 }; setAct(p.r, p.c); render(); A_('sheet', { name: sh().name });
}
function newSheet() {
  snap(); let n = wb.sheets.length + 1; while (wb.sheets.some(s => s.name === 'Hoja' + n)) n++;
  wb.sheets[wb.si].pos = Object.assign({}, act);
  wb.sheets.splice(wb.si, 0, { name: 'Hoja' + n, cells: {}, colW: Array(COLS).fill(80), hc: {}, hr: {} });
  setAct(0, 0); render(); A_('newSheet', { name: sh().name });
}
function precedents() {
  const x = cell(act.r, act.c);
  if (!x || !x.v || x.v[0] !== '=') { hooks.toast && hooks.toast('La celda activa no tiene fórmula: no hay precedentes.'); return; }
  const refs = refsIn(x.v); if (!refs.length) return;
  const g = refs[0]; prevPos = Object.assign({}, act);
  anc = { r: g.r1, c: g.c1 }; end = { r: g.r2, c: g.c2 }; act = { r: g.r1, c: g.c1 };
  G.ov_prc.hidden = false; reveal(act.r, act.c); render(); box(G.ov_prc, g.r1, g.c1, g.r2, g.c2);
  setTimeout(() => { G.ov_prc.hidden = true; }, 1200);
  A_('precedents', { from: x.v, refs: refs.length });
}

/* ================= edición ================= */
function startEdit(mode, text, viaF2) {
  ed = { mode, viaF2: !!viaF2, pStart: null, orig: raw(act.r, act.c), usedF4: false };
  const e = G.xl_ed; e.value = text; e.style.display = 'block';
  e.style.left = xOf(act.c) + 'px'; e.style.top = yOf(act.r) + 'px'; e.style.height = RH + 'px';
  const x = cell(act.r, act.c) || {}; e.style.fontWeight = x.b ? '700' : '400'; e.style.fontStyle = x.i ? 'italic' : 'normal'; e.style.color = x.color || '#111';
  e.focus({ preventScroll: true }); e.setSelectionRange(text.length, text.length);
  if (clip && !viaF2) { clip = null; G.ov_ants.hidden = true; }
  syncEd(); if (viaF2) A_('f2');
}
function syncEd() {
  const e = G.xl_ed; e.style.width = Math.max(colW(act.c), e.value.length * 7.6 + 12) + 'px';
  G.xl_fv.textContent = e.value; renderStatus();
}
function endEdit() { ed = null; G.xl_ed.style.display = 'none'; G.xl_ed.blur(); G.ov_pt.hidden = true; focusSink(); }
function commit(dr, dc, all) {
  let v = G.xl_ed.value; const info = { viaF2: ed.viaF2, usedF4: ed.usedF4, cell: AD(act.r, act.c), text: v, all: !!all };
  if (/^\+[^+]/.test(v) && !pnum(v)) v = '=' + v;
  snap();
  if (all) { eachSel((r, c) => setRaw(r, c, v && v[0] === '=' ? shiftF(normF(v), r - act.r, c - act.c) : v)); }
  else setRaw(act.r, act.c, v);
  endEdit();
  if (all) render(); else if (dr || dc) moveIn(dr, dc); else render();
  A_('commit', info); if (all) A_('ctrlEnter', info);
}
function cycleF4() {
  const e = G.xl_ed, t = e.value, pos = e.selectionStart; let hit = null;
  t.replace(RX, (m, ...a) => { const off = a[8]; if (pos >= off && pos <= off + m.length && !hit) hit = { m, off }; return m; });
  if (!hit) { // la referencia justo antes del cursor
    let best = null; t.replace(RX, (m, ...a) => { const off = a[8]; if (off + m.length <= pos) best = { m, off }; return m; }); hit = best;
  }
  if (!hit) return;
  const parts = hit.m.split(':').map(p => { const m = /^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(p); return { ac: !!m[1], col: m[2], ar: !!m[3], row: m[4] }; });
  const p0 = parts[0]; const stIdx = !p0.ac && !p0.ar ? 0 : p0.ac && p0.ar ? 1 : !p0.ac && p0.ar ? 2 : 3;
  const nx = [[true, true], [false, true], [true, false], [false, false]][stIdx];
  const rep = parts.map(p => (nx[0] ? '$' : '') + p.col + (nx[1] ? '$' : '') + p.row).join(':');
  e.value = t.slice(0, hit.off) + rep + t.slice(hit.off + hit.m.length);
  const np = hit.off + rep.length; e.setSelectionRange(np, np);
  ed.usedF4 = true; ed.pStart = null; syncEd(); A_('f4', { ref: rep });
}
function pointable() {
  const e = G.xl_ed, t = e.value;
  if (ed.mode !== 'enter') return false;
  if (ed.pStart != null) return true;
  return /^[=+]/.test(t) && e.selectionStart === t.length && /[=+\-*\/^(;:,<>&]$/.test(t);
}
function pointMove(dr, dc, ctrl, shift) {
  const e = G.xl_ed, t = e.value;
  if (ed.pStart == null) { ed.pStart = t.length; ed.pA = Object.assign({}, act); ed.pE = Object.assign({}, act); }
  const from = ed.pE; const to = ctrl ? jump(from.r, from.c, dr, dc) : (step(from.r, from.c, dr, dc) || from);
  ed.pE = to; if (!shift) ed.pA = Object.assign({}, to);
  const r1 = Math.min(ed.pA.r, ed.pE.r), c1 = Math.min(ed.pA.c, ed.pE.c), r2 = Math.max(ed.pA.r, ed.pE.r), c2 = Math.max(ed.pA.c, ed.pE.c);
  const ref = r1 === r2 && c1 === c2 ? AD(r1, c1) : AD(r1, c1) + ':' + AD(r2, c2);
  e.value = t.slice(0, ed.pStart) + ref; e.setSelectionRange(e.value.length, e.value.length);
  G.ov_pt.hidden = false; box(G.ov_pt, r1, c1, r2, c2); reveal(to.r, to.c); syncEd(); A_('point');
}

/* ================= diálogos (solo teclado) ================= */
let dlgEl = null;
function openDlg(html, onKey, after) {
  closeDlg(); dlgEl = document.createElement('div'); dlgEl.className = 'dlg-back';
  dlgEl.innerHTML = `<div class="dlg">${html}</div>`; G.xl.appendChild(dlgEl);
  modal = { key: onKey }; if (after) after(dlgEl);
  const inp = dlgEl.querySelector('input'); if (inp) inp.focus(); else focusSink();
}
function closeDlg() { if (dlgEl) dlgEl.remove(); dlgEl = null; modal = null; focusSink(); }
function listDialog(title, items, sel, done, note) {
  let i = sel || 0;
  const paint = () => { dlgEl.querySelector('.dlg').innerHTML = `<h3>${esc(title)}</h3><ul class="dl">${items.map((t, j) => `<li class="${j === i ? 'on' : ''}">${esc(t)}</li>`).join('')}</ul><p class="dk">↑↓ elegir · Enter aceptar · Esc cancelar${note ? ' · ' + esc(note) : ''}</p>`; };
  openDlg('', e => {
    if (e.key === 'ArrowDown') i = (i + 1) % items.length; else if (e.key === 'ArrowUp') i = (i - 1 + items.length) % items.length;
    else if (e.key === 'Enter') { closeDlg(); done(i); return; } else if (e.key === 'Escape') { closeDlg(); return; }
    else { const L = items.findIndex(t => t[0].toUpperCase() === e.key.toUpperCase()); if (L >= 0) i = L; }
    paint();
  }, paint);
}
function inputDialog(title, label, value, done, extra) {
  openDlg(`<h3>${esc(title)}</h3>${extra || ''}<label>${esc(label)}<input class="di" value="${esc(value || '')}"></label><p class="dk">Enter aceptar · Esc cancelar</p>`, e => {
    if (e.key === 'Enter') { const v = dlgEl.querySelector('input').value; closeDlg(); done(v); return true; }
    if (e.key === 'Escape') { closeDlg(); return true; }
    return false;
  });
}
function gotoDlg() {
  inputDialog('Ir a', 'Referencia:', '', v => {
    if (!v.trim()) { if (prevPos) { const p = prevPos; prevPos = Object.assign({}, act); go(p.r, p.c, false, 'goto'); } return; }
    const g = PRG(v); if (!g || !inb(g.r2, g.c2)) { hooks.toast && hooks.toast('Referencia no válida: ' + v); return; }
    prevPos = Object.assign({}, act); setAct(g.r1, g.c1); end = { r: g.r2, c: g.c2 }; reveal(g.r1, g.c1); render(); A_('goto', { ref: v.toUpperCase() });
  });
}
function findDlg(replace) {
  const html = `<h3>Buscar${replace ? ' y reemplazar' : ''}</h3><label>Buscar:<input class="di" id="f1" value="${esc(lastFind)}"></label>${replace ? '<label>Reemplazar con:<input class="di" id="f2"></label>' : ''}<p class="dk">${replace ? 'Tab cambia de campo · Enter = Reemplazar todos' : 'Enter = Buscar siguiente'} · Esc cerrar</p>`;
  openDlg(html, e => {
    if (e.key === 'Escape') { closeDlg(); return true; }
    if (e.key === 'Tab' && replace) { const a = dlgEl.querySelector('#f1'), b = dlgEl.querySelector('#f2'); (document.activeElement === a ? b : a).focus(); return true; }
    if (e.key === 'Enter') {
      const q = dlgEl.querySelector('#f1').value; lastFind = q; if (!q) return true;
      if (replace) {
        const w = dlgEl.querySelector('#f2').value; snap(); let n = 0;
        for (const k in sh().cells) { const x = sh().cells[k]; if (x.v && x.v.toLowerCase().includes(q.toLowerCase())) { x.v = x.v.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), () => { n++; return w; }); } }
        closeDlg(); render(); hooks.toast && hooks.toast(`Hemos terminado. Se han realizado ${n} reemplazos.`); A_('replaceAll', { q, w, n });
      } else {
        const keys = Object.keys(sh().cells).map(k => k.split(',').map(Number)).filter(([r, c]) => display(r, c).t.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        if (!keys.length) { hooks.toast && hooks.toast('No encontramos lo que buscaba.'); return true; }
        const nx = keys.find(([r, c]) => r > act.r || (r === act.r && c > act.c)) || keys[0];
        setAct(nx[0], nx[1]); reveal(nx[0], nx[1]); render(); A_('find', { q });
      }
      return true;
    }
    return false;
  });
}
function pasteSpecialDlg() {
  if (!clip) { hooks.toast && hooks.toast('Primero copia algo con Ctrl+C.'); return; }
  const items = ['Todo', 'Fórmulas', 'Valores', 'Formatos'];
  const keys = { T: 0, F: 1, V: 2, R: 3 }; let i = 2;
  const paint = () => { dlgEl.querySelector('.dlg').innerHTML = `<h3>Pegado especial</h3><p class="dsub">Pegar</p><ul class="dl radio">${items.map((t, j) => `<li class="${j === i ? 'on' : ''}">${esc(t)}</li>`).join('')}</ul><p class="dk">↑↓ o letra · Enter aceptar · Esc cancelar</p>`; };
  openDlg('', e => {
    const L = e.key.toUpperCase();
    if (e.key === 'ArrowDown') i = (i + 1) % 4; else if (e.key === 'ArrowUp') i = (i + 3) % 4;
    else if (L in keys && e.key.length === 1) i = keys[L];
    else if (e.key === 'Enter') { closeDlg(); doPaste([undefined, undefined, 'values', 'formats'][i]); return; }
    else if (e.key === 'Escape') { closeDlg(); return; }
    paint();
  }, paint);
}
const FMTS = [['General', null], ['Número', { t: 'num', d: 2 }], ['Moneda', { t: 'cur', d: 2 }], ['Porcentaje', { t: 'pct', d: 2 }], ['Fecha', { t: 'date', d: 0 }], ['Científica', { t: 'sci', d: 2 }], ['Personalizada: 0,0x', { t: 'mult', d: 1 }]];
const COLORS = [['Automático', null], ['Azul (inputs)', BLUE], ['Negro', '#000000'], ['Verde (vínculos)', '#008000'], ['Rojo', '#c00000'], ['Azul piscina', '#29b6f6']];
function formatDlg(tab0) {
  const x = cell(act.r, act.c) || {};
  let tab = tab0 || 0, i = Math.max(0, FMTS.findIndex(f => f[1] && x.nf && f[1].t === x.nf.t)), d = x.nf ? x.nf.d || 0 : 2, ci = 0;
  const paint = () => {
    const prev = typeof val(act.r, act.c) === 'number' ? fmtNum(val(act.r, act.c), FMTS[i][1] ? { t: FMTS[i][1].t, d } : null) : '';
    dlgEl.querySelector('.dlg').innerHTML = `<h3>Formato de celdas</h3><div class="dtabs"><span class="${tab === 0 ? 'on' : ''}">Número</span><span class="${tab === 1 ? 'on' : ''}">Fuente</span></div>` +
      (tab === 0 ? `<div class="dcols"><ul class="dl">${FMTS.map((f, j) => `<li class="${j === i ? 'on' : ''}">${esc(f[0])}</li>`).join('')}</ul><div class="dside"><p>Muestra: <b>${esc(prev || '—')}</b></p>${FMTS[i][1] && FMTS[i][1].t !== 'date' ? `<p>Posiciones decimales: <b class="dec">◀ ${d} ▶</b></p>` : ''}</div></div>`
        : `<p class="dsub">Color</p><ul class="dl">${COLORS.map((f, j) => `<li class="${j === ci ? 'on' : ''}"><i class="sw" style="background:${f[1] || '#000'}"></i>${esc(f[0])}</li>`).join('')}</ul>`) +
      `<p class="dk">Tab cambia de pestaña · ↑↓ elegir · ←→ decimales · Enter aceptar · Esc cancelar</p>`;
  };
  openDlg('', e => {
    if (e.key === 'Tab') tab = 1 - tab;
    else if (e.key === 'ArrowDown') { if (tab) ci = (ci + 1) % COLORS.length; else { i = (i + 1) % FMTS.length; d = FMTS[i][1] ? FMTS[i][1].d : 0; } }
    else if (e.key === 'ArrowUp') { if (tab) ci = (ci - 1 + COLORS.length) % COLORS.length; else { i = (i - 1 + FMTS.length) % FMTS.length; d = FMTS[i][1] ? FMTS[i][1].d : 0; } }
    else if (e.key === 'ArrowRight' && !tab) d = Math.min(10, d + 1); else if (e.key === 'ArrowLeft' && !tab) d = Math.max(0, d - 1);
    else if (e.key === 'Escape') { closeDlg(); return; }
    else if (e.key === 'Enter') {
      closeDlg();
      if (tab === 0) setNF(FMTS[i][1] ? { t: FMTS[i][1].t, d } : null, 'formatCells');
      else fmtSel(y => { if (COLORS[ci][1]) y.color = COLORS[ci][1]; else delete y.color; }, 'fontColor', { color: COLORS[ci][1], via: 'dialog' });
      return;
    }
    paint();
  }, paint);
}
function colorPalette(prop) {
  let ci = 1; const name = prop === 'color' ? 'Color de fuente' : 'Color de relleno';
  const list = prop === 'color' ? COLORS : [['Sin relleno', null], ['Amarillo', '#fff2a8'], ['Gris', '#e7e6e6'], ['Verde claro', '#e2efda']];
  const paint = () => { dlgEl.querySelector('.dlg').innerHTML = `<h3>${name}</h3><div class="pal">${list.map((f, j) => `<span class="${j === ci ? 'on' : ''}"><i class="sw" style="background:${f[1] || '#fff'}"></i>${esc(f[0])}</span>`).join('')}</div><p class="dk">←→ elegir · Enter aplicar · Esc cancelar</p>`; };
  openDlg('', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') ci = (ci + 1) % list.length; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ci = (ci - 1 + list.length) % list.length;
    else if (e.key === 'Escape') { closeDlg(); return; }
    else if (e.key === 'Enter') { closeDlg(); fmtSel(y => { if (list[ci][1]) y[prop] = list[ci][1]; else delete y[prop]; }, prop === 'color' ? 'fontColor' : 'fillColor', { color: list[ci][1], via: 'keytip' }); return; }
    paint();
  }, paint);
}
const FUNCS = [['SUMA', 'Suma todos los números de un rango.'], ['PROMEDIO', 'Media aritmética.'], ['MEDIANA', 'Valor central de un conjunto de números.'], ['MAX', 'Valor máximo.'], ['MIN', 'Valor mínimo.'], ['CONTAR', 'Cuenta las celdas con números.'], ['REDONDEAR', 'Redondea a n decimales.'], ['SI', 'Devuelve un valor u otro según una condición.']];
function insertFnDlg() {
  let i = 0; const inEdit = !!ed;
  const paint = () => { dlgEl.querySelector('.dlg').innerHTML = `<h3>Insertar función</h3><p class="dsub">Seleccionar una función:</p><ul class="dl">${FUNCS.map((f, j) => `<li class="${j === i ? 'on' : ''}">${f[0]}</li>`).join('')}</ul><p class="dhelp"><b>${FUNCS[i][0]}</b>: ${esc(FUNCS[i][1])}</p><p class="dk">↑↓ o letra inicial · Enter insertar · Esc cancelar</p>`; };
  openDlg('', e => {
    if (e.key === 'ArrowDown') i = (i + 1) % FUNCS.length; else if (e.key === 'ArrowUp') i = (i - 1 + FUNCS.length) % FUNCS.length;
    else if (e.key === 'Escape') { closeDlg(); if (inEdit) G.xl_ed.focus(); return; }
    else if (e.key === 'Enter') {
      closeDlg(); const f = FUNCS[i][0];
      if (inEdit) { const el = G.xl_ed; const t = el.value; el.value = (t || '=') + (t === '' ? '' : '') + f + '('; if (!/^=/.test(el.value)) el.value = '=' + el.value; el.focus(); el.setSelectionRange(el.value.length, el.value.length); ed.pStart = null; syncEd(); }
      else startEdit('enter', '=' + f + '(');
      A_('insertFn', { fn: f }); return;
    } else if (e.key.length === 1) { const j = FUNCS.findIndex((f, k) => k > i && f[0][0] === e.key.toUpperCase()); const j2 = FUNCS.findIndex(f => f[0][0] === e.key.toUpperCase()); if (j >= 0) i = j; else if (j2 >= 0) i = j2; }
    paint();
  }, paint);
}

/* ================= KeyTips (Alt) ================= */
const KT_CMDS = {
  decInc: () => decimals(1), decDec: () => decimals(-1), bold: () => toggle('b', 'bold'), italic: () => toggle('i', 'italic'), underline: () => toggle('u', 'underline'),
  fontColor: () => colorPalette('color'), fillColor: () => colorPalette('fill'), formatCells: () => formatDlg(0),
  borderOutside: () => outline(true), borderNone: () => outline(false), pct: () => setNF({ t: 'pct', d: 0 }, 'pctFmt'), thousands: () => setNF({ t: 'num', d: 2 }, 'numFmt'),
  alignL: () => fmtSel(x => { x.al = 'l'; }, 'align'), alignC: () => fmtSel(x => { x.al = 'c'; }, 'align'), alignR: () => fmtSel(x => { x.al = 'r'; }, 'align'),
  insertRow: () => { anc = { r: rng()[0], c: 0 }; end = { r: rng()[2], c: COLS - 1 }; insertDel(true); }, deleteRow: () => { anc = { r: rng()[0], c: 0 }; end = { r: rng()[2], c: COLS - 1 }; insertDel(false); },
  insertCol: () => { anc = { r: 0, c: rng()[1] }; end = { r: ROWS - 1, c: rng()[3] }; insertDel(true); }, deleteCol: () => { anc = { r: 0, c: rng()[1] }; end = { r: ROWS - 1, c: rng()[3] }; insertDel(false); },
  autosum: () => autosum(), copy: () => doCopy(false), cut: () => doCopy(true), paste: () => doPaste(), pasteValues: () => doPaste('values'),
  hideCol: () => hide('c', true), autofit: () => { fmtSel((x, r, c) => {}, 'autofit'); },
};
function startKT(tab) { kt = { tab: tab || null, buf: '' }; renderRibbon(); hooks.key({ combo: ['Alt'], kt: true }); if (tab) A_('keytipTab', { tab }); }
function endKT() { kt = null; renderRibbon(); }
function keytipKey(e) {
  e.preventDefault();
  if (e.key === 'Alt') { if (!e.repeat) { endKT(); altClean = false; } return; }
  if (['Shift', 'Control', 'Meta', 'AltGraph'].includes(e.key)) return;
  if (e.key === 'Escape') { if (kt.buf) kt.buf = ''; else if (kt.tab) kt.tab = null; else return endKT(); renderRibbon(); return; }
  if (e.key.length !== 1) { endKT(); return; }
  const T = window.KEYTIPS; const ch = e.key.toUpperCase();
  hooks.key({ combo: [ch], kt: true });
  if (!kt.tab) {
    if (T.tabs[ch]) { if (ch === 'O') { kt.tab = 'O'; renderRibbon(); A_('keytipTab', { tab: 'O' }); return; } endKT(); hooks.toast && hooks.toast(`Pestaña ${T.tabs[ch]}: en este simulador solo funciona Inicio (Alt, O).`); return; }
    endKT(); hooks.toast && hooks.toast('Esa letra no abre ninguna pestaña. Inicio es la O.'); return;
  }
  kt.buf += ch; const seqs = T[kt.tab] || {};
  const hit = seqs[kt.buf];
  if (hit) { const seq = 'Alt,' + kt.tab + ',' + kt.buf.split('').join(','); endKT(); const fn = KT_CMDS[hit.cmd]; if (fn) { fn(); A_('keytip', { seq, cmd: hit.cmd }); } return; }
  if (Object.keys(seqs).some(s => s.startsWith(kt.buf))) { renderRibbon(); return; }
  const bad = kt.buf; endKT(); hooks.toast && hooks.toast(`Alt, O, ${bad.split('').join(', ')} no hace nada en la cinta de Inicio.`);
}

/* ================= teclado ================= */
const ctrlOf = e => (e.ctrlKey || e.metaKey) && !(e.getModifierState && e.getModifierState('AltGraph'));
const KEYN = { ArrowDown: '↓', ArrowUp: '↑', ArrowLeft: '←', ArrowRight: '→', ' ': 'Espacio', Enter: 'Enter', Escape: 'Esc', Delete: 'Supr', Backspace: 'Retroceso', PageDown: 'AvPág', PageUp: 'RePág', Home: 'Inicio', End: 'Fin', Tab: 'Tab' };
function comboOf(e) {
  if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph'].includes(e.key)) return null;
  const c = ctrlOf(e), special = e.key.length > 1 || e.key === ' ';
  if (!c && !e.altKey && !special) return null;
  const p = []; if (c) p.push('Ctrl'); if (e.altKey && !(e.getModifierState && e.getModifierState('AltGraph'))) p.push('Alt'); if (e.shiftKey) p.push('Mayús');
  let k = KEYN[e.key] || (/^Digit\d$/.test(e.code) && (c || e.altKey) ? e.code.slice(5) : e.key.length === 1 ? e.key.toUpperCase() : e.key);
  if (e.shiftKey && /^Digit7$/.test(e.code) && c) k = '&';
  p.push(k); return p;
}
function focusSink() { const s = document.getElementById('xl-sink'); if (s) s.focus({ preventScroll: true }); }

function onKeyDown(e) {
  if (!wb || XL.paused) return;
  if (e.isComposing) return;
  const combo = comboOf(e); if (combo && !kt) hooks.key({ combo });
  if (modal) { const handled = modal.key(e); if (handled !== false) e.preventDefault(); if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'Tab' || e.key.startsWith('Arrow')) e.preventDefault(); return; }
  if (hooks.intercept && hooks.intercept(e) === false) { e.preventDefault(); return; }
  if (kt) return keytipKey(e);
  if (e.key === 'Alt') { altClean = true; e.preventDefault(); return; }
  altClean = false;
  if (ed) return editKey(e);
  readyKey(e);
}
function onKeyUp(e) {
  if (!wb || XL.paused) return;
  if (e.key === 'Alt') { e.preventDefault(); if (altClean && !ed && !modal) startKT(); altClean = false; }
}
function editKey(e) {
  const k = e.key, C = ctrlOf(e), S = e.shiftKey, Al = e.altKey && !(e.getModifierState && e.getModifierState('AltGraph'));
  const stop = () => e.preventDefault();
  const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  if (k === 'Enter') { stop(); if (Al) return; if (C) return commit(0, 0, true); return commit(S ? -1 : 1, 0); }
  if (k === 'Tab') { stop(); return commit(0, S ? -1 : 1); }
  if (k === 'Escape') { stop(); endEdit(); render(); A_('cancelEdit'); return; }
  if (k === 'F2') { stop(); ed.mode = ed.mode === 'edit' ? 'enter' : 'edit'; ed.pStart = null; G.ov_pt.hidden = true; renderStatus(); return; }
  if (k === 'F4') { stop(); return cycleF4(); }
  if (k === 'F3' && S) { stop(); return insertFnDlg(); }
  if (k === 'F1') { stop(); hooks.f1 && hooks.f1(S); return; }
  if (dirs[k] && !Al) {
    if (pointable()) { stop(); return pointMove(dirs[k][0], dirs[k][1], C, S); }
    if (ed.mode === 'enter') { stop(); const [dr, dc] = dirs[k]; commit(0, 0); if (C) move(dr, dc, true, false); else moveIn(dr, dc); return; }
    return; // Modificar: el cursor de texto se mueve de forma nativa
  }
  if (C && !Al && ['z', 'y', 'c', 'v', 'x', 'a'].includes(k.toLowerCase())) return; // edición de texto nativa
  if (C && !Al && k.toLowerCase() !== 'arrowleft') { stop(); } // evitar atajos del navegador mientras se edita
}
function readyKey(e) {
  const k = e.key, C = ctrlOf(e), S = e.shiftKey, code = e.code;
  const AG = e.getModifierState && e.getModifierState('AltGraph');
  const Al = e.altKey && !AG;
  const L = k.length === 1 ? k.toLowerCase() : '';
  const stop = () => { e.preventDefault(); e.stopPropagation(); };
  const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  if (dirs[k] && Al && S && !C) { stop(); hooks.toast && hooks.toast('Agrupar (Alt+Mayús+→) no está en este simulador. Usa Ctrl+0 para ocultar.'); return; }
  if (dirs[k] && !Al) { stop(); return move(dirs[k][0], dirs[k][1], C, S); }
  if (k === 'Tab') { stop(); return moveIn(0, S ? -1 : 1); }
  if (k === 'Enter') { stop(); if (clip && !S) { doPaste(); clip = null; render(); return; } return moveIn(S ? -1 : 1, 0); }
  if (k === 'Home') { stop(); if (C) return go(0, 0, S, S ? 'ctrlShiftHome' : 'ctrlHome'); return go(S ? end.r : act.r, 0, S, 'home'); }
  if (k === 'End' && C) { stop(); const u = lastUsed(); return go(u.r, u.c, S, S ? 'ctrlShiftEnd' : 'ctrlEnd'); }
  if ((k === 'PageDown' || k === 'PageUp') && C) { stop(); return switchSheet(k === 'PageDown' ? 1 : -1); }
  if (k === 'PageDown' || k === 'PageUp') { stop(); const n = Math.max(1, Math.floor(G.xl_sheet.clientHeight / RH) - 2); const from = S ? end : act; return go(from.r + (k === 'PageDown' ? n : -n), from.c, S, 'page'); }
  if (k === 'F1') { stop(); hooks.f1 && hooks.f1(S); return; }
  if (k === 'F2') { stop(); return startEdit('edit', raw(act.r, act.c), true); }
  if (k === 'F3' && S) { stop(); return insertFnDlg(); }
  if (k === 'F5' || (C && !S && L === 'i')) { stop(); return gotoDlg(); }
  if (k === 'F11' && S) { stop(); return newSheet(); }
  if (k === 'F10' && !S) { stop(); return startKT(); }
  if (k === 'F4') { stop(); hooks.toast && hooks.toast('F4 en modo Listo repite la última acción; en este simulador úsalo dentro de una fórmula para fijar referencias ($).'); return; }
  if (k === 'Delete') { stop(); return clearSel(); }
  if (k === 'Backspace') { stop(); if (C) { reveal(act.r, act.c); return; } snap(); cellW(act.r, act.c).v = ''; return startEdit('enter', ''); }
  if (k === 'Escape') { stop(); clip = null; render(); return; }
  if (k === ' ' && C && S) { stop(); anc = { r: 0, c: 0 }; end = { r: ROWS - 1, c: COLS - 1 }; render(); return A_('selAll'); }
  if (k === ' ' && C) { stop(); const [, c1, , c2] = rng(); anc = { r: 0, c: c1 }; end = { r: ROWS - 1, c: c2 }; render(); return A_('selCol', { c1, c2 }); }
  if (k === ' ' && S) { stop(); const [r1, , r2] = rng(); anc = { r: r1, c: 0 }; end = { r: r2, c: COLS - 1 }; render(); return A_('selRow', { r1, r2 }); }
  if (e.ctrlKey && e.altKey && !S && (L === 'v' || code === 'KeyV')) { stop(); return pasteSpecialDlg(); }
  if (e.ctrlKey && e.altKey && (k === 'PageDown' || k === 'PageUp')) { stop(); return switchSheet(k === 'PageDown' ? 1 : -1); }
  if (Al && !C && (k === '=' || code === 'Equal' || (S && code === 'Digit0'))) { stop(); return autosum(); }
  if (Al && !C && !S && L) { stop(); startKT(); return keytipKey(e); } // Alt mantenido + letra = secuencia

  if (e.ctrlKey && (k === '[' || code === 'BracketLeft') && !S) { stop(); return precedents(); }
  if (C) {
    // formatos por tecla física
    if (S && code === 'Digit1') { stop(); return setNF({ t: 'num', d: 2 }, 'numFmt'); }
    if (S && code === 'Digit2') { stop(); return setNF({ t: 'time', d: 0 }, 'timeFmt'); }
    if (S && code === 'Digit3') { stop(); return setNF({ t: 'date', d: 0 }, 'dateFmt'); }
    if (S && code === 'Digit4') { stop(); return setNF({ t: 'cur', d: 2 }, 'curFmt'); }
    if (S && code === 'Digit5') { stop(); return setNF({ t: 'pct', d: 0 }, 'pctFmt'); }
    if (S && (k === '&' || code === 'Digit7')) { stop(); return outline(true); }
    if (S && code === 'Digit6') { stop(); return setNF({ t: 'sci', d: 2 }, 'sciFmt'); }
    if (S && (code === 'Backquote' || k === '~')) { stop(); return setNF(null, 'generalFmt'); }
    if (S && k === '_') { stop(); return outline(false); }
    if (S && code === 'Digit9') { stop(); return hide('r', false); }
    if (S && code === 'Digit0') { stop(); return hide('c', false); }
    if (k === '+' || code === 'NumpadAdd' || (S && code === 'Equal')) { stop(); return insertDel(true); }
    if (!S && (k === '-' || code === 'NumpadSubtract' || code === 'Minus')) { stop(); return insertDel(false); }
    if (k === ';' || (S && code === 'Comma' && k !== '<')) { stop(); snap(); const n = new Date(); cellW(act.r, act.c).v = String(Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(1899, 11, 30)) / 864e5)); cellW(act.r, act.c).nf = { t: 'date' }; render(); return A_('today'); }
    if (k === '[' || (code === 'BracketLeft' && !S)) { stop(); return precedents(); }
    if (!S && (code === 'Backquote' || k === '`' || k === 'º')) { stop(); showF = !showF; render(); return A_('showFormulas', { on: showF }); }
    if (!S && code === 'Digit1') { stop(); return formatDlg(0); }
    if (!S && code === 'Digit2') { stop(); return toggle('b', 'bold'); }
    if (!S && code === 'Digit3') { stop(); return toggle('i', 'italic'); }
    if (!S && code === 'Digit4') { stop(); return toggle('u', 'underline'); }
    if (!S && code === 'Digit5') { stop(); return toggle('st', 'strike'); }
    if (!S && code === 'Digit9') { stop(); return hide('r', true); }
    if (!S && code === 'Digit0') { stop(); return hide('c', true); }
    switch (S ? '' : L) {
      case 'n': stop(); return toggle('b', 'bold');
      case 'k': stop(); return toggle('i', 'italic');
      case 's': stop(); return toggle('u', 'underline');
      case 'e': { stop(); const [r1, c1, r2, c2] = rng(); const g = region(act.r, act.c); const isReg = g[0] === r1 && g[1] === c1 && g[2] === r2 && g[3] === c2; if (!filled(act.r, act.c) && g[0] === g[2] && g[1] === g[3] || isReg) { anc = { r: 0, c: 0 }; end = { r: ROWS - 1, c: COLS - 1 }; render(); return A_('selAll', { region: false }); } anc = { r: g[0], c: g[1] }; end = { r: g[2], c: g[3] }; render(); return A_('selAll', { region: true, range: rngName() }); }
      case 'j': stop(); return fill('down');
      case 'd': stop(); return fill('right');
      case 'g': stop(); A_('save'); hooks.save && hooks.save(); return;
      case 'b': stop(); return findDlg(false);
      case 'l': stop(); return findDlg(true);
      case 'c': stop(); return doCopy(false);
      case 'x': stop(); return doCopy(true);
      case 'v': stop(); return doPaste();
      case 'z': stop(); if (!undoS.length) { hooks.toast && hooks.toast('No hay nada que deshacer.'); return; } redoS.push(JSON.stringify({ wb, act, anc, end })); restore(undoS.pop()); render(); return A_('undo');
      case 'y': stop(); if (!redoS.length) return; undoS.push(JSON.stringify({ wb, act, anc, end })); restore(redoS.pop()); render(); return A_('redo');
      case 'a': stop(); hooks.toast && hooks.toast('En Excel en español Ctrl+A es «Abrir». Para seleccionar todo: Ctrl+E.'); return A_('wrongCtrlA');
      case 'p': stop(); hooks.toast && hooks.toast('Imprimir no está en el simulador. Nadie imprime los comps… salvo el MD.'); return;
      case 'u': stop(); hooks.toast && hooks.toast('Ctrl+U abre un libro nuevo. Hoy no: céntrate en este.'); return;
      case 'f': stop(); hooks.toast && hooks.toast('Ctrl+F es el atajo inglés. En Excel en español, buscar es Ctrl+B.'); return;
      case 'h': stop(); hooks.toast && hooks.toast('Ctrl+H es el atajo inglés. En español, reemplazar es Ctrl+L.'); return;
      case 'r': stop(); hooks.toast && hooks.toast('Ctrl+R es el atajo inglés. En Excel en español, rellenar a la derecha es Ctrl+D.'); return;
    }
    stop(); return;
  }
  if (k.length === 1 && (!Al || AG) && !e.metaKey) { stop(); return startEdit('enter', k); }
}

/* ================= API ================= */
function load(spec) {
  wb = { file: spec.file || 'Libro1.xlsx', si: 0, sheets: spec.sheets.map(s => buildSheet(s)) };
  undoS = []; redoS = []; clip = null; ed = null; showF = false; kt = null; closeDlg();
  G.xl_ed.style.display = 'none';
  const g = PRG(spec.select || 'A1'); setAct(g.r1, g.c1); end = { r: g.r2, c: g.c2 };
  renderRibbon(); render(); G.xl_sheet.scrollTop = 0; G.xl_sheet.scrollLeft = 0; focusSink();
}
function buildSheet(s) {
  const out = { name: s.name || 'Hoja1', cells: {}, colW: Array(COLS).fill(80), hc: {}, hr: {} };
  if (s.colW) Object.entries(s.colW).forEach(([L, w]) => out.colW[CI(L)] = w);
  Object.entries(s.cells || {}).forEach(([ref, v]) => { const p = PR(ref); const x = typeof v === 'object' ? Object.assign({}, v) : { v: String(v) }; x.v = x.v == null ? '' : String(x.v); out.cells[K(p.r, p.c)] = x; });
  (s.hideCols || []).forEach(L => out.hc[CI(L)] = 1);
  return out;
}
const XL = window.XL = {
  ROWS, COLS, mount, load, render, hooks, fmtNum, pnum, PR, PRG, AD, CL, CI,
  paused: false,
  onKeyDown, onKeyUp,
  get wb() { return wb; },
  sheetName: () => sh().name,
  sheetIndex: () => wb.si,
  findSheet: n => wb.sheets.find(s => s.name === n),
  val(ref, sheetName) { cache = {}; const p = PR(ref); const s = sheetName ? wb.sheets.find(x => x.name === sheetName) : sh(); if (!s) return null; return val(p.r, p.c, s); },
  raw(ref, sheetName) { const p = PR(ref); const s = sheetName ? wb.sheets.find(x => x.name === sheetName) : sh(); const x = s && s.cells[K(p.r, p.c)]; return x && x.v ? x.v : ''; },
  cell(ref, sheetName) { const p = PR(ref); const s = sheetName ? wb.sheets.find(x => x.name === sheetName) : sh(); return (s && s.cells[K(p.r, p.c)]) || {}; },
  allCells(sheetName) { const s = sheetName ? wb.sheets.find(x => x.name === sheetName) : sh(); return s ? Object.values(s.cells) : []; },
  hiddenCol: L => !!sh().hc[CI(L)],
  active: () => AD(act.r, act.c),
  selection: () => rngName(),
  selRect: () => rng(),
  showFormulas: () => showF,
  editing: () => !!ed,
  set(ref, v, props, sheetName) { const p = PR(ref); const s = sheetName ? wb.sheets.find(x => x.name === sheetName) : sh(); const x = s.cells[K(p.r, p.c)] || (s.cells[K(p.r, p.c)] = { v: '' }); x.v = String(v); if (props) Object.assign(x, props); },
  snap, refresh: () => { render(); },
  fillSheet(name, cells) { const s = wb.sheets.find(x => x.name === name) || sh(); Object.entries(cells).forEach(([ref, v]) => { const p = PR(ref); const x = typeof v === 'object' ? Object.assign({}, v) : { v: String(v) }; x.v = x.v == null ? '' : String(x.v); s.cells[K(p.r, p.c)] = x; }); },
  setColW(name, map) { const s = wb.sheets.find(x => x.name === name) || sh(); Object.entries(map).forEach(([L, w]) => s.colW[CI(L)] = w); },
  renameSheet(oldN, newN) { const s = wb.sheets.find(x => x.name === oldN); if (s) s.name = newN; render(); },
  closeDialogs() { closeDlg(); endKT(); if (ed) endEdit(); },
  focus: focusSink,
};
})();
