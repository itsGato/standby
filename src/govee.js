import { $, $$, E } from './utils.js';
import { LS, saveDual } from './storage.js';

/* ===== Configuración ===== */
const GOVEE_BASE = 'https://openapi.api.govee.com';
const DEFAULT_PROXY = 'https://standby.soportecccom.workers.dev/?url=';

let apiKey = LS.g('govee_api_key', '');
let proxyUrl = LS.g('govee_proxy', DEFAULT_PROXY);
let devices = [];
let activeDevice = null;    // { sku, device, deviceName }
let online = navigator.onLine;
let goveeEnabled = !!LS.g('govee_enabled', 0);

/* ===== Utilidades ===== */
function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
function debounce(fn, ms = 400) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
function toast(msg) {
  const t = $('#gvToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}

/* ===== Peticiones ===== */
async function goveeFetch(path, opts = {}) {
  if (!apiKey) throw new Error('Sin API Key');
  if (!online) throw new Error('Sin conexión');
  const target = GOVEE_BASE + path;
  const url = proxyUrl + encodeURIComponent(target);
  const res = await fetch(url, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', 'Govee-API-Key': apiKey },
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

async function fetchDevices() {
  const data = await goveeFetch('/router/api/v1/user/devices');
  devices = data.data || [];
  if (!activeDevice && devices.length) {
    const saved = LS.g('govee_device', null);
    activeDevice = saved && devices.find(d => d.device === saved.device) || devices[0];
    if (activeDevice) LS.s('govee_device', { sku: activeDevice.sku, device: activeDevice.device });
  }
  return devices;
}

async function control(capability) {
  if (!activeDevice) throw new Error('Sin dispositivo');
  return goveeFetch('/router/api/v1/device/control', {
    method: 'POST',
    body: {
      requestId: uuid(),
      payload: {
        sku: activeDevice.sku,
        device: activeDevice.device,
        capability
      }
    }
  });
}

function hasCap(type, instance) {
  return (activeDevice?.capabilities || []).some(c => c.type === type && c.instance === instance);
}

/* ===== Panel como vista de reloj ===== */
let panelBuilt = false;

function buildPanel() {
  if (panelBuilt) return;
  panelBuilt = true;

  const v = $('#v11');
  if (!v) return;

  v.innerHTML = `
    <div class="gv-view">
      <div class="gv-top">
        <div class="gv-device-name" id="gvDevName">—</div>
        <select id="gvDevSel" class="gv-dev-sel"></select>
      </div>

      <div class="gv-controls">
        <div class="gv-wheel-wrap">
          <div class="gv-wheel-label">Color RGB</div>
          <input type="range" id="gvHue" min="0" max="360" value="0" class="gv-wheel gv-hue">
          <div class="gv-wheel-preview" id="gvHuePreview"></div>
        </div>

        <div class="gv-wheel-wrap">
          <div class="gv-wheel-label">Blancos</div>
          <input type="range" id="gvWhite" min="2000" max="6500" value="4000" class="gv-wheel gv-white">
          <div class="gv-wheel-preview" id="gvWhitePreview"></div>
        </div>

        <div class="gv-wheel-wrap">
          <div class="gv-wheel-label">Brillo</div>
          <input type="range" id="gvBright" min="1" max="100" value="50" class="gv-wheel gv-bright">
          <div class="gv-wheel-preview" id="gvBrightPreview"></div>
        </div>
      </div>

      <div class="gv-colors" id="gvColors">
        <button data-rgb="16711680" style="--c:#ff0000" class="gv-color-btn" title="Rojo"></button>
        <button data-rgb="16744448" style="--c:#ff8000" class="gv-color-btn" title="Naranja"></button>
        <button data-rgb="16776960" style="--c:#ffff00" class="gv-color-btn" title="Amarillo"></button>
        <button data-rgb="65280"    style="--c:#00ff00" class="gv-color-btn" title="Verde"></button>
        <button data-rgb="255"      style="--c:#0000ff" class="gv-color-btn" title="Azul"></button>
        <button data-rgb="10494192" style="--c:#a020f0" class="gv-color-btn" title="Violeta"></button>
        <button data-warm="1"       style="--c:#ffcc99" class="gv-color-btn gv-warm" title="Blanco cálido">Cálido</button>
      </div>
    </div>
  `;

  /* Selector de dispositivo */
  const sel = $('#gvDevSel');
  sel.onchange = () => {
    const idx = +sel.value;
    activeDevice = devices[idx];
    LS.s('govee_device', { sku: activeDevice.sku, device: activeDevice.device });
    updateDeviceUI();
  };

  /* Rueda RGB */
  const hue = $('#gvHue');
  const sendRGB = debounce(v => {
    const [r, g, b] = hslToRgb(v / 360, 1, .5);
    sendColor((r << 16) + (g << 8) + b);
  }, 400);
  hue.oninput = () => {
    const [r, g, b] = hslToRgb(hue.value / 360, 1, .5);
    $('#gvHuePreview').style.background = `rgb(${r},${g},${b})`;
    sendRGB(hue.value);
  };

  /* Rueda de blancos */
  const white = $('#gvWhite');
  const sendWhite = debounce(v => {
    sendColorTemp(+v);
  }, 400);
  white.oninput = () => {
    $('#gvWhitePreview').style.background = tempToColor(white.value);
    sendWhite(white.value);
  };

  /* Rueda de brillo */
  const bright = $('#gvBright');
  const sendBright = debounce(v => {
    control({
      type: 'devices.capabilities.range',
      instance: 'brightness',
      value: +v
    }).catch(e => toast(e.message));
  }, 400);
  bright.oninput = () => {
    $('#gvBrightPreview').style.width = bright.value + '%';
    sendBright(bright.value);
  };

  /* Botones de color */
  $$('.gv-color-btn', v).forEach(b => {
    b.onclick = () => {
      if (b.dataset.warm) {
        sendColorTemp(2700);
        white.value = 2700;
        $('#gvWhitePreview').style.background = tempToColor(2700);
      } else {
        const rgb = +b.dataset.rgb;
        control({
          type: 'devices.capabilities.color_setting',
          instance: 'colorRgb',
          value: rgb
        }).catch(e => toast(e.message));
        /* Sincronizar el color picker con el botón pulsado */
        const r = (rgb >> 16) & 255, g = (rgb >> 8) & 255, b2 = rgb & 255;
        const h = rgbToHue(r, g, b2);
        hue.value = h;
        $('#gvHuePreview').style.background = `rgb(${r},${g},${b2})`;
      }
    };
  });
}

function hslToRgb(h, s, l) {
  let r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < .5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function rgbToHue(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0;
  if (max !== min) {
    const d = max - min;
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return Math.round(h * 360);
}

function tempToColor(k) {
  /* Kelvin a RGB aproximado */
  const t = k / 100;
  let r, g, b;
  if (t <= 66) {
    r = 255;
    g = Math.max(0, Math.min(255, 99.4708025861 * Math.log(t) - 161.1195681661));
    b = t <= 19 ? 0 : Math.max(0, Math.min(255, 138.5177312231 * Math.log(t - 10) - 305.0447927307));
  } else {
    r = Math.max(0, Math.min(255, 329.698727446 * Math.pow(t - 60, -0.1332047592)));
    g = Math.max(0, Math.min(255, 288.1221695283 * Math.pow(t - 60, -0.0755148492)));
    b = 255;
  }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

async function sendColor(rgb) {
  if (!hasCap('devices.capabilities.color_setting', 'colorRgb')) return;
  try {
    await control({
      type: 'devices.capabilities.color_setting',
      instance: 'colorRgb',
      value: rgb
    });
  } catch (e) { toast(e.message); }
}

async function sendColorTemp(k) {
  if (!hasCap('devices.capabilities.color_setting', 'colorTemperatureK')) return;
  try {
    await control({
      type: 'devices.capabilities.color_setting',
      instance: 'colorTemperatureK',
      value: +k
    });
  } catch (e) { toast(e.message); }
}

function updateDeviceUI() {
  if (!activeDevice) return;
  $('#gvDevName').textContent = activeDevice.deviceName || activeDevice.sku;
  const sel = $('#gvDevSel');
  sel.innerHTML = devices.map((d, i) => `<option value="${i}">${d.deviceName || d.sku}</option>`).join('');
  const idx = devices.findIndex(d => d.device === activeDevice.device);
  if (idx >= 0) sel.value = idx;

  /* Habilitar/deshabilitar controles según capacidades */
  const hasRGB = hasCap('devices.capabilities.color_setting', 'colorRgb');
  const hasWhite = hasCap('devices.capabilities.color_setting', 'colorTemperatureK');
  const hasBright = hasCap('devices.capabilities.range', 'brightness');
  $('#gvHue').disabled = !hasRGB || !online;
  $('#gvWhite').disabled = !hasWhite || !online;
  $('#gvBright').disabled = !hasBright || !online;
  $$('.gv-color-btn').forEach(b => b.disabled = !online || (b.dataset.warm ? !hasWhite : !hasRGB));
}

/* ===== Activación inicial ===== */
async function enableGovee() {
  if (!apiKey) {
    showKeyModal();
    return;
  }
  try {
    await fetchDevices();
    if (!devices.length) {
      toast('No hay dispositivos Govee en tu cuenta');
      return;
    }
    goveeEnabled = true;
    LS.s('govee_enabled', 1);
    /* Notificar a main para que añada la vista */
    window.dispatchEvent(new CustomEvent('govee-enabled'));
    toast('Govee activado');
  } catch (e) {
    toast(e.message);
    if (e.message === 'API Key inválida') showKeyModal();
  }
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
async function saveKey() {
  const inp = $('#gvKeyInput');
  if (!inp) return;
  const v = inp.value.trim();
  if (!v) { toast('Introduce una clave'); return; }
  apiKey = v;
  LS.s('govee_api_key', v);
  hideKeyModal();
  await enableGovee();
}

/* ===== 10 toques en <=3s sin deslizar ===== */
let tapCount = 0;
let tapStartTime = 0;
let tapTimer = null;
let downPos = null;
let moved = false;

function onPointerDown(e) {
  if (e.target.closest('button,input,select,textarea,#set,#gvPanel,#gvModal,.gv-view')) return;
  downPos = { x: e.clientX, y: e.clientY };
  moved = false;
}

function onPointerMove(e) {
  if (!downPos) return;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 12) {
    moved = true;
    tapCount = 0;
    clearTimeout(tapTimer);
  }
}

function onPointerUp(e) {
  if (!downPos) return;
  const now = Date.now();

  if (moved) { downPos = null; moved = false; return; }
  downPos = null;

  if (now - tapStartTime > 3000) {
    tapStartTime = now;
    tapCount = 1;
  } else {
    tapCount++;
  }
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => { tapCount = 0; tapStartTime = 0; }, 3000);

  if (tapCount >= 10) {
    tapCount = 0;
    tapStartTime = 0;
    clearTimeout(tapTimer);
    enableGovee();
  }
}

/* ===== Inicialización ===== */
export function initGovee() {
  /* Crear panel si no existe */
  if (!$('#v11')) {
    const v = E('section');
    v.className = 'view';
    v.id = 'v11';
    $('#stage').append(v);
  }
  if (!$('#gvToast')) {
    const t = E('div');
    t.id = 'gvToast';
    document.body.append(t);
  }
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

  $('#gvKeySave').onclick = saveKey;
  $('#gvKeyCancel').onclick = hideKeyModal;

  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);

  window.addEventListener('online', () => {
    online = true;
    updateDeviceUI();
    if (goveeEnabled) fetchDevices().then(updateDeviceUI).catch(() => {});
  });
  window.addEventListener('offline', () => { online = false; updateDeviceUI(); });

  /* Si Govee ya está activado, preparar el panel */
  if (goveeEnabled) {
    buildPanel();
    setTimeout(() => { updateDeviceUI(); }, 500);
  }
}

/* ===== API pública para main.js ===== */
export function isGoveeEnabled() { return goveeEnabled; }
export function buildGoveePanel() { buildPanel(); }
export function activateGoveeView() {
  if (!goveeEnabled) return;
  buildPanel();
  fetchDevices().then(updateDeviceUI).catch(e => {
    toast(e.message);
    if (e.message === 'API Key inválida') showKeyModal();
  });
}

window.addEventListener('govee-enabled', () => {
  buildPanel();
  fetchDevices().then(updateDeviceUI).catch(e => toast(e.message));
});
