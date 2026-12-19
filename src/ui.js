import { $, clamp } from './utils.js';
import { S, ctx } from './state.js';
import { saveDual } from './storage.js';

export let g = null, lpT = null, lastTap = 0, idleT = null, rotT = null;

/* Bloquea gestos globales cuando hay un overlay abierto */
function inOverlay(target) {
  return !!target.closest('#set,#ap,#gvModal,#gvPanel,#alarm');
}

export function makeUi({ go, chv, nxV, dbl, setDim, saveDim, getDim }) {
  function wakeUI() {
    document.body.classList.remove('idle');
    clearTimeout(idleT);
    clearTimeout(rotT);
    if (S.idle > 0) {
      idleT = setTimeout(() => {
        document.body.classList.add('idle');
        $('#ap').classList.remove('open');
      }, S.idle * 1000);
    }
    if (S.rot > 0 && ctx.entered) {
      const f = () => {
        if (!$('#set').classList.contains('open')) go(nxV(1), 1);
        rotT = setTimeout(f, S.rot * 1000);
      };
      rotT = setTimeout(f, S.rot * 1000);
    }
  }

  addEventListener('pointerdown', e => {
    if (inOverlay(e.target)) { g = null; return; }
    wakeUI();
    if (!ctx.entered || e.target.closest('button,input,label,select,textarea,.tasks,#als,#ap,#set,#alarm')) {
      g = null;
      return;
    }
    const ed = Math.max(48, innerWidth * .09);
    g = {
      x: e.clientX,
      y: e.clientY,
      edge: S.edge && (e.clientX < ed || e.clientX > innerWidth - ed),
      m: null,
      d0: getDim()
    };
    clearTimeout(lpT);
    if (S.lp) {
      lpT = setTimeout(() => {
        if (g && !g.m) {
          g = null;
          $('#set').classList.add('open');
        }
      }, 700);
    }
  });

  addEventListener('pointermove', e => {
    if (!g) return;
    wakeUI();
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.m) {
      if (Math.hypot(dx, dy) < 10) return;
      g.m = g.edge && Math.abs(dy) > Math.abs(dx) ? 'dim' : 'nav';
      clearTimeout(lpT);
    }
    if (g.m == 'dim') {
      setDim(g.d0 + dy / (innerHeight * .8) * .85);
    }
  });

  addEventListener('pointerup', e => {
    clearTimeout(lpT);
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    const th = +S.sw;
    const iv = S.inv ? -1 : 1;

    if (g.m == 'dim') {
      saveDim();
    } else if (g.m == 'nav') {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > th) {
        go(nxV((dx < 0 ? 1 : -1) * iv), 1);
      } else if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > th) {
        chv((dy < 0 ? 1 : -1) * iv);
      }
    } else {
      const n = Date.now();
      if (n - lastTap < 320) {
        lastTap = 0;
        dbl();
      } else {
        lastTap = n;
      }
    }
    g = null;
  });

  addEventListener('pointercancel', () => { g = null; });

  addEventListener('keydown', e => {
    wakeUI();
    if (e.target.tagName == 'INPUT' || e.target.tagName == 'TEXTAREA') return;
    if (e.key == 'ArrowRight') go(nxV(1), 1);
    if (e.key == 'ArrowLeft') go(nxV(-1), 1);
    if (e.key == 'ArrowUp') chv(1);
    if (e.key == 'ArrowDown') chv(-1);
  });

  return { wakeUI };
}

export function showUpdateToast(onAccept) {
  const t = document.getElementById('updateToast');
  if (t) return;
  const el = document.createElement('div');
  el.id = 'updateToast';
  el.innerHTML = `
    <span>Nueva versión disponible</span>
    <button id="updateNow">Actualizar</button>
    <button id="updateLater" aria-label="Cerrar">✕</button>
  `;
  el.style.cssText = `
    position: fixed; left: 50%; top: max(16px, env(safe-area-inset-top));
    transform: translateX(-50%); z-index: 70;
    background: #1c1c1e; border: 1px solid #2c2c2e;
    border-radius: 999px; padding: 10px 14px 10px 18px;
    display: flex; align-items: center; gap: 10px;
    font-family: system-ui, sans-serif; font-size: 13px; color: #f2f2f7;
    box-shadow: 0 8px 30px rgba(0,0,0,.6);
    animation: cbIn .35s ease-out;
  `;
  el.querySelector('#updateNow').onclick = () => { el.remove(); onAccept(); };
  el.querySelector('#updateLater').onclick = () => el.remove();
  el.querySelector('#updateNow').style.cssText =
    'background:#ff9f0a;color:#000;border:0;border-radius:999px;padding:6px 14px;font:inherit;font-weight:600;cursor:pointer';
  el.querySelector('#updateLater').style.cssText =
    'background:#2c2c2e;color:#f2f2f7;border:0;border-radius:50%;width:26px;height:26px;padding:0;font:inherit;cursor:pointer';
  document.body.append(el);
}
