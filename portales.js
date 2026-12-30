// El soportal de la Plaza del Navarro: aquí se abre el hueco para poder entrar. La obra (paredes, vigas, banco, columnas) está en pueblo.js → soportal().
if (SOPORTAL.listo) { const S = SOPORTAL; S.on = true; const c0 = campo, BANCO = .5;
  campo = function(x, z) { const d0 = c0(x, z); if (Math.abs(x-S.x) > 12 || Math.abs(z-S.z) > 9) return d0; const [u, d] = S.uv(x, z); if (d < -1.4 || d > S.D+.3 || u < S.L-.5 || u > S.R+.5) { let q = d0; if (d > -3) for (const k of S.cols) q = Math.min(q, Math.hypot(u-k, d-.17)-.14); return q; }
    let q = Math.max(d0, Math.min(u-S.L-BANCO, S.R-BANCO-u, S.D-BANCO-d, d+1.4)); for (const k of S.cols) q = Math.min(q, Math.hypot(u-k, d-.17)-.14); return q; };
  for (const u of S.luces) { const [x, z] = S.en(u, -2.4); GRAFICA.foco({ x, y: S.y+2.5, z, r: 9, c: '#ffd9a0', k: 1.3, si: () => deNoche(horaAct) && !GRAFICA.interior }); } 
  // de día, la claridad que rebota del suelo de la plaza
  for (const u of [-2.2, 1.4, 5]) { const [x, z] = S.en(u, -1.5); GRAFICA.foco({ x, y: S.y+1.3, z, r: 7.5, c: '#fff0de', k: .72, si: () => !deNoche(horaAct) && !GRAFICA.interior }); }
}
