// Entry point. Buildless: Preact+htm via esm.sh (deviation dari Tech_stack_dan_arsitektur.md
// yang mewajibkan React+Vite+TS+Tailwind -- npm belum bisa dipakai di sesi build ini).
import { h, render } from 'https://esm.sh/preact@10.23.1';
import { useEffect, useState } from 'https://esm.sh/preact@10.23.1/hooks';
import htm from 'https://esm.sh/htm@3.1.1';
import { requestPersistentStorage, getMeta, correctedNow } from './db.js';
import { APP_VERSION } from './config.js';

const html = htm.bind(h);

function App() {
  const [online, setOnline] = useState(navigator.onLine);
  const [clock, setClock] = useState(null);
  const [persisted, setPersisted] = useState(null);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    requestPersistentStorage().then(setPersisted);
    const tick = async () => setClock(await correctedNow());
    tick();
    const t = setInterval(tick, 1000);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); clearInterval(t); };
  }, []);

  return html`
    <div style="padding:16px;max-width:480px;margin:0 auto">
      <h1>Kuasir</h1>
      <p>Versi ${APP_VERSION} · <span style=${{ color: online ? 'var(--ok)' : 'var(--danger)' }}>${online ? 'ONLINE' : 'OFFLINE'}</span></p>
      <p>Jam terkoreksi: ${clock ? clock.toLocaleString('id-ID') : '…'}</p>
      <p>Penyimpanan persisten: ${persisted === null ? '…' : persisted ? 'ya' : 'tidak'}</p>
      <p style="color:var(--muted)">Login, toko, dan kasir menyusul per milestone (lihat doc/Milestone.md).</p>
    </div>
  `;
}

render(html`<${App} />`, document.getElementById('app'));
