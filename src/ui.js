import { $, $$, clamp } from './utils.js';
import { S, ctx, saveDual, sS } from './state.js';
import { LS } from './storage.js';

export let g = null, lpT = null, lastTap = 0, idleT = null, rotT = null;

export function makeUi({ go, chv, nxV, dbl, setDim, saveDim, getDim }) {
  function wakeUI() {
    document.body.classList.remove('idle');
    clearTimeout(idleT); clearTimeout(rotT);
    if (S.idle > 0) idleT = setTimeout(() => { document.body.classList.add('idle'); $('#ap').classList.remove('open'); }, S.idle*1000);
    if (S.rot > 0 && ctx.entered) {
      const f = () => { if (!$('#set').classList.contains('open')) go(nxV(1), 1); rotT = setTimeout(f, S.rot*1000); };
      rotT = setTimeout(f, S.rot*1000);
    }
  }

  addEventListener('pointerdown', e => {
    wakeUI();
    if (!ctx.entered || e.target.closest('button,input,label,select,textarea,.tasks,#als,#ap,#set,#alarm')) { g = null; return; }
    const ed = Math.max(48, innerWidth*.09);
    g = { x:e.clientX, y:e.clientY, edge: S.edge && (e.clientX < ed || e.clientX > innerWidth-ed), m:null, d0:getDim() };
    clearTimeout(lpT);
    if (S.lp) lpT = setTimeout(() => { if (g && !g.m) { g = null; $('#set').classList.add('open'); } }, 700);
  });
  addEventListener('pointermove', e => {
    if (!g) return;
    wakeUI();
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.m) {
      if (Math.hypot(dx,dy) < 10) return;
      g.m = g.edge && Math.abs(dy) > Math.abs(dx) ? 'dim' : 'nav';
      clearTimeout(lpT);
    }
    if (g.m == 'dim') { setDim(g.d0 + dy/(innerHeight*.8)*.85); }
  });
  addEventListener('pointerup', e => {
    clearTimeout(lpT);
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y, th = +S.sw, iv = S.inv ? -1 : 1;
    if (g.m == 'dim') saveDim();
    else if (g.m == 'nav') {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > th) go(nxV((dx<0?1:-1)*iv), 1);
      else if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > th) chv((dy<0?1:-1)*iv);
    } else {
      const n = Date.now();
      if (n - lastTap < 320) { lastTap = 0; dbl(); } else lastTap = n;
    }
    g = null;
  });
  addEventListener('pointercancel', () => { g = null; });
  addEventListener('keydown', e => {
    wakeUI();
    if (e.target.tagName == 'INPUT') return;
    if (e.key == 'ArrowRight') go(nxV(1), 1);
    if (e.key == 'ArrowLeft') go(nxV(-1), 1);
    if (e.key == 'ArrowUp') chv(1);
    if (e.key == 'ArrowDown') chv(-1);
  });

  return { wakeUI };
}