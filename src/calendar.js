import { $, iso, pad } from './utils.js';
import { S } from './state.js';

export function rCal(d, V5, vi) {
  const L = S.loc, k = V5[vi[5]].k, g = $('#cg');
  const y = d.getFullYear(), m = d.getMonth(), td = d.getDate(), fd = +S.fd;
  $('#v5').dataset.k = k;
  $('#c5w').textContent = d.toLocaleDateString(L, { weekday:'long' });
  $('#c5d').textContent = td;
  $('#c5m').textContent = d.toLocaleDateString(L, { month:'long', year:'numeric' });
  const nm = i => new Date(2023,0,1+((i+fd)%7)).toLocaleDateString(L, { weekday: k==2?'short':'narrow' });
  let x = '', cols = 7;
  if (k == 2) {
    const st = new Date(d);
    st.setDate(td - ((d.getDay()-fd+7)%7));
    for (let i=0;i<7;i++) {
      const z = new Date(st); z.setDate(st.getDate()+i);
      x += `<u class="${z.toDateString()==d.toDateString()?'t':''}"><small>${nm(i)}</small>${z.getDate()}</u>`;
    }
  } else {
    const wn = S.wn && k < 2;
    if (wn) { x += '<u class="h"></u>'; cols = 8; }
    for (let i=0;i<7;i++) x += `<u class="h">${nm(i)}</u>`;
    const off = (new Date(y,m,1).getDay()-fd+7)%7;
    const dm = new Date(y,m+1,0).getDate();
    const pm = new Date(y,m,0).getDate();
    const tot = Math.ceil((off+dm)/7)*7;
    for (let i=0;i<tot;i++) {
      const dn = i - off + 1;
      const o = dn < 1 || dn > dm;
      if (wn && i%7 == 0) x += `<u class="wn">${iso(new Date(y,m,dn+(fd==1?3:4)))}</u>`;
      x += `<u class="${o?'o':dn==td?'t':''}">${dn<1?pm+dn:dn>dm?dn-dm:dn}</u>`;
    }
  }
  g.style.gridTemplateColumns = `repeat(${cols},1fr)`;
  g.className = 'cg' + (k==2?' wk':'');
  g.innerHTML = x;
}