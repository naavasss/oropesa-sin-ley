// Pasa los datos reales (datos.js) a terreno y circuitos. 1 unidad de juego = 1 metro real, en planta y en relieve
// (los planos se reducen a su tamaño en escala.js).
const ESC = .23;
const PX = (x, y) => [(x - 1300) * ESC, (y - 1350) * ESC]; // píxel de la hoja del IGN -> mundo

const PUEBLO = { x0: -598, z0: -517.5, W: 1308, H: 1360 }; // el casco y lo que lo rodea, con todo el detalle
const MUNDO = AFUERAS.mundo; // límites del plano, con las afueras
const enPueblo = (x, z, m = 0) => x > PUEBLO.x0+m && x < PUEBLO.x0+PUEBLO.W-m && z > PUEBLO.z0+m && z < PUEBLO.z0+PUEBLO.H-m;
// Pistas de la calle Ferial, en su sitio y a su medida (foto aérea PNOA). Ejes: x a lo largo de la calle, z hacia la calle. y, sx, sz: altura y caída del firme.
const PISTAS = (() => { const L = [{ id: 'futsal', bx: 0, bz: -.55, hx: 22, hz: 10.95, y: -11.2, sx: -.028, sz: .012, m: 5 }, { id: 'basket', bx: 4, bz: -24, hx: 8.7, hz: 6.7, y: -12.55, sx: -.02, sz: .03, m: 5 }], cx = 528.3, cz = -281.3, ux = .9396, uz = -.3423;
  const P = { cx, cz, ux, uz, r: Math.atan2(-uz, ux), L, a: (x, z) => { const X = x-cx, Z = z-cz; return [X*ux+Z*uz, -X*uz+Z*ux]; }, p: (a, b) => [cx+a*ux-b*uz, cz+a*uz+b*ux], y: (q, a, b) => q.y+(a-q.bx)*q.sx+(b-(q.id == 'futsal' ? 0 : q.bz))*q.sz };
  P.allana = (x, z, h) => { if (Math.abs(x-526) > 46 || Math.abs(z+292) > 40) return h; const [a, b] = P.a(x, z); for (const q of L) { const d = Math.hypot(Math.max(0, Math.abs(a-q.bx)-q.hx), Math.max(0, Math.abs(b-q.bz)-q.hz)); if (d >= q.m) continue; let k = d/q.m; k = k*k*(3-2*k); h = P.y(q, a, b)*(1-k)+h*k; } return h; }; return P; })();
const altoB = (() => { // altitud real: malla fina del pueblo y malla de 10 m de las afueras (interpolación cúbica), fundidas en los bordes
  const c = (a, b, d, e, t) => .5*(2*b + (d-a)*t + (2*a-5*b+4*d-e)*t*t + (3*b-a-3*d+e)*t*t*t);
  const lee = A => { const V = A.v, N = A.n, M = A.m, g = (i, j) => V[Math.max(0, Math.min(M-1, j))*N + Math.max(0, Math.min(N-1, i))];
    return (x, z) => { const u = Math.max(0, Math.min(N-1.001, (x-A.x0)/A.paso)), v = Math.max(0, Math.min(M-1.001, (z-A.z0)/A.paso)), i = Math.floor(u), j = Math.floor(v), f = u-i, h = v-j;
      const q = k => c(g(i-1,j+k), g(i,j+k), g(i+1,j+k), g(i+2,j+k), f); return (c(q(-1), q(0), q(1), q(2), h) - 416); }; };
  const P = OROPESA.alt, X1 = P.x0+P.paso*(P.n-1), Z1 = P.z0+P.paso*(P.m-1), dentro = lee(P), fuera = lee(AFUERAS.alt);
  return (x, z) => { const d = Math.min(x-P.x0, X1-x, z-P.z0, Z1-z); if (d > 50) return PISTAS.allana(x, z, dentro(x, z)); if (d < 5) return fuera(x, z); let k = (d-5)/45; k = k*k*(3-2*k); return dentro(x, z)*k+fuera(x, z)*(1-k); };
})();
// Puentes: el tablero va por arriba y por debajo pasa la autovía, el tren o la variante. «bajo» dice si quien juega va por debajo.
const PUENTES = AFUERAS.puentes.map(([n, ax, az, bx, bz, ya, yb, w, k]) => { const L = Math.hypot(bx-ax, bz-az); return { n, ax, az, ux: (bx-ax)/L, uz: (bz-az)/L, L, ya: ya-416, yb: yb-416, w: w+.55, k, bajo: true, cx: (ax+bx)/2, cz: (az+bz)/2 }; });
const enPuente = (x, z, m = 0) => { for (const p of PUENTES) { const dx = x-p.ax, dz = z-p.az, s = dx*p.ux+dz*p.uz; if (s < 0 || s > p.L || Math.abs(dz*p.ux-dx*p.uz) > p.w+m) continue; return p; } return null; };
const tablero = (p, x, z) => p.ya+(p.yb-p.ya)*Math.max(0, Math.min(1, ((x-p.ax)*p.ux+(z-p.az)*p.uz)/p.L));
function nivelPuentes(P) { for (const p of PUENTES) { const dx = P.x-p.ax, dz = P.z-p.az, s = dx*p.ux+dz*p.uz, t = Math.abs(dz*p.ux-dx*p.uz); if (s > -40 && s < p.L+40 && t < 45 && !(s > -.8 && s < p.L+.8 && t < p.w+1)) p.bajo = altoB(P.x, P.z) < tablero(p, P.x, P.z)-2; } }
const conNivel = (abajo, f) => { const a = PUENTES.map(p => p.bajo); PUENTES.forEach(p => p.bajo = abajo); f(); PUENTES.forEach((p, i) => p.bajo = a[i]); }; // el tráfico va siempre por su nivel
// Ronda Adentro: la calle de arriba, detrás de la muralla de la Calzada Real
const alzado = (() => { const m = OROPESA.muralla || [], P = []; for (let i = 0; i < m.length; i += 2) P.push([m[i], m[i+1]]); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1])); const T = L[L.length-1], x0 = Math.min(...P.map(p => p[0]))-1, x1 = Math.max(...P.map(p => p[0]))+1, z0 = Math.min(...P.map(p => p[1]))-7, z1 = Math.max(...P.map(p => p[1]))+1, su = t => { t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };
  return (x, z) => { if (!P.length || x < x0 || x > x1 || z < z0 || z > z1) return 0; let b = null; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i-1], dx = P[i][0]-ax, dz = P[i][1]-az, l = L[i]-L[i-1], t = Math.max(0, Math.min(1, ((x-ax)*dx+(z-az)*dz)/l/l)), px = x-ax-dx*t, pz = z-az-dz*t, d = Math.hypot(px, pz); if (!b || d < b[0]) b = [d, L[i-1]+l*t, (px*dz-pz*dx)/l]; } if (b[2] < 0 || b[0] > 5.9) return 0; return .85*su((b[1]-2)/11)*su((T-.7-b[1])/10); }; })();
// escaleras que faltaban, con su sitio y su largo según OpenStreetMap y el desnivel del relieve oficial: Álvarez de Toledo y parque del Hospital
OROPESA.escal.push([-318.3,-129.3,.969,.249,2.4,1.1,0,0,0,0,4,'h',0],[-324.4,-130.8,.969,.249,5.2,1.1,0,0,0,0,9,'h',0],[-182.4,-255.1,.688,.726,5.2,1,0,0,0,0,4,'h',0],[-178.8,-251.3,.118,.993,5.9,1,0,0,0,0,4,'h',0]);
{ const E4 = OROPESA.escal.slice(-4), lejos = (x, z) => E4.every(([ax, az, ux, uz, L]) => { const s = Math.max(-1, Math.min(L+1, (x-ax)*ux+(z-az)*uz)); return Math.hypot(x-ax-ux*s, z-az-uz*s) > 2; }); if (OROPESA.parque) OROPESA.parque.arboles = OROPESA.parque.arboles.filter(a => lejos(a[0]/10, a[1]/10)); OROPESA.arboles = OROPESA.arboles.filter(a => lejos(a[0]/10, a[1]/10)); }
const ESCAL = OROPESA.escal.filter(e => e[10] > 1 && e[5] > .45), enEscalera = (x, z, m = 0) => { for (const [ax, az, ux, uz, L, w, k] of ESCAL) { const dx = x-ax, dz = z-az, s = dx*ux+dz*uz; if (s > -m && s < L+m && Math.abs(dz*ux-dx*uz-k*Math.min(s, L)) < w+m) return true; } return false; };
// escaleras de la calle: el suelo sube con ellas, sigue un trecho y vuelve a su sitio
const subida = (() => { const E = (OROPESA.escal || []).filter(e => e[7] > 0), su = t => { t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };
  return (x, z) => { let h = 0; for (const [ax, az, ux, uz, L, w, k, H, P, D] of E) { const dx = x-ax, dz = z-az, s = dx*ux+dz*uz; if (s <= 0 || s >= L+P+D) continue; const v = Math.abs(dz*ux-dx*uz-k*Math.min(s, L)); if (v > w+.35) continue; h += (s < L ? H*s/L : H*(1-su((s-L-P)/D)))*(v < w ? 1 : 1-(v-w)/.35); } return h; }; })();
// el soportal de la plaza: hueco bajo la antigua biblioteca (lo rellena pueblo.js y lo abre portales.js)
const SOPORTAL = { listo: false, on: false, uv: (x, z) => { const S = SOPORTAL, c = Math.cos(S.r), s = Math.sin(S.r), a = x-S.x, b = z-S.z; return [a*c-b*s, -(a*s+b*c)]; }, dentro(x, z, m = 0) { if (!SOPORTAL.on || Math.abs(x-SOPORTAL.x) > 16 || Math.abs(z-SOPORTAL.z) > 16) return false; const [u, d] = SOPORTAL.uv(x, z); return u > SOPORTAL.L-m && u < SOPORTAL.R+m && d > -.3-m && d < SOPORTAL.D+m; } };
const alto = (x, z) => { if (SOPORTAL.on && SOPORTAL.dentro(x, z)) return SOPORTAL.y; const b = altoB(x, z); if (!enPueblo(x, z)) { const p = enPuente(x, z); return p && !p.bajo ? Math.max(b, tablero(p, x, z)) : b; } return b+alzado(x, z)+subida(x, z)+(x > -117 && x < -80 && z > -219 && z < -188 ? CAST.h(x, z, b) : 0); };

function hacerPista(d, rev) {
  const n = d.w.length, T = [];
  for (let i = 0; i < n; i++) { let calle = d.c[0][1]; for (const [k, t] of d.c) if (k <= i) calle = t; T.push({ x: d.p[i*2]/100, z: d.p[i*2+1]/100, w: d.w[i]/100, calle, l: [d.b[0][i], d.b[1][i]] }); }
  if (rev) { T.reverse(); T.forEach(p => p.l.reverse()); }
  let L = 0; T.forEach((p, i) => { const q = T[(i+1) % n]; L += Math.hypot(q.x-p.x, q.z-p.z); }); const ds = L/n;
  T.forEach((p, i) => { const a = T[(i+n-1) % n], b = T[(i+1) % n], l = Math.hypot(b.x-a.x, b.z-a.z); p.tx = (b.x-a.x)/l; p.tz = (b.z-a.z)/l; p.a = Math.atan2(p.tx, p.tz); });
  T.forEach((p, i) => { const a = T[(i+n-2) % n], b = T[(i+2) % n]; let k = b.a - a.a; k = Math.atan2(Math.sin(k), Math.cos(k)); p.k = k/(4*ds); });
  T.forEach(p => p.v = Math.min(40, Math.sqrt(15/Math.max(.004, Math.abs(p.k)))));
  for (let r = 0; r < 2; r++) for (let i = n-1; i >= 0; i--) { const s = T[(i+1) % n].v; T[i].v = Math.min(T[i].v, Math.sqrt(s*s + 2*11*ds)); }
  return { T, N: n, L, ds };
}
const CIRCUITOS = [
  { id: 'vuelta2', nombre: 'La Vuelta', sub: 'Plaza, castillo y Torre del Reloj', d: 0, vueltas: 2 },
  { id: 'ronda2', nombre: 'La Ronda', sub: 'Muralla, iglesia y Museo', d: 1, vueltas: 3 },
  { id: 'reves2', nombre: 'Al revés', sub: 'La Vuelta en sentido contrario', d: 0, rev: true, vueltas: 2 },
  { id: 'grande', nombre: 'La Grande', sub: 'Corredera, San Alonso y Ferial', d: 2, vueltas: 1 },
  { id: 'carretera', nombre: 'Las Monjas', sub: 'Las Monjas y Don Eduardo Martín', d: 3, vueltas: 3 },
  { id: 'agueda', nombre: 'El Águeda', sub: 'Rodrigo de Ordóñez, Parra y callejón', d: 4, vueltas: 2 },
  { id: 'ferial', nombre: 'El Ferial', sub: 'Ferial, Torralba y San Sebastián', d: 5, vueltas: 4 },
  { id: 'miragredos', nombre: 'Miragredos', sub: 'Corredera, Conejal y Aguirre', d: 6, vueltas: 3 },
  { id: 'rio', nombre: 'Los Ríos', sub: 'Río Tiétar, Peñitas y Río Tajo', d: 7, vueltas: 3 },
  { id: 'tierra', nombre: 'La Tierra', sub: 'El circuito de tierra de las afueras', d: OROPESA.pistas.length-1, vueltas: 2 }
];
{ const [, p, w] = AFUERAS.tra.find(t => t[0] == 'Carretera de Puente'), n = w.length, q = p.map(v => v*10); // la vuelta entera: variante, rotonda de abajo, entrada al pueblo y Las Monjas
  OROPESA.pistas.push({ p: q, w: w.map((v, i) => (enPueblo(p[2*i]/10, p[2*i+1]/10) ? Math.min(v, 24) : Math.min(v, 42))*10), c: [[0, 'Variante']], b: ['0'.repeat(n), '0'.repeat(n)], fuera: 1 }); CIRCUITOS.push({ id: 'variante', nombre: 'La Variante', sub: 'Las rotondas y la carretera nueva', d: OROPESA.pistas.length-1, vueltas: 1 }); }
const COPAS = { 1: { nombre: 'Copa del Centro', sub: '3 carreras, con puntos', c: [0, 1, 2] }, 2: { nombre: 'Copa de los Barrios', sub: '4 carreras, con puntos', c: [6, 4, 5, 3] }, 3: { nombre: 'Copa del Sur', sub: '3 carreras, con puntos', c: [8, 7, 5] } };

// Campo de distancias: positivo donde se puede andar (metros hasta el obstáculo más cercano), negativo dentro de lo macizo.
// Son dos mallas: una fina para el pueblo (1,5 casillas por metro) y otra más gruesa para el campo y las carreteras de fuera.
const campoLibre = topes => { const AF = AFUERAS, traza = (g, a, cierra) => { for (let i = 0; i < a.length; i += 2) i ? g.lineTo(a[i]/10, a[i+1]/10) : g.moveTo(a[i]/10, a[i+1]/10); if (cierra) g.closePath(); }, llena = (g, L) => { for (const p of L) { g.beginPath(); for (const a of p) traza(g, a, 1); g.fill('evenodd'); } }, linea = (g, a) => { g.beginPath(); traza(g, a); g.stroke(); };
  const eje = (g, P, k, n, cerrada) => { for (let i = 0; i < P.length-(cerrada ? 0 : 1); i++) { const a = P[i], b = P[(i+1)%P.length]; g.lineWidth = 2*Math.min(a.w, b.w)*k+n; g.beginPath(); g.moveTo(a.x, a.z); g.lineTo(b.x, b.z); g.stroke(); } };
  const carreteras = (g, n) => { g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round'; for (const v of AF.vias) { g.lineWidth = v[2]/5+n; linea(g, v[5]); } };
  const redondos = g => { g.fillStyle = '#000'; for (const [x, z, r] of [...topes, ...(OROPESA.topesExtra || [])]) { g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); } for (const a of AF.macizos || []) { g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); } };
  // puntos desde los que se llega andando a todas partes: los corrales y patios cerrados que quedan aislados cuentan como macizos (nada nace dentro)
  const semillas = () => { const S = []; for (const [, a] of OROPESA.calles) for (let i = 0; i < a.length; i += 2) S.push([a[i]/10, a[i+1]/10]); for (const p of OROPESA.abierto) { const a = p[0]; for (let i = 0; i < a.length; i += 2) for (const k of [.12, .3, .5]) { let mx = 0, mz = 0; for (let j = 0; j < a.length; j += 2) { mx += a[j]; mz += a[j+1]; } mx /= a.length/2; mz /= a.length/2; S.push([mez(a[i], mx, k)/10, mez(a[i+1], mz, k)/10]); } } return S; };
  const malla = (X0, Z0, An, Al, K, pinta, S) => { const W = Math.floor(An*K), H = Math.floor(Al*K), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(K, K); g.translate(-X0, -Z0); pinta(g, W, H);
    const I = g.getImageData(0, 0, W, H).data, INF = 1e9, edt = u => { const f = new Float32Array(W*H); for (let i = 0; i < W*H; i++) f[i] = (I[i*4] > 127) == u ? INF : 0; const N = Math.max(W, H), v = new Int32Array(N), z = new Float64Array(N+1), q = new Float64Array(N), una = (n, ini, sal) => { let k = 0; for (let i = 0; i < n; i++) q[i] = f[ini+i*sal]; v[0] = 0; z[0] = -INF; z[1] = INF; for (let i = 1; i < n; i++) { let s = ((q[i]+i*i)-(q[v[k]]+v[k]*v[k]))/(2*i-2*v[k]); while (s <= z[k]) { k--; s = ((q[i]+i*i)-(q[v[k]]+v[k]*v[k]))/(2*i-2*v[k]); } v[++k] = i; z[k] = s; z[k+1] = INF; } k = 0; for (let i = 0; i < n; i++) { while (z[k+1] < i) k++; f[ini+i*sal] = (i-v[k])**2+q[v[k]]; } }; for (let i = 0; i < W; i++) una(H, i, W); for (let j = 0; j < H; j++) una(W, j*W, 1); return f; };
    const D = edt(true); for (let i = 0; i < W*H; i++) D[i] = D[i] > 0 ? Math.sqrt(D[i])-.5 : 1e6; { const B = edt(false); for (let i = 0; i < W*H; i++) if (D[i] == 1e6) D[i] = .5-Math.sqrt(B[i]); } c.width = c.height = 0;
    if (S) { const ve = new Uint8Array(W*H), P = new Int32Array(W*H), R = .36*K; let n = 0; const mete = i => { if (!ve[i] && D[i] > R) { ve[i] = 1; P[n++] = i; } }; for (const [x, z] of S) { const u = Math.round((x-X0)*K-.5), v = Math.round((z-Z0)*K-.5); if (u > 0 && v > 0 && u < W-1 && v < H-1) mete(v*W+u); } for (let k = 0; k < n; k++) { const i = P[k], x = i % W; if (x > 0) mete(i-1); if (x < W-1) mete(i+1); if (i >= W) mete(i-W); if (i < W*(H-1)) mete(i+W); } for (let i = 0; i < W*H; i++) if (!ve[i] && D[i] > R) D[i] = -.4; }
    return (x, z) => { const u = Math.max(0, Math.min(W-1.001, (x-X0)*K-.5)), v = Math.max(0, Math.min(H-1.001, (z-Z0)*K-.5)), i = Math.floor(u), j = Math.floor(v), a = u-i, b = v-j, o = j*W+i; return ((D[o]*(1-a)+D[o+1]*a)*(1-b)+(D[o+W]*(1-a)+D[o+W+1]*a)*b)/K; }; };
  // En el pueblo solo choca lo que se ve: casas, naves, tapias, pretiles, troncos y farolas. La única zona cerrada de partida es el recinto del castillo.
  const dentro = malla(PUEBLO.x0, PUEBLO.z0, PUEBLO.W, PUEBLO.H, 1.5, g => { g.fillStyle = '#fff'; g.fillRect(PUEBLO.x0, PUEBLO.z0, PUEBLO.W, PUEBLO.H); g.fillStyle = '#000'; llena(g, [[OROPESA.recinto]]); g.fillStyle = '#fff'; llena(g, OROPESA.abierto); g.fillStyle = '#000'; for (const q of OROPESA.casas) llena(g, [[q[4]]]); for (const q of AF.naves) llena(g, [[q[0]]]); 
    for (const [x, z, r] of [[...PX(882,228),3.7],[...PX(763,302),4.7],[...PX(956,532),4.1],[...PX(589,763),3.6]]) { g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }
    carreteras(g, .2); for (const e of OROPESA.escal.slice(-4)) { g.lineWidth = e[5]*2+.3; g.beginPath(); g.moveTo(e[0]-e[2]*.6, e[1]-e[3]*.6); g.lineTo(e[0]+e[2]*(e[4]+.6), e[1]+e[3]*(e[4]+.6)); g.stroke(); } for (const p of OROPESA.pistas) if (!p.fuera) eje(g, hacerPista(p).T, 1, .2, true); for (const [, a, b] of OROPESA.calles) eje(g, b.map((w, i) => ({ x: a[2*i]/10, z: a[2*i+1]/10, w: Math.min(w/10, 1.6) })), 1, .14, false);
    g.strokeStyle = '#000'; g.lineWidth = .8; g.lineCap = 'butt'; for (const [, a] of OROPESA.muros) linea(g, a); for (const a of [...AF.muros, ...AF.verjas, ...(OROPESA.vallas || [])]) linea(g, a); redondos(g); }, semillas());
  const fuera = malla(MUNDO.x0, MUNDO.z0, MUNDO.W, MUNDO.H, .5, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(MUNDO.x0, MUNDO.z0, MUNDO.W, MUNDO.H); g.fillStyle = g.strokeStyle = '#000'; for (const q of OROPESA.casas) llena(g, [[q[4]]]); for (const q of AF.naves) llena(g, [[q[0]]]); llena(g, AF.agua.map(a => [a])); g.lineWidth = 1.9; for (const a of [...AF.muros, ...AF.verjas]) linea(g, a); carreteras(g, .6); g.strokeStyle = '#000'; g.lineWidth = 1.9; for (const a of AF.biondas) linea(g, a); redondos(g); g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = 6; g.strokeRect(0, 0, W, H); });
  // árboles, farolas y postes de fuera: más finos que la malla, así que su distancia se calcula exacta con un índice por casillas de 8 m
  const CS = 8, NX = Math.ceil(MUNDO.W/CS)+1, NZ = Math.ceil(MUNDO.H/CS)+1, ini = new Int32Array(NX*NZ+1), T = topes.filter(t => !enPueblo(t[0], t[1], 12) && t[0] > MUNDO.x0 && t[1] > MUNDO.z0 && t[0] < MUNDO.x0+MUNDO.W && t[1] < MUNDO.z0+MUNDO.H), kT = t => Math.floor((t[1]-MUNDO.z0)/CS)*NX+Math.floor((t[0]-MUNDO.x0)/CS);
  for (const t of T) ini[kT(t)+1]++; for (let i = 0; i < NX*NZ; i++) ini[i+1] += ini[i]; const pos_ = ini.slice(), LT = new Float32Array(T.length*3); for (const t of T) { const i = pos_[kT(t)]++; LT[i*3] = t[0]; LT[i*3+1] = t[1]; LT[i*3+2] = t[2]; }
  const finos = (x, z, d) => { const u = (x-MUNDO.x0)/CS-.5, v = (z-MUNDO.z0)/CS-.5, i0 = Math.max(0, Math.floor(u)), j0 = Math.max(0, Math.floor(v)); for (let j = j0; j < j0+2 && j < NZ; j++) for (let i = i0; i < i0+2 && i < NX; i++) for (let k = ini[j*NX+i], e = ini[j*NX+i+1]; k < e; k++) { const q = Math.hypot(LT[k*3]-x, LT[k*3+1]-z)-LT[k*3+2]; if (q < d) d = q; } return d; };
  return (x, z) => { let d; if (enPueblo(x, z, 3)) d = dentro(x, z); else { d = finos(x, z, fuera(x, z)); if (d > 4) d = Math.min(d, 4+(d-4)*.5); } for (const p of PUENTES) { if (p.bajo) continue; const dx = x-p.ax, dz = z-p.az, s = dx*p.ux+dz*p.uz; if (s < -1 || s > p.L+1) continue; const q = p.w-Math.abs(dz*p.ux-dx*p.uz); if (q > -8) d = Math.min(d, q > 0 ? q : -q-.5); } return d; }; }; // pretiles
