// Cómo se mueven los vehículos: motor con marchas, neumáticos que agarran lo que pueden, peso, saltos, pinchazos y abolladuras.
// Se carga detrás de mundo.js. Velocidades en metros por segundo (20 m/s son 72 km/h).

const TRASERA = { dep: 1, gt: 1, cla: 1, limo: 1, pickup: 1, pol: 1, camper: 1 }; // los que empujan por detrás se cruzan antes
const NMAR = V => V.mo ? 5 : V.vmax < 17 ? 3 : 5, topeMar = (V, i) => Math.pow((i+1)/NMAR(V), .85)*1.05;
const pericia = c => c == J.coche && window.HAB ? HAB.v('volante')/100 : 0;
// aceleración lateral que aguantan las ruedas (m/s²)
function agarreDe(c) { return c.V.agarre*2.55*mojado()*(c == J.coche && J.tierra && !c.V.alt ? .74 : 1)*(c.pin ? .68 : 1)*(1+.12*pericia(c)); }

function caja(c, dt, vm, gas) { // caja de cambios: revoluciones de 0 a 1 y un tirón al cambiar
  const V = c.V, n = NMAR(V), av = Math.abs(c.v); c.mar = c.mar || 0; c.cam = Math.max(0, (c.cam || 0)-dt);
  let r = av/(vm*topeMar(V, c.mar)); if (r > .95 && c.mar < n-1 && !c.cam && gas) { c.mar++; c.cam = .17; } else if (c.mar > 0 && !c.cam && av/(vm*topeMar(V, c.mar-1)) < .62) { c.mar--; c.cam = .1; }
  r = av/(vm*topeMar(V, c.mar)); c.rpm = mez(c.rpm || .15, lim(.16+.84*r+(gas && av < 3 ? .3 : 0), .15, 1.05), 1-Math.exp(-dt*12));
  return (.84+.34*Math.sin(Math.PI*Math.min(1, r+.12)))*(1-.1*c.mar)*(c.cam ? .3 : 1); }

function fisica(c, dt, gas, freno, dir, mano) {
  const V = c.V; let av = Math.abs(c.v); dir = lim(dir, -1, 1); const suelo = !c.aire, tocado = c.vida/V.vida, yo = c == J.coche;
  // volante: va más duro cuanto más rápido; con una rueda pinchada o el coche destrozado tira hacia un lado
  if (c.pin && av > 4) dir = lim(dir+c.pin*.16, -1, 1); if (tocado < .3 && av > 6) dir = lim(dir+Math.sin(reloj*1.7+c.x*.05)*.1, -1, 1);
  c.g = mez(c.g, dir, 1-Math.exp(-dt*(dir ? 7.5-2.6*lim(av/30, 0, 1) : 10)));
  const mu = agarreDe(c), vm = V.vmax*(tocado < .3 ? .72 : tocado < .6 ? .9 : 1)*(c.pin ? .62 : 1), pend = (alto(c.x+Math.sin(c.va)*2, c.z+Math.cos(c.va)*2)-alto(c.x, c.z))/2, par = caja(c, dt, vm, gas);
  if (suelo) {
    if (gas && !freno) { if (c.v < 0) c.v += Math.min(13, mu)*dt; else { if (V.pedal && yo) { J.ali = Math.max(0, J.ali-dt*(av > 8 ? 9 : 3)*(1-.5*HAB.v('resistencia')/100)); HAB.sube('resistencia', dt*.04); if (J.ali < 6) gas = .45; } const a = V.ac*.84*par*Math.max(0, 1-Math.pow(c.v/vm, 2.2))*(typeof gas == 'number' ? gas : 1); c.v += Math.min(a, mu)*dt; c.quema = c.v < 5 && a > mu*.72; } }
    else { c.quema = false; if (freno) c.v = c.v > .4 ? Math.max(0, c.v-Math.min(15, mu*.98)*dt) : Math.max(-7, c.v-7*dt); else c.v -= Math.sign(c.v)*Math.min(Math.abs(c.v), (.55+.3*av)*dt); }
    if (mano) c.v -= Math.sign(c.v)*Math.min(Math.abs(c.v), 6.5*dt);
    c.v -= 6.5*pend*dt*(av > .6 || gas ? 1 : 0); if (c.v > vm) c.v -= (c.v-vm)*1.2*dt;
  }
  av = Math.abs(c.v); const sg = c.v < 0 ? -1 : 1;
  // giro: despacio manda la dirección; deprisa manda el agarre, y si te pasas el coche se va de morro
  const L = V.hl*1.22, quiere = av/L*Math.tan(c.g*.6*(V.giro/2.1))*sg, tope = mu*(mano ? 1.75 : 1.12)/Math.max(av, 3.2); let yr = lim(quiere*(mano && av > 5 ? 1.5 : 1), -tope, tope);
  if (yo && TRASERA[c.tipo] && gas && av > 5 && av < 17 && Math.abs(c.g) > .55) yr *= 1.14;
  if (!suelo) yr = c.yr || 0; c.yr = mez(c.yr || 0, yr, 1-Math.exp(-dt*(suelo ? 10 : 1)));
  let ang = angulo(c.a-c.va); if (suelo && av > 3 && !mano) c.a -= lim(ang, -.6, .6)*dt*1.5; // las ruedas enderezan el coche
  c.a += c.yr*dt;
  // el morro apunta a un sitio y la inercia a otro: la diferencia la corrigen las ruedas, hasta donde dé el agarre
  ang = angulo(c.a-c.va); if (Math.abs(ang) > Math.PI*.58 && av > 1) { c.va = angulo(c.va+Math.PI); c.v = -c.v; ang = angulo(c.a-c.va); }
  if (suelo) { const lat = mu*(mano ? .5 : freno && av > 12 ? .86 : 1)/Math.max(av, .8)*dt, q = lim(ang*(1-Math.exp(-dt*13)), -lat, lat); c.va += q; c.v -= Math.sign(c.v)*Math.min(Math.abs(c.v), Math.abs(Math.sin(ang))*mu*.62*dt); }
  c.dr = mez(c.dr, av > 4 && suelo ? lim((Math.abs(ang)-.1)/.32, 0, 1) : 0, 1-Math.exp(-dt*9)); c.mano = !!mano;
  // marcas, humo y polvo
  if (Math.hypot(c.x-foco.x, c.z-foco.z) < 60) { const der = suelo && !V.mudo && (c.dr > .3 || freno && av > 11 && c.v > 0 || c.quema && yo), pol = yo && J.tierra; for (const k of V.mo ? [0] : [-1, 1]) huella(c, k, der && !pol); const bx = c.x-Math.sin(c.a)*1.3, bz = c.z-Math.cos(c.a)*1.3; if (der && Math.random() < dt*(LLU.k > .3 ? 8 : 26)) humo(bx+azar(.7, -.7), c.y+.2, bz+azar(.7, -.7), pol ? '#b99b6b' : LLU.k > .3 ? '#cfd8df' : '#e2d8c8', 1, .7, .7); else if (pol && av > 6 && Math.random() < dt*av) humo(bx, c.y+.15, bz, '#c2a678', 1, .8, .9); if (c.pin && av > 6 && Math.random() < dt*20) chispa(c.x+Math.cos(c.a)*c.pin*V.hw, c.y+.08, c.z-Math.sin(c.a)*c.pin*V.hw, '#ffd27a', 1, 2.5); if (yo && c.dr > .55 && av > 9) HAB.sube('volante', dt*.35); }
  const x0 = c.x, z0 = c.z; c.x += (Math.sin(c.va)*c.v+c.kx)*dt; c.z += (Math.cos(c.va)*c.v+c.kz)*dt; c.a += c.kw*dt; c.va += c.kw*dt*.6; const k = Math.exp(-dt*4.4); c.kx *= k; c.kz *= k; c.kw *= Math.exp(-dt*5.5); if (!V.mo) { const hl = (V.hl || 2)*(c.v < 0 ? -1 : 1), fx = Math.sin(c.a)*hl, fz = Math.cos(c.a)*hl; const lx = Math.cos(c.a)*V.hw*.8, lz = -Math.sin(c.a)*V.hw*.8, pisa = (x, z) => enEscalera(x+fx, z+fz) || enEscalera(x+fx+lx, z+fz+lz) || enEscalera(x+fx-lx, z+fz-lz); if (pisa(c.x, c.z) && !pisa(x0, z0)) { c.x = x0; c.z = z0; if (Math.abs(c.v) > 3) { choque(c, Math.min(9, Math.abs(c.v)*.6), x0+fx, z0+fz); if (yo) nota('Por las escaleras, a pie o en dos ruedas', 2); } c.v *= -.22; } } pared(c, dt); vertical(c, dt);
  // encajado en una esquina: si las ruedas giran pero el coche no avanza, se queda sin velocidad (y así se puede salir marcha atrás)
  if (Math.abs(c.v) > 1.2 && Math.hypot(c.x-x0, c.z-z0) < Math.abs(c.v)*dt*.35) { c.tope = (c.tope || 0)+dt; if (c.tope > .1) c.v *= Math.exp(-dt*14); } else c.tope = 0; }

// alto y bajo: si la calle cae más deprisa que la gravedad, el coche vuela y luego aterriza con su golpe
function vertical(c, dt) { const s = alto(c.x, c.z), G = 13; if (!(dt > 0) || Math.abs(s-c.y) > 3) { c.y = s; c.vs = c.vy = 0; c.aire = false; return; }
  if (c.aire) { c.vy -= G*dt; c.y += c.vy*dt; c.tA += dt; if (c.y <= s) { const g = Math.max(0, (c.vs || 0)-c.vy); c.y = s; c.aire = false; c.vs = 0; c.sv = (c.sv || 0)-Math.min(1.6, g*.28); if (c.tA > .18 && Math.hypot(c.x-foco.x, c.z-foco.z) < 40) { ruido(Math.min(.5, g*.07), 260, .16, 0); if (c == J.coche) { temblor = Math.max(temblor, Math.min(.28, g*.03)); if (g > 5.5) hiereVeh(c, (g-5.5)*4, ''); if (c.tA > .85) nota(`¡Vaya salto! ${c.tA.toFixed(1).replace('.', ',')} s en el aire`, 3); } } } return; }
  // vs sigue con retraso la velocidad vertical del suelo: si el suelo se hunde más rápido que lo que tarda en caer, se despega
  const vg = (s-c.y)/dt; c.vs = c.vs || 0; if (Math.abs(c.v) > 11 && c.vs-vg > G*.115) { c.aire = true; c.tA = 0; c.vy = lim(c.vs, -2, 6); c.y = Math.max(s, c.y+c.vy*dt); return; } c.vs = mez(c.vs, lim(vg, -9, 9), 1-Math.exp(-dt*8.5)); c.y = s; }

// la carrocería cuelga de muelles: cabecea al frenar, se tumba en las curvas y rebota
function pintaVeh(c, dt) { const m = c.m, sx = Math.sin(c.a), cz = Math.cos(c.a), V = c.V; m.position.set(c.x, c.y, c.z);
  const dd = dt > 0 ? lim((c.v-(c.v0 ?? c.v))/dt, -20, 20) : 0, da = dt > 0 ? angulo(c.a-(c.a0 ?? c.a))/dt : 0; c.v0 = c.v; c.a0 = c.a;
  if (dt > 0) { const n = Math.ceil(dt/.02), h = dt/n, lat = lim(da*c.v, -17, 17), pes = V.alt ? 1.35 : 1, ob = V.mo ? -lim(Math.atan(lat/10), -.8, .8)*.85 : lat*.0068*pes, op_ = -dd*.0062*pes; for (let i = 0; i < n; i++) { if (V.mo) c.inc = mez(c.inc, ob, 1-Math.exp(-h*8)); else { c.iv = (c.iv || 0)+((ob-c.inc)*150-(c.iv || 0)*13)*h; c.inc += c.iv*h; } c.pv = (c.pv || 0)+((op_-c.pit)*140-(c.pv || 0)*12)*h; c.pit += c.pv*h; c.sv = (c.sv || 0)+(-(c.sus || 0)*190-(c.sv || 0)*13)*h; c.sus = lim((c.sus || 0)+c.sv*h, -.11, .09); } c.inc = lim(c.inc, V.mo ? -.8 : -.2, V.mo ? .8 : .2); c.pit = lim(c.pit, -.16, .16);
    const cu = c.aire ? lim(-c.vy*.03, -.16, .2) : -Math.atan((alto(c.x+sx*1.3, c.z+cz*1.3)-alto(c.x-sx*1.3, c.z-cz*1.3))/2.6); c.cab = mez(c.cab, cu, 1-Math.exp(-dt*(c.aire ? 3 : 12))); }
  m.rotation.set(c.cab, c.a, V.mo ? c.inc : 0); m.caja.rotation.z = (V.mo ? 0 : c.inc)+(c.pin ? c.pin*.035 : 0); m.caja.rotation.x = c.pit; m.caja.position.y = (c.sus || 0)+(c.ocup && !c.quemado ? Math.sin(reloj*50+c.x)*.005 : 0); if (m.con) m.con.visible = !!c.ocup && !c.quemado; if (m.dir) m.dir.rotation.y = c.g*(V.mo ? .3 : .22);
  for (const r of m.ruedas) { if (!(c.mano && !r.del)) r.m.rotation.x += (c.v+(c.quema && (TRASERA[c.tipo] ? !r.del : r.del) ? 14 : 0))*dt/r.r; if (r.del) r.p.rotation.y = c.g*.45; }
  if (m.luz) m.luz(!c.quemado && !!c.ocup && deNoche(horaAct), !c.quemado && !!c.ocup && (dd < -3.5 || c == J.coche && !!ent.b)); if (m.sirena) { const s = c.sirena && Math.sin(reloj*16) > 0; m.sirena[0].material.color.set(c.sirena ? (s ? '#4aa0ff' : '#0b2a6a') : '#123a8c'); m.sirena[1].material.color.set(c.sirena ? (s ? '#0b2a6a' : '#4aa0ff') : '#123a8c'); } }

/* ---- la chapa se abolla donde pega ---- */
let nAbo = 0; const NABO = ligero ? 3 : 8;
function abolla(c, x, z, f) { const b = c.m && c.m.chapa; if (!b || f < 5 || c.quemado || Math.hypot(c.x-foco.x, c.z-foco.z) > 45) return; if (c.abo && b.geometry != c.abo) { c.abo.dispose(); c.abo = null; c.abN = 0; nAbo--; } if ((c.abN || 0) > 9 || !c.abo && nAbo >= NABO) return;
  if (!c.abo) { const g0 = b.geometry.cerca || b.geometry; if (!g0.attributes.position.array) return; c.abo = b.geometry = g0.clone(); c.abo.cerca = undefined; nAbo++; } c.abN = (c.abN || 0)+1;
  const X = x-c.x, Z = z-c.z, co = Math.cos(c.a), si = Math.sin(c.a), px = lim(X*co-Z*si, -c.V.hw, c.V.hw), pz = lim(X*si+Z*co, -c.V.hl, c.V.hl), R2 = .5+Math.min(.5, f*.03), h = Math.min(.2, f*.012), P = c.abo.attributes.position, N = c.abo.attributes.normal, nk = N.array instanceof Float32Array ? 1 : N.array instanceof Int8Array ? 127 : 32767, l0 = Math.hypot(px, pz) || 1;
  for (let i = 0; i < P.count; i++) { const vx = P.getX(i), vy = P.getY(i), vz = P.getZ(i), d = Math.hypot(vx-px, (vy-.62)*.8, vz-pz); if (d > R2) continue; const k = (1-d/R2)**2, r = Math.sin(vx*23+vy*31+vz*19); P.setXYZ(i, vx-px/l0*h*k*(1+r*.35), vy+r*h*.25*k, vz-pz/l0*h*k*(1+r*.35)); for (let j = 0; j < 3; j++) N.array[i*3+j] = lim(N.array[i*3+j]+Math.sin(vx*41+vy*17+vz*29+j*2.1)*.55*k*nk, -nk, nk); }
  P.needsUpdate = N.needsUpdate = true; if (f > 9) for (let i = 0; i < 5; i++) particula(x, c.y+.7, z, azar(4, -4), azar(4, 1.5), azar(4, -4), azar(.8, .4), .12, i % 2 ? '#dfe8ee' : c.col || '#777777', 1, 13, 0); }
{ const q = quitaVeh; quitaVeh = c => { q(c); if (c.abo) { c.abo.dispose(); c.abo = null; nAbo--; } }; }
function pincha(c, de) { if (!c || c.pin || c.quemado || c.V.vmax < 10) return; c.pin = Math.random() < .5 ? 1 : -1; if (Math.hypot(c.x-foco.x, c.z-foco.z) < 50) { ruido(.35, 2400, .3, 0); humo(c.x, c.y+.2, c.z, '#d8d2c6', 2, .6, .5); } if (c == J.coche) nota('¡Rueda pinchada! En el taller te la cambian', 4); }

/* ---- sin motor: bici, patinete y el burro del pueblo ---- */
Object.assign(ESPEC, {
  bici: { n: 'Bicicleta', vmax: 11.5, ac: 5.6, giro: 2.5, agarre: 5.4, masa: .3, r: .8, hw: .3, hl: .92, vida: 45, mo: 1, hz: [40, 1], mudo: 1, pedal: 1 },
  patinete: { n: 'Patinete', vmax: 8.5, ac: 5, giro: 2.5, agarre: 5, masa: .25, r: .7, hw: .28, hl: .7, vida: 35, mo: 1, hz: [40, 1], mudo: 1 },
  burro: { n: 'Burro Perejil', vmax: 7.5, ac: 5, giro: 2.4, agarre: 6, masa: 1.8, r: .9, hw: .4, hl: .95, vida: 100, mo: 1, hz: [40, 1], mudo: 1, burro: 1 } });
{ const h = hiereVeh; hiereVeh = function(c, d, de) { if (!c.V.mudo || c.remoto) return h(c, d, de); if (c.V.burro) { if (d > 3 && c == J.coche && !(c.enf > reloj)) { c.enf = reloj+3; bocina('burro', .07); baja(true); tumbaJ(-Math.sin(c.a)*3, -Math.cos(c.a)*3, 3.6, 4); nota('El burro te ha tirado', 3); } return; } c.vida -= d; if (c.vida <= 0 && !c.quitado) { if (c == J.coche) baja(true); humo(c.x, c.y+.5, c.z, '#cfc8ba', 4); quitaVeh(c); } }; }
{ const b = bocina; bocina = function(t, v) { if (t == 'burro') { if (reloj < (b.t || 0)) return; b.t = reloj+1.6; for (let i = 0; i < 3; i++) { pitido(520-i*20, .2, i*.46, 'sawtooth', v*1.1); pitido(250-i*12, .26, i*.46+.2, 'sawtooth', v*1.3); } } else if (t == 'bici' || t == 'patinete') { pitido(2350, .12, 0, 'sine', v*1.6); pitido(2350, .25, .16, 'sine', v*1.6); } else b(t, v); }; }
{ const p = pintaVeh; pintaVeh = function(c, dt) { p(c, dt); if (!c.V.burro || !(dt > 0)) return; const v = Math.abs(c.v); c.fp = (c.fp || 0)+dt*(2+v*1.9); for (const q of c.m.patas || []) q.p.rotation.x = Math.sin(c.fp+q.f)*q.k*lim(v/2.4, 0, 1); c.m.caja.position.y += Math.abs(Math.sin(c.fp))*.035*lim(v/3, 0, 1); c.m.rotation.z *= .3; if (v > 1 && c == J.coche && (c.pz = (c.pz || 0)+dt*v) > 1.5) { c.pz = 0; ruido(.09, 900, .04, 0); } }; }
