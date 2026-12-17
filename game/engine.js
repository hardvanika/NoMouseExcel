/* NO MOUSE: IB Analyst — motor de hoja de cálculo (Excel para Windows en español).
   Atajos españoles: Ctrl+N/Ctrl+2 negrita, Ctrl+K/3 cursiva, Ctrl+S/4 subrayado, Ctrl+J rellenar abajo,
   Ctrl+D rellenar a la derecha, Ctrl+E seleccionar todo, Ctrl+G guardar, Ctrl+I/F5 ir a, Ctrl+B buscar,
   Ctrl+L reemplazar, Alt,O = pestaña Inicio. Fórmulas con ; como separador y coma decimal.
   Las combinaciones con Ctrl/Mayús se leen por tecla física (event.code) para que funcionen igual
   con teclado español o inglés. */
(function () {
'use strict';
let ROWS = 40, COLS = 14; const RH = 22, HW = 40;
const CL = n => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - 1 - m) / 26; } return s; };
const CI = s => { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const AD = (r, c) => CL(c) + (r + 1);
const PR = s => { const m = /^\$?([A-Z]{1,3})\$?(\d+)$/.exec(String(s).toUpperCase().trim()); return m ? { r: +m[2] - 1, c: CI(m[1]) } : null; };
const PRG = s => { const [a, b] = String(s).toUpperCase().replace(/\s/g, '').split(':'); const p = PR(a), q = b ? PR(b) : p; if (!p || !q) return null; return { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) }; };
const inb = (r, c) => r >= 0 && c >= 0 && r < ROWS && c < COLS;
const K = (r, c) => r + ',' + c;
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const clone = o => JSON.parse(JSON.stringify(o));
const ERR = { div: '#¡DIV/0!', ref: '#¡REF!', val: '#¡VALOR!', name: '#¿NOMBRE?', num: '#¡NUM!', na: '#N/D' };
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
  else if (x.tbl) { if (depth > 30) v = { e: ERR.ref }; else { try { v = tableVal(r, c, s, x); } catch (err) { v = isErr(err) ? err : { e: ERR.val }; } } }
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
const ALIAS = { SUM: 'SUMA', AVERAGE: 'PROMEDIO', MEDIAN: 'MEDIANA', COUNT: 'CONTAR', ROUND: 'REDONDEAR', IF: 'SI', SUMIF: 'SUMAR.SI', COUNTIF: 'CONTAR.SI', COUNTA: 'CONTARA', COUNTBLANK: 'CONTAR.BLANCO', XLOOKUP: 'BUSCARX', PMT: 'PAGO', IPMT: 'PAGOINT', PPMT: 'PAGOPRIN', LEFT: 'IZQUIERDA', RIGHT: 'DERECHA', MID: 'EXTRAE', UPPER: 'MAYUSC', LOWER: 'MINUSC', LEN: 'LARGO', TRIM: 'ESPACIOS', AND: 'Y', OR: 'O', FV: 'VF', PV: 'VA', NPV: 'VNA', IRR: 'TIR' };
/* funciones del temario MO-230 (Excel for Business Finance): reciben los argumentos sin aplanar.
   Un rango llega como { range: números, all: todos los valores en orden fila a fila }. */
const ALL = a => a && a.range ? a.all : [a];
const S1 = a => { if (a && a.range) { if (a.all.length !== 1) throw { e: ERR.val }; return a.all[0]; } return a; };
function crit(c) { // criterio de SUMAR.SI / CONTAR.SI: 5, ">100", "<>0", "Madrid", "Ma*"
  if (typeof c === 'number') return v => typeof v === 'number' && v === c;
  const m = String(c).match(/^(<=|>=|<>|<|>|=)?(.*)$/); const op = m[1] || '=', rhs = m[2]; const p = pnum(rhs);
  if (p) { const n = p.n; return v => { if (typeof v !== 'number') return op === '<>'; return op === '=' ? v === n : op === '<>' ? v !== n : op === '<' ? v < n : op === '>' ? v > n : op === '<=' ? v <= n : v >= n; }; }
  const rx = new RegExp('^' + rhs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
  return v => { const t = TX(v); return op === '<>' ? !rx.test(t) : op === '=' ? rx.test(t) : false; };
}
function pmt(r, n, pv, fv, t) { fv = fv || 0; t = t || 0; if (r === 0) return -(pv + fv) / n; const q = Math.pow(1 + r, n); return -(r * (pv * q + fv)) / ((1 + r * t) * (q - 1)); }
function ipmt(r, per, n, pv, fv, t) { // interés del periodo per (pagos a final de periodo)
  const p = pmt(r, n, pv, fv, t); let bal = pv; for (let i = 1; i < per; i++) bal = bal * (1 + r) + p; return -bal * r;
}
const XF = {
  'SUMAR.SI': a => { const rg = ALL(a[0]), f = crit(S1(a[1])), sm = a[2] ? ALL(a[2]) : rg; let s = 0; rg.forEach((v, i) => { if (f(v) && typeof sm[i] === 'number') s += sm[i]; }); return s; },
  'CONTAR.SI': a => ALL(a[0]).filter(crit(S1(a[1]))).length,
  'CONTARA': a => a.reduce((n, x) => n + ALL(x).filter(v => v !== null && v !== '').length, 0),
  'CONTAR.BLANCO': a => ALL(a[0]).filter(v => v === null || v === '').length,
  'BUSCARX': a => { const k = S1(a[0]), look = ALL(a[1]), ret = ALL(a[2]); const i = look.findIndex(v => typeof k === 'number' ? v === k : TX(v).toLowerCase() === TX(k).toLowerCase()); if (i < 0) { if (a.length > 3) return S1(a[3]); throw { e: ERR.na }; } const v = ret[i]; return v === null ? 0 : v; },
  'PAGO': a => pmt(N(S1(a[0])), N(S1(a[1])), N(S1(a[2])), a[3] != null ? N(S1(a[3])) : 0, a[4] != null ? N(S1(a[4])) : 0),
  'PAGOINT': a => ipmt(N(S1(a[0])), N(S1(a[1])), N(S1(a[2])), N(S1(a[3])), a[4] != null ? N(S1(a[4])) : 0, 0),
  'PAGOPRIN': a => { const r = N(S1(a[0])), per = N(S1(a[1])), n = N(S1(a[2])), pv = N(S1(a[3])), fv = a[4] != null ? N(S1(a[4])) : 0; return pmt(r, n, pv, fv, 0) - ipmt(r, per, n, pv, fv, 0); },
  'VF': a => { const r = N(S1(a[0])), n = N(S1(a[1])), p = a[2] != null ? N(S1(a[2])) : 0, pv = a[3] != null ? N(S1(a[3])) : 0; if (r === 0) return -(pv + p * n); const q = Math.pow(1 + r, n); return -(pv * q + p * (q - 1) / r); },
  'VA': a => { const r = N(S1(a[0])), n = N(S1(a[1])), p = a[2] != null ? N(S1(a[2])) : 0, fv = a[3] != null ? N(S1(a[3])) : 0; if (r === 0) return -(fv + p * n); const q = Math.pow(1 + r, n); return -(fv / q + p * (1 - 1 / q) / r); },
  'NPER': a => { const r = N(S1(a[0])), p = N(S1(a[1])), pv = N(S1(a[2])), fv = a[3] != null ? N(S1(a[3])) : 0; if (r === 0) return -(pv + fv) / p; const x = (p - fv * r) / (p + pv * r); if (x <= 0) throw { e: ERR.num }; return Math.log(x) / Math.log(1 + r); },
  'VNA': a => { const r = N(S1(a[0])); let s = 0, i = 0; a.slice(1).forEach(x => (x && x.range ? x.range : [N(x)]).forEach(v => { i++; s += v / Math.pow(1 + r, i); })); return s; },
  'TIR': a => { const f = a[0] && a[0].range ? a[0].range : [N(a[0])]; const npv = r => f.reduce((s, x, i) => s + x / Math.pow(1 + r, i), 0); let lo = -0.99, hi = 10; if (npv(lo) * npv(hi) > 0) throw { e: ERR.num }; for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (npv(lo) * npv(m) <= 0) hi = m; else lo = m; } return (lo + hi) / 2; },
  'ABS': a => Math.abs(N(S1(a[0]))),
  'SLN': a => { const n = N(S1(a[2])); if (n === 0) throw { e: ERR.div }; return (N(S1(a[0])) - N(S1(a[1]))) / n; },
  'IZQUIERDA': a => TX(S1(a[0])).slice(0, a[1] != null ? N(S1(a[1])) : 1),
  'DERECHA': a => { const t = TX(S1(a[0])), n = a[1] != null ? N(S1(a[1])) : 1; return n <= 0 ? '' : t.slice(-n); },
  'EXTRAE': a => { const t = TX(S1(a[0])), i = N(S1(a[1])), n = N(S1(a[2])); if (i < 1) throw { e: ERR.val }; return t.substr(i - 1, n); },
  'MAYUSC': a => TX(S1(a[0])).toUpperCase(),
  'MINUSC': a => TX(S1(a[0])).toLowerCase(),
  'LARGO': a => TX(S1(a[0])).length,
  'ESPACIOS': a => TX(S1(a[0])).replace(/ +/g, ' ').trim(),
  'Y': a => a.every(x => ALL(x).every(v => v === null || !!(typeof v === 'boolean' ? v : N(v)))),
  'O': a => a.some(x => ALL(x).some(v => v !== null && !!(typeof v === 'boolean' ? v : N(v)))),
};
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
      const all = [];
      for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const v = val(r, c, s, depth); if (isErr(v)) throw v; all.push(v); if (typeof v === 'number') out.push(v); }
      return { range: out, all };
    }
    return cmp();
  }
  function call(name, args) {
    if (name === 'SI') { const c = args[0]; return (c && c.range ? c.range.length : N(c)) ? (args[1] ?? true) : (args[2] ?? false); }
    if (name === 'REDONDEAR') { const d = N(args[1] || 0), f = Math.pow(10, d); return Math.round(N(args[0]) * f) / f; }
    if (XF[name]) return XF[name](args);
    const f = FN[name]; if (!f) throw { e: ERR.name };
    return f(args.map(a => a && a.range ? a.range : [N(a)]));
  }
  const out = cmp(); if (p < toks.length) throw { e: ERR.name };
  return out;
}

/* ================= rejilla visible ================= */
const hidC = c => !!sh().hc[c], hidR = r => !!sh().hr[r] || !!(sh().fh && sh().fh[r]);
const rowH = r => hidR(r) ? 0 : (sh().rh && sh().rh[r]) || RH;
function syncDims() { ROWS = sh().rows || 40; COLS = sh().cols || 14; }
const colW = c => hidC(c) ? 0 : sh().colW[c] || 80;
function xOf(c) { let x = HW; for (let i = 0; i < c; i++) x += colW(i); return x; }
function yOf(r) { let y = RH; for (let i = 0; i < r; i++) y += rowH(i); return y; }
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
      <div class="ov sel" id="ov-sel"><i></i></div><div class="ov ants" id="ov-ants" hidden></div><div class="ov pt" id="ov-pt" hidden></div><div class="ov prc" id="ov-prc" hidden></div><div class="ov pa" id="ov-pa" hidden></div><div id="ov-x"></div>
      <textarea id="xl-ed" rows="1" wrap="off" autocomplete="off" spellcheck="false" tabindex="-1"></textarea></div></div>
    <div class="xl-sheets"><span class="nav">◀ ▶</span><span id="xl-stabs"></span><span class="plus">⊕</span></div>
    <div class="xl-status"><span id="xl-mode">Listo</span><span id="xl-note"></span><span id="xl-agg"></span><span class="zoom">100%</span></div>
  </div>`;
  ['xl', 'xl-file', 'xl-saved', 'xl-tabs', 'xl-ribbon', 'xl-nbox', 'xl-fv', 'xl-sheet', 'xl-gw', 'xl-grid', 'ov-sel', 'ov-ants', 'ov-pt', 'ov-prc', 'ov-pa', 'ov-x', 'xl-ed', 'xl-stabs', 'xl-mode', 'xl-note', 'xl-agg'].forEach(id => G[id.replace(/-/g, '_')] = document.getElementById(id));
  G.xl_ed.addEventListener('input', () => { if (ed) { ed.pStart = null; G.ov_pt.hidden = true; syncEd(); } });
  G.xl_sheet.addEventListener('wheel', e => { e.preventDefault(); hooks.mouse(e); }, { passive: false });
}

/* ---------- cinta con KeyTips (datos en keytips.js) ---------- */
let ribTab = 'O';
function ribbonOf(tab) { return ((window.KEYTIPS || {}).ribbon || {})[tab] || []; }
function renderRibbon() {
  const T = window.KEYTIPS || { tabs: {} };
  const tabs = Object.entries(T.tabs);
  const showTab = kt && kt.tab ? kt.tab : ribTab;
  G.xl_tabs.innerHTML = tabs.map(([k, n]) => `<span class="${k === showTab ? 'on' : ''}">${esc(n)}${kt && !kt.tab ? `<b class="kt">${k}</b>` : ''}</span>`).join('');
  const groups = ribbonOf(showTab);
  const live = kt && kt.tab === showTab && !kt.menu;
  G.xl_ribbon.innerHTML = groups.length ? groups.map(gr => `<div class="grp"><div class="btns">${gr.b.map(bt => {
    const tip = live && bt.k && bt.k.startsWith(kt.buf) ? `<b class="kt">${esc(bt.k)}</b>` : '';
    const on = kt && kt.menu && kt.menuOf === bt ? ' open' : '';
    return `<span class="rb ${bt.cls || ''}${bt.big ? ' big' : ''}${on}">${esc(bt.l)}${bt.menu ? ' ▾' : ''}${tip}</span>`;
  }).join('')}</div><div class="gl">${esc(gr.g)}</div></div>`).join('') : `<div class="grp"><div class="gl">${esc(T.tabs[showTab] || '')}: sin comandos en el simulador</div></div>`;
  const om = G.xl.querySelector('.rmenu'); if (om) om.remove();
  if (kt && kt.menu) {
    const m = document.createElement('div'); m.className = 'rmenu';
    m.innerHTML = `<p>${esc(kt.menuOf.l)}</p>` + kt.menu.map(it => `<span>${esc(typeof it.l === 'function' ? it.l() : it.l)}${it.k.startsWith(kt.buf) ? `<b class="kt">${esc(it.k)}</b>` : ''}</span>`).join('');
    G.xl.appendChild(m);
  }
}
/* ---------- pintar ---------- */
function inTable(r, c) { return (sh().tables || []).find(t => r >= t.r1 && r <= t.r2 && c >= t.c1 && c <= t.c2); }
function render() {
  cache = {};
  const s = sh(); const [r1, c1, r2, c2] = rng();
  const fz = s.fz || { r: 0, c: 0 };
  const vis = []; for (let c = 0; c < COLS; c++) if (!hidC(c)) vis.push(c);
  const visR = []; for (let r = 0; r < ROWS; r++) if (!hidR(r)) visR.push(r);
  const gc = s.gc || {}, gr = s.gr || {};
  let h = '<div class="ch corner"></div>';
  for (const c of vis) h += `<div class="ch${c >= c1 && c <= c2 ? ' hl' : ''}${r1 === 0 && r2 === ROWS - 1 && c >= c1 && c <= c2 ? ' full' : ''}${gc[c] ? ' og' : ''}${c < fz.c ? ' fzc' : ''}"${c < fz.c ? ` style="left:${xOf(c)}px"` : ''}>${CL(c)}</div>`;
  const af = s.af;
  for (const r of visR) {
    const rf = r < fz.r;
    h += `<div class="rh${r >= r1 && r <= r2 ? ' hl' : ''}${c1 === 0 && c2 === COLS - 1 && r >= r1 && r <= r2 ? ' full' : ''}${gr[r] ? ' og' : ''}${rf ? ' fzr' : ''}${s.fh && af && r > af.r && r <= af.r2 ? '' : ''}"${rf ? ` style="top:${yOf(r)}px"` : ''}>${r + 1}</div>`;
    for (let vi = 0; vi < vis.length; vi++) {
      const c = vis[vi], x = cell(r, c) || {}, d = display(r, c);
      const insel = r >= r1 && r <= r2 && c >= c1 && c <= c2 && !(r === act.r && c === act.c) && (r1 !== r2 || c1 !== c2);
      let cls = 'c', st = '';
      if (d.k === 'n' || d.k === 'e') cls += ' n';
      if (x.al) cls += ' a' + x.al;
      if (insel) cls += ' s';
      const tb = inTable(r, c);
      if (tb) { cls += r === tb.r1 ? ' th' : ((r - tb.r1) % 2 ? ' tb1' : ' tb2'); }
      if (x.b) st += 'font-weight:700;'; if (x.i) st += 'font-style:italic;';
      if (x.u || x.st) st += `text-decoration:${x.u ? 'underline ' : ''}${x.st ? 'line-through' : ''};`;
      if (x.color) st += `color:${x.color};`; if (x.fill) st += `background:${x.fill};`;
      if (x.bd) { const b = []; if (x.bd.t) b.push('inset 0 1px 0 #111'); if (x.bd.b) b.push('inset 0 -1px 0 #111'); if (x.bd.l) b.push('inset 1px 0 0 #111'); if (x.bd.r) b.push('inset -1px 0 0 #111'); if (b.length) st += `box-shadow:${b.join(',')};`; }
      if (rf || c < fz.c) { cls += ' fz'; if (rf) st += `top:${yOf(r)}px;`; if (c < fz.c) st += `left:${xOf(c)}px;`; if (rf && c < fz.c) cls += ' fzx'; if (r === fz.r - 1) cls += ' fzb'; if (c === fz.c - 1) cls += ' fzl'; }
      let t = d.t;
      const ml = typeof t === 'string' && t.includes('\n');
      if (ml) cls += ' ml';
      if (!ml && d.k === 'n' && t.length * 7.2 > colW(c) - 6) {
        const v = val(r, c), maxc = Math.floor((colW(c) - 6) / 7.2);
        if ((!x.nf || !x.nf.t) && typeof v === 'number') for (let p = 9; p >= 1; p--) { const s2 = String(+v.toPrecision(p)).replace('.', ','); if (s2.length <= maxc && !/e/i.test(s2)) { t = s2; break; } }
        if (t.length * 7.2 > colW(c) - 6) t = '#'.repeat(Math.max(3, maxc));
      }
      if (!ml && (d.k === 's' || d.k === 'f') && t) { const nx = vis[vi + 1]; if (nx === undefined || !filled(r, nx)) cls += ' ovf'; }
      if (x.note) cls += ' note';
      let fb = '';
      if (af && r === af.r && c >= af.c1 && c <= af.c2) { cls += ' hasf'; fb = `<b class="fbtn${af.crit && af.crit[c] ? ' on' : ''}">${af.crit && af.crit[c] ? '⧩' : '▾'}</b>`; }
      h += `<div class="${cls}" style="${st}">${esc(t)}${fb}</div>`;
    }
  }
  G.xl_grid.style.gridTemplateColumns = `${HW}px ` + vis.map(c => colW(c) + 'px').join(' ');
  G.xl_grid.style.gridTemplateRows = `${RH}px ` + visR.map(r => rowH(r) + 'px').join(' ');
  G.xl_grid.classList.toggle('nogrid', !!s.noGrid);
  G.xl_grid.innerHTML = h;
  box(G.ov_sel, r1, c1, r2, c2);
  G.ov_sel.classList.toggle('one', r1 === r2 && c1 === c2);
  const ai = G.ov_sel.firstChild; // celda activa dentro de la selección
  if (r1 !== r2 || c1 !== c2) { ai.style.display = 'block'; ai.style.left = (xOf(act.c) - xOf(c1)) + 'px'; ai.style.top = (yOf(act.r) - yOf(r1)) + 'px'; ai.style.width = colW(act.c) + 'px'; ai.style.height = rowH(act.r) + 'px'; } else ai.style.display = 'none';
  if (clip && clip.si === wb.si) { G.ov_ants.hidden = false; box(G.ov_ants, clip.r1, clip.c1, clip.r2, clip.c2); } else G.ov_ants.hidden = true;
  if (s.pa) { G.ov_pa.hidden = false; box(G.ov_pa, s.pa.r1, s.pa.c1, s.pa.r2, s.pa.c2); } else G.ov_pa.hidden = true;
  renderExtras();
  const nm = wb.names && Object.keys(wb.names).find(n => { const q = wb.names[n]; return q.sheet === s.name && q.r === act.r && q.c === act.c && r1 === r2 && c1 === c2; });
  G.xl_nbox.textContent = nm || AD(act.r, act.c);
  const ax = cell(act.r, act.c);
  if (!ed) G.xl_fv.textContent = ax && ax.tbl ? '{' + ax.v + '}' : raw(act.r, act.c).replace(/\n/g, ' ↵ ');
  G.xl_stabs.innerHTML = wb.sheets.map((x, i) => `<span class="${i === wb.si ? 'on' : ''}">${esc(x.name)}</span>`).join('');
  G.xl_file.textContent = wb.file + ' - Excel';
  renderStatus();
}
/* gráficos, flechas de auditoría y esquema */
function renderExtras() {
  const s = sh(); let h = '';
  (s.charts || []).forEach((ch, i) => {
    const cats = [], series = [];
    for (let r = ch.r1 + 1; r <= ch.r2; r++) cats.push(display(r, ch.c1).t);
    for (let c = ch.c1 + 1; c <= ch.c2; c++) { const vals = []; for (let r = ch.r1 + 1; r <= ch.r2; r++) { const v = val(r, c); vals.push(typeof v === 'number' ? v : 0); } series.push({ name: display(ch.r1, c).t, vals }); }
    const W = 380, H = 220, pad = 34, max = Math.max(1, ...series.flatMap(x => x.vals)); const n = cats.length || 1, gw = (W - pad - 10) / n, bw = Math.max(4, (gw - 10) / Math.max(1, series.length));
    const colsC = ['#217346', '#F2A33A', '#2E3B55', '#8E2C3B'];
    let bars = '';
    cats.forEach((cname, k) => { series.forEach((se, j) => { const bh = (se.vals[k] / max) * (H - 70); bars += `<rect x="${pad + k * gw + 5 + j * bw}" y="${H - 40 - bh}" width="${bw - 2}" height="${bh}" fill="${colsC[j % 4]}"/>`; }); bars += `<text x="${pad + k * gw + gw / 2}" y="${H - 26}" text-anchor="middle" font-size="9">${esc(String(cname).slice(0, 14))}</text>`; });
    const leg = series.map((se, j) => `<rect x="${pad + j * 90}" y="${H - 14}" width="8" height="8" fill="${colsC[j % 4]}"/><text x="${pad + j * 90 + 12}" y="${H - 7}" font-size="9">${esc(se.name)}</text>`).join('');
    h += `<div class="xchart" style="left:${xOf(ch.at.c)}px;top:${yOf(ch.at.r)}px"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><text x="${W / 2}" y="16" text-anchor="middle" font-size="12" font-weight="600">${esc(ch.title || 'Título del gráfico')}</text><line x1="${pad}" y1="${H - 40}" x2="${W - 8}" y2="${H - 40}" stroke="#999"/>${bars}${leg}</svg></div>`;
  });
  if (s.arrows && s.arrows.length) {
    let lines = '';
    s.arrows.forEach(a => { const x1 = xOf(a.c1) + colW(a.c1) / 2, y1 = yOf(a.r1) + rowH(a.r1) / 2, x2 = xOf(a.c2) + colW(a.c2) / 2, y2 = yOf(a.r2) + rowH(a.r2) / 2; lines += `<circle cx="${x1}" cy="${y1}" r="3" fill="#2e66d1"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2e66d1" stroke-width="2" marker-end="url(#arr)"/>`; });
    h += `<svg class="xarrows" width="${xOf(COLS)}" height="${yOf(ROWS)}"><defs><marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#2e66d1"/></marker></defs>${lines}</svg>`;
  }
  G.ov_x.innerHTML = h;
}
function box(el, r1, c1, r2, c2) {
  el.style.left = xOf(c1) + 'px'; el.style.top = yOf(r1) + 'px';
  let w = 0; for (let c = c1; c <= c2; c++) w += colW(c);
  let hh = 0; for (let r = r1; r <= r2; r++) hh += rowH(r);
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
  const sc = G.xl_sheet; const x = xOf(c), y = yOf(r), w = colW(c), hh = rowH(r) || RH;
  const fz = sh().fz || { r: 0, c: 0 }; const fx = xOf(fz.c), fy = yOf(fz.r);
  if (c >= fz.c) {
    if (x - fx < sc.scrollLeft) sc.scrollLeft = Math.max(0, x - fx);
    else if (x + w > sc.scrollLeft + sc.clientWidth) { let c0 = fz.c; while (c0 < c && x + w - (xOf(c0) - fx) > sc.clientWidth) c0++; sc.scrollLeft = xOf(c0) - fx; }
  }
  if (r >= fz.r) { if (y - fy < sc.scrollTop) sc.scrollTop = Math.max(0, y - fy); else if (y + hh > sc.scrollTop + sc.clientHeight) sc.scrollTop = y + hh - sc.clientHeight; }
}

/* ================= acciones ================= */
function A_(name, data) { hooks.action(name, data || {}); }
function snap() { undoS.push(JSON.stringify({ wb, act, anc, end })); if (undoS.length > 120) undoS.shift(); redoS = []; }
function restore(sj) { const o = JSON.parse(sj); wb = o.wb; act = o.act; anc = o.anc; end = o.end; syncDims(); }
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
  x.v = v; if (x.tbl && !(v && v.startsWith('=TABLA('))) delete x.tbl;
  const s = sh(); let ml = 1; for (let cc = 0; cc < COLS; cc++) { const y = cc === c ? x : s.cells[K(r, cc)]; if (y && y.v && y.v.includes('\n')) ml = Math.max(ml, y.v.split('\n').length); }
  s.rh = s.rh || {}; if (ml > 1) s.rh[r] = 20 * ml + 2; else delete s.rh[r];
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
let lastRep = null;
function fmtSel(fn, name, data) { snap(); eachSel((r, c) => fn(cellW(r, c), r, c)); lastRep = { f: () => fmtSel(fn, name, data), name }; render(); A_(name, data); }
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
  lastRep = { f: () => outline(on), name: on ? 'border' : 'noBorder' };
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
function doPaste(mode, transpose) {
  if (!clip) { hooks.toast && hooks.toast('No hay nada copiado. Primero Ctrl+C.'); return; }
  snap();
  const h = clip.r2 - clip.r1 + 1, w = clip.c2 - clip.c1 + 1; const [r1, c1, r2, c2] = rng();
  let tr2, tc2;
  if (transpose) { tr2 = r1 + w - 1; tc2 = c1 + h - 1; }
  else { tr2 = (r2 - r1 + 1) % h === 0 && r2 > r1 ? r2 : r1 + h - 1; tc2 = (c2 - c1 + 1) % w === 0 && c2 > c1 ? c2 : c1 + w - 1; }
  const srcSheet = wb.sheets[clip.si];
  const srcVals = {};
  if (mode === 'values') { const keep = wb.si; wb.si = clip.si; syncDims(); cache = {}; for (let r = clip.r1; r <= clip.r2; r++) for (let c = clip.c1; c <= clip.c2; c++) srcVals[K(r, c)] = val(r, c); wb.si = keep; syncDims(); cache = {}; }
  if (clip.cut) { for (let r = clip.r1; r <= clip.r2; r++) for (let c = clip.c1; c <= clip.c2; c++) delete srcSheet.cells[K(r, c)]; }
  for (let r = r1; r <= Math.min(tr2, ROWS - 1); r++) for (let c = c1; c <= Math.min(tc2, COLS - 1); c++) {
    const sr = transpose ? clip.r1 + (c - c1) : clip.r1 + (r - r1) % h, sc = transpose ? clip.c1 + (r - r1) : clip.c1 + (c - c1) % w; const x = clip.cells[K(sr, sc)];
    if (mode === 'values') { const v = srcVals[K(sr, sc)]; const y = cellW(r, c); delete y.tbl; y.v = v === null || isErr(v) ? (isErr(v) ? v.e : '') : typeof v === 'number' ? String(v).replace('.', ',') : String(v); if (x && x.nf && !y.nf) y.nf = clone(x.nf); }
    else if (mode === 'formats') { const y = cellW(r, c); const v = y.v; Object.keys(y).forEach(k => delete y[k]); Object.assign(y, x ? clone(x) : {}); y.v = v; delete y.tbl; }
    else if (clip.cut) { if (x) sh().cells[K(r, c)] = clone(x); else delete sh().cells[K(r, c)]; }
    else copyCell(sr, sc, r, c, clip.cells);
  }
  anc = { r: r1, c: c1 }; end = { r: Math.min(tr2, ROWS - 1), c: Math.min(tc2, COLS - 1) }; act = { r: r1, c: c1 };
  const wasCut = clip.cut; if (wasCut) clip = null;
  render(); A_(mode === 'values' ? 'pasteValues' : mode === 'formats' ? 'pasteFormats' : 'paste', { cut: wasCut, range: rngName(), transpose: !!transpose });
  if (transpose) A_('transpose', { range: rngName() });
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
  lastRep = { f: () => { const [a1, b1, a2, b2] = rng(); const i = axis === 'r' ? a1 : b1, cnt = axis === 'r' ? a2 - a1 + 1 : b2 - b1 + 1; struct(axis, i, n, cnt); }, name: n > 0 ? 'insert' : 'delete' };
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
  (axis === 'r' ? ['hr', 'gr', 'rh'] : ['hc', 'gc']).forEach(hk => { if (!s[hk]) return; const nh = {}; for (const k in s[hk]) { const p = +k; if (n < 0 && p === idx) continue; nh[n > 0 ? (p >= idx ? p + 1 : p) : (p > idx ? p - 1 : p)] = s[hk][k]; } s[hk] = nh; });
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
  wb.sheets[wb.si].pos = Object.assign({}, act); wb.si = i; syncDims(); const p = wb.sheets[i].pos || { r: 0, c: 0 }; setAct(p.r, p.c); G.xl_sheet.scrollTop = 0; G.xl_sheet.scrollLeft = 0; render(); A_('sheet', { name: sh().name, dir: d });
}
function newSheet() {
  snap(); let n = wb.sheets.length + 1; while (wb.sheets.some(s => s.name === 'Hoja' + n)) n++;
  wb.sheets[wb.si].pos = Object.assign({}, act);
  wb.sheets.splice(wb.si, 0, { name: 'Hoja' + n, cells: {}, colW: Array(14).fill(80), hc: {}, hr: {}, rows: 40, cols: 14 });
  syncDims(); setAct(0, 0); render(); A_('newSheet', { name: sh().name });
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

/* ================= funciones de cinta y datos ================= */
function autofit() {
  const [, c1, , c2] = rng(); snap(); cache = {};
  for (let c = c1; c <= c2; c++) { let w = 40; for (let r = 0; r < ROWS; r++) { if (hidR(r)) continue; const t = String(display(r, c).t).split('\n').reduce((m, l) => Math.max(m, l.length), 0); const x = cell(r, c) || {}; w = Math.max(w, Math.ceil(t * (x.b ? 7.8 : 7.2) + 14)); } sh().colW[c] = Math.min(400, w); }
  render(); A_('autofit', { c1, c2 });
}
function renameDlg() {
  inputDialog('Cambiar el nombre de la hoja', 'Nombre de la hoja:', sh().name, v => {
    v = v.trim(); if (!v) return; if (wb.sheets.some((x, i) => i !== wb.si && x.name.toLowerCase() === v.toLowerCase())) { hooks.toast && hooks.toast('Ya hay una hoja con ese nombre.'); return; }
    snap(); const old = sh().name; sh().name = v; Object.values(wb.names || {}).forEach(n => { if (n.sheet === old) n.sheet = v; }); render(); A_('renameSheet', { name: v });
  });
}
function tableDlg() {
  let [r1, c1, r2, c2] = rng(); if (r1 === r2 && c1 === c2) [r1, c1, r2, c2] = region(act.r, act.c);
  if (inTable(act.r, act.c)) { hooks.toast && hooks.toast('Esto ya es una tabla.'); return; }
  const ref = '=$' + CL(c1) + '$' + (r1 + 1) + ':$' + CL(c2) + '$' + (r2 + 1);
  inputDialog('Crear tabla', '¿Dónde están los datos de la tabla?', ref, v => {
    const g = PRG(v.replace(/^=/, '').replace(/\$/g, '')); if (!g) { hooks.toast && hooks.toast('Rango no válido.'); return; }
    snap(); const s = sh(); s.tables = s.tables || []; const name = 'Tabla' + (s.tables.length + 1);
    s.tables.push({ r1: g.r1, c1: g.c1, r2: g.r2, c2: g.c2, name }); s.af = { r: g.r1, c1: g.c1, c2: g.c2, r2: g.r2, crit: {} }; applyFilter();
    render(); A_('table', { name, range: AD(g.r1, g.c1) + ':' + AD(g.r2, g.c2) });
  }, '<p class="dsub">☑ La tabla tiene encabezados</p>');
}
function makeChart() {
  let [r1, c1, r2, c2] = rng(); if (r1 === r2 && c1 === c2) [r1, c1, r2, c2] = region(act.r, act.c);
  if (r2 <= r1 || c2 <= c1) { hooks.toast && hooks.toast('Selecciona una tabla con etiquetas y al menos una columna de números.'); return; }
  snap(); const s = sh(); s.charts = s.charts || [];
  s.charts.push({ r1, c1, r2, c2, at: { r: r1, c: Math.min(COLS - 1, c2 + 2) }, title: display(r1 - 1 >= 0 ? r1 - 1 : r1, c1).t || 'Título del gráfico' });
  render(); A_('chart', { range: AD(r1, c1) + ':' + AD(r2, c2) });
}
function setPrintArea(on) { snap(); const [r1, c1, r2, c2] = rng(); sh().pa = on ? { r1, c1, r2, c2 } : null; render(); A_(on ? 'printArea' : 'clearPrintArea', { range: rngName() }); }
function depsOf(r, c) { const out = []; for (const k in sh().cells) { const x = sh().cells[k]; if (!x.v || x.v[0] !== '=') continue; if (refsIn(x.v).some(g => r >= g.r1 && r <= g.r2 && c >= g.c1 && c <= g.c2)) { const [rr, cc] = k.split(',').map(Number); out.push({ r: rr, c: cc }); } } return out.sort((a, b) => a.r - b.r || a.c - b.c); }
function dependents() {
  const d = depsOf(act.r, act.c);
  if (!d.length) { hooks.toast && hooks.toast('Ninguna fórmula de esta hoja depende de la celda activa.'); return; }
  prevPos = Object.assign({}, act); const from = AD(act.r, act.c);
  setAct(d[0].r, d[0].c); if (d.length > 1) { anc = { r: d[0].r, c: d[0].c }; }
  reveal(act.r, act.c); render(); A_('dependents', { from, n: d.length });
}
function traceArrows(kind) {
  const s = sh(); s.arrows = s.arrows || [];
  if (kind === 'p') {
    const x = cell(act.r, act.c); if (!x || !x.v || x.v[0] !== '=') { hooks.toast && hooks.toast('La celda activa no tiene fórmula: no hay precedentes que rastrear.'); return; }
    refsIn(x.v).forEach(g => s.arrows.push({ r1: g.r1, c1: g.c1, r2: act.r, c2: act.c }));
  } else {
    const d = depsOf(act.r, act.c); if (!d.length) { hooks.toast && hooks.toast('Ninguna fórmula depende de esta celda.'); return; }
    d.forEach(q => s.arrows.push({ r1: act.r, c1: act.c, r2: q.r, c2: q.c }));
  }
  render(); A_(kind === 'p' ? 'tracePrec' : 'traceDep', { cell: AD(act.r, act.c) });
}
/* autofiltro */
function applyFilter() {
  const s = sh(), af = s.af; s.fh = {};
  if (!af) return;
  for (let r = af.r + 1; r <= af.r2; r++) for (const c in af.crit) { const allow = af.crit[c]; if (allow && !allow.includes(String(display(r, +c).t))) s.fh[r] = 1; }
}
function toggleFilter() {
  const s = sh(); snap();
  if (s.af) { s.af = null; s.fh = {}; render(); return A_('filter', { on: false }); }
  const [r1, c1, r2, c2] = region(act.r, act.c);
  if (r1 === r2 && c1 === c2 && !filled(act.r, act.c)) { hooks.toast && hooks.toast('Ponte dentro de los datos antes de activar el filtro.'); return; }
  s.af = { r: r1, c1, c2, r2, crit: {} }; render(); A_('filter', { on: true, range: AD(r1, c1) + ':' + AD(r2, c2) });
}
function filterMenu() {
  const s = sh(), af = s.af, c = act.c;
  const vals = []; for (let r = af.r + 1; r <= af.r2; r++) { const t = String(display(r, c).t); if (!vals.includes(t)) vals.push(t); }
  vals.sort((a, b) => { const x = pnum(a), y = pnum(b); return x && y ? x.n - y.n : a.localeCompare(b, 'es'); });
  const cur = af.crit[c]; const chk = vals.map(v => !cur || cur.includes(v));
  const items = ['Ordenar de A a Z', 'Ordenar de Z a A', '(Seleccionar todo)'].concat(vals); let i = 3;
  const paint = () => { dlgEl.querySelector('.dlg').innerHTML = `<h3>Filtro: ${esc(display(af.r, c).t)}</h3><ul class="dl fl">${items.map((t, j) => { const box = j < 2 ? '' : j === 2 ? (chk.every(Boolean) ? '☑ ' : chk.some(Boolean) ? '▣ ' : '☐ ') : (chk[j - 3] ? '☑ ' : '☐ '); const t2 = j === 0 ? 'Ordenar de <u>A</u> a Z'.replace('<u>A</u>', 'A') : t; return `<li class="${j === i ? 'on' : ''}${j === 1 ? ' sep' : ''}">${box}${j === 0 ? 'Ordenar de A a Z <small>(S)</small>' : j === 1 ? 'Ordenar de Z a A <small>(O)</small>' : esc(t2)}</li>`; }).join('')}</ul><p class="dk">↑↓ moverse · Espacio marcar · Enter aceptar · S / O ordenar · Esc cerrar</p>`; const ul = dlgEl.querySelector('.dl'); const li = ul.children[i]; if (li) li.scrollIntoView({ block: 'nearest' }); };
  openDlg('', e => {
    if (e.key === 'ArrowDown') i = Math.min(items.length - 1, i + 1); else if (e.key === 'ArrowUp') i = Math.max(0, i - 1);
    else if (e.key === 'Escape') { closeDlg(); return; }
    else if (e.key.toLowerCase() === 's' && !e.ctrlKey) { closeDlg(); sortBy(c, 1); return; }
    else if (e.key.toLowerCase() === 'o' && !e.ctrlKey) { closeDlg(); sortBy(c, -1); return; }
    else if (e.key === ' ') { if (i === 2) { const all = !chk.every(Boolean); chk.fill(all); } else if (i > 2) chk[i - 3] = !chk[i - 3]; }
    else if (e.key === 'Enter') {
      if (i === 0 || i === 1) { closeDlg(); sortBy(c, i === 0 ? 1 : -1); return; }
      if (!chk.some(Boolean)) { hooks.toast && hooks.toast('Marca al menos un valor.'); return; }
      closeDlg(); snap(); af.crit[c] = chk.every(Boolean) ? null : vals.filter((v, j) => chk[j]); applyFilter();
      const first = (() => { for (let r = af.r + 1; r <= af.r2; r++) if (!hidR(r)) return r; return af.r; })(); setAct(first, c); reveal(first, c);
      render(); A_('filterApply', { c, n: af.crit[c] ? af.crit[c].length : vals.length, hidden: Object.keys(sh().fh).length }); return;
    }
    paint();
  }, paint);
}
function sortBy(c, dir) {
  const s = sh(); let r1, r2, c1, c2;
  const tb = inTable(act.r, act.c);
  if (s.af && act.r >= s.af.r && act.r <= s.af.r2 && c >= s.af.c1 && c <= s.af.c2) { r1 = s.af.r + 1; r2 = s.af.r2; c1 = s.af.c1; c2 = s.af.c2; }
  else if (tb) { r1 = tb.r1 + 1; r2 = tb.r2; c1 = tb.c1; c2 = tb.c2; }
  else { const g = region(act.r, act.c); r1 = g[0] + (typeof val(g[0], c) === 'string' ? 1 : 0); r2 = g[2]; c1 = g[1]; c2 = g[3]; }
  if (r2 <= r1) return;
  snap(); cache = {};
  const rows = []; for (let r = r1; r <= r2; r++) { const o = {}; for (let cc = c1; cc <= c2; cc++) { const x = s.cells[K(r, cc)]; if (x) o[cc] = clone(x); } rows.push({ r, o, k: val(r, c) }); }
  rows.sort((a, b) => { const x = a.k, y = b.k; if (x === null) return 1; if (y === null) return -1; if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir; return String(x).localeCompare(String(y), 'es') * dir; });
  rows.forEach((row, i) => { const r = r1 + i; for (let cc = c1; cc <= c2; cc++) { const x = row.o[cc]; if (x) { if (x.v && x.v[0] === '=') x.v = shiftF(x.v, r - row.r, 0); s.cells[K(r, cc)] = x; } else delete s.cells[K(r, cc)]; } });
  applyFilter(); render(); A_(dir > 0 ? 'sortAsc' : 'sortDesc', { c: CL(c) });
}
/* tabla de datos (análisis de hipótesis) */
function dataTableDlg() {
  const [r1, c1, r2, c2] = rng();
  if (r2 - r1 < 1 || c2 - c1 < 1) { hooks.toast && hooks.toast('Selecciona primero todo el bloque de la tabla: la fórmula en la esquina, los valores arriba y a la izquierda.'); return; }
  const html = `<h3>Tabla de datos</h3><label>Celda de entrada (fila):<input class="di" id="t1"></label><label>Celda de entrada (columna):<input class="di" id="t2"></label><p class="dk">Tab cambia de campo · Enter aceptar · Esc cancelar</p>`;
  openDlg(html, e => {
    if (e.key === 'Escape') { closeDlg(); return true; }
    if (e.key === 'Tab') { const a = dlgEl.querySelector('#t1'), b = dlgEl.querySelector('#t2'); (document.activeElement === a ? b : a).focus(); return true; }
    if (e.key === 'Enter') {
      const ri = dlgEl.querySelector('#t1').value.replace(/[$=\s]/g, '').toUpperCase(), ci = dlgEl.querySelector('#t2').value.replace(/[$=\s]/g, '').toUpperCase();
      if ((ri && !PR(ri)) || (ci && !PR(ci)) || (!ri && !ci)) { hooks.toast && hooks.toast('Escribe una referencia de celda válida (por ejemplo B4).'); return true; }
      closeDlg(); snap();
      const txt = `=TABLA(${ri};${ci})`;
      for (let r = r1 + 1; r <= r2; r++) for (let c = c1 + 1; c <= c2; c++) { const x = cellW(r, c); x.v = txt; x.tbl = { r1, c1, r2, c2, ri, ci }; if (!x.nf) x.nf = { t: 'num', d: 0 }; }
      render(); A_('dataTable', { ri, ci, range: rngName() }); return true;
    }
    return false;
  });
}
function tableVal(r, c, s, x) {
  const t = x.tbl, subs = [];
  if (t.ri) subs.push([PR(t.ri), val(t.r1, c, s)]);
  if (t.ci) subs.push([PR(t.ci), val(r, t.c1, s)]);
  const keep = cache; cache = {};
  const olds = subs.map(([p, v]) => { const k = K(p.r, p.c); const o = s.cells[k]; s.cells[k] = { v: typeof v === 'number' ? String(v).replace('.', ',') : String(v == null ? '' : v) }; return [k, o]; });
  let out; try { out = val(t.r1, t.c1, s, 40); } finally { olds.forEach(([k, o]) => { if (o) s.cells[k] = o; else delete s.cells[k]; }); cache = keep; }
  return out;
}
/* esquema: agrupar / desagrupar / ocultar detalle */
function groupSel(on) {
  const [r1, c1, r2, c2] = rng();
  const apply = axis => {
    snap(); const s = sh(); const key = axis === 'r' ? 'gr' : 'gc'; s[key] = s[key] || {};
    const a = axis === 'r' ? r1 : c1, b = axis === 'r' ? r2 : c2;
    for (let i = a; i <= b; i++) { if (on) s[key][i] = 1; else delete s[key][i]; }
    render(); A_(on ? 'group' : 'ungroup', { axis, range: axis === 'r' ? (r1 + 1) + ':' + (r2 + 1) : CL(c1) + ':' + CL(c2) });
  };
  if (c1 === 0 && c2 === COLS - 1) return apply('r');
  if (r1 === 0 && r2 === ROWS - 1) return apply('c');
  listDialog(on ? 'Agrupar' : 'Desagrupar', ['Filas', 'Columnas'], 0, i => apply(i ? 'c' : 'r'), 'F filas · C columnas');
}
function detail(show) {
  const s = sh(); const gc = s.gc || {}, gr = s.gr || {};
  const run = (map, i) => { let a = i, b = i; while (map[a - 1]) a--; while (map[b + 1]) b++; return [a, b]; };
  let axis = null, a, b;
  if (gc[act.c] || (show && (gc[act.c - 1] || gc[act.c + 1]))) { axis = 'c'; const i = gc[act.c] ? act.c : gc[act.c - 1] ? act.c - 1 : act.c + 1; [a, b] = run(gc, i); }
  else if (gr[act.r] || (show && (gr[act.r - 1] || gr[act.r + 1]))) { axis = 'r'; const i = gr[act.r] ? act.r : gr[act.r - 1] ? act.r - 1 : act.r + 1; [a, b] = run(gr, i); }
  if (!axis) { hooks.toast && hooks.toast('La celda activa no está dentro ni al lado de un grupo.'); return; }
  snap(); const hk = axis === 'c' ? 'hc' : 'hr';
  for (let i = a; i <= b; i++) { if (show) delete s[hk][i]; else s[hk][i] = 1; }
  if (!show) { if (axis === 'c' && act.c >= a && act.c <= b) { const n = step(act.r, b, 0, 1) || step(act.r, a, 0, -1); if (n) setAct(n.r, n.c); } if (axis === 'r' && act.r >= a && act.r <= b) { const n = step(b, act.c, 1, 0) || step(a, act.c, -1, 0); if (n) setAct(n.r, n.c); } }
  render(); A_(show ? 'expand' : 'collapse', { axis, range: axis === 'c' ? CL(a) + ':' + CL(b) : (a + 1) + ':' + (b + 1) });
}
function freeze(kind) {
  const s = sh(); snap();
  if (s.fz && kind === 'cell') { s.fz = null; render(); return A_('unfreeze'); }
  s.fz = kind === 'row' ? { r: 1, c: 0 } : kind === 'col' ? { r: 0, c: 1 } : { r: act.r, c: act.c };
  render(); A_('freeze', { kind, at: AD(s.fz.r, s.fz.c) });
}
function noteDlg() {
  const x = cell(act.r, act.c) || {};
  inputDialog((x.note ? 'Modificar nota' : 'Nueva nota') + ' · ' + AD(act.r, act.c), 'Texto de la nota:', x.note || '', v => { snap(); const y = cellW(act.r, act.c); if (v.trim()) y.note = v.trim(); else delete y.note; render(); A_('note', { cell: AD(act.r, act.c), text: v.trim() }); });
}

/* ================= edición ================= */
function startEdit(mode, text, viaF2) {
  ed = { mode, viaF2: !!viaF2, pStart: null, orig: raw(act.r, act.c), usedF4: false };
  const e = G.xl_ed; e.value = text; e.style.display = 'block';
  e.style.left = xOf(act.c) + 'px'; e.style.top = yOf(act.r) + 'px';
  const x = cell(act.r, act.c) || {}; e.style.fontWeight = x.b ? '700' : '400'; e.style.fontStyle = x.i ? 'italic' : 'normal'; e.style.color = x.color || '#111';
  e.focus({ preventScroll: true }); e.setSelectionRange(text.length, text.length);
  if (clip && !viaF2) { clip = null; G.ov_ants.hidden = true; }
  syncEd(); if (viaF2) A_('f2');
}
function syncEd() {
  const e = G.xl_ed; const lines = e.value.split('\n');
  e.style.width = Math.max(colW(act.c), lines.reduce((m, l) => Math.max(m, l.length), 0) * 7.6 + 14) + 'px';
  e.style.height = (Math.max(rowH(act.r) || RH, lines.length * 20 + 2)) + 'px';
  G.xl_fv.textContent = e.value.replace(/\n/g, ' ↵ '); renderStatus();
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
  const inp = dlgEl.querySelector('input'); if (inp) { inp.focus(); inp.select(); } else focusSink();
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
  const nl = wb.names ? Object.keys(wb.names) : [];
  inputDialog('Ir a', 'Referencia:', '', v => {
    if (!v.trim()) { if (prevPos) { const p = prevPos; prevPos = Object.assign({}, act); go(p.r, p.c, false, 'goto'); } return; }
    let name = null, ref = v.trim();
    const nk = wb.names && Object.keys(wb.names).find(n => n.toLowerCase() === ref.toLowerCase());
    if (nk) { name = nk; const q = wb.names[nk]; const i = wb.sheets.findIndex(x => x.name === q.sheet); if (i >= 0 && i !== wb.si) { wb.sheets[wb.si].pos = Object.assign({}, act); wb.si = i; syncDims(); } ref = AD(q.r, q.c); }
    else if (ref.includes('!')) { const [sn, rr] = ref.split('!'); const i = wb.sheets.findIndex(x => x.name.toLowerCase() === sn.replace(/'/g, '').toLowerCase()); if (i < 0) { hooks.toast && hooks.toast('No hay ninguna hoja llamada ' + sn); return; } if (i !== wb.si) { wb.sheets[wb.si].pos = Object.assign({}, act); wb.si = i; syncDims(); } ref = rr; }
    const g = PRG(ref); if (!g || !inb(g.r2, g.c2)) { hooks.toast && hooks.toast('Referencia o nombre no válido: ' + v); return; }
    prevPos = Object.assign({}, act); setAct(g.r1, g.c1); end = { r: g.r2, c: g.c2 }; reveal(g.r1, g.c1); render(); A_('goto', { ref: ref.toUpperCase(), name, sheet: sh().name });
  }, nl.length ? `<p class="dsub">Nombres definidos: ${nl.map(esc).join(' · ')}</p>` : '');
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
  const items = [['Todo', 'T'], ['Fórmulas', 'F'], ['Valores', 'V'], ['Formatos', 'R']];
  let i = 2, tr = false;
  const lab = ([t, k]) => { const j = t.toUpperCase().indexOf(k); return esc(t.slice(0, j)) + '<u>' + esc(t[j]) + '</u>' + esc(t.slice(j + 1)); };
  const paint = () => { dlgEl.querySelector('.dlg').innerHTML = `<h3>Pegado especial</h3><p class="dsub">Pegar</p><ul class="dl radio">${items.map((t, j) => `<li class="${j === i ? 'on' : ''}">${lab(t)}</li>`).join('')}</ul><p class="chk">${tr ? '☑' : '☐'} Transpon<u>e</u>r</p><p class="dk">Letra subrayada o ↑↓ · E transponer · Enter aceptar · Esc cancelar</p>`; };
  openDlg('', e => {
    const L = e.key.toUpperCase();
    if (e.key === 'ArrowDown') i = (i + 1) % 4; else if (e.key === 'ArrowUp') i = (i + 3) % 4;
    else if (L === 'E' && e.key.length === 1) tr = !tr;
    else if (e.key.length === 1 && items.some(x => x[1] === L)) i = items.findIndex(x => x[1] === L);
    else if (e.key === 'Enter') { closeDlg(); doPaste([undefined, undefined, 'values', 'formats'][i], tr); return; }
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
const FUNCS = [['SUMA', 'Suma todos los números de un rango.'], ['PROMEDIO', 'Media aritmética.'], ['MEDIANA', 'Valor central de un conjunto de números.'], ['MAX', 'Valor máximo.'], ['MIN', 'Valor mínimo.'], ['CONTAR', 'Cuenta las celdas con números.'], ['REDONDEAR', 'Redondea a n decimales.'], ['SI', 'Devuelve un valor u otro según una condición.'], ['SUMAR.SI', 'Suma las celdas que cumplen un criterio.'], ['CONTAR.SI', 'Cuenta las celdas que cumplen un criterio.'], ['CONTARA', 'Cuenta las celdas que no están vacías.'], ['CONTAR.BLANCO', 'Cuenta las celdas vacías.'], ['BUSCARX', 'Busca un valor en un rango y devuelve el de otro rango.'], ['PAGO', 'Cuota constante de un préstamo.'], ['PAGOINT', 'Intereses de una cuota de un préstamo.'], ['PAGOPRIN', 'Amortización de capital de una cuota.'], ['VF', 'Valor futuro de una inversión.'], ['VA', 'Valor actual de una inversión.'], ['NPER', 'Número de pagos de un préstamo.'], ['VNA', 'Valor neto actual de unos flujos.'], ['TIR', 'Tasa interna de retorno de unos flujos.'], ['IZQUIERDA', 'Primeros caracteres de un texto.'], ['DERECHA', 'Últimos caracteres de un texto.'], ['EXTRAE', 'Caracteres del medio de un texto.'], ['MAYUSC', 'Pasa un texto a mayúsculas.'], ['ESPACIOS', 'Quita los espacios sobrantes de un texto.']];
function insertFnDlg() {
  let i = 0; const inEdit = !!ed;
  const paint = () => { dlgEl.querySelector('.dlg').innerHTML = `<h3>Insertar función</h3><p class="dsub">Seleccionar una función:</p><ul class="dl">${FUNCS.map((f, j) => `<li class="${j === i ? 'on' : ''}">${f[0]}</li>`).join('')}</ul><p class="dhelp"><b>${FUNCS[i][0]}</b>: ${esc(FUNCS[i][1])}</p><p class="dk">↑↓ o letra inicial · Enter insertar · Esc cancelar</p>`; const on = dlgEl.querySelector('.dl li.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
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
const fullRows = () => { const [a1, , a2] = rng(); anc = { r: a1, c: 0 }; end = { r: a2, c: COLS - 1 }; };
const fullCols = () => { const [, b1, , b2] = rng(); anc = { r: 0, c: b1 }; end = { r: ROWS - 1, c: b2 }; };
const KT_CMDS = {
  decInc: () => decimals(1), decDec: () => decimals(-1), bold: () => toggle('b', 'bold'), italic: () => toggle('i', 'italic'), underline: () => toggle('u', 'underline'),
  fontColor: () => colorPalette('color'), fillColor: () => colorPalette('fill'), formatCells: () => formatDlg(0),
  borderOutside: () => outline(true), borderNone: () => outline(false), pct: () => setNF({ t: 'pct', d: 0 }, 'pctFmt'), thousands: () => setNF({ t: 'num', d: 2 }, 'numFmt'),
  alignL: () => fmtSel(x => { x.al = 'l'; }, 'align'), alignC: () => fmtSel(x => { x.al = 'c'; }, 'align'), alignR: () => fmtSel(x => { x.al = 'r'; }, 'align'),
  insertRow: () => { fullRows(); insertDel(true); }, deleteRow: () => { fullRows(); insertDel(false); },
  insertCol: () => { fullCols(); insertDel(true); }, deleteCol: () => { fullCols(); insertDel(false); },
  autosum: () => autosum(), copy: () => doCopy(false), cut: () => doCopy(true), paste: () => doPaste(), pasteValues: () => doPaste('values'),
  hideCol: () => hide('c', true), autofit: () => autofit(), renameSheet: () => renameDlg(),
  table: () => tableDlg(), chart: () => makeChart(), printArea: () => setPrintArea(true), clearPrintArea: () => setPrintArea(false),
  tracePrec: () => traceArrows('p'), traceDep: () => traceArrows('d'), removeArrows: () => { sh().arrows = []; render(); A_('removeArrows'); },
  showFormulas: () => { showF = !showF; render(); A_('showFormulas', { on: showF }); },
  sortAsc: () => sortBy(act.c, 1), sortDesc: () => sortBy(act.c, -1), filter: () => toggleFilter(),
  dataTable: () => dataTableDlg(), group: () => groupSel(true), ungroup: () => groupSel(false), collapse: () => detail(false), expand: () => detail(true),
  gridlines: () => { sh().noGrid = !sh().noGrid; render(); A_('gridlines', { on: !sh().noGrid }); },
  freeze: () => freeze('cell'), freezeRow: () => freeze('row'), freezeCol: () => freeze('col'), note: () => noteDlg(),
};
function startKT(tab) { kt = { tab: tab || null, buf: '' }; renderRibbon(); hooks.key({ combo: ['Alt'], kt: true }); if (tab) A_('keytipTab', { tab }); }
function endKT() { kt = null; renderRibbon(); }
function ktSeq() { return ['Alt', kt.tab].concat(kt.path || []).join(', '); }
function runCmd(item) {
  const seq = ktSeq() + ', ' + item.k.split('').join(', ');
  ribTab = kt.tab; endKT();
  const fn = KT_CMDS[item.cmd];
  if (!fn) { hooks.toast && hooks.toast(`${item.l}: no está en el simulador.`); return; }
  A_('keytip', { seq, cmd: item.cmd }); fn();
}
function keytipKey(e) {
  e.preventDefault();
  if (e.key === 'Alt') { if (!e.repeat) { endKT(); altClean = false; } return; }
  if (['Shift', 'Control', 'Meta', 'AltGraph'].includes(e.key)) return;
  if (e.key === 'Escape') { if (kt.buf) kt.buf = ''; else if (kt.menu) { kt.menu = null; kt.path = []; } else if (kt.tab) kt.tab = null; else return endKT(); renderRibbon(); return; }
  if (e.key.length !== 1) { endKT(); return; }
  const T = window.KEYTIPS; const ch = e.key.toUpperCase();
  hooks.key({ combo: [ch], kt: true });
  if (!kt.tab) {
    if (T.tabs[ch]) { kt.tab = ch; ribTab = ch; kt.path = []; renderRibbon(); A_('keytipTab', { tab: ch }); return; }
    endKT(); hooks.toast && hooks.toast('Esa letra no abre ninguna pestaña. Mira las letras que aparecen sobre las pestañas.'); return;
  }
  kt.buf += ch;
  const items = kt.menu || ribbonOf(kt.tab).flatMap(g => g.b).filter(b => b.k);
  const hit = items.find(b => b.k === kt.buf);
  if (hit) {
    if (hit.menu) { kt.path = (kt.path || []).concat(hit.k.split('')); kt.menu = hit.menu; kt.menuOf = hit; kt.buf = ''; renderRibbon(); return; }
    return runCmd(hit);
  }
  if (items.some(b => b.k.startsWith(kt.buf))) { renderRibbon(); return; }
  const msg = `«${kt.buf}» no es ninguna letra de ${kt.menu ? 'ese menú' : 'la pestaña ' + T.tabs[kt.tab]}. Mira las letras negras que aparecen en la cinta.`; endKT(); hooks.toast && hooks.toast(msg);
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
  if (k === 'Enter') { stop(); if (Al) { const el = G.xl_ed, a = el.selectionStart, b = el.selectionEnd; el.value = el.value.slice(0, a) + '\n' + el.value.slice(b); el.setSelectionRange(a + 1, a + 1); ed.mode = 'edit'; ed.pStart = null; syncEd(); A_('altEnter'); return; } if (C) return commit(0, 0, true); return commit(S ? -1 : 1, 0); }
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
  if ((k === 'ArrowRight' || k === 'ArrowLeft') && Al && S && !C) { stop(); return groupSel(k === 'ArrowRight'); }
  if (k === 'ArrowDown' && Al && !S && !C) { stop(); const af = sh().af; if (af && act.r === af.r && act.c >= af.c1 && act.c <= af.c2) return filterMenu(); hooks.toast && hooks.toast(af ? 'Alt+↓ abre el desplegable del filtro: ponte en la fila de encabezados.' : 'No hay filtro. Actívalo con Ctrl+Mayús+L.'); return; }
  if (k === 'F1' && Al) { stop(); return makeChart(); }
  if (dirs[k] && !Al) { stop(); return move(dirs[k][0], dirs[k][1], C, S); }
  if (k === 'Tab') { stop(); return moveIn(0, S ? -1 : 1); }
  if (k === 'Enter') { stop(); if (clip && !S) { doPaste(); clip = null; render(); return; } return moveIn(S ? -1 : 1, 0); }
  if (k === 'Home') { stop(); if (C) return go(0, 0, S, S ? 'ctrlShiftHome' : 'ctrlHome'); return go(S ? end.r : act.r, 0, S, 'home'); }
  if (k === 'End' && C) { stop(); const u = lastUsed(); return go(u.r, u.c, S, S ? 'ctrlShiftEnd' : 'ctrlEnd'); }
  if ((k === 'PageDown' || k === 'PageUp') && C) { stop(); return switchSheet(k === 'PageDown' ? 1 : -1); }
  if (k === 'PageDown' || k === 'PageUp') { stop(); const n = Math.max(1, Math.floor(G.xl_sheet.clientHeight / RH) - 2); const from = S ? end : act; return go(from.r + (k === 'PageDown' ? n : -n), from.c, S, 'page'); }
  if (k === 'F1') { stop(); hooks.f1 && hooks.f1(S); return; }
  if (k === 'F2' && S) { stop(); return noteDlg(); }
  if (k === 'F2') { stop(); return startEdit('edit', raw(act.r, act.c), true); }
  if (k === 'F3' && S) { stop(); return insertFnDlg(); }
  if (k === 'F5' || (C && !S && L === 'i')) { stop(); return gotoDlg(); }
  if (k === 'F11' && S) { stop(); return newSheet(); }
  if (k === 'F10' && !S) { stop(); return startKT(); }
  if (k === 'F4') { stop(); if (!lastRep) { hooks.toast && hooks.toast('F4 en modo Listo repite tu última acción de formato. Aún no hay ninguna que repetir.'); return; } const nm = lastRep.name; lastRep.f(); A_('repeat', { of: nm }); return; }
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
  if (e.ctrlKey && (k === ']' || code === 'BracketRight') && !S) { stop(); return dependents(); }
  if (C && S && (code === 'KeyL' || L === 'l')) { stop(); return toggleFilter(); }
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
      case 't': stop(); return tableDlg();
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
  wb = { file: spec.file || 'Libro1.xlsx', si: 0, sheets: spec.sheets.map(s => buildSheet(s)), names: {} }; wb.si = Math.max(0, Math.min(wb.sheets.length - 1, spec.start || 0));
  Object.entries(spec.names || {}).forEach(([n, q]) => { const [sn, rr] = q.split('!'); const p = PR(rr); wb.names[n] = { sheet: sn, r: p.r, c: p.c }; });
  undoS = []; redoS = []; clip = null; ed = null; showF = false; kt = null; lastRep = null; prevPos = null; closeDlg(); ribTab = 'O';
  syncDims();
  G.xl_ed.style.display = 'none';
  const g = PRG(spec.select || 'A1'); setAct(g.r1, g.c1); end = { r: g.r2, c: g.c2 };
  renderRibbon(); G.xl_sheet.scrollTop = 0; G.xl_sheet.scrollLeft = 0; render(); reveal(act.r, act.c); focusSink();
}
function buildSheet(s) {
  const cols = s.cols || 14;
  const out = { name: s.name || 'Hoja1', cells: {}, colW: Array(cols).fill(80), hc: {}, hr: {}, rows: s.rows || 40, cols };
  if (s.colW) Object.entries(s.colW).forEach(([L, w]) => out.colW[CI(L)] = w);
  Object.entries(s.cells || {}).forEach(([ref, v]) => { const p = PR(ref); const x = typeof v === 'object' ? Object.assign({}, v) : { v: String(v) }; x.v = x.v == null ? '' : String(x.v); out.cells[K(p.r, p.c)] = x; });
  (s.hideCols || []).forEach(L => out.hc[CI(L)] = 1);
  (s.hideRows || []).forEach(n => out.hr[n - 1] = 1);
  if (s.groupCols) { out.gc = {}; s.groupCols.forEach(L => out.gc[CI(L)] = 1); }
  if (s.freeze) { const p = PR(s.freeze); out.fz = { r: p.r, c: p.c }; }
  out.rh = {}; for (const k in out.cells) { const x = out.cells[k]; if (x.v.includes('\n')) { const r = +k.split(',')[0]; out.rh[r] = Math.max(out.rh[r] || 0, 20 * x.v.split('\n').length + 2); } }
  return out;
}
const XL = window.XL = {
  get ROWS() { return ROWS; }, get COLS() { return COLS; }, mount, load, render, hooks, fmtNum, pnum, PR, PRG, AD, CL, CI,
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
  sheet: () => sh(),
  names: () => wb.names,
  colW: L => sh().colW[CI(L)] || 80,
  hiddenRow: n => hidR(n - 1),
  clip: () => clip,
  undoDepth: () => undoS.length,
  keytipOpen: () => !!kt,
  goto(ref) { const g = PRG(ref); setAct(g.r1, g.c1); end = { r: g.r2, c: g.c2 }; reveal(g.r1, g.c1); render(); },
};
})();
