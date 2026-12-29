import { $, $$, E } from './utils.js';
import { LS } from './storage.js';

/* ===== Configuración ===== */
const GOVEE_BASE = 'https://openapi.api.govee.com';
const DEFAULT_PROXY = 'https://standby.soportecccom.workers.dev/?url=';

let apiKey = LS.g('govee_api_key', '');
let proxyUrl = LS.g('govee_proxy', DEFAULT_PROXY);
let devices = [];
let activeDevice = null;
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

/* ===== Peticiones a Govee ===== */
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
    throw new Error('Límite alcanzado. Espera ' + retry + 's');
  }
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (data.code && data.code !== 200) throw new Error(data.message || 'Error Govee');
  return data;
}

async function fetchDevices() {
  const data = await goveeFetch('/router/api/v1/user/devices');
  devices = data.data || [];
  if (!activeDevice && devices.length) {
    const saved = LS.g('govee_device', null);
    activeDevice = (saved && devices.find(d => d.device === saved.device)) || devices[0];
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
      payload: { sku: activeDevice.sku, device: activeDevice.device, capability }
    }
  });
}

function hasCap(type, instance) {
  return (activeDevice && activeDevice.capabilities || []).some(c => c.type === type && c.instance === instance);
}

/* ===== Color: conversiones ===== */
function hslToRgb(h, s, l) {
  let r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < .5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function rgbToInt(r, g, b) {
  return (r << 16) + (g << 8) + b;
}

function tempToColor(k) {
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
  return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
}

function parseRgb(str) {
  const m = str.match(/\d+/g);
  return m ? m.map(Number) : [255, 255, 255];
}

/* ===== Enviar color / temperatura ===== */
async function sendColor(rgb) {
  if (!hasCap('devices.capabilities.color_setting', 'colorRgb')) return;
  try {
    await control({ type: 'devices.capabilities.color_setting', instance: 'colorRgb', value: rgb });
  } catch (e) { toast(e.message); }
}

async function sendColorTemp(k) {
  if (!hasCap('devices.capabilities.color_setting', 'colorTemperatureK')) return;
  try {
    await control({ type: 'devices.capabilities.color_setting', instance: 'colorTemperatureK', value: Math.round(k) });
  } catch (e) { toast(e.message); }
}

/* ===== Construir vista Govee ===== */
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

      <div class="gv-power-row">
        <button id="gvPower" class="gv-power">○ Apagado</button>
      </div>

      <div class="gv-wheel-container">
        <div class="gv-wheel-label">Color RGB</div>
        <canvas id="gvColorWheel" class="gv-canvas" width="240" height="240"></canvas>
        <div class="gv-wheel-preview" id="gvColorPreview"></div>
      </div>

      <div class="gv-wheel-container">
        <div class="gv-wheel-label">Blancos</div>
        <canvas id="gvWhiteWheel" class="gv-canvas" width="240" height="240"></canvas>
        <div class="gv-white-preview" id="gvWhitePreview"></div>
      </div>

      <div class="gv-bright-row">
        <div class="gv-wheel-label">Brillo</div>
        <input type="range" id="gvBright" min="1" max="100" value="50" class="gv-bright-slider">
        <span id="gvBrightVal" class="gv-bright-val">50</span>
      </div>

      <div class="gv-colors" id="gvColors">
        <button data-rgb="16711680" style="--c:#ff0000" class="gv-color-btn" title="Rojo"></button>
        <button data-rgb="16744448" style="--c:#ff8000" class="gv-color-btn" title="Naranja"></button>
        <button data-rgb="16776960" style="--c:#ffff00" class="gv-color-btn" title="Amarillo"></button>
        <button data-rgb="65280"    style="--c:#00ff00" class="gv-color-btn" title="Verde"></button>
        <button data-rgb="255"      style="--c:#0000ff" class="gv-color-btn" title="Azul"></button>
        <button data-rgb="10494192" style="--c:#a020f0" class="gv-color-btn" title="Violeta"></button>
        <button data-warm="1"       style="--c:#ffcc99" class="gv-color-btn gv-warm" title="Blanco cálido">Cálido</button>
        <button id="gvCustomColor" class="gv-color-btn gv-custom" title="Color personalizado">+</button>
      </div>
    </div>
  `;

  const sel = $('#gvDevSel');
  sel.onchange = () => {
    activeDevice = devices[+sel.value];
    LS.s('govee_device', { sku: activeDevice.sku, device: activeDevice.device });
    updateDeviceUI();
  };

  $('#gvPower').onclick = async () => {
    if (!online || !activeDevice) return;
    const btn = $('#gvPower');
    const next = btn.dataset.on === '1' ? 0 : 1;
    btn.dataset.on = String(next);
    btn.textContent = next ? '● Encendido' : '○ Apagado';
    btn.classList.toggle('on', !!next);
    try {
      await control({ type: 'devices.capabilities.on_off', instance: 'powerSwitch', value: next });
    } catch (e) {
      btn.dataset.on = String(next ? 0 : 1);
      btn.textContent = next ? '○ Apagado' : '● Encendido';
      toast(e.message);
    }
  };

  initColorWheel();
  initWhiteWheel();

  const bright = $('#gvBright');
  const sendBright = debounce(v => {
    control({ type: 'devices.capabilities.range', instance: 'brightness', value: +v }).catch(e => toast(e.message));
  }, 400);
  bright.oninput = () => {
    $('#gvBrightVal').textContent = bright.value;
    sendBright(bright.value);
  };

  $$('.gv-color-btn', v).forEach(b => {
    if (b.id === 'gvCustomColor') return;
    b.onclick = () => {
      if (b.dataset.warm) {
        sendColorTemp(2700);
        $('#gvWhitePreview').style.background = tempToColor(2700);
      } else {
        const rgb = +b.dataset.rgb;
        sendColor(rgb);
        const r = (rgb >> 16) & 255, g = (rgb >> 8) & 255, b2 = rgb & 255;
        $('#gvColorPreview').style.background = 'rgb(' + r + ',' + g + ',' + b2 + ')';
      }
    };
  });

  $('#gvCustomColor').onclick = () => openCustomColorModal();
  createCustomColorModal();
}

/* ===== Rueda de color RGB ===== */
let colorWheelHue = 0;
let colorWheelSat = 1;

function initColorWheel() {
  const canvas = $('#gvColorWheel');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const cx = w / 2, cy = h / 2;
  const radius = Math.min(cx, cy) - 10;

  function drawWheel() {
    ctx.clearRect(0, 0, w, h);
    for (let angle = 0; angle < 360; angle++) {
      const start = (angle - 0.5) * Math.PI / 180;
      const end = (angle + 0.5) * Math.PI / 180;
      const hue = angle / 360;
      const rgb = hslToRgb(hue, 1, 0.5);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      ctx.fill();
    }
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.3)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  drawWheel();

  let dragging = false;
  const sendColorDebounced = debounce(rgb => sendColor(rgb), 400);

  function handlePointer(e) {
    const rect = canvas.getBoundingClientRect();
    const cxScale = rect.width / w;
    const cyScale = rect.height / h;
    const px = (e.clientX !== undefined ? e.clientX : e.touches[0].clientX) - rect.left;
    const py = (e.clientY !== undefined ? e.clientY : e.touches[0].clientY) - rect.top;
    const dx = px / cxScale - cx;
    const dy = py / cyScale - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = radius;
    if (dist > maxDist) return;

    let angle = Math.atan2(dy, dx) * 180 / Math.PI;
    if (angle < 0) angle += 360;
    colorWheelHue = angle / 360;
    colorWheelSat = Math.min(1, dist / maxDist);

    const rgb = hslToRgb(colorWheelHue, colorWheelSat, 0.5);
    $('#gvColorPreview').style.background = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
    sendColorDebounced(rgbToInt(rgb[0], rgb[1], rgb[2]));
  }

  canvas.addEventListener('pointerdown', e => { dragging = true; handlePointer(e); });
  canvas.addEventListener('pointermove', e => { if (dragging) handlePointer(e); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });
}

/* ===== Rueda de blancos ===== */
let whiteWheelTemp = 4000;

function initWhiteWheel() {
  const canvas = $('#gvWhiteWheel');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const cx = w / 2, cy = h / 2;
  const radius = Math.min(cx, cy) - 10;

  function drawWheel() {
    ctx.clearRect(0, 0, w, h);
    for (let angle = 0; angle < 360; angle++) {
      const start = (angle - 0.5) * Math.PI / 180;
      const end = (angle + 0.5) * Math.PI / 180;
      const t = angle / 360;
      const kelvin = 2000 + t * 7000;
      const rgb = parseRgb(tempToColor(kelvin));
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      ctx.fill();
    }
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  drawWheel();

  let dragging = false;
  const sendWhiteDebounced = debounce(k => sendColorTemp(k), 400);

  function handlePointer(e) {
    const rect = canvas.getBoundingClientRect();
    const cxScale = rect.width / w;
    const cyScale = rect.height / h;
    const px = (e.clientX !== undefined ? e.clientX : e.touches[0].clientX) - rect.left;
    const py = (e.clientY !== undefined ? e.clientY : e.touches[0].clientY) - rect.top;
    const dx = px / cxScale - cx;
    const dy = py / cyScale - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > radius) return;

    let angle = Math.atan2(dy, dx) * 180 / Math.PI;
    if (angle < 0) angle += 360;
    whiteWheelTemp = 2000 + (angle / 360) * 7000;
    $('#gvWhitePreview').style.background = tempToColor(whiteWheelTemp);
    sendWhiteDebounced(whiteWheelTemp);
  }

  canvas.addEventListener('pointerdown', e => { dragging = true; handlePointer(e); });
  canvas.addEventListener('pointermove', e => { if (dragging) handlePointer(e); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });
}

/* ===== Modal de color personalizado ===== */
function createCustomColorModal() {
  if ($('#gvCustomModal')) return;
  const m = E('div');
  m.id = 'gvCustomModal';
  m.style.cssText = 'position:fixed;inset:0;z-index:96;background:rgba(0,0,0,.85);display:none;align-items:center;justify-content:center;padding:20px;';
  m.innerHTML = `
    <div style="background:#0e0e10;border:1px solid #2c2c2e;border-radius:18px;padding:20px;max-width:380px;width:100%;display:flex;flex-direction:column;gap:14px;color:#f2f2f7;font-family:system-ui,sans-serif;">
      <h3 style="font-size:16px;font-weight:600;margin:0;">Color personalizado</h3>
      <div style="display:flex;align-items:center;gap:10px;"><label style="width:20px;color:#8e8e93;">R</label><input id="gvR" type="range" min="0" max="255" value="255" style="flex:1;accent-color:#ff9f0a;"><span id="gvRV" style="width:40px;text-align:right;color:#8e8e93;">255</span></div>
      <div style="display:flex;align-items:center;gap:10px;"><label style="width:20px;color:#8e8e93;">G</label><input id="gvG" type="range" min="0" max="255" value="128" style="flex:1;accent-color:#ff9f0a;"><span id="gvGV" style="width:40px;text-align:right;color:#8e8e93;">128</span></div>
      <div style="display:flex;align-items:center;gap:10px;"><label style="width:20px;color:#8e8e93;">B</label><input id="gvB" type="range" min="0" max="255" value="0" style="flex:1;accent-color:#ff9f0a;"><span id="gvBV" style="width:40px;text-align:right;color:#8e8e93;">0</span></div>
      <div id="gvCustomPreview" style="height:40px;border-radius:10px;border:1px solid #2c2c2e;background:#ff8000;"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button id="gvCustomCancel" style="padding:8px 16px;border-radius:999px;border:1px solid #2c2c2e;background:#161618;color:#f2f2f7;font:inherit;font-size:13px;cursor:pointer;">Cancelar</button>
        <button id="gvCustomApply" style="padding:8px 16px;border-radius:999px;border:0;background:#ff9f0a;color:#000;font:inherit;font-size:13px;font-weight:600;cursor:pointer;">Aplicar</button>
      </div>
    </div>
  `;
  document.body.append(m);

  function updatePreview() {
    const r = +$('#gvR').value, g = +$('#gvG').value, b = +$('#gvB').value;
    $('#gvRV').textContent = r;
    $('#gvGV').textContent = g;
    $('#gvBV').textContent = b;
    $('#gvCustomPreview').style.background = 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  $('#gvR').oninput = updatePreview;
  $('#gvG').oninput = updatePreview;
  $('#gvB').oninput = updatePreview;
  updatePreview();

  $('#gvCustomCancel').onclick = () => { m.style.display = 'none'; };
  $('#gvCustomApply').onclick = () => {
    const r = +$('#gvR').value, g = +$('#gvG').value, b = +$('#gvB').value;
    sendColor(rgbToInt(r, g, b));
    $('#gvColorPreview').style.background = 'rgb(' + r + ',' + g + ',' + b + ')';
    m.style.display = 'none';
  };
}

function openCustomColorModal() {
  const m = $('#gvCustomModal');
  if (m) m.style.display = 'flex';
}

/* ===== Actualizar UI ===== */
function updateDeviceUI() {
  if (!activeDevice) return;
  $('#gvDevName').textContent = activeDevice.deviceName || activeDevice.sku;
  const sel = $('#gvDevSel');
  if (sel) {
    sel.innerHTML = devices.map((d, i) => '<option value="' + i + '">' + (d.deviceName || d.sku) + '</option>').join('');
    const idx = devices.findIndex(d => d.device === activeDevice.device);
    if (idx >= 0) sel.value = idx;
  }

  const hasRGB = hasCap('devices.capabilities.color_setting', 'colorRgb');
  const hasWhite = hasCap('devices.capabilities.color_setting', 'colorTemperatureK');
  const hasBright = hasCap('devices.capabilities.range', 'brightness');

  const cw = $('#gvColorWheel');
  const ww = $('#gvWhiteWheel');
  if (cw) cw.parentElement.style.display = hasRGB ? '' : 'none';
  if (ww) ww.parentElement.style.display = hasWhite ? '' : 'none';
  const br = $('#gvBright');
  if (br) br.disabled = !hasBright || !online;
  $$('.gv-color-btn').forEach(b => {
    if (b.id === 'gvCustomColor') return;
    b.disabled = !online || (b.dataset.warm ? !hasWhite : !hasRGB);
  });
  const pw = $('#gvPower');
  if (pw) pw.disabled = !online;
}

/* ===== Activación inicial ===== */
async function enableGovee() {
  if (!apiKey) { showKeyModal(); return; }
  try {
    await fetchDevices();
    if (!devices.length) { toast('No hay dispositivos Govee'); return; }
    goveeEnabled = true;
    LS.s('govee_enabled', 1);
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

/* ===== 10 toques ===== */
let tapCount = 0, tapStart = 0, tapTimer = null, downPos = null, moved = false;

function onPointerDown(e) {
  if (e.target.closest('button,input,select,textarea,#set,#gvModal,.gv-view')) return;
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
  if (now - tapStart > 3000) { tapStart = now; tapCount = 1; }
  else tapCount++;
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => { tapCount = 0; tapStart = 0; }, 3000);
  if (tapCount >= 10) {
    tapCount = 0; tapStart = 0; clearTimeout(tapTimer);
    enableGovee();
  }
}

/* ===== Init ===== */
export function initGovee() {
  if (!$('#v11')) {
    const v = E('section');
    v.className = 'view';
    v.id = 'v11';
    const stage = $('#stage');
    if (stage) stage.append(v);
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
        <p>Obtén tu clave gratis en la app Govee Home:<br><b>Perfil → Ajustes → Apply for API Key</b></p>
        <input id="gvKeyInput" type="password" placeholder="Pega tu Govee-API-Key">
        <div class="gv-modal-btns">
          <button id="gvKeyCancel">Cancelar</button>
          <button id="gvKeySave">Guardar</button>
        </div>
      </div>
    `;
    document.body.append(modal);
  }
  const saveBtn = $('#gvKeySave');
  if (saveBtn) saveBtn.onclick = saveKey;
  const cancelBtn = $('#gvKeyCancel');
  if (cancelBtn) cancelBtn.onclick = hideKeyModal;

  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);

  window.addEventListener('online', () => {
    online = true;
    updateDeviceUI();
    if (goveeEnabled) fetchDevices().then(updateDeviceUI).catch(() => {});
  });
  window.addEventListener('offline', () => {
    online = false;
    updateDeviceUI();
  });

  if (goveeEnabled) {
    buildPanel();
    setTimeout(() => updateDeviceUI(), 500);
  }
}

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