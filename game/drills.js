/* Biblioteca de drills ("Los drills de Marta") y retos del café de las seis.
   Cada drill genera una repetición distinta: una hoja pequeña, una tarea, el atajo que se espera (need) y una
   comprobación del estado de la hoja (ok). El juego los usa en la lección (con las teclas a la vista), en las
   tres rondas de entrenamiento (guiada, sin pista, contrarreloj), en el repaso y en las horas extra.
   Campos: dia (día en que se aprende), nombre, teclas (respuesta que se enseña), t (segundos en contrarreloj),
   opt (pulsaciones mínimas aproximadas; si se pasan de opt+4 cuenta como fallo), reps (por ronda), gen(rnd). */
(function () {
'use strict';
const A = (r, c) => XL.AD(r, c);
const V = r => XL.val(r);
const R = r => XL.raw(r);
const C = r => XL.cell(r);
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const sel = () => XL.selRect();
const selIs = (r1, c1, r2, c2) => { const g = sel(); return g[0] === r1 && g[1] === c1 && g[2] === r2 && g[3] === c2; };
const BLUE = '#0000ff';
const PROD = ['Churros', 'Porras', 'Buñuelos', 'Gofres', 'Rosquillas', 'Croissants', 'Napolitanas', 'Ensaimadas', 'Torrijas', 'Pestiños', 'Magdalenas', 'Palmeras'];
const CITY = ['Madrid', 'Sevilla', 'Bilbao', 'Valencia', 'Zaragoza', 'Málaga', 'Murcia', 'Vigo'];
const YRS = ['2026E', '2027E', '2028E', '2029E', '2030E'];
function mk(rnd) { const r = (a, b) => a + Math.floor(rnd() * (b - a + 1)); return { r, pick: arr => arr[r(0, arr.length - 1)], rnd }; }
const book = (cells, extra, select) => ({ file: 'Drills_de_Marta.xlsx', sheets: [Object.assign({ name: 'Drills', cells, colW: { A: 120 } }, extra || {})], select: select || 'A1' });
/* bloque rectangular lleno: fila de cabecera + columna de etiquetas + números */
function block(R_, o) {
  o = o || {};
  const h = o.h || R_.r(5, 9), w = o.w || R_.r(3, 5), r0 = o.r0 != null ? o.r0 : R_.r(1, 5), c0 = o.c0 != null ? o.c0 : R_.r(0, 3);
  const cells = {}; const prods = PROD.slice().sort(() => R_.rnd() - 0.5);
  cells[A(r0, c0)] = { v: o.corner || '€m', b: true };
  for (let j = 1; j < w; j++) cells[A(r0, c0 + j)] = { v: YRS[(j - 1) % 5], b: true };
  for (let i = 1; i < h; i++) { cells[A(r0 + i, c0)] = prods[(i - 1) % prods.length]; for (let j = 1; j < w; j++) cells[A(r0 + i, c0 + j)] = String(R_.r(10, 400)); }
  return { cells, r0, c0, r1: r0 + h - 1, c1: c0 + w - 1, h, w };
}
const colW = c0 => { const o = {}; o[XL.CL(c0)] = 110; return o; };
const DIRS = { d: ['abajo', '↓', 1, 0], u: ['arriba', '↑', -1, 0], r: ['la derecha', '→', 0, 1], l: ['la izquierda', '←', 0, -1] };

const D = {};
/* ======================= DÍA 1: moverse ======================= */
D['ctrl-flecha'] = { dia: 1, nombre: 'Saltar al borde de los datos', teclas: 'Ctrl+Flecha', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_); const d = R_.pick(['d', 'u', 'r', 'l']); const [nom, fl, dr, dc] = DIRS[d];
    const r = dr > 0 ? R_.r(b.r0, b.r1 - 1) : dr < 0 ? R_.r(b.r0 + 1, b.r1) : R_.r(b.r0, b.r1);
    const c = dc > 0 ? R_.r(b.c0, b.c1 - 1) : dc < 0 ? R_.r(b.c0 + 1, b.c1) : R_.r(b.c0, b.c1);
    const tr = dr > 0 ? b.r1 : dr < 0 ? b.r0 : r, tc = dc > 0 ? b.c1 : dc < 0 ? b.c0 : c;
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: `Salta de un golpe al borde del bloque hacia ${nom} (${A(tr, tc)}).`, keys: 'Ctrl+' + fl, need: ['ctrlArrow'], ok: () => XL.active() === A(tr, tc) }; } };
D['ctrl-inicio'] = { dia: 1, nombre: 'Volver a A1', teclas: 'Ctrl+Inicio', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_); const r = R_.r(8, 30), c = R_.r(3, 10);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: `Estás perdido en ${A(r, c)}. Vuelve a casa (A1).`, keys: 'Ctrl+Inicio', need: ['ctrlHome'], ok: () => XL.active() === 'A1' }; } };
D['ctrl-fin'] = { dia: 1, nombre: 'Ir a la última celda usada', teclas: 'Ctrl+Fin', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_); const lr = R_.r(b.r1 + 2, 30), lc = R_.r(b.c1, 11); b.cells[A(lr, lc)] = { v: 'nota de Kevin', i: true };
    return { spec: book(b.cells, { colW: colW(b.c0) }, 'A1'), txt: 'Ve a la última celda usada de la hoja: alguien ha dejado algo al final.', keys: 'Ctrl+Fin', need: ['ctrlEnd'], ok: () => XL.active() === A(lr, lc) }; } };
D['inicio'] = { dia: 1, nombre: 'Principio de la fila', teclas: 'Inicio', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_, { c0: 0 }); const r = R_.r(b.r0 + 1, b.r1), c = R_.r(2, b.c1);
    return { spec: book(b.cells, { colW: colW(0) }, A(r, c)), txt: `Vuelve al principio de la fila ${r + 1} (columna A) sin pulsar ← varias veces.`, keys: 'Inicio', need: ['home'], ok: () => XL.active() === A(r, 0) }; } };
D['avpag'] = { dia: 1, nombre: 'Bajar o subir una pantalla', teclas: 'AvPág / RePág', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn); const cells = {}; for (let i = 0; i < 110; i++) { cells['A' + (i + 1)] = 'Cliente ' + (i + 1); cells['B' + (i + 1)] = String(R_.r(1, 99)); }
    const up = R_.r(0, 1) === 1; const r0 = up ? R_.r(60, 90) : R_.r(1, 30);
    return { spec: book(cells, { rows: 120 }, A(r0, 1)), txt: up ? `Sube una pantalla entera desde la fila ${r0 + 1}.` : `Baja una pantalla entera desde la fila ${r0 + 1}.`, keys: up ? 'RePág' : 'AvPág', need: ['page'],
      ok: () => { const r = XL.PR(XL.active()).r; return up ? r <= r0 - 8 : r >= r0 + 8; } }; } };
D['f2-esc'] = { dia: 1, nombre: 'Mirar dentro de una celda sin romperla', teclas: 'F2 y luego Esc', t: 5, opt: 2, needAll: true,
  gen(rn) { const R_ = mk(rn), b = block(R_); const r = R_.r(b.r0 + 1, b.r1), c = R_.r(b.c0 + 1, b.c1); const f = `=${A(r, b.c0 + 1)}*1,1`; b.cells[A(r, c)] = f;
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: `Entra a editar ${A(r, c)} para ver su fórmula y sal sin cambiar nada.`, keys: 'F2 → Esc', need: ['f2', 'cancelEdit'], ok: () => !XL.editing() && R(A(r, c)) === f }; } };
D['enter'] = { dia: 1, nombre: 'Escribir hacia abajo', teclas: 'Enter', t: 7, opt: 3,
  gen(rn) { const R_ = mk(rn); const c = R_.r(1, 5), r = R_.r(1, 10); const n = [R_.r(1, 9), R_.r(10, 50), R_.r(51, 99)];
    return { spec: book({ [A(r - 1, c)]: { v: 'Ventas', b: true } }, null, A(r, c)), txt: `Escribe ${n.join(', ')} en ${A(r, c)}:${A(r + 2, c)}, una debajo de otra.`, keys: 'número → Enter (×3)', need: ['commit'], ok: () => n.every((x, i) => near(V(A(r + i, c)), x)) }; } };
D['tab'] = { dia: 1, nombre: 'Escribir hacia la derecha', teclas: 'Tab', t: 7, opt: 3,
  gen(rn) { const R_ = mk(rn); const c = R_.r(1, 5), r = R_.r(1, 10); const n = [R_.r(1, 9), R_.r(10, 50), R_.r(51, 99)];
    return { spec: book({ [A(r, c - 1)]: { v: 'Porras', b: true } }, null, A(r, c)), txt: `Escribe ${n.join(', ')} en ${A(r, c)}:${A(r, c + 2)}, en la misma fila.`, keys: 'número → Tab (×3)', need: ['commit'], ok: () => n.every((x, i) => near(V(A(r, c + i)), x)) }; } };
D['supr'] = { dia: 1, nombre: 'Borrar el contenido', teclas: 'Supr', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_); const r = R_.r(b.r0 + 1, b.r1), c = R_.r(b.c0 + 1, b.c1);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: `Borra el número de ${A(r, c)} (está mal).`, keys: 'Supr', need: ['delete'], ok: () => R(A(r, c)) === '' }; } };

/* ======================= DÍA 2: seleccionar, copiar, deshacer ======================= */
D['mayus-flecha'] = { dia: 2, nombre: 'Ampliar la selección', teclas: 'Mayús+Flecha', t: 5, opt: 3,
  gen(rn) { const R_ = mk(rn), b = block(R_, { h: 8, w: 5 }); const r = R_.r(b.r0 + 1, b.r0 + 3), c = b.c0 + 1; const down = R_.r(0, 1) === 1, n = R_.r(2, 3);
    const r2 = down ? r + n : r, c2 = down ? c : c + n;
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: `Selecciona ${A(r, c)}:${A(r2, c2)}.`, keys: 'Mayús+' + (down ? '↓' : '→'), need: ['shiftArrow'], ok: () => selIs(r, c, r2, c2) }; } };
D['ctrl-mayus-flecha'] = { dia: 2, nombre: 'Seleccionar hasta el final de los datos', teclas: 'Ctrl+Mayús+Flecha', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_); const down = R_.r(0, 1) === 1; const r = down ? b.r0 + 1 : R_.r(b.r0 + 1, b.r1), c = down ? R_.r(b.c0 + 1, b.c1) : b.c0 + 1;
    const r2 = down ? b.r1 : r, c2 = down ? c : b.c1;
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: down ? `Selecciona la columna de datos desde ${A(r, c)} hasta el final (${A(r2, c2)}).` : `Selecciona la fila de datos desde ${A(r, c)} hasta el final (${A(r2, c2)}).`, keys: 'Ctrl+Mayús+' + (down ? '↓' : '→'), need: ['ctrlShiftArrow'], ok: () => selIs(r, c, r2, c2) }; } };
D['mayus-espacio'] = { dia: 2, nombre: 'Seleccionar la fila entera', teclas: 'Mayús+Espacio', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_); const r = R_.r(b.r0 + 1, b.r1), c = R_.r(b.c0, b.c1);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: `Selecciona entera la fila ${r + 1}.`, keys: 'Mayús+Espacio', need: ['selRow'], ok: () => selIs(r, 0, r, XL.COLS - 1) }; } };
D['ctrl-espacio'] = { dia: 2, nombre: 'Seleccionar la columna entera', teclas: 'Ctrl+Espacio', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_); const r = R_.r(b.r0, b.r1), c = R_.r(b.c0 + 1, b.c1);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: `Selecciona entera la columna ${XL.CL(c)}.`, keys: 'Ctrl+Espacio', need: ['selCol'], ok: () => selIs(0, c, XL.ROWS - 1, c) }; } };
D['ctrl-e'] = { dia: 2, nombre: 'Seleccionar la región actual', teclas: 'Ctrl+E', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_); const r = R_.r(b.r0, b.r1), c = R_.r(b.c0, b.c1);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c)), txt: `Selecciona toda la tabla (${A(b.r0, b.c0)}:${A(b.r1, b.c1)}) de un golpe.`, keys: 'Ctrl+E', need: ['selAll'], ok: () => selIs(b.r0, b.c0, b.r1, b.c1) }; } };
D['cortar-pegar'] = { dia: 2, nombre: 'Mover con cortar y pegar', teclas: 'Ctrl+X → Ctrl+V', t: 7, opt: 4, needAll: true,
  gen(rn) { const R_ = mk(rn); const r = R_.r(2, 8), c = R_.r(1, 3), r2 = R_.r(10, 16), c2 = R_.r(4, 7); const v = String(R_.r(100, 999));
    return { spec: book({ [A(r, c)]: { v, color: BLUE }, [A(r2 - 1, c2)]: { v: 'Aquí ↓', i: true } }, null, A(r, c)), txt: `Mueve el ${v} de ${A(r, c)} a ${A(r2, c2)}.`, keys: 'Ctrl+X, ve a la celda, Ctrl+V', need: ['cut', 'paste'], ok: () => near(V(A(r2, c2)), +v) && R(A(r, c)) === '' }; } };
D['copiar-pegar'] = { dia: 2, nombre: 'Copiar y pegar', teclas: 'Ctrl+C → Ctrl+V', t: 7, opt: 4, needAll: true,
  gen(rn) { const R_ = mk(rn); const r = R_.r(2, 8), c = R_.r(1, 3), r2 = R_.r(10, 16), c2 = R_.r(4, 7); const v = String(R_.r(100, 999));
    return { spec: book({ [A(r, c)]: v, [A(r2 - 1, c2)]: { v: 'Copia aquí ↓', i: true } }, null, A(r, c)), txt: `Copia el ${v} de ${A(r, c)} en ${A(r2, c2)}.`, keys: 'Ctrl+C, ve a la celda, Ctrl+V', need: ['copy', 'paste'], ok: () => near(V(A(r2, c2)), +v) && near(V(A(r, c)), +v) }; } };
D['deshacer-rehacer'] = { dia: 2, nombre: 'Deshacer y rehacer', teclas: 'Ctrl+Z / Ctrl+Y', t: 5, opt: 2,
  gen(rn) { const R_ = mk(rn), b = block(R_); const r = R_.r(b.r0 + 1, b.r1), c = R_.r(b.c0 + 1, b.c1); const ref = A(r, c), orig = b.cells[ref];
    const redo = R_.r(0, 2) === 0;
    return { spec: book(b.cells, { colW: colW(b.c0) }, ref), pre: () => { XL.snap(); XL.set(ref, 'lol, bro'); XL.refresh(); },
      txt: redo ? `Kevin ha escrito en ${ref}. Deshazlo… y luego rehazlo, para que Marta vea la prueba del delito.` : `Kevin ha escrito «lol, bro» en ${ref}. Deshazlo.`,
      keys: redo ? 'Ctrl+Z y luego Ctrl+Y' : 'Ctrl+Z', need: redo ? ['undo', 'redo'] : ['undo'], needAll: redo, ok: () => redo ? R(ref) === 'lol, bro' : near(V(ref), +orig) }; } };
D['ctrl-enter'] = { dia: 2, nombre: 'Confirmar en toda la selección', teclas: 'Ctrl+Enter', t: 6, opt: 2,
  gen(rn) { const R_ = mk(rn); const r = R_.r(2, 8), c = R_.r(1, 4), n = R_.r(3, 6); const v = R_.r(2, 9) * 5;
    return { spec: book({ [A(r - 1, c)]: { v: 'Supuesto', b: true } }, null, A(r, c) + ':' + A(r + n - 1, c)), txt: `Escribe ${v} en todas las celdas seleccionadas a la vez.`, keys: `${v} y Ctrl+Enter`, need: ['ctrlEnter'], ok: () => { for (let i = 0; i < n; i++) if (!near(V(A(r + i, c)), v)) return false; return true; } }; } };
D['rellenar-abajo'] = { dia: 2, nombre: 'Rellenar hacia abajo', teclas: 'Ctrl+J', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_, { w: 3, c0: 0 }); const c = b.c1 + 1; b.cells[A(b.r0, c)] = { v: 'Total', b: true }; b.cells[A(b.r0 + 1, c)] = `=${A(b.r0 + 1, 1)}+${A(b.r0 + 1, 2)}`;
    return { spec: book(b.cells, { colW: colW(0) }, A(b.r0 + 1, c) + ':' + A(b.r1, c)), txt: `Copia la fórmula de ${A(b.r0 + 1, c)} en el resto de la selección.`, keys: 'Ctrl+J', need: ['fillDown'], ok: () => R(A(b.r1, c)) === `=${A(b.r1, 1)}+${A(b.r1, 2)}` }; } };
D['rellenar-derecha'] = { dia: 2, nombre: 'Rellenar hacia la derecha', teclas: 'Ctrl+D', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_, { w: 5, c0: 0 }); const r = b.r1 + 1; b.cells[A(r, 0)] = { v: 'Total', b: true }; b.cells[A(r, 1)] = `=SUMA(${A(b.r0 + 1, 1)}:${A(b.r1, 1)})`;
    return { spec: book(b.cells, { colW: colW(0) }, A(r, 1) + ':' + A(r, b.c1)), txt: `Copia la suma de ${A(r, 1)} hacia la derecha en toda la selección.`, keys: 'Ctrl+D', need: ['fillRight'], ok: () => R(A(r, b.c1)) === `=SUMA(${A(b.r0 + 1, b.c1)}:${A(b.r1, b.c1)})` }; } };

/* ======================= DÍA 3: formato ======================= */
const fmtRange = (R_) => { const b = block(R_, { h: 7, w: 5 }); const r = R_.r(b.r0 + 1, b.r1 - 2), c = R_.r(b.c0 + 1, b.c1 - 1); return { b, r, c, r2: r + 2, c2: c + 1 }; };
const allIn = (r1, c1, r2, c2, f) => { for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (!f(C(A(r, c)), A(r, c))) return false; return true; };
function fmtDrill(dia, nombre, teclas, need, okf, extra) {
  return { dia, nombre, teclas, t: 4, opt: 1, gen(rn) { const R_ = mk(rn), q = fmtRange(R_); if (extra) extra(q); const { b, r, c, r2, c2 } = q;
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c) + ':' + A(r2, c2)), txt: `${nombre} en la selección (${A(r, c)}:${A(r2, c2)}).`, keys: teclas, need: [need], ok: () => allIn(r, c, r2, c2, okf) }; } };
}
D['negrita'] = fmtDrill(3, 'Negrita', 'Ctrl+N (en el navegador, Ctrl+2)', 'bold', x => x.b);
D['cursiva'] = fmtDrill(3, 'Cursiva', 'Ctrl+K (o Ctrl+3)', 'italic', x => x.i);
D['formato-numero'] = fmtDrill(3, 'Formato número con separador de miles', 'Ctrl+Mayús+1', 'numFmt', x => x.nf && x.nf.t === 'num');
D['formato-moneda'] = fmtDrill(3, 'Formato moneda (€)', 'Ctrl+Mayús+4', 'curFmt', x => x.nf && x.nf.t === 'cur');
D['formato-porcentaje'] = fmtDrill(3, 'Formato porcentaje', 'Ctrl+Mayús+5', 'pctFmt', x => x.nf && x.nf.t === 'pct');
D['borde'] = { dia: 3, nombre: 'Borde exterior', teclas: 'Ctrl+Mayús+& (el & está en el 6)', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(b.r0, b.c0) + ':' + A(b.r1, b.c1)), txt: 'Enmarca la tabla seleccionada con un borde exterior.', keys: 'Ctrl+Mayús+&', need: ['border'], ok: () => { const t = C(A(b.r0, b.c0)).bd, z = C(A(b.r1, b.c1)).bd; return t && t.t && t.l && z && z.b && z.r; } }; } };
D['quitar-borde'] = { dia: 3, nombre: 'Quitar bordes', teclas: 'Ctrl+Mayús+_', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn), q = fmtRange(R_); const { b, r, c, r2, c2 } = q; for (let i = r; i <= r2; i++) for (let j = c; j <= c2; j++) { const k = A(i, j); b.cells[k] = { v: b.cells[k], bd: { t: 1, b: 1, l: 1, r: 1 } }; }
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c) + ':' + A(r2, c2)), txt: 'Bruno odia esas rejas. Quita todos los bordes de la selección.', keys: 'Ctrl+Mayús+_', need: ['noBorder'], ok: () => allIn(r, c, r2, c2, x => !x.bd) }; } };
D['ctrl1-decimales'] = { dia: 3, nombre: 'Formato de celdas: decimales', teclas: 'Ctrl+1 → ←/→ → Enter', t: 8, opt: 3,
  gen(rn) { const R_ = mk(rn), q = fmtRange(R_); const { b, r, c, r2, c2 } = q; const d = R_.r(0, 2) === 0 ? 0 : R_.r(1, 2);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c) + ':' + A(r2, c2)), txt: `Con el cuadro Formato de celdas, deja la selección como Número con ${d} decimal${d === 1 ? '' : 'es'}.`, keys: 'Ctrl+1, ↓ hasta Número, ←/→ decimales, Enter', need: ['formatCells'], ok: () => allIn(r, c, r2, c2, x => x.nf && x.nf.t === 'num' && (x.nf.d || 0) === d) }; } };
D['cinta-color'] = { dia: 3, nombre: 'Color de fuente por la cinta', teclas: 'Alt, O → letras de Color de fuente → Azul → Enter', t: 9, opt: 5,
  gen(rn) { const R_ = mk(rn), q = fmtRange(R_); const { b, r, c, r2, c2 } = q;
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c) + ':' + A(r2, c2)), txt: 'Son inputs: ponlos en azul banca usando la cinta de Inicio.', keys: 'Alt, O, y sigue las letras de «Color de fuente»', need: ['fontColor'], ok: () => allIn(r, c, r2, c2, x => x.color === BLUE) }; } };
D['cinta-decimales'] = { dia: 3, nombre: 'Decimales por la cinta', teclas: 'Alt, O → letras de «,0→,00» o «,00→,0»', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn), q = fmtRange(R_); const { b, r, c, r2, c2 } = q; const inc = R_.r(0, 1) === 1;
    for (let i = r; i <= r2; i++) for (let j = c; j <= c2; j++) { const k = A(i, j); b.cells[k] = { v: b.cells[k], nf: { t: 'fix', d: 1 } }; }
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(r, c) + ':' + A(r2, c2)), txt: inc ? 'Añade un decimal a la selección con la cinta de Inicio.' : 'Quita el decimal de la selección con la cinta de Inicio.', keys: inc ? 'Alt, O → Aumentar decimales' : 'Alt, O → Disminuir decimales', need: [inc ? 'decInc' : 'decDec'], ok: () => allIn(r, c, r2, c2, x => x.nf && x.nf.d === (inc ? 2 : 0)) }; } };

/* ======================= DÍA 4: fórmulas ======================= */
function sheetFx(R_) { const b = block(R_, { w: 3, c0: 0, r0: 2 }); b.cells.E1 = { v: 'Supuesto', b: true }; b.cells.F1 = { v: String(R_.r(2, 9)) + '%', color: BLUE, nf: { t: 'pct', d: 0 } }; return b; }
D['f4-absoluta'] = { dia: 4, nombre: 'Fijar una referencia con F4', teclas: 'F4 (con el cursor detrás de la referencia)', t: 10, opt: 2,
  gen(rn) { const R_ = mk(rn), b = sheetFx(R_); const r = R_.r(b.r0 + 1, b.r1), c = 3; b.cells[A(b.r0, c)] = { v: 'Ajustado', b: true };
    return { spec: book(b.cells, { colW: colW(0) }, A(r, c)), txt: `En ${A(r, c)}: =${A(r, 1)}*(1+$F$1). Fija F1 con F4, sin escribir los $.`, keys: `=${A(r, 1)}*(1+F1 → F4 → ) → Enter`, need: ['f4'], ok: () => R(A(r, c)).replace(/\s/g, '').includes('$F$1') && near(V(A(r, c)), V(A(r, 1)) * (1 + V('F1'))) }; } };
D['f4-mixta'] = { dia: 4, nombre: 'Referencia mixta (fila fija)', teclas: 'F4 dos veces → F$1', t: 10, opt: 3,
  gen(rn) { const R_ = mk(rn), b = sheetFx(R_); const r = R_.r(b.r0 + 1, b.r1), c = 3;
    return { spec: book(b.cells, { colW: colW(0) }, A(r, c)), txt: `En ${A(r, c)}: =${A(r, 1)}*F$1 (solo la fila fija). Usa F4.`, keys: `=${A(r, 1)}*F1 → F4 F4 → Enter`, need: ['f4'], ok: () => { const t = R(A(r, c)).replace(/\s/g, ''); return t.includes('F$1') && !t.includes('$F$1'); } }; } };
D['senalar'] = { dia: 4, nombre: 'Construir fórmulas señalando con flechas', teclas: '= y flechas para señalar, + y flechas otra vez', t: 10, opt: 5,
  gen(rn) { const R_ = mk(rn), b = block(R_, { w: 3, c0: 0, r0: 1, h: 6 }); const r = b.r1 + 1, c = 1;
    return { spec: book(b.cells, { colW: colW(0) }, A(r, c)), txt: `En ${A(r, c)} suma ${A(r - 2, c)} + ${A(r - 1, c)} señalando las celdas con las flechas (sin escribir las referencias).`, keys: '= ↑↑ + ↑ Enter', need: ['point'], ok: () => { const t = R(A(r, c)).replace(/\s/g, ''); return (t === `=${A(r - 2, c)}+${A(r - 1, c)}` || t === `=${A(r - 1, c)}+${A(r - 2, c)}`); } }; } };
D['autosuma'] = { dia: 4, nombre: 'Autosuma', teclas: 'Alt+=', t: 4, opt: 2,
  gen(rn) { const R_ = mk(rn), b = block(R_, { c0: 0 }); const c = R_.r(1, b.c1), r = b.r1 + 1; b.cells[A(r, 0)] = { v: 'Total', b: true };
    return { spec: book(b.cells, { colW: colW(0) }, A(r, c)), txt: `Total de la columna ${XL.CL(c)} en ${A(r, c)}.`, keys: 'Alt+= y Enter', need: ['autosum'], ok: () => R(A(r, c)).startsWith(`=SUMA(${A(b.r0 + 1, c)}:${A(b.r1, c)})`) }; } };
const FNS = [['MEDIANA', a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }], ['PROMEDIO', a => a.reduce((s, x) => s + x, 0) / a.length], ['MAX', a => Math.max(...a)], ['MIN', a => Math.min(...a)]];
D['insertar-funcion'] = { dia: 4, nombre: 'Insertar función', teclas: 'Mayús+F3', t: 12, opt: 6,
  gen(rn) { const R_ = mk(rn), b = block(R_, { c0: 0, w: 2, h: 8 }); const [fn, calc] = R_.pick(FNS); const r = b.r1 + 2; b.cells[A(r, 0)] = { v: fn[0] + fn.slice(1).toLowerCase(), b: true };
    const vals = []; for (let i = b.r0 + 1; i <= b.r1; i++) vals.push(+b.cells[A(i, 1)]);
    return { spec: book(b.cells, { colW: colW(0) }, A(r, 1)), txt: `En ${A(r, 1)}, ${fn} de ${A(b.r0 + 1, 1)}:${A(b.r1, 1)} con el cuadro Insertar función.`, keys: `Mayús+F3 → ${fn} → Enter → ${A(b.r0 + 1, 1)}:${A(b.r1, 1)} → Enter`, need: ['insertFn'], ok: () => R(A(r, 1)).startsWith('=' + fn + '(') && near(V(A(r, 1)), calc(vals)) }; } };
D['ver-formulas'] = { dia: 4, nombre: 'Mostrar / ocultar fórmulas', teclas: 'Ctrl+º (Ctrl+` en teclado inglés)', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_, { c0: 0, w: 3 }); const r = b.r1 + 1; b.cells[A(r, 0)] = 'Total'; b.cells[A(r, 1)] = `=SUMA(${A(b.r0 + 1, 1)}:${A(b.r1, 1)})`; b.cells[A(r, 2)] = `=SUMA(${A(b.r0 + 1, 2)}:${A(b.r1, 2)})`;
    return { spec: book(b.cells, { colW: colW(0) }, 'A1'), txt: 'Enséñale a Marta todas las fórmulas de la hoja de golpe.', keys: 'Ctrl+º', need: ['showFormulas'], ok: () => XL.showFormulas() }; } };
D['f2-corregir'] = { dia: 4, nombre: 'Corregir una fórmula con F2', teclas: 'F2, ← / Retroceso, Enter', t: 12, opt: 5,
  gen(rn) { const R_ = mk(rn), b = sheetFx(R_); const r = R_.r(b.r0 + 1, b.r1), c = 3; const bad = String(R_.r(20, 35)); b.cells[A(r, c)] = `=${A(r, 1)}*F${bad}`;
    return { spec: book(b.cells, { colW: colW(0) }, A(r, c)), txt: `${A(r, c)} apunta a F${bad}, que está vacía. Corrígela con F2 para que apunte a F1.`, keys: `F2, borra «${bad}», escribe 1, Enter`, need: ['f2'], ok: () => R(A(r, c)).replace(/\$/g, '') === `=${A(r, 1)}*F1` }; } };

/* ======================= DÍA 5: estructura ======================= */
function plSheet(R_) { const b = block(R_, { c0: 0, r0: 1, h: 8, w: 6 }); return b; }
D['insertar-fila'] = { dia: 5, nombre: 'Insertar fila', teclas: 'Mayús+Espacio → Ctrl++', t: 5, opt: 2,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const r = R_.r(b.r0 + 2, b.r1); const lab = b.cells[A(r, 0)];
    return { spec: book(b.cells, { colW: colW(0) }, A(r, R_.r(1, 3))), txt: `Inserta una fila entera encima de «${lab}» (fila ${r + 1}).`, keys: 'Mayús+Espacio, Ctrl++', need: ['insertRow'], ok: () => R(A(r + 1, 0)) === lab && R(A(r, 0)) === '' }; } };
D['eliminar-fila'] = { dia: 5, nombre: 'Eliminar fila', teclas: 'Mayús+Espacio → Ctrl+-', t: 5, opt: 2,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const r = R_.r(b.r0 + 1, b.r1 - 1); const lab = b.cells[A(r, 0)], nx = b.cells[A(r + 1, 0)];
    return { spec: book(b.cells, { colW: colW(0) }, A(r, R_.r(1, 3))), txt: `Elimina entera la fila de «${lab}».`, keys: 'Mayús+Espacio, Ctrl+-', need: ['deleteRow'], ok: () => R(A(r, 0)) === nx }; } };
D['insertar-columna'] = { dia: 5, nombre: 'Insertar columna', teclas: 'Ctrl+Espacio → Ctrl++', t: 5, opt: 2,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const c = R_.r(2, b.c1); const lab = b.cells[A(b.r0, c)].v;
    return { spec: book(b.cells, { colW: colW(0) }, A(R_.r(b.r0, b.r1), c)), txt: `Inserta una columna entera a la izquierda de ${lab} (columna ${XL.CL(c)}).`, keys: 'Ctrl+Espacio, Ctrl++', need: ['insertCol'], ok: () => R(A(b.r0, c + 1)) === lab && R(A(b.r0, c)) === '' }; } };
D['eliminar-columna'] = { dia: 5, nombre: 'Eliminar columna', teclas: 'Ctrl+Espacio → Ctrl+-', t: 5, opt: 2,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const c = R_.r(1, b.c1 - 1); const nx = b.cells[A(b.r0, c + 1)].v;
    return { spec: book(b.cells, { colW: colW(0) }, A(R_.r(b.r0, b.r1), c)), txt: `Elimina entera la columna ${XL.CL(c)} (${b.cells[A(b.r0, c)].v}).`, keys: 'Ctrl+Espacio, Ctrl+-', need: ['deleteCol'], ok: () => R(A(b.r0, c)) === nx }; } };
D['agrupar'] = { dia: 5, nombre: 'Agrupar columnas', teclas: 'Ctrl+Espacio, Mayús+→, Alt+Mayús+→', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const c = R_.r(1, 3), n = R_.r(1, 2);
    return { spec: book(b.cells, { colW: colW(0) }, A(b.r0, c)), txt: `Agrupa las columnas ${XL.CL(c)}:${XL.CL(c + n)}.`, keys: 'Ctrl+Espacio, Mayús+→, Alt+Mayús+→', need: ['group'], ok: () => { const g = XL.sheet().gc || {}; for (let i = c; i <= c + n; i++) if (!g[i]) return false; return !g[c - 1] && !g[c + n + 1]; } }; } };
D['desagrupar'] = { dia: 5, nombre: 'Desagrupar', teclas: 'Ctrl+Espacio, Mayús+→, Alt+Mayús+←', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const c = R_.r(1, 3), n = 1; const g = []; for (let i = c; i <= c + n; i++) g.push(XL.CL(i));
    return { spec: book(b.cells, { colW: colW(0), groupCols: g }, A(b.r0, c)), txt: `Kevin ha agrupado ${XL.CL(c)}:${XL.CL(c + n)} sin motivo. Desagrúpalas.`, keys: 'Ctrl+Espacio, Mayús+→, Alt+Mayús+←', need: ['ungroup'], ok: () => { const gc = XL.sheet().gc || {}; return !gc[c] && !gc[c + n]; } }; } };
D['ocultar-columna'] = { dia: 5, nombre: 'Ocultar columna', teclas: 'Ctrl+0', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const c = R_.r(1, b.c1); b.cells[A(b.r0, c)] = { v: 'Aux.', i: true };
    return { spec: book(b.cells, { colW: colW(0) }, A(R_.r(b.r0, b.r1), c)), txt: `Oculta la columna auxiliar ${XL.CL(c)}.`, keys: 'Ctrl+0', need: ['hideCol'], ok: () => XL.hiddenCol(XL.CL(c)) }; } };
D['ocultar-fila'] = { dia: 5, nombre: 'Ocultar fila', teclas: 'Ctrl+9', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const r = R_.r(b.r0 + 1, b.r1); b.cells[A(r, 0)] = { v: 'tmp (borrar)', i: true };
    return { spec: book(b.cells, { colW: colW(0) }, A(r, R_.r(0, 3))), txt: `Oculta la fila ${r + 1}.`, keys: 'Ctrl+9', need: ['hideRow'], ok: () => XL.hiddenRow(r + 1) }; } };
D['mostrar-fila'] = { dia: 5, nombre: 'Mostrar filas ocultas', teclas: 'Mayús+↓ por encima de la fila oculta → Ctrl+Mayús+9', t: 6, opt: 3,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); const r = R_.r(b.r0 + 2, b.r1 - 1);
    return { spec: book(b.cells, { colW: colW(0), hideRows: [r + 1] }, A(r - 1, 0)), txt: `La fila ${r + 1} está oculta. Selecciona de la ${r} a la ${r + 2} y muéstrala.`, keys: 'Mayús+↓, Ctrl+Mayús+9', need: ['unhideRow'], ok: () => !XL.hiddenRow(r + 1) }; } };
D['autoajustar'] = { dia: 5, nombre: 'Autoajustar ancho de columna', teclas: 'Alt, O → Formato → Autoajustar ancho de columna', t: 10, opt: 5,
  gen(rn) { const R_ = mk(rn), b = plSheet(R_); b.cells[A(b.r0 + 1, 0)] = 'Churros congelados y especialidades de temporada';
    return { spec: book(b.cells, { colW: { A: 60 } }, A(b.r0 + 1, 0)), txt: 'La columna A corta las etiquetas. Ajusta su ancho al contenido con la cinta.', keys: 'Alt, O, letras de Formato, letra de Autoajustar ancho', need: ['autofit'], ok: () => XL.colW('A') > 200 }; } };
D['inmovilizar'] = { dia: 5, nombre: 'Inmovilizar paneles', teclas: 'Alt, N → Inmovilizar → Inmovilizar paneles', t: 10, opt: 5,
  gen(rn) { const R_ = mk(rn), b = block(R_, { c0: 0, r0: 0, h: 9, w: 6 });
    return { spec: book(b.cells, { colW: colW(0) }, 'B2'), txt: 'Deja fijas la fila de años y la columna de etiquetas: inmoviliza paneles en B2.', keys: 'Alt, N, letra de Inmovilizar, letra de Inmovilizar paneles', need: ['freeze'], ok: () => { const f = XL.sheet().fz; return f && f.r === 1 && f.c === 1; } }; } };

/* ======================= DÍA 6: auditoría ======================= */
function auditSheet(R_) {
  const a = R_.r(20, 90), b = R_.r(10, 60);
  const cells = { A1: { v: 'Mini balance', b: true }, A3: 'Ingresos', B3: String(a + b), A4: 'Costes', B4: String(a), A5: 'Margen', B5: '=B3-B4', A7: 'Impuesto', B7: '=B5*0,25', A8: 'Neto', B8: '=B5-B7', A10: 'Check', B10: '=B8-B5+B7' };
  return cells;
}
D['precedentes'] = { dia: 6, nombre: 'Ir a los precedentes', teclas: 'Ctrl+[ (en teclado español, Ctrl+AltGr+[ también vale)', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn); const cells = auditSheet(R_); const s = R_.pick([['B8', 'B5'], ['B7', 'B5'], ['B5', 'B3'], ['B10', 'B8']]);
    return { spec: book(cells, null, s[0]), txt: `Salta a la primera celda de la que depende ${s[0]}.`, keys: 'Ctrl+[', need: ['precedents'], ok: () => XL.active() === s[1] }; } };
D['dependientes'] = { dia: 6, nombre: 'Ir a los dependientes', teclas: 'Ctrl+] (en teclado español, Ctrl+AltGr+])', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn); const cells = auditSheet(R_); const s = R_.pick([['B3', 'B5'], ['B4', 'B5'], ['B7', 'B8']]);
    return { spec: book(cells, null, s[0]), txt: `¿Qué fórmula usa ${s[0]}? Salta a la primera que dependa de ella.`, keys: 'Ctrl+]', need: ['dependents'], ok: () => XL.active() === s[1] }; } };
D['ir-a'] = { dia: 6, nombre: 'Ir a una celda', teclas: 'F5 (o Ctrl+I) → referencia → Enter', t: 6, opt: 4,
  gen(rn) { const R_ = mk(rn); const t = A(R_.r(10, 38), R_.r(2, 12)); const cells = {}; cells[t] = { v: 'aquí', fill: '#fff2a8' };
    return { spec: book(cells, null, 'A1'), txt: `Ve directo a ${t} con el cuadro Ir a.`, keys: `F5, ${t}, Enter`, need: ['goto'], ok: () => XL.active() === t }; } };
D['ir-a-nombre'] = { dia: 6, nombre: 'Ir a un nombre definido', teclas: 'F5 → nombre → Enter', t: 7, opt: 4,
  gen(rn) { const R_ = mk(rn); const cells = auditSheet(R_); const nm = R_.pick([['Comprobacion', 'B10'], ['Resultado_neto', 'B8'], ['Ventas', 'B3']]);
    return { spec: Object.assign(book(cells, null, 'A1'), { names: { [nm[0]]: 'Drills!' + nm[1] } }), txt: `Ve a la celda llamada «${nm[0]}» con el cuadro Ir a (escribe el nombre).`, keys: `F5, ${nm[0]}, Enter`, need: ['goto'], ok: () => XL.active() === nm[1] }; } };
D['buscar'] = { dia: 6, nombre: 'Buscar', teclas: 'Ctrl+B → texto → Enter → Esc', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn); const cells = {}; const names = PROD.slice().sort(() => rn() - 0.5); names.forEach((p, i) => { cells['A' + (i + 2)] = p; cells['B' + (i + 2)] = String(R_.r(10, 99)); }); cells.A1 = { v: 'Producto', b: true }; const t = R_.pick(names.slice(4)); const row = names.indexOf(t) + 2;
    return { spec: book(cells, null, 'A1'), txt: `Encuentra «${t}» en la lista.`, keys: `Ctrl+B, ${t}, Enter, Esc`, need: ['find'], ok: () => XL.active() === 'A' + row }; } };
D['reemplazar'] = { dia: 6, nombre: 'Reemplazar', teclas: 'Ctrl+L → buscar, Tab, reemplazar, Enter', t: 12, opt: 5,
  gen(rn) { const R_ = mk(rn); const w = R_.pick([['Amortizacion', 'Amortización'], ['Depreciacion', 'Depreciación'], ['Credito', 'Crédito']]); const cells = {}; const n = R_.r(3, 6);
    for (let i = 0; i < n; i++) cells['A' + (2 + i * 2)] = w[0] + ' ' + ['del ejercicio', 'acumulada', 'fiscal', 'contable', 'prevista', 'real'][i];
    return { spec: book(cells, { colW: { A: 220 } }, 'A1'), txt: `«${w[0]}» va con tilde. Corrige las ${n} apariciones de golpe.`, keys: `Ctrl+L, ${w[0]}, Tab, ${w[1]}, Enter`, need: ['replaceAll'], ok: () => XL.allCells().every(x => !(x.v || '').includes(w[0])) }; } };
D['rastrear'] = { dia: 6, nombre: 'Rastrear precedentes (flechas)', teclas: 'Alt, U → Rastrear precedentes', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn); const cells = auditSheet(R_); const c = R_.pick(['B5', 'B8', 'B10']);
    return { spec: book(cells, null, c), txt: `Dibuja las flechas de los precedentes de ${c} con la cinta de Fórmulas.`, keys: 'Alt, U, letras de Rastrear precedentes', need: ['tracePrec'], ok: () => (XL.sheet().arrows || []).length > 0 }; } };
D['quitar-flechas'] = { dia: 6, nombre: 'Quitar flechas', teclas: 'Alt, U → Quitar flechas', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn); const cells = auditSheet(R_);
    return { spec: book(cells, null, 'B8'), pre: () => { XL.sheet().arrows = [{ r1: 4, c1: 1, r2: 7, c2: 1 }, { r1: 6, c1: 1, r2: 7, c2: 1 }]; XL.refresh(); }, txt: 'Hay flechas de auditoría por toda la hoja. Quítalas con la cinta de Fórmulas.', keys: 'Alt, U, letras de Quitar flechas', need: ['removeArrows'], ok: () => !(XL.sheet().arrows || []).length }; } };

/* ======================= DÍA 7: datos ======================= */
function clients(R_, n) { const cells = { A1: { v: 'Cliente', b: true }, B1: { v: 'Ciudad', b: true }, C1: { v: 'Ventas', b: true } }; const kinds = ['Bar', 'Churrería', 'Hotel', 'Cafetería']; for (let i = 0; i < n; i++) { cells['A' + (i + 2)] = R_.pick(kinds) + ' ' + ['Sol', 'Luna', 'Pepa', 'Manolo', 'Plaza', 'Rocío', 'Feria', 'Norte', 'Puerto', 'Alba'][i % 10] + ' ' + (i + 1); cells['B' + (i + 2)] = R_.pick(CITY.slice(0, 4)); cells['C' + (i + 2)] = String(R_.r(5, 250)); } return cells; }
D['filtro'] = { dia: 7, nombre: 'Activar el filtro', teclas: 'Ctrl+Mayús+L', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn); const cells = clients(R_, 10);
    return { spec: book(cells, { colW: { A: 170 } }, 'A' + R_.r(1, 6)), txt: 'Activa los filtros de la tabla de clientes.', keys: 'Ctrl+Mayús+L', need: ['filter'], ok: () => !!XL.sheet().af }; } };
D['filtro-valor'] = { dia: 7, nombre: 'Filtrar por un valor', teclas: 'Alt+↓ en el encabezado → Espacio en (Seleccionar todo) → ↓ → Espacio → Enter', t: 14, opt: 6,
  gen(rn) { const R_ = mk(rn); const cells = clients(R_, 10); const city = cells['B' + R_.r(2, 11)];
    return { spec: book(cells, { colW: { A: 170 } }, 'B1'), pre: () => { XL.sheet().af = { r: 0, c1: 0, c2: 2, r2: 10, crit: {} }; XL.refresh(); }, txt: `Deja visibles solo los clientes de ${city}.`, keys: 'Alt+↓, quita (Seleccionar todo) con Espacio, marca la ciudad con Espacio, Enter', need: ['filterApply'], ok: () => { const af = XL.sheet().af; return af && af.crit[1] && af.crit[1].length === 1 && af.crit[1][0] === city; } }; } };
D['ordenar'] = { dia: 7, nombre: 'Ordenar', teclas: 'Alt, D → Ordenar Z→A (o A→Z)', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn); const cells = clients(R_, 9); const desc = R_.r(0, 2) > 0;
    return { spec: book(cells, { colW: { A: 170 } }, 'C' + R_.r(2, 10)), txt: desc ? 'Ordena los clientes por ventas de mayor a menor (estás en la columna Ventas).' : 'Ordena los clientes por ventas de menor a mayor.', keys: desc ? 'Alt, D, letras de Ordenar Z→A' : 'Alt, D, letras de Ordenar A→Z', need: [desc ? 'sortDesc' : 'sortAsc'],
      ok: () => { const v = []; for (let i = 2; i <= 10; i++) v.push(V('C' + i)); return v.every((x, i) => i === 0 || (desc ? v[i - 1] >= x : v[i - 1] <= x)); } }; } };
D['tabla'] = { dia: 7, nombre: 'Convertir en tabla', teclas: 'Alt, B → Tabla → Enter (o Ctrl+T en pantalla completa)', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn); const cells = clients(R_, 8);
    return { spec: book(cells, { colW: { A: 170 } }, 'A' + R_.r(1, 5)), txt: 'Convierte el listado en una tabla de Excel.', keys: 'Alt, B, letra de Tabla, Enter', need: ['table'], ok: () => (XL.sheet().tables || []).length === 1 }; } };
D['alt-enter'] = { dia: 7, nombre: 'Dos líneas en una celda', teclas: 'Alt+Enter', t: 10, opt: 3,
  gen(rn) { const R_ = mk(rn); const a = R_.pick(['Ventas', 'Clientes', 'Margen']), b = R_.pick(['2026E', '€m', 'top 10']);
    return { spec: book({}, null, 'B2'), txt: `Escribe «${a}» y, en una segunda línea de la misma celda, «${b}».`, keys: `${a}, Alt+Enter, ${b}, Enter`, need: ['altEnter'], ok: () => R('B2') === a + '\n' + b }; } };
D['nota'] = { dia: 7, nombre: 'Añadir una nota', teclas: 'Mayús+F2 → texto → Enter', t: 10, opt: 3,
  gen(rn) { const R_ = mk(rn); const cells = clients(R_, 6); const r = R_.r(2, 7); const t = R_.pick(['Revisar', 'Cliente clave', 'Ojo: impago 2025']);
    return { spec: book(cells, { colW: { A: 170 } }, 'C' + r), txt: `Deja una nota en C${r} que diga «${t}».`, keys: `Mayús+F2, ${t}, Enter`, need: ['note'], ok: () => (C('C' + r).note || '').toLowerCase() === t.toLowerCase() }; } };

/* ======================= DÍA 8: hojas y pegado especial ======================= */
function twoSheets(R_, n) { const names = ['Resumen', 'Comps', 'P&L', 'Balance', 'DCF', 'Flujos'].slice(0, n || 4); return { file: 'Drills_de_Marta.xlsx', sheets: names.map(nm => ({ name: nm, cells: { A1: { v: nm, b: true }, A3: 'Dato', B3: String(R_.r(10, 99)) } })) }; }
D['hoja-nueva'] = { dia: 8, nombre: 'Insertar hoja', teclas: 'Mayús+F11', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn); const sp = twoSheets(R_, R_.r(2, 3)); const n = sp.sheets.length;
    return { spec: sp, txt: 'Crea una hoja nueva.', keys: 'Mayús+F11', need: ['newSheet'], ok: () => XL.wb.sheets.length === n + 1 }; } };
D['hoja-cambiar'] = { dia: 8, nombre: 'Cambiar de hoja', teclas: 'Ctrl+AvPág / Ctrl+RePág (en el navegador: Ctrl+Alt+AvPág / RePág)', t: 4, opt: 2,
  gen(rn) { const R_ = mk(rn); const sp = twoSheets(R_, 4); const from = R_.r(1, 2), to = from + (R_.r(0, 1) ? 1 : -1); sp.start = from; const target = sp.sheets[to].name;
    return { spec: sp, txt: `Ve a la hoja «${target}» (está a la ${to > from ? 'derecha' : 'izquierda'}).`, keys: to > from ? 'Ctrl+AvPág (Ctrl+Alt+AvPág)' : 'Ctrl+RePág (Ctrl+Alt+RePág)', need: ['sheet'], ok: () => XL.sheetName() === target }; } };
D['pegar-valores'] = { dia: 8, nombre: 'Pegar valores', teclas: 'Ctrl+C → Ctrl+Alt+V → V → Enter', t: 10, opt: 5, needAll: true,
  gen(rn) { const R_ = mk(rn); const a = R_.r(10, 60), b = R_.r(5, 40); const cells = { A1: { v: 'Flujo', b: true }, B2: String(a), B3: String(b), A4: 'FCL', B4: { v: '=B2-B3', b: true }, D3: { v: 'Pega aquí como valor ↓', i: true } };
    return { spec: book(cells, null, 'B4'), txt: 'Copia el flujo de B4 y pégalo en D4 como VALOR, no como fórmula.', keys: 'Ctrl+C, ve a D4, Ctrl+Alt+V, V, Enter', need: ['copy', 'pasteValues'], ok: () => near(V('D4'), a - b) && !R('D4').startsWith('=') }; } };
D['pegar-formatos'] = { dia: 8, nombre: 'Pegar formatos', teclas: 'Ctrl+C → Ctrl+Alt+V → R → Enter', t: 10, opt: 5, needAll: true,
  gen(rn) { const R_ = mk(rn); const cells = { A1: { v: 'Con formato', b: true }, B2: { v: String(R_.r(10, 99)), color: BLUE, b: true, nf: { t: 'num', d: 1 } }, B4: { v: 'Sin formato' }, C4: String(R_.r(10, 99)) };
    return { spec: book(cells, null, 'B2'), txt: 'Copia el formato de B2 (azul, negrita, un decimal) y pégalo solo como formato en C4.', keys: 'Ctrl+C, ve a C4, Ctrl+Alt+V, R, Enter', need: ['copy', 'pasteFormats'], ok: () => C('C4').color === BLUE && C('C4').b && C('C4').nf && C('C4').nf.d === 1 }; } };
D['transponer'] = { dia: 8, nombre: 'Pegar transponiendo', teclas: 'Ctrl+C → Ctrl+Alt+V → E (Transponer) → Enter', t: 12, opt: 6, needAll: true,
  gen(rn) { const R_ = mk(rn); const cells = { A1: { v: 'Años en columna', b: true } }; YRS.forEach((y, i) => cells['A' + (i + 2)] = y); cells.C1 = { v: 'Pégalos en fila desde C2 →', i: true };
    return { spec: book(cells, null, 'A2:A6'), txt: 'Los años están en columna (A2:A6). Cópialos y pégalos en fila desde C2.', keys: 'Ctrl+C, ve a C2, Ctrl+Alt+V, E, Enter', need: ['copy', 'transpose'], ok: () => YRS.every((y, i) => R(XL.CL(2 + i) + '2') === y) }; } };
D['renombrar'] = { dia: 8, nombre: 'Cambiar el nombre de la hoja', teclas: 'Alt, O → Formato → Cambiar el nombre de la hoja', t: 12, opt: 6,
  gen(rn) { const R_ = mk(rn); const nm = R_.pick(['DCF', 'Sensibilidad', 'Outputs', 'Comps']);
    return { spec: { file: 'Drills_de_Marta.xlsx', sheets: [{ name: 'Hoja' + R_.r(2, 9), cells: { A1: 'Hoja recién creada' } }] }, txt: `Ponle a la hoja el nombre «${nm}».`, keys: `Alt, O, letras de Formato, letra de Cambiar el nombre, ${nm}, Enter`, need: ['renameSheet'], ok: () => XL.sheetName() === nm }; } };
D['tabla-datos'] = { dia: 8, nombre: 'Tabla de datos (sensibilidad)', teclas: 'Alt, D → Análisis de hipótesis → Tabla de datos → celdas de entrada', t: 25, opt: 12, reps: 2,
  gen(rn) { const R_ = mk(rn); const base = R_.r(80, 140);
    const cells = { A1: { v: 'Valor = FCL / (WACC − g)', b: true }, A2: 'FCL', B2: String(base), A3: 'WACC', B3: { v: '9%', color: BLUE, nf: { t: 'pct', d: 1 } }, A4: 'g', B4: { v: '2%', color: BLUE, nf: { t: 'pct', d: 1 } }, A5: { v: 'Valor', b: true }, B5: { v: '=B2/(B3-B4)', nf: { t: 'num', d: 0 } },
      D7: '=B5', E7: { v: '1,5%', nf: { t: 'pct', d: 1 } }, F7: { v: '2%', nf: { t: 'pct', d: 1 } }, G7: { v: '2,5%', nf: { t: 'pct', d: 1 } }, D8: { v: '8%', nf: { t: 'pct', d: 1 } }, D9: { v: '9%', nf: { t: 'pct', d: 1 } }, D10: { v: '10%', nf: { t: 'pct', d: 1 } }, C6: { v: 'WACC ↓ · g →', i: true } };
    return { spec: book(cells, { colW: { A: 120 } }, 'D7:G10'), txt: 'Ya está seleccionado D7:G10. Monta la tabla de datos: la g va en la fila de arriba (B4) y el WACC en la columna (B3).', keys: 'Alt, D, letras de Análisis de hipótesis, Tabla de datos; fila: B4, Tab, columna: B3, Enter', need: ['dataTable'], ok: () => near(V('E8'), base / (0.08 - 0.015)) && near(V('G10'), base / (0.10 - 0.025)) }; } };

/* ======================= DÍA 9: outputs ======================= */
D['repetir-f4'] = { dia: 9, nombre: 'Repetir la última acción', teclas: 'F4 (fuera de una fórmula)', t: 9, opt: 5, needAll: true,
  gen(rn) { const R_ = mk(rn), b = block(R_, { c0: 0, h: 9, w: 4 }); const rows = [b.r0 + 1, b.r0 + 3, b.r0 + 5, b.r0 + 7].filter(r => r <= b.r1);
    return { spec: book(b.cells, { colW: colW(0) }, A(rows[0], 0)), txt: `Pon en negrita ${rows.map(r => 'A' + (r + 1)).join(', ')}: la primera con Ctrl+2 y las demás repitiendo con F4.`, keys: 'Ctrl+2, ↓↓, F4, ↓↓, F4…', need: ['bold', 'repeat'], ok: () => rows.every(r => C('A' + (r + 1)).b) }; } };
D['grafico'] = { dia: 9, nombre: 'Gráfico rápido', teclas: 'Alt+F1', t: 4, opt: 1,
  gen(rn) { const R_ = mk(rn); const cells = { A1: { v: 'Rangos de valoración (€m)', b: true }, A2: { v: 'Método', b: true }, B2: { v: 'Mín.', b: true }, C2: { v: 'Máx.', b: true } }; ['Comps', 'Transacciones', 'DCF', 'LBO'].forEach((m, i) => { const lo = R_.r(700, 1000); cells['A' + (i + 3)] = m; cells['B' + (i + 3)] = String(lo); cells['C' + (i + 3)] = String(lo + R_.r(150, 400)); });
    return { spec: book(cells, null, 'A2:C6'), txt: 'Con la tabla seleccionada, crea un gráfico al instante.', keys: 'Alt+F1', need: ['chart'], ok: () => (XL.sheet().charts || []).length > 0 }; } };
D['cuadricula'] = { dia: 9, nombre: 'Quitar las líneas de cuadrícula', teclas: 'Alt, N → Líneas de cuadrícula', t: 8, opt: 4,
  gen(rn) { const R_ = mk(rn), b = block(R_);
    return { spec: book(b.cells, { colW: colW(b.c0) }, 'A1'), txt: 'Bruno no quiere ver ni una línea de cuadrícula. Quítalas desde la cinta Vista.', keys: 'Alt, N, letras de Líneas de cuadrícula', need: ['gridlines'], ok: () => !!XL.sheet().noGrid }; } };
D['area-impresion'] = { dia: 9, nombre: 'Área de impresión', teclas: 'Alt, C → Área de impresión → Establecer', t: 9, opt: 5,
  gen(rn) { const R_ = mk(rn), b = block(R_);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(b.r0, b.c0) + ':' + A(b.r1, b.c1)), txt: 'Fija la selección como área de impresión (cinta Disposición de página).', keys: 'Alt, C, letras de Área de impresión, Establecer', need: ['printArea'], ok: () => { const p = XL.sheet().pa; return p && p.r1 === b.r0 && p.c1 === b.c0 && p.r2 === b.r1 && p.c2 === b.c1; } }; } };
D['guardar'] = { dia: 9, nombre: 'Guardar', teclas: 'Ctrl+G', t: 3, opt: 1,
  gen(rn) { const R_ = mk(rn), b = block(R_);
    return { spec: book(b.cells, { colW: colW(b.c0) }, A(b.r0, b.c0)), txt: 'Guarda el libro. Ahora. Kevin acaba de perder una tarde entera por no hacerlo.', keys: 'Ctrl+G', need: ['save'], ok: () => true }; } };
const isFormula = r => R(r).startsWith('=');
const TXv = r => { const v = V(r); return v == null ? '' : String(v); };

/* ======================= Temario MO-230 (Excel for Business Finance) =======================
   Fórmulas del examen escritas a teclado. «opt» es aproximado: la longitud de la fórmula. */
const fx = (r, re) => re.test(R(r).replace(/\s/g, '').toUpperCase());
const CUENTAS = [['430', 'Clientes'], ['400', 'Proveedores'], ['572', 'Bancos'], ['700', 'Ventas'], ['600', 'Compras'], ['640', 'Sueldos y salarios'], ['621', 'Arrendamientos'], ['628', 'Suministros']];
function diario(R_, n) { // libro diario: cuenta, concepto, importe
  const cells = { A1: { v: 'Cuenta', b: true }, B1: { v: 'Concepto', b: true }, C1: { v: 'Importe', b: true, al: 'r' } }; const rows = [];
  const pool = CUENTAS.slice().sort(() => R_.rnd() - 0.5).slice(0, 4);
  for (let i = 0; i < n; i++) { const [cta, nom] = R_.pick(pool); const imp = R_.r(5, 90) * 10; rows.push([cta, imp]); cells['A' + (i + 2)] = cta; cells['B' + (i + 2)] = nom; cells['C' + (i + 2)] = { v: String(imp), nf: { t: 'num', d: 0 } }; }
  return { cells, rows, pool, last: n + 1 };
}
D['sumar-si'] = { dia: 4, nombre: 'SUMAR.SI: saldo de una cuenta', teclas: '=SUMAR.SI(rango;criterio;rango_suma)', t: 30, opt: 30, temario: 'MO-230 · Análisis con fórmulas',
  gen(rn) { const R_ = mk(rn), d = diario(R_, R_.r(8, 12)); const [cta, nom] = d.pool[0]; const tot = d.rows.filter(x => x[0] === cta).reduce((s, x) => s + x[1], 0);
    d.cells.E1 = { v: 'Cuenta', b: true }; d.cells.F1 = { v: 'Saldo', b: true, al: 'r' }; d.cells.E2 = cta;
    return { spec: book(d.cells, { colW: { A: 70, B: 150, E: 70 } }, 'F2'), txt: `En F2, el saldo de la cuenta ${cta} (${nom}): suma de C2:C${d.last} solo donde A2:A${d.last} sea igual a E2.`, keys: `=SUMAR.SI(A2:A${d.last};E2;C2:C${d.last}) → Enter`, need: [], ok: () => fx('F2', /^=SUMAR\.SI\(/) && near(V('F2'), tot) }; } };
D['contar-si'] = { dia: 4, nombre: 'CONTAR.SI: cuántos apuntes', teclas: '=CONTAR.SI(rango;criterio)', t: 25, opt: 22, temario: 'MO-230 · Marcar valores fuera de rango',
  gen(rn) { const R_ = mk(rn), d = diario(R_, R_.r(8, 12)); const lim = R_.pick([300, 400, 500]); const n = d.rows.filter(x => x[1] > lim).length;
    d.cells.E1 = { v: `Apuntes > ${lim}`, b: true };
    return { spec: book(d.cells, { colW: { A: 70, B: 150, E: 120 } }, 'E2'), txt: `En E2, cuenta cuántos importes de C2:C${d.last} son mayores que ${lim} (el auditor revisa todos esos).`, keys: `=CONTAR.SI(C2:C${d.last};">${lim}") → Enter`, need: [], ok: () => fx('E2', /^=CONTAR\.SI\(/) && V('E2') === n }; } };
D['buscarx'] = { dia: 4, nombre: 'BUSCARX: traer el nombre de la cuenta', teclas: '=BUSCARX(valor;rango_búsqueda;rango_resultado)', t: 30, opt: 26, temario: 'MO-230 · Análisis con fórmulas',
  gen(rn) { const R_ = mk(rn); const cells = { A1: { v: 'Plan de cuentas', b: true }, A2: { v: 'Código', b: true }, B2: { v: 'Cuenta', b: true } };
    CUENTAS.forEach(([c, n], i) => { cells['A' + (i + 3)] = c; cells['B' + (i + 3)] = n; }); const [c, n] = R_.pick(CUENTAS);
    cells.D2 = { v: 'Código', b: true }; cells.E2 = { v: 'Nombre', b: true }; cells.D3 = c;
    return { spec: book(cells, { colW: { A: 70, B: 150, D: 70, E: 150 } }, 'E3'), txt: `En E3, trae el nombre de la cuenta ${c} desde el plan de cuentas (A3:B10) con BUSCARX.`, keys: '=BUSCARX(D3;A3:A10;B3:B10) → Enter', need: [], ok: () => fx('E3', /^=BUSCARX\(/) && V('E3') === n }; } };
D['ratio'] = { dia: 6, nombre: 'Ratio de liquidez señalando celdas', teclas: '= flechas / flechas Enter', t: 15, opt: 8, temario: 'MO-230 · Ratios financieros',
  gen(rn) { const R_ = mk(rn); const ac = R_.r(150, 400), pc = R_.r(80, 260), pt = R_.r(300, 700), pn = R_.r(200, 600);
    const kind = R_.pick([['Liquidez (activo corriente / pasivo corriente)', 'B2', 'B3', ac / pc], ['Endeudamiento (pasivo total / patrimonio neto)', 'B4', 'B5', pt / pn]]);
    const cells = { A1: { v: 'Churros Ferrán (€m)', b: true }, A2: 'Activo corriente', B2: String(ac), A3: 'Pasivo corriente', B3: String(pc), A4: 'Pasivo total', B4: String(pt), A5: 'Patrimonio neto', B5: String(pn), A7: { v: kind[0], b: true } };
    return { spec: book(cells, { colW: { A: 320 } }, 'B7'), txt: `En B7, calcula el ratio de ${kind[0].toLowerCase()} señalando las celdas con las flechas.`, keys: `= ${kind[1]} / ${kind[2]} con flechas → Enter`, need: ['point'], ok: () => near(V('B7'), kind[3]) && R('B7').replace(/\$/g, '').replace(/\s/g, '') === `=${kind[1]}/${kind[2]}` }; } };
D['espacios-mayusc'] = { dia: 7, nombre: 'Limpiar texto: ESPACIOS y MAYUSC', teclas: '=MAYUSC(ESPACIOS(celda))', t: 20, opt: 22, temario: 'MO-230 · Transformar datos con funciones de texto',
  gen(rn) { const R_ = mk(rn); const cells = { A1: { v: 'Cliente (tal cual viene)', b: true }, B1: { v: 'Cliente limpio', b: true } }; const raw = [];
    for (let i = 0; i < 6; i++) { const n = R_.pick(['bar el sol', 'churrería la plaza', 'hotel triana', 'cafetería alba', 'catering del carmen', 'bar manolo']); const t = '  ' + n.replace(' ', '   ') + ' '; raw.push(t); cells['A' + (i + 2)] = "'" + t; }
    const r = R_.r(2, 7); const want = raw[r - 2].replace(/ +/g, ' ').trim().toUpperCase();
    return { spec: book(cells, { colW: { A: 230, B: 230 } }, 'B' + r), txt: `En B${r}, deja el nombre de A${r} sin espacios sobrantes y en mayúsculas.`, keys: `=MAYUSC(ESPACIOS(A${r})) → Enter`, need: [], ok: () => V('B' + r) === want && isFormula('B' + r) }; } };
D['izquierda'] = { dia: 7, nombre: 'Separar un código: IZQUIERDA / DERECHA', teclas: '=IZQUIERDA(celda;n) · =DERECHA(celda;n)', t: 20, opt: 18, temario: 'MO-230 · Dividir y extraer valores',
  gen(rn) { const R_ = mk(rn); const cells = { A1: { v: 'Referencia', b: true }, B1: { v: 'Cuenta', b: true }, C1: { v: 'Nº factura', b: true } }; const refs = [];
    for (let i = 0; i < 6; i++) { const ref = R_.pick(CUENTAS)[0] + '-' + String(R_.r(1000, 9999)); refs.push(ref); cells['A' + (i + 2)] = ref; }
    const r = R_.r(2, 7), left = R_.r(0, 1) === 1; const want = left ? refs[r - 2].slice(0, 3) : refs[r - 2].slice(-4);
    return { spec: book(cells, { colW: { A: 120 } }, (left ? 'B' : 'C') + r), txt: left ? `En B${r}, saca los 3 primeros caracteres de A${r} (la cuenta).` : `En C${r}, saca los 4 últimos caracteres de A${r} (el número de factura).`, keys: left ? `=IZQUIERDA(A${r};3) → Enter` : `=DERECHA(A${r};4) → Enter`, need: [], ok: () => TXv((left ? 'B' : 'C') + r) === want && isFormula((left ? 'B' : 'C') + r) }; } };
D['contara'] = { dia: 7, nombre: 'CONTARA y CONTAR.BLANCO', teclas: '=CONTARA(rango) · =CONTAR.BLANCO(rango)', t: 20, opt: 20, temario: 'MO-230 · Verificar la integridad de los datos',
  gen(rn) { const R_ = mk(rn); const cells = { A1: { v: 'Factura', b: true }, B1: { v: 'Fecha de cobro', b: true } }; let filled = 0, n = R_.r(8, 12);
    for (let i = 0; i < n; i++) { cells['A' + (i + 2)] = 'F-' + (100 + i); if (R_.rnd() < 0.6) { cells['B' + (i + 2)] = "'" + R_.r(1, 28) + '/' + R_.r(1, 12) + '/2026'; filled++; } }
    const blank = R_.r(0, 1) === 1, last = n + 1; cells.D1 = { v: blank ? 'Pendientes de cobro' : 'Cobradas', b: true };
    return { spec: book(cells, { colW: { B: 120, D: 160 } }, 'D2'), txt: blank ? `En D2, cuenta las facturas sin fecha de cobro (celdas vacías de B2:B${last}).` : `En D2, cuenta las facturas con fecha de cobro (celdas no vacías de B2:B${last}).`, keys: blank ? `=CONTAR.BLANCO(B2:B${last}) → Enter` : `=CONTARA(B2:B${last}) → Enter`, need: [], ok: () => V('D2') === (blank ? n - filled : filled) && fx('D2', blank ? /^=CONTAR\.BLANCO\(/ : /^=CONTARA\(/) }; } };
D['pago'] = { dia: 8, nombre: 'PAGO: cuota de un préstamo', teclas: '=PAGO(tasa/12;nº cuotas;-importe)', t: 30, opt: 20, temario: 'MO-230 · Préstamos y cuadro de amortización',
  gen(rn) { const R_ = mk(rn); const tasa = R_.pick([3, 4, 4.5, 5, 6]), anos = R_.pick([3, 4, 5]), imp = R_.r(20, 90) * 1000;
    const cells = { A1: { v: 'Préstamo de la freidora industrial', b: true }, A2: 'Tipo anual', B2: { v: String(tasa).replace('.', ',') + '%', color: BLUE, nf: { t: 'pct', d: 1 } }, A3: 'Años', B3: { v: String(anos), color: BLUE }, A4: 'Importe', B4: { v: String(imp), color: BLUE, nf: { t: 'num', d: 0 } }, A6: { v: 'Cuota mensual', b: true } };
    const r = tasa / 100 / 12, n = anos * 12, want = imp * r / (1 - Math.pow(1 + r, -n));
    return { spec: book(cells, { colW: { A: 200 } }, 'B6'), txt: 'En B6, la cuota mensual en positivo: tipo mensual (B2/12), nº de cuotas (B3*12) e importe con signo menos (-B4).', keys: '=PAGO(B2/12;B3*12;-B4) → Enter', need: [], ok: () => fx('B6', /^=PAGO\(/) && Math.abs(V('B6') - want) < 0.01 }; } };
D['pagoint'] = { dia: 8, nombre: 'PAGOINT y PAGOPRIN: intereses y capital', teclas: '=PAGOINT(tasa;periodo;nper;-va) · =PAGOPRIN(...)', t: 35, opt: 26, temario: 'MO-230 · Préstamos y cuadro de amortización',
  gen(rn) { const R_ = mk(rn); const tasa = R_.pick([4, 5, 6]), imp = R_.r(20, 60) * 1000, n = 36, per = R_.r(1, 12);
    const cells = { A1: { v: 'Cuadro de amortización (36 cuotas)', b: true }, A2: 'Tipo mensual', B2: { v: '=' + String(tasa) + '%/12', color: BLUE, nf: { t: 'pct', d: 2 } }, A3: 'Nº de cuotas', B3: { v: '36', color: BLUE }, A4: 'Importe', B4: { v: String(imp), color: BLUE, nf: { t: 'num', d: 0 } }, A6: { v: 'Cuota nº', b: true }, B6: { v: String(per), color: BLUE }, A7: { v: 'Intereses', b: true }, A8: { v: 'Capital amortizado', b: true } };
    const r = tasa / 100 / 12, p = imp * r / (1 - Math.pow(1 + r, -n)); let bal = imp; for (let i = 1; i < per; i++) bal = bal * (1 + r) - p; const it = bal * r;
    const capital = R_.r(0, 1) === 1, cell = capital ? 'B8' : 'B7', want = capital ? p - it : it;
    return { spec: book(cells, { colW: { A: 200 } }, cell), txt: capital ? `En B8, el capital que se amortiza en la cuota B6 (en positivo).` : `En B7, los intereses de la cuota B6 (en positivo).`, keys: capital ? '=PAGOPRIN(B2;B6;B3;-B4) → Enter' : '=PAGOINT(B2;B6;B3;-B4) → Enter', need: [], ok: () => fx(cell, capital ? /^=PAGOPRIN\(/ : /^=PAGOINT\(/) && Math.abs(V(cell) - want) < 0.01 }; } };

D['vf-va'] = { dia: 8, nombre: 'VF y VA: valor temporal del dinero', teclas: '=VF(tasa;nper;pago;-va) · =VA(tasa;nper;pago;-vf)', t: 30, opt: 18, temario: 'MO-230 · Valor temporal del dinero',
  gen(rn) { const R_ = mk(rn); const tasa = R_.pick([3, 4, 5, 6, 7]), n = R_.pick([5, 8, 10]), cap = R_.r(10, 90) * 1000, fut = R_.r(0, 1) === 1;
    const cells = { A1: { v: fut ? 'Caja que Bastida deja invertida' : 'Cobro aplazado de la venta', b: true }, A2: 'Tipo anual', B2: { v: tasa + '%', color: BLUE, nf: { t: 'pct', d: 1 } }, A3: 'Años', B3: { v: String(n), color: BLUE }, A4: fut ? 'Importe hoy' : 'Importe dentro de ' + n + ' años', B4: { v: String(cap), color: BLUE, nf: { t: 'num', d: 0 } }, A6: { v: fut ? 'Valor futuro' : 'Valor actual', b: true } };
    const want = fut ? cap * Math.pow(1 + tasa / 100, n) : cap / Math.pow(1 + tasa / 100, n);
    return { spec: book(cells, { colW: { A: 220 } }, 'B6'), txt: fut ? 'En B6, cuánto valdrá el importe de B4 al cabo de B3 años (en positivo, sin pagos periódicos).' : 'En B6, cuánto vale hoy el importe de B4 que se cobra dentro de B3 años (en positivo).', keys: fut ? '=VF(B2;B3;0;-B4) → Enter' : '=VA(B2;B3;0;-B4) → Enter', need: [], ok: () => fx('B6', fut ? /^=VF\(/ : /^=VA\(/) && Math.abs(V('B6') - want) < 0.01 }; } };
D['vna-tir'] = { dia: 8, nombre: 'VNA y TIR de una inversión', teclas: '=VNA(tasa;flujos)+inversión · =TIR(flujos)', t: 30, opt: 20, temario: 'MO-230 · Análisis de inversiones',
  gen(rn) { const R_ = mk(rn); const inv = R_.r(80, 150), f = [0, 0, 0, 0, 0].map(() => R_.r(20, 45)), w = R_.pick([8, 9, 10]);
    const cells = { A1: { v: 'Nueva planta de porras (€m)', b: true }, A2: 'Tasa de descuento', B2: { v: w + '%', color: BLUE, nf: { t: 'pct', d: 0 } }, A4: 'Año', A5: 'Flujo' };
    ['0', '1', '2', '3', '4', '5'].forEach((y, i) => { cells[XL.CL(i + 1) + '4'] = { v: y, b: true, al: 'r' }; cells[XL.CL(i + 1) + '5'] = { v: String(i ? f[i - 1] : -inv), color: BLUE }; });
    const npv = r => f.reduce((s, x, i) => s + x / Math.pow(1 + r, i + 1), 0) - inv; const tir = R_.r(0, 1) === 1;
    cells.A7 = { v: tir ? 'TIR' : 'VAN', b: true };
    const irr = () => { let lo = -0.9, hi = 1; for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; if (npv(m) > 0) lo = m; else hi = m; } return lo; };
    const want = tir ? irr() : npv(w / 100);
    return { spec: book(cells, { colW: { A: 160 } }, 'B7'), txt: tir ? 'En B7, la TIR de los flujos B5:G5.' : 'En B7, el VAN: VNA de los flujos de los años 1 a 5 (C5:G5) más la inversión del año 0 (B5, ya en negativo).', keys: tir ? '=TIR(B5:G5) → Enter' : '=VNA(B2;C5:G5)+B5 → Enter', need: [], ok: () => fx('B7', tir ? /^=TIR\(/ : /^=VNA\(/) && Math.abs(V('B7') - want) < (tir ? 1e-4 : 0.01) }; } };
D['nper'] = { dia: 8, nombre: 'NPER: cuántas cuotas', teclas: '=NPER(tasa;-pago;va)', t: 25, opt: 18, temario: 'MO-230 · Escenarios de préstamo',
  gen(rn) { const R_ = mk(rn); const tasa = R_.pick([4, 5, 6]), imp = R_.r(20, 60) * 1000, cuota = R_.r(8, 15) * 100;
    const cells = { A1: { v: '¿Cuánto tardamos en devolverlo?', b: true }, A2: 'Tipo anual', B2: { v: tasa + '%', color: BLUE, nf: { t: 'pct', d: 1 } }, A3: 'Importe', B3: { v: String(imp), color: BLUE, nf: { t: 'num', d: 0 } }, A4: 'Cuota mensual', B4: { v: String(cuota), color: BLUE, nf: { t: 'num', d: 0 } }, A6: { v: 'Nº de cuotas', b: true } };
    const r = tasa / 100 / 12, want = -Math.log(1 - r * imp / cuota) / Math.log(1 + r);
    return { spec: book(cells, { colW: { A: 200 } }, 'B6'), txt: 'En B6, cuántas cuotas mensuales hacen falta: tipo mensual (B2/12), cuota con signo menos (-B4) e importe (B3).', keys: '=NPER(B2/12;-B4;B3) → Enter', need: [], ok: () => fx('B6', /^=NPER\(/) && Math.abs(V('B6') - want) < 0.01 }; } };
D['desviacion'] = { dia: 6, nombre: 'Presupuesto contra real', teclas: '=(real-presupuesto)/presupuesto y Ctrl+J', t: 30, opt: 22, temario: 'MO-230 · Análisis de desviaciones',
  gen(rn) { const R_ = mk(rn); const cells = { A1: { v: 'Churros Ferrán – Presupuesto vs real (€m)', b: true }, A2: { v: 'Partida', b: true }, B2: { v: 'Presupuesto', b: true, al: 'r' }, C2: { v: 'Real', b: true, al: 'r' }, D2: { v: 'Desv. %', b: true, al: 'r' } };
    const rows = ['Ingresos', 'Harina', 'Aceite', 'Personal', 'Energía', 'Marketing']; const pr = [], re = [];
    rows.forEach((l, i) => { const p = R_.r(20, 200), x = Math.round(p * (0.8 + R_.rnd() * 0.4)); pr.push(p); re.push(x); cells['A' + (i + 3)] = l; cells['B' + (i + 3)] = { v: String(p), color: BLUE }; cells['C' + (i + 3)] = { v: String(x), color: BLUE }; });
    return { spec: book(cells, { colW: { A: 140 } }, 'D3'), txt: 'En D3:D8, la desviación de cada partida: (Real − Presupuesto) / Presupuesto. Escribe la de D3 y rellena hacia abajo.', keys: '=(C3-B3)/B3 → Enter, selecciona D3:D8 → Ctrl+J', need: [], ok: () => rows.every((l, i) => near(V('D' + (i + 3)), (re[i] - pr[i]) / pr[i])) }; } };
D['marcar-si'] = { dia: 6, nombre: 'Marcar desviaciones con SI', teclas: '=SI(ABS(celda)>umbral;"Revisar";"")', t: 30, opt: 30, temario: 'MO-230 · Marcar desviaciones sobre el umbral',
  gen(rn) { const R_ = mk(rn); const um = R_.pick([5, 10, 15]); const cells = { A1: { v: 'Desviaciones', b: true }, F1: { v: 'Umbral', b: true }, G1: { v: um + '%', color: BLUE, nf: { t: 'pct', d: 0 } }, A2: { v: 'Partida', b: true }, B2: { v: 'Desv. %', b: true }, C2: { v: 'Aviso', b: true } };
    const ds = []; ['Ingresos', 'Harina', 'Aceite', 'Personal', 'Energía'].forEach((l, i) => { const d = R_.r(-25, 25); ds.push(d / 100); cells['A' + (i + 3)] = l; cells['B' + (i + 3)] = { v: d + '%', nf: { t: 'pct', d: 0 } }; });
    const r = R_.r(3, 7), d = ds[r - 3], want = Math.abs(d) > um / 100 ? 'Revisar' : '';
    return { spec: book(cells, { colW: { A: 120 } }, 'C' + r), txt: `En C${r}, escribe «Revisar» si la desviación de B${r} supera el umbral de G1 en valor absoluto; si no, deja el texto vacío ("").`, keys: `=SI(ABS(B${r})>$G$1;"Revisar";"") → Enter`, need: [], ok: () => fx('C' + r, /^=SI\(/) && TXv('C' + r) === want }; } };
D['crecimiento'] = { dia: 9, nombre: 'Proyectar con una tasa de crecimiento', teclas: '=anterior*(1+$B$2) con F4, Ctrl+D', t: 30, opt: 18, temario: 'MO-230 · Proyecciones con tasas de crecimiento',
  gen(rn) { const R_ = mk(rn); const g = R_.pick([3, 4, 5, 6, 8]), base = R_.r(150, 400);
    const cells = { A1: { v: 'Proyección de ingresos (€m)', b: true }, A2: 'Crecimiento anual', B2: { v: g + '%', color: BLUE, nf: { t: 'pct', d: 0 } }, A4: { v: 'Año', b: true }, A5: 'Ingresos' };
    ['2025', '2026E', '2027E', '2028E', '2029E'].forEach((y, i) => { cells[XL.CL(i + 1) + '4'] = { v: y, b: true, al: 'r' }; }); cells.B5 = { v: String(base), color: BLUE };
    return { spec: book(cells, { colW: { A: 160 } }, 'C5'), txt: 'Proyecta C5:F5 creciendo cada año al ritmo de B2: escribe C5 con B2 fijado (F4) y rellena a la derecha.', keys: '=B5*(1+B2 → F4 → ) Enter, selecciona C5:F5 → Ctrl+D', need: [], ok: () => [2, 3, 4, 5].every(c => near(V(XL.CL(c) + '5'), base * Math.pow(1 + g / 100, c - 1))) && R('F5').includes('$B$2') }; } };

window.DRILLS = D;
/* generador pseudoaleatorio con semilla para que las repeticiones no se repitan */
window.RNG = function (seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e6) / 1e6; }; };
})();
