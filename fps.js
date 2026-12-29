// Fotogramas por segundo de este aparato (v17): solo el número, en la esquina del mapa. Se quita en Pausa. No envía nada a ningún sitio.
(() => {
  const N = 90, T = new Float32Array(N); let n = 0, ant = 0, tp = 0; const e = document.createElement('div'); e.id = 'fps'; e.setAttribute('aria-hidden', 'true'); e.hidden = !lee('fps', true); document.querySelector('#hud').append(e);
  const mide = t => { requestAnimationFrame(mide); const d = t-ant; ant = t; if (document.hidden || d > 5000 || d <= 0) return; T[n++ % N] = d; if (e.hidden || t < tp || n < 4) return; tp = t+500; let s = 0; const m = Math.min(n, N); for (let i = 0; i < m; i++) s += T[i]; e.textContent = Math.round(1000*m/s); };
  requestAnimationFrame(mide);
  window.FPS = { ver(v) { e.hidden = !v; guarda('fps', !!v); }, get ve() { return !e.hidden; }, get datos() { return Array.from(T.subarray(0, Math.min(n, N))); } };
  if (typeof eligeEn == 'function') eligeEn('#o-fps', v => FPS.ver(v == '1'), () => FPS.ve ? '1' : '0');
})();
