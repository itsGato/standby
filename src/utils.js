export const $ = (s, r=document) => r.querySelector(s);
export const $$ = (s, r=document) => [...r.querySelectorAll(s)];
export const pad = n => String(n).padStart(2, '0');
export const TAU = Math.PI * 2;
export const R = (a,b) => a + Math.random() * (b - a);
export const clamp = (v,a,b) => Math.min(b, Math.max(a, v));
export const E = (t,c,x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export const rot = (g,a) => g.setAttribute('transform', `rotate(${a})`);
export const sc = d => d.getSeconds() + d.getMilliseconds()/1e3;
export const tmn = t => +t.slice(0,2)*60 + +t.slice(3,5);

export const iso = d => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const n = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - n);
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(),0,1))/864e5 + 1)/7);
};

export const wxText = c => c==0?'Despejado':c<3?'Poco nuboso':c==3?'Nublado':c<50?'Niebla':c<60?'Llovizna':c<70?'Lluvia':c<80?'Nieve':c<90?'Chubascos':'Tormenta';
export const wxGlyph = c => c<2?'☀':c<4?'☁':c<50?'≋':c<70?'☂':c<80?'❄':c<90?'☂':'⚡';

export const FA_DAY = {
  0:'fa-sun',1:'fa-cloud-sun',2:'fa-cloud-sun',3:'fa-cloud',
  45:'fa-smog',48:'fa-smog',51:'fa-cloud-rain',53:'fa-cloud-rain',55:'fa-cloud-rain',
  61:'fa-cloud-rain',63:'fa-cloud-rain',65:'fa-cloud-showers-heavy',
  71:'fa-snowflake',73:'fa-snowflake',75:'fa-snowflake',77:'fa-snowflake',
  80:'fa-cloud-showers-heavy',81:'fa-cloud-showers-heavy',82:'fa-cloud-showers-heavy',
  85:'fa-snowflake',86:'fa-snowflake',95:'fa-bolt',96:'fa-bolt',99:'fa-bolt'
};
export const FA_NIGHT = { ...FA_DAY, 0:'fa-moon', 1:'fa-cloud-moon', 2:'fa-cloud-moon' };