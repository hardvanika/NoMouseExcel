/* NO MOUSE: IB Analyst — flujo de juego.
   Un día = encargo → lección → drills de Marta (3 rondas: guiada, sin pista, contrarreloj) → misión → café de las seis → cierre.
   Se guarda al terminar cada bloque, para jugar un día por sesión. Las estadísticas por atajo alimentan el repaso. */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const DAYS = window.DAYS, DR = window.DRILLS;
const PJ = {
  marta: { n: 'Marta Vidal', cargo: 'Associate', img: 'associate', col: '#5B6B7A' },
  bruno: { n: 'Bruno Alcázar', cargo: 'VP · «el Tiburón»', img: 'vp', col: '#8E2C3B' },
  ignacio: { n: 'Don Ignacio Herrán', cargo: 'Managing Director', img: 'md', col: '#14213D' },
  kevin: { n: 'Kevin Soler', cargo: 'Analyst (rival)', img: 'rival', col: '#1D2A3A' },
  lupe: { n: 'Lupe', cargo: 'Seguridad nocturna', img: 'lupe', col: '#3C4A3E' },
  tu: { n: 'Tú', cargo: '1st Year Analyst', img: 'analista-neutral', col: '#2E3B55' },
  narrador: { n: '', cargo: '', img: null, col: '#1B1F24' },
};
const MOUSE_LINES = [
  '¡Eh! ¿Qué haces tocando el ratón? Usa el teclado.', 'Ese clic lo ha oído el VP desde su despacho.', 'El ratón está de vacaciones. Indefinidas.',
  'En 1998 no hacíamos clic y cerrábamos fusiones igual. —Don Ignacio', 'Clic detectado. Kevin te está mirando con aprobación. Eso es malo.',
  'Tu mano izquierda está decepcionada contigo.', 'Ese clic te ha costado un bonus imaginario de 500 €.', 'Mijo, que el ratón no está. Lo sé yo, que limpio esa mesa. —Lupe',
  'Error 404: ratón no encontrado.', 'Hay un método más rápido. Empieza por Ctrl.',
];
const PHASES = ['encargo', 'leccion', 'drills', 'mision', 'cafe', 'cierre'];
const PH_NAME = { encargo: 'Encargo', leccion: 'Lección', drills: 'Los drills de Marta', mision: 'Misión', cafe: 'El café de las seis', cierre: 'Cierre', extra: 'Horas extra' };
const SAVE_KEY = 'nomouse-ib-v3';
let save = { unlocked: 0, phase: {}, partial: {}, best: {}, done: {}, stats: {}, mouseTotal: 0, extra: {} };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = Object.assign(save, s); } catch (e) { /* sin almacenamiento */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* nada */ } };

let screen = 'title', menuI = 0, overlay = null;
let run = null;   // día en curso
let clockT = null;

/* ---------------- utilidades de UI ---------------- */
function toast(msg, kind) {
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100);
}
XL.hooks.toast = m => toast(m);
const portrait = (who, cara) => { const p = PJ[who]; if (!p || !p.img) return ''; const img = who === 'tu' ? 'analista-' + (cara || 'neutral') : p.img; return `<img src="game/personajes/${img}.svg" alt="${esc(p.n)}">`; };
function kbd(s) {
  return esc(s).replace(/(?:(?:Ctrl|Mayús|AltGr|Alt)\+)+(?:\+|[^\s,·()+]+)|\b(?:Enter|Esc|Tab|Supr|Inicio|Fin|AvPág|RePág|Espacio|Retroceso|F\d{1,2}|Alt(?=,))\b|[↑↓←]|→(?! )|(?<! )→/g, m => {
    if (!m.includes('+')) return `<kbd>${m}</kbd>`;
    const plus = m.endsWith('++'); const parts = (plus ? m.slice(0, -1) : m).split('+').filter(Boolean); if (plus) parts.push('+');
    return parts.map(k => `<kbd>${k}</kbd>`).join('+');
  });
}
const fmtT = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((rnd || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------------- pantalla de título ---------------- */
const nextDay = () => Math.min(save.unlocked, DAYS.length - 1);
const openUpTo = () => Math.max(save.unlocked, 1); /* el Día 1 (lo básico) se puede saltar */
const MENU = [
  { t: () => { const d = DAYS[nextDay()]; const ph = save.phase[d.id]; return save.unlocked === 0 && !ph ? 'Empezar: Día 1 (lunes)' : save.unlocked >= DAYS.length ? 'Volver a jugar el Día 10' : `Continuar: ${d.n} (${d.dia})${ph ? ' · ' + PH_NAME[PHASES[ph]] : ''}`; }, f: () => startDay(nextDay(), save.phase[DAYS[nextDay()].id] || 0) },
  { t: () => save.unlocked === 0 && !save.phase.d1 ? 'Saltar el Día 1 (lo básico) y empezar el Día 2' : 'Elegir día', f: () => { if (save.unlocked === 0 && !save.phase.d1) { startDay(1, save.phase.d2 || 0); return; } dayPicker(); } },
  { t: () => { const h = todayIdx(); return `Plan ${EXAMEN.codigo}: calendario y temario${h != null ? ' · hoy toca ' + DAYS[h].n : ''}`; }, f: () => examPlan() },
  { t: () => 'Repaso libre (el café de las seis)', f: () => { if (!unlockedDrills().length) { toast('Juega antes la lección del Día 1.'); return; } startFree(); } },
  { t: () => 'Chuleta de atajos (Excel en español)', f: () => cheatSheet() },
  { t: () => 'Pantalla completa (captura Ctrl+N, Ctrl+T y Ctrl+AvPág)', f: () => fullscreen() },
];
function showTitle() {
  screen = 'title'; stopClock(); run = null; taskbar(null); $('#play').hidden = true; $('#title').hidden = false;
  $('#menu').innerHTML = MENU.map((m, i) => `<li class="${i === menuI ? 'on' : ''}">${esc(m.t())}</li>`).join('');
  $('#focusnote').hidden = document.hasFocus();
}
function titleKey(e) {
  if (e.key === 'ArrowDown') { menuI = (menuI + 1) % MENU.length; showTitle(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { menuI = (menuI - 1 + MENU.length) % MENU.length; showTitle(); e.preventDefault(); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); MENU[menuI].f(); }
}
function fullscreen() {
  const el = document.documentElement;
  if (!el.requestFullscreen) { toast('Este navegador no permite pantalla completa aquí.'); return; }
  el.requestFullscreen().then(() => {
    if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().then(() => toast('Pantalla completa con Keyboard Lock: Ctrl+N, Ctrl+T y Ctrl+AvPág llegan al juego. Mantén Esc 2 s para salir.')).catch(() => toast('Pantalla completa activa, pero el navegador no permite bloquear el teclado.'));
    else toast('Pantalla completa activa. Este navegador no tiene Keyboard Lock: usa Ctrl+2 y Ctrl+Alt+AvPág.');
  }).catch(() => toast('El navegador ha bloqueado la pantalla completa en esta vista. Abre el juego en su propia pestaña.'));
}

/* ---------------- overlays genéricos ---------------- */
function openOverlay(html, key, cls) {
  const o = $('#overlay'); o.className = 'overlay ' + (cls || ''); o.innerHTML = html; o.hidden = false;
  overlay = { key }; XL.paused = true; $('#xl-sink').focus({ preventScroll: true });
}
function closeOverlay() { $('#overlay').hidden = true; overlay = null; XL.paused = screen !== 'play'; XL.focus(); }
/* ---------------- plan del examen MO-230 ---------------- */
const isoToday = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
function todayIdx() { const t = isoToday(); const i = DAYS.findIndex(d => d.fecha === t); return i >= 0 ? i : null; }
function daysToExam() { const [y, m, d] = EXAMEN.fecha.split('-').map(Number); const n = new Date(); return Math.ceil((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); }
function examPlan() {
  const t = isoToday(), left = daysToExam();
  const rows = DAYS.map(d => { const m = d.mo230 || { cubre: [], repasar: [] }; const st = save.done[d.id] ? 'hecho' : d.fecha === t ? 'hoy' : d.fecha < t ? 'atrasado' : '';
    return `<section class="plan ${st}"><h3><span>${esc(d.fechaTxt || '')}</span>${esc(d.n)} · ${esc(d.titulo)}${st ? ` <em>${st === 'hecho' ? '✓ hecho' : st}</em>` : ''}</h3><p class="area">${esc(m.area || '')}</p>
      <p><b>En el juego:</b> ${esc(m.cubre.join(' · '))}</p>${m.repasar.length ? `<p class="rep"><b>Repasa en Excel real:</b> ${esc(m.repasar.join(' · '))}</p>` : ''}</section>`; }).join('');
  openOverlay(`<div class="card wide"><h2>Plan ${esc(EXAMEN.codigo)} · ${esc(EXAMEN.nombre)}</h2>
    <p class="dsub">Examen: ${esc(EXAMEN.fechaTxt)}${left > 0 ? ` (faltan ${left} días)` : left === 0 ? ' (¡hoy!)' : ''}. Una sesión por día laborable; el 22 no hay sesión (PL-900).</p>
    <div class="cheat planlist"><div class="areas">${EXAMEN.areas.map(([a, d]) => `<section class="plan"><h3>${esc(a)}</h3><p>${esc(d)}</p></section>`).join('')}</div>${rows}</div><p class="dk">↑↓ desplazar · Esc volver</p></div>`, e => {
    const c = $('#overlay .cheat');
    if (e.key === 'ArrowDown') c.scrollTop += 60; else if (e.key === 'ArrowUp') c.scrollTop -= 60;
    else if (e.key === 'Escape' || e.key === 'Enter') { closeOverlay(); showTitle(); }
  });
}
function dayPicker() {
  let i = nextDay();
  const paint = () => openOverlay(`<div class="card"><h2>Elegir día</h2><ul class="picker">${DAYS.map((d, j) => {
    const lock = j > openUpTo(); const best = save.best[d.id]; const ph = save.phase[d.id];
    return `<li class="${j === i ? 'on' : ''} ${lock ? 'lock' : ''}"><span class="h">${esc(d.fechaTxt || d.hora)}</span><b>${esc(d.n)} · ${esc(d.dia)} · ${esc(d.titulo)}</b><span class="s">${lock ? 'bloqueado' : ph ? 'a medias: ' + PH_NAME[PHASES[ph]] : best != null ? best + ' pts' : ''}</span></li>`;
  }).join('')}</ul><p class="dk">↑↓ elegir · Enter jugar · H horas extra (días terminados) · Esc volver</p></div>`, e => {
    if (e.key === 'ArrowDown') { i = (i + 1) % DAYS.length; paint(); } else if (e.key === 'ArrowUp') { i = (i - 1 + DAYS.length) % DAYS.length; paint(); }
    else if (e.key === 'Escape') { closeOverlay(); showTitle(); }
    else if (e.key.toLowerCase() === 'h') { if (!save.done[DAYS[i].id] || !DAYS[i].drills.length) { toast('Las horas extra se abren al terminar el día (y el Día 10 no tiene drills propios).'); return; } closeOverlay(); startExtra(i); }
    else if (e.key === 'Enter') { if (i > openUpTo()) { toast('Termina antes el día anterior.'); return; } closeOverlay(); startDay(i, save.phase[DAYS[i].id] || 0); }
  });
  paint();
}
const CHEAT = [
  ['Moverse', [['Ctrl+Flecha', 'Saltar al borde del bloque de datos'], ['Inicio', 'Principio de la fila'], ['Ctrl+Inicio / Ctrl+Fin', 'A1 / última celda usada'], ['AvPág / RePág', 'Una pantalla abajo / arriba'], ['F5 o Ctrl+I', 'Ir a (celda, rango o nombre)'], ['Ctrl+AvPág / Ctrl+RePág', 'Cambiar de hoja (en el navegador: Ctrl+Alt+AvPág / RePág)'], ['Enter / Tab', 'Confirmar y bajar / ir a la derecha']]],
  ['Seleccionar', [['Mayús+Flecha', 'Ampliar selección'], ['Ctrl+Mayús+Flecha', 'Ampliar hasta el final de los datos'], ['Mayús+Espacio / Ctrl+Espacio', 'Fila / columna entera'], ['Ctrl+E', 'Región actual / todo (en inglés, Ctrl+A)']]],
  ['Editar', [['F2', 'Modificar celda'], ['Esc', 'Cancelar'], ['Ctrl+Enter', 'Confirmar en toda la selección'], ['Alt+Enter', 'Salto de línea dentro de la celda'], ['F4', 'En una fórmula: $A$1 → A$1 → $A1 → A1. Fuera: repetir la última acción'], ['Alt+=', 'Autosuma (=SUMA)'], ['Mayús+F3', 'Insertar función'], ['Ctrl+J / Ctrl+D', 'Rellenar hacia abajo / a la derecha'], ['Ctrl+C / X / V', 'Copiar / cortar / pegar'], ['Ctrl+Alt+V', 'Pegado especial (V valores, R formatos, E transponer)'], ['Ctrl+Z / Ctrl+Y', 'Deshacer / rehacer'], ['Supr', 'Borrar contenido'], ['Mayús+F2', 'Nota en la celda']]],
  ['Filas, columnas y hojas', [['Ctrl++ / Ctrl+-', 'Insertar / eliminar'], ['Alt+Mayús+→ / ←', 'Agrupar / desagrupar'], ['Ctrl+9 / Ctrl+0', 'Ocultar fila / columna'], ['Ctrl+Mayús+9', 'Mostrar filas'], ['Mayús+F11', 'Hoja nueva']]],
  ['Formato', [['Ctrl+N (Ctrl+2)', 'Negrita. El navegador se queda Ctrl+N fuera de pantalla completa: Ctrl+2 hace lo mismo en Excel'], ['Ctrl+K (Ctrl+3)', 'Cursiva'], ['Ctrl+S (Ctrl+4)', 'Subrayado'], ['Ctrl+1', 'Formato de celdas'], ['Ctrl+Mayús+1 / 4 / 5', 'Número / moneda / porcentaje'], ['Ctrl+Mayús+&', 'Borde exterior (& está en el 6)'], ['Ctrl+Mayús+_', 'Quitar bordes']]],
  ['Datos y auditoría', [['Ctrl+Mayús+L', 'Filtros'], ['Alt+↓', 'Desplegable del filtro'], ['Ctrl+T', 'Crear tabla (en el navegador solo en pantalla completa; si no, cinta Insertar)'], ['Ctrl+[ / Ctrl+]', 'Precedentes / dependientes'], ['Ctrl+º', 'Mostrar fórmulas (Ctrl+` en teclado inglés)'], ['Ctrl+B / Ctrl+L', 'Buscar / reemplazar'], ['Alt+F1', 'Gráfico rápido'], ['Ctrl+G', 'Guardar']]],
  ['La cinta (Alt)', [['Alt (soltar)', 'Letras sobre las pestañas: A Archivo, O Inicio, B Insertar, C Disposición de página, U Fórmulas, D Datos, R Revisar, N Vista'], ['…y luego', 'Sigue las letras que aparecen sobre cada botón. Esc retrocede un nivel']]],
  ['En el juego', [['F1', 'Pista (en la misión cuesta puntos)'], ['Mayús+F1', 'Pausa (saltar reto, reiniciar, salir)']]],
];
function cheatSheet(back) {
  openOverlay(`<div class="card wide"><h2>Chuleta: Excel para Windows en español</h2><div class="cheat">${CHEAT.map(([g, l]) => `<section><h3>${g}</h3>${l.map(([k, d]) => `<p><span>${kbd(k)}</span>${esc(d)}</p>`).join('')}</section>`).join('')}</div><p class="dk">↑↓ desplazar · Esc volver</p></div>`, e => {
    const c = $('#overlay .cheat');
    if (e.key === 'ArrowDown') c.scrollTop += 60; else if (e.key === 'ArrowUp') c.scrollTop -= 60;
    else if (e.key === 'Escape' || e.key === 'Enter') { closeOverlay(); if (back) back(); else showTitle(); }
  });
}

/* ---------------- escenas ---------------- */
function scene(lines, cara, done, title) {
  let i = 0;
  if (!lines || !lines.length) { done(); return; }
  const paint = () => {
    const [who, txt, email] = lines[i]; const p = PJ[who] || PJ.narrador;
    openOverlay(`<div class="scene ${who === 'narrador' ? 'narr' : ''} ${email ? 'mail' : ''}">${title && i === 0 ? `<div class="stitle">${title}</div>` : ''}
      <div class="sbox">${p.img ? `<div class="por" style="--pc:${p.col}">${portrait(who, cara)}</div>` : ''}
      <div class="stext">${p.n ? `<div class="sname" style="color:${p.col}">${esc(p.n)}<small>${esc(p.cargo)}</small></div>` : ''}${email ? '<div class="mailhd">De: Don Ignacio Herrán · Asunto: (sin asunto)</div>' : ''}<p>${esc(txt)}</p>${email ? '<p class="sig">Enviado desde mi iPhone</p>' : ''}</div></div>
      <p class="dk">Enter continuar · Esc saltar · ${i + 1}/${lines.length}</p></div>`, e => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); i++; if (i >= lines.length) { closeOverlay(); done(); } else paint(); }
      else if (e.key === 'Escape') { closeOverlay(); done(); }
    }, 'dim');
  };
  paint();
}
function card(html, keys) { openOverlay(`<div class="card">${html}</div>`, keys); }
function chat(who, txt, email) {
  const p = PJ[who] || PJ.narrador; const d = document.createElement('div');
  d.className = 'msg' + (who === 'tu' ? ' me' : '') + (who === 'narrador' ? ' narr' : '') + (email ? ' mail' : '');
  d.innerHTML = (p.img && who !== 'tu' ? `<div class="av" style="--pc:${p.col}">${portrait(who)}</div>` : '') + `<div class="bub">${p.n && who !== 'tu' ? `<b style="color:${p.col}">${esc(p.n)}</b>` : ''}${email ? '<i>Email · Enviado desde mi iPhone</i>' : ''}<span>${esc(txt)}</span></div>`;
  $('#chat').appendChild(d); $('#chat').scrollTop = 1e6;
  while ($('#chat').children.length > 40) $('#chat').firstChild.remove();
}
function emailBanner(txt, done) {
  openOverlay(`<div class="email"><div class="eh"><b>Don Ignacio Herrán</b><span>ahora</span></div><p>${esc(txt)}</p><p class="sig">Enviado desde mi iPhone</p><p class="dk">Esc para cerrar</p></div>`, e => { if (e.key === 'Escape' || e.key === 'Enter') { closeOverlay(); done(); } }, 'top');
}

/* ---------------- estadísticas y repaso ---------------- */
function stat(id) { return save.stats[id] || (save.stats[id] = { ok: 0, fail: 0, ms: 0, n: 0 }); }
function record(id, clean, ms) { const s = stat(id); if (clean) s.ok++; else s.fail++; s.n++; s.ms = s.ms ? Math.round(s.ms * 0.7 + ms * 0.3) : ms; if (run) { run.dayStats[id] = run.dayStats[id] || { ok: 0, fail: 0 }; run.dayStats[id][clean ? 'ok' : 'fail']++; } }
function unlockedDrills(maxDay) { const lim = maxDay != null ? maxDay : save.unlocked + 1; return Object.keys(DR).filter(id => DR[id].dia <= lim && (stat(id).n > 0 || DR[id].dia <= save.unlocked)); }
function weightOf(id) { const s = stat(id), d = DR[id]; const slow = s.ms && s.ms > d.t * 700 ? 1.5 : 1; return (1 + 3 * s.fail) / (1 + s.ok * 0.5) * slow + 0.15; }
function weightedPick(ids, n, rnd) {
  const out = []; let last = null;
  for (let k = 0; k < n && ids.length; k++) {
    const pool = ids.filter(x => x !== last || ids.length === 1); const tot = pool.reduce((s, x) => s + weightOf(x), 0);
    let r = rnd() * tot, pick = pool[0]; for (const x of pool) { r -= weightOf(x); if (r <= 0) { pick = x; break; } }
    out.push(pick); last = pick;
  }
  return out;
}

/* ---------------- día ---------------- */
function startDay(di, ph) {
  const d = DAYS[di];
  screen = 'play'; $('#title').hidden = true; $('#play').hidden = false;
  run = { di, ph: ph || 0, score: (ph && save.partial[d.id]) || 0, mouse: 0, hints: 0, start: Date.now(), bruno: 0, badSaid: {}, dayStats: {}, rnd: window.RNG(Date.now() % 1e9), noEff: 0, maxScore: 0, kevinP: 0 };
  $('#hud-ch').textContent = `${d.n} · ${d.dia} · ${d.titulo}`;
  $('#chat').innerHTML = ''; $('#objs').innerHTML = ''; $('#klog').innerHTML = ''; taskbar(null);
  $('#bruno').hidden = true; $('#timer').hidden = true; $('#kevin').hidden = true;
  $('#play').classList.toggle('alarm', !!d.alarma); $('#play').classList.toggle('boss', !!d.jefe);
  $('#me').innerHTML = portrait('tu', d.cara);
  XL.load({ file: 'Libro1.xlsx', sheets: [{ name: 'Hoja1', cells: {} }] });
  hud(); startClock(d.hora);
  runPhase();
}
function phaseDone() {
  const d = DAYS[run.di];
  run.ph++;
  if (run.ph < PHASES.length - 1) { save.phase[d.id] = run.ph; save.partial[d.id] = run.score; persist(); }
  runPhase();
}
function runPhase() {
  const d = DAYS[run.di], ph = PHASES[run.ph];
  run.phase = ph; $('#phase').textContent = PH_NAME[ph];
  if (ph === 'encargo') return scene(d.escena, d.cara, phaseDone, `<span>${d.hora}</span>${esc(d.n)} · ${esc(d.dia)}<b>${esc(d.titulo)}</b>`);
  if (ph === 'leccion') {
    if (!d.leccion.length) return phaseDone();
    const q = d.leccion.map(([who, txt, id]) => ({ id, who, intro: txt, mode: 'leccion' }));
    return interstitial('Lección', `${q.length} atajos nuevos. Cada uno, una vez, con las teclas a la vista.`, () => runQueue(q, phaseDone));
  }
  if (ph === 'drills') {
    if (d.repasoLargo) { const ids = unlockedDrills(9); const q = weightedPick(ids, d.repasoLargo, run.rnd).map(id => ({ id, mode: 'cafe' })); return interstitial('Repaso general', `Sin lección: ${q.length} retos de los nueve días. Los que más has fallado salen más.`, () => runQueue(q, phaseDone)); }
    const ids = d.drills; const REPS = { r1: 4, r2: 3, r3: 3 }; const reps = (id, r) => Math.min(DR[id].reps || 5, REPS[r]);
    const r1 = []; ids.forEach(id => { for (let k = 0; k < reps(id, 'r1'); k++) r1.push({ id, mode: 'r1' }); });
    const r2 = shuffle(ids.flatMap(id => Array.from({ length: reps(id, 'r2') }, () => ({ id, mode: 'r2' }))), run.rnd);
    const r3 = shuffle(ids.flatMap(id => Array.from({ length: reps(id, 'r3') }, () => ({ id, mode: 'r3' }))), run.rnd);
    return interstitial('Ronda 1 de 3 · guiada', `Marta te sopla las teclas. ${r1.length} repeticiones, cada una en una hoja distinta.`, () => runQueue(r1, () =>
      interstitial('Ronda 2 de 3 · sin pista', 'Las mismas tareas, mezcladas. Ya no ves las teclas: F1 te las enseña, pero cuenta como fallo.', () => runQueue(r2, () =>
        interstitial('Ronda 3 de 3 · contrarreloj', 'Cada reto tiene tiempo límite. Si se acaba, Marta te dice el atajo y pasas al siguiente.', () => runQueue(r3, phaseDone))))));
  }
  if (ph === 'mision') return startMission();
  if (ph === 'cafe') {
    if (!d.cafe) return phaseDone();
    const q = weightedPick(unlockedDrills(run.di + 1), d.cafe, run.rnd).map(id => ({ id, mode: 'cafe' }));
    return scene([['marta', 'Son las seis. Café. Y mientras se enfría, un repaso rápido de todo lo que llevas. Lo que más has fallado sale más.']], d.cara, () => runQueue(q, phaseDone), '<span>18:00</span>El café de las seis<b>Repaso</b>');
  }
  if (ph === 'cierre') return finishDay();
}
function interstitial(title, txt, go) {
  card(`<p class="kick">${esc(PH_NAME[run.phase] || '')}</p><h2>${esc(title)}</h2><p>${esc(txt)}</p><p class="dk">Enter empezar</p>`, e => { if (e.key === 'Enter') { closeOverlay(); go(); } });
}

/* ---------------- cola de retos (lección, drills, café, horas extra) ---------------- */
function runQueue(q, done) { run.queue = q; run.qi = -1; run.qdone = done; run.qstart = Date.now(); run.task = null; nextRep(); }
function nextRep() {
  run.qi++;
  if (run.qi >= run.queue.length) { run.task = null; $('#rtimer').hidden = true; taskbar(null); return run.qdone(); }
  const item = run.queue[run.qi], d = DR[item.id];
  const rep = d.gen(window.RNG(Math.floor(run.rnd() * 1e9) + run.qi));
  XL.load(rep.spec); if (rep.pre) rep.pre();
  run.task = { kind: 'rep', item, d, rep, need: rep.need, needAll: d.needAll || rep.needAll, ok: rep.ok, t0: Date.now(), keys: 0, hinted: item.mode === 'leccion' || item.mode === 'r1', acts: new Set(), limit: item.mode === 'r3' ? d.t : item.mode === 'extra' ? 0 : 0, hintUsed: false, timedOut: false };
  if (item.mode === 'leccion' && item.intro) chat(item.who, item.intro);
  renderTask(); setTimeout(check, 0);
}
let tbKey = null;
function taskbar(key, label, text, keys, hint, foot) {
  const el = $('#taskbar'); if (!el) return;
  if (key == null) { el.hidden = true; tbKey = null; return; }
  el.innerHTML = `<p class="tl">${esc(label)}</p><p class="tt">${text}</p>${keys ? `<p class="tk">${keys}</p>` : ''}${hint || ''}${foot ? `<p class="tf">${foot}</p>` : ''}`;
  el.hidden = false;
  if (key !== tbKey) { tbKey = key; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
}
function renderTask() {
  const t = run.task; if (!t) return;
  if (t.kind === 'obj') return renderObjs();
  const it = t.item, d = t.d, n = run.queue.length;
  const label = { leccion: 'Lección', r1: 'Ronda 1 · guiada', r2: 'Ronda 2 · sin pista', r3: 'Ronda 3 · contrarreloj', cafe: 'Café de las seis', extra: 'Horas extra' }[it.mode];
  const show = t.hinted;
  $('#objs').innerHTML = `<li class="rep"><p class="rl">${label} · ${run.qi + 1}/${n}</p><div class="pb"><i style="width:${Math.round(run.qi / n * 100)}%"></i></div><p class="rn">${esc(d.nombre)}</p><p class="rt">${esc(t.rep.txt)}</p>${show ? `<p class="rk">${kbd(d.teclas)}</p>` : `<p class="hk"><kbd>F1</kbd> ver el atajo${it.mode === 'leccion' || it.mode === 'r1' ? '' : ' (cuenta como fallo)'}</p>`}</li>`;
  $('#rtimer').hidden = !t.limit;
  taskbar('r' + run.qi + '/' + n, `${label} · ${run.qi + 1}/${n} · ${d.nombre}`, esc(t.rep.txt), show ? kbd(d.teclas) : '', '', show ? '' : `<kbd>F1</kbd> ver el atajo${it.mode === 'leccion' || it.mode === 'r1' ? '' : ' (cuenta como fallo)'}`);
}
function repDone(clean, why) {
  const t = run.task; run.task = null; const ms = Date.now() - t.t0;
  const it = t.item;
  if (it.mode !== 'leccion') record(it.id, clean, ms);
  let pts = 0;
  if (it.mode === 'leccion') pts = 50; else if (clean) { const base = { r1: 20, r2: 25, r3: 30, cafe: 35, extra: 0 }[it.mode] || 20; pts = base + Math.max(0, Math.round(10 - (ms / 1000) / t.d.t * 10)); }
  run.maxScore += it.mode === 'leccion' ? 50 : ({ r1: 30, r2: 35, r3: 40, cafe: 45, extra: 0 }[it.mode] || 30);
  run.score += pts; hud();
  if (why) toast(why, 'mouse'); else if (it.mode !== 'extra') flash(clean ? `✓ +${pts}` : '✓ (fallo anotado)', clean);
  setTimeout(nextRep, why ? 1300 : 280);
}
function flash(txt, good) { const f = document.createElement('div'); f.className = 'flash ' + (good ? 'ok' : 'meh'); f.textContent = txt; $('#xlhost').appendChild(f); setTimeout(() => f.remove(), 650); }

/* ---------------- misión ---------------- */
function startMission() {
  const d = DAYS[run.di];
  XL.load(d.mision.setup());
  run.oi = -1; run.mission = true;
  $('#bruno').hidden = !d.bruno; $('#kevin').hidden = !d.kevin; $('#timer').hidden = !d.limite; run.tLeft = d.limite || 0;
  scene(d.mision.intro || [], d.cara, () => { nextObj(); }, `<span>${d.hora}</span>Misión<b>${esc(d.titulo)}</b>`);
}
function nextObj() {
  const d = DAYS[run.di]; run.oi++;
  if (run.oi >= d.mision.objs.length) { run.mission = false; run.task = null; taskbar(null); $('#bruno').hidden = true; $('#kevin').hidden = true; $('#timer').hidden = true; return phaseDone(); }
  const o = d.mision.objs[run.oi];
  run.task = { kind: 'obj', o, need: o.need, ok: o.ok, t0: Date.now(), keys: 0, acts: new Set(), hintLvl: 0, autoHint: false, busy: false };
  if (o.pre) o.pre();
  if (o.email) emailBanner(o.email, () => { chat('ignacio', o.email, true); chat(o.who === 'ignacio' ? 'marta' : o.who, o.txt); renderObjs(); });
  else { chat(o.who, o.txt, d.jefe && o.who === 'ignacio'); renderObjs(); }
  check();
}
function renderObjs() {
  const d = DAYS[run.di], objs = d.mision.objs, t = run.task;
  $('#objs').innerHTML = `<li class="rl0">Misión · ${Math.min(run.oi + 1, objs.length)}/${objs.length}</li>` + objs.map((o, j) => {
    if (j > run.oi) return `<li class="todo">${j + 1}. ···</li>`;
    if (j < run.oi) return `<li class="ok">✓ ${esc(o.txt)}</li>`;
    const p = o.pista || []; const lvl = t ? t.hintLvl : 0;
    const hints = p.slice(0, lvl).map((h, k) => `<p class="hint h${k + 1}">${k === 2 ? kbd(h) : esc(h)}</p>`).join('');
    return `<li class="cur"><b>${j + 1}.</b> ${esc(o.txt)}${o.maxKeys ? ` <small class="mk">(máx. ${o.maxKeys} pulsaciones · llevas ${t ? t.keys : 0})</small>` : ''}${hints}<p class="hk">${lvl < 3 ? `<kbd>F1</kbd> pista ${lvl + 1}/3${lvl ? ' (−' + [15, 40][lvl - 1] + ' pts)' : ''}` : 'Pista completa'}</p></li>`;
  }).join('');
  const cur = $('#objs .cur'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  const o = objs[run.oi]; if (o) {
    const lvl = t ? t.hintLvl : 0; const p = o.pista || [];
    const hint = lvl ? `<p class="th">${lvl === 3 ? kbd(p[2]) : esc(p[lvl - 1])}</p>` : '';
    taskbar('o' + run.di + '/' + run.oi, `Misión · ${run.oi + 1}/${objs.length}`, esc(o.txt) + (o.maxKeys ? ` <small>(máx. ${o.maxKeys} pulsaciones · llevas ${t ? t.keys : 0})</small>` : ''), '', hint, lvl < 3 ? `<kbd>F1</kbd> pista ${lvl + 1}/3` : '');
  }
}
function completeObj(o) {
  const t = run.task; t.busy = true;
  const secs = (Date.now() - t.t0) / 1000;
  let pts = 100 + Math.max(0, Math.round(60 - secs));
  if (o.maxKeys && t.keys > o.maxKeys) { pts -= 40; chat('marta', `${t.keys} pulsaciones. Se puede en ${o.maxKeys}.`); }
  run.score += pts; run.maxScore += 160;
  if (o.done) chat(o.done[0], o.done[1], o.done[2]);
  toast(`+${pts} pts`, 'pts');
  if (o.after) o.after();
  if (DAYS[run.di].kevin) { run.kevinP = Math.round((run.oi + 1) / DAYS[run.di].mision.objs.length * 70); }
  hud(); setTimeout(nextObj, 450);
}

/* ---------------- pistas ---------------- */
function hint() {
  const t = run && run.task; if (!t) return;
  if (t.kind === 'rep') { if (t.hinted) return; t.hinted = true; t.hintUsed = true; renderTask(); return; }
  const o = t.o; if (!o.pista || t.hintLvl >= 3) return;
  t.hintLvl++; if (t.hintLvl >= 2) { run.score -= [0, 0, 15, 40][t.hintLvl]; run.hints++; }
  renderObjs(); hud();
}
XL.hooks.f1 = shift => { if (shift) pauseMenu(); else hint(); };

/* ---------------- validación ---------------- */
XL.hooks.action = (name, data) => {
  if (!run || screen !== 'play') return;
  run.noEff = 0;
  const t = run.task; if (t) t.acts.add(name);
  if (name === 'shiftArrow') { run.shiftRun = (run.shiftRun || 0) + 1; if (run.shiftRun === 14 && run.mission) chat('marta', 'Marta ha visto 14 Mayús+Flecha seguidos. Prueba añadiendo Ctrl.'); } else if (name !== 'arrow') run.shiftRun = 0;
  if (name === 'commit' && data.text && /\$[A-Z]+\$?\d|[A-Z]+\$\d/i.test(data.text) && !data.usedF4 && !run.badSaid.dollar) { run.badSaid.dollar = 1; chat('marta', 'Funciona, pero F4 lo hace en una pulsación.'); }
  if (name === 'commit' && t && t.kind === 'obj' && !data.text.startsWith('=') && /^=/.test(data.prev || '') && !run.badSaid.kev) { run.badSaid.kev = 1; chat('marta', 'Acabas de hacer lo que hizo Kevin. Ctrl+Z, rápido.'); }
  if (name === 'save') { const f = $('#xl-saved'); f.textContent = 'Guardado'; setTimeout(() => f.textContent = '', 1800); }
  if (name === 'wrongCtrlA' && !run.badSaid.ctrla) { run.badSaid.ctrla = 1; chat('marta', 'Aquí el Excel está en español: seleccionar todo es Ctrl+E.'); }
  setTimeout(check, 0);
};
XL.hooks.save = () => {};
function check() {
  const t = run && run.task; if (!t || overlay || t.busy) return;
  let ok = false; try { ok = !!t.ok(); } catch (err) { ok = false; }
  if (XL.editing() && ok && t.kind === 'obj' && !/editing/.test(t.ok.toString())) ok = false;
  if (XL.editing() && t.kind === 'rep') ok = false;
  const need = t.need || [];
  const needOk = !need.length || (t.needAll ? need.every(n => t.acts.has(n)) : need.some(n => t.acts.has(n)));
  if (t.kind === 'rep') {
    if (ok && needOk) { t.busy = true; const clean = !t.hintUsed && !t.timedOut && t.keys <= (t.d.opt || 2) + 4; return repDone(clean); }
    if (ok && !needOk && !t.nudged) { t.nudged = true; chat('marta', 'El resultado vale, pero aquí se entrena el atajo: ' + t.d.teclas + '. Ctrl+Z y otra vez.'); }
    return;
  }
  const o = t.o; const d = DAYS[run.di];
  if (ok && needOk) return completeObj(o);
  if (o.bad) { let m = ''; try { m = o.bad(); } catch (err) { m = ''; } if (m && !run.badSaid[m]) { run.badSaid[m] = 1; chat(o.who === 'bruno' ? 'bruno' : 'marta', m); if (d.bruno) { run.bruno = Math.min(100, run.bruno + 25); hud(); } } }
  if (ok && !needOk && !/=> true/.test(o.ok.toString()) && !run.badSaid['need' + run.oi]) { run.badSaid['need' + run.oi] = 1; chat('marta', 'El resultado está bien, pero hazlo con el atajo del día. Deshaz (Ctrl+Z) y repite.'); }
}

/* ---------------- cierre del día y finales ---------------- */
function finishDay() {
  stopClock();
  const d = DAYS[run.di]; const final = Math.max(0, Math.round(run.score - run.mouse * 10));
  if (d.clue) chat('narrador', d.clue);
  save.best[d.id] = Math.max(save.best[d.id] || 0, final); save.max = save.max || {}; save.max[d.id] = Math.max(save.max[d.id] || 0, run.maxScore);
  save.unlocked = Math.max(save.unlocked, Math.min(DAYS.length, run.di + 1)); save.mouseTotal += run.mouse; save.done[d.id] = true;
  delete save.phase[d.id]; delete save.partial[d.id]; save.dayMouse = save.dayMouse || {}; save.dayMouse[d.id] = run.mouse; persist();
  const secs = Math.round((Date.now() - run.start) / 1000);
  const worst = Object.entries(run.dayStats).filter(([, s]) => s.fail).sort((a, b) => b[1].fail - a[1].fail).slice(0, 3).map(([id, s]) => `${DR[id].teclas.split(' (')[0]} (${s.fail})`);
  setTimeout(() => scene(d.cierre || [], 'exito', () => {
    openOverlay(`<div class="card done"><div class="postit">${esc(d.postit)}</div><h2>${esc(d.n)} completado</h2>
      <div class="stats"><p><b>${final}</b><span>puntos</span></p><p><b>${fmtT(secs)}</b><span>tiempo</span></p><p><b>${run.mouse}</b><span>intentos de ratón</span></p><p><b>${run.hints}</b><span>pistas usadas</span></p></div>
      ${d.mo230 ? `<p class="mo">${esc(EXAMEN.codigo)} · ${esc(d.mo230.area)}: ${esc(d.mo230.cubre.join(' · '))}${d.mo230.repasar.length ? `<br><b>Repasa hoy en Excel real:</b> ${esc(d.mo230.repasar.join(' · '))}` : ''}</p>` : ''}
      ${worst.length ? `<p class="worst">Para repasar mañana: ${esc(worst.join(' · '))}</p>` : '<p class="worst">Ningún atajo fallado. Marta finge que no está impresionada.</p>'}
      <p class="dk">Enter ${run.di + 1 < DAYS.length ? 'siguiente día' : 'ver el final'} · ${d.drills.length ? 'H horas extra · ' : ''}Esc menú</p></div>`, e => {
      if (e.key === 'Enter') { closeOverlay(); if (run.di + 1 < DAYS.length) startDay(run.di + 1, 0); else ending(); }
      else if (e.key.toLowerCase() === 'h' && d.drills.length) { closeOverlay(); startExtra(run.di); }
      else if (e.key === 'Escape') { closeOverlay(); showTitle(); }
    });
  }), 600);
}
function ending() {
  const E = window.ENDINGS;
  const total = DAYS.reduce((s, d) => s + (save.best[d.id] || 0), 0), max = DAYS.reduce((s, d) => s + ((save.max || {})[d.id] || 1), 0);
  const ratio = total / max; const played = DAYS.filter(d => save.done[d.id]).length;
  const kind = played === DAYS.length && save.mouseTotal === 0 ? 'fantasma' : ratio >= 0.65 ? 'top' : ratio >= 0.4 ? 'mid' : 'low';
  const f = E[kind];
  scene(E.comun.concat(f.txt), f.cara, () => scene(E.poscreditos, 'exito', () => {
    const posts = DAYS.filter(d => save.done[d.id]).map((d, i) => `<div class="postit p${i % 4}">${esc(d.postit)}</div>`).join('');
    const mastered = Object.entries(save.stats).filter(([id, s]) => s.ok >= 5 && s.ok >= s.fail * 3).length;
    openOverlay(`<div class="card wide end"><p class="kick">Final</p><h2>${esc(f.titulo)}</h2><div class="wall">${posts}</div>
      <div class="stats"><p><b>${total}</b><span>puntos</span></p><p><b>${mastered}</b><span>atajos dominados</span></p><p><b>${save.mouseTotal}</b><span>intentos de ratón</span></p><p><b>${played}/${DAYS.length}</b><span>días</span></p></div>
      <p class="dk">Enter volver al menú</p></div>`, e => { if (e.key === 'Enter' || e.key === 'Escape') { closeOverlay(); showTitle(); } });
  }), `<span>00:32</span>Sábado<b>${esc(f.titulo)}</b>`);
}

/* ---------------- horas extra y repaso libre ---------------- */
function practiceShell(title, hora) {
  screen = 'play'; $('#title').hidden = true; $('#play').hidden = false;
  run = { di: -1, ph: 0, phase: 'extra', score: 0, mouse: 0, hints: 0, start: Date.now(), bruno: 0, badSaid: {}, dayStats: {}, rnd: window.RNG(Date.now() % 1e9), noEff: 0, maxScore: 0 };
  $('#hud-ch').textContent = title; $('#phase').textContent = PH_NAME.extra;
  $('#chat').innerHTML = ''; $('#objs').innerHTML = ''; $('#klog').innerHTML = ''; taskbar(null);
  $('#bruno').hidden = true; $('#timer').hidden = true; $('#kevin').hidden = true; $('#play').classList.remove('alarm', 'boss');
  $('#me').innerHTML = portrait('tu', 'neutral'); hud(); startClock(hora);
}
function startExtra(di) {
  const d = DAYS[di]; practiceShell(`Horas extra · ${d.n}`, '21:30');
  const kevin = Math.round(d.drills.reduce((s, id) => s + DR[id].t, 0) / d.drills.length * 10 * 2.6);
  chat('kevin', `Récord del día: ${fmtT(kevin)} para 10 retos. Con ratón, bro. Imbatible.`);
  const go = () => {
    const q = shuffle(Array.from({ length: 10 }, (_, k) => ({ id: d.drills[k % d.drills.length], mode: 'extra' })), run.rnd);
    runQueue(q, () => {
      const secs = (Date.now() - run.qstart) / 1000; const best = save.extra[d.id];
      if (!best || secs < best) { save.extra[d.id] = Math.round(secs); persist(); }
      openOverlay(`<div class="card"><p class="kick">Horas extra · ${esc(d.n)}</p><h2>${fmtT(secs)}</h2><table class="rec"><tr><td>Tu récord</td><td>${fmtT(save.extra[d.id])}</td></tr><tr><td>Kevin Soler (con ratón)</td><td>${fmtT(kevin)}</td></tr></table><p>${secs < kevin ? 'Kevin no lo sabe, pero le acabas de ganar.' : 'Kevin sigue delante. Por ahora.'}</p><p class="dk">Enter otra tanda · Esc menú</p></div>`, e => { if (e.key === 'Enter') { closeOverlay(); run.qstart = Date.now(); go(); } else if (e.key === 'Escape') { closeOverlay(); showTitle(); } });
    });
  };
  interstitial('Horas extra', `Tandas de 10 retos de ${d.n} contra el reloj. Kevin ha puesto un récord «imbatible».`, go);
}
function startFree() {
  practiceShell('Repaso libre', '18:00');
  const go = () => { const q = weightedPick(unlockedDrills(), 12, run.rnd).map(id => ({ id, mode: 'cafe' })); runQueue(q, () => openOverlay(`<div class="card"><h2>Repaso hecho</h2><p>${run.score} puntos. Los atajos que fallas vuelven más a menudo.</p><p class="dk">Enter otra tanda · Esc menú</p></div>`, e => { if (e.key === 'Enter') { closeOverlay(); go(); } else if (e.key === 'Escape') { closeOverlay(); showTitle(); } })); };
  interstitial('El café de las seis', '12 retos de todo lo que has aprendido, con más peso para lo que más fallas.', go);
}

/* ---------------- pausa ---------------- */
function pauseMenu() {
  const t = run && run.task;
  const items = ['Continuar'].concat(t && t.kind === 'rep' ? ['Saltar este reto (cuenta como fallo)'] : []).concat(['Chuleta de atajos', 'Salir al menú (se guarda el bloque terminado)']);
  let i = 0;
  const paint = () => openOverlay(`<div class="card"><h2>Pausa</h2><ul class="picker">${items.map((x, j) => `<li class="${j === i ? 'on' : ''}"><b>${esc(x)}</b></li>`).join('')}</ul><p class="dk">↑↓ elegir · Enter aceptar · Esc continuar</p></div>`, e => {
    if (e.key === 'ArrowDown') { i = (i + 1) % items.length; paint(); } else if (e.key === 'ArrowUp') { i = (i + items.length - 1) % items.length; paint(); }
    else if (e.key === 'Escape') closeOverlay();
    else if (e.key === 'Enter') { const it = items[i]; closeOverlay(); if (it.startsWith('Saltar')) { t.busy = true; repDone(false, 'Era: ' + t.d.teclas); } else if (it.startsWith('Chuleta')) cheatSheet(() => {}); else if (it.startsWith('Salir')) showTitle(); }
  });
  paint();
}

/* ---------------- HUD, reloj, teclas ---------------- */
function hud() {
  if (!run) return;
  $('#hud-pts').textContent = Math.max(0, Math.round(run.score - run.mouse * 10)) + ' pts';
  $('#hud-mouse').textContent = run.mouse;
  const b = $('#bruno i'); if (b) b.style.width = run.bruno + '%';
  const k = $('#kevin i'); if (k) k.style.width = (run.kevinP || 0) + '%';
}
function startClock(h) {
  stopClock(); let [hh, mm] = h.split(':').map(Number); let tick = 0;
  const paint = () => { $('#clock').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
  paint();
  clockT = setInterval(() => {
    if (!run) return;
    const t = run.task;
    if (t && t.kind === 'rep' && t.limit && !overlay && !t.busy) {
      const left = t.limit - (Date.now() - t.t0) / 1000; const rt = $('#rtimer'); rt.hidden = false; rt.firstChild.style.width = Math.max(0, left / t.limit * 100) + '%';
      if (left <= 0) { t.busy = true; t.timedOut = true; repDone(false, '¡Tiempo! Era: ' + t.d.teclas); }
    }
    if (overlay) return; tick++;
    if (tick % 4 === 0) { mm++; if (mm >= 60) { mm = 0; hh = (hh + 1) % 24; } paint(); }
    const d = run.di >= 0 ? DAYS[run.di] : null; if (!d) return;
    if (run.mission && d.bruno && tick % 30 === 0) { run.bruno = Math.min(100, run.bruno + 6); if (run.bruno >= 100 && !run.badSaid.piscina) { run.badSaid.piscina = 1; chat('bruno', 'Esto no es azul banca. Esto es azul piscina.'); } hud(); }
    if (run.mission && d.limite) { run.tLeft = Math.max(0, run.tLeft - 1); $('#timer').textContent = '⏱ ' + fmtT(run.tLeft); if (run.tLeft === 0 && !run.badSaid.time) { run.badSaid.time = 1; chat('ignacio', 'ES MEDIANOCHE.', true); run.score -= 100; hud(); } }
    if (run.mission && !d.jefe && t && t.kind === 'obj' && !t.autoHint && (Date.now() - t.t0) > 45000 && t.hintLvl === 0) { t.autoHint = true; t.hintLvl = 1; renderObjs(); }
  }, 250);
}
function stopClock() { clearInterval(clockT); clockT = null; }
XL.hooks.key = ({ combo, kt }) => {
  if (!combo || screen !== 'play') return;
  const t = run && run.task; if (t) { t.keys++; if (t.kind === 'obj' && t.o.maxKeys) renderObjs(); }
  if (run && !kt) { run.noEff = (run.noEff || 0) + 1; if (run.noEff === 6 && t && !run.badSaid.sufrir) { run.badSaid.sufrir = 1; chat('marta', '¿Quieres una pista o prefieres sufrir? (F1)'); } }
  const el = $('#klog'); const d = document.createElement('span'); d.className = kt ? 'kt' : '';
  d.innerHTML = combo.map(k => `<kbd>${esc(k)}</kbd>`).join(kt ? '' : '+'); el.prepend(d);
  while (el.children.length > 6) el.lastChild.remove();
};

/* ---------------- ratón bloqueado ---------------- */
function mouseBlock(e) {
  if (e.target.closest && e.target.closest('#lock')) return;
  if (screen !== 'play') return; // en el título el primer clic solo despierta el portátil
  e.preventDefault(); e.stopPropagation();
  if (e.type !== 'mousedown' && e.type !== 'wheel' && e.type !== 'contextmenu') return;
  const now = Date.now(); if (e.type === 'wheel' && now - (mouseBlock.lw || 0) < 1500) return; mouseBlock.lw = now;
  if (run) { run.mouse++; if (run.mission && run.di >= 0 && DAYS[run.di].bruno) run.bruno = Math.min(100, run.bruno + 15); hud(); }
  toast(MOUSE_LINES[Math.floor(Math.random() * MOUSE_LINES.length)], 'mouse');
  const b = document.createElement('div'); b.className = 'ban'; b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
  b.innerHTML = '<img src="game/personajes/raton.svg" alt="">'; document.body.appendChild(b); setTimeout(() => b.remove(), 900);
  XL.focus();
}
['mousedown', 'click', 'dblclick', 'contextmenu', 'auxclick'].forEach(t => document.addEventListener(t, mouseBlock, true));
document.addEventListener('wheel', e => { if (screen === 'play') mouseBlock(e); }, { capture: true, passive: false });

/* ---------------- teclado global ---------------- */
window.addEventListener('keydown', e => {
  if (screen === 'title' && !overlay) return titleKey(e);
  if (overlay) {
    if (['Tab', 'F1', 'F5', 'F3', 'F10', 'F11'].includes(e.key) || e.ctrlKey || e.altKey) e.preventDefault();
    if (e.key === 'Alt' || e.repeat && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    return overlay.key(e);
  }
  if (screen === 'play') XL.onKeyDown(e);
}, true);
window.addEventListener('keyup', e => { if (screen === 'play' && !overlay) XL.onKeyUp(e); else if (e.key === 'Alt') e.preventDefault(); }, true);
window.addEventListener('blur', () => { if (screen === 'play') $('#lock').hidden = false; $('#focusnote').hidden = false; });
window.addEventListener('focus', () => { $('#lock').hidden = true; $('#focusnote').hidden = true; XL.focus(); });
$('#lock').addEventListener('click', () => { $('#lock').hidden = true; XL.focus(); });
window.addEventListener('beforeunload', e => { if (screen === 'play') { e.preventDefault(); e.returnValue = ''; } });

/* ---------------- arranque ---------------- */
XL.mount($('#xlhost'));
showTitle();
document.addEventListener('mousedown', () => setTimeout(() => { $('#focusnote').hidden = document.hasFocus(); $('#xl-sink').focus({ preventScroll: true }); }, 50));
window.__game = { get run() { return run; }, get save() { return save; }, DAYS };
})();
