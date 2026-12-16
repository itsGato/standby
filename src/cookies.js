import { $, E } from './utils.js';

const GA_ID = 'G-XXXXXXXXXX'; // ← cambia por tu ID real de Google Analytics

function loadGA() {
  if (window._gaLoaded) return;
  window._gaLoaded = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { anonymize_ip: true });
}

export function initCookies() {
  const status = localStorage.getItem('sb_cookie');
  if (status === 'accept') { loadGA(); return; }
  if (status === 'reject') return;

  /* Mostrar el banner */
  const banner = E('div');
  banner.id = 'cookieBanner';
  banner.innerHTML = `
    <div class="cb-txt">
      <strong>Cookies y analítica</strong>
      <span>Usamos Google Analytics para saber qué vistas se usan más. Solo se activa si aceptas. Nada sale de tu móvil sin tu permiso.</span>
    </div>
    <div class="cb-btns">
      <button id="cbReject">Rechazar</button>
      <button id="cbAccept">Aceptar</button>
    </div>
  `;
  document.body.append(banner);

  const close = v => {
    localStorage.setItem('sb_cookie', v);
    banner.remove();
    if (v === 'accept') loadGA();
  };
  $('#cbAccept', banner).onclick = () => close('accept');
  $('#cbReject', banner).onclick = () => close('reject');
}