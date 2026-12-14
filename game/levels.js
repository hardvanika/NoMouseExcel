/* Capítulos de NO MOUSE: IB Analyst (canon: Bastida & Llorente Partners, Proyecto Porra, Churros Ferrán S.A.).
   Cada objetivo se valida con el estado real de la hoja (ok) y, si hace falta, con el atajo usado (need). */
(function () {
'use strict';
const V = (r, s) => XL.val(r, s);
const R = (r, s) => XL.raw(r, s);
const C = (r, s) => XL.cell(r, s);
const isF = (r, s) => R(r, s).startsWith('=');
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const cols = (a, b) => { const o = []; for (let c = XL.CI(a); c <= XL.CI(b); c++) o.push(XL.CL(c)); return o; };
const refs = (c1, c2, r1, r2) => { const o = []; for (const c of cols(c1, c2)) for (let r = r1; r <= r2; r++) o.push(c + r); return o; };
const all = (list, fn) => list.every(fn);
const findRow = (txt, from, to) => { for (let r = from || 1; r <= (to || 40); r++) { const v = R('A' + r); if (v && v.toLowerCase().includes(txt.toLowerCase())) return r; } return 0; };
const YEARS5 = ['2026E', '2027E', '2028E', '2029E', '2030E'];

/* ---------- datos del deal ---------- */
const COMPS = [
  ['Gofres Bravo', 412, 446, 62, 620], ['Masas del Norte', 288, 301, 41, 370], ['Panadería Industrial Lusitana', 655, 702, 95, 905],
  ['Congelados Ibéricos', 1210, 1288, 170, 1530], ['Bollería Atlántica', 198, 219, 27, 260], ['Dulces Moncayo', 340, 352, 46, 400],
  ['Hojaldres del Sur', 265, 290, 39, 365], ['Frío Galaico', 870, 905, 118, 1120], ['Rosquillas Reales', 150, 171, 24, 245],
  ['Pastas Ampurdán', 505, 528, 70, 640], ['Croissantería Levante', 322, 349, 50, 480], ['Buñuelos Castilla', 230, 236, 29, 255],
];
const BLUE = '#0000ff';
function comps(stage) { // 'messy' | 'clean' | 'fmt'
  const c = {}, fmt = stage === 'fmt';
  c.A1 = { v: 'Proyecto Porra – Comparables cotizados (€m)', b: true };
  ['Empresa', 'Ingresos 24', 'Ingresos 25E', 'Crec.', 'EBITDA 25E', 'Margen', 'EV', 'EV/EBITDA'].forEach((h, i) => { c[XL.CL(i) + '3'] = { v: h, b: fmt, al: i ? 'r' : undefined }; });
  let rows = COMPS.slice();
  if (stage === 'messy') { rows.splice(3, 0, COMPS[2]); rows.splice(9, 0, COMPS[7]); }
  rows.forEach((x, i) => {
    const r = 4 + i, num = fmt ? { nf: { t: 'num', d: 0 }, color: BLUE } : {};
    c['A' + r] = x[0]; c['B' + r] = Object.assign({ v: x[1] }, num); c['C' + r] = Object.assign({ v: x[2] }, num);
    c['D' + r] = { v: `=C${r}/B${r}-1`, nf: fmt ? { t: 'pct', d: 1 } : undefined };
    if (stage === 'messy') { c['K' + r] = x[3]; if (i === 0) c['F' + r] = `=E${r}/C${r}`; }
    else { c['E' + r] = Object.assign({ v: x[3] }, num); c['F' + r] = { v: `=E${r}/C${r}`, nf: fmt ? { t: 'pct', d: 1 } : undefined }; }
    c['G' + r] = Object.assign({ v: x[4] }, num); c['H' + r] = { v: `=G${r}/E${r}`, nf: fmt ? { t: 'mult', d: 1 } : undefined };
  });
  const last = 3 + rows.length, mr = last + 2;
  c['A' + mr] = { v: 'Media', b: fmt }; c['B' + mr] = `=PROMEDIO(B4:B${last})`;
  if (stage !== 'messy') cols('C', 'H').forEach(L => { c[L + mr] = { v: `=PROMEDIO(${L}4:${L}${last})`, nf: fmt ? ({ D: { t: 'pct', d: 1 }, F: { t: 'pct', d: 1 }, H: { t: 'mult', d: 1 } }[L] || { t: 'num', d: 0 }) : undefined }; });
  if (stage === 'messy') c.K3 = 'EBITDA 25E';
  if (fmt) { c.A15 = Object.assign(c.A15 || {}, {}); }
  return c;
}
const compsW = { A: 196, B: 82, C: 88, D: 62, E: 84, F: 66, G: 74, H: 82, I: 96, K: 120, L: 64 };

function pl(stage) { // 'start' | 'final'
  const c = { A1: { v: 'Churros Ferrán – Cuenta de resultados proyectada (€m)', b: true }, A3: { v: '€m', b: true } };
  YEARS5.forEach((y, i) => { c[XL.CL(i + 1) + '3'] = { v: y, b: true, al: 'r' }; });
  const put = (r, label, arr, extra) => { c['A' + r] = Object.assign({ v: label }, extra || {}); arr && arr.forEach((n, i) => { c[XL.CL(i + 1) + r] = { v: n, color: BLUE, nf: { t: 'num', d: 0 } }; }); };
  put(4, 'Churros congelados', [182, 196, 211, 227, 244]);
  put(5, 'Porras y especialidades', [64, 70, 77, 84, 92]);
  put(6, 'Total ingresos', null, { b: true });
  put(8, 'Harina y materias primas', [58, 62, 67, 72, 77]);
  if (stage === 'start') {
    put(10, 'Personal', [41, 43, 45, 47, 49]); put(11, 'Energía', [17, 18, 19, 20, 21]);
    put(12, 'Total costes', null, { b: true }); put(14, 'EBITDA', null, { b: true });
    Object.assign(c, { G3: { v: 'Aux. (no imprimir)', al: 'r' }, G4: '0,93', G5: '1,07', G8: 'revisar', G10: 'tmp', G11: '¿ok?' });
  } else {
    put(9, 'Coste del aceite', [23, 25, 27, 29, 31]); put(10, 'Personal', [41, 43, 45, 47, 49]); put(11, 'Energía', [17, 18, 19, 20, 21]);
    put(12, 'Total costes', null, { b: true }); put(14, 'EBITDA', null, { b: true }); put(15, 'Margen EBITDA', null, { i: true });
    YEARS5.forEach((y, i) => { const L = XL.CL(i + 1); c[L + '6'] = { v: `=SUMA(${L}4:${L}5)`, nf: { t: 'num', d: 0 } }; c[L + '12'] = { v: `=SUMA(${L}8:${L}11)`, nf: { t: 'num', d: 0 } }; c[L + '14'] = { v: `=${L}6-${L}12`, nf: { t: 'num', d: 0 } }; c[L + '15'] = { v: `=${L}14/${L}6`, nf: { t: 'pct', d: 0 }, i: true }; });
    Object.assign(c, { G3: { v: 'Aux. (no imprimir)', al: 'r' }, G4: '0,93', G5: '1,07' });
  }
  return c;
}
const plW = { A: 200, B: 70, C: 70, D: 70, E: 70, F: 70, G: 120 };
const sumCol = (L, rows) => rows.reduce((s, r) => s + (V(L + r) || 0), 0);

/* ---------- capítulos ---------- */
window.CHAPTERS = [
/* ===================== PRÓLOGO ===================== */
{
  id: 'prologo', n: 'Prólogo', hora: '08:47', titulo: 'Escritorio sin ratón', archivo: 'Porra_Modelo_v1.xlsx', cara: 'panico',
  escena: [
    ['narrador', 'Planta 14 de Bastida & Llorente Partners, Paseo de la Castellana. Primer día como 1st Year Analyst en M&A.'],
    ['narrador', 'En tu mesa: un portátil, el cable del ratón cortado limpiamente y un pósit. «Los analistas de verdad no usan ratón. Bienvenido. — El equipo».'],
    ['marta', 'Eres el nuevo. Bien. El ratón no va a volver. Abre el modelo, ve a la celda de la valoración y dime qué pone.'],
    ['tu', '¿Cómo llego a la celda si no puedo hacer clic?'],
    ['marta', 'Flechas. Y si tienes prisa, Ctrl+Flecha: salta hasta donde se acaban los datos. Ctrl+Inicio te devuelve a casa.'],
  ],
  setup: () => ({ file: 'Porra_Modelo_v1.xlsx', sheets: [{ name: 'Resumen', colW: { A: 230, B: 90, C: 20, D: 200, E: 90 }, cells: {
    A1: { v: 'Proyecto Porra – Resumen de valoración (€m)', b: true }, A3: { v: 'Concepto', b: true }, B3: { v: '€m', b: true, al: 'r' },
    A4: 'EBITDA 2026E', B4: { v: '126', nf: { t: 'num', d: 0 } }, A5: 'Múltiplo de referencia', B5: { v: '9,5', nf: { t: 'mult', d: 1 } },
    A6: 'Enterprise Value', B6: { v: '=B4*B5', nf: { t: 'num', d: 0 } }, A7: 'Deuda neta', B7: { v: '-260', nf: { t: 'num', d: 0 } },
    A8: 'Equity Value', B8: { v: '=B6+B7', nf: { t: 'num', d: 0 } }, A9: 'Acciones (m)', B9: '40',
    A10: { v: 'Valoración por acción (€)', b: true }, B10: { v: '=B8/B9', nf: { t: 'num', d: 2 }, b: true },
    D3: { v: 'Notas', b: true }, D4: 'Fuente: plan de negocio', D5: 'Comps sector congelados', D6: 'Ver hoja Comps (mañana)',
    D14: { v: 'pd: el ratón no está aquí tampoco. —M.' , i: true },
  } }], select: 'A1' }),
  objs: [
    { who: 'marta', txt: 'Baja hasta la última fila de la tabla de un salto, sin pulsar ↓ diez veces.', pista: ['Hay una tecla que hace que las flechas salten hasta donde se acaban los datos.', 'Empieza por Ctrl. Si hay una fila vacía, el primer salto se para justo después del hueco.', 'Ctrl+↓ (dos veces: la fila 2 está vacía)'], need: ['ctrlArrow'], ok: () => XL.active() === 'A10', done: ['marta', 'Eso. Ctrl+Flecha salta al borde del bloque de datos.'] },
    { who: 'marta', txt: 'Ahora ve a la derecha, a la celda de la valoración por acción (B10), y entra en ella sin romper nada.', pista: ['Para mirar dentro de una celda sin borrarla, se edita. Hay una tecla de función para eso.', 'Una tecla de función, la F de la fila de arriba.', '→ y luego F2'], need: ['f2'], ok: () => XL.active() === 'B10' && XL.editing(), done: ['marta', 'Bien. Eso es modo Modificar: mira la barra de estado. Ahora sal sin tocar nada.'] },
    { who: 'marta', txt: 'Sal de la celda sin cambiar la fórmula.', pista: ['Hay una tecla para cancelar, como en cualquier sitio.', 'Arriba a la izquierda del teclado.', 'Esc'], need: ['cancelEdit'], ok: () => !XL.editing() && R('B10') === '=B8/B9', done: ['tu', 'Vale. Respira. Ctrl+Z existe.'] },
    { who: 'marta', txt: 'Vuelve a casa: la celda A1.', pista: ['Marta te lo dijo: hay un atajo que siempre vuelve a A1.', 'Ctrl más una tecla de inicio.', 'Ctrl+Inicio'], need: ['ctrlHome'], ok: () => XL.active() === 'A1', done: ['marta', 'Ctrl+Inicio. Úsalo cada vez que te pierdas.'] },
    { who: 'marta', txt: 'Última del tour: ve al final del modelo, a la última celda usada. Alguien ha dejado algo ahí.', pista: ['Lo contrario de Ctrl+Inicio.', 'Ctrl más la tecla de final.', 'Ctrl+Fin'], need: ['ctrlEnd'], ok: () => XL.active() === 'D14', done: ['marta', '…vale. Sí. Lo puse yo. Bienvenido al equipo.'] },
  ],
  postit: 'Ctrl+Inicio = volver a casa. Ojalá en la vida real.',
  cierre: [['marta', 'Valoración: 23,43 € por acción. Apúntatelo. Y prepárate: a las 9:30 tienes comps.']],
},
/* ===================== CAPÍTULO 1 ===================== */
{
  id: 'cap1', n: 'Capítulo 1', hora: '09:30', titulo: 'Comps al amanecer', archivo: 'Porra_Comps_v3.xlsx', cara: 'neutral',
  escena: [
    ['narrador', 'Marta te pasa la tabla de comparables cotizados: fabricantes de alimentación congelada. Está hecha un desastre.'],
    ['marta', 'Hay filas duplicadas, el EBITDA está pegado donde no toca y faltan fórmulas. Límpiala.'],
    ['marta', 'Y si te veo pulsar Shift+Flecha cuarenta veces, me tiro por la ventana. Ctrl+Mayús+Flecha selecciona hasta el final de los datos de un golpe.'],
    ['kevin', 'Yo lo hago con el ratón y voy igual de rápido, bro.'],
  ],
  setup: () => ({ file: 'Porra_Comps_v3.xlsx', sheets: [{ name: 'Comps', colW: compsW, cells: comps('messy') }], select: 'A1' }),
  objs: [
    { who: 'marta', txt: 'Hay dos empresas repetidas (Panadería Industrial Lusitana y Frío Galaico). Borra las dos filas duplicadas enteras.', pista: ['Primero se selecciona la fila entera, luego se elimina.', 'Mayús+Espacio selecciona la fila. Para eliminar: Ctrl y el signo menos.', 'Mayús+Espacio, Ctrl+-'], need: ['deleteRow'],
      ok: () => { const n = []; for (let r = 4; r <= 20; r++) { const v = R('A' + r); if (v && v !== 'Media') n.push(v); } return n.length === 12 && new Set(n).size === 12; }, done: ['marta', 'Mayús+Espacio y Ctrl+-. Combo de analista.'] },
    { who: 'marta', txt: 'El EBITDA está en la columna K. Córtalo entero (K3:K15) y pégalo en la columna E, donde toca.', pista: ['Selecciona K3 y extiende hasta el final de los datos de un golpe. Luego cortar y pegar.', 'Ctrl+I te lleva a K3. Ctrl+Mayús+↓ selecciona. Cortar es Ctrl+X.', 'Ctrl+I → K3, Ctrl+Mayús+↓, Ctrl+X, ve a E3, Ctrl+V'], need: ['cut'],
      ok: () => all(COMPS, (x, i) => near(V('E' + (4 + i)), x[3])) && R('E3') === 'EBITDA 25E' && !R('K4'), done: ['marta', 'Mira cómo desaparecen los #¡DIV/0!. Eso es cortar y pegar bien.'] },
    { who: 'marta', txt: 'El margen (columna F) solo está en F4. Selecciona F4:F15 y rellena hacia abajo.', pista: ['Excel tiene un atajo para copiar la fila de arriba en el resto de la selección.', 'En Excel en español es Ctrl+J (la D es para la derecha).', 'Selecciona F4:F15 (Mayús+↓) y Ctrl+J'], need: ['fillDown'],
      ok: () => all(COMPS, (x, i) => isF('F' + (4 + i)) && near(V('F' + (4 + i)), x[3] / x[2])), done: ['marta', 'Ctrl+J: rellenar hacia abajo. Grábatelo.'] },
    { who: 'marta', txt: 'La fila de Media (fila 17) solo tiene fórmula en B. Selecciona B17:H17 y rellena hacia la derecha.', pista: ['Igual que antes, pero hacia la derecha.', 'Ctrl y la D de «derecha».', 'Selecciona B17:H17 (Mayús+→) y Ctrl+D'], need: ['fillRight'],
      ok: () => all(cols('C', 'H'), L => R(L + '17').startsWith('=PROMEDIO(' + L + '4:' + L + '15')), done: ['tu', 'Ctrl+J abajo, Ctrl+D derecha. Vale.'] },
    { who: 'kevin', txt: 'Kevin ha «ayudado» desde tu teclado y ha escrito encima del EV de Bollería Atlántica (G8). Deshazlo.', pre: () => { XL.snap(); XL.set('G8', 'lol, bro'); XL.refresh(); },
      pista: ['Lo que se hizo se puede deshacer.', 'La Z.', 'Ctrl+Z'], need: ['undo'], ok: () => near(V('G8'), 260), done: ['marta', 'Kevin, tu mesa es la otra.'] },
    { who: 'marta', txt: 'Para que lo vea Bruno: selecciona entera la columna de EV/EBITDA (H).', pista: ['Mayús+Espacio era la fila entera. La columna entera es parecido.', 'Ctrl en vez de Mayús.', 'Ctrl+Espacio (estando en la columna H)'], need: ['selCol'],
      ok: () => { const g = XL.selRect(); return g[1] === 7 && g[3] === 7 && g[0] === 0 && g[2] === XL.ROWS - 1; }, done: ['marta', 'Perfecto. Bruno viene hacia aquí. Corre.'] },
  ],
  clue: 'En la papelera de Kevin asoma un cable gris. (Es el de su cargador.)',
  postit: 'Ctrl+Mayús+Flecha. Gracias por no hacerme mirar 40 Shift+Flecha. —M.',
  cierre: [['kevin', 'Yo ya casi he acabado, bro.'], ['narrador', 'La barra de progreso de Kevin marca 31%.']],
},
/* ===================== CAPÍTULO 2 ===================== */
{
  id: 'cap2', n: 'Capítulo 2', hora: '11:00', titulo: 'Azul banca', archivo: 'Porra_Comps_v4.xlsx', cara: 'panico', bruno: true,
  escena: [
    ['narrador', 'Bruno Alcázar, «el Tiburón», aparece detrás de tu silla sin hacer ruido. Mira la tabla cinco segundos eternos.'],
    ['bruno', 'Inputs en azul. Fórmulas en negro. Números con separador de miles. Porcentajes con un decimal. Tienes diez minutos.'],
    ['bruno', 'Y si abres el menú de formato con el ratón, me entero.'],
    ['marta', 'Ctrl+1 abre Formato de celdas. Ctrl+Mayús+5 es porcentaje. No le mires a los ojos.'],
  ],
  setup: () => ({ file: 'Porra_Comps_v4.xlsx', sheets: [{ name: 'Comps', colW: compsW, cells: comps('clean') }], select: 'A1' }),
  objs: [
    { who: 'bruno', txt: 'Cabeceras (fila 3) en negrita.', pista: ['Selecciona la fila entera y aplica negrita.', 'Mayús+Espacio. Negrita en Excel en español es Ctrl+N, pero el navegador se queda Ctrl+N: usa Ctrl+2, que Excel también acepta.', 'Ve a A3, Mayús+Espacio, Ctrl+2 (= Ctrl+N)'], need: ['bold'],
      ok: () => all(cols('A', 'H'), L => C(L + '3').b), done: ['bruno', 'Mm.'] },
    { who: 'bruno', txt: 'Ingresos (B4:C15) con separador de miles.', pista: ['Hay un atajo de formato de número con Ctrl+Mayús y un número de la fila de arriba.', 'Ctrl+Mayús+1 = Número con separador de miles y 2 decimales.', 'Selecciona B4:C15 y Ctrl+Mayús+1'], need: ['numFmt'],
      ok: () => all(refs('B', 'C', 4, 15), x => C(x).nf && C(x).nf.t === 'num'), done: ['bruno', '¿Decimales en millones? ¿Contamos céntimos de churro?'] },
    { who: 'bruno', txt: 'Quita los decimales a B4:C15. Ninguno.', pista: ['Formato de celdas permite elegir posiciones decimales.', 'Ctrl+1, pestaña Número, ←→ para los decimales. (También existe Alt, O, 9 en la cinta.)', 'Con B4:C15 seleccionado: Ctrl+1, ← dos veces, Enter'],
      ok: () => all(refs('B', 'C', 4, 15), x => C(x).nf && ['num', 'fix'].includes(C(x).nf.t) && (C(x).nf.d || 0) === 0), done: ['bruno', 'Mejor.'] },
    { who: 'bruno', txt: 'Crecimiento (D4:D15) y margen (F4:F15) en porcentaje con un decimal.', pista: ['Primero porcentaje, luego un decimal más.', 'Ctrl+Mayús+5 da 0%. Para el decimal: Ctrl+1 → →, o Alt, O, 0.', 'D4:D15: Ctrl+Mayús+5 y Ctrl+1, →, Enter. Repite en F4:F15'],
      ok: () => all([...refs('D', 'D', 4, 15), ...refs('F', 'F', 4, 15)], x => C(x).nf && C(x).nf.t === 'pct' && C(x).nf.d === 1), done: ['bruno', 'Eso son porcentajes.'] },
    { who: 'bruno', txt: 'Inputs en azul: los ingresos (B4:C15) son datos, no fórmulas. Color de fuente azul.', pista: ['El color de fuente está en Formato de celdas.', 'Ctrl+1 y Tab para ir a la pestaña Fuente.', 'B4:C15 → Ctrl+1, Tab, ↓ hasta «Azul», Enter'],
      bad: () => { const c = C('B4').color; return c && c !== BLUE ? 'Bruno nota una perturbación en la Fuerza. «Esto no es azul banca. Esto es azul piscina.»' : ''; },
      ok: () => all(refs('B', 'C', 4, 15), x => C(x).color === BLUE), done: ['bruno', 'Azul banca. Ahora sí.'] },
    { who: 'bruno', txt: 'Enmarca la tabla A3:H15 con un borde exterior.', pista: ['Primero selecciona el bloque de datos de un golpe, luego el borde.', 'Ctrl+E selecciona la región actual. El borde exterior es Ctrl+Mayús+&.', 'Desde A3: Ctrl+E y Ctrl+Mayús+& (en teclado español & está en el 6)'], need: ['border'],
      ok: () => C('A3').bd && C('A3').bd.t && C('A3').bd.l && C('H3').bd && C('H3').bd.r && C('A15').bd && C('A15').bd.b && C('H15').bd && C('H15').bd.b && C('H15').bd.r, done: ['bruno', '…'] },
  ],
  clue: 'En la mesa de Bruno hay una foto enmarcada de un equipo de analistas de 1998. Nadie tiene ratón.',
  postit: 'Azul = input. Negro = fórmula. Piscina = despido.',
  cierre: [['bruno', 'Aceptable.'], ['marta', 'Viniendo de él, eso es una medalla.']],
},
/* ===================== CAPÍTULO 3 ===================== */
{
  id: 'cap3', n: 'Capítulo 3', hora: '13:30', titulo: 'Almuerzo en la mesa', archivo: 'Porra_Comps_v5.xlsx', cara: 'neutral',
  escena: [
    ['narrador', 'Llega el almuerzo: una ensalada triste en un táper que alguien pidió por ti.'],
    ['marta', 'Necesito los múltiplos ajustados por tamaño: EV/EBITDA por (1 + ajuste). El ajuste está en L2. Y fíjalo con F4 o lo vas a romper al arrastrar.'],
    ['tu', 'F4, F4, F4… cambia entre $L$2, L$2, $L2 y L2. Vale. Es un ciclo.'],
    ['kevin', 'Yo meto los dólares a mano.'], ['marta', 'Por eso sales a las cinco de la mañana.'],
  ],
  setup: () => { const c = comps('fmt'); Object.assign(c, { K2: { v: 'Ajuste por tamaño', al: 'r' }, L2: { v: '-10%', color: BLUE, nf: { t: 'pct', d: 0 } }, I3: { v: 'Múlt. ajustado', b: true, al: 'r' }, A16: { v: 'Total', b: true }, A18: { v: 'Mediana', b: true } });
    return { file: 'Porra_Comps_v5.xlsx', sheets: [{ name: 'Comps', colW: compsW, cells: c }], select: 'I4' }; },
  objs: [
    { who: 'marta', txt: 'En I4 escribe =H4*(1+$L$2). Fija L2 con F4, no escribas los $ a mano.', pista: ['Escribe la fórmula y, con el cursor justo detrás de L2, pulsa una tecla de función.', 'F4 añade los $ de golpe.', '=H4*(1+L2  →  F4  →  )  →  Enter'], need: ['f4'],
      bad: () => R('I4').includes('$L$2') ? '' : (isF('I4') ? 'Funciona, pero sin $L$2 se romperá al arrastrar. Usa F4.' : ''),
      ok: () => R('I4').replace(/\s/g, '').includes('$L$2') && near(V('I4'), V('H4') * 0.9), done: ['marta', 'Candado puesto.'] },
    { who: 'marta', txt: 'Rellena I4 hacia abajo hasta I15.', pista: ['Selecciona I4:I15 y rellena hacia abajo.', 'Rellenar abajo es Ctrl+J.', 'Mayús+↓ hasta I15, Ctrl+J'], need: ['fillDown'],
      bad: () => isF('I5') && !near(V('I5'), V('H5') * 0.9) ? 'Kevin se ríe: los múltiplos de abajo salen mal. ¿Fijaste L2 con F4?' : '',
      ok: () => all(COMPS, (x, i) => near(V('I' + (4 + i)), V('H' + (4 + i)) * 0.9)), done: ['marta', 'Todos bien. El candado funciona.'] },
    { who: 'marta', txt: 'En G16, el EV total con Autosuma.', pista: ['Hay un atajo que escribe =SUMA() con el rango de encima.', 'Alt y el signo igual.', 'Ve a G16, Alt+= y Enter'], need: ['autosum'],
      ok: () => R('G16').startsWith('=SUMA(G4:G15)') && near(V('G16'), COMPS.reduce((s, x) => s + x[4], 0)), done: ['marta', 'Alt+=. El atajo más rentable de tu vida.'] },
    { who: 'marta', txt: 'En H18, la mediana de los múltiplos (H4:H15) usando el cuadro Insertar función.', pista: ['El cuadro Insertar función se abre con una tecla de función.', 'Mayús+F3.', 'Ve a H18, Mayús+F3, elige MEDIANA, Enter, escribe H4:H15 y Enter'], need: ['insertFn'],
      ok: () => R('H18').startsWith('=MEDIANA(') && (() => { const a = COMPS.map(x => x[4] / x[3]).sort((p, q) => p - q); return near(V('H18'), (a[5] + a[6]) / 2); })(), done: ['marta', 'La mediana es lo que miran los compradores. La media se la come Congelados Ibéricos.'] },
    { who: 'marta', txt: 'Enséñame todas las fórmulas de la hoja de golpe para revisarlas.', pista: ['Existe un atajo que alterna entre ver valores y ver fórmulas.', 'Ctrl y la tecla que hay a la izquierda del 1 (º en teclado español).', 'Ctrl+º (Ctrl+` en teclado inglés)'], need: ['showFormulas'], ok: () => XL.showFormulas(), done: ['marta', 'Revisando… todo en negro, todo fórmula. Bien.'] },
    { who: 'marta', txt: 'Vuelve a la vista normal.', pista: ['El mismo atajo otra vez.', 'Alterna.', 'Ctrl+º'], need: ['showFormulas'], ok: () => !XL.showFormulas(), done: ['tu', 'La ensalada sigue intacta.'] },
  ],
  postit: 'F4: el único candado que funciona en esta oficina.',
  cierre: [['marta', 'Come algo. A las cuatro Bruno quiere el modelo operativo.']],
},
/* ===================== CAPÍTULO 4 ===================== */
{
  id: 'cap4', n: 'Capítulo 4', hora: '16:00', titulo: 'El modelo operativo', archivo: 'Porra_Modelo_v7.xlsx', cara: 'neutral',
  escena: [
    ['narrador', 'Bruno quiere la cuenta de resultados de Churros Ferrán proyectada a cinco años. La hoja está desordenada y falta una fila clave.'],
    ['bruno', 'Falta el aceite. ¿Cómo vas a modelizar churros sin aceite?'],
    ['marta', 'Ctrl++ inserta una fila. Ctrl+- la borra. Alt+= suma. Y no hagas scroll delante de Bruno.'],
  ],
  setup: () => ({ file: 'Porra_Modelo_v7.xlsx', sheets: [{ name: 'P&L', colW: plW, cells: pl('start') }], select: 'B6' }),
  objs: [
    { who: 'bruno', txt: 'Total ingresos (B6:F6) de una sola vez.', pista: ['Selecciona las cinco celdas y usa Autosuma: con un rango seleccionado rellena todas.', 'Mayús+→ y Alt+=.', 'B6, Mayús+→ hasta F6, Alt+='], need: ['autosum'],
      ok: () => all(cols('B', 'F'), L => R(L + '6').startsWith('=SUMA(' + L + '4:' + L + '5)')), done: ['bruno', 'Rápido. Sospechoso.'] },
    { who: 'marta', txt: 'Hay una fila vacía sobrante entre Harina y Personal (fila 9). Elimínala entera.', pista: ['Fila entera y eliminar.', 'Mayús+Espacio y Ctrl+-.', 'Ve a A9, Mayús+Espacio, Ctrl+-'], need: ['deleteRow'],
      ok: () => R('A9') === 'Personal' && R('A8') === 'Harina y materias primas', done: ['marta', 'Limpio.'] },
    { who: 'bruno', txt: 'Inserta una fila nueva justo encima de Personal para el aceite.', pista: ['Fila entera e insertar.', 'Mayús+Espacio y Ctrl++ (la tecla +; en teclado inglés Ctrl+Mayús+=).', 'A9, Mayús+Espacio, Ctrl++'], need: ['insertRow'],
      ok: () => R('A10') === 'Personal' && !R('A9') && R('A8') === 'Harina y materias primas', done: ['bruno', 'Ahora el aceite.'] },
    { who: 'bruno', txt: 'Fila 9: «Coste del aceite» y 23, 25, 27, 29, 31 de 2026E a 2030E.', pista: ['Escribe y salta a la derecha con la tecla que confirma y avanza una columna.', 'Tab confirma y va a la derecha.', 'A9: Coste del aceite, Tab, 23, Tab, 25…'],
      ok: () => R('A9').toLowerCase().includes('aceite') && [23, 25, 27, 29, 31].every((n, i) => near(V(XL.CL(i + 1) + '9'), n)), done: ['bruno', 'Ahora sí es una fábrica de churros.'] },
    { who: 'marta', txt: 'Total costes (B12:F12), de una vez.', pista: ['Lo mismo que con los ingresos.', 'Selecciona el rango y Alt+=.', 'B12, Mayús+→ hasta F12, Alt+='], need: ['autosum'],
      ok: () => all(cols('B', 'F'), L => isF(L + '12') && near(V(L + '12'), sumCol(L, [8, 9, 10, 11]))), done: ['marta', 'Bien.'] },
    { who: 'marta', txt: 'EBITDA en B14:F14 (= ingresos − costes) con una sola confirmación.', pista: ['Selecciona el rango, escribe la fórmula de la primera celda y confirma en todas a la vez.', 'Ctrl+Enter confirma en toda la selección.', 'B14:F14 seleccionado, =B6-B12, Ctrl+Enter'],
      ok: () => all(cols('B', 'F'), L => isF(L + '14') && near(V(L + '14'), V(L + '6') - V(L + '12'))), done: ['marta', 'Ctrl+Enter. Te acabas de ahorrar cuatro Enter y una tendinitis.'] },
    { who: 'ignacio', email: 'QUIERO VER SOLO LOS AÑOS. GRACIAS.', txt: 'Don Ignacio no quiere ver la columna auxiliar G. Ocúltala.', pista: ['Excel puede ocultar columnas con un atajo de Ctrl y un número.', 'Ctrl+0 oculta la columna; Ctrl+9 la fila.', 'Ve a cualquier celda de G y Ctrl+0'], need: ['hideCol'],
      ok: () => XL.hiddenCol('G'), done: ['bruno', 'Agrupar es más elegante, pero vale.'] },
  ],
  postit: 'Agrupar > ocultar. Ocultar es de cobardes. —B.',
  cierre: [['narrador', 'La oficina empieza a vaciarse. Suena el correo.']],
},
/* ===================== CAPÍTULO 5 ===================== */
{
  id: 'cap5', n: 'Capítulo 5', hora: '19:30', titulo: 'El balance no cuadra', archivo: 'Porra_Modelo_v8.xlsx', cara: 'panico', alarma: true,
  escena: [
    ['narrador', 'Don Ignacio ha abierto el modelo desde el taxi. La comprobación del balance, que debería ser cero, dice 4.217.'],
    ['ignacio', 'EL BALANCE NO CUADRA. 4.217. ¿POR QUÉ.', true],
    ['marta', 'Respira. Ctrl+[ te lleva a las celdas de las que depende una fórmula. Sigue el rastro hasta el culpable.'],
    ['tu', 'Es como un juego de detectives, pero el asesino es una celda.'],
  ],
  setup: () => ({ file: 'Porra_Modelo_v8.xlsx', sheets: [{ name: 'Balance', colW: { A: 250, B: 80, C: 30, D: 80 }, cells: {
    A1: { v: 'Churros Ferrán – Balance a cierre 2026E (€m)', b: true }, B3: { v: '2026E', b: true, al: 'r' },
    A4: 'Activo fijo', B4: '420', A5: 'Existencias', B5: '85', A6: 'Clientes', B6: '64', A7: 'Caja', B7: '37', A8: { v: 'Total activo', b: true }, B8: { v: '=SUMA(B4:B7)', b: true },
    A10: 'Capital social', B10: '150', A11: 'Reservas', B11: '=B21', A12: 'Deuda financiera', B12: '260', A13: 'Proveedores', B13: '71', A14: { v: 'Total pasivo y patrimonio neto', b: true }, B14: { v: '=SUMA(B10:B13)', b: true },
    A16: { v: 'Comprobación (debe ser 0)', b: true }, B16: { v: '=B14-B8', b: true, color: '#c00000' },
    A19: 'Reservas iniciales', B19: '92', A20: 'Resultado del ejercicio', B20: '33', A21: 'Reservas finales', B21: { v: '4342', note: 'Puesto por Kevin, no tocar' },
    A23: 'Amortizacion del ejercicio', B23: '28', A24: 'Amortizacion acumulada', B24: '140', A25: { v: 'Nota: Amortizacion lineal a 10 años', i: true },
  } }], select: 'A1' }),
  objs: [
    { who: 'marta', txt: 'Ve directo a la comprobación (B16) con el cuadro Ir a.', pista: ['Hay un cuadro para escribir una referencia y saltar.', 'Ctrl+I en Excel en español (o F5).', 'Ctrl+I, escribe B16, Enter'], need: ['goto'], ok: () => XL.active() === 'B16', done: ['marta', 'Ahora sigue el rastro.'] },
    { who: 'marta', txt: 'Salta a la primera celda de la que depende la comprobación.', pista: ['Hay un atajo que salta a los precedentes de una fórmula.', 'Ctrl y el corchete de apertura.', 'Ctrl+[ (en teclado español, con AltGr para el corchete)'], need: ['precedents'], ok: () => XL.active() === 'B14', done: ['tu', 'Total pasivo. Sigamos.'] },
    { who: 'marta', txt: 'Sigue tirando del hilo hasta encontrar al culpable: un número escrito a mano encima de una fórmula.', pista: ['Ctrl+[ sobre B14 te lleva a B10:B13. ¿Cuál de ellas tiene fórmula?', 'Las reservas (B11) dependen de otra celda.', 'Ctrl+[ en B14, ↓ hasta B11, Ctrl+[ otra vez'], need: ['precedents'], ok: () => XL.active() === 'B21', done: ['tu', 'Una nota: «Puesto por Kevin, no tocar». Kevin se escabulle hacia el ascensor.'] },
    { who: 'marta', txt: 'Arregla B21: las reservas finales son reservas iniciales + resultado (=B19+B20).', pista: ['Escribe la fórmula encima del número.', 'Empieza con = y señala con las flechas.', '=B19+B20 y Enter'], ok: () => isF('B21') && near(V('B16'), 0), done: ['marta', 'Cero. Suena un pequeño acorde triunfal en tu cabeza.'] },
    { who: 'ignacio', email: 'Y PON BIEN LAS TILDES. AMORTIZACIÓN LLEVA TILDE.', txt: '«Amortizacion» sin tilde aparece tres veces. Corrígelas todas de golpe.', pista: ['Buscar y reemplazar.', 'En Excel en español reemplazar es Ctrl+L.', 'Ctrl+L, Amortizacion, Tab, Amortización, Enter'], need: ['replaceAll'],
      ok: () => XL.allCells().every(x => !(x.v || '').includes('Amortizacion')), done: ['ignacio', 'OK.', true] },
  ],
  postit: 'Ctrl+[ : seguir el dinero. Literalmente.',
  cierre: [['narrador', 'Solo quedáis tú, Marta y el zumbido del aire acondicionado.']],
},
/* ===================== CAPÍTULO 6 ===================== */
{
  id: 'cap6', n: 'Capítulo 6', hora: '22:30', titulo: 'La DCF de medianoche', archivo: 'Porra_Modelo_v9.xlsx', cara: 'agotado',
  escena: [
    ['narrador', 'Marta pide una DCF en una hoja nueva. Aparece Lupe haciendo la ronda.'],
    ['lupe', '¿Otra vez una DCF a estas horas? Mijo, crea la hoja con Mayús+F11 y no te compliques.'],
    ['marta', 'Y pega los flujos como valores, no como fórmulas. Ctrl+Alt+V.'],
  ],
  setup: () => ({ file: 'Porra_Modelo_v9.xlsx', sheets: [{ name: 'Flujos', colW: { A: 190, B: 70, C: 70, D: 70, E: 70, F: 70 }, cells: (() => {
    const c = { A1: { v: 'Churros Ferrán – Flujos de caja (€m)', b: true } };
    YEARS5.forEach((y, i) => { const L = XL.CL(i + 1); c[L + '3'] = { v: y, b: true, al: 'r' }; c[L + '4'] = { v: [81, 91, 102, 113, 125][i], color: BLUE }; c[L + '5'] = { v: [22, 24, 26, 28, 30][i], color: BLUE }; c[L + '6'] = { v: [15, 17, 19, 21, 23][i], color: BLUE }; c[L + '7'] = { v: `=${L}4-${L}5-${L}6`, b: true }; });
    Object.assign(c, { A4: 'EBITDA', A5: 'Capex', A6: 'Impuestos', A7: { v: 'Flujo de caja libre', b: true } }); return c; })() }], select: 'A1' }),
  objs: [
    { who: 'lupe', txt: 'Crea una hoja nueva.', pista: ['Mayús y una tecla de función de las últimas.', 'Mayús+F11.', 'Mayús+F11'], need: ['newSheet'], ok: () => XL.wb.sheets.length === 2,
      after: () => { const n = XL.sheetName(); XL.renameSheet(n, 'DCF'); XL.setColW('DCF', { A: 190, B: 70, C: 70, D: 70, E: 70, F: 70 });
        const c = { A1: { v: 'DCF – Churros Ferrán (€m)', b: true }, A3: 'WACC', B3: { v: '9%', color: BLUE, nf: { t: 'pct', d: 1 } }, A4: 'g (perpetuidad)', B4: { v: '2%', color: BLUE, nf: { t: 'pct', d: 1 } },
          A5: { v: 'Flujo de caja libre', b: true }, A6: 'Periodo', A7: 'Factor de descuento', A8: 'VP del flujo', A10: 'Suma VP flujos', A11: 'Valor terminal', B11: { v: '=F5*(1+B4)/(B3-B4)', nf: { t: 'num', d: 0 } }, A12: 'VP valor terminal', B12: { v: '=B11*F7', nf: { t: 'num', d: 0 } }, A13: { v: 'Enterprise Value', b: true }, B13: { v: '=B10+B12', b: true, nf: { t: 'num', d: 0 } } };
        YEARS5.forEach((y, i) => { const L = XL.CL(i + 1); c[L + '2'] = { v: y, b: true, al: 'r' }; c[L + '6'] = String(i + 1); });
        XL.fillSheet('DCF', c); XL.refresh(); },
      done: ['lupe', 'Le he puesto nombre por ti: DCF. Y la plantilla. No se lo digas a Marta.'] },
    { who: 'marta', txt: 'Ve a la hoja Flujos (está a la derecha).', pista: ['Cambiar de hoja es Ctrl+AvPág en Excel. El navegador se lo queda para las pestañas.', 'En este simulador: Ctrl+Alt+AvPág (o Ctrl+AvPág en pantalla completa).', 'Ctrl+Alt+AvPág'], need: ['sheet'], ok: () => XL.sheetName() === 'Flujos', done: ['marta', 'Ahora copia el flujo de caja libre.'] },
    { who: 'marta', txt: 'Copia B7:F7, vuelve a la DCF y pégalo como VALORES en B5.', pista: ['Copiar, cambiar de hoja y pegado especial.', 'Ctrl+C, Ctrl+Alt+RePág, ve a B5 y Ctrl+Alt+V → Valores (V) → Enter.', 'B7:F7 Ctrl+C · Ctrl+Alt+RePág · B5 · Ctrl+Alt+V · V · Enter'], need: ['pasteValues'],
      ok: () => XL.findSheet('DCF') && [66, 74, 83, 92, 102].every((n, i) => { const L = XL.CL(i + 1); return near(V(L + '5', 'DCF'), [81 - 22 - 15, 91 - 24 - 17, 102 - 26 - 19, 113 - 28 - 21, 125 - 30 - 23][i]) && !R(L + '5', 'DCF').startsWith('='); }),
      done: ['marta', 'Valores, no fórmulas. Así no se rompe si alguien borra la otra hoja.'] },
    { who: 'lupe', txt: 'En B7 el factor de descuento: =1/(1+$B$3)^B6, con F4 para fijar el WACC.', pista: ['Mijo, el F4 no muerde.', 'Escribe hasta B3 y pulsa F4.', '=1/(1+B3 → F4 → )^B6 → Enter'], need: ['f4'],
      ok: () => XL.sheetName() === 'DCF' && R('B7').includes('$B$3') && near(V('B7'), 1 / 1.09), done: ['lupe', 'Ves como no mordía.'] },
    { who: 'marta', txt: 'Rellena B7 hacia la derecha hasta F7.', pista: ['Selecciona B7:F7 y rellena a la derecha.', 'Ctrl+D.', 'Mayús+→ hasta F7 y Ctrl+D'], need: ['fillRight'],
      ok: () => [1, 2, 3, 4, 5].every(n => near(V(XL.CL(n) + '7', 'DCF'), 1 / Math.pow(1.09, n))), done: ['marta', 'Bien.'] },
    { who: 'marta', txt: 'VP del flujo en B8:F8 (= flujo × factor) y en B10 la suma de B8:F8.', pista: ['Ctrl+Enter para la fila, luego Autosuma o =SUMA(.', 'En B10, Alt+= propone la fila de la izquierda solo si está al lado; mejor escribe =SUMA( y señala con flechas.', 'B8:F8 → =B5*B7, Ctrl+Enter · B10 → =SUMA(B8:F8) Enter'],
      ok: () => XL.findSheet('DCF') && [1, 2, 3, 4, 5].every(n => near(V(XL.CL(n) + '8', 'DCF'), V(XL.CL(n) + '5', 'DCF') / Math.pow(1.09, n))) && near(V('B10', 'DCF'), [1, 2, 3, 4, 5].reduce((s, n) => s + V(XL.CL(n) + '8', 'DCF'), 0)),
      done: ['marta', 'Enterprise Value calculado. Mira B13.'] },
  ],
  clue: 'Lupe, como quien no quiere la cosa: «Don Ignacio también tuvo su primer día sin ratón. En el 98. Se lo escondió él mismo, decía que así aprendía».',
  postit: 'El F4 no muerde. —Lupe',
  cierre: [['narrador', '01:44. Se abre el ascensor.']],
},
/* ===================== CAPÍTULO 7 ===================== */
{
  id: 'cap7', n: 'Capítulo 7', hora: '01:45', titulo: 'Los comentarios del MD', archivo: 'Porra_Modelo_FINAL_v2.xlsx', cara: 'agotado', jefe: true, limite: 480,
  escena: [
    ['narrador', 'Don Ignacio Herrán aparece en persona por primera vez, con el abrigo puesto y un PDF impreso lleno de tachones rojos.'],
    ['ignacio', 'Seis comentarios. El cliente lo quiere a las nueve. Yo lo quiero a las dos y media.'],
    ['ignacio', 'Y quiero verte hacerlo. Sin ratón.'],
    ['narrador', 'Aquí no hay pistas automáticas. F1 sigue existiendo, pero cuesta puntos.'],
  ],
  setup: () => ({ file: 'Porra_Modelo_FINAL_v2.xlsx', sheets: [{ name: 'P&L', colW: plW, cells: pl('final'), hideCols: ['G'] }], select: 'A1' }),
  objs: [
    { who: 'ignacio', txt: 'PON 200 EN C4. EL CLIENTE HA REVISADO EL PLAN.', pista: ['Ve a C4 y escribe encima.', 'Ctrl+I, C4.', 'Ctrl+I, C4, Enter, 200, Enter'], ok: () => near(V('C4'), 200), done: ['ignacio', 'BIEN.', true] },
    { who: 'ignacio', txt: 'FALTA UNA LÍNEA DE «SINERGIAS» JUSTO ENCIMA DEL EBITDA. 5 CADA AÑO.', pista: ['Inserta una fila encima del EBITDA y rellénala.', 'Mayús+Espacio, Ctrl++; luego selecciona B:F y Ctrl+Enter.', 'Fila 14: Mayús+Espacio, Ctrl++, A14 «Sinergias», B14:F14 → 5, Ctrl+Enter'],
      ok: () => { const e = findRow('EBITDA', 10, 30); if (!e || R('A' + e) !== 'EBITDA') return false; const s = e - 1; return R('A' + s).toLowerCase().includes('sinergia') && cols('B', 'F').every(L => near(V(L + s), 5)); }, done: ['ignacio', 'SIGUIENTE.', true] },
    { who: 'ignacio', txt: 'EL EBITDA TIENE QUE INCLUIR LAS SINERGIAS.', pista: ['Cambia la fórmula del EBITDA para sumar la fila de sinergias.', 'Selecciona B:F de la fila EBITDA y usa Ctrl+Enter.', '=B6-B12+B14, Ctrl+Enter'],
      ok: () => { const e = findRow('EBITDA', 10, 30); return e > 0 && cols('B', 'F').every(L => isF(L + e) && near(V(L + e), V(L + '6') - V(L + '12') + 5)); }, done: ['ignacio', 'OK.', true] },
    { who: 'ignacio', txt: 'MARGEN EBITDA CON UN DECIMAL.', pista: ['Formato de celdas o la cinta.', 'Ctrl+1 → →, o Alt, O, 0.', 'Selecciona la fila de margen B:F y Ctrl+1, →, Enter'],
      ok: () => { const m = findRow('Margen', 10, 30); return m > 0 && cols('B', 'F').every(L => C(L + m).nf && C(L + m).nf.t === 'pct' && C(L + m).nf.d === 1); }, done: ['ignacio', 'MEJOR.', true] },
    { who: 'ignacio', txt: 'LA FILA DEL EBITDA EN NEGRITA. ENTERA.', pista: ['Fila entera y negrita.', 'Mayús+Espacio y Ctrl+N (Ctrl+2 en el navegador).', 'Mayús+Espacio, Ctrl+2'],
      ok: () => { const e = findRow('EBITDA', 10, 30); return e > 0 && cols('A', 'F').every(L => C(L + e).b); }, done: ['ignacio', '…', true] },
    { who: 'ignacio', txt: 'GUARDA. YA.', pista: ['Guardar.', 'En Excel en español es Ctrl+G.', 'Ctrl+G'], need: ['save'], ok: () => true, done: ['ignacio', 'Enviado desde mi iPhone.', true] },
  ],
  postit: 'Guarda antes de que el MD lo abra. Siempre.',
  cierre: [['narrador', 'Don Ignacio asiente una sola vez. Es el mayor elogio que ha hecho en una década.']],
},
];

window.ENDINGS = {
  comun: [['narrador', '03:12. El modelo está enviado y la oficina, a oscuras.'], ['ignacio', 'Lo escondí yo. Lo hago con todos los nuevos desde el 98. A mí me lo escondieron igual, y aquí sigo.'], ['narrador', 'Saca del bolsillo del abrigo tu ratón, con el cable reparado.'], ['lupe', 'Se lo dije, mijo.']],
  fantasma: { titulo: 'El Ratón Fantasma', cara: 'exito', txt: [['ignacio', 'Ya no lo necesitas.'], ['narrador', 'Deja caer el ratón en la papelera. Te nombra miembro honorario de la promoción del 98. La foto de la mesa de Bruno aparece de nuevo, ahora contigo.']] },
  top: { titulo: 'Analista del año', cara: 'exito', txt: [['narrador', 'Don Ignacio te ofrece el ratón. Lo miras, lo apartas con el codo y pulsas Ctrl+G otra vez, por si acaso.'], ['bruno', '(Sonríe. Por primera vez.)'], ['marta', 'Mañana el ratón se lo escondemos a Kevin.']] },
  mid: { titulo: 'Superviviente', cara: 'neutral', txt: [['narrador', 'Coges el ratón, pero lo guardas en el cajón «para emergencias».'], ['marta', 'Mañana a las 8:30. Trae café para dos.']] },
  low: { titulo: 'Mañana otra vez', cara: 'agotado', txt: [['ignacio', 'Mañana repetimos.'], ['narrador', 'Guarda el ratón otra vez en el abrigo. Se desbloquea la práctica libre: repite los capítulos que quieras.']] },
  poscreditos: [['narrador', '08:47 del día siguiente. Kevin llega a su mesa y encuentra el cable del ratón cortado y un pósit con tu letra:'], ['narrador', '«Los analistas de verdad no usan ratón. Bienvenido.»']],
};
})();
