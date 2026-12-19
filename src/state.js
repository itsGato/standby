import { LS, saveDual } from './storage.js';

export const D = {
  h12:0, zero:0, sec:1, blink:1, loc:'es', fd:1, wn:0, df:'long',
  acOn:0, ac:'#ff9f0a', fgOn:0, fg:'#f2f2f7', ff:'r', fw:200, k:1, glow:0,
  nc:'#ff2a2a', bar:1, ftb:1, dts:1, idle:4, rot:0, bi:4, bs:60,
  edge:1, inv:0, n1:22, n0:7, lx:5, ch:'bell', st:0, auto:0,
  al:'07:00', alon:0, u:'C', gps:1, lat:'', lon:'',
  tz:'America/New_York,Europe/London,Asia/Tokyo,Australia/Sydney',
  evn:'', evd:'', note:'Hola ✨', pm:'none', rnd:0, ps:0, bg:'#000000',
  ls:0, th:'none', mini:0, nd:0, sw:50, lp:1, dt:'dim', vib:1, pn:4, plb:20, snz:9,
  hch:0, city:'', cq:'',
  hv0:0, hv1:0, hv2:0, hv3:0, hv4:0, hv5:0, hv6:0, hv7:0, hv8:0, hv9:0, hv10:0
};
export const D = {
  /* ...lo que ya tengas... */
  wrefresh: 10,
};
export let S = Object.assign({}, D, LS.g('sb_set', {}));
let _sT = null;
export const sS = () => {
  clearTimeout(_sT);
  _sT = setTimeout(() => saveDual('sb_set', S), 500);
};
export const sSNow = () => {
  clearTimeout(_sT);
  saveDual('sb_set', S);
};
/* Estado compartido entre módulos */
export const ctx = {
  vw: 0,
  vi: [],
  entered: false,
  W: null,          // clima
  night: 0,         // 0|1
  ns: 'auto',       // modo noche
  dim: 0,
  tasks: [],
  alarms: []
};

export function initVariants(VAR) {
  ctx.vi = VAR.map(() => 0);
  const sd = LS.g('sb_s', null);
  if (sd) {
    ctx.vw = Math.min(VAR.length-1, Math.max(0, sd.v|0));
    sd.i.forEach((x,k) => { if (VAR[k]) ctx.vi[k] = Math.min(VAR[k].length-1, Math.max(0, x|0)); });
  }
}
