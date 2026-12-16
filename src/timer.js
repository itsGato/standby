import { $, $$, pad, clamp } from './utils.js';
import { S } from './state.js';
import { chime } from './audio.js';

const T = { ph:'w', left:1500, run:0, end:0 };
export const SW = { run:0, t:0, s:0, laps:[] };

let V4ref, vibFn;
export function initTimer(V4, vib) { V4ref = V4; vibFn = vib; }

const dur = () => (T.ph=='w' ? V4ref[ctxVi4()].w : T.lg ? S.plb : V4ref[ctxVi4()].b) * 60;
let ctxVi4 = () => 0;
export function setVi4(getter) { ctxVi4 = getter; }

function swNow() { return SW.t + (SW.run ? Date.now()-SW.s : 0); }
function sf(ms) { const t = Math.floor(ms/10); return pad(Math.floor(t/6000)) + ':' + pad(Math.floor(t/100)%60) + '.' + pad(t%100); }

export function swR() {
  $('#tt').textContent = sf(swNow());
  $('#tlb').textContent = SW.laps.length ? `Vuelta ${SW.laps.length}  ${sf(SW.laps[0])}` : 'Cronómetro';
  $('#tr').textContent = SW.run ? '❚❚' : '▶';
  $('#tk').textContent = '⚑';
  $('#tp').setAttribute('stroke-dasharray', `${(swNow()/1e3%60)/60*100} 100`);
}

export function rT() {
  if (V4ref[ctxVi4()].sw) return swR();
  $('#tk').textContent = '⏭';
  const s = Math.ceil(T.left), tot = dur();
  $('#tt').textContent = pad(Math.floor(s/60)) + ':' + pad(s%60);
  $('#tlb').textContent = T.ph=='w' ? 'Concentración ' + ((T.n||0)%S.pn+1) + '/' + S.pn : T.lg ? 'Descanso largo' : 'Descanso';
  $('#tr').textContent = T.run ? '❚❚' : '▶';
  $('#tp').setAttribute('stroke-dasharray', `${clamp(T.left/tot,0,1)*100} 100`);
}

export function tReset() {
  if (V4ref[ctxVi4()].sw) { SW.run=0; SW.t=0; SW.laps=[]; $('#v4').classList.remove('done'); return swR(); }
  T.ph='w'; T.n=0; T.lg=0; T.run=0; T.left=dur();
  $('#v4').classList.remove('done');
  rT();
}

function finish() {
  T.run = 0; chime(); vibFn && vibFn();
  if (T.ph=='w') { T.n = (T.n||0)+1; T.lg = T.n % S.pn == 0; } else T.lg = 0;
  const v = $('#v4'); v.classList.add('done');
  setTimeout(() => v.classList.remove('done'), 8000);
  T.ph = T.ph=='w'?'b':'w'; T.left = dur();
  if (S.auto) { T.end = Date.now() + T.left*1e3; T.run = 1; }
  rT();
}

export function initTimerControls() {
  $('#tr').onclick = () => {
    if (V4ref[ctxVi4()].sw) {
      if (SW.run) { SW.t += Date.now()-SW.s; SW.run=0; } else { SW.s=Date.now(); SW.run=1; }
      return swR();
    }
    if (T.run) { T.left = Math.max(0, (T.end - Date.now())/1e3); T.run = 0; }
    else { T.end = Date.now() + T.left*1e3; T.run = 1; $('#v4').classList.remove('done'); }
    rT();
  };
  $('#tz').onclick = tReset;
  $('#tk').onclick = () => {
    if (V4ref[ctxVi4()].sw) { if (SW.run||SW.t) SW.laps.unshift(swNow()); return swR(); }
    T.ph = T.ph=='w'?'b':'w'; T.run=0; T.left=dur();
    $('#v4').classList.remove('done');
    rT();
  };
  $$('.adj button').forEach(b => b.onclick = () => {
    const x = V4ref[2];
    x.w = clamp(x.w + +b.dataset.a, 1, 180);
    x.b = Math.max(1, Math.round(x.w/5));
    if (!T.run) T.left = dur();
    rT();
  });
  setInterval(() => {
    if (T.run) {
      T.left = Math.max(0, (T.end - Date.now())/1e3);
      if (T.left <= 0) finish();
      else rT();
    }
  }, 200);
  setInterval(() => { if (SW.run) swR(); }, 50);
}