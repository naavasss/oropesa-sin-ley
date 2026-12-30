// Chat de la partida: el botón que hay junto al mapa lo abre y lo cierra. Se escribe a todos los de la sala.
if (ONLINE) (() => {
  const LARGO = 120, C = $('#charla'), B = $('#b-chat'), L = $('#ch-lista'), T = $('#ch-txt'), N = $('#ch-n'), callados = new Set(), ritmo = new Map(); let nuevos = 0, ult = 0, estaba = false, mio = '', rep = 0;
  // lo que llega de otros se limpia siempre: una línea, sin caracteres raros y con tope de largo
  const una = t => String(t ?? '').slice(0, 400).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/(.)\1{7,}/gu, '$1$1$1').replace(/\s+/g, ' ').trim().slice(0, LARGO);
  const FEA = /^(put[ao]s?|hij[oa]s?deput[ao]|mierdas?|cabron(a|es|as)?|gilipollas?|pollas?|foll(ar|ate|as?|o)|maric(a|as|on|ones|onazo)|negrat[ao]s?|sudacas?|nazis?|hitler|zorras?|subnormal(es)?|retrasad[ao]s?|viol(ar|arte|ador|adores)|penes?|porno|tetas?|cojones?|imbecil(es)?|fuck(ing|er)?|shit|nigg(a|er)s?|bitch(es)?|cunts?|dicks?|rape)$/;
  const llana = p => p.toLowerCase().replace(/ñ/g, 'n').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0134578]/g, c => 'oieastb'['0134578'.indexOf(c)]).replace(/[^a-z]/g, '');
  // en las salas abiertas, con gente que no conoces, se tapan insultos, enlaces, correos y teléfonos
  const fina = t => t.replace(/(https?:\/\/|www\.)\S+|\S+@\S+\.\S+|\b[\w-]+\.(com|es|net|org|gg|io|me|ly|tv|app|xyz)\b\S*/gi, '···').replace(/\+?\d(?:[\s.-]?\d){6,}/g, '···').split(' ').map(p => FEA.test(llana(p)) || /coñ[oa]/i.test(p) ? '···' : p).join(' ');
  const limpiaT = t => { const s = una(t); return pub ? fina(s) : s; };
  const abajo = () => { L.scrollTop = L.scrollHeight; };
  function linea(o) { const pegado = L.scrollHeight-L.scrollTop-L.clientHeight < 40, p = document.createElement('p'); if (o.id) { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.n; b.className = o.id == RED.id ? 'yo' : ''; if (o.id != RED.id) { b.title = 'Silenciar a '+o.n; b.onclick = () => calla(o.id, o.n); } p.append(b, ' '+o.t); p.dataset.de = o.id; } else { p.className = 'sis'; p.textContent = o.t; if (o.b) p.append(' ', o.b); } L.append(p); while (L.children.length > 60) L.firstChild.remove(); if (pegado || o.id == RED.id) abajo(); }
  function calla(id, n) { if (callados.has(id)) return; callados.add(id); L.querySelectorAll(`[data-de="${+id}"]`).forEach(p => p.remove()); const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Volver a oírle'; b.onclick = () => { callados.delete(id); b.parentNode.remove(); }; linea({ t: `Has silenciado a ${n}.`, b }); }
  const cuentaN = v => { nuevos = v; N.hidden = !v; N.textContent = v > 9 ? '9+' : v; };
  function llega(id, t) { const q = otros.get(id); if (!q || callados.has(id)) return; const h = Date.now(), R = (ritmo.get(id) || []).filter(x => h-x < 8000); if (R.length >= 6) return; R.push(h); ritmo.set(id, R); t = limpiaT(t); if (!t) return; linea({ id, n: q.n, t }); if (C.hidden) { cuentaN(nuevos+1); feed(`${q.n}: ${t}`); } pitido(700, .06); }
  function manda(t) { t = limpiaT(t); if (!t || !dentro()) return false; const h = Date.now(); rep = t == mio && h-ult < 15000 ? rep+1 : 0; if (h-ult < 700 || rep > 1) { $('#ch-pie').textContent = rep > 1 ? 'Eso ya lo has dicho.' : 'Más despacio.'; setTimeout(pinta_, 1500); return false; } ult = h; mio = t; RED.evento({ k: 't', t }); linea({ id: RED.id, n: 'Tú', t }); return true; }
  function pinta_() { const d = dentro(), n = otros.size; C.dataset.v = d ? 'si' : 'no'; $('#ch-tit').textContent = d ? `Chat · ${n+1} ${n ? 'jugadores' : 'jugador'}` : 'Chat'; $('#ch-pie').textContent = !d ? 'Entra en una sala para hablar con otros jugadores.' : !n ? 'Todavía no hay nadie más en la sala.' : pub ? 'Sala abierta: no des datos tuyos. Toca un nombre para silenciarlo.' : 'Lo leen todos los de la sala.'; if (estaba && !d && RED.estado == 'fuera') { L.textContent = ''; callados.clear(); ritmo.clear(); cuentaN(0); } estaba = d || estaba && RED.estado != 'fuera'; }
  const cabe = () => { const v = window.visualViewport, gir = document.body.classList.contains('gir'); C.style.setProperty('--ch', (gir || !v ? AL : Math.min(AL, v.height))-20+'px'); };
  function abre(escribe) { if (est != 'juego') return; C.hidden = false; B.setAttribute('aria-expanded', 'true'); cuentaN(0); pinta_(); cabe(); abajo(); if (escribe && dentro()) { suelta_(); T.focus({ preventScroll: true }); } }
  function cierra() { C.hidden = true; B.setAttribute('aria-expanded', 'false'); T.blur(); }
  const toca = f => e => { e.preventDefault(); e.stopPropagation(); f(); };
  B.addEventListener('pointerdown', toca(() => C.hidden ? abre(!TACTIL) : cierra())); $('#ch-x').addEventListener('pointerdown', toca(cierra));
  $('#ch-form').onsubmit = e => { e.preventDefault(); if (manda(T.value)) T.value = ''; if (!TACTIL) T.focus(); };
  T.maxLength = LARGO; T.addEventListener('focus', suelta_);
  // mientras se escribe, las teclas son para el chat y no mueven al muñeco
  C.addEventListener('keydown', e => { e.stopPropagation(); if (e.key == 'Escape') { e.preventDefault(); cierra(); } });
  addEventListener('keydown', e => { if (e.code == 'KeyY' && !e.repeat && est == 'juego' && !window.enRitmo && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); C.hidden ? abre(true) : dentro() ? T.focus() : cierra(); } });
  for (const t of FRASES) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => manda(t); $('#ch-ya').append(b); }
  $('#ch-gente').onclick = () => { cierra(); juegaGente(); }; $('#ch-amigos').onclick = () => { cierra(); audio(); abreRed(); };
  const A = RED.al, x0 = A.x, m0 = A.mas, n0 = A.menos; A.x = (o, id) => { if (o && o.k == 't') return llega(id, o.t); if (o && o.k == 'f' && callados.has(id)) return; if (o && o.k == 'f') { const t = FRASES[o.i|0]; return t && llega(id, t); } x0(o, id); }; // «f» son las frases hechas de versiones anteriores
  A.mas = j => { callados.delete(j.id); m0(j); linea({ t: `${j.n} ha entrado` }); pinta_(); }; A.menos = (j, c) => { n0(j, c); if (!c) linea({ t: `${j.n} se ha ido` }); pinta_(); };
  if (window.visualViewport) visualViewport.addEventListener('resize', () => !C.hidden && setTimeout(cabe, 60)); addEventListener('resize', () => setTimeout(cabe, 90));
  setInterval(() => { if (!C.hidden && est != 'juego') cierra(); else pinta_(); }, 900); B.hidden = false; pinta_();
  window.CHARLA = { abre, cierra, manda, limpia: limpiaT, get lineas() { return [...L.children].map(p => p.textContent); }, get nuevos() { return nuevos; } };
})();
