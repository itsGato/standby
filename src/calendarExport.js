import { ctx } from './state.js';

export function exportICS() {
  let ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//StandBy//ES\r\nCALSCALE:GREGORIAN\r\n';
  const pending = ctx.tasks.filter(t => !t.d);
  pending.forEach((t, i) => {
    const now = new Date();
    const dt = now.toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
    ics += 'BEGIN:VEVENT\r\n';
    ics += `UID:standby-${Date.now()}-${i}@local\r\n`;
    ics += `DTSTAMP:${dt}\r\nDTSTART:${dt}\r\n`;
    ics += `SUMMARY:${t.t.replace(/[\r\n]/g,' ')}\r\n`;
    ics += 'END:VEVENT\r\n';
  });
  ics += 'END:VCALENDAR';
  const blob = new Blob([ics], { type:'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'standby-tareas.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

export function googleCalUrl() {
  const pending = ctx.tasks.filter(t => !t.d);
  if (!pending.length) return;
  const now = new Date();
  const start = now.toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
  const end = new Date(now.getTime() + 3600000).toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
  const text = pending.map(t => '• ' + t.t).join('\\n');
  const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Tareas StandBy')}&dates=${start}/${end}&details=${encodeURIComponent(text)}`;
  window.open(url, '_blank');
}