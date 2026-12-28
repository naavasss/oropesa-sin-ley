// Escala real: 1 unidad de juego = 1 metro de verdad. Los planos de datos.js, relieve.js, repaso.js, castillo.js y tierra.js están dibujados una vez y media
// más grandes; aquí se pasan a su tamaño. Se carga después de ellos y antes de mapa.js. catastro.js y fachadas.js, que van después, usan las mismas dos funciones.
const REAL = 1/1.5;
const aReal = a => { for (let i = 0; i < a.length; i++) typeof a[i] == 'number' ? a[i] *= REAL : aReal(a[i]); return a; }; // listas de puntos, a cualquier hondura
const aRealXZ = (q, i = 0) => { q[i] *= REAL; q[i+1] *= REAL; return q; };                                              // solo dos coordenadas de una ficha
{ const O = OROPESA;
  for (const k of ['deporte', 'agua', 'via', 'pavi', 'prado', 'abierto', 'rampa', 'muralla', 'arboles', 'olivos']) if (O[k]) aReal(O[k]);
  for (const c of O.calles) { aReal(c[1]); aReal(c[2]); }
  for (const c of O.casas) aReal(c[4]);
  for (const m of O.muros) aReal(m[1]);
  for (const p of O.pistas) { aReal(p.p); aReal(p.w); }
  for (const A of [O.alt, O.suelo]) { A.x0 *= REAL; A.z0 *= REAL; A.paso *= REAL; }
  for (const e of O.escal || []) { aRealXZ(e); for (const i of [4, 5, 7, 8, 9]) e[i] *= REAL; e[10] = Math.max(1, Math.round(e[10]*.8)); }
  const P = O.parque; if (P) { for (const s of P.suelos) aReal(s[3]); for (const a of P.arboles) aRealXZ(a); for (const c of P.cosas) { aRealXZ(c, 1); if (c[0] == 'pergola') { c[4] *= REAL; c[5] = Math.round(c[5]*REAL); } if (c[0] == 'estanque') c[4] *= REAL; } }
}
