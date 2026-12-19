import { $, E } from './utils.js';
import { LS } from './storage.js';

/* ===== Configuración ===== */
const GOVEE_BASE = 'https://openapi.api.govee.com';
const DEFAULT_PROXY = 'https://corsproxy.io/?url=';

let apiKey = LS.g('govee_api_key', '');
let proxyUrl = LS.g('govee_proxy', DEFAULT_PROXY);
let devices = [];
let online = navigator.onLine;
let panelOpen = false;
let tapCount = 0;
let tapTimer = null;

/* ===== Utilidades ===== */
function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function debounce(fn, ms = 400) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function setOnline(v) {
  online = v;
  document.querySelectorAll('.gv-ctl').forEach(el => {
    el.disabled = !online;
  });
  const av = $('#gvOffline');
  if (av) av.style.display = online ? 'none' : 'block';
}

/* ===== Peticiones a Govee (con proxy CORS) ===== */
async function goveeFetch(path, opts = {}) {
  if (!apiKey) throw new Error('Sin API Key');
  if (!online) throw new Error('Sin conexión');

  const target = GOVEE_BASE + path;
  const url = proxyUrl + encodeURIComponent(target);

  const res = await fetch(url, {
    method: opts.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Govee-API-Key': apiKey
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });

  if (res.status === 401) {
    apiKey = '';
    LS.s('govee_api_key', '');
    throw new Error('API Key inválida');
  }
  if (res.status === 429) {
    const retry = res.headers.get('Retry-After') || '60';
    throw new Error(`Límite alcanzado. Espera ${retry}s`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data = await res.json();
  if (data.code && data.code !== 200) throw new Error(data.message || 'Error Govee');
  return data;
}

/* ===== Endpoints ===== */
async function fetchDevices() {
  const data = await goveeFetch('/router/api/v1/user/devices');
  devices = data.data || [];
  return devices;
}

async function fetchState(sku, device) {
  return goveeFetch('/router/api/v1/device/state', {
    method: 'POST',
    body: { requestId: uuid(), payload: { sku, device } }
  });
}

async function controlDevice(sku, device, capability) {
  return goveeFetch('/router/api/v1/device/control', {
    method: 'POST',
    body: { requestId: uuid(), payload: { sku, device, capability } }
  });
}

/* ===== Capacidades ===== */
function hasCap(dev, type, instance) {
  return (dev.capabilities || []).some(c => c.type === type && c.instance === instance);
}

/* ===== Renderizado de tarjetas ===== */
function renderDevices() {
  const list = $('#gvList');
  if (!list) return;
  list.innerHTML = '';

  if (!devices.length) {
    list.innerHTML = '<div class="gv-empty">No hay dispositivos Wi-Fi en tu cuenta.</div>';
    return;
  }

  devices.forEach(dev => {
    const card = E('div', 'gv-card');
    const name = dev.deviceName || dev.sku || 'Dispositivo';
    card.innerHTML = `
      <div class="gv-head">
        <b>${name}</b>
        <span class="gv-sku">${dev.sku || ''}</span>
      </div>
      <div class="gv-body"></div>
    `;
    const body = card.querySelector('.gv-body');

    /* Encendido */
    if (hasCap(dev, 'devices.capabilities.on_off', 'powerSwitch')) {
      const row = E('div', 'gv-row');
      const label = E('span', '', 'Encendido');
      const toggle = E('button', 'gv-ctl gv-toggle', '○');
      toggle.dataset.on = '0';
      toggle.onclick = async () => {
        if (!online) return;
        const next = toggle.dataset.on === '1' ? 0 : 1;
        toggle.dataset.on = String(next);
        toggle.textContent = next ? '●' : '○';
        toggle.classList.toggle('on', !!next);
        try {
          await controlDevice(dev.sku, dev.device, {
            type: 'devices.capabilities.on_off',
            instance: 'powerSwitch',
            value: next
          });
        } catch (e) {
          toggle.dataset.on = String(next ? 0 : 1);
          toggle.textContent = next ? '○' : '●';
          toggle.classList.toggle('on', !next);
          toastGv(e.message);
        }
      };
      row.append(label, toggle);
      body.append(row);
    }

    /* Brillo */
    if (hasCap(dev, 'devices.capabilities.range', 'brightness')) {
      const row = E('div', 'gv-row');
      const label = E('span', '', 'Brillo');
      const range = document.createElement('input');
      range.type = 'range';
      range.min = 1; range.max = 100; range.value = 50;
      range.className = 'gv-ctl gv-range';
      const val = E('span', 'gv-val', '50');
      const send = debounce(async (v) => {
        try {
          await controlDevice(dev.sku, dev.device, {
            type: 'devices.capabilities.range',
            instance: 'brightness',
            value: +v
          });
        } catch (e) { toastGv(e.message); }
      }, 400);
      range.oninput = () => { val.textContent = range.value; send(range.value); };
      row.append(label, range, val);
      body.append(row);
    }

    /* Color RGB */
    if (hasCap(dev, 'devices.capabilities.color_setting', 'colorRgb')) {
      const row = E('div', 'gv-row');
      const label = E('span', '', 'Color');
      const color = document.createElement('input');
      color.type = 'color';
      color.value = '#ffffff';
      color.className = 'gv-ctl gv-color';
      const send = debounce(async (hex) => {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        const rgb = (r << 16) + (g << 8) + b;
        try {
          await controlDevice(dev.sku, dev.device, {
            type: 'devices.capabilities.color_setting',
            instance: 'colorRgb',
            value: rgb
          });
        } catch (e) { toastGv(e.message); }
      }, 400);
      color.oninput = () => send(color.value);
      row.append(label, color);
      body.append(row);
    }

    list.append(card);
  });
}

function toastGv(msg) {
  const t = $('#gvToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastGv.t);
  toastGv.t = setTimeout(() => t.classList.remove('on'), 2200);
}

/* ===== Modal de API Key ===== */
function showKeyModal() {
  const m = $('#gvModal');
  if (!m) return;
  m.classList.add('open');
  const inp = $('#gvKeyInput');
  if (inp) inp.value = apiKey;
}

function hideKeyModal() {
  const m = $('#gvModal');
  if (m) m.classList.remove('open');
}

function saveKey() {
  const inp = $('#gvKeyInput');
  if (!inp) return;
  const v = inp.value.trim();
  if (!v) { toastGv('Introduce una clave'); return; }
  apiKey = v;
  LS.s('govee_api_key', v);
  hideKeyModal();
  loadPanel();
}

/* ===== Panel principal ===== */
async function loadPanel() {
  if (!apiKey) { showKeyModal(); return; }
  try {
    await fetchDevices();
    renderDevices();
  } catch (e) {
    toastGv(e.message);
    if (e.message === 'API Key inválida') showKeyModal();
  }
}

function openPanel() {
  panelOpen = true;
  const p = $('#gvPanel');
  if (p) p.classList.add('open');
  if (apiKey) loadPanel();
  else showKeyModal();
}

function closePanel() {
  panelOpen = false;
  const p = $('#gvPanel');
  if (p) p.classList.remove('open');
}

/* ===== Activación con 10 toques ===== */
function registerTap() {
  tapCount++;
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => { tapCount = 0; }, 1200);
  if (tapCount >= 10) {
    tapCount = 0;
    openPanel();
  }
}

/* ===== Inicialización ===== */
export function initGovee() {
  /* Crear DOM del panel si no existe */
  if (!$('#gvPanel')) {
    const panel = E('div');
    panel.id = 'gvPanel';
    panel.innerHTML = `
      <div class="gv-header">
        <span>Luces Govee</span>
        <div class="gv-header-btns">
          <button id="gvKeyBtn" title="Cambiar API Key">🔑</button>
          <button id="gvClose" title="Cerrar">✕</button>
        </div>
      </div>
      <div id="gvOffline" style="display:none">Sin conexión — controles deshabilitados</div>
      <div id="gvList"></div>
      <div id="gvToast"></div>
    `;
    document.body.append(panel);
  }

  /* Modal de API Key */
  if (!$('#gvModal')) {
    const modal = E('div');
    modal.id = 'gvModal';
    modal.innerHTML = `
      <div class="gv-modal-box">
        <h3>API Key de Govee</h3>
        <p>Obtén tu clave gratis en la app Govee Home:<br>
        <b>Perfil → Ajustes → Apply for API Key</b></p>
        <input id="gvKeyInput" type="password" placeholder="Pega tu Govee-API-Key">
        <div class="gv-modal-btns">
          <button id="gvKeyCancel">Cancelar</button>
          <button id="gvKeySave">Guardar</button>
        </div>
      </div>
    `;
    document.body.append(modal);
  }

  /* Eventos */
  $('#gvClose').onclick = closePanel;
  $('#gvKeyBtn').onclick = () => showKeyModal();
  $('#gvKeySave').onclick = saveKey;
  $('#gvKeyCancel').onclick = hideKeyModal;

  /* 10 toques en la pantalla (zona superior izquierda para no chocar con gestos) */
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button,input,select,textarea,#set,#gvPanel,#gvModal')) return;
    registerTap();
  });

  /* Online / offline */
  window.addEventListener('online', () => { setOnline(true); if (panelOpen) loadPanel(); });
  window.addEventListener('offline', () => setOnline(false));
  setOnline(navigator.onLine);

  /* Si ya hay clave, no hacer nada hasta que se abra el panel */
}

export function getGoveeDevices() { return devices; }
