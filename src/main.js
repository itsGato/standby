import { $, $$, pad, clamp } from './utils.js';
import { S, sS, sSNow, ctx, initVariants, D } from './state.js';
import { LS, saveDual, loadDual, requestPersistentStorage } from './storage.js';
import { mkClock, fh, hm } from './clocks.js';
import { rW, fetchWeather, getW, scheduleWeatherRefresh } from './weather.js';
import { P, nextPhoto, sched, handleFiles, pLoad } from './photos.js';
import { initAudio, initAudioControls, suspendAudio, resumeAudio } from './audio.js';
import { initTimer, initTimerControls, rT, tReset, swR, setVi4 } from './timer.js';
import { rCal } from './calendar.js';
import { rWorld } from './world.js';
import { rInfo } from './info.js';
import { amInit, rAmb, starsLoop } from './ambient.js';
import { rAl, initAlarmsControls } from './alarms.js';
import { rBigClock } from './bigclock.js';
import { buildSet } from './settings.js';
import { makeUi } from './ui.js';
import { initBackupControls } from './backup.js';
import { initCookies } from './cookies.js';
import { showUpdateToast } from './ui.js';
import { initGovee, isGoveeEnabled, activateGoveeView } from './govee.js';

requestPersistentStorage();

/* Variantes */
const V0 = [
  { n:'Digital · ámbar', f:'dg', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Digital · hielo mono', f:'dg', ac:'#64d2ff', fg:'#e8f4ff', m:1 },
  { n:'Analógico · clásico', f:'an', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Analógico · menta', f:'an', ac:'#30d158', fg:'#d6f5e0' },
  { n:'Flip · grafito', f:'fl', ac:'#f2f2f7', fg:'#f2f2f7', cd:'#1c1c1e' },
  { n:'Flip · ámbar', f:'fl', ac:'#ff9f0a', fg:'#ffb340', cd:'#2a1d08' },
  { n:'Binario · ámbar', f:'bn', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Binario · cian', f:'bn', ac:'#5ac8fa', fg:'#e8f4ff' },
  { n:'Fecha gigante · ámbar', f:'dt', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Fecha gigante · cielo', f:'dt', ac:'#64d2ff', fg:'#e8f4ff' },
  { n:'Hoja de calendario · coral', f:'pg', ac:'#ff453a', fg:'#f2f2f7' },
  { n:'Hoja de calendario · menta', f:'pg', ac:'#30d158', fg:'#f2f2f7' },
  { n:'Palabras', f:'fw', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Anillos', f:'fr', ac:'#ff453a', fg:'#f2f2f7' },
  { n:'Órbita', f:'fo', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'7 segmentos · ámbar', f:'fs', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'7 segmentos · verde LCD', f:'fs', ac:'#30d158', fg:'#d6f5e0' },
  { n:'Apilado', f:'fk', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Arco solar', f:'fa', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Minimalista', f:'mn', ac:'#f2f2f7', fg:'#f2f2f7' },
  { n:'Abstracto · iPhone', f:'ab', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Gamer · Neon', f:'gm', ac:'#30d158', fg:'#30d158' }
];
const V1 = [
  { n:'Digital · ámbar', f:'dg', ac:'#ff9f0a', fg:'#f2f2f7' },
  { n:'Digital · cielo mono', f:'dg', ac:'#64d2ff', fg:'#e8f4ff', m:1 },
  { n:'Analógico · menta', f:'an', ac:'#30d158', fg:'#d6f5e0' },
  { n:'Analógico · coral', f:'an', ac:'#ff453a', fg:'#f2f2f7' }
];
const V2 = [
  { n:'Completo °C', u:'C' }, { n:'Completo °F', u:'F' }, { n:'Minimal °C', u:'C', mi:1 },
  { n:'Por horas', u:'C', hr:1 }, { n:'Próximos 6 días', u:'C', wk:1 }
];
const V3 = [{ n:'Ken Burns', s:8, kb:1 },{ n:'Ken Burns con hora', s:8, kb:1, c:1 },{ n:'Fundido sin recorte', s:6, fit:1 }];
const V4 = [
  { n:'Temporizador', t:1, ac:'#64d2ff' },
  { n:'Cronómetro', sw:1, ac:'#30d158' },
  { n:'Pomodoro 25 / 5', w:25, b:5, ac:'#ff453a' },
  { n:'Pomodoro 50 / 10', w:50, b:10, ac:'#ff9f0a' },
  { n:'Estudio 90 / 15', w:90, b:15, ac:'#bf5af2' },
  { n:'Cuenta atrás 10 min', w:10, b:2, ac:'#ffd60a' },
  { n:'Personalizado', w:15, b:3, ac:'#64d2ff', cu:1 }
];
const V5 = [{ n:'Mes y día gigante', k:0 },{ n:'Mes completo', k:1 },{ n:'Semana', k:2 }];
const V6 = [{ n:'Lista', c:'' },{ n:'Cuadrícula', c:'g4' },{ n:'Dos gigantes', c:'g2' }];
const V7 = [{ n:'Progreso' },{ n:'Cuenta atrás' },{ n:'Nota grande' },{ n:'Luna' }];
const V8 = [{ n:'Aurora' },{ n:'Estrellas' },{ n:'Respiración 4-7-8' },{ n:'Respiración cuadrada' },{ n:'Frase del día' }];
const V9 = [{ n:'Lista' },{ n:'Próxima, gigante' }];
const V10 = [{ n:'Reloj grande + clima' }];
const VAR = [V0,V1,V2,V3,V4,V5,V6,V7,V8,V9,V10];
const NAMES = ['Relojes','Vista dividida','Clima','Marco de fotos','Temporizador','Calendario','Mundo','Info','Ambiente','Alarmas','Reloj grande + clima'];

initVariants(VAR);

/* Relojes */
const c0 = mkClock($('#c0'), getW);
const c1 = mkClock($('#c1'), getW);

/* Vista activa / variantes */
const AP = [A0,A1,A2,A3,A4,A5,A6,A7,A8,A9,A10];

function sv(el, x) {
  if (x.ac) el.style.setProperty('--ac', x.ac);
  if (x.fg) el.style.setProperty('--fg', x.fg);
  el.style.setProperty('--cd', x.cd || '#1c1c1e');
  el.classList.toggle('mono', !!x.m);
}
function A0(i) { sv($('#v0'), V0[i]); c0.set(V0[i].f); }
function A1(i) { sv($('#v1'), V1[i]); c1.set(V1[i].f); }
function A2() { rW(V2, ctx.vi); }
function A3(i) { const x=V3[i], v=$('#v3'); P.cfg=x; v.classList.toggle('ct',!!x.fit); v.classList.toggle('hc',!!x.c); v.style.setProperty('--s', x.s+'s'); sched(() => ctx.vw); }
function A4(i) {
  const x = V4[i], v = $('#v4');
  v.style.setProperty('--ac', x.ac);
  v.classList.toggle('cu', !!x.cu);
  v.classList.toggle('sw', !!x.sw);
  v.classList.toggle('tn', !!x.t);
  tReset();
}
function A5() { ckReset(); }
function A6() { ckReset(); }
function A7() { ckReset(); }
function A8(i) { $('#v8').dataset.m = i; amInit(); }
function A9(i) { $('#v9').dataset.m = i; rAl(V9, ctx.vi); }
function A10() { rBigClock(new Date()); }
let lastKey = '';
function ckReset() { lastKey = ''; }

/* Navegación */
const dots = $('#dots');
NAMES.forEach(() => dots.appendChild(document.createElement('i')));
function toast(t) { const e = $('#nm'); e.textContent = t; e.classList.add('s'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('s'), 1700); }
function vd() { $('#vd').innerHTML = VAR[ctx.vw].map((_,k) => `<i class="${k==ctx.vi[ctx.vw]?'on':''}"></i>`).join(''); }
function go(n, msg) {
  lastKey = '';
  ctx.vw = (n + VAR.length) % VAR.length;
  $$('.view').forEach((e,i) => e.classList.toggle('on', i == ctx.vw));
  document.body.dataset.v = ctx.vw;
  $$('i', dots).forEach((e,i) => e.classList.toggle('on', i == ctx.vw));
  vd();
  saveDual('sb_s', { v:ctx.vw, i:ctx.vi });
  paint(new Date());
  if (ctx.vw == 2) rW(V2, ctx.vi);
  if (ctx.vw == 10) rBigClock(new Date());
  if (msg) toast(`${NAMES[ctx.vw]} · ${VAR[ctx.vw][ctx.vi[ctx.vw]].n}`);
}
function chv(d) {
  const L = VAR[ctx.vw].length;
  ctx.vi[ctx.vw] = (ctx.vi[ctx.vw] + d + L) % L;
  AP[ctx.vw](ctx.vi[ctx.vw]);
  vd();
  saveDual('sb_s', { v:ctx.vw, i:ctx.vi });
  paint(new Date());
  toast(`${NAMES[ctx.vw]} · ${VAR[ctx.vw][ctx.vi[ctx.vw]].n}`);
}
function nxV(d) {
  let n = ctx.vw;
  for (let k=0;k<VAR.length;k++) { n = (n+d+VAR.length)%VAR.length; if (!S['hv'+n]) return n; }
  return ctx.vw;
}

/* Brillo / noche */
let dim = LS.g('sb_dim', 0);
function setDim(v) { dim = clamp(v, 0, .85); ctx.dim = dim; $('#dim').style.opacity = Math.max(dim, ctx.night ? +S.nd : 0); }
function getDim() { return dim; }
function saveDim() { saveDual('sb_dim', dim); }
setDim(dim);
function nTick() {
  const h = new Date().getHours();
  const on = ctx.ns=='on' || (ctx.ns=='auto' && ((S.n1 > S.n0 ? (h >= S.n1 || h < S.n0) : (h >= S.n1 && h < S.n0))));
  document.body.classList.toggle('night', on);
  ctx.night = on ? 1 : 0;
  setDim(dim);
  $('#bn').textContent = 'Noche: ' + {off:'no',auto:'auto',on:'sí'}[ctx.ns];
}
ctx.ns = LS.g('sb_night', 'auto');
$('#bn').onclick = () => { ctx.ns = {off:'auto',auto:'on',on:'off'}[ctx.ns]; saveDual('sb_night', ctx.ns); nTick(); };
nTick();
setInterval(nTick, 15000);

/* Doble toque */
function dbl() {
  const a = S.dt;
  if (a == 'dim') { setDim(dim > .4 ? 0 : .85); saveDim(); }
  else if (a == 'night') { ctx.ns = {off:'auto',auto:'on',on:'off'}[ctx.ns]; saveDual('sb_night', ctx.ns); nTick(); }
  else if (a == 'fs') { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch(e){} }
  else if (a == 'next') go(nxV(1), 1);
}

/* UI gestos */
const ui = makeUi({ go, chv, nxV, dbl, setDim, saveDim, getDim });

/* Tareas */
ctx.tasks = LS.g('sb_tasks', []);
const ul = $('#tl'), ti = $('#ti');
function rTasks() {
  ul.innerHTML = '';
  ctx.tasks.forEach((t, i) => {
    const li = document.createElement('li');
    li.className = t.d ? 'd' : '';
    const s = document.createElement('span');
    s.textContent = t.t;
    s.onclick = () => { t.d = !t.d; saveDual('sb_tasks', ctx.tasks); rTasks(); };
    const x = document.createElement('button');
    x.className = 'ctl'; x.textContent = '✕';
    x.onclick = () => { ctx.tasks.splice(i, 1); saveDual('sb_tasks', ctx.tasks); rTasks(); };
    li.append(s, x); ul.append(li);
  });
  if (!ctx.tasks.length) ul.innerHTML = '<li class="em">Sin tareas</li>';
}
$('#ta').onclick = () => {
  const v = ti.value.trim(); if (!v) return;
  ctx.tasks.unshift({ t:v, d:0 }); ti.value = '';
  saveDual('sb_tasks', ctx.tasks); rTasks();
};
ti.addEventListener('keydown', e => { if (e.key == 'Enter') $('#ta').click(); });
rTasks();

/* Clima */
ctx.W = LS.g('sb_w', null);
$('#wr').onclick = () => { fetchWeather(() => { rW(V2, ctx.vi); foot(); }); };

/* Fotos */
$('#pf').onchange = e => handleFiles(e.target.files);
pLoad();

/* Timer */
setVi4(() => ctx.vi[4]);
initTimer(V4, () => { try { if (S.vib && navigator.vibrate) navigator.vibrate([250,120,250]); } catch(e){} }, () => ctx.vw);
initTimerControls();

/* Audio */
initAudioControls();

/* Alarmas */
initAlarmsControls(() => [V9, ctx.vi]);

/* Apply set */
function applySet() {
  document.documentElement.style.setProperty('--ac', S.acOn ? S.ac : (V0[ctx.vi[0]].ac || '#ff9f0a'));
  document.documentElement.style.setProperty('--fg', S.fgOn ? S.fg : '#f2f2f7');
  document.documentElement.style.setProperty('--fw', S.fw);
  document.documentElement.style.setProperty('--k', S.k);
  document.body.classList.toggle('glow', !!S.glow);
  document.body.classList.toggle('mini', !!S.mini);
  document.body.dataset.pm = S.pm || 'none';
  document.body.style.setProperty('--nt', S.nc);
  NAMES.forEach((_, i) => document.body.classList.toggle('hv' + i, !!S['hv' + i]));
  A0(ctx.vi[0]); A1(ctx.vi[1]);
  paint(new Date());
  if (ctx.entered) scheduleWeatherRefresh(() => { rW(V2, ctx.vi); foot(); });
}

/* Ajustes */
$('#bg').onclick = () => { buildSet(applySet, NAMES, A0, A1, rW, ctx.vi, ctx.vw); $('#set').classList.add('open'); };
$('#sx').onclick = () => $('#set').classList.remove('open');

/* Footer + pintado */
function foot() {
  const d = new Date();
  $('#dt').textContent = S.df=='iso' ? d.toLocaleDateString('sv') : S.df=='short' ? d.toLocaleDateString(S.loc) : d.toLocaleDateString(S.loc, { weekday:'long', day:'numeric', month:'long' });
  const c = n => Math.round(S.u=='F' ? n*9/5+32 : n) + '°';
  $('#wx').textContent = ctx.W ? `${c(ctx.W.t)} ${ctx.W.c}   ${c(ctx.W.lo)} / ${c(ctx.W.hi)}` : '';
}

function paint(d) {
  if (ctx.vw == 0) c0.up(d);
  else if (ctx.vw == 1) {
    c1.up(d);
    $('.dd b').textContent = d.toLocaleDateString(S.loc, { weekday:'long' });
    $('.dd span').textContent = d.toLocaleDateString(S.loc, { day:'numeric', month:'long', year:'numeric' });
  } else if (ctx.vw == 3) { if (P.cfg.c) $('#pc').textContent = hm(d); }
  else if (ctx.vw == 5) extPaint(d, 5, () => rCal(d, V5, ctx.vi));
  else if (ctx.vw == 6) extPaint(d, 6, () => rWorld(d, V6, ctx.vi));
  else if (ctx.vw == 7) extPaint(d, 7, () => rInfo(d, ctx.vi));
  else if (ctx.vw == 8) rAmb(d);
  else if (ctx.vw == 9) extPaint(d, 9, () => rAl(V9, ctx.vi));
  else if (ctx.vw == 10) rBigClock(d);
}
function extPaint(d, view, fn) {
  const k = view + '|' + ctx.vi[view] + '|' + (view == 5 ? d.toDateString() : hm(d));
  if (lastKey === k) return;
  lastKey = k;
  fn();
}

let lt = 0, mcT = '';
function frame(t) {
  const need = (ctx.vw == 0 && ['an','fr','fo'].includes(V0[ctx.vi[0]].f)) || (ctx.vw == 1 && V1[ctx.vi[1]].f == 'an') || (ctx.vw == 8 && ctx.vi[8] > 0 && ctx.vi[8] < 4) || ctx.vw == 10;
  if (need || t - lt > 250) {
    lt = t;
    const d = new Date();
    paint(d);
    if (S.mini) { const s = hm(d); if (mcT !== s) { mcT = s; $('#mc').textContent = s; } }
  }
  requestAnimationFrame(frame);
}

/* Anti burn-in */
function shift() { const a = +S.bi; $('#stage').style.transform = `translate(${Math.round((Math.random()*2-1)*a)}px,${Math.round((Math.random()*2-1)*a)}px)`; }
function shLoop() { shift(); setTimeout(shLoop, S.bs*1000); }
shLoop();

/* Batería / red */
if (navigator.getBattery) navigator.getBattery().then(b => {
  const el = $('#bt');
  const u = () => {
    const l = Math.round(b.level*100);
    el.hidden = false;
    el.innerHTML = `<span class="bat${b.charging?' ch':''}"><i style="width:${l}%"></i></span>${l}%${b.charging?' ⚡':''}`;
    el.style.color = b.charging ? '#30d158' : l <= 20 ? '#ff453a' : '';
  };
  ['levelchange','chargingchange'].forEach(e => b.addEventListener(e, u));
  u();
}).catch(()=>{});
function net() {
  const c = navigator.connection;
  $('#nw').textContent = !navigator.onLine ? 'Sin conexión' : c && c.downlink ? `↓ ${c.downlink>=10?Math.round(c.downlink):c.downlink} Mb/s${c.effectiveType?' '+c.effectiveType.toUpperCase():''}` : 'En línea';
}
net();
['online','offline'].forEach(e => addEventListener(e, () => { net(); if (navigator.onLine) fetchWeather(() => { rW(V2, ctx.vi); foot(); }); }));
setInterval(net, 5000);
if (navigator.connection) navigator.connection.addEventListener('change', net);

/* Wake lock */
let wl, wlOk = false;
async function wake() {
  try {
    wl = await navigator.wakeLock.request('screen');
    wlOk = true;
    if (wl.addEventListener) wl.addEventListener('release', () => { wlOk = false; if (ctx.entered && !document.hidden) setTimeout(wake, 1000); });
  } catch(e) { wlOk = false; }
}
$('#app').addEventListener('touchstart', () => { if (ctx.entered && document.visibilityState == 'visible' && !wlOk) wake(); }, { passive:true });
setInterval(() => { if (ctx.entered && document.visibilityState == 'visible') wake(); }, 60000);

$('#gate').addEventListener('click', async () => {
  const r = document.documentElement;
  try { await (r.requestFullscreen || r.webkitRequestFullscreen).call(r, { navigationUI:'hide' }); } catch(e){}
  try { await screen.orientation.lock('landscape'); } catch(e){}
  initAudio();
  wake();
  fetchWeather(() => { rW(V2, ctx.vi); foot(); });
  scheduleWeatherRefresh(() => { rW(V2, ctx.vi); foot(); });
  ctx.entered = true;
  document.body.classList.add('in');
  $('#gate').classList.add('x');
  ui.wakeUI();
  toast(`${NAMES[ctx.vw]} · ${VAR[ctx.vw][ctx.vi[ctx.vw]].n}`);
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && ctx.entered) { wake(); resumeAudio(); }
  else suspendAudio();
});

/* Init */
$$('.view').forEach((e, i) => e.classList.toggle('on', i == ctx.vw));
$$('i', dots).forEach((e, i) => e.classList.toggle('on', i == ctx.vw));
vd();
A0(ctx.vi[0]); A1(ctx.vi[1]);
applySet();
foot();
paint(new Date());
requestAnimationFrame(frame);
ui.wakeUI();
requestAnimationFrame(starsLoop);

/* Backup */
initBackupControls();

/* Cookies */
initCookies();

/* Guardado forzoso en cierre / pestaña oculta */
addEventListener('beforeunload', () => sSNow());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sSNow();
});

/* Govee */
initGovee();

/* Service Worker */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(reg => {
        const notify = () => {
          showUpdateToast(() => {
            if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
            else if (reg.installing) reg.installing.postMessage('SKIP_WAITING');
            location.reload();
          });
        };
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          nw && nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) notify();
          });
        });
      })
      .catch(() => {});
  });
}
/* ===== Govee: integración con la vista ===== */
window.addEventListener('govee-enabled', () => {
  if (!NAMES.includes('Govee')) {
    VAR.push([{ n:'Govee', f:'gv' }]);
    NAMES.push('Govee');
    ctx.vi.push(0);
    /* Reconstruir los puntos de navegación */
    dots.innerHTML = '';
    NAMES.forEach(() => dots.appendChild(document.createElement('i')));
    vd();
  }
});
/* ===== Volver a pantalla completa al tocar si se ha perdido ===== */
function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function requestFS() {
  const el = document.documentElement;
  const fn = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!fn) return;
  try { fn.call(el, { navigationUI: 'hide' }); } catch (e) {}
}
document.addEventListener('pointerdown', () => {
  if (!ctx.entered) return;          // no hacer nada en la pantalla de inicio
  if (isFullscreen()) return;        // ya estamos en pantalla completa
  requestFS();
  try { screen.orientation.lock('landscape'); } catch (e) {}
});
