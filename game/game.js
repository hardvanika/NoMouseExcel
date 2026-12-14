/* NO MOUSE: IB Analyst — flujo de juego: menús, escenas, chat, objetivos, puntuación y finales. */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const CH = window.CHAPTERS;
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
const SAVE_KEY = 'nomouse-ib-v2';
let save = { unlocked: 0, best: {}, mouseTotal: 0, done: {} };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = Object.assign(save, s); } catch (e) { /* sin almacenamiento */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* nada */ } };

let screen = 'title', menuI = 0, overlay = null; // overlay: {key(e)}
let run = null; // partida en curso: {ci, oi, score, mouse, hints, t0, acts:Set, ...}
let campaign = null; // {scores:[], mouse:0, chapters:[]}
let clockT = null;

/* ---------------- utilidades de UI ---------------- */
function toast(msg, kind) {
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100);
}
XL.hooks.toast = m => toast(m);
const portrait = (who, cara) => { const p = PJ[who]; if (!p || !p.img) return ''; const img = who === 'tu' ? 'analista-' + (cara || 'neutral') : p.img; return `<img src="game/personajes/${img}.svg" alt="${esc(p.n)}">`; };
function kbd(s) { return esc(s).replace(/(Ctrl|Mayús|Alt|Shift|Enter|Esc|Tab|Supr|Inicio|Fin|AvPág|RePág|Espacio|F\d{1,2}|[↑↓←→])/g, '<kbd>$1</kbd>'); }

/* ---------------- pantalla de título ---------------- */
const MENU = [
  { t: () => save.unlocked > 0 && save.unlocked < CH.length ? 'Continuar jornada' : 'Empezar jornada', f: () => startCampaign(save.unlocked > 0 && save.unlocked < CH.length ? save.unlocked : 0) },
  { t: () => 'Elegir capítulo', f: () => chapterPicker() },
  { t: () => 'Chuleta de atajos (Excel en español)', f: () => cheatSheet() },
  { t: () => 'Pantalla completa (captura Ctrl+N y Ctrl+AvPág)', f: () => fullscreen() },
];
function showTitle() {
  screen = 'title'; stopClock(); $('#play').hidden = true; $('#title').hidden = false;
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
    if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().then(() => toast('Pantalla completa con Keyboard Lock: Ctrl+N y Ctrl+AvPág llegan al juego. Mantén Esc 2 s para salir.')).catch(() => toast('Pantalla completa activa, pero el navegador no permite bloquear el teclado.'));
    else toast('Pantalla completa activa. Este navegador no tiene Keyboard Lock: usa Ctrl+2 y Ctrl+Alt+AvPág.');
  }).catch(() => toast('El navegador ha bloqueado la pantalla completa en esta vista. Abre el juego en su propia pestaña.'));
}

/* ---------------- overlays genéricos ---------------- */
function openOverlay(html, key, cls) {
  const o = $('#overlay'); o.className = 'overlay ' + (cls || ''); o.innerHTML = html; o.hidden = false;
  overlay = { key }; XL.paused = true; $('#xl-sink').focus({ preventScroll: true });
}
function closeOverlay() { $('#overlay').hidden = true; overlay = null; XL.paused = screen !== 'play'; XL.focus(); }
function chapterPicker() {
  let i = Math.min(save.unlocked, CH.length - 1);
  const paint = () => openOverlay(`<div class="card"><h2>Elegir capítulo</h2><ul class="picker">${CH.map((c, j) => {
    const lock = j > save.unlocked; const best = save.best[c.id];
    return `<li class="${j === i ? 'on' : ''} ${lock ? 'lock' : ''}"><span class="h">${c.hora}</span><b>${esc(c.n)} · ${esc(c.titulo)}</b><span class="s">${lock ? 'bloqueado' : best != null ? best + ' pts' : ''}</span></li>`;
  }).join('')}</ul><p class="dk">↑↓ elegir · Enter jugar · Esc volver</p></div>`, e => {
    if (e.key === 'ArrowDown') { i = (i + 1) % CH.length; paint(); } else if (e.key === 'ArrowUp') { i = (i - 1 + CH.length) % CH.length; paint(); }
    else if (e.key === 'Escape') { closeOverlay(); showTitle(); }
    else if (e.key === 'Enter') { if (i > save.unlocked) { toast('Termina antes el capítulo anterior.'); return; } closeOverlay(); campaign = { practice: true, scores: [], mouse: 0 }; startChapter(i); }
  });
  paint();
}
const CHEAT = [
  ['Moverse', [['Ctrl+Flecha', 'Saltar al borde del bloque de datos'], ['Ctrl+Inicio / Ctrl+Fin', 'A1 / última celda usada'], ['Ctrl+I o F5', 'Ir a'], ['Ctrl+AvPág / Ctrl+RePág', 'Cambiar de hoja (en el navegador: Ctrl+Alt+AvPág / RePág)'], ['Enter / Tab', 'Confirmar y bajar / ir a la derecha']]],
  ['Seleccionar', [['Mayús+Flecha', 'Ampliar selección'], ['Ctrl+Mayús+Flecha', 'Ampliar hasta el final de los datos'], ['Mayús+Espacio / Ctrl+Espacio', 'Fila / columna entera'], ['Ctrl+E', 'Seleccionar región actual / todo']]],
  ['Editar', [['F2', 'Modificar celda'], ['Esc', 'Cancelar'], ['Ctrl+Enter', 'Confirmar en toda la selección'], ['F4', 'Fijar referencia ($A$1 → A$1 → $A1 → A1)'], ['Alt+=', 'Autosuma (=SUMA)'], ['Mayús+F3', 'Insertar función'], ['Ctrl+J / Ctrl+D', 'Rellenar hacia abajo / a la derecha'], ['Ctrl+C / X / V', 'Copiar / cortar / pegar'], ['Ctrl+Alt+V', 'Pegado especial (V = valores)'], ['Ctrl+Z / Ctrl+Y', 'Deshacer / rehacer'], ['Supr', 'Borrar contenido']]],
  ['Filas y columnas', [['Ctrl++', 'Insertar (Ctrl+Mayús+= en teclado inglés)'], ['Ctrl+-', 'Eliminar'], ['Ctrl+9 / Ctrl+0', 'Ocultar fila / columna'], ['Mayús+F11', 'Hoja nueva']]],
  ['Formato', [['Ctrl+N (Ctrl+2)', 'Negrita. Ctrl+N lo bloquea el navegador fuera de pantalla completa: Ctrl+2 hace lo mismo en Excel'], ['Ctrl+K (Ctrl+3)', 'Cursiva'], ['Ctrl+S (Ctrl+4)', 'Subrayado'], ['Ctrl+1', 'Formato de celdas'], ['Ctrl+Mayús+1 / 4 / 5', 'Número / moneda / porcentaje'], ['Ctrl+Mayús+&', 'Borde exterior (& está en el 6 del teclado español)'], ['Ctrl+Mayús+_', 'Quitar bordes'], ['Alt, O, 0 / Alt, O, 9', 'Aumentar / disminuir decimales (KeyTip pendiente de verificar en Excel en español)'], ['Alt, O, F, C', 'Color de fuente (KeyTip pendiente de verificar; ruta segura: Ctrl+1 → Fuente)'], ['Alt, O, S, O', 'Color de relleno']]],
  ['Auditar', [['Ctrl+[', 'Ir a los precedentes'], ['Ctrl+º', 'Mostrar fórmulas (Ctrl+` en teclado inglés)'], ['Ctrl+B / Ctrl+L', 'Buscar / reemplazar'], ['Ctrl+G', 'Guardar']]],
  ['En el juego', [['F1', 'Pista (cada nivel cuesta puntos)'], ['Mayús+F1', 'Pausa'], ['Alt (soltar)', 'Muestra las KeyTips de la cinta; Esc retrocede']]],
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

/* ---------------- campaña ---------------- */
function startCampaign(from) { campaign = { practice: from > 0, scores: [], mouse: 0, from }; startChapter(from); }
function startChapter(ci) {
  const c = CH[ci];
  screen = 'play'; $('#title').hidden = true; $('#play').hidden = false;
  run = { ci, oi: -1, score: 0, mouse: 0, hints: 0, keys: 0, start: Date.now(), acts: new Set(), shiftRun: 0, bruno: 0, badSaid: {}, hintLvl: 0, autoHint: false, tLeft: c.limite || 0 };
  XL.load(c.setup());
  $('#hud-ch').textContent = `${c.n} · ${c.titulo}`;
  $('#chat').innerHTML = ''; $('#objs').innerHTML = ''; $('#klog').innerHTML = '';
  $('#bruno').hidden = !c.bruno; $('#timer').hidden = !c.limite;
  $('#play').classList.toggle('alarm', !!c.alarma); $('#play').classList.toggle('boss', !!c.jefe);
  $('#me').innerHTML = portrait('tu', c.cara);
  hud();
  scene(c.escena, c.cara, () => { startClock(c.hora); nextObj(); }, `<span>${c.hora}</span>${esc(c.n)}<b>${esc(c.titulo)}</b>`);
}
function chat(who, txt, email) {
  const p = PJ[who] || PJ.narrador; const d = document.createElement('div');
  d.className = 'msg' + (who === 'tu' ? ' me' : '') + (who === 'narrador' ? ' narr' : '') + (email ? ' mail' : '');
  d.innerHTML = (p.img && who !== 'tu' ? `<div class="av" style="--pc:${p.col}">${portrait(who)}</div>` : '') + `<div class="bub">${p.n && who !== 'tu' ? `<b style="color:${p.col}">${esc(p.n)}</b>` : ''}${email ? '<i>Email · Enviado desde mi iPhone</i>' : ''}<span>${esc(txt)}</span></div>`;
  $('#chat').appendChild(d); $('#chat').scrollTop = 1e6;
}
function nextObj() {
  const c = CH[run.ci]; run.oi++;
  if (run.oi >= c.objs.length) return finishChapter();
  const o = c.objs[run.oi];
  run.acts = new Set(); run.t0 = Date.now(); run.hintLvl = 0; run.autoHint = false; run.busy = false;
  if (o.pre) o.pre();
  if (o.email) { emailBanner(o.email, () => { chat('ignacio', o.email, true); chat(o.who === 'ignacio' ? 'marta' : o.who, o.txt); renderObjs(); }); }
  else { chat(o.who, o.txt, c.jefe && o.who === 'ignacio'); renderObjs(); }
  check();
}
function emailBanner(txt, done) {
  openOverlay(`<div class="email"><div class="eh"><b>Don Ignacio Herrán</b><span>ahora</span></div><p>${esc(txt)}</p><p class="sig">Enviado desde mi iPhone</p><p class="dk">Esc para cerrar</p></div>`, e => { if (e.key === 'Escape' || e.key === 'Enter') { closeOverlay(); done(); } }, 'top');
}
function renderObjs() {
  const c = CH[run.ci];
  $('#objs').innerHTML = c.objs.map((o, j) => {
    if (j > run.oi) return `<li class="todo">${j + 1}. ···</li>`;
    if (j < run.oi) return `<li class="ok">✓ ${esc(o.txt)}</li>`;
    const p = o.pista || [];
    const hints = p.slice(0, run.hintLvl).map((h, k) => `<p class="hint h${k + 1}">${k === 2 ? kbd(h) : esc(h)}</p>`).join('');
    return `<li class="cur"><b>${j + 1}.</b> ${esc(o.txt)}${hints}<p class="hk">${run.hintLvl < 3 ? `<kbd>F1</kbd> pista ${run.hintLvl + 1}/3${run.hintLvl ? ' (−' + [15, 40][run.hintLvl - 1] + ' pts)' : ''}` : 'Pista completa'}</p></li>`;
  }).join('');
}
function hint() {
  if (!run || run.oi < 0) return; const o = CH[run.ci].objs[run.oi]; if (!o || !o.pista) return;
  if (run.hintLvl >= 3) return;
  run.hintLvl++; if (run.hintLvl >= 2) { run.score -= [0, 0, 15, 40][run.hintLvl]; run.hints++; }
  renderObjs(); hud();
}
XL.hooks.f1 = shift => { if (shift) pauseMenu(); else hint(); };

/* ---------------- validación ---------------- */
XL.hooks.action = (name, data) => {
  if (!run || screen !== 'play') return;
  run.acts.add(name);
  if (name === 'shiftArrow') { run.shiftRun++; if (run.shiftRun === 14) chat('marta', 'Marta ha visto 14 Mayús+Flecha seguidos. Prueba añadiendo Ctrl.'); } else if (name !== 'arrow') run.shiftRun = 0;
  if (name === 'commit' && data.text && /\$[A-Z]+\$?\d|[A-Z]+\$\d/i.test(data.text) && !data.usedF4 && !run.badSaid.dollar) { run.badSaid.dollar = 1; chat('marta', 'Funciona, pero F4 lo hace en una pulsación.'); }
  if (name === 'save') { const f = $('#xl-saved'); f.textContent = 'Guardado'; setTimeout(() => f.textContent = '', 1800); }
  if (name === 'wrongCtrlA' && !run.badSaid.ctrla) { run.badSaid.ctrla = 1; chat('marta', 'Aquí el Excel está en español: seleccionar todo es Ctrl+E.'); }
  setTimeout(check, 0);
};
XL.hooks.save = () => {};
function check() {
  if (!run || run.oi < 0 || run.busy) return; const c = CH[run.ci]; const o = c.objs[run.oi]; if (!o || overlay) return;
  if (XL.editing() && !(o.ok && /editing/.test(o.ok.toString()))) return;
  let ok = false; try { ok = !!o.ok(); } catch (err) { ok = false; }
  const needOk = !o.need || o.need.some(n => run.acts.has(n));
  if (ok && needOk) return completeObj(o);
  if (o.bad) { let m = ''; try { m = o.bad(); } catch (err) { m = ''; } if (m && !run.badSaid[m]) { run.badSaid[m] = 1; chat(o.who === 'bruno' ? 'bruno' : 'marta', m); if (c.bruno) { run.bruno = Math.min(100, run.bruno + 25); hud(); } } }
  if (ok && !needOk && !/=> true/.test(o.ok.toString()) && !run.badSaid['need' + run.oi]) { run.badSaid['need' + run.oi] = 1; chat('marta', 'El resultado está bien, pero hazlo con el atajo que te he dicho. Deshaz (Ctrl+Z) y repite.'); }
}
function completeObj(o) {
  run.busy = true;
  const secs = (Date.now() - run.t0) / 1000;
  const pts = 100 + Math.max(0, Math.round(60 - secs)) - (run.hintLvl >= 3 ? 0 : 0);
  run.score += pts;
  if (o.done) chat(o.done[0], o.done[1], o.done[2]);
  toast(`+${pts} pts`, 'pts');
  if (o.after) o.after();
  hud(); setTimeout(nextObj, 450);
}
function finishChapter() {
  stopClock();
  const c = CH[run.ci]; const final = Math.max(0, run.score - run.mouse * 10);
  if (c.clue) chat('narrador', c.clue);
  if (!campaign) campaign = { scores: [], mouse: 0 };
  campaign.scores[run.ci] = final; campaign.mouse += run.mouse;
  save.best[c.id] = Math.max(save.best[c.id] || 0, final); save.unlocked = Math.max(save.unlocked, Math.min(CH.length, run.ci + 1)); save.mouseTotal += run.mouse; save.done[c.id] = true; persist();
  const max = c.objs.length * 160; const secs = Math.round((Date.now() - run.start) / 1000);
  setTimeout(() => scene(c.cierre || [['narrador', '…']], 'exito', () => {
    openOverlay(`<div class="card done"><div class="postit">${esc(c.postit)}</div><h2>${esc(c.n)} completado</h2>
      <div class="stats"><p><b>${final}</b><span>puntos de ${max}</span></p><p><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b><span>tiempo</span></p><p><b>${run.mouse}</b><span>intentos de ratón</span></p><p><b>${run.hints}</b><span>pistas usadas</span></p></div>
      <p class="dk">Enter ${run.ci + 1 < CH.length ? 'siguiente capítulo' : 'ver el final'} · Esc menú</p></div>`, e => {
      if (e.key === 'Enter') { closeOverlay(); if (run.ci + 1 < CH.length) startChapter(run.ci + 1); else ending(); }
      else if (e.key === 'Escape') { closeOverlay(); showTitle(); }
    });
  }), 700);
}
function ending() {
  const E = window.ENDINGS; const total = campaign.scores.reduce((s, x) => s + (x || 0), 0);
  const max = CH.reduce((s, c) => s + c.objs.length * 160, 0); const ratio = total / max;
  const played = campaign.scores.filter(x => x != null).length;
  const kind = played === CH.length && campaign.mouse === 0 ? 'fantasma' : ratio >= 0.7 ? 'top' : ratio >= 0.45 ? 'mid' : 'low';
  const f = E[kind];
  scene(E.comun.concat(f.txt), f.cara, () => scene(E.poscreditos, 'exito', () => {
    const posts = CH.filter(c => save.done[c.id]).map((c, i) => `<div class="postit p${i % 4}">${esc(c.postit)}</div>`).join('');
    openOverlay(`<div class="card wide end"><p class="kick">Final</p><h2>${esc(f.titulo)}</h2><div class="wall">${posts}</div>
      <div class="stats"><p><b>${total}</b><span>puntos de ${max}</span></p><p><b>${campaign.mouse}</b><span>intentos de ratón</span></p><p><b>${played}/${CH.length}</b><span>capítulos</span></p></div>
      <p class="dk">Enter volver al menú</p></div>`, e => { if (e.key === 'Enter' || e.key === 'Escape') { closeOverlay(); showTitle(); } });
  }), `<span>03:12</span>Final<b>${esc(f.titulo)}</b>`);
}
function pauseMenu() {
  const items = ['Continuar', 'Reiniciar capítulo', 'Chuleta de atajos', 'Salir al menú']; let i = 0;
  const paint = () => openOverlay(`<div class="card"><h2>Pausa</h2><ul class="picker">${items.map((t, j) => `<li class="${j === i ? 'on' : ''}"><b>${t}</b></li>`).join('')}</ul><p class="dk">↑↓ elegir · Enter aceptar · Esc continuar</p></div>`, e => {
    if (e.key === 'ArrowDown') { i = (i + 1) % items.length; paint(); } else if (e.key === 'ArrowUp') { i = (i + items.length - 1) % items.length; paint(); }
    else if (e.key === 'Escape') closeOverlay();
    else if (e.key === 'Enter') { closeOverlay(); if (i === 1) startChapter(run.ci); else if (i === 2) cheatSheet(() => {}); else if (i === 3) showTitle(); }
  });
  paint();
}

/* ---------------- HUD, reloj, teclas ---------------- */
function hud() {
  if (!run) return;
  $('#hud-pts').textContent = Math.max(0, run.score - run.mouse * 10) + ' pts';
  $('#hud-mouse').textContent = run.mouse;
  const b = $('#bruno i'); if (b) b.style.width = run.bruno + '%';
}
function startClock(h) {
  stopClock(); let [hh, mm] = h.split(':').map(Number); let tick = 0;
  const paint = () => { $('#clock').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
  paint();
  clockT = setInterval(() => {
    if (overlay || !run) return; tick++;
    if (tick % 4 === 0) { mm++; if (mm >= 60) { mm = 0; hh = (hh + 1) % 24; } paint(); }
    const c = CH[run.ci];
    if (c.bruno && tick % 30 === 0) { run.bruno = Math.min(100, run.bruno + 6); if (run.bruno >= 100 && !run.badSaid.piscina) { run.badSaid.piscina = 1; chat('bruno', 'Esto no es azul banca. Esto es azul piscina.'); } hud(); }
    if (c.limite) { run.tLeft = Math.max(0, run.tLeft - 1); $('#timer').textContent = '⏱ ' + Math.floor(run.tLeft / 60) + ':' + String(run.tLeft % 60).padStart(2, '0'); if (run.tLeft === 0 && !run.badSaid.time) { run.badSaid.time = 1; chat('ignacio', 'SON LAS DOS Y MEDIA.', true); run.score -= 100; hud(); } }
    if (!c.jefe && run.oi >= 0 && !run.autoHint && (Date.now() - run.t0) > 25000 && run.hintLvl === 0) { run.autoHint = true; run.hintLvl = 1; renderObjs(); }
  }, 1000);
}
function stopClock() { clearInterval(clockT); clockT = null; }
XL.hooks.key = ({ combo, kt }) => {
  if (!combo || screen !== 'play') return;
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
  if (run) { run.mouse++; if (CH[run.ci].bruno) run.bruno = Math.min(100, run.bruno + 15); hud(); }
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
})();
