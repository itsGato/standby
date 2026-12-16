import { $, E } from './utils.js';
import { S } from './state.js';

export function rWorld(d, V6, vi) {
  const v = V6[vi[6]], w = $('#wl'), L = S.loc;
  const z = S.tz.split(',').map(a => a.trim()).filter(Boolean).slice(0, v.c=='g2'?2:4);
  const lc = d.toLocaleDateString('en-CA');
  w.className = 'wl ' + v.c;
  w.innerHTML = '';
  z.forEach(tz => {
    const r = E('div', 'wi');
    try {
      const t = d.toLocaleTimeString(L, { timeZone:tz, hour:'2-digit', minute:'2-digit', hour12:!!S.h12 });
      const df = Math.round((Date.parse(d.toLocaleDateString('en-CA',{timeZone:tz})) - Date.parse(lc))/864e5);
      r.append(E('b', '', tz.split('/').pop().replace(/_/g,' ')), E('small', '', df>0?'mañana':df<0?'ayer':'hoy'), E('i', '', t));
    } catch(e) { r.append(E('b','',tz), E('i','','--')); }
    w.append(r);
  });
  if (!z.length) w.append(E('div', 'nt2', 'Añade zonas horarias en Ajustes'));
}