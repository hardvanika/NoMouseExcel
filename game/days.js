/* Los diez días de NO MOUSE: IB Analyst (canon: Bastida & Llorente Partners, Proyecto Porra, Churros Ferrán S.A.).
   Cada día: encargo (escena) → lección (un intento por atajo nuevo) → drills de Marta (3 rondas) → misión → café de las seis
   (repaso con más peso para lo fallado) → cierre (post-it y misterio). Los atajos son los de Excel para Windows en español.
   En la misión, cada objetivo se valida por el estado real de la hoja (ok) y por el atajo usado (need). */
(function () {
'use strict';
const V = (r, s) => XL.val(r, s);
const R = (r, s) => XL.raw(r, s);
const C = (r, s) => XL.cell(r, s);
const isF = (r, s) => R(r, s).startsWith('=');
const near = (a, b, tol) => typeof a === 'number' && Math.abs(a - b) < (tol || 1e-6) * Math.max(1, Math.abs(b));
const cols = (a, b) => { const o = []; for (let c = XL.CI(a); c <= XL.CI(b); c++) o.push(XL.CL(c)); return o; };
const refs = (c1, c2, r1, r2) => { const o = []; for (const c of cols(c1, c2)) for (let r = r1; r <= r2; r++) o.push(c + r); return o; };
const all = (list, fn) => list.every(fn);
const findRow = (txt, from, to, sheet) => { for (let r = from || 1; r <= (to || 60); r++) { const v = R('A' + r, sheet); if (v && v.toLowerCase().includes(txt.toLowerCase())) return r; } return 0; };
const selIs = (a) => XL.selection() === a;
const BLUE = '#0000ff';
const YEARS5 = ['2026E', '2027E', '2028E', '2029E', '2030E'];

/* ---------- datos del deal ---------- */
const COMPS = [
  ['Gofres Bravo', 412, 446, 62, 620], ['Masas del Norte', 288, 301, 41, 370], ['Panadería Industrial Lusitana', 655, 702, 95, 905],
  ['Congelados Ibéricos', 1210, 1288, 170, 1530], ['Bollería Atlántica', 198, 219, 27, 260], ['Dulces Moncayo', 340, 352, 46, 400],
  ['Hojaldres del Sur', 265, 290, 39, 365], ['Frío Galaico', 870, 905, 118, 1120], ['Rosquillas Reales', 150, 171, 24, 245],
  ['Pastas Ampurdán', 505, 528, 70, 640], ['Croissantería Levante', 322, 349, 50, 480], ['Buñuelos Castilla', 230, 236, 29, 255],
];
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
  return c;
}
const compsW = { A: 196, B: 82, C: 88, D: 62, E: 84, F: 66, G: 74, H: 82, I: 96, J: 84, K: 120, L: 64 };
function pl() {
  const c = { A1: { v: 'Churros Ferrán – Cuenta de resultados proyectada (€m)', b: true }, A3: { v: '€m', b: true } };
  YEARS5.forEach((y, i) => { c[XL.CL(i + 1) + '3'] = { v: y, b: true, al: 'r' }; });
  const put = (r, label, arr, extra) => { c['A' + r] = Object.assign({ v: label }, extra || {}); arr && arr.forEach((n, i) => { c[XL.CL(i + 1) + r] = { v: n, color: BLUE, nf: { t: 'num', d: 0 } }; }); };
  put(4, 'Churros congelados', [182, 196, 211, 227, 244]); put(5, 'Porras y especialidades', [64, 70, 77, 84, 92]); put(6, 'Total ingresos', null, { b: true });
  put(8, 'Harina y materias primas', [58, 62, 67, 72, 77]); put(9, 'Coste del aceite', [23, 25, 27, 29, 31]); put(10, 'Personal', [41, 43, 45, 47, 49]); put(11, 'Energía', [17, 18, 19, 20, 21]);
  put(12, 'Total costes', null, { b: true }); put(14, 'EBITDA', null); put(15, 'Margen EBITDA', null, { i: true });
  YEARS5.forEach((y, i) => { const L = XL.CL(i + 1); c[L + '6'] = { v: `=SUMA(${L}4:${L}5)`, nf: { t: 'num', d: 0 } }; c[L + '12'] = { v: `=SUMA(${L}8:${L}11)`, nf: { t: 'num', d: 0 } }; c[L + '14'] = { v: `=${L}6-${L}12`, nf: { t: 'num', d: 0 } }; c[L + '15'] = { v: `=${L}14/${L}6`, nf: { t: 'pct', d: 0 }, i: true }; });
  return c;
}
const plW = { A: 200, B: 70, C: 70, D: 70, E: 70, F: 70 };
const balanceCells = (fixed) => ({
  A1: { v: 'Churros Ferrán – Balance a cierre 2026E (€m)', b: true }, B3: { v: '2026E', b: true, al: 'r' },
  A4: 'Activo fijo', B4: '420', A5: 'Existencias', B5: '85', A6: 'Clientes', B6: '64', A7: 'Caja', B7: '37', A8: { v: 'Total activo', b: true }, B8: { v: '=SUMA(B4:B7)', b: true },
  A10: 'Capital social', B10: '150', A11: 'Reservas', B11: '=B21', A12: 'Deuda financiera', B12: '260', A13: 'Proveedores', B13: '71', A14: { v: 'Total pasivo y patrimonio neto', b: true }, B14: { v: '=SUMA(B10:B13)', b: true },
  A16: { v: 'Comprobación (debe ser 0)', b: true }, B16: { v: '=B14-B8', b: true, color: '#c00000' },
  A19: 'Reservas iniciales', B19: '92', A20: 'Resultado del ejercicio', B20: '33', A21: 'Reservas finales', B21: fixed ? '=B19+B20' : { v: '4342', note: 'Puesto por Kevin, no tocar' },
});

/* ---------- data room: 300 clientes de Churros Ferrán ---------- */
function dataRoom() {
  const rnd = window.RNG(20261222); const r = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const tipos = ['Bar', 'Churrería', 'Hotel', 'Cafetería', 'Parque temático', 'Catering'];
  const nombres = ['El Sol', 'La Plaza', 'Manolo', 'El Puerto', 'Rocío', 'La Feria', 'Alba', 'El Norte', 'San Ginés', 'Triana', 'La Ola', 'Gran Vía', 'El Retiro', 'Las Ramblas', 'La Alameda', 'Mercado', 'Del Carmen', 'Santa Ana', 'El Molino', 'La Estación'];
  const ciudades = ['Madrid', 'Sevilla', 'Bilbao', 'Valencia', 'Zaragoza', 'Málaga', 'Murcia', 'Vigo', 'Granada', 'Alicante'];
  const fechas = n => [`${r(1, 28)}/${r(1, 12)}/20${r(15, 24)}`, `20${r(15, 24)}-${String(r(1, 12)).padStart(2, '0')}-${String(r(1, 28)).padStart(2, '0')}`, `${r(1, 28)}-${['ene', 'feb', 'mar', 'abr', 'may', 'jun'][r(0, 5)]}-${r(15, 24)}`][n % 3];
  const rows = []; let others = 0;
  for (let i = 0; i < 299; i++) { const v = r(8, 180); const nm = tipos[r(0, 5)] + ' ' + nombres[r(0, 19)] + ' ' + (i + 1); rows.push([nm, ciudades[r(0, 9)], fechas(i), v, 'no']); }
  // 12 duplicados: mismo cliente repetido por un error del vendedor
  for (let k = 0; k < 12; k++) { const j = r(0, 286); rows[j + 12 - k] = [rows[j][0], rows[j][1], rows[j][2], rows[j][3], 'sí']; }
  rows.forEach(x => { if (x[4] === 'no') others += x[3]; });
  const pepa = Math.round(others * 0.41 / 0.59);
  rows.splice(r(120, 220), 0, ['Churrería La Pepa', 'Madrid', '3/5/2015', pepa, 'no']);
  const cells = { A1: { v: 'Cliente', b: true }, B1: { v: 'Ciudad', b: true }, C1: { v: 'Fecha de alta', b: true }, D1: { v: 'Ventas 2025 (k€)', b: true, al: 'r' }, E1: { v: 'Duplicado', b: true }, F1: { v: 'Ventas netas', b: true, al: 'r' } };
  rows.forEach((x, i) => { const n = i + 2; cells['A' + n] = x[0]; cells['B' + n] = x[1]; cells['C' + n] = "'" + x[2]; cells['D' + n] = { v: String(x[3]), nf: { t: 'num', d: 0 } }; cells['E' + n] = x[4]; cells['F' + n] = { v: `=SI(E${n}="sí";0;D${n})`, nf: { t: 'num', d: 0 } }; });
  let net = 0; rows.forEach(x => { if (x[4] === 'no') net += x[3]; });
  const top = rows.filter(x => x[4] === 'no').map(x => x[3]).sort((a, b) => b - a).slice(0, 10).reduce((s, x) => s + x, 0);
  return { cells, n: rows.length, pepaW: pepa / net, topW: top / net };
}

/* ---------- P&L trimestral del día 5 ---------- */
function plQ() {
  const c = { A1: { v: 'Churros Ferrán – Cuenta de resultados (€m)', b: true } };
  const hdr = ['T1 26', 'T2 26', 'T3 26', 'T4 26', '2026E', 'T1 27', 'T2 27', 'T3 27', 'T4 27', '2027E', '2028E', '2029E', '2030E'];
  hdr.forEach((h, i) => { c[XL.CL(i + 1) + '3'] = { v: h, b: true, al: 'r' }; });
  c.A3 = { v: '€m', b: true };
  const lines = [[4, 'Churros congelados y especialidades de temporada', [44, 47, 43, 48], [48, 51, 47, 50], [211, 227, 244]], [5, 'Porras', [15, 17, 16, 16], [17, 18, 17, 18], [77, 84, 92]],
    [9, 'Harina y materias primas', [15, 16, 15, 16], [16, 17, 16, 17], [67, 72, 77]], [10, 'Personal', [10, 11, 10, 12], [11, 11, 11, 12], [45, 47, 49]], [11, 'Energía', [4, 5, 4, 5], [5, 4, 5, 4], [19, 20, 21]]];
  lines.forEach(([r, lab, q1, q2, yrs]) => { c['A' + r] = lab; q1.forEach((n, i) => c[XL.CL(1 + i) + r] = { v: n, color: BLUE }); c['F' + r] = `=SUMA(B${r}:E${r})`; q2.forEach((n, i) => c[XL.CL(6 + i) + r] = { v: n, color: BLUE }); c['K' + r] = `=SUMA(G${r}:J${r})`; yrs.forEach((n, i) => c[XL.CL(11 + i) + r] = { v: n, color: BLUE }); });
  c.A6 = { v: 'Total ingresos', b: true }; c.A12 = { v: 'Total costes', b: true }; c.A14 = { v: 'EBITDA', b: true };
  cols('B', 'N').forEach(L => { c[L + '6'] = { v: `=SUMA(${L}4:${L}5)`, b: true }; c[L + '12'] = { v: `=SUMA(${L}9:${L}11)`, b: true }; c[L + '14'] = { v: `=${L}6-${L}12`, b: true }; });
  return c;
}

/* ---------- DCF del día 8 (plantilla que deja Lupe) ---------- */
function dcfTemplate() {
  const c = { A1: { v: 'DCF – Churros Ferrán (€m)', b: true }, A3: 'WACC', B3: { v: '9%', color: BLUE, nf: { t: 'pct', d: 1 } }, A4: 'g (perpetuidad)', B4: { v: '2%', color: BLUE, nf: { t: 'pct', d: 1 } },
    A5: { v: 'Flujo de caja libre', b: true }, A6: 'Periodo', A7: 'Factor de descuento', A8: 'VP del flujo', A10: 'Suma VP flujos', A11: 'Valor terminal', B11: { v: '=F5*(1+B4)/(B3-B4)', nf: { t: 'num', d: 0 } }, A12: 'VP valor terminal', B12: { v: '=B11*F7', nf: { t: 'num', d: 0 } }, A13: { v: 'Enterprise Value', b: true }, B13: { v: '=B10+B12', b: true, nf: { t: 'num', d: 0 } },
    A15: { v: 'Sensibilidad del EV: WACC (↓) × g (→)', b: true }, D16: { v: '=B13', nf: { t: 'num', d: 0 } } };
  YEARS5.forEach((y, i) => { const L = XL.CL(i + 1); c[L + '2'] = { v: y, b: true, al: 'r' }; c[L + '6'] = String(i + 1); });
  ['1%', '1,5%', '2%', '2,5%', '3%'].forEach((g, i) => c[XL.CL(4 + i) + '16'] = { v: g, b: true, nf: { t: 'pct', d: 1 } });
  ['8%', '8,5%', '9%', '9,5%', '10%'].forEach((w, i) => c['D' + (17 + i)] = { v: w, b: true, nf: { t: 'pct', d: 1 } });
  return c;
}
const FLUJOS = (() => { const c = { A1: { v: 'Churros Ferrán – Flujos de caja (€m)', b: true } };
  YEARS5.forEach((y, i) => { const L = XL.CL(i + 1); c[L + '3'] = { v: y, b: true, al: 'r' }; c[L + '4'] = { v: [81, 91, 102, 113, 125][i], color: BLUE }; c[L + '5'] = { v: [22, 24, 26, 28, 30][i], color: BLUE }; c[L + '6'] = { v: [15, 17, 19, 21, 23][i], color: BLUE }; c[L + '7'] = { v: `=${L}4-${L}5-${L}6`, b: true }; });
  Object.assign(c, { A4: 'EBITDA', A5: 'Capex', A6: 'Impuestos', A7: { v: 'Flujo de caja libre', b: true } }); return c; })();
const FCF = [44, 50, 57, 64, 72];
function evAt(w, g) { let pv = 0; FCF.forEach((f, i) => { pv += f / Math.pow(1 + w, i + 1); }); return pv + FCF[4] * (1 + g) / (w - g) / Math.pow(1 + w, 5); }

/* =========================================================================================== */
/* Plan MO-230 (Microsoft Office Specialist: Excel for Business Finance Associate). Temario oficial:
   arch-center.azureedge.net/Credentials/exam-mo-230-mos-excel-for-business-finance-associate.pdf
   Cada día tiene fecha real (una sesión por día laborable hasta el examen, saltando el 22 por el PL-900),
   lo que cubre del temario y lo que hay que repasar en Excel real porque el juego no lo simula. */
window.EXAMEN = { codigo: 'MO-230', nombre: 'Excel for Business Finance Associate', fecha: '2027-01-06', fechaTxt: 'mié 6 ene',
  areas: [
    ['1. Preparar datos financieros', 'Importar y exportar · limpiar (duplicados, filas y columnas, formato) · validación y protección · funciones de texto y fecha, relleno'],
    ['2. Análisis financiero', 'Análisis horizontal y vertical · presupuesto contra real · ratios y valor temporal del dinero · auditoría de fórmulas'],
    ['3. Préstamos e inversiones', 'PAGO y cuadro de amortización · escenarios de préstamo · precio y rendimiento de bonos · valoración de acciones'],
    ['4. Previsiones', 'Hoja de previsión · tasas de crecimiento · análisis Y si · presupuesto de caja · gráficos, dashboards y accesibilidad'],
  ] };
window.DAYS = [
/* ===================== DÍA 1 ===================== */
{
  id: 'd1', fecha: '2026-12-18', fechaTxt: 'vie 18 dic', mo230: {"area": "1. Preparar datos", "cubre": ["Moverse por libros heredados (Ir a, Ctrl+Flecha)", "Importar y exportar: Archivo > Guardar como (F12) en CSV, PDF y .xlsx"], "repasar": ["Datos > Obtener datos desde texto/CSV y web (Power Query)"]},
  n: 'Día 1', dia: 'lunes', hora: '08:47', titulo: 'Escritorio sin ratón', cara: 'panico',
  escena: [
    ['narrador', 'Lunes. El ascensor se abre en la planta 14 de Bastida & Llorente Partners, Paseo de la Castellana. Primer día como 1st Year Analyst en M&A.'],
    ['narrador', 'En tu mesa: el cable del ratón cortado limpiamente y un pósit. «Los analistas de verdad no usan ratón. Bienvenido. Te lo devolvemos en dos semanas. — El equipo».'],
    ['marta', 'Eres el nuevo. Bien. Abre el modelo heredado de Churros Ferrán y léeme en voz alta los ingresos de 2025, el EBITDA y la deuda neta.'],
    ['tu', '¿Y el ratón?'],
    ['marta', 'El ratón no va a volver en dos semanas. Primero, diez minutos de drills conmigo. Luego el modelo.'],
  ],
  leccion: [
    ['marta', 'Flechas para moverte. Y si tienes prisa, Ctrl+Flecha: salta hasta donde se acaban los datos.', 'ctrl-flecha'],
    ['marta', 'Ctrl+Inicio. Te devuelve a casa. Ojalá en la vida real.', 'ctrl-inicio'],
    ['marta', 'Ctrl+Fin te lleva a la última celda usada. Ahí es donde la gente esconde cosas.', 'ctrl-fin'],
    ['marta', 'Inicio, a secas, te lleva al principio de la fila.', 'inicio'],
    ['marta', 'AvPág y RePág: una pantalla entera de golpe. Para listados largos.', 'avpag'],
    ['marta', 'F2 para mirar dentro de una celda. Esc para salir sin romper nada.', 'f2-esc'],
    ['marta', 'Enter confirma y baja.', 'enter'],
    ['marta', 'Tab confirma y va a la derecha.', 'tab'],
    ['marta', 'Supr borra el contenido. Sin preguntar. Úsalo con respeto.', 'supr'],
  ],
  drills: ['ctrl-flecha', 'ctrl-inicio', 'ctrl-fin', 'inicio', 'avpag', 'f2-esc', 'enter', 'tab', 'supr'],
  mision: {
    intro: [['marta', 'Ahora el modelo de verdad. Seis hojas, todo heredado. Las cifras están en la hoja P&L. Cuento tus pulsaciones.']],
    setup: () => ({ file: 'Porra_Modelo_heredado.xlsx', sheets: [
      { name: 'P&L', colW: { A: 210, B: 70, C: 70, D: 70, E: 70, F: 70 }, cells: (() => {
        const c = { A1: { v: 'Churros Ferrán – Histórico (€m)', b: true }, A3: { v: '€m', b: true } };
        ['2021', '2022', '2023', '2024', '2025'].forEach((y, i) => c[XL.CL(i + 1) + '3'] = { v: y, b: true, al: 'r' });
        const rows = [[4, 'Ingresos', [388, 402, 441, 476, 512]], [5, 'Coste de ventas', [-201, -207, -226, -243, -259]], [6, 'Margen bruto', null], [7, 'Gastos generales', [-88, -90, -95, -99, -104]], [8, 'Otros', [-3, -2, -4, -3, -4]], [9, 'EBITDA', null]];
        rows.forEach(([r, l, a]) => { c['A' + r] = r === 9 || r === 6 ? { v: l, b: true } : l; cols('B', 'F').forEach((L, i) => { c[L + r] = a ? String(a[i]) : r === 6 ? `=${L}4+${L}5` : `=${L}6+${L}7+${L}8`; }); });
        c.A12 = { v: 'Deuda (€m)', b: true }; c.A13 = 'Deuda financiera'; c.A14 = 'Caja'; c.A15 = { v: 'Deuda neta', b: true };
        cols('B', 'F').forEach((L, i) => { c[L + '13'] = String([300, 295, 290, 284, 280][i]); c[L + '14'] = String([-31, -28, -24, -22, -20][i]); c[L + '15'] = `=${L}13+${L}14`; });
        c.A19 = { v: 'Para Marta', b: true }; c.B19 = { v: 'Ingresos', al: 'r' }; c.C19 = { v: 'EBITDA', al: 'r' }; c.D19 = { v: 'Deuda neta', al: 'r' }; c.A20 = '2025';
        c.A33 = { v: 'notas a medias: revisar con Kevin el ajuste de…', i: true }; c.C33 = { v: 'pdte!!', i: true };
        return c; })() },
      { name: 'Balance', cells: { A1: { v: 'Balance (ver mañana)', b: true } } }, { name: 'Comps', cells: { A1: { v: 'Comparables (mañana a las 9:30)', b: true } } },
      { name: 'DCF', cells: { A1: { v: 'DCF (vacía)', b: true } } }, { name: 'Notas', cells: { A1: 'pd: el ratón no está aquí tampoco. —M.' } }, { name: 'Kevin (no tocar)', cells: { A1: 'no tocar bro' } }] }),
    objs: [
      { who: 'marta', txt: 'Ve a los ingresos de 2025 (F4). Máximo 5 pulsaciones.', maxKeys: 5, pista: ['Primero baja al bloque de datos y luego salta a la derecha.', 'Ctrl+↓ desde A1 llega a la cabecera; ↓ una vez; y Ctrl+→ hasta el último año.', 'Ctrl+↓, ↓, Ctrl+→'], need: ['ctrlArrow'], ok: () => XL.active() === 'F4', done: ['tu', 'Ingresos 2025: 512 millones.'] },
      { who: 'marta', txt: 'Ahora el EBITDA de 2025 (F9). Máximo 3 pulsaciones.', maxKeys: 3, pista: ['Estás en la columna buena. Solo hay que bajar hasta el final del bloque.', 'Un salto con Ctrl.', 'Ctrl+↓'], need: ['ctrlArrow'], ok: () => XL.active() === 'F9', done: ['tu', 'EBITDA 2025: 145.'] },
      { who: 'marta', txt: '¿Ese EBITDA es un número o una fórmula? Entra a mirarlo y sal sin tocar nada.', pista: ['Hay una tecla de función para editar.', 'F2 entra; Esc sale sin cambiar.', 'F2, Esc'], need: ['cancelEdit'], ok: () => !XL.editing() && R('F9') === '=F6+F7+F8' && XL.active() === 'F9', done: ['marta', 'Fórmula. Bien. Nunca te fíes de un número que parece una fórmula.'] },
      { who: 'marta', txt: 'La deuda neta de 2025 (F15). Máximo 4 pulsaciones.', maxKeys: 4, pista: ['Hay un hueco entre bloques: el primer salto cruza el hueco.', 'Ctrl+↓ dos veces.', 'Ctrl+↓, Ctrl+↓'], need: ['ctrlArrow'], ok: () => XL.active() === 'F15', done: ['tu', 'Deuda neta: 260.'] },
      { who: 'marta', txt: 'Apúntamelo en la fila 20: 512 en B20, 145 en C20 y 260 en D20.', pista: ['Ve a B20 y escribe hacia la derecha.', 'Tab confirma y salta a la derecha.', 'Flechas hasta B20 y luego 512, Tab, 145, Tab, 260, Enter'], ok: () => near(V('B20'), 512) && near(V('C20'), 145) && near(V('D20'), 260), done: ['marta', 'Copiado. Ya sabes más del modelo que Kevin.'] },
      { who: 'marta', txt: 'Vuelve a casa (A1).', pista: ['El atajo que siempre vuelve a A1.', 'Ctrl más una tecla de inicio.', 'Ctrl+Inicio'], need: ['ctrlHome'], ok: () => XL.active() === 'A1', done: ['marta', 'Úsalo cada vez que te pierdas.'] },
      { who: 'marta', txt: 'Alguien dejó notas a medias al final de la hoja. Encuéntralas y bórralas (las dos celdas).', pista: ['Lo contrario de Ctrl+Inicio te lleva a la esquina de lo usado.', 'Ctrl+Fin te deja en la fila 33. Inicio te lleva al principio de la fila. Supr borra.', 'Ctrl+Fin, Inicio, Supr, →→, Supr'], need: ['delete'], ok: () => !R('A33') && !R('C33'), done: ['marta', '…vale. Sí. Las dejé yo. Bienvenido al equipo.'] },
    ],
  },
  cafe: 8,
  clue: null,
  postit: 'Ctrl+Inicio = volver a casa.',
  cierre: [['marta', 'Mañana a las 9:30: comps. Y trae café.'], ['narrador', 'Al salir, ves a Kevin guardar algo gris en su mochila a toda prisa.']],
},
/* ===================== DÍA 2 ===================== */
{
  id: 'd2', fecha: '2026-12-21', fechaTxt: 'lun 21 dic', mo230: {"area": "1. Preparar datos", "cubre": ["Limpiar datos: eliminar filas duplicadas", "Transformar: Rellenar abajo/derecha (Ctrl+J / Ctrl+D) y series"], "repasar": ["Datos > Quitar duplicados", "Inicio > Rellenar > Series y Datos > Relleno rápido"]},
  n: 'Día 2', dia: 'martes', hora: '09:30', titulo: 'Comps al amanecer', cara: 'neutral', kevin: true,
  escena: [
    ['narrador', 'Marta te pasa la tabla de 12 comparables: Gofres Bravo, Masas del Norte, Panadería Industrial Lusitana… Está hecha un desastre.'],
    ['marta', 'Filas duplicadas, el EBITDA pegado donde no toca y faltan fórmulas. Límpiala.'],
    ['marta', 'Selecciona toda la columna de EBITDA. Si te veo pulsar Mayús+Flecha 40 veces, me tiro por la ventana. Ctrl+Mayús+Flecha.'],
    ['kevin', 'Yo lo hago con el ratón y voy igual de rápido, bro.'],
  ],
  leccion: [
    ['marta', 'Mayús+Flecha amplía la selección celda a celda.', 'mayus-flecha'],
    ['marta', 'Ctrl+Mayús+Flecha la amplía hasta el final de los datos. Esto es lo que quiero ver.', 'ctrl-mayus-flecha'],
    ['marta', 'Mayús+Espacio: la fila entera.', 'mayus-espacio'],
    ['marta', 'Ctrl+Espacio: la columna entera.', 'ctrl-espacio'],
    ['marta', 'Ctrl+E selecciona la región actual. Ojo: en el Excel en inglés es Ctrl+A. Aquí Ctrl+A es Abrir.', 'ctrl-e'],
    ['marta', 'Ctrl+X corta y Ctrl+V pega. Para mover cosas de sitio.', 'cortar-pegar'],
    ['marta', 'Ctrl+C copia. Ya lo sabías. Demuéstralo.', 'copiar-pegar'],
    ['kevin', '(Kevin se acerca a tu teclado.) Te ayudo, bro.', 'deshacer-rehacer'],
    ['marta', 'Ctrl+Enter escribe lo mismo en toda la selección de una vez.', 'ctrl-enter'],
    ['marta', 'Ctrl+J rellena hacia abajo. En Excel en español la D es de «derecha».', 'rellenar-abajo'],
    ['marta', 'Y Ctrl+D rellena hacia la derecha.', 'rellenar-derecha'],
  ],
  drills: ['mayus-flecha', 'ctrl-mayus-flecha', 'mayus-espacio', 'ctrl-espacio', 'ctrl-e', 'cortar-pegar', 'deshacer-rehacer', 'ctrl-enter', 'rellenar-abajo', 'rellenar-derecha'],
  mision: {
    intro: [['marta', 'Ahora los comps de verdad. Kevin hace lo mismo en la mesa de al lado. Con ratón.']],
    setup: () => ({ file: 'Porra_Comps_v3.xlsx', sheets: [{ name: 'Comps', colW: compsW, cells: comps('messy') }], select: 'A1' }),
    objs: [
      { who: 'marta', txt: 'Hay dos empresas repetidas (Panadería Industrial Lusitana y Frío Galaico). Borra las dos filas duplicadas enteras.', pista: ['Primero se selecciona la fila entera, luego se elimina.', 'Mayús+Espacio selecciona la fila. Para eliminar: Ctrl y el signo menos (eso lo verás a fondo el viernes).', 'Mayús+Espacio, Ctrl+-'], need: ['deleteRow'],
        ok: () => { const n = []; for (let r = 4; r <= 20; r++) { const v = R('A' + r); if (v && v !== 'Media') n.push(v); } return n.length === 12 && new Set(n).size === 12; }, done: ['marta', 'Mayús+Espacio y Ctrl+-. Combo de analista.'] },
      { who: 'marta', txt: 'El EBITDA está en la columna K. Córtalo entero (K3:K15) y pégalo en E3.', pista: ['Selecciona K3 y extiende hasta el final de los datos de un golpe. Luego cortar y pegar.', 'Ctrl+Mayús+↓ selecciona. Cortar es Ctrl+X.', 'Desde A3, Ctrl+→ dos veces llega a K3. Ctrl+Mayús+↓, Ctrl+X, ve a E3, Ctrl+V'], need: ['cut'],
        ok: () => all(COMPS, (x, i) => near(V('E' + (4 + i)), x[3])) && R('E3') === 'EBITDA 25E' && !R('K4'), done: ['marta', 'Mira cómo desaparecen los #¡DIV/0!. Eso es cortar y pegar bien.'] },
      { who: 'marta', txt: 'El margen (columna F) solo está en F4. Selecciona F4:F15 y rellena hacia abajo.', pista: ['Selecciona hasta el final y rellena.', 'Ctrl+Mayús+↓ no sirve aquí (la columna está vacía): Mayús+↓ hasta F15. Rellenar abajo es Ctrl+J.', 'F4, Mayús+↓ hasta F15, Ctrl+J'], need: ['fillDown'],
        ok: () => all(COMPS, (x, i) => isF('F' + (4 + i)) && near(V('F' + (4 + i)), x[3] / x[2])), done: ['marta', 'Ctrl+J. Grábatelo.'] },
      { who: 'marta', txt: 'La fila de Media (17) solo tiene fórmula en B. Selecciona B17:H17 y rellena hacia la derecha.', pista: ['Igual que antes, pero hacia la derecha.', 'Ctrl y la D de «derecha».', 'B17, Mayús+→ hasta H17, Ctrl+D'], need: ['fillRight'],
        ok: () => all(cols('C', 'H'), L => R(L + '17').startsWith('=PROMEDIO(' + L + '4:' + L + '15')), done: ['tu', 'Ctrl+J abajo, Ctrl+D derecha.'] },
      { who: 'marta', txt: 'Columna I: escribe «Bloomberg» como fuente en I4:I15, todo de una vez.', pista: ['Selecciona el rango, escribe una vez y confirma en todas.', 'Ctrl+Enter confirma en toda la selección.', 'I4, Mayús+↓ hasta I15, Bloomberg, Ctrl+Enter'], need: ['ctrlEnter'],
        ok: () => refs('I', 'I', 4, 15).every(x => R(x) === 'Bloomberg'), done: ['marta', 'Ctrl+Enter. Te acabas de ahorrar once Enter.'] },
      { who: 'kevin', txt: 'Kevin ha «ayudado» desde tu teclado y ha escrito encima del EV de Bollería Atlántica (G8). Deshazlo.', pre: () => { XL.snap(); XL.set('G8', 'lol, bro'); XL.refresh(); },
        pista: ['Lo que se hizo se puede deshacer.', 'La Z.', 'Ctrl+Z'], need: ['undo'], ok: () => near(V('G8'), 260), done: ['marta', 'Kevin, tu mesa es la otra.'] },
      { who: 'marta', txt: 'Selecciona toda la tabla de un golpe (A3:I15) para que la copie en el pitch.', pista: ['Ponte dentro de la tabla y selecciona la región actual.', 'Ctrl+E (en inglés sería Ctrl+A).', 'Ctrl+Inicio, ↓↓, Ctrl+E'], need: ['selAll'], ok: () => selIs('A3:I15'), done: ['marta', 'Perfecto. Bruno viene hacia aquí. Corre.'] },
    ],
  },
  cafe: 8,
  clue: 'En la papelera de Kevin asoma un cable gris. (Es el de su cargador. Pista falsa.)',
  postit: 'Ctrl+Mayús+Flecha. Gracias por no hacerme mirar 40 Mayús+Flecha. —M.',
  cierre: [['kevin', 'Yo ya casi he acabado, bro.'], ['narrador', 'La barra de progreso de Kevin marca 31%.']],
},
/* ===================== DÍA 3 ===================== */
{
  id: 'd3', fecha: '2026-12-23', fechaTxt: 'mié 23 dic', mo230: {"area": "1. Preparar datos · 4. Presentar", "cubre": ["Formato coherente: número, moneda, porcentaje, bordes, Ctrl+1", "Formato de estados financieros para presentar"], "repasar": ["Estilos de celda y Copiar formato"]},
  n: 'Día 3', dia: 'miércoles', hora: '11:00', titulo: 'Azul banca', cara: 'panico', bruno: true,
  escena: [
    ['narrador', 'Bruno Alcázar, «el Tiburón», aparece detrás de tu silla sin hacer ruido. Mira la tabla de comps cinco segundos eternos.'],
    ['bruno', 'Inputs en azul. Fórmulas en negro. Números con separador de miles. Porcentajes con un decimal. Diez minutos.'],
    ['marta', '(por chat) Ctrl+1 abre el formato de celdas. Ctrl+Mayús+5 es porcentaje. Para el color, Alt, O y sigue las letras. No le mires a los ojos.'],
  ],
  leccion: [
    ['marta', 'Negrita: Ctrl+N. El navegador se queda Ctrl+N para abrir ventanas, así que aquí usa Ctrl+2, que Excel también acepta.', 'negrita'],
    ['marta', 'Cursiva: Ctrl+K (o Ctrl+3).', 'cursiva'],
    ['marta', 'Ctrl+Mayús+1: número con separador de miles.', 'formato-numero'],
    ['marta', 'Ctrl+Mayús+4: moneda.', 'formato-moneda'],
    ['marta', 'Ctrl+Mayús+5: porcentaje.', 'formato-porcentaje'],
    ['bruno', 'Borde exterior: Ctrl+Mayús+&. En tu teclado el & está en el 6.', 'borde'],
    ['bruno', 'Y Ctrl+Mayús+_ quita los bordes. Los de Kevin, sobre todo.', 'quitar-borde'],
    ['marta', 'Ctrl+1 abre Formato de celdas. Todo con flechas, Tab y Enter.', 'ctrl1-decimales'],
    ['marta', 'La cinta: pulsa y suelta Alt. Salen letras encima de las pestañas. O es Inicio. Luego sigue las letras del botón.', 'cinta-color'],
    ['marta', 'Los decimales también están en la cinta de Inicio.', 'cinta-decimales'],
  ],
  drills: ['negrita', 'cursiva', 'formato-numero', 'formato-moneda', 'formato-porcentaje', 'borde', 'quitar-borde', 'ctrl1-decimales', 'cinta-color', 'cinta-decimales'],
  mision: {
    intro: [['bruno', 'El reloj corre. El Bruno-ómetro también.']],
    setup: () => { const c = comps('clean'); ['D10', 'E10', 'F10', 'D11', 'E11', 'F11'].forEach(k => { c[k] = Object.assign(typeof c[k] === 'object' ? c[k] : { v: c[k] }, { bd: { t: 1, b: 1, l: 1, r: 1 } }); }); return { file: 'Porra_Comps_v4.xlsx', sheets: [{ name: 'Comps', colW: compsW, cells: c }], select: 'A1' }; },
    objs: [
      { who: 'bruno', txt: 'Kevin ha puesto bordes en D10:F11. Fuera.', pista: ['Selecciona y quita bordes.', 'Ctrl+Mayús+_ (el guion bajo).', 'D10, Mayús+↓, Mayús+→→, Ctrl+Mayús+_'], need: ['noBorder'], ok: () => refs('D', 'F', 10, 11).every(x => !C(x).bd), done: ['bruno', 'Mm.'] },
      { who: 'bruno', txt: 'Cabeceras (fila 3) en negrita.', pista: ['Fila entera y negrita.', 'Mayús+Espacio y Ctrl+N (aquí Ctrl+2).', 'A3, Mayús+Espacio, Ctrl+2'], need: ['bold'], ok: () => all(cols('A', 'H'), L => C(L + '3').b), done: ['bruno', 'Sigue.'] },
      { who: 'bruno', txt: 'Ingresos (B4:C15) con separador de miles y sin decimales.', pista: ['Primero el formato de número, luego quita decimales.', 'Ctrl+Mayús+1 y luego Ctrl+1 con ← para dejar 0 decimales (o la cinta de Inicio).', 'B4:C15, Ctrl+Mayús+1, Ctrl+1, ←←, Enter'],
        ok: () => all(refs('B', 'C', 4, 15), x => C(x).nf && C(x).nf.t === 'num' && (C(x).nf.d || 0) === 0), done: ['bruno', '¿Ves? Nadie cuenta céntimos de churro.'] },
      { who: 'bruno', txt: 'Crecimiento (D4:D15) y margen (F4:F15) en porcentaje con un decimal.', pista: ['Primero porcentaje, luego un decimal más.', 'Ctrl+Mayús+5 da 0 %. Para el decimal: Ctrl+1 y →, o la cinta.', 'D4:D15: Ctrl+Mayús+5, Ctrl+1, →, Enter. Repite en F4:F15'],
        ok: () => all([...refs('D', 'D', 4, 15), ...refs('F', 'F', 4, 15)], x => C(x).nf && C(x).nf.t === 'pct' && C(x).nf.d === 1), done: ['bruno', 'Eso son porcentajes.'] },
      { who: 'bruno', txt: 'Inputs en azul banca: B4:C15, E4:E15 y G4:G15.', pista: ['Color de fuente. Por Ctrl+1 → Fuente o por la cinta.', 'Alt, O y las letras de Color de fuente; o Ctrl+1, Tab, Azul.', 'Selecciona cada bloque y aplica Azul (inputs)'],
        bad: () => { const bad = [...refs('B', 'C', 4, 15), ...refs('E', 'E', 4, 15), ...refs('G', 'G', 4, 15)].some(x => C(x).color && C(x).color !== BLUE); return bad ? 'Esto no es azul banca. Esto es azul piscina.' : ''; },
        ok: () => all([...refs('B', 'C', 4, 15), ...refs('E', 'E', 4, 15), ...refs('G', 'G', 4, 15)], x => C(x).color === BLUE), done: ['bruno', 'Azul banca. Ahora sí.'] },
      { who: 'bruno', txt: 'La fila de Media (A17:H17) en cursiva.', pista: ['Fila y cursiva.', 'Ctrl+K o Ctrl+3.', 'A17, Mayús+Espacio, Ctrl+3'], need: ['italic'], ok: () => all(cols('A', 'H'), L => C(L + '17').i), done: ['bruno', 'Las medias se susurran.'] },
      { who: 'bruno', txt: 'Enmarca la tabla A3:H15 con un borde exterior.', pista: ['Selecciona el bloque de golpe y pon el borde.', 'Ctrl+E selecciona la región (ojo: la fila 17 está separada por un hueco). Borde: Ctrl+Mayús+&.', 'A3, Ctrl+E, Ctrl+Mayús+&'], need: ['border'],
        ok: () => C('A3').bd && C('A3').bd.t && C('A3').bd.l && C('H3').bd && C('H3').bd.r && C('A15').bd && C('A15').bd.b && C('H15').bd && C('H15').bd.b && C('H15').bd.r, done: ['bruno', 'Aceptable.'] },
    ],
  },
  cafe: 8,
  clue: 'En la mesa de Bruno hay una foto enmarcada de un equipo de analistas de 1998. Nadie tiene ratón.',
  postit: 'Azul = input. Negro = fórmula. Piscina = despido.',
  cierre: [['marta', 'Viniendo de él, «aceptable» es una medalla.']],
},
/* ===================== DÍA 4 ===================== */
{
  id: 'd4', fecha: '2026-12-24', fechaTxt: 'jue 24 dic', mo230: {"area": "2. Análisis financiero", "cubre": ["Referencias absolutas y mixtas (F4)", "SUMA, PROMEDIO, MAX, MIN, MEDIANA", "SUMAR.SI, CONTAR.SI y BUSCARX"], "repasar": ["SUMAR.SI.CONJUNTO, CONTAR.SI.CONJUNTO, INDICE+COINCIDIR"]},
  n: 'Día 4', dia: 'jueves', hora: '13:30', titulo: 'Almuerzo en la mesa', cara: 'neutral',
  escena: [
    ['narrador', 'Llega una ensalada triste que alguien pidió por ti.'],
    ['marta', 'Quiero los múltiplos de los comps mientras comes. Si se te mueve una referencia al arrastrar, F4. Fija la celda con dólares.'],
    ['kevin', 'Yo meto los dólares a mano.'], ['marta', 'Por eso sales a las cinco de la mañana.'],
  ],
  leccion: [
    ['marta', 'F4 con el cursor detrás de una referencia la fija: A1 → $A$1.', 'f4-absoluta'],
    ['marta', 'Pulsa F4 otra vez y el ciclo sigue: $A$1 → A$1 → $A1 → A1.', 'f4-mixta'],
    ['marta', 'No escribas referencias: señálalas con las flechas mientras escribes la fórmula.', 'senalar'],
    ['marta', 'Alt+=: Autosuma. El atajo más rentable de tu vida.', 'autosuma'],
    ['marta', 'Mayús+F3 abre Insertar función. Para cuando no te acuerdes de cómo se escribe MEDIANA.', 'insertar-funcion'],
    ['marta', 'Ctrl+º enseña todas las fórmulas de golpe (Ctrl+` en teclado inglés). Otra vez, y vuelven los números.', 'ver-formulas'],
    ['marta', 'Y F2 para entrar en una fórmula y arreglarla sin reescribirla.', 'f2-corregir'],
    ['marta', 'Examen MO-230, parte de análisis con fórmulas. SUMAR.SI suma solo lo que cumple un criterio: el saldo de una cuenta, las ventas de una ciudad.', 'sumar-si'],
    ['marta', 'CONTAR.SI cuenta lo que cumple un criterio. Los criterios con operador van entre comillas: ">500".', 'contar-si'],
    ['marta', 'BUSCARX: buscas un valor en una columna y te traes el de otra. Olvídate de BUSCARV.', 'buscarx'],
  ],
  drills: ['f4-absoluta', 'f4-mixta', 'senalar', 'autosuma', 'insertar-funcion', 'ver-formulas', 'f2-corregir', 'sumar-si', 'contar-si', 'buscarx'],
  mision: {
    intro: [['marta', 'Tienes los comps formateados de ayer. Múltiplos, media y mediana. La ensalada puede esperar.']],
    setup: () => { const c = comps('fmt'); Object.assign(c, { K2: { v: 'Ajuste por tamaño', al: 'r' }, L2: { v: '-10%', color: BLUE, nf: { t: 'pct', d: 0 } }, I3: { v: 'Múlt. ajustado', b: true, al: 'r' }, J3: { v: 'EV/Ventas', b: true, al: 'r' }, A16: { v: 'Total', b: true }, A18: { v: 'Mediana', b: true } });
      c.H17 = { v: '=PROMEDIO(H4:H14)', nf: { t: 'mult', d: 1 } };
      return { file: 'Porra_Comps_v5.xlsx', sheets: [{ name: 'Comps', colW: compsW, cells: c }], select: 'I4' }; },
    objs: [
      { who: 'marta', txt: 'En I4: =H4*(1+$L$2). Fija L2 con F4, no escribas los $.', pista: ['Escribe la fórmula y, con el cursor detrás de L2, una tecla de función.', 'F4.', '=H4*(1+L2 → F4 → ) → Enter'], need: ['f4'],
        bad: () => R('I4').includes('$L$2') ? '' : (isF('I4') ? 'Funciona, pero sin $L$2 se romperá al rellenar. Usa F4.' : ''),
        ok: () => R('I4').replace(/\s/g, '').includes('$L$2') && near(V('I4'), V('H4') * 0.9), done: ['marta', 'Candado puesto.'] },
      { who: 'marta', txt: 'Rellena I4 hacia abajo hasta I15.', pista: ['Selecciona I4:I15 y rellena.', 'Ctrl+J.', 'Mayús+↓ hasta I15, Ctrl+J'], need: ['fillDown'],
        ok: () => all(COMPS, (x, i) => near(V('I' + (4 + i)), V('H' + (4 + i)) * 0.9)), done: ['marta', 'Todos bien. El candado funciona.'] },
      { who: 'marta', txt: 'EV/Ventas en J4:J15 (= EV / Ingresos 25E), escrito una sola vez.', pista: ['Selecciona J4:J15, escribe la fórmula de la primera fila y confirma en todas.', 'Ctrl+Enter (las referencias relativas se ajustan solas).', 'J4:J15, =G4/C4, Ctrl+Enter'], need: ['ctrlEnter', 'fillDown'],
        ok: () => all(COMPS, (x, i) => near(V('J' + (4 + i)), x[4] / x[2])), done: ['marta', 'Bien. Ahora los totales.'] },
      { who: 'marta', txt: 'En G16, el EV total con Autosuma.', pista: ['El atajo que escribe =SUMA() solo.', 'Alt y el signo igual.', 'G16, Alt+=, Enter'], need: ['autosum'],
        ok: () => R('G16').startsWith('=SUMA(G4:G15)'), done: ['marta', 'Alt+=.'] },
      { who: 'marta', txt: 'Kevin ha tocado la media de H17: le falta una fila. Corrígela con F2 para que llegue a H15.', pista: ['Entra en la fórmula y cambia el 14 por 15.', 'F2, Retroceso dos veces, 15), Enter.', 'F2 → cambia H14 por H15 → Enter'], need: ['f2'],
        ok: () => R('H17').replace(/\s/g, '') === '=PROMEDIO(H4:H15)', done: ['marta', 'Kevin, por favor.'] },
      { who: 'marta', txt: 'En H18, la mediana de los múltiplos (H4:H15) con el cuadro Insertar función.', pista: ['Insertar función se abre con una tecla de función.', 'Mayús+F3.', 'H18, Mayús+F3, MEDIANA, Enter, H4:H15, Enter'], need: ['insertFn'],
        ok: () => R('H18').startsWith('=MEDIANA(') && (() => { const a = COMPS.map(x => x[4] / x[3]).sort((p, q) => p - q); return near(V('H18'), (a[5] + a[6]) / 2); })(), done: ['marta', 'La mediana es lo que miran los compradores. La media se la come Congelados Ibéricos.'] },
      { who: 'marta', txt: 'Revisión: enséñame todas las fórmulas de la hoja de golpe.', pista: ['Un atajo alterna valores y fórmulas.', 'Ctrl y la tecla a la izquierda del 1.', 'Ctrl+º'], need: ['showFormulas'], ok: () => XL.showFormulas(), done: ['marta', 'Todo en negro, todo fórmula. Bien.'] },
      { who: 'marta', txt: 'Vuelve a la vista normal.', pista: ['El mismo atajo.', 'Alterna.', 'Ctrl+º'], need: ['showFormulas'], ok: () => !XL.showFormulas(), done: ['tu', 'La ensalada sigue intacta.'] },
    ],
  },
  cafe: 8,
  postit: 'F4: el único candado que funciona en esta oficina.',
  cierre: [['marta', 'Come algo. Mañana Bruno quiere el modelo operativo.']],
},
/* ===================== DÍA 5 ===================== */
{
  id: 'd5', fecha: '2026-12-28', fechaTxt: 'lun 28 dic', mo230: {"area": "1. Preparar datos · 2. Análisis financiero", "cubre": ["Ocultar, eliminar e insertar filas y columnas", "Estructura del P&L para análisis horizontal (año contra año) y vertical (% sobre ventas)"], "repasar": ["Proteger hoja, celdas y libro (Revisar > Proteger hoja)"]},
  n: 'Día 5', dia: 'viernes', hora: '16:00', titulo: 'El modelo operativo', cara: 'neutral',
  escena: [
    ['narrador', 'Viernes por la tarde. Bruno quiere la cuenta de resultados de Churros Ferrán proyectada, con los trimestres agrupados.'],
    ['bruno', 'Falta el coste del aceite. ¿Cómo vas a modelizar churros sin aceite?'],
    ['marta', 'Ctrl++ inserta, Ctrl+- elimina. Alt+Mayús+→ agrupa. Y si Windows te cambia el idioma del teclado con Alt+Mayús, avísame: pasa.'],
  ],
  leccion: [
    ['marta', 'Mayús+Espacio y Ctrl++: fila nueva encima.', 'insertar-fila'],
    ['marta', 'Mayús+Espacio y Ctrl+-: fuera.', 'eliminar-fila'],
    ['marta', 'Ctrl+Espacio y Ctrl++: columna nueva a la izquierda.', 'insertar-columna'],
    ['marta', 'Ctrl+Espacio y Ctrl+-: columna fuera.', 'eliminar-columna'],
    ['bruno', 'Agrupar: selecciona las columnas y Alt+Mayús+→. Agrupar es elegante.', 'agrupar'],
    ['bruno', 'Alt+Mayús+← desagrupa.', 'desagrupar'],
    ['marta', 'Ctrl+0 oculta columnas.', 'ocultar-columna'],
    ['marta', 'Ctrl+9 oculta filas.', 'ocultar-fila'],
    ['marta', 'Ctrl+Mayús+9 las vuelve a mostrar: selecciona por encima y por debajo de la oculta.', 'mostrar-fila'],
    ['marta', 'Autoajustar el ancho está en la cinta de Inicio, dentro de Formato.', 'autoajustar'],
    ['bruno', 'Inmovilizar paneles, en la cinta Vista. Las etiquetas no se mueven cuando bajas.', 'inmovilizar'],
  ],
  drills: ['insertar-fila', 'eliminar-fila', 'insertar-columna', 'eliminar-columna', 'agrupar', 'desagrupar', 'ocultar-columna', 'ocultar-fila', 'mostrar-fila', 'autoajustar', 'inmovilizar'],
  mision: {
    intro: [['bruno', 'P&L trimestral de 2026 y 2027 y anual hasta 2030. Lo quiero limpio antes de que me vaya. Y me voy pronto.']],
    setup: () => ({ file: 'Porra_Modelo_v7.xlsx', sheets: [{ name: 'P&L', colW: { A: 90 }, cells: plQ() }], select: 'A1' }),
    objs: [
      { who: 'marta', txt: 'Sobran las filas vacías 7 y 8 entre ingresos y costes. Elimina las dos.', pista: ['Selecciona las dos filas enteras y elimínalas.', 'Mayús+Espacio, Mayús+↓, Ctrl+-.', 'A7, Mayús+Espacio, Mayús+↓, Ctrl+-'], need: ['deleteRow'],
        ok: () => R('A7') === 'Harina y materias primas', done: ['marta', 'Limpio.'] },
      { who: 'bruno', txt: 'Inserta una fila nueva justo encima de Personal para el aceite.', pista: ['Fila entera e insertar.', 'Mayús+Espacio y Ctrl++.', 'A8, Mayús+Espacio, Ctrl++'], need: ['insertRow'],
        ok: () => R('A9') === 'Personal' && !R('A8') && R('A7') === 'Harina y materias primas', done: ['bruno', 'Ahora el aceite.'] },
      { who: 'bruno', txt: 'Fila 8: «Coste del aceite» en A8 y, en B8:N8, el 9 % de los ingresos de cada columna (=B6*9%) escrito una sola vez.', pista: ['Escribe la etiqueta, luego selecciona B8:N8 y usa la confirmación múltiple.', 'Ctrl+Enter con una fórmula relativa.', 'A8: Coste del aceite, Tab, Mayús+→ hasta N8 (o Ctrl+Mayús+→ no: la fila está vacía), =B6*9%, Ctrl+Enter'],
        ok: () => R('A8').toLowerCase().includes('aceite') && cols('B', 'N').every(L => near(V(L + '8'), V(L + '6') * 0.09)), done: ['bruno', 'Ahora sí es una fábrica de churros.'] },
      { who: 'marta', txt: '¿El total de costes ya incluye el aceite? Compruébalo en B11 con F2 y sal con Esc.', pista: ['Entra en la fórmula para leerla.', 'F2 y Esc.', 'B11, F2, Esc'], need: ['cancelEdit'],
        ok: () => R('B11').replace(/\s/g, '') === '=SUMA(B7:B10)' && !XL.editing() && XL.active() === 'B11', done: ['tu', 'SUMA(B7:B10). Al insertar la fila dentro del rango, Excel lo amplía solo.'] },
      { who: 'bruno', txt: 'Agrupa los trimestres de 2026 (columnas B:E).', pista: ['Selecciona las cuatro columnas enteras y agrupa.', 'Ctrl+Espacio, Mayús+→ ×3, Alt+Mayús+→.', 'B1, Ctrl+Espacio, Mayús+→→→, Alt+Mayús+→'], need: ['group'],
        ok: () => { const g = XL.sheet().gc || {}; return [1, 2, 3, 4].every(i => g[i]); }, done: ['bruno', 'Uno.'] },
      { who: 'bruno', txt: 'Y los de 2027 (G:J).', pista: ['Lo mismo.', 'Ctrl+Espacio, Mayús+→ ×3, Alt+Mayús+→.', 'G1, Ctrl+Espacio, Mayús+→→→, Alt+Mayús+→'], need: ['group'],
        ok: () => { const g = XL.sheet().gc || {}; return [6, 7, 8, 9].every(i => g[i]); }, done: ['bruno', 'Dos.'] },
      { who: 'ignacio', email: 'QUIERO VER SOLO LOS AÑOS. GRACIAS.', txt: 'Pliega los dos grupos de trimestres: que solo se vean los años.', pista: ['Ponte dentro de cada grupo y oculta el detalle (cinta Datos) o la columna (Ctrl+0).', 'Alt, D y las letras de Ocultar detalle, con la celda activa dentro de un grupo. Repite en el otro.', 'C1 → Alt, D, Ocultar detalle · H1 → Alt, D, Ocultar detalle'], need: ['collapse', 'hideCol'],
        ok: () => [1, 2, 3, 4, 6, 7, 8, 9].every(i => XL.hiddenCol(XL.CL(i))), done: ['bruno', 'Agrupar > ocultar. Ocultar es de cobardes.'] },
      { who: 'marta', txt: 'La columna A corta las etiquetas. Autoajústala.', pista: ['Está en la cinta de Inicio, en Formato.', 'Alt, O, letras de Formato, letra de Autoajustar ancho de columna. La celda activa tiene que estar en la columna A.', 'A1 → Alt, O, Formato, Autoajustar ancho de columna'], need: ['autofit'],
        ok: () => XL.colW('A') > 250, done: ['marta', 'Se lee. Milagro.'] },
      { who: 'bruno', txt: 'Que la fila de años y las etiquetas no se muevan: inmoviliza paneles en B4.', pista: ['Ve a B4 y usa la cinta Vista.', 'Alt, N, Inmovilizar, Inmovilizar paneles.', 'B4 → Alt, N, letras de Inmovilizar → Inmovilizar paneles'], need: ['freeze'],
        ok: () => { const f = XL.sheet().fz; return f && f.r === 3 && f.c === 1; }, done: ['bruno', 'Me voy. Buen fin de semana. (Son las 23:40.)'] },
    ],
  },
  cafe: 8,
  postit: 'Agrupar > ocultar. Ocultar es de cobardes. —B.',
  cierre: [['narrador', 'Son las 23:40 de un viernes. Kevin sube una foto a LinkedIn «cerrando la semana con energía» desde un bar.']],
},
/* ===================== DÍA 6 ===================== */
{
  id: 'd6', fecha: '2026-12-29', fechaTxt: 'mar 29 dic', mo230: {"area": "2. Análisis financiero", "cubre": ["Auditoría de fórmulas: precedentes, dependientes, Ir a", "Ratios financieros", "Presupuesto contra real y marcar desviaciones con SI"], "repasar": ["Comprobación de errores y Evaluar fórmula (Fórmulas > Auditoría)", "Formato condicional para marcar desviaciones"]},
  n: 'Día 6', dia: 'lunes', hora: '19:30', titulo: 'El balance no cuadra', cara: 'panico', alarma: true,
  escena: [
    ['narrador', 'Segundo lunes. La oficina se vacía. Don Ignacio ha abierto el modelo desde el taxi: la comprobación del balance, que debería ser cero, dice 4.217.'],
    ['ignacio', 'EL BALANCE NO CUADRA. 4.217. ¿POR QUÉ.', true],
    ['marta', 'Respira. Ctrl+[ te lleva a las celdas de las que depende una fórmula. Sigue el rastro hasta el culpable.'],
    ['tu', 'Es como un juego de detectives, pero el asesino es una celda.'],
  ],
  leccion: [
    ['marta', 'Ctrl+[ salta a los precedentes. En teclado español el [ va con AltGr: también vale.', 'precedentes'],
    ['marta', 'Ctrl+] hace lo contrario: salta a las fórmulas que dependen de la celda.', 'dependientes'],
    ['marta', 'F5 abre Ir a (Ctrl+I también). Escribes la celda y vas.', 'ir-a'],
    ['marta', 'Y si la celda tiene nombre, escribes el nombre.', 'ir-a-nombre'],
    ['marta', 'Ctrl+B busca. En inglés es Ctrl+F; aquí no.', 'buscar'],
    ['marta', 'Ctrl+L reemplaza. Todo de golpe.', 'reemplazar'],
    ['marta', 'La cinta de Fórmulas dibuja flechas de precedentes. Muy de detective.', 'rastrear'],
    ['marta', 'Y desde la misma cinta, se quitan.', 'quitar-flechas'],
    ['marta', 'Mientras cuadras el balance: ratios. Liquidez = activo corriente / pasivo corriente. Señala las celdas con flechas.', 'ratio'],
    ['marta', 'Análisis de desviaciones: (real − presupuesto) / presupuesto. Una fórmula y Ctrl+J para el resto.', 'desviacion'],
    ['marta', 'Y las que se pasan del umbral, marcadas con SI. ABS para que cuenten también las negativas.', 'marcar-si'],
  ],
  drills: ['precedentes', 'dependientes', 'ir-a', 'ir-a-nombre', 'buscar', 'reemplazar', 'rastrear', 'quitar-flechas', 'ratio', 'desviacion', 'marcar-si'],
  mision: {
    intro: [['marta', 'El balance está en la hoja Balance. La comprobación tiene nombre: «Comprobacion».']],
    setup: () => { const c = balanceCells(false); const items = ['Línea de fritura 1', 'Línea de fritura 2', 'Línea de fritura 3', 'Túnel de congelación', 'Envasadora A', 'Envasadora B', 'Cámara frigorífica', 'Nave Getafe', 'Nave Alcalá', 'Furgonetas', 'Carretillas', 'Silo de harina', 'Depósito de aceite', 'Software ERP', 'Oficinas', 'Mobiliario', 'Laboratorio', 'Cinta transportadora', 'Compresores', 'Placas solares', 'Báscula industrial', 'Amasadora', 'Moldes de porra'];
      c.A24 = { v: 'Cuadro de amortizaciones', b: true }; items.forEach((it, i) => { c['A' + (25 + i)] = 'Amortizacion ' + it; c['B' + (25 + i)] = String(1 + (i * 7) % 9); });
      c.D52 = { v: 'Kevin: ajuste manual, luego lo explico', i: true };
      return { file: 'Porra_Modelo_v8.xlsx', sheets: [{ name: 'Balance', rows: 60, colW: { A: 260, B: 80, C: 30, D: 80 }, cells: c }], names: { Comprobacion: 'Balance!B16' }, select: 'A1' }; },
    objs: [
      { who: 'marta', txt: 'Ve directo a la comprobación usando su nombre en el cuadro Ir a.', pista: ['F5 abre Ir a. Puedes escribir un nombre.', 'F5, Comprobacion, Enter.', 'F5 → Comprobacion → Enter'], need: ['goto'], ok: () => XL.active() === 'B16', done: ['marta', 'Ahí está el 4.217. Sigue el rastro.'] },
      { who: 'marta', txt: 'Antes de tocar nada, dibuja las flechas de precedentes de B16 con la cinta de Fórmulas.', pista: ['Pestaña Fórmulas de la cinta.', 'Alt, U y las letras de Rastrear precedentes.', 'Alt, U, Rastrear precedentes'], need: ['tracePrec'], ok: () => (XL.sheet().arrows || []).length > 0, done: ['marta', 'Depende del total pasivo y del total activo.'] },
      { who: 'marta', txt: 'Quita las flechas y salta al primer precedente de la comprobación.', pista: ['Quitar flechas está en la misma cinta. Luego, el atajo de precedentes.', 'Alt, U, Quitar flechas; y Ctrl+[.', 'Alt, U, Quitar flechas · Ctrl+['], need: ['precedents'], ok: () => XL.active() === 'B14' && !(XL.sheet().arrows || []).length, done: ['tu', 'Total pasivo. Sigamos.'] },
      { who: 'marta', txt: 'Sigue tirando del hilo hasta el culpable: un número escrito a mano encima de una fórmula.', pista: ['Ctrl+[ en B14 te lleva a B10:B13. ¿Cuál tiene fórmula?', 'Las reservas (B11) dependen de otra celda.', 'Ctrl+[ en B14, ↓ hasta B11, Ctrl+['], need: ['precedents'], ok: () => XL.active() === 'B21', done: ['tu', 'Una nota: «Puesto por Kevin, no tocar».'] },
      { who: 'marta', txt: 'Comprueba qué fórmula usa ese número: salta a su dependiente.', pista: ['El atajo contrario a Ctrl+[.', 'Ctrl+].', 'Ctrl+]'], need: ['dependents'], ok: () => XL.active() === 'B11', done: ['marta', 'Las reservas. Confirmado.'] },
      { who: 'marta', txt: 'Arregla B21: reservas finales = reservas iniciales + resultado (=B19+B20).', pista: ['Vuelve a B21 y escribe la fórmula encima.', '↓ hasta B21 o F5 B21. Empieza con = y señala con flechas.', 'F5, B21, =B19+B20, Enter'], ok: () => isF('B21') && near(V('B16'), 0), done: ['marta', 'Cero. Suena un acorde triunfal en tu cabeza.'] },
      { who: 'marta', txt: '¿Kevin ha dejado más «ajustes»? Busca «Kevin» en la hoja.', pista: ['Buscar.', 'Ctrl+B (no Ctrl+F).', 'Ctrl+B, Kevin, Enter (Esc para cerrar)'], need: ['find'], ok: () => XL.active() === 'D52', done: ['tu', 'Otra nota de Kevin. Kevin se escabulle hacia el ascensor.'] },
      { who: 'ignacio', email: 'Y PON BIEN LAS TILDES. AMORTIZACIÓN LLEVA TILDE.', txt: '«Amortizacion» sin tilde aparece 23 veces. Corrígelas todas de golpe.', pista: ['Buscar y reemplazar.', 'Ctrl+L.', 'Ctrl+L, Amortizacion, Tab, Amortización, Enter'], need: ['replaceAll'],
        ok: () => XL.allCells().every(x => !(x.v || '').includes('Amortizacion')), done: ['ignacio', 'OK.', true] },
    ],
  },
  cafe: 8,
  postit: 'Ctrl+[ : seguir el dinero. Literalmente.',
  cierre: [['narrador', 'La comprobación vuelve a 0. Solo quedáis tú, Marta y el zumbido del aire acondicionado.']],
},
/* ===================== DÍA 7 ===================== */
{
  id: 'd7', fecha: '2026-12-30', fechaTxt: 'mié 30 dic', mo230: {"area": "1. Preparar datos", "cubre": ["Filtrar, ordenar y tablas", "Funciones de texto: ESPACIOS, MAYUSC, IZQUIERDA, DERECHA", "Integridad: CONTARA, CONTAR.BLANCO"], "repasar": ["Validación de datos (Datos > Validación)", "Texto en columnas (Datos > Texto en columnas)", "Funciones de fecha: AÑO, MES, FECHA, FIN.MES"]},
  n: 'Día 7', dia: 'martes', hora: '10:00', titulo: 'El data room', cara: 'neutral',
  escena: [
    ['narrador', 'Se abre el data room del vendedor: 300 clientes de Churros Ferrán (bares, churrerías, hoteles y un parque temático), fechas en tres formatos y clientes repetidos.'],
    ['bruno', 'El fondo quiere saber cuánto pesan los diez mayores. Si un solo cliente pesa más del 20 %, eso es un riesgo y va en la página 3.'],
    ['marta', 'Filtros con Ctrl+Mayús+L. El desplegable con Alt+↓. Y ni se te ocurra ordenar sin convertirlo en tabla.'],
  ],
  leccion: [
    ['marta', 'Ctrl+Mayús+L pone y quita los filtros.', 'filtro'],
    ['marta', 'En el encabezado, Alt+↓ abre el desplegable. Flechas y Espacio para marcar. Enter.', 'filtro-valor'],
    ['marta', 'Ordenar está en la cinta Datos.', 'ordenar'],
    ['marta', 'Una tabla de verdad: Ctrl+T en Excel. El navegador se queda Ctrl+T, así que aquí usa la cinta Insertar (o pantalla completa).', 'tabla'],
    ['marta', 'Alt+Enter: salto de línea dentro de la celda.', 'alt-enter'],
    ['marta', 'Mayús+F2: nota en la celda.', 'nota'],
    ['marta', 'El data room viene sucio. ESPACIOS quita los espacios sobrantes y MAYUSC lo deja todo igual.', 'espacios-mayusc'],
    ['marta', 'IZQUIERDA y DERECHA sacan trozos de un texto: la cuenta de una referencia, el número de factura.', 'izquierda'],
    ['marta', 'Integridad de datos: CONTARA cuenta lo que está lleno, CONTAR.BLANCO lo que falta.', 'contara'],
  ],
  drills: ['filtro', 'filtro-valor', 'ordenar', 'tabla', 'alt-enter', 'nota', 'espacios-mayusc', 'izquierda', 'contara'],
  mision: {
    intro: [['marta', 'El listado está en la hoja Clientes. 300 filas. Ni se te ocurra bajar con la flecha.']],
    setup: () => { const d = dataRoom(); window.__DR = d; const c = d.cells; c.H1 = { v: 'Análisis', b: true }; c.H3 = 'Peso de La Pepa'; return { file: 'Porra_DataRoom_Clientes.xlsx', sheets: [{ name: 'Clientes', rows: d.n + 6, cols: 10, colW: { A: 230, B: 80, C: 96, D: 110, E: 80, F: 90, G: 20, H: 150, I: 80 }, cells: c }], select: 'A1' }; },
    objs: [
      { who: 'marta', txt: 'Convierte el listado en una tabla (con encabezados).', pista: ['Insertar → Tabla en la cinta, o Ctrl+T en pantalla completa.', 'Alt, B y la letra de Tabla; Enter para aceptar el rango.', 'Alt, B, T, Enter'], need: ['table'], ok: () => (XL.sheet().tables || []).length > 0, done: ['marta', 'Ahora sí. Mira: filtros en cada encabezado.'] },
      { who: 'marta', txt: 'Oculta los duplicados: filtra la columna Duplicado para ver solo «no».', pista: ['Ponte en el encabezado Duplicado (E1) y abre su desplegable.', 'Alt+↓, baja hasta «sí» y quítale la marca con Espacio, Enter.', 'E1, Alt+↓, ↓ hasta sí, Espacio, Enter'], need: ['filterApply'],
        ok: () => { const af = XL.sheet().af; return af && af.crit[4] && af.crit[4].length === 1 && af.crit[4][0] === 'no'; }, done: ['marta', 'Doce duplicados fuera de la vista.'] },
      { who: 'bruno', txt: 'Ordena por Ventas netas (columna F) de mayor a menor.', pista: ['Ponte en la columna F y usa la cinta Datos (o el desplegable del filtro).', 'Alt, D, Ordenar Z→A; o en F1: Alt+↓ y O.', 'F1, Alt+↓, O'], need: ['sortDesc'],
        ok: () => { let p = Infinity; for (let r = 2; r <= 40; r++) { const v = V('F' + r); if (v > p + 1e-9) return false; p = v; } return true; }, done: ['bruno', '¿Quién es «Churrería La Pepa»?'] },
      { who: 'marta', txt: 'En I2, el peso de los diez mayores: =SUMA(F2:F11)/SUMA(F2:F301), en porcentaje con un decimal. En H2 escribe «Peso» y «top 10» en dos líneas.', pista: ['Fórmula, formato y una celda con salto de línea.', 'Ctrl+Mayús+5 y Ctrl+1 para el decimal. En H2: Peso, Alt+Enter, top 10.', 'I2: fórmula + Ctrl+Mayús+5 + Ctrl+1 → · H2: Peso Alt+Enter top 10 Enter'],
        ok: () => near(V('I2'), window.__DR.topW, 1e-4) && C('I2').nf && C('I2').nf.t === 'pct' && C('I2').nf.d === 1 && R('H2').includes('\n'), done: ['bruno', 'Los diez primeros son más de la mitad.'] },
      { who: 'bruno', txt: 'En I3, el peso de La Pepa sola (F2 entre el total), en porcentaje.', pista: ['Es la primera fila después de ordenar.', '=F2/SUMA(F2:F301) y Ctrl+Mayús+5.', 'I3: =F2/SUMA(F2:F301), Enter, ↑, Ctrl+Mayús+5'],
        ok: () => near(V('I3'), window.__DR.pepaW, 1e-4) && C('I3').nf && C('I3').nf.t === 'pct', done: ['bruno', '41 %. La Pepa es el deal.'] },
      { who: 'bruno', txt: 'Deja una nota en la celda de La Pepa (A2) para la página 3: «Riesgo: >20% de las ventas».', pista: ['Nota en la celda.', 'Mayús+F2.', 'A2, Mayús+F2, texto, Enter'], need: ['note'], ok: () => /riesgo/i.test(C('A2').note || ''), done: ['bruno', 'Filtra antes de opinar. Siempre.'] },
    ],
  },
  cafe: 8,
  postit: 'Filtra antes de opinar.',
  cierre: [['bruno', '(muy serio) La Pepa es el deal.']],
},
/* ===================== DÍA 8 ===================== */
{
  id: 'd8', fecha: '2026-12-31', fechaTxt: 'jue 31 dic', mo230: {"area": "3. Préstamos e inversiones · 4. Previsiones", "cubre": ["PAGO, PAGOINT, PAGOPRIN y NPER: cuadro de amortización", "VF, VA, VNA y TIR", "Análisis Y si: tabla de datos"], "repasar": ["Buscar objetivo y Administrador de escenarios", "PRECIO y RENDTO de bonos; valoración por dividendos (Gordon)"]},
  n: 'Día 8', dia: 'miércoles', hora: '22:30', titulo: 'La DCF de medianoche', cara: 'agotado',
  escena: [
    ['narrador', 'Solo quedáis tú, Marta y el zumbido del aire acondicionado. Marta pide una DCF en una hoja nueva y una tabla de sensibilidad WACC × g. Aparece Lupe haciendo la ronda.'],
    ['lupe', '¿Otra DCF a estas horas? Mijo, crea la hoja con Mayús+F11 y no te compliques.'],
    ['lupe', 'La tabla de datos está en la pestaña Datos. Lo sé porque llevo 30 años viendo a chicos como tú llorar delante de ella.'],
    ['marta', 'Pega los flujos como valores, no como fórmulas. Ctrl+Alt+V.'],
  ],
  leccion: [
    ['lupe', 'Mayús+F11: hoja nueva.', 'hoja-nueva'],
    ['marta', 'Ctrl+AvPág y Ctrl+RePág cambian de hoja. El navegador se los queda: aquí Ctrl+Alt+AvPág / RePág, o Ctrl+AvPág en pantalla completa.', 'hoja-cambiar'],
    ['marta', 'Ctrl+Alt+V: Pegado especial. V de valores.', 'pegar-valores'],
    ['marta', 'R de formatos.', 'pegar-formatos'],
    ['marta', 'Y E para transponer: lo que estaba en columna, en fila.', 'transponer'],
    ['lupe', 'El nombre de la hoja se cambia desde la cinta de Inicio, en Formato.', 'renombrar'],
    ['lupe', 'Y la tabla de datos: Datos → Análisis de hipótesis → Tabla de datos.', 'tabla-datos'],
    ['marta', 'Préstamos, la parte 3 del examen. PAGO te da la cuota: tipo mensual, número de cuotas e importe en negativo para que salga en positivo.', 'pago'],
    ['marta', 'PAGOINT y PAGOPRIN parten esa cuota en intereses y capital. Con eso se monta el cuadro de amortización.', 'pagoint'],
    ['marta', 'NPER al revés: con una cuota fija, ¿cuántas cuotas hacen falta?', 'nper'],
    ['marta', 'Valor temporal del dinero: VF lleva un importe al futuro y VA lo trae a hoy.', 'vf-va'],
    ['marta', 'VNA y TIR. Ojo: VNA empieza en el año 1, así que la inversión del año 0 se suma fuera.', 'vna-tir'],
  ],
  drills: ['hoja-nueva', 'hoja-cambiar', 'pegar-valores', 'pegar-formatos', 'transponer', 'renombrar', 'tabla-datos', 'pago', 'pagoint', 'nper', 'vf-va', 'vna-tir'],
  mision: {
    intro: [['marta', 'Los flujos están en la hoja Flujos. La DCF, en una hoja nueva.']],
    setup: () => ({ file: 'Porra_Modelo_v9.xlsx', sheets: [{ name: 'Flujos', colW: { A: 190, B: 70, C: 70, D: 70, E: 70, F: 70 }, cells: FLUJOS }], select: 'A1' }),
    objs: [
      { who: 'lupe', txt: 'Crea una hoja nueva.', pista: ['Mayús y una tecla de función.', 'Mayús+F11.', 'Mayús+F11'], need: ['newSheet'], ok: () => XL.wb.sheets.length === 2,
        after: () => { const n = XL.sheetName(); XL.setColW(n, { A: 190, B: 76, C: 76, D: 76, E: 76, F: 76, G: 76, H: 76, I: 76 }); XL.fillSheet(n, dcfTemplate()); XL.refresh(); },
        done: ['lupe', 'Te he dejado la plantilla. No se lo digas a Marta.'] },
      { who: 'marta', txt: 'Ponle a la hoja el nombre «DCF».', pista: ['Cinta de Inicio → Formato.', 'Alt, O, letras de Formato, Cambiar el nombre de la hoja.', 'Alt, O, Formato, Cambiar el nombre de la hoja, DCF, Enter'], need: ['renameSheet'], ok: () => !!XL.findSheet('DCF'), done: ['marta', 'Bien. Ahora los flujos.'] },
      { who: 'marta', txt: 'Ve a la hoja Flujos (a la derecha).', pista: ['Cambiar de hoja.', 'Ctrl+Alt+AvPág (o Ctrl+AvPág en pantalla completa).', 'Ctrl+Alt+AvPág'], need: ['sheet'], ok: () => XL.sheetName() === 'Flujos', done: ['marta', 'Copia el flujo de caja libre.'] },
      { who: 'marta', txt: 'Copia B7:F7, vuelve a la DCF y pégalo como VALORES en B5.', pista: ['Copiar, cambiar de hoja y pegado especial.', 'Ctrl+C, Ctrl+Alt+RePág, B5, Ctrl+Alt+V, V, Enter.', 'B7:F7 Ctrl+C · Ctrl+Alt+RePág · B5 · Ctrl+Alt+V · V · Enter'], need: ['pasteValues'],
        ok: () => XL.findSheet('DCF') && FCF.every((n, i) => { const L = XL.CL(i + 1); return near(V(L + '5', 'DCF'), n) && !R(L + '5', 'DCF').startsWith('='); }), done: ['marta', 'Valores. Así no se rompe si alguien borra la otra hoja.'] },
      { who: 'lupe', txt: 'En B7 el factor de descuento: =1/(1+$B$3)^B6, con F4 para fijar el WACC.', pista: ['Mijo, el F4 no muerde.', 'Escribe hasta B3 y pulsa F4.', '=1/(1+B3 → F4 → )^B6 → Enter'], need: ['f4'],
        ok: () => R('B7', 'DCF').includes('$B$3') && near(V('B7', 'DCF'), 1 / 1.09), done: ['lupe', 'Ves como no mordía.'] },
      { who: 'marta', txt: 'Rellena B7 hacia la derecha hasta F7.', pista: ['Selecciona B7:F7 y rellena.', 'Ctrl+D.', 'Mayús+→ hasta F7, Ctrl+D'], need: ['fillRight'], ok: () => [1, 2, 3, 4, 5].every(n => near(V(XL.CL(n) + '7', 'DCF'), 1 / Math.pow(1.09, n))), done: ['marta', 'Bien.'] },
      { who: 'marta', txt: 'VP del flujo en B8:F8 (= flujo × factor) y en B10 la suma de B8:F8.', pista: ['Ctrl+Enter para la fila; luego =SUMA( señalando.', 'B8:F8: =B5*B7, Ctrl+Enter. B10: =SUMA(B8:F8).', 'B8:F8 → =B5*B7, Ctrl+Enter · B10 → =SUMA(B8:F8), Enter'],
        ok: () => [1, 2, 3, 4, 5].every(n => near(V(XL.CL(n) + '8', 'DCF'), FCF[n - 1] / Math.pow(1.09, n))) && near(V('B10', 'DCF'), FCF.reduce((s, f, i) => s + f / Math.pow(1.09, i + 1), 0)), done: ['marta', 'EV en B13. Ahora la sensibilidad.'] },
      { who: 'lupe', txt: 'Selecciona D16:I21 y monta la tabla de datos: la g (B4) va en la fila de arriba y el WACC (B3) en la columna.', pista: ['Selecciona el bloque: la fórmula está en la esquina D16. Luego Datos → Análisis de hipótesis → Tabla de datos.', 'F5, D16:I21, Enter. Alt, D, Análisis de hipótesis, Tabla de datos. Fila: B4. Tab. Columna: B3. Enter.', 'F5 D16:I21 · Alt, D, AH, T · B4 · Tab · B3 · Enter'], need: ['dataTable'],
        ok: () => near(V('E17', 'DCF'), evAt(0.08, 0.01), 1e-4) && near(V('I21', 'DCF'), evAt(0.10, 0.03), 1e-4), done: ['lupe', 'Veinticinco valoraciones de golpe. Y ni una lágrima.'] },
    ],
  },
  cafe: 8,
  clue: 'Lupe, como quien no quiere la cosa: «Don Ignacio también tuvo su primer día sin ratón. En el 98. Se lo escondió él mismo, decía que así aprendía».',
  postit: 'El F4 no muerde. La tabla de datos tampoco. —Lupe',
  cierre: [['marta', 'Vete a casa. Mañana es el pitch book.']],
},
/* ===================== DÍA 9 ===================== */
{
  id: 'd9', fecha: '2027-01-04', fechaTxt: 'lun 4 ene', mo230: {"area": "4. Previsiones", "cubre": ["Proyecciones con tasa de crecimiento", "Gráficos, área de impresión y guardar"], "repasar": ["Hoja de previsión (Datos > Previsión)", "PRONOSTICO.LINEAL y TENDENCIA", "Texto alternativo y accesibilidad (Revisar > Comprobar accesibilidad)"]},
  n: 'Día 9', dia: 'jueves', hora: '15:00', titulo: 'El pitch book', cara: 'neutral',
  escena: [
    ['narrador', 'Mañana se presenta al fondo. Bruno necesita las páginas de valoración listas para pegar en la presentación.'],
    ['bruno', 'Si veo una línea de cuadrícula en una diapositiva, te mando de vuelta al Día 1.'],
    ['marta', 'Truco: aplica un formato una vez y repítelo con F4. F4 fuera de una fórmula repite tu última acción.'],
    ['kevin', 'Yo guardo como v12_FINAL_final2.'], ['marta', 'Ctrl+G. Cada cinco minutos.'],
  ],
  leccion: [
    ['marta', 'F4 en modo Listo repite lo último que hiciste. Formato una vez, F4 en las demás.', 'repetir-f4'],
    ['marta', 'Alt+F1: gráfico instantáneo con los datos seleccionados.', 'grafico'],
    ['bruno', 'Las líneas de cuadrícula se quitan en la cinta Vista.', 'cuadricula'],
    ['marta', 'El área de impresión, en Disposición de página.', 'area-impresion'],
    ['marta', 'Ctrl+G. En inglés es Ctrl+S; aquí Ctrl+S es subrayado.', 'guardar'],
    ['bruno', 'Antes del pitch, proyecciones. Último año por (1 + crecimiento), con la tasa fijada con F4 y Ctrl+D a la derecha.', 'crecimiento'],
  ],
  drills: ['repetir-f4', 'grafico', 'cuadricula', 'area-impresion', 'guardar', 'crecimiento'],
  mision: {
    intro: [['bruno', 'Tres bloques en la hoja Outputs: comps, DCF y rangos de valoración. Homogéneos. Limpios.']],
    setup: () => ({ file: 'Porra_Pitch_Outputs.xlsx', sheets: [{ name: 'Outputs', colW: { A: 170, B: 80, C: 80, D: 80 }, cells: {
      A1: { v: 'Proyecto Porra – Páginas de valoración', b: true },
      A3: 'Resumen de comps', A5: { v: 'Métrica', b: true }, B5: { v: 'Media', b: true }, C5: { v: 'Mediana', b: true }, A6: 'EV/EBITDA', B6: { v: '9,1', nf: { t: 'mult', d: 1 } }, C6: { v: '8,9', nf: { t: 'mult', d: 1 } }, A7: 'EV/Ventas', B7: { v: '1,3', nf: { t: 'mult', d: 1 } }, C7: { v: '1,2', nf: { t: 'mult', d: 1 } }, A8: 'Margen EBITDA', B8: { v: '13,6%', nf: { t: 'pct', d: 1 } }, C8: { v: '13,5%', nf: { t: 'pct', d: 1 } },
      A11: 'DCF', A13: { v: 'Concepto', b: true }, B13: { v: '€m', b: true }, A14: 'Suma VP flujos', B14: '222', A15: 'VP valor terminal', B15: '689', A16: 'Enterprise Value', B16: '911',
      A19: 'Rangos de valoración', A21: { v: 'Método', b: true }, B21: { v: 'Mín.', b: true }, C21: { v: 'Máx.', b: true }, A22: 'Comps', B22: '1050', C22: '1290', A23: 'Transacciones', B23: '1120', C23: '1410', A24: 'DCF', B24: '860', C24: '1010', A25: 'LBO', B25: '780', C25: '940',
    } }], select: 'A3' }),
    objs: [
      { who: 'bruno', txt: 'Títulos de bloque en negrita: A3 con Ctrl+2, y A11 y A19 repitiendo con F4.', pista: ['Formato en el primero y repetir en los demás.', 'Ctrl+2 en A3; ve a A11 y F4; ve a A19 y F4.', 'A3 Ctrl+2 · A11 F4 · A19 F4'], need: ['repeat'],
        ok: () => ['A3', 'A11', 'A19'].every(x => C(x).b), done: ['bruno', 'Homogéneo.'] },
      { who: 'bruno', txt: 'Borde exterior en las tres tablas (A5:C8, A13:B16, A21:C25): la primera con Ctrl+Mayús+&, las otras con F4.', pista: ['Ctrl+E selecciona cada tabla; borde la primera vez y F4 las demás.', 'A5: Ctrl+E, Ctrl+Mayús+& · A13: Ctrl+E, F4 · A21: Ctrl+E, F4.', 'A5 Ctrl+E Ctrl+Mayús+& · A13 Ctrl+E F4 · A21 Ctrl+E F4'], need: ['repeat'],
        ok: () => [['A5', 'C8'], ['A13', 'B16'], ['A21', 'C25']].every(([a, b]) => C(a).bd && C(a).bd.t && C(a).bd.l && C(b).bd && C(b).bd.b && C(b).bd.r), done: ['bruno', 'Mm.'] },
      { who: 'bruno', txt: 'Gráfico de los rangos de valoración (A21:C25).', pista: ['Selecciona la tabla y el atajo de gráfico rápido.', 'Ctrl+E dentro de la tabla y Alt+F1.', 'A21, Ctrl+E, Alt+F1'], need: ['chart'], ok: () => (XL.sheet().charts || []).some(ch => ch.r1 === 20 && ch.r2 === 24), done: ['bruno', 'El football field. Me gusta.'] },
      { who: 'bruno', txt: 'Fuera líneas de cuadrícula.', pista: ['Cinta Vista.', 'Alt, N y las letras de Líneas de cuadrícula.', 'Alt, N, Líneas de cuadrícula'], need: ['gridlines'], ok: () => !!XL.sheet().noGrid, done: ['bruno', 'Ahora parece una diapositiva.'] },
      { who: 'marta', txt: 'Área de impresión: A1:H30.', pista: ['Selecciona el rango (Ir a acepta rangos) y la cinta Disposición de página.', 'F5, A1:H30, Enter; Alt, C, Área de impresión, Establecer.', 'F5 A1:H30 · Alt, C, AI, E'], need: ['printArea'],
        ok: () => { const p = XL.sheet().pa; return p && p.r1 === 0 && p.c1 === 0 && p.r2 === 29 && p.c2 === 7; }, done: ['marta', 'Todo dentro.'] },
      { who: 'marta', txt: 'Guarda.', pista: ['Guardar.', 'Ctrl+G.', 'Ctrl+G'], need: ['save'], ok: () => true, done: ['kevin', 'Yo he perdido la v11, bro.'] },
    ],
  },
  cafe: 8,
  postit: 'Ctrl+G. Siempre. Ctrl+G.',
  cierre: [['narrador', 'A las 23:00 Don Ignacio contesta al envío con un solo carácter: «?».'], ['marta', 'Mañana viene en persona. Duerme.']],
},
/* ===================== DÍA 10 ===================== */
{
  id: 'd10', fecha: '2027-01-05', fechaTxt: 'mar 5 ene', mo230: {"area": "Simulacro", "cubre": ["Todo el temario a contrarreloj: la misión final es un proyecto del examen"], "repasar": ["Repaso libre de lo que más falles, y descanso: el examen es mañana"]},
  n: 'Día 10', dia: 'viernes', hora: '22:15', titulo: 'Los comentarios del MD', cara: 'agotado', jefe: true, limite: 900,
  escena: [
    ['narrador', 'Se abre el ascensor. Don Ignacio Herrán aparece en persona por primera vez, con el abrigo puesto y un PDF impreso lleno de tachones rojos.'],
    ['ignacio', 'Doce comentarios. El fondo lo quiere el lunes a las nueve. Yo lo quiero antes de medianoche.'],
    ['ignacio', 'Y quiero verte hacerlo. Sin ratón.'],
    ['marta', 'Primero un repaso largo de todo. Luego, él.'],
  ],
  leccion: [],
  drills: [],
  repasoLargo: 28,
  mision: {
    intro: [['narrador', 'Aquí no hay pistas automáticas. F1 sigue existiendo, pero cuesta puntos. Quince minutos.']],
    setup: () => {
      const clientes = { A1: { v: 'Cliente', b: true }, B1: { v: 'Ventas (k€)', b: true } };
      ['Churrería La Pepa', 'Hotel Gran Vía', 'Bar El Sol', 'Parque Aventura', 'Cafetería Triana', 'Bar Manolo', 'Catering Alba', 'Hotel Retiro'].forEach((n, i) => { clientes['A' + (i + 2)] = n; clientes['B' + (i + 2)] = String([4100, 820, 640, 600, 510, 480, 450, 400][i]); });
      const dcf = dcfTemplate(); FCF.forEach((f, i) => { const L = XL.CL(i + 1); dcf[L + '5'] = String(f); dcf[L + '7'] = `=1/(1+$B$3)^${L}6`; dcf[L + '8'] = `=${L}5*${L}7`; }); dcf.B10 = '=SUMA(B8:F8)';
      const resumen = { A1: { v: 'Proyecto Porra – Resumen para el fondo', b: true }, A3: 'Enterprise Value (DCF)', B3: { v: 'pendiente', i: true } };
      return { file: 'Porra_Modelo_FINAL_v2.xlsx', sheets: [
        { name: 'Resumen', colW: { A: 200, B: 90 }, cells: resumen },
        { name: 'P&L', colW: plW, cells: pl() },
        { name: 'Balance', colW: { A: 260, B: 80 }, cells: balanceCells(true) },
        { name: 'Clientes', colW: { A: 200, B: 90 }, cells: clientes },
        { name: 'DCF', colW: { A: 190, B: 76, C: 76, D: 76, E: 76, F: 76, G: 76, H: 76, I: 76 }, cells: dcf },
      ], names: { Comprobacion: 'Balance!B16', EV: 'DCF!B13' }, start: 1, select: 'A1' };
    },
    objs: [
      { who: 'ignacio', txt: 'PON 200 EN C4. EL CLIENTE HA REVISADO EL PLAN.', pista: ['Ve a C4 y escribe encima.', 'F5, C4.', 'F5, C4, Enter, 200, Enter'], ok: () => near(V('C4', 'P&L'), 200), done: ['ignacio', 'BIEN.', true] },
      { who: 'ignacio', txt: 'FALTA UNA LÍNEA DE «SINERGIAS» JUSTO ENCIMA DEL EBITDA. 5 CADA AÑO.', pista: ['Inserta una fila encima del EBITDA y rellénala.', 'Mayús+Espacio, Ctrl++; luego B:F y Ctrl+Enter.', 'Fila 14: Mayús+Espacio, Ctrl++, A14 Sinergias, B14:F14 → 5, Ctrl+Enter'],
        ok: () => { const e = findRow('EBITDA', 10, 30, 'P&L'); if (!e || R('A' + e, 'P&L') !== 'EBITDA') return false; const s = e - 1; return R('A' + s, 'P&L').toLowerCase().includes('sinergia') && cols('B', 'F').every(L => near(V(L + s, 'P&L'), 5)); }, done: ['ignacio', 'SIGUIENTE.', true] },
      { who: 'ignacio', txt: 'EL EBITDA TIENE QUE INCLUIR LAS SINERGIAS.', pista: ['Cambia la fórmula del EBITDA para sumar la fila de sinergias.', 'Selecciona B:F de la fila EBITDA y Ctrl+Enter.', '=B6-B12+B14, Ctrl+Enter'],
        ok: () => { const e = findRow('EBITDA', 10, 30, 'P&L'); return e > 0 && cols('B', 'F').every(L => isF(L + e, 'P&L') && near(V(L + e, 'P&L'), V(L + '6', 'P&L') - V(L + '12', 'P&L') + 5)); }, done: ['ignacio', 'OK.', true] },
      { who: 'ignacio', txt: 'MARGEN EBITDA CON UN DECIMAL.', pista: ['Formato de celdas o la cinta.', 'Ctrl+1 → → o Alt, O, aumentar decimales.', 'Fila de margen B:F, Ctrl+1, →, Enter'],
        ok: () => { const m = findRow('Margen', 10, 30, 'P&L'); return m > 0 && cols('B', 'F').every(L => C(L + m, 'P&L').nf && C(L + m, 'P&L').nf.t === 'pct' && C(L + m, 'P&L').nf.d === 1); }, done: ['ignacio', 'MEJOR.', true] },
      { who: 'ignacio', txt: 'LA FILA DEL EBITDA EN NEGRITA. ENTERA.', pista: ['Fila entera y negrita.', 'Mayús+Espacio y Ctrl+2.', 'Mayús+Espacio, Ctrl+2'],
        ok: () => { const e = findRow('EBITDA', 10, 30, 'P&L'); return e > 0 && cols('A', 'F').every(L => C(L + e, 'P&L').b); }, done: ['ignacio', 'BIEN.', true] },
      { who: 'ignacio', txt: 'AGRUPA LAS FILAS DE COSTES (DE HARINA A ENERGÍA).', pista: ['Selecciona las filas enteras y agrupa.', 'Mayús+Espacio, Mayús+↓, Alt+Mayús+→.', 'A8, Mayús+Espacio, Mayús+↓↓↓, Alt+Mayús+→'], need: ['group'],
        ok: () => { const g = XL.findSheet('P&L').gr || {}; return [7, 8, 9, 10].every(i => g[i]); }, done: ['ignacio', 'SÍ.', true] },
      { who: 'ignacio', txt: '¿EL BALANCE SIGUE A CERO? VE A LA COMPROBACIÓN.', pista: ['Tiene nombre.', 'F5, Comprobacion.', 'F5, Comprobacion, Enter'], need: ['goto'], ok: () => XL.sheetName() === 'Balance' && XL.active() === 'B16' && near(V('B16'), 0), done: ['ignacio', 'CERO. BIEN.', true] },
      { who: 'ignacio', txt: 'QUITA A LA PEPA DEL ANÁLISIS DE CLIENTES.', pista: ['Hoja Clientes: filtro y desmarca a La Pepa.', 'Ctrl+Alt+AvPág hasta Clientes, Ctrl+Mayús+L, Alt+↓ en A1, Espacio sobre La Pepa, Enter.', 'Clientes · Ctrl+Mayús+L · A1 Alt+↓ · La Pepa Espacio · Enter'], need: ['filterApply'],
        ok: () => { const s = XL.findSheet('Clientes'); return s && s.af && s.af.crit[0] && !s.af.crit[0].includes('Churrería La Pepa') && s.af.crit[0].length === 7; }, done: ['ignacio', 'BIEN.', true] },
      { who: 'ignacio', txt: 'EL WACC ES 9,5 %. ACTUALIZA LA DCF.', pista: ['Hoja DCF, celda B3.', 'Ctrl+Alt+AvPág, F5 B3, 9,5%.', 'DCF · B3 · 9,5% · Enter'], ok: () => near(V('B3', 'DCF'), 0.095), done: ['ignacio', 'Y LA SENSIBILIDAD.', true] },
      { who: 'ignacio', txt: 'LA SENSIBILIDAD: TABLA DE DATOS EN D16:I21 (FILA B4, COLUMNA B3).', pista: ['Selecciona el bloque y Datos → Análisis de hipótesis → Tabla de datos.', 'F5 D16:I21; Alt, D, Análisis de hipótesis, Tabla de datos.', 'F5 D16:I21 · Alt, D, AH, T · B4 · Tab · B3 · Enter'], need: ['dataTable'],
        ok: () => near(V('E17', 'DCF'), evAt(0.08, 0.01), 1e-4), done: ['ignacio', 'OK.', true] },
      { who: 'ignacio', txt: 'EL EV DE LA DCF, COMO VALOR, EN B3 DEL RESUMEN.', pista: ['Copia B13 de la DCF y pegado especial en el Resumen.', 'Ctrl+C, cambia a Resumen (Ctrl+Alt+RePág varias veces), Ctrl+Alt+V, V.', 'DCF B13 Ctrl+C · Resumen B3 · Ctrl+Alt+V · V · Enter'], need: ['pasteValues'],
        ok: () => { const v = V('B3', 'Resumen'); return typeof v === 'number' && Math.abs(v - evAt(0.095, 0.02)) < 1 && !R('B3', 'Resumen').startsWith('='); }, done: ['ignacio', 'ÚLTIMO.', true] },
      { who: 'ignacio', txt: 'GUARDA. YA.', pista: ['Guardar.', 'Ctrl+G.', 'Ctrl+G'], need: ['save'], ok: () => true, done: ['ignacio', '…', true] },
    ],
  },
  cafe: 0,
  postit: 'Sin ratón. Desde el 98.',
  cierre: [['narrador', 'Don Ignacio asiente una sola vez. Es el mayor elogio que ha hecho en una década.']],
},
];

window.ENDINGS = {
  comun: [['narrador', '00:32 del sábado. El modelo está enviado y la oficina, a oscuras.'], ['narrador', 'Don Ignacio se quita las gafas y saca algo del bolsillo del abrigo: tu ratón, con el cable reparado.'], ['ignacio', 'Lo escondí yo. Lo hago con todos los nuevos desde el 98. A mí me lo escondieron igual, y aquí sigo.'], ['lupe', '(desde la puerta) Se lo dije, mijo.']],
  fantasma: { titulo: 'El Ratón Fantasma', cara: 'exito', txt: [['ignacio', 'Ya no lo necesitas.'], ['narrador', 'Deja caer el ratón en la papelera. Te nombra miembro honorario de la promoción del 98. La foto enmarcada de la mesa de Bruno aparece de nuevo, ahora contigo añadido.']] },
  top: { titulo: 'Analista del año', cara: 'exito', txt: [['narrador', 'Don Ignacio te ofrece el ratón. Lo miras, lo apartas con el codo y pulsas Ctrl+G otra vez, por si acaso.'], ['bruno', '(Sonríe. Por primera vez.)'], ['marta', 'El lunes llega la becaria nueva. Ya sabes lo que hay que hacer.']] },
  mid: { titulo: 'Superviviente', cara: 'neutral', txt: [['narrador', 'Coges el ratón, pero lo guardas en el cajón «para emergencias».'], ['marta', 'El lunes a las 8:30. Trae café para dos.'], ['narrador', 'Fundido a negro sobre el monitor lleno de post-its.']] },
  low: { titulo: 'El lunes, otra vez', cara: 'agotado', txt: [['ignacio', 'El lunes repetimos.'], ['narrador', 'Guarda el ratón otra vez en el abrigo. Nadie te despide: se desbloquea la práctica libre para repasar los días que quieras.']] },
  poscreditos: [['narrador', '08:47 del lunes siguiente. La becaria nueva llega a su mesa y encuentra el cable del ratón cortado y un post-it con tu letra:'], ['narrador', '«Los analistas de verdad no usan ratón. Bienvenida.»']],
};
})();
