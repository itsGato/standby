import { $, $$ } from './utils.js';
import { S } from './state.js';

const CH = { bell:[880,1174.7,1568], beep:[1000,1000,1000], arp:[523.3,659.3,784,1046.5] };
let AC, mg, snd='off', srcs=[], dropT, dropB;

export function initAudio() {
  if (AC) { if (AC.state=='suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext||window.webkitAudioContext)(); mg = AC.createGain(); mg.gain.value = +$('#vol').value; mg.connect(AC.destination); } catch(e){}
}

export function suspendAudio() { if (AC && AC.state === 'running') AC.suspend().catch(()=>{}); }
export function resumeAudio() { if (AC && AC.state === 'suspended') AC.resume().catch(()=>{}); }

function noise(k, sec) {
  const n = Math.floor(AC.sampleRate * sec), b = AC.createBuffer(1, n, AC.sampleRate), o = b.getChannelData(0);
  let l=0, b0=0, b1=0, b2=0;
  for (let i=0;i<n;i++) {
    const w = Math.random()*2-1;
    if (k=='brown') { l = (l + .02*w)/1.02; o[i] = l*3.5; }
    else if (k=='pink') { b0=.99765*b0+w*.099; b1=.963*b1+w*.2965; b2=.57*b2+w*1.0526; o[i]=(b0+b1+b2+w*.1848)*.2; }
    else o[i] = w;
  }
  return b;
}
function stopSnd() { srcs.forEach(s => { try { s.stop(); } catch(e){} }); srcs=[]; clearTimeout(dropT); }
function drops() {
  if (snd != 'rain' || !AC) return;
  const o = AC.createBufferSource(); o.buffer = dropB;
  const f = AC.createBiquadFilter(); f.type='bandpass'; f.frequency.value = 1500 + Math.random()*4000; f.Q.value = 2;
  const g = AC.createGain(), t = AC.currentTime;
  g.gain.setValueAtTime(.05 + Math.random()*.2, t);
  g.gain.exponentialRampToValueAtTime(.001, t+.05);
  o.connect(f); f.connect(g); g.connect(mg); o.start(t);
  dropT = setTimeout(drops, 40 + Math.random()*180);
}
function crack() {
  if (snd != 'fire' || !AC) return;
  const o = AC.createBufferSource(); o.buffer = dropB;
  const f = AC.createBiquadFilter(); f.type='highpass'; f.frequency.value = 1800 + Math.random()*2400;
  const g = AC.createGain(), t = AC.currentTime;
  g.gain.setValueAtTime(.1 + Math.random()*.6, t);
  g.gain.exponentialRampToValueAtTime(.001, t+.04);
  o.connect(f); f.connect(g); g.connect(mg); o.start(t);
  dropT = setTimeout(crack, 60 + Math.random()*840);
}
export function playSnd(k) {
  snd = k; stopSnd();
  if (k=='off') return;
  initAudio(); if (!AC) return;
  const s = AC.createBufferSource();
  s.buffer = noise(['brown','ocean','fan','fire'].includes(k)?'brown':k=='pink'?'pink':'white', 3);
  s.loop = true;
  const g = AC.createGain();
  g.gain.value = { white:.28, brown:.8, rain:.4, pink:.5, ocean:.7, wind:.4, fan:.7, fire:.5 }[k];
  let n = s;
  if (k=='rain') {
    const hp = AC.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=900;
    const lp = AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=7000;
    s.connect(hp); hp.connect(lp); n = lp;
    dropB = noise('white', .06); drops();
  }
  const lfo = (fr, am, t) => { const l = AC.createOscillator(), a = AC.createGain(); l.frequency.value = fr; a.gain.value = am; l.connect(a); a.connect(t); l.start(); srcs.push(l); };
  if (k=='ocean') { g.gain.value=.5; lfo(.11,.45,g.gain); }
  if (k=='wind') { const bp = AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=520; bp.Q.value=.9; s.connect(bp); n = bp; lfo(.07,300,bp.frequency); lfo(.19,.2,g.gain); }
  if (k=='fan') { const lp = AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=650; s.connect(lp); n = lp; }
  if (k=='fire') { const lp = AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=900; s.connect(lp); n = lp; dropB = noise('white', .05); crack(); }
  n.connect(g); g.connect(mg); s.start(); srcs.push(s);
}
export function chime() {
  initAudio(); if (!AC) return;
  (CH[S.ch]||CH.bell).forEach((f,i) => {
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i*.28;
    o.type = S.ch=='beep'?'square':'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(.35, t+.02);
    g.gain.exponentialRampToValueAtTime(.0001, t+1.1);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+1.2);
  });
}
export function initAudioControls() {
  $('#bs').onclick = () => $('#ap').classList.toggle('open');
  $$('#ap [data-n]').forEach(b => b.onclick = () => {
    $$('#ap [data-n]').forEach(x => x.classList.toggle('on', x == b));
    playSnd(b.dataset.n);
  });
  $('#vol').oninput = e => { if (mg) mg.gain.value = +e.target.value; };
}