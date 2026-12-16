import { $, E } from './utils.js';
import { LS, saveDual } from './storage.js';
import { S, sS } from './state.js';

const KEYS = ['sb_set', 'sb_tasks', 'sb_alarms', 'sb_s', 'sb_w', 'sb_dim', 'sb_night'];

export function exportBackup() {
  const data = { _meta: { app: 'StandBy', version: 1, ts: Date.now() } };
  KEYS.forEach(k => { data[k] = LS.g(k, null); });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  a.href = URL.createObjectURL(blob);
  a.download = `standby-backup-${stamp}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function importBackup(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const data = JSON.parse(rd.result);
      if (!data || data._meta?.app !== 'StandBy') {
        alert('El archivo no parece una copia de StandBy.');
        return;
      }
      if (!confirm('Esto sobrescribirá tus datos actuales. ¿Continuar?')) return;
      KEYS.forEach(k => {
        if (data[k] === null || data[k] === undefined) return;
        saveDual(k, data[k]);
      });
      alert('Copia restaurada. La app se recargará.');
      location.reload();
    } catch (e) {
      alert('No se pudo leer el archivo: ' + e.message);
    }
  };
  rd.onerror = () => alert('Error leyendo el archivo.');
  rd.readAsText(file);
}

export function initBackupControls() {
  const input = $('#backupFile');
  if (input) {
    input.onchange = e => {
      const f = e.target.files?.[0];
      if (f) importBackup(f);
      e.target.value = '';
    };
  }
}