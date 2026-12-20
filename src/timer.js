import { $, $$, pad, clamp } from './utils.js';
import { S } from './state.js';
import { chime } from './audio.js';
import { LS, saveDual } from './storage.js';

let V4ref, vibFn, getVw;
export function initTimer(V4, vib, getView) { V4ref = V4; vibFn = vib; getVw = getView; }

let ctxVi4 = () => 0;
export function setVi4(getter) { ctxVi4 = getter; }

/* Pomodoro */
const T = { ph:'w', left:1500, run:0, end:0 };
/* Cronómetro */
export const SW = { run:0, t:0, s:0, laps:[] };
/* Temporizador normal (horas/min/seg libres) */
const TN = LS.g('sb_timer_normal', { total: 300 }); // 300s por defecto
const Tn = { total: TN.total, left: TN.total, run:0, end:0 };

function dur() {
  const v = V4ref[ctxVi4()];
  if (v.t) return Tn.total;
  if (v.sw) return 0;
  return (T.ph=='w' ? v.w : T.lg ? S.plb : v.b) * 60;
}

/* ===== Pintado ===== */
function swNow() { return SW.t + (SW.run ? Date.now()-SW.s : 0); }
function sf(ms) {
  const t = Math.floor(ms/10);
  return pad(Math.floor(t/6000)) + ':' + pad(Math.floor(t/100)%60) + '.' + pad(t%100);
}
function fmtHMS(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60), s = sec%60;
  return (h ? pad(h) + ':' : '') + pad(m) + ':' + pad(s);
}

export function swR() {
  $('#tt').textContent = sf(swNow());
  $('#tlb').textContent = SW.laps.length ? `Vuelta ${SW.laps.length}  ${sf(SW.laps[0])}` : 'Cronómetro';
  $('#tr').textContent = SW.run ? '❚❚' : '▶';
  $('#tk').textContent = '⚑';
  $('#tp').setAttribute('stroke-dasharray', `${(swNow()/1e3%60)/60*100} 100`);
  const laps = $('#laps');
  if (laps) {
    laps.innerHTML = SW.laps.slice(0, 5).map((t,i) =>
      `<div class="lap"><span>#${SW.laps.length - i}</span><span>${sf(t)}</span></div>`
    ).join('');
  }
}

export function rT() {
  const v = V4ref[ctxVi4()];
  if (v.sw) return swR();
  if (v.t) {
    $('#tk').textContent = '⏭';
    $('#tlb').textContent = 'Temporizador';
    $('#tt').textContent = fmtHMS(Tn.left);
    $('#tr').textContent = Tn.run ? '❚❚' : '▶';
    $('#tp').setAttribute('stroke-dasharray', `${clamp(Tn.left/Tn.total,0,1)*100} 100`);
    return;
  }
  $('#tk').textContent = '⏭';
  const s = Math.ceil(T.left), tot = dur();
  $('#tt').textContent = fmtHMS(s);
  $('#tlb').textContent = T.ph=='w' ? 'Concentración ' + ((T.n||0)%S.pn+1) + '/' + S.pn : T.lg ? 'Descanso largo' : 'Descanso';
  $('#tr').textContent = T.run ? '❚❚' : '▶';
  $('#tp').setAttribute('stroke-dasharray', `${clamp(T.left/tot,0,1)*100} 100`);
}

/* ===== Reset ===== */
export function tReset() {
  const v = V4ref[ctxVi4()];
  if (v.sw) { SW.run=0; SW.t=0; SW.laps=[]; $('#v4').classList.remove('done'); return swR(); }
  if (v.t) { Tn.run=0; Tn.left=Tn.total; $('#v4').classList.remove('done'); return rT(); }
  T.ph='w'; T.n=0; T.lg=0; T.run=0; T.left=dur();
  $('#v4').classList.remove('done');
  rT();
}

/* ===== Pomodoro finish ===== */
function finishPom() {
  T.run = 0; chime(); vibFn && vibFn();
  if (T.ph=='w') { T.n = (T.n||0)+1; T.lg = T.n % S.pn == 0; } else T.lg = 0;
  const v = $('#v4'); v.classList.add('done');
  setTimeout(() => v.classList.remove('done'), 8000);
  T.ph = T.ph=='w'?'b':'w'; T.left = dur();
  if (S.auto) { T.end = Date.now() + T.left*1e3; T.run = 1; }
  rT();
}

/* ===== Modal para editar horas/min/seg del temporizador normal ===== */
function openEditor() {
  const m = $('#tnModal');
  if (!m) return;
  const total = Tn.total;
  const h = Math.floor(total/3600);
  const mm = Math.floor((total%3600)/60);
  const ss = total%60;
  $('#tnH').value = h;
  $('#tnM').value = mm;
  $('#tnS').value = ss;
  m.classList.add('open');
}

function saveEditor() {
  const h = clamp(+$('#tnH').value || 0, 0, 23);
  const m = clamp(+$('#tnM').value || 0, 0, 59);
  const s = clamp(+$('#tnS').value || 0, 0, 59);
  const total = h*3600 + m*60 + s;
  if (total <= 0) return;
  Tn.total = total;
  Tn.left = total;
  Tn.run = 0;
  saveDual('sb_timer_normal', { total });
  const m2 = $('#tnModal');
  if (m2) m2.classList.remove('open');
  rT();
}

/* ===== Controles ===== */
export function initTimerControls() {
  $('#tr').onclick = () => {
    const v = V4ref[ctxVi4()];
    if (v.sw) {
      if (SW.run) { SW.t += Date.now()-SW.s; SW.run=0; } else { SW.s=Date.now(); SW.run=1; }
      return swR();
    }
    if (v.t) {
      if (Tn.run) { Tn.left = Math.max(0, (Tn.end-Date.now())/1e3); Tn.run = 0; }
      else {
        if (Tn.left <= 0) Tn.left = Tn.total;
        Tn.end = Date.now() + Tn.left*1e3;
        Tn.run = 1;
      }
      return rT();
    }
    /* Pomodoro */
    if (T.run) { T.left = Math.max(0, (T.end-Date.now())/1e3); T.run = 0; }
    else { T.end = Date.now() + T.left*1e3; T.run = 1; $('#v4').classList.remove('done'); }
    rT();
  };

  $('#tz').onclick = () => tReset();

  $('#tk').onclick = () => {
    const v = V4ref[ctxVi4()];
    if (v.sw) {
      if (SW.run || SW.t) SW.laps.unshift(swNow());
      return swR();
    }
    if (v.t) {
      /* En temporizador normal, ⏭ reinicia */
      Tn.run = 0; Tn.left = Tn.total;
      return rT();
    }
    T.ph = T.ph=='w'?'b':'w'; T.run=0; T.left=dur();
    $('#v4').classList.remove('done');
    rT();
  };

  /* Botones de ajuste del Pomodoro personalizado (los que ya tenías) */
  $$('.adj button').forEach(b => b.onclick = () => {
    const x = V4ref[2];
    x.w = clamp(x.w + +b.dataset.a, 1, 180);
    x.b = Math.max(1, Math.round(x.w/5));
    if (!T.run) T.left = dur();
    rT();
  });

  /* Botón de editar tiempo en el temporizador normal */
  const tt = $('#tt');
  if (tt) {
    tt.ondblclick = () => {
      const v = V4ref[ctxVi4()];
      if (v.t && !Tn.run) openEditor();
    };
  }
  /* Botones del modal */
  const save = $('#tnSave');
  if (save) save.onclick = saveEditor;
  const cancel = $('#tnCancel');
  if (cancel) cancel.onclick = () => $('#tnModal').classList.remove('open');

  /* Bucle principal */
  setInterval(() => {
    const v = V4ref[ctxVi4()];
    if (v.t && Tn.run) {
      Tn.left = Math.max(0, (Tn.end-Date.now())/1e3);
      if (Tn.left <= 0) {
        Tn.run = 0; chime(); vibFn && vibFn();
        const v4 = $('#v4'); v4.classList.add('done');
        setTimeout(() => v4.classList.remove('done'), 8000);
      }
      rT();
    } else if (!v.t && !v.sw && T.run) {
      T.left = Math.max(0, (T.end-Date.now())/1e3);
      if (T.left <= 0) finishPom();
      else rT();
    } else if (v.sw && SW.run) {
      swR();
    }
  }, 200);
  setInterval(() => { const v = V4ref[ctxVi4()]; if (v.sw && SW.run) swR(); }, 50);
}
