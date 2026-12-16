import { $, E, TAU } from './utils.js';
import { S } from './state.js';

export function rInfo(d, vi) {
  const v = vi[7], e = $('#inf');
  e.innerHTML = '';
  if (v == 0) {
    const s0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dy = (d - s0)/864e5;
    const wd = (((d.getDay()-S.fd+7)%7) + dy)/7;
    const dm = new Date(d.getFullYear(), d.getMonth()+1, 0).getDate();
    const yl = d.getFullYear()%4 ? 365 : 366;
    const yr = ((s0 - new Date(d.getFullYear(),0,1))/864e5 + dy)/yl;
    e.className = 'inf r';
    e.innerHTML = [['Día',dy],['Semana',wd],['Mes',(d.getDate()-1+dy)/dm],['Año',yr]].map(([l,p],i) => `
      <div>
        <svg viewBox="-50 -50 100 100">
          <circle r="42" fill="none" stroke="#1c1c1e" stroke-width="8"/>
          <circle r="42" fill="none" stroke="${['#ff453a','#ff9f0a','#30d158','#64d2ff'][i]}" stroke-width="8" stroke-linecap="round" pathLength="100" stroke-dasharray="${p*100} 100" transform="rotate(-90)"/>
          <text text-anchor="middle" y="7" font-size="20" font-weight="300" fill="currentColor">${Math.floor(p*100)}%</text>
        </svg>
        <span>${l}</span>
      </div>`).join('');
  } else if (v == 1) {
    e.className = 'inf c';
    if (!S.evd) e.append(E('div','nt2','Configura un evento en Ajustes'));
    else {
      const n = Math.ceil((new Date(S.evd+'T00:00') - d)/864e5);
      e.append(E('div','cdn',Math.abs(n)), E('div','cdl',(n>=0?(n==1?'día para ':'días para '):'días desde ') + (S.evn||'tu evento')));
    }
  } else if (v == 2) {
    e.className = 'inf n';
    const t = E('div','nt2',S.note);
    t.style.fontSize = `min(${Math.min(18, Math.max(4, 70/Math.sqrt(S.note.length+1)))}vh,9vw)`;
    e.append(t);
  } else {
    const p = (((d/864e5 + 2440587.5 - 2451545)/29.530588853) % 1 + 1) % 1;
    const ph = Math.floor(p*8) % 8;
    const names = ['Luna nueva','Creciente fina','Cuarto creciente','Gibosa creciente','Luna llena','Gibosa menguante','Cuarto menguante','Creciente menguante'];
    e.className = 'inf m';
    e.innerHTML = `<div>
      <svg viewBox="-100 -100 200 200">
        <circle r="80" fill="#1c1c1e"/>
        <path d="M 0 -80 A 80 80 0 1 ${p<.5?1:0} 0 80 A ${80*Math.cos(TAU*p)} 80 0 1 ${p<.5?0:1} 0 -80" fill="var(--fg)"/>
      </svg>
      <div><b>${names[ph]}</b><span>${Math.round(p*100)}% iluminada</span></div>
    </div>`;
  }
}