import { $, pad } from './utils.js';
import { S, ctx } from './state.js';
import { fh, hm } from './clocks.js';
import { wxText, FA_DAY, FA_NIGHT } from './utils.js';

export function rBigClock(d) {
  $('#bcTime').textContent = fh(d) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  $('#bcDate').textContent = d.toLocaleDateString(S.loc, { weekday:'long', day:'numeric', month:'long', year:'numeric' }).replace(/^\w/, c => c.toUpperCase());
  const h = d.getHours();
  const isNight = h < 6 || h >= 20;
  let icon = 'fa-sun', wxT = '—';
  if (ctx.W) {
    const map = isNight ? FA_NIGHT : FA_DAY;
    icon = map[ctx.W.c] || (isNight ? 'fa-moon' : 'fa-sun');
    const f = S.u == 'F';
    const t = Math.round(f ? ctx.W.t*9/5+32 : ctx.W.t);
    wxT = `${t}° ${wxText(ctx.W.c)}`;
  }
  $('#bcIcon').className = 'fa-solid ' + icon;
  $('#bcWx').textContent = wxT;
}