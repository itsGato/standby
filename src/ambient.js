import { $, TAU } from './utils.js';
import { ctx } from './state.js';

let amT = null, amStart = 0;

export function amInit() {
  const m = +$('#v8').dataset.m;
  if (amT) { cancelAnimationFrame(amT); amT = null; }
  $('#bc').style.transform = 'scale(.45)';
  $('#bl').textContent = '';
  const phrases = ['Respira profundo.','Todo llega a su tiempo.','Un paso a la vez.','Elige la calma.','Estás aquí y ahora.','La constancia vence al talento.','Hoy es un buen día.','Menos es más.','Sé amable contigo.','Descansa cuando lo necesites.'];
  const d = new Date();
  $('#qt').textContent = phrases[(d.getFullYear()*367 + d.getMonth()*31 + d.getDate()) % phrases.length];
  if (m == 2 || m == 3) {
    const cycle = m == 2 ? [4,7,8] : [4,4,4,4];
    const labels = m == 2 ? ['Inhala','Mantén','Exhala'] : ['Inhala','Mantén','Exhala','Mantén'];
    const total = cycle.reduce((a,b)=>a+b,0);
    amStart = performance.now();
    const step = t => {
      const el = ((t - amStart)/1000) % total;
      let acc = 0, idx = 0, ph = 0;
      for (let i=0;i<cycle.length;i++) { if (el < acc + cycle[i]) { idx = i; ph = (el - acc)/cycle[i]; break; } acc += cycle[i]; }
      const scale = m == 2 ? (idx==0 ? .45 + ph*.55 : idx==1 ? 1 : 1 - ph*.55) : (idx==0 ? .45 + ph*.55 : idx==1 ? 1 : idx==2 ? 1 - ph*.55 : .45);
      $('#bc').style.transform = `scale(${scale})`;
      $('#bl').textContent = labels[idx] + ' ' + Math.ceil(cycle[idx] - ph*cycle[idx]) + 's';
      amT = requestAnimationFrame(step);
    };
    amT = requestAnimationFrame(step);
  }
}

export function rAmb() { /* maneja estrellas en loop global */ }

export function starsLoop() {
  if (ctx.vw != 8 || ctx.vi[8] != 1) { requestAnimationFrame(starsLoop); return; }
  const c = $('#cv');
  if (!c.width) { c.width = innerWidth; c.height = innerHeight; }
  const x = c.getContext('2d');
  x.clearRect(0,0,c.width,c.height);
  for (let i=0;i<120;i++) {
    const px = Math.abs((Math.sin(i*12.9898)*43758.5453)%1);
    const py = Math.abs((Math.sin(i*78.233)*43758.5453)%1);
    const b = .3 + .7*Math.abs(Math.sin(Date.now()/1000 + i));
    x.fillStyle = `rgba(255,255,255,${b*.8})`;
    x.beginPath();
    x.arc(px*c.width, py*c.height, 1 + (i%3)*.4, 0, TAU);
    x.fill();
  }
  requestAnimationFrame(starsLoop);
}