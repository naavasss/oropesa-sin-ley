// Pistas deportivas de la calle Ferial: sitio, vallas con sus puertas, caminos y árboles. Se construyen en mod.js; el terreno se allana en mapa.js.
{ const P = PISTAS, dm = L => L.flatMap(([a, b]) => P.p(a, b).map(v => Math.round(v*10))), [F, B] = P.L;
  // fuera la mancha verde y las dos tapias de piedra que ocupaban el sitio
  OROPESA.deporte = OROPESA.deporte.slice(0, 2);
  OROPESA.muros = OROPESA.muros.filter(([, a, o]) => !(o && o.k == 'bajo' && a.every((v, i) => i % 2 || Math.hypot(...P.a(v/10, a[i+1]/10).map((q, k) => Math.max(0, Math.abs(q)-(k ? 17 : 25)))) < 1)));
  const x0 = -22, x1 = 22, z0 = F.bz-F.hz, z1 = F.bz+F.hz; P.valla = [[x0, 4.2, x0, z1, x1, z1, x1, z0, -12.4, z0], [-14.4, z0, x0, z0, x0, 2]]; // puertas: por la acera (oeste) y a las gradas (norte)
  P.vallaB = [[B.bx-B.hx, B.bz-B.hz, B.bx+B.hx, B.bz-B.hz], [B.bx+B.hx, B.bz-B.hz, B.bx+B.hx, B.bz+3]];
  const par = a => { const L = []; for (let i = 0; i < a.length; i += 2) L.push([a[i], a[i+1]]); return L; };
  OROPESA.vallas = [...P.valla, ...P.vallaB].map(a => dm(par(a)));
  P.gradas = { x0: -5, x1: 19, z0: -15.6, z1: -12.6 }; OROPESA.vallas.push(dm([[-5, -13.1], [19, -13.1]]), dm([[-5, -13.9], [19, -13.9]]), dm([[-5, -14.7], [19, -14.7]]), dm([[-5, -15.3], [19, -15.3]]));
  P.farolas = [[-23.2, -12.6], [23.2, -12.6], [-23.2, 9.2], [23.2, 9.2], [B.bx-B.hx-1.2, B.bz-5.4]]; P.bancos = [[14.6, -20, 1], [14.6, -26, 1], [-24.6, -8.5, 1]]; P.papeleras = [[-7.4, -11.9], [14.4, -23], [-24.4, 0]];
  const caja = (a, b, c, d) => dm([[a, b], [c, b], [c, d], [a, d]]);
  P.extra = [...P.farolas.map(([a, b]) => [...P.p(a, b), .25]), ...P.papeleras.map(([a, b]) => [...P.p(a, b), .3]), ...[-20, 20].flatMap(a => [-1.55, 1.55].map(b => [...P.p(a, F.bz+b), .15])), [...P.p(B.bx, B.bz-6.35), .3]];
  OROPESA.topesExtra = [...(OROPESA.topesExtra || []), ...P.extra];
  const q = OROPESA.parque || (OROPESA.parque = { suelos: [], arboles: [], cosas: [] });
  q.suelos.push(['losa', '#d3cab8', .5, [caja(-24.4, -12.4, -22.2, 11.4)]], ['losa', '#d3cab8', .5, [caja(-24.4, -14.4, 19.8, -11.6)]], ['losa', '#d3cab8', .5, [caja(-7.4, -30.4, -4.7, -14.4)]]);
  for (const [a, b, e] of [[-27, 4, 1], [-27.4, -4, .9], [-15, -17.4, 1.05], [-11, -20.5, .95], [17.6, -19, .9], [16.5, -30, 1], [25.5, -4, 1.1], [26.2, 4.5, .95]]) { const [x, z] = P.p(a, b); q.arboles.push([x*10, z*10, 'copa', e]); }
  P.zona = [caja(x0, z0, x1, z1), caja(B.bx-B.hx, B.bz-B.hz, B.bx+B.hx, B.bz+B.hz)]; OROPESA.patios = [...(OROPESA.patios || []), ...P.zona.map(a => [a]), [caja(-24.4, -15.8, 19.8, -11.6)]]; }
