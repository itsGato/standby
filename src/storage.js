export const LS = {
  g: (k,d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
  s: (k,v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};

let DB = null;
export function idbOpen() {
  return new Promise((res, rej) => {
    if (DB) return res(DB);
    try {
      const q = indexedDB.open('standby_db', 1);
      q.onupgradeneeded = () => {
        if (!q.result.objectStoreNames.contains('kv')) q.result.createObjectStore('kv', { keyPath:'key' });
      };
      q.onsuccess = () => { DB = q.result; res(DB); };
      q.onerror = () => rej(q.error);
    } catch(e) { rej(e); }
  });
}

export async function idbSet(key, val) {
  try {
    const db = await idbOpen();
    const tx = db.transaction('kv','readwrite');
    tx.objectStore('kv').put({ key, val, ts: Date.now() });
  } catch(e){}
}

export async function idbGet(key) {
  try {
    const db = await idbOpen();
    return new Promise(res => {
      const r = db.transaction('kv').objectStore('kv').get(key);
      r.onsuccess = () => res(r.result ? r.result.val : null);
      r.onerror = () => res(null);
    });
  } catch(e){ return null; }
}

export function saveDual(key, val) { LS.s(key, val); idbSet(key, val); }

export async function loadDual(key, def) {
  const v = LS.g(key, null);
  if (v !== null) return v;
  const v2 = await idbGet(key);
  if (v2 !== null) { LS.s(key, v2); return v2; }
  return def;
}

export function requestPersistentStorage() {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
}