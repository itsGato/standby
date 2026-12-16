import { $, $$, R } from './utils.js';
import { S } from './state.js';
import { idbOpen, idbGet } from './storage.js';

export const P = { urls:[], i:-1, f:0, t:null, cfg:{ s:8, kb:1 } };
const imgs = $$('#v3 img');

export function nextPhoto() {
  if (!P.urls.length) return;
  P.i = S.rnd && P.urls.length > 1 ? Math.floor(Math.random()*P.urls.length) : (P.i + 1) % P.urls.length;
  P.f = 1 - P.f;
  const a = imgs[P.f], o = imgs[1-P.f];
  a.classList.remove('kb');
  a.src = P.urls[P.i];
  a.style.transformOrigin = `${R(20,80)}% ${R(20,80)}%`;
  void a.offsetWidth;
  a.classList.add('on');
  if (P.cfg.kb) a.classList.add('kb');
  o.classList.remove('on');
}

export function sched(getVw) {
  clearTimeout(P.t);
  P.t = setTimeout(() => { if (getVw() == 3) nextPhoto(); sched(getVw); }, (+S.ps || P.cfg.s) * 1000);
}

export function handleFiles(files) {
  if (!files.length) return;
  P.urls.forEach(u => URL.revokeObjectURL(u));
  P.urls = [...files].map(f => URL.createObjectURL(f));
  P.i = -1;
  $('#pe').style.display = 'none';
  nextPhoto();
  pSave(files);
}

async function pClear() {
  try { const db = await idbOpen(); await new Promise(rs => { const tx = db.transaction('kv','readwrite'); tx.objectStore('kv').delete('photos'); tx.oncomplete = tx.onerror = rs; }); } catch(e){}
}

async function pSave(files) {
  try {
    await pClear();
    const db = await idbOpen();
    const arr = await Promise.all([...files].map(f => new Promise(rs => {
      const rd = new FileReader();
      rd.onload = () => rs({ n: f.name || String(Date.now()), t: f.type || 'image/jpeg', d: rd.result });
      rd.onerror = () => rs(null);
      rd.readAsDataURL(f);
    })));
    const clean = arr.filter(Boolean);
    const tx = db.transaction('kv','readwrite');
    tx.objectStore('kv').put({ key:'photos', val:clean, ts:Date.now() });
  } catch(e){}
}

export async function pLoad() {
  try {
    const rows = await idbGet('photos');
    if (!rows || !rows.length) return;
    P.urls.forEach(u => URL.revokeObjectURL(u));
    P.urls = [];
    rows.forEach(r => {
      try {
        const b = atob(String(r.d).split(',')[1] || '');
        const a = new Uint8Array(b.length);
        for (let i=0;i<b.length;i++) a[i] = b.charCodeAt(i);
        P.urls.push(URL.createObjectURL(new Blob([a], { type:r.t })));
      } catch(e){}
    });
    if (P.urls.length) { P.i = -1; $('#pe').style.display = 'none'; nextPhoto(); }
  } catch(e){}
}