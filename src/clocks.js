import { $, $$, pad, TAU, clamp, rot, sc, tmn } from './utils.js';
import { S } from './state.js';

let tk = '';
for (let i=0;i<60;i++) {
  const M = i%5==0;
  tk += `<line y1="-93" y2="${M?-80:-88}" stroke="${M?'currentColor':'#48484a'}" stroke-width="${M?2.8:1}" stroke-linecap="round" transform="rotate(${i*6})"/>`;
}
const HW = ['doce','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once'];
const MW = {0:'en punto',5:'y cinco',10:'y diez',15:'y cuarto',20:'y veinte',25:'y veinticinco',30:'y media',35:'menos veinticinco',40:'menos veinte',45:'menos cuarto',50:'menos diez',55:'menos cinco'};
const SGM = {0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
const SGR = {a:[4,0,16,4],b:[20,4,4,16],c:[20,24,4,16],d:[4,40,16,4],e:[0,24,4,16],f:[0,4,4,16],g:[4,20,16,4]};
const sgD = x => `<g transform="translate(${x} 0)">${Object.entries(SGR).map(([k,v])=>`<rect data-s="${k}" x="${v[0]}" y="${v[1]}" width="${v[2]}" height="${v[3]}" rx="2"/>`).join('')}</g>`;

export function fh(d) { const h = d.getHours(); return S.h12 ? (S.zero ? pad(h%12||12) : String(h%12||12)) : pad(h); }
export function fhp(d) { return pad(S.h12 ? (d.getHours()%12||12) : d.getHours()); }
export function hm(d) { return fh(d) + ':' + pad(d.getMinutes()); }

export function mkClock(el, getW) {
  el.innerHTML = `
    <div class="face dg"><div class="big"><span></span><b>:</b><span></span></div><div class="sc"></div></div>
    <div class="face an"><svg viewBox="-100 -100 200 200" style="color:var(--fg)">${tk}
      <g class="h"><line y1="8" y2="-50" stroke="currentColor" stroke-width="5.2" stroke-linecap="round"/></g>
      <g class="m"><line y1="10" y2="-76" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></g>
      <g class="s"><line y1="22" y2="-84" stroke="var(--ac)" stroke-width="1.6" stroke-linecap="round"/><circle r="4.5" fill="var(--ac)"/></g>
      <circle r="1.8" fill="#000"/></svg></div>
    <div class="face fl">${'<div class="cd"><div class="h t"><span>0</span></div><div class="h b"><span>0</span></div><div class="h t fp"><span></span></div><div class="h b fb"><span></span></div></div>'.repeat(4)}</div>
    <div class="face dt"><div class="dtn"></div><div class="dtc"><div class="dtw"></div><div class="dtm"></div><div class="dth"></div></div></div>
    <div class="face pg"><div class="dth"></div><div class="pgc"><div class="pgh"></div><div class="dtn"></div><div class="dtw"></div></div></div>
    <div class="face bn">${[2,9,5,9,5,9].map((mv,c)=>`<div class="bc${c==1||c==3?' g':''}">`+[8,4,2,1].map(b=>`<i data-b="${b}"${b>mv?' style="visibility:hidden"':''}></i>`).join('')+'</div>').join('')}</div>
    <div class="face fw"><div class="w"><small></small><b></b><em></em></div></div>
    <div class="face fr"><svg viewBox="-100 -100 200 200" style="color:var(--fg)">${[88,67,46].map((r,i)=>`<circle r="${r}" fill="none" stroke="#1c1c1e" stroke-width="15"/><circle class="r" r="${r}" fill="none" stroke="${['#ff453a','#30d158','#64d2ff'][i]}" stroke-width="15" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90)"/>`).join('')}<text text-anchor="middle" y="8" font-size="23" font-weight="300" fill="currentColor"></text></svg></div>
    <div class="face fo"><svg viewBox="-100 -100 200 200" style="color:var(--fg)">${[40,64,88].map(r=>`<circle r="${r}" fill="none" stroke="#2a2a2d" stroke-width="1"/>`).join('')}<circle class="o" r="6.5" fill="currentColor"/><circle class="o" r="5" fill="var(--ac)"/><circle class="o" r="3.6" fill="#8e8e93"/><text text-anchor="middle" y="6" font-size="18" font-weight="200" fill="currentColor"></text></svg></div>
    <div class="face fs"><svg viewBox="-4 -4 146 52" fill="currentColor" style="color:var(--ac)">${[0,32,82,114].map(sgD).join('')}<rect x="64" y="12" width="4" height="4"/><rect x="64" y="28" width="4" height="4"/></svg></div>
    <div class="face fk"><div class="st"><b></b><i></i></div><s></s></div>
    <div class="face fa"><svg viewBox="-110 -100 220 150">
      <path d="M-90 0A90 90 0 0 1 90 0" fill="none" stroke="#1c1c1e" stroke-width="4" stroke-linecap="round"/>
      <path class="pr" d="M-90 0A90 90 0 0 1 90 0" fill="none" stroke="var(--ac)" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/>
      <line x1="-106" x2="106" stroke="#2c2c2e"/><circle class="sun" r="8" fill="var(--ac)"/>
      <text class="a" x="-90" y="14" text-anchor="middle" font-size="7" fill="#8e8e93"></text>
      <text class="b" x="90" y="14" text-anchor="middle" font-size="7" fill="#8e8e93"></text>
      <text class="t" y="36" text-anchor="middle" font-size="32" font-weight="200" fill="var(--fg)"></text></svg></div>
    <div class="face mn"><div class="mn-time"></div><div class="mn-date"></div></div>
    <div class="face ab"><div class="ab-glow"></div><div class="ab-time"></div></div>
    <div class="face gm"><div class="gm-frame"></div><div class="gm-time"></div><div class="gm-label">SYSTEM TIME</div></div>`;

  const [a, b] = $$('.big span', el);
  const sec = $('.sc', el);
  const gh = $('.an .h', el), gm = $('.an .m', el), gs = $('.an .s', el);
  const cols = $$('.bc', el);
  const cds = $$('.cd', el).map(c => ({ ts:$('.t span',c), bs:$('.b span',c), fp:$('.fp',c), fb:$('.fb',c), v:null }));
  const ww = [$('.fw small',el), $('.fw b',el), $('.fw em',el)];
  const rr = $$('.fr .r', el), rt = $('.fr text', el);
  const oo = $$('.fo .o', el), ot = $('.fo text', el);
  const sgr = $$('.fs g', el).map(g => $$('rect', g));
  const fk = [$('.fk b',el), $('.fk i',el), $('.fk s',el)];
  const fp = $('.fa .pr',el), fsn = $('.fa .sun',el), ft = $('.fa .t',el), fa = $('.fa .a',el), fb = $('.fa .b',el);
  const mnTime = $('.mn-time', el), mnDate = $('.mn-date', el);
  const abTime = $('.ab-time', el);
  const gmTime = $('.gm-time', el);

  const o = {
    f: 'dg',
    set(f) { o.f = f; $$('.face', el).forEach(x => x.classList.toggle('on', x.classList.contains(f))); },
    up(d) {
      if (o.f == 'dg') {
        a.textContent = fh(d);
        b.textContent = pad(d.getMinutes());
        sec.textContent = (S.sec ? pad(d.getSeconds()) : '') + (S.h12 ? (S.sec ? ' ' : '') + (d.getHours()<12?'AM':'PM') : '');
      } else if (o.f == 'dt' || o.f == 'pg') {
        const L = S.loc;
        const f = (c,v) => $$('.' + c, el).forEach(e => { e.textContent = v; });
        f('dtn', d.getDate());
        f('dtw', d.toLocaleDateString(L, { weekday:'long' }));
        f('dtm', d.toLocaleDateString(L, { month:'long', year:'numeric' }));
        f('pgh', d.toLocaleDateString(L, { month:'long' }));
        f('dth', hm(d) + (S.sec ? ':'+pad(d.getSeconds()) : ''));
      } else if (o.f == 'an') {
        const s = sc(d);
        rot(gh, (d.getHours()%12 + d.getMinutes()/60)*30);
        rot(gm, (d.getMinutes() + s/60)*6);
        rot(gs, s*6);
      } else if (o.f == 'fl') {
        const s = fhp(d) + pad(d.getMinutes());
        cds.forEach((c,i) => {
          if (c.v === s[i]) return;
          const old = c.v; c.v = s[i];
          if (old === null) { c.ts.textContent = c.bs.textContent = s[i]; return; }
          $('span', c.fp).textContent = old;
          $('span', c.fb).textContent = s[i];
          c.ts.textContent = s[i];
          c.fp.animate([{opacity:1,transform:'rotateX(0)'},{opacity:1,transform:'rotateX(-90deg)'}], {duration:260,easing:'ease-in'});
          c.fb.animate([{opacity:1,transform:'rotateX(90deg)'},{opacity:1,transform:'rotateX(0)'}], {duration:260,delay:260,easing:'ease-out',fill:'backwards'}).onfinish = () => { c.bs.textContent = s[i]; };
        });
      } else if (o.f == 'bn') {
        const s = pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
        cols.forEach((c,i) => $$('i', c).forEach(e => e.classList.toggle('l', !!(+s[i] & +e.dataset.b))));
      } else if (o.f == 'fw') {
        const m = Math.floor(d.getMinutes()/5)*5;
        const h = (d.getHours() + (m>=35?1:0)) % 12;
        ww[0].textContent = h==1?'Es la':'Son las';
        ww[1].textContent = HW[h];
        ww[2].textContent = MW[m];
      } else if (o.f == 'fr') {
        const s = sc(d), m = d.getMinutes();
        [(d.getHours()%12+m/60)/12, (m+s/60)/60, s/60].forEach((v,i) => rr[i].setAttribute('stroke-dasharray', `${Math.max(v*100,.01)} 100`));
        rt.textContent = hm(d);
      } else if (o.f == 'fo') {
        const s = sc(d), m = d.getMinutes()+s/60;
        [(d.getHours()%12+m/60)/12, m/60, s/60].forEach((f,i) => { const r=[40,64,88][i]; oo[i].setAttribute('cx', r*Math.sin(TAU*f)); oo[i].setAttribute('cy', -r*Math.cos(TAU*f)); });
        ot.textContent = hm(d);
      } else if (o.f == 'fs') {
        const s = fhp(d) + pad(d.getMinutes());
        sgr.forEach((rs,i) => rs.forEach(r => { r.style.opacity = SGM[s[i]].includes(r.dataset.s) ? 1 : .09; }));
      } else if (o.f == 'fk') {
        fk[0].textContent = fhp(d); fk[1].textContent = pad(d.getMinutes());
        fk[2].textContent = S.sec ? pad(d.getSeconds()) : '';
      } else if (o.f == 'fa') {
        const W = getW();
        const sr = (W && W.sr) || '07:30', ss = (W && W.ss) || '18:00';
        const n = d.getHours()*60 + d.getMinutes();
        const f = clamp((n - tmn(sr))/(tmn(ss) - tmn(sr)), 0, 1);
        const day = n >= tmn(sr) && n <= tmn(ss);
        fsn.setAttribute('cx', -90*Math.cos(Math.PI*f));
        fsn.setAttribute('cy', -90*Math.sin(Math.PI*f));
        fsn.setAttribute('fill', day ? 'var(--ac)' : '#48484a');
        fp.setAttribute('stroke-dasharray', `${f*100} 100`);
        ft.textContent = hm(d); fa.textContent = sr; fb.textContent = ss;
      } else if (o.f == 'mn') {
        mnTime.textContent = fh(d) + ':' + pad(d.getMinutes());
        mnDate.textContent = d.toLocaleDateString(S.loc, { weekday:'long', day:'numeric', month:'long' });
      } else if (o.f == 'ab') {
        abTime.textContent = fh(d) + ':' + pad(d.getMinutes());
      } else if (o.f == 'gm') {
        gmTime.textContent = fh(d) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      }
    }
  };
  return o;
}