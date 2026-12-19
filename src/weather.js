import { $, R, wxText, wxGlyph } from './utils.js';
import { S, sS, ctx } from './state.js';
import { saveDual } from './storage.js';

let fxc = null;
let wst = 'load';
let lastFetch = 0;

let refreshTimer = null;

export function scheduleWeatherRefresh(onUpdate) {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
  const min = parseFloat(S.wrefresh);
  if (!min || min < 0) return; // "nunca" = -1 o 0
  const ms = min * 60 * 1000;
  const tick = () => {
    if (navigator.onLine && ctx.entered) {
      fetchWeather(onUpdate);
    }
    refreshTimer = setTimeout(tick, ms);
  };
  refreshTimer = setTimeout(tick, ms);
}
export function getW() { return ctx.W; }

export function rW(V2, vi) {
  const x = V2[vi[2]];
  const f = x.u == 'F' || S.u == 'F';
  const cv = n => Math.round(f ? n*9/5+32 : n) + '°';
  $('#v2').classList.toggle('mi', !!x.mi);
  $('#v2').classList.toggle('hrs', !!(x.hr || x.wk));
  const W = ctx.W;
  if (!W) {
    $('#wt').textContent = '--';
    $('#w1').textContent = wst=='err' ? 'Sin datos del tiempo' : 'Buscando ubicación…';
    $('#w2').textContent = wst=='err' ? 'Activa la ubicación y la conexión' : '';
    $('#w3').textContent = $('#w4').textContent = $('#w5').textContent = '';
    $('#hr').innerHTML = '';
    $('#fx').innerHTML = '';
    fxc = null;
    $('#wr').hidden = wst != 'err';
    return;
  }
  $('#wr').hidden = true;
  $('#wt').textContent = cv(W.t);
  $('#w1').textContent = wxText(W.c);
  $('#w2').textContent = `Máx ${cv(W.hi)}   Mín ${cv(W.lo)}`;
  $('#w3').textContent = `Sensación ${cv(W.fe)}   Humedad ${W.hu}%`;
  if (W.wi != null) {
    $('#w4').textContent = `Viento ${Math.round(W.wi)} km/h   Lluvia ${W.pp??0}%`;
    $('#w5').textContent = `Amanecer ${W.sr}   Anochecer ${W.ss}`;
    $('#hr').innerHTML = (x.wk ? (W.dd||[]) : (W.hr||[])).map(o => `
      <div><small>${o.h}${x.wk?'':'h'}</small><span>${wxGlyph(o.c)}</span><b>${cv(o.t)}</b>${o.l!=null?`<small>${cv(o.l)}</small>`:''}</div>`).join('');
  }
  if (fxc !== W.c) { fxc = W.c; $('#fx').innerHTML = fxh(W.c); }
}

function fxh(c) {
  let h = '', i;
  const cl = n => { for (i=0;i<n;i++) h += `<div class="cl" style="top:${R(4,60)}vh;width:${R(25,50)}vw;animation-duration:${R(40,80)}s;animation-delay:-${R(0,60)}s"></div>`; };
  if (c<2) h += '<div class="sun"></div>';
  else if (c<4) cl(5);
  else if (c==45||c==48) for (i=0;i<4;i++) h += `<div class="fg" style="top:${i*24}vh;animation-delay:-${i*3}s"></div>`;
  else if ((c>=71&&c<=77)||c==85||c==86) { cl(2); for (i=0;i<40;i++) h += `<i class="sn" style="left:${R(0,100)}vw;animation-duration:${R(5,10)}s;animation-delay:-${R(0,10)}s"></i>`; }
  else { cl(3); for (i=0;i<60;i++) h += `<i class="rd" style="left:${R(0,100)}vw;animation-duration:${R(.6,1.1)}s;animation-delay:-${R(0,1.1)}s"></i>`; if (c>=95) h += '<div class="fh"></div>'; }
  return h;
}

export async function fetchWeather(onUpdate) {
  if (Date.now() - lastFetch < 30*60*1000 && ctx.W) { onUpdate && onUpdate(); return; }
  if (!navigator.geolocation && S.gps) { wst='err'; onUpdate && onUpdate(); return; }
  try {
    if (!ctx.W) wst = 'load';
    if (!S.gps && S.city && S.cq !== S.city) {
      const q = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=' + encodeURIComponent(S.city))).json();
      if (q.results && q.results[0]) { S.lat = q.results[0].latitude; S.lon = q.results[0].longitude; S.cq = S.city; sS(); }
    }
    if (!S.gps && (S.lat === '' || S.lon === '')) throw 0;
    const p = S.gps ? await new Promise((a,b) => navigator.geolocation.getCurrentPosition(a,b,{timeout:15000,maximumAge:36e5})) : { coords:{ latitude:+S.lat, longitude:+S.lon } };
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&current=temperature_2m,weather_code,apparent_temperature,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,weather_code&hourly=temperature_2m,weather_code&forecast_hours=8&timezone=auto&forecast_days=6`);
    const j = await r.json();
    ctx.W = {
      t: j.current.temperature_2m, c: j.current.weather_code,
      fe: j.current.apparent_temperature, hu: j.current.relative_humidity_2m,
      hi: j.daily.temperature_2m_max[0], lo: j.daily.temperature_2m_min[0],
      wi: j.current.wind_speed_10m, pp: j.daily.precipitation_probability_max[0],
      sr: j.daily.sunrise[0].slice(11,16), ss: j.daily.sunset[0].slice(11,16),
      hr: j.hourly.time.map((t,i) => ({ h: t.slice(11,13), t: j.hourly.temperature_2m[i], c: j.hourly.weather_code[i] })),
      dd: j.daily.time.map((t,i) => ({ h: new Date(t+'T12:00').toLocaleDateString(S.loc,{weekday:'short'}), t: j.daily.temperature_2m_max[i], l: j.daily.temperature_2m_min[i], c: j.daily.weather_code[i] }))
    };
    saveDual('sb_w', ctx.W);
    wst = 'ok';
    lastFetch = Date.now();
  } catch(e) { if (!ctx.W) wst = 'err'; }
  onUpdate && onUpdate();
}
