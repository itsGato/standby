import { $, $$, E, pad } from './utils.js';
import { S } from './state.js';
import { LS, saveDual } from './storage.js';
import { chime } from './audio.js';

let alarms = LS.g('sb_alarms', []);
let alarmFired = {};

export function rAl(V9, vi) {
  const list = $('#als');
  list.innerHTML = '';
  if (!alarms.length) {
    list.innerHTML = '<div class="ar"><div>Sin alarmas. Añade una abajo.</div></div>';
  } else {
    alarms.forEach((a, i) => {
      const row = E('div', 'ar' + (a.on ? '' : ' off'));
      const b = E('b', '', a.t);
      const div = E('div', '', (a.lb || 'Alarma') + (a.days && a.days.length ? ' · ' + a.days.map(x => 'DLMXJVS'[x]).join('') : ' · una vez'));
      const tgl = E('button', 'tgl' + (a.on ? ' on' : ''));
      tgl.onclick = () => { a.on = a.on ? 0 : 1; saveDual('sb_alarms', alarms); rAl(V9, vi); };
      const del = E('button', '', '✕');
      del.onclick = () => { alarms.splice(i,1); saveDual('sb_alarms', alarms); rAl(V9, vi); };
      row.append(b, div, tgl, del);
      list.append(row);
    });
  }
  const aln = $('#aln');
  const next = alarms.filter(a => a.on).sort((a,b) => a.t.localeCompare(b.t))[0];
  aln.innerHTML = next ? `<b>${next.t}</b><span>${next.lb || 'Próxima alarma'}</span>` : '<b>--:--</b><span>Sin alarmas activas</span>';
  const dys = $('#ad');
  if (dys && !dys.dataset.init) {
    dys.dataset.init = '1';
    'DLMXJVS'.split('').forEach((d, i) => {
      const btn = E('button', '', d);
      btn.dataset.i = i;
      btn.onclick = () => btn.classList.toggle('on');
      dys.append(btn);
    });
  }
}

export function initAlarmsControls(getVi9) {
  $('#aa').onclick = () => {
    const t = $('#at').value;
    const lb = $('#ax').value.trim();
    const days = $$('#ad button.on').map(b => +b.dataset.i);
    alarms.push({ t, lb, days, on:1 });
    saveDual('sb_alarms', alarms);
    $('#ax').value = '';
    rAl(...getVi9());
  };
  setInterval(() => {
    const d = new Date();
    const hhmm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    alarms.forEach((a, i) => {
      if (!a.on) return;
      if (a.t !== hhmm) return;
      if (a.days && a.days.length && !a.days.includes(d.getDay())) return;
      const key = hhmm + '|' + i + '|' + d.toDateString();
      if (alarmFired[key]) return;
      alarmFired[key] = 1;
      $('#alt').textContent = hhmm;
      $('#alarm').classList.add('on');
      chime();
      try { if (S.vib && navigator.vibrate) navigator.vibrate([250,120,250]); } catch(e){}
    });
  }, 1000);
  $('#alarm').onclick = () => { $('#alarm').classList.remove('on'); };
  $('#snz').onclick = (e) => {
    e.stopPropagation();
    $('#alarm').classList.remove('on');
    const d = new Date(Date.now() + (+S.snz)*60*1000);
    alarms.push({ t: pad(d.getHours()) + ':' + pad(d.getMinutes()), lb:'Posponer', days:[], on:1 });
    saveDual('sb_alarms', alarms);
    rAl(...getVi9());
  };
}