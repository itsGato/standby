import { $, E } from './utils.js';
import { S, sS, ctx } from './state.js';
import { exportICS, googleCalUrl } from './calendarExport.js';

export function buildSet(applySet, NAMES, A0, A1, rW, vi, vw) {
  const SET_BODY = $('#setb');
  const sec = (title, items) => {
    const s = document.createElement('section');
    s.innerHTML = `<h3>${title}</h3>`;
    items.forEach(([label, ctrl]) => {
      const r = E('div', 'ro');
      r.append(E('span', '', label), ctrl);
      s.append(r);
    });
    return s;
  };
  const mkChk = (k) => {
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.checked = !!S[k];
    i.onchange = () => { S[k] = i.checked ? 1 : 0; sS(); applySet(); };
    return i;
  };
  const mkNum = (k, min, max, step) => {
    const i = document.createElement('input');
    i.type = 'number';
    i.min = min; i.max = max; i.step = step;
    i.value = S[k];
    i.onchange = () => { S[k] = +i.value; sS(); applySet(); };
    return i;
  };
  const mkSel = (k, opts) => {
    const s = document.createElement('select');
    opts.forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v; o.textContent = l;
      if (S[k] == v) o.selected = true;
      s.append(o);
    });
    s.onchange = () => { S[k] = s.value; sS(); applySet(); };
    return s;
  };
  const mkTxt = (k) => {
    const i = document.createElement('input');
    i.type = 'text';
    i.value = S[k] || '';
    i.oninput = () => { S[k] = i.value; sS(); applySet(); };
    return i;
  };
  const mkColor = (k) => {
    const i = document.createElement('input');
    i.type = 'color';
    i.value = S[k];
    i.oninput = () => { S[k] = i.value; sS(); applySet(); };
    return i;
  };

  SET_BODY.innerHTML = '';
  SET_BODY.append(
    sec('Formato de hora', [
      ['12 horas', mkChk('h12')],
      ['Cero delante', mkChk('zero')],
      ['Mostrar segundos', mkChk('sec')],
      ['Parpadeo de :', mkChk('blink')],
      ['Localización', mkSel('loc', [['es','Español'],['en','English'],['fr','Français'],['pt','Português']])]
    ]),
    sec('Aspecto', [
      ['Color de acento', mkColor('ac')],
      ['Color de primer plano', mkColor('fg')],
      ['Grosor de fuente', mkNum('fw', 100, 800, 50)],
      ['Escala (zoom)', mkNum('k', .5, 2, .05)],
      ['Resplandor', mkChk('glow')],
      ['Espaciado letras', mkNum('ls', -10, 20, 1)]
    ]),
    sec('Idioma y formato', [
      ['Primer día semana', mkSel('fd', [['1','Lunes'],['0','Domingo']])],
      ['Número de semana', mkChk('wn')],
      ['Formato fecha', mkSel('df', [['long','Largo'],['short','Corto'],['iso','ISO']])],
      ['Unidad temperatura', mkSel('u', [['C','°C'],['F','°F']])]
    ]),
    sec('Comportamiento', [
      ['Auto-ocultar (s)', mkNum('idle', 0, 60, 1)],
      ['Auto-cambio (s)', mkNum('rot', 0, 600, 10)],
      ['Anti burn-in (px)', mkNum('bi', 0, 20, 1)],
      ['Anti burn-in cada (s)', mkNum('bs', 10, 3600, 10)],
      ['Deslizamiento horizontal', mkNum('sw', 20, 200, 5)],
      ['Invertir gestos', mkChk('inv')],
      ['Pulsación larga ajustes', mkChk('lp')],
      ['Mini reloj', mkChk('mini')]
    ]),
    sec('Modo noche', [
      ['Activo', mkChk('nd')],
      ['Color noche', mkColor('nc')],
      ['Hora inicio', mkNum('n1', 0, 23, 1)],
      ['Hora fin', mkNum('n0', 0, 23, 1)],
      ['Lux umbral', mkNum('lx', 0, 100, 1)]
    ]),
    sec('Temporizador', [
      ['Auto siguiente', mkChk('auto')],
      ['Pomodoros antes largo', mkNum('pn', 1, 10, 1)],
      ['Descanso largo (min)', mkNum('plb', 5, 60, 1)],
      ['Alarma posponer (min)', mkNum('snz', 1, 60, 1)],
      ['Sonido alarma', mkSel('ch', [['bell','Campana'],['beep','Pitido'],['arp','Arpegio']])]
    ]),
    sec('Alarma global', [
      ['Hora', mkTxt('al')],
      ['Activa', mkChk('alon')]
    ]),
    sec('Calendario', [
      ['Evento nombre', mkTxt('evn')],
      ['Evento fecha', mkTxt('evd')]
    ]),
    sec('Nota', [
      ['Texto', (() => {
        const t = document.createElement('textarea');
        t.value = S.note;
        t.oninput = () => { S.note = t.value; sS(); applySet(); };
        return t;
      })()]
    ]),
    sec('Foto', [
      ['Aleatorio', mkChk('rnd')],
      ['Duración (s)', mkNum('ps', 1, 60, 1)],
      ['Filtro', mkSel('pm', [['none','Ninguno'],['bw','Blanco y negro'],['sepia','Sepia'],['warm','Cálido']])]
    ]),
    sec('Clima', [
  ['GPS', mkChk('gps')],
  ['Ciudad', mkTxt('city')],
  ['Latitud', mkTxt('lat')],
  ['Longitud', mkTxt('lon')],
  ['Refrescar cada', mkSel('wrefresh', [
    ['0.5', '30 segundos'],
    ['1', '1 minuto'],
    ['5', '5 minutos'],
    ['10', '10 minutos'],
    ['20', '20 minutos'],
    ['30', '30 minutos'],
    ['60', '1 hora'],
    ['120', '2 horas'],
    ['360', '6 horas'],
    ['480', '8 horas'],
    ['720', '12 horas'],
    ['1440', '24 horas'],
    ['2880', '48 horas'],
    ['-1', 'Nunca']
  ])]
]),
    sec('Zonas horarias', [
      ['Zonas (coma)', (() => {
        const i = document.createElement('textarea');
        i.value = S.tz;
        i.oninput = () => { S.tz = i.value; sS(); applySet(); };
        return i;
      })()]
    ]),
    sec('Vistas', NAMES.map((n, i) => ['Ocultar ' + n, mkChk('hv' + i)])),
    sec('Calendario externo', [
      ['Google Calendar (abrir URL)', (() => {
        const b = document.createElement('button');
        b.textContent = 'Abrir';
        b.onclick = googleCalUrl;
        return b;
      })()],
      ['Exportar .ICS', (() => {
        const b = document.createElement('button');
        b.textContent = 'Descargar';
        b.onclick = exportICS;
        return b;
      })()]
    ]),
    sec('Copia de seguridad', [
      ['Exportar todos los datos', (() => {
        const b = document.createElement('button');
        b.textContent = 'Descargar .json';
        b.onclick = () => import('./backup.js').then(m => m.exportBackup());
        return b;
      })()],
      ['Importar copia', (() => {
        const b = document.createElement('button');
        b.textContent = 'Elegir archivo';
        b.onclick = () => $('#backupFile').click();
        return b;
      })()]
    ]),
    sec('Cookies y analítica', [
      ['Google Analytics', (() => {
        const b = document.createElement('button');
        b.textContent = localStorage.getItem('sb_cookie') === 'accept'
          ? 'Aceptado · Revocar'
          : 'Rechazado · Aceptar';
        b.onclick = () => {
          const cur = localStorage.getItem('sb_cookie');
          if (cur === 'accept') {
            localStorage.setItem('sb_cookie', 'reject');
            alert('Analítica desactivada. Recarga la app para aplicar.');
          } else {
            localStorage.setItem('sb_cookie', 'accept');
            alert('Analítica activada. Recarga la app para aplicar.');
          }
          buildSet(applySet, NAMES, A0, A1, rW, ctx.vi, ctx.vw);
        };
        return b;
      })()]
    ]),
    sec('Actualizar PWA', [
      ['Forzar recarga desde red', (() => {
        const b = document.createElement('button');
        b.textContent = 'Actualizar';
        b.onclick = () => {
          caches.keys()
            .then(k => Promise.all(k.map(x => caches.delete(x))))
            .then(() => location.reload());
        };
        return b;
      })()]
    ])
  );

  if (!$('#backupFile')) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.id = 'backupFile';
    inp.accept = 'application/json,.json';
    inp.style.display = 'none';
    document.body.append(inp);
  }
}
