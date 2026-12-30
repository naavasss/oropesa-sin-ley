/* ==========================================================================
   MOD PERSONALIZADO OROPESA SIN LEY v5
   - Fix definitivo barra de vida (Katy): cero parpadeo y cura/respawn correcto
   - Pistas de la Calle Ferial (fútbol sala y baloncesto 3x3) + Santi
   - Lagartera fuera del pueblo, al oeste en el borde del mapa al final de Calle Lagartera (4 casas chuecas)
   - Gabriel (El Medievo / Peña el Jaleo): misión "El altavoz secuestrado" + barra libre en El Medievo
   - Todo lo anterior: Katy, Gusi (ratio bajo), Peña el Jaleo (interior 3D hormigón y uralita),
     DJ Herrero (Micrófono), Bazar Aliko, Doner Kebab, El Medievo (Ángel calvo + Gabriel),
     El Cuchi-Trill (Daniela), Carrasquilla, Las Alicias, Testigos del CuttySark,
     5 coches nuevos, 2 garajes extra y 4 negocios comprables
   ========================================================================== */
(() => {
  if (window.__MOD_OROPESA_V5) return;
  window.__MOD_OROPESA_V5 = true;

  try {
    /* ---- 0. CSS para que la barra de vida nunca desborde ni parpadee ---- */
    if (!document.getElementById('mod-oropesa-css')) {
      const st = document.createElement('style');
      st.id = 'mod-oropesa-css';
      st.textContent = '#barras i{overflow:hidden}';
      document.head.appendChild(st);
    }

    /* ---- 1. Aspectos y voces ---- */
    Object.assign(ASPECTO, {
      katy:     { camisa: '#5a5547', abierta: '#7d7868', pan: '#3b372f', zap: '#2a221c', pelo: '#3a3026', barba: 1, piel: '#c89270' },
      gusi:     { camisa: '#c94a28', capucha: 1, pan: '#2d3542', zap: '#e8e4d8', pelo: '#261a12', gorra: '#1f2326' },
      herrero:  { camisa: '#1c1e24', abierta: '#3a78c9', pan: '#1a1c22', zap: '#f4f1ea', pelo: '#1a1614', gafas: 1, tupe: 1, cadena: 1 },
      santi:    { cara: 'santi', camisa: '#24507f', capucha: 1, pan: '#1c2650', raya: '#eceae4', zap: '#4a4d52', pelo: '#1d1512', piel: '#e2a88c', bandolera: '#17181b', reloj: 1 },
      aitana:   { camisa: '#d95b82', pan: '#2b3a55', zap: '#f0ece2', pelo: '#2b1b12', coleta: 1, piel: '#e0b294' },
      angel:    { camisa: '#f4f1ea', abierta: '#23262b', pan: '#1f2226', zap: '#151412', pelo: '#3a3026', calvo: 1, piel: '#d8a686' },
      gabriel:  { cara: 'gabriel', camisa: '#f0cf2a', vivo: '#1f8a4c', estampa: ['BRASIL', '#14713c'], manga: 'corta', pan: '#232730', zap: '#f4f1ea', pelo: '#120e0d', piel: '#86563a' },
      daniela:  { camisa: '#b8256a', manga: 'corta', pan: '#1b1b22', zap: '#e8d8b0', pelo: '#16110e', coleta: 1, piel: '#9e6b4a' },
      kebab:    { camisa: '#f4f1ea', abierta: '#b83227', pan: '#23262b', zap: '#1a1816', pelo: '#181412', barba: 1, piel: '#b3825c' },
      aliko:    { camisa: '#d43a2a', pan: '#262b33', zap: '#1a1a1c', pelo: '#141416', gafas: 1, piel: '#e2c09a' },
      carrasq:  { camisa: '#2f6b8a', abierta: '#e8e2d0', pan: '#2d323a', zap: '#1f1c1a', pelo: '#4a433d', gorra: '#1f2326', piel: '#d4a17e' },
      // los Testigos del CuttySark
      alejandro: { cara: 'alejandro', camisa: '#8d9093', capucha: 1, cremallera: '#5f6469', vivo: '#2340b5', pan: '#17181b', zap: '#121316', pelo: '#1b181a', piel: '#d6a080' },
      blanco:    { cara: 'blanco', camisa: '#1d3557', plumas: ['#56b4da', '#3f90be', '#25557f', '#1a3150'], forro: '#17181c', pan: '#212c4a', zap: '#f4f4f1', pelo: '#231b18', piel: '#e6b8a2' },
      vazquez:   { cara: 'vazquez', camisa: '#1b1c20', plumas: ['#23252d', '#191a21'], forro: '#303137', cremallera: '#08080a', pan: '#131316', zap: '#3b3c41', pelo: '#54463a', piel: '#e4b49a' }
    });
    Object.assign(VOZ, {
      Pedri: 128, Miguel: 176, Katy: 132, Gusi: 215, 'DJ Herrero': 162, Santi: 118, Aitana: 255,
      Ángel: 145, Gabriel: 158, Daniela: 248, 'Doner Kebab': 138,
      Aliko: 195, Carrasquilla: 140, Alejandro: 150, Blanco: 172, 'Vázquez': 188
    });

    /* ---- Utilidades ---- */
    const cercaSeguro = (x, z, hueco = 1.0, maxDist = 20) => {
      const p = cerca(x, z, hueco);
      if (p && Math.hypot(p.x - x, p.z - z) <= maxDist) return p;
      return { x, z };
    };
    const creaCaja = (g, w, h, d, x, y, z, m, sombra = false) => {
      if (m.color && !m.userData.lin) { m.color.convertSRGBToLinear(); m.userData.lin = true; } // sin esto los colores salían lavados
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      if (sombra) { o.castShadow = true; o.receiveShadow = true; }
      else o.receiveShadow = true;
      g.add(o);
      return o;
    };
    // construcciones con los mismos materiales que el pueblo: mampostería, cal, teja, madera…
    const levanta = (f, x, y, z, a = 0, sombra = true, destino = E) => {
      const o = new Obra(0, true); o.en(x, y, z, a); f(o);
      return o.mallas(material, sombra).map(m => { destino.add(m); return m; });
    };
    const brillo = (f, x, y, z, a = 0, destino = E) => { // tubos de luz, bombillas y pantallas
      const o = new Obra(0, false); o.en(x, y, z, a); f(o);
      return o.mallas(mBrillo, false).map(m => { destino.add(m); return m; });
    };
    const mBrillo = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const VIDRIOS = ['#2f6a3a', '#7a4a1c', '#8c2f22', '#2f5f96', '#c9a24a', '#d8dcd6', '#3b2a1c'];
    const botella = (o, x, y, z, k) => { const c = VIDRIOS[k % 7], h = .2 + (k * 7 % 5) * .012, r = .036 + (k * 3 % 4) * .004; o.tubo(x, y, z, r, r, h * .7, 8, c); o.tubo(x, y + h * .7, z, r, .013, h * .2, 8, c); o.tubo(x, y + h * .9, z, .013, .013, h * .28, 6, k % 3 ? '#d9d2bc' : '#b58a2a'); o.tubo(x, y + h * .18, z, r + .002, r + .002, h * .32, 8, ['#efe6cf', '#e6d9a8', '#d8c9b0'][k % 3]); };
    const vaso = (o, x, y, z, c = '#e2b23a') => { o.tubo(x, y, z, .032, .038, .11, 8, c); o.tubo(x, y + .11, z, .038, .04, .025, 8, '#f6f1e2'); };
    const sofa = (o, x, z, w, l, col, s) => { const c2 = claro(col, .8); o.bisel(x, .08, z, w, .3, l, c2, .05); const n = Math.round(l / 1.25); for (let i = 0; i < n; i++) o.bisel(x + s * .08, .36, z - l / 2 + (i + .5) * l / n, w - .3, .17, l / n - .04, col, .06); for (let i = 0; i < n; i++) o.bisel(x - s * (w / 2 - .13), .38, z - l / 2 + (i + .5) * l / n, .24, .56, l / n - .04, col, .07); for (const q of [-1, 1]) { o.bisel(x, .3, z + q * (l / 2 - .1), w, .38, .2, c2, .06); for (const k of [-1, 1]) o.caja(x + k * (w / 2 - .12), 0, z + q * (l / 2 - .14), .07, .09, .07, '#1a1714'); } };
    const taburete = (o, x, z, col) => { for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785, c = Math.cos(a), s = Math.sin(a); o.geo(new THREE.CylinderGeometry(.018, .022, .56, 6), '#3a2a1e', x + c * .15, .27, z + s * .15, s * -.16, 0, c * .16); } o.geo(new THREE.TorusGeometry(.17, .012, 5, 16), '#8d8f92', x, .2, z, Math.PI / 2); o.tubo(x, .53, z, .27, .28, .035, 14, '#4a3322'); o.tubo(x, .565, z, .28, .25, .06, 14, col); };
    const lampara = (o, b, x, y, z, techo, c = '#26282b') => { o.caja(x, y + .2, z, .015, techo - y - .2, .015, '#141414'); o.tubo(x, y, z, .2, .05, .2, 12, c); b.tubo(x, y - .035, z, .055, .07, .09, 8, '#ffe2a8'); };
    const sdfRectInterior = (x, z, x0, x1, z0, z1) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const sdfCajaRot = (x, z, cx, cz, hw, hd, rotY) => {
      // Distancia positiva fuera de la caja rotada, negativa dentro
      const c = Math.cos(rotY), s = Math.sin(rotY);
      const dx = x - cx, dz = z - cz;
      const lx = Math.abs(dx * c - dz * s) - hw;
      const lz = Math.abs(dx * s + dz * c) - hd;
      return (lx > 0 && lz > 0) ? Math.hypot(lx, lz) : Math.max(lx, lz);
    };

    /* ---- 2. Arma nueva: El Micrófono ---- */
    ARMAS.micro = { n: 'Micrófono', dano: 65, cad: .34, alc: 2.5, carg: 1, res: 1 };
    if (!ORDEN.includes('micro')) ORDEN.splice(1, 0, 'micro');
    CORTAS.micro = 1;
    {
      const armaOrig = FIGURAS.arma;
      const mMango = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: .45, metalness: .3 });
      const mReja  = new THREE.MeshStandardMaterial({ color: '#cfd4da', roughness: .25, metalness: .85 });
      const mAro   = new THREE.MeshStandardMaterial({ color: '#d9a42a', roughness: .3, metalness: .8 });
      FIGURAS.arma = k => {
        if (k != 'micro') return armaOrig(k);
        const g = new THREE.Group();
        const mango = new THREE.Mesh(new THREE.CylinderGeometry(.024, .018, .22, 10), mMango);
        mango.rotation.x = Math.PI / 2; mango.position.set(0, .02, .06);
        const aro = new THREE.Mesh(new THREE.TorusGeometry(.032, .006, 6, 14), mAro);
        aro.position.set(0, .02, .18);
        const bola = new THREE.Mesh(new THREE.SphereGeometry(.044, 12, 10), mReja);
        bola.position.set(0, .02, .21);
        g.add(mango, aro, bola);
        return g;
      };
    }
    const atacaOrig = ataca;
    ataca = function(dt) {
      if (J.arma != 'micro') return atacaOrig(dt);
      const w = ARMAS.micro;
      J.t -= dt;
      let disp = false, pega = false;
      if (!ent.f || J.t > 0 || J.coche) return { disp, pega };
      J.t = w.cad; pega = true;
      let m = null;
      for (const [o] of objetivos()) {
        const d = dist(o, J);
        if (d < (o.V && o.tipo != null ? 2.8 : w.alc) && Math.abs(angulo(Math.atan2(o.x - J.x, o.z - J.z) - J.a)) < 1.2 && (!m || d < m[0])) m = [d, o];
      }
      if (m) {
        const o = m[1];
        J.a = Math.atan2(o.x - J.x, o.z - J.z);
        golpe(.5);
        pitido(1850, .09, 0, 'sine', .07);
        pitido(920, .12, .04, 'triangle', .06);
        chispa(o.x, alto(o.x, o.z) + 1.2, o.z, '#9fd4ff', 5, 3);
        if (o.est) { hierePas(o, w.dano, J.x, J.z, 'J'); delito(.5); espanta(o.x, o.z, 12); }
        else if (o.bando) { hiereActor(o, w.dano, 'J'); }
        else if (o.V) { hiereVeh(o, w.dano * .5, 'J'); }
      } else {
        pitido(1400, .05, 0, 'sine', .03);
        ruido(.07, 1200, .08, 0);
      }
      return { disp, pega };
    };

    /* ---- 3. Más variedad de coches (fix GENTE.coche) + carrito ---- */
    if (!ESPEC.carrito) {
      ESPEC.carrito = { n: 'Carrito de bebidas', vmax: 14, ac: 10, giro: 2.6, agarre: 7, masa: .5, r: .85, hw: .48, hl: .85, vida: 120, mo: 1, hz: [80, 2] };
    }
    const NUEVOS_BASE = { gt: 'dep', pickup: 'pic', camper: 2, rally: 0, limo: 'ber' };
    if (typeof GENTE != 'undefined') {
      if (GENTE.TIPOS) for (const k in NUEVOS_BASE) GENTE.TIPOS[k] = 1;
      const cocheOrig = GENTE.coche;
      GENTE.coche = (t, col) => {
        if (!(t in NUEVOS_BASE)) return cocheOrig(t, col);
        const m = cocheOrig(NUEVOS_BASE[t], col);
        if (t == 'gt') m.scale.set(1.06, .92, 1.04);
        else if (t == 'pickup') m.scale.set(1.03, 1.06, 1.02);
        else if (t == 'camper') m.scale.set(1.04, 1.08, 1.05);
        else if (t == 'rally') m.scale.set(1.04, .96, 1.0);
        else if (t == 'limo') m.scale.set(1.02, 1, 1.12);
        return m;
      };
    }
    Object.assign(ESPEC, {
      gt:     { n: 'Superdeportivo GT', vmax: 40, ac: 20, giro: 2.45, agarre: 7.2, masa: 1.4, r: 1.4, hw: .98, hl: 2.15, vida: 125, hz: [66, 4.5] },
      pickup: { n: 'Pick-up 4x4', vmax: 27, ac: 13, giro: 2.0, agarre: 6.8, masa: 2.6, r: 1.5, hw: .97, hl: 2.52, vida: 185, hz: [34, 2.2], alt: .6 },
      camper: { n: 'Camper Van', vmax: 23.5, ac: 10, giro: 1.85, agarre: 5.8, masa: 2.5, r: 1.5, hw: .99, hl: 2.55, vida: 170, hz: [32, 2.1], alt: 1 },
      rally:  { n: 'Rally 4x4', vmax: 35, ac: 18.5, giro: 2.5, agarre: 8.4, masa: 1.3, r: 1.35, hw: .92, hl: 1.98, vida: 130, hz: [56, 3.8] },
      limo:   { n: 'Berlina VIP', vmax: 30, ac: 13.5, giro: 1.9, agarre: 6.0, masa: 2.1, r: 1.55, hw: .92, hl: 2.55, vida: 160, hz: [42, 2.6] }
    });
    Object.assign(PAGA, { gt: 1400, pickup: 550, camper: 480, rally: 1100, limo: 850 });

    for (const [t, col, x, z] of [
      ['gt',     '#d3202f', -145.3, 86.7],
      ['rally',  '#1f7ec2', 589.5, -286.5],   // Junto al final de Calle Ferial / Pistas de Santi
      ['pickup', '#2f5b46', 140, 506.7],
      ['camper', '#e8e6df', -90, -206.7],
      ['limo',   '#1d1f22', -223.3, -6.7]
    ]) {
      const p = hueco(x, z);
      try {
        const v = hazVeh(t, col, p.x, p.z, p.a);
        v.fijo = true;
        FIJOS.push({ t, c: col, x: p.x, z: p.z, a: p.a, v });
      } catch (e) { console.warn('[MOD] No se pudo crear vehículo', t, e); }
    }

    /* ---- 4. Coordenadas de las Pistas de Santi y de Lagartera (para colisiones SDF) ---- */
    // Pistas de la Calle Ferial: en su terreno, a la izquierda de la calle (ver PISTAS en mapa.js y pistas.js). Santi espera en la acera, junto a la puerta.
    const posPistas = { x: PISTAS.p(0, -.55)[0], z: PISTAS.p(0, -.55)[1] };
    const posSanti  = { x: PISTAS.p(-24.2, 6.5)[0], z: PISTAS.p(-24.2, 6.5)[1] };

    // Lagartera: FUERA del pueblo, al oeste en el borde del mapa al final de Calle Lagartera
    // (Calle Lagartera acaba en x=-598, z=347.3, donde acababa el mapa hasta la v13).
    const LAG = {
      entrada: { x: -600, z: 347.4 },
      centro:  { x: -643, z: 352.4 },
      casas: [
        { id: 'pajar',   n: 'el pajar chueco',       x: -622, z: 332.4, w: 5.8, h: 3.3, d: 4.6, rot:  0.29, teja: '#c9a44a', pared: '#dfd2b5', inc:  0.05 },
        { id: 'chabola', n: 'la chabola torcida',    x: -641, z: 372.4, w: 6.4, h: 3.7, d: 5.0, rot: -0.35, teja: '#a85a3a', pared: '#e4dac4', inc: -0.06 },
        { id: 'almacen', n: 'el almacén desvencijado', x: -657, z: 334.4, w: 6.8, h: 3.6, d: 5.2, rot:  0.21, teja: '#747a7f', pared: '#cfc8b8', inc:  0.04 },
        { id: 'aitana',  n: 'la casa vieja de la esquina', x: -664, z: 372.4, w: 6.2, h: 3.9, d: 5.0, rot: -0.24, teja: '#9c4c34', pared: '#e8dfc9', inc: -0.04 }
      ]
    };

    /* ---- 5. Gestor de interiores 3D DENTRO de MUNDO + colisiones SDF ---- */
    const calcFloorY = (cx, cz, hw, hd) => {
      let m = alto(cx, cz);
      for (const sx of [-hw, 0, hw]) {
        for (const sz of [-hd, 0, hd]) {
          const y = alto(cx + sx, cz + sz);
          if (y > m) m = y;
        }
      }
      return m + .18;
    };

    const INTERIORES = {
      medievo: {
        id: 'medievo', nombre: 'El Medievo', sub: 'Pide una copa a Ángel, habla con Gabriel o siéntate',
        cx: 495, cz: 330, hw: 9, hd: 8, spawnZ: 2.4, exitZ: 6.7, exitTxt: 'Salir a la Plaza del Navarro',
        ext: cercaSeguro(-174.7, 115.7, 1.0),
        obs: [
          [0, -4.6, 4.2, .65],
          [-4.6, 1.4, .75, .75],
          [4.6, 1.4, .75, .75]
        ],
        actores: [], floorY: 0
      },
      cuchi: {
        id: 'cuchi', nombre: 'El Cuchi-Trill', sub: 'Pide una copa a Daniela o siéntate en el reservado',
        cx: 540, cz: 330, hw: 9.5, hd: 8.5, spawnZ: 2.6, exitZ: 7.1, exitTxt: 'Salir a la calle',
        ext: sitio(300, 1300),
        obs: [
          [0, -5.0, 4.2, .65],
          [-8.2, 1.0, .6, 2.0],
          [8.2, 1.0, .6, 2.0]
        ],
        actores: [], floorY: 0
      },
      pena: {
        id: 'pena', nombre: 'Peña el Jaleo', sub: 'Habla con DJ Herrero o siéntate en los sofás',
        cx: 585, cz: 330, hw: 9, hd: 8, spawnZ: 2.4, exitZ: 6.7, exitTxt: 'Salir a la calle',
        ext: { x: 147.9, z: 516 },
        obs: [
          [0.4, -4.8, 1.35, .55],
          [4.2, -5.1, .75, .55],
          [-4.4, -4.9, 1.05, .55],
          [-7.8, 1.0, .6, 1.9],
          [7.8, 1.0, .6, 1.9]
        ],
        actores: [], floorY: 0
      }
    };
    for (const k in INTERIORES) {
      const r = INTERIORES[k]; r.cielo = { medievo: .6, cuchi: .5, pena: .62 }[k];
      r.floorY = calcFloorY(r.cx, r.cz, r.hw, r.hd);
    }

    function sdfInterior(r, x, z) {
      if (r.sdf) return r.sdf(x - r.cx, z - r.cz); // salas que no son rectangulares
      const dx = r.hw - Math.abs(x - r.cx);
      const dz = r.hd - Math.abs(z - r.cz);
      let d = Math.min(dx, dz);
      for (const [ox, oz, ohw, ohd] of r.obs) {
        const rx = Math.abs(x - (r.cx + ox)) - ohw;
        const rz = Math.abs(z - (r.cz + oz)) - ohd;
        const od = (rx > 0 && rz > 0) ? Math.hypot(rx, rz) : Math.max(rx, rz);
        if (od < d) d = od;
      }
      return d;
    }

    const buscaInteriorEn = (x, z, margen = 12) => {
      for (const k in INTERIORES) {
        const r = INTERIORES[k];
        if (Math.abs(x - r.cx) <= r.hw + margen && Math.abs(z - r.cz) <= r.hd + margen) return r;
      }
      return null;
    };

    // Colisión combinada: interiores + Pistas de Fútbol Sala (detrás última casa) + Lagartera (fuera al oeste)
    const campoOrig = campo;
    campo = function(x, z) {
      // 1. Interiores cerrados
      const r = buscaInteriorEn(x, z, 12);
      if (r) return sdfInterior(r, x, z);

      // 3. Lagartera fuera del pueblo (oeste, al final de Calle Lagartera en x=-598, z=347.3)
      if (x >= -686 && x <= -581 && z >= 310.4 && z <= 398.4) {
        // el mapa ya sigue por aquí: solo hay que sumar las 4 casas mal puestas al campo de alrededor
        let dLag = campoOrig(x, z);
        for (const c of LAG.casas) { const dc = sdfCajaRot(x, z, c.x, c.z, c.w * .5, c.d * .5, c.rot); if (dc < dLag) dLag = dc; }
        return dLag;
      }

      return campoOrig(x, z);
    };

    LUG.bar = { x: INTERIORES.medievo.ext.x, z: INTERIORES.medievo.ext.z }; // el bar de referencia del pueblo es El Medievo
    let interiorActual = null;
    let sentado = null, sentadoEn = -99;

    function entraInterior(id) {
      const r = INTERIORES[id];
      if (!r) return;
      sentado = null;
      if (J.coche) baja(true);
      fundido(() => {
        sentado = null;
        interiorActual = r;
        J.x = r.cx + (r.spawnX || 0); J.z = r.cz + r.spawnZ; J.y = r.floorY + (r.sube ? r.sube(J.x - r.cx, J.z - r.cz) : 0);
        const giro = r.spawnA ?? Math.PI; J.a = giro; J.dir = giro;
if (window.OSL && OSL.mira) OSL.mira(giro, r.sube ? .12 : -.12);
else camY = giro;
        aviso(r.nombre, r.sub);
      });
    }
    function salirInterior(id) {
      const r = INTERIORES[id] || interiorActual;
      sentado = null;
      fundido(() => {
        sentado = null;
        interiorActual = null;
        if (r && r.ext) { J.x = r.ext.x; J.z = r.ext.z; J.y = alto(J.x, J.z); }
      });
    }
    function ponPuertaSalida(g, r) {
      const mMarcoSal = new THREE.MeshLambertMaterial({ color: '#1b3d24' });
      const mHojaSal  = new THREE.MeshLambertMaterial({ color: '#2b7a40', emissive: '#144422', emissiveIntensity: .5 });
      creaCaja(g, 2.2, 2.8, .18, 0, 1.4, r.hd - .06, mMarcoSal);
      creaCaja(g, 1.8, 2.5, .22, 0, 1.25, r.hd - .06, mHojaSal);
      const mRotSal = rotulo('SALIDA', '#248f40', 384, 96);
      const cSal = new THREE.Mesh(new THREE.BoxGeometry(2.0, .5, .1), [mMarco, mMarco, mMarco, mMarco, mRotSal, mRotSal]);
      cSal.position.set(0, r.techo ? 2.5 : 3.1, r.hd - (r.techo ? .24 : .18));
      g.add(cSal);
      const pSal = {
        id: r.id + '_sal', n: 'Salida', ic: 'X', c: '#2fa84a',
        modInt: r.id, radio: 2.2,
        x: r.cx, z: r.cz + r.exitZ,
        txt: r.exitTxt,
        f: () => salirInterior(r.id)
      };
      pSal.m = senal(pSal, 1.35, 1.3);
      PUNTOS.push(pSal);
    }

    /* ---- 6. Vida máxima permanente (Katy) — FIX SIN PARPADEO ---- */
    partida.vidaMax = partida.vidaMax || 100;
    let vidaAnt = J.vida, fueMuerto = false;
    function sincronizaBarraVida(vmax) {
      const bVida = document.querySelector('#barras i:first-child b');
      if (!bVida) return;
      const target = String(vmax);
      if (bVida.dataset.vmax !== target) {
        bVida.dataset.vmax = target;
        // juego.js hace scaleX(J.vida/100); al fijar width = (10000/vmax)%,
        // scaleX(J.vida/100) * width = J.vida/vmax exacto sin pelearse con hud()
        bVida.style.width = vmax > 100 ? (10000 / vmax).toFixed(4) + '%' : '';
      }
    }
    function aplicaVidaMax() {
      const vmax = partida.vidaMax || 100;
      sincronizaBarraVida(vmax);
      if (vmax > 100 && !J.muerto) {
        if ((fueMuerto || vidaAnt < 100) && J.vida === 100) J.vida = vmax;
        if (J.vida > vmax) J.vida = vmax;
      }
      fueMuerto = !!J.muerto;
      vidaAnt = J.vida;
    }
    if (partida.vidaMax > 100) {
      setTimeout(() => {
        if (J.vida >= 100 && !J.muerto) J.vida = partida.vidaMax;
        sincronizaBarraVida(partida.vidaMax);
      }, 400);
    }

    function sientaEn(s) {
      if (J.coche || J.muerto) return;
      sentado = s; sentadoEn = reloj;
      J.x = s.x; J.z = s.z; J.a = s.a; J.v = 0;
      nota('Estás sentado · Muévete con WASD para levantarte', 3);
    }
    function gestionaAsiento() {
      if (!sentado) return;
      if (J.coche || J.muerto) { sentado = null; return; }
      const mov = Math.hypot(ent.jx || 0, ent.jy || 0);
      if (reloj - sentadoEn > .4 && mov > .25) { sentado = null; return; }
      J.x = sentado.x; J.z = sentado.z; J.a = sentado.a; J.v = 0;
      J.y = sentado.y; J.m.position.set(J.x, sentado.y, J.z); J.m.rotation.y = J.a;
    }

    let mareoHasta = 0;
    function tomaCopa(nombreCopa, precio, mensaje, cura = 35, segsMareo = 10) {
      if (J.din < precio) return nota('No tienes suficiente dinero');
      if (precio > 0) gana(-precio);
      const vmax = partida.vidaMax || 100;
      J.vida = Math.min(vmax, J.vida + cura);
      if (segsMareo > 0) mareoHasta = Math.max(mareoHasta, reloj) + segsMareo;
      pitido(660, .09); pitido(880, .12, .08);
      nota(`${nombreCopa} · (+${cura} salud)`);
      if (mensaje) charla(mensaje);
    }

    /* ---- 7. KATY en los portales del lado opuesto al reloj ---- */
    // dentro del soportal, sentado en el banco del fondo con las piernas cruzadas
    const enBanco = SOPORTAL.on, posKaty = enBanco ? (([x, z]) => ({ x, z }))(SOPORTAL.en(-2.1, -SOPORTAL.D+1.25)) : cercaSeguro(-163.3, 64.7, .8);
    if (enBanco) { const [x, z] = SOPORTAL.en(-2.1, -SOPORTAL.D+.3); nuevoActor('ami', 'katy', x, z, { intocable: true, arma: null, a: SOPORTAL.r, banco: -.38, cruza: true }); }
    else nuevoActor('ami', 'katy', posKaty.x, posKaty.z, { intocable: true, arma: null, mira: true });
    const puntoKaty = {
      id: 'katy', n: 'Katy', ic: 'K', c: '#8a6a34', trab: 1,
      x: posKaty.x, z: posKaty.z,
      get txt() { return partida.katy ? 'Hablar con Katy' : 'Hablar con Katy (Misión)'; },
      f: () => {
        if (partida.katy) return charla(['Katy', '¡Ese es mi chaval! Esa birra me devolvió la vida... y a ti también, ¿eh?']);
        trabajo('Una fresca para Katy', function* () {
          mis.tit = '¡Salud, Katy!';
          mis.sub = 'Vida máxima aumentada permanentemente (+50)';
          yield* hablan(
            ['Katy', 'Eh, socio... acércate. Llevo aquí en los portales desde ayer con la garganta más seca que una alpargata.'],
            ['Tú', '¿Qué necesitas, Katy?'],
            ['Katy', 'Tráeme una cerveza bien fría de El Medievo, que Ángel las tira como nadie. Si me la traes, te convido a un trago del bueno que te va a poner como un roble.']
          );
          // hay que entrar, pedirla en la barra y volver a salir
          const med = INTERIORES.medievo; mis.birra = 0;
          while (mis.birra < 2) {
            if (interiorActual == med) { ponMeta(null); objetivo(mis.birra ? 'Ya la tienes. Sal a la plaza' : 'Pídele a Ángel, en la barra, una cerveza para llevar'); }
            else if (mis.birra) mis.birra = 2;
            else { if (!meta.p) ponMeta(med.ext, 2.2); objetivo('Entra en El Medievo a por una cerveza para Katy'); }
            yield;
          }
          while (interiorActual || dist(pos(), med.ext) > 30) yield;
          // al salir te la quitan de las manos
          const cp = cercaSeguro(med.ext.x + 3.5, med.ext.z + 2, 1), caco = ladron(cp.x, cp.z);
          globo(caco, '¡Trae p\'acá esa birra!'); grito();
          charla(['Tú', '¡Eh! ¡Que me ha quitado la cerveza! ¡Ven aquí!']);
          yield* alLadron(caco, 'Pilla al que te ha robado la cerveza', 'Se ha bebido la cerveza de Katy');
          nota('¡Cerveza recuperada!'); pitido(988, .1); pitido(1319, .14, .09);
          mis.cuenta = 16 + metrosA(rutaDe(posKaty)) / 3.6;
          ponMeta(posKaty, 2.2);
          while (dist(pos(), posKaty) > 3.5 || !lento()) {
            objetivo('¡Corre, que se calienta! Llévasela a Katy a los portales');
            if (mis.cuenta <= 0) falla('La cerveza ha llegado como un caldo');
            yield;
          }
          mis.cuenta = null; ponMeta(null);
          yield* hablan(
            ['Katy', '¡Gloria bendita! *glup, glup* ... Toma, pega un trago tú también, que esto es mano de santo.'],
            ['Tú', '¡Ostras! Qué fuerte está esto... me siento con el doble de aguante.']
          );
          partida.katy = 1; partida.vidaMax = 150;
          sincronizaBarraVida(150);
          J.vida = 150; vidaAnt = 150;
          salva();
          return 0;
        });
      }
    };
    puntoKaty.m = senal(puntoKaty, 1.4); PUNTOS.push(puntoKaty);

    /* ---- 8. PEÑA EL JALEO (exterior + interior 3D hormigón y uralita) + DJ HERRERO ---- */
    const posPena = { x: 152.7, z: 516 };
    const rPena = INTERIORES.pena;
    MONUMENTOS.push({ n: 'Peña el Jaleo', x: posPena.x, z: posPena.z, r: 12 });

    (() => {
      const g = new THREE.Group();
      const y0 = alto(posPena.x, posPena.z);
      levanta(o => {
        o.con('bloque', () => o.caja(0, -.6, 0, 7.4, 4.4, 6.4, '#d6d6d0'));
        o.con('hormigon', () => { for (const s of [-1, 1]) for (const q of [-1, 1]) o.caja(s * 3.62, -.6, q * 3.12, .34, 4.45, .34, '#c4c2ba'); o.caja(0, 3.62, 0, 7.6, .2, 6.6, '#c4c2ba'); });
        // cubierta de uralita con canaleta y correas a la vista
        o.con('uralita', () => { o.cara([[-4, 3.98, -3.55], [4, 3.98, -3.55], [4, 3.72, 3.55], [-4, 3.72, 3.55]], '#c9cbc8', [0, 0, 0]); });
        o.cara([[-4, 3.93, -3.55], [4, 3.93, -3.55], [4, 3.67, 3.55], [-4, 3.67, 3.55]], '#6f7474', [0, 9, 0]);
        for (const s of [-1, 1]) o.cara([[s * 4, 3.93, -3.55], [s * 4, 3.98, -3.55], [s * 4, 3.72, 3.55], [s * 4, 3.67, 3.55]], '#8a8f8e', [0, 3.8, 0]);
        o.cara([[-4, 3.93, -3.55], [4, 3.93, -3.55], [4, 3.98, -3.55], [-4, 3.98, -3.55]], '#8a8f8e', [0, 3.9, 0]); o.caja(0, 3.55, 3.6, 8, .13, .13, '#7f868a'); o.caja(3.85, -.3, 3.55, .09, 3.9, .09, '#7f868a');
        // persiana metálica con su cajón y guías
        o.caja(0, 0, -3.24, 2.4, 2.62, .06, '#3b4248'); for (let i = 0; i < 26; i++) o.caja(0, .04 + i * .1, -3.28, 2.36, .055, .03, i % 2 ? '#4a5259' : '#424a51'); for (const s of [-1, 1]) o.caja(s * 1.24, 0, -3.28, .1, 2.7, .12, '#2a3036'); o.caja(0, 2.62, -3.32, 2.7, .3, .24, '#5a6268'); o.caja(0, 1.0, -3.31, .22, .05, .05, '#b8bcc0');
      }, posPena.x, y0, posPena.z, Math.PI / 2);
      const mRot = rotulo('PEÑA EL JALEO', '#c93822', 640, 128);
      const letM = new THREE.Mesh(new THREE.BoxGeometry(4.8, .85, .14), [mMarco, mMarco, mMarco, mMarco, mRot, mRot]);
      letM.position.set(0, 3.45, -3.26); g.add(letM);
      g.position.set(posPena.x, y0, posPena.z);
      g.rotation.y = Math.PI / 2;
      E.add(g);
    })();

    const altavozRef = { m: null };
    (() => {
      const g = new THREE.Group();
      const W = rPena.hw * 2, D = rPena.hd * 2, H = 4.9, hw = rPena.hw, hd = rPena.hd; rPena.salas = [g, new THREE.Group()]; const gw = rPena.salas[1]; E.add(gw);
      const P0 = [rPena.cx, rPena.floorY, rPena.cz];
      levanta(o => {
        o.con('hormigon', () => { o.caja(0, -.24, 0, W + .6, .24, D + .6, '#c2c1bb'); for (const s of [-1, 1]) for (const z of [-4.5, 0, 4.5]) o.caja(s * (hw - .13), 0, z, .26, H, .34, '#bdbbb3'); });
        o.con('bloque', () => { o.caja(0, 0, -hd - .2, W + .6, H, .4, '#e2e1da'); o.caja(0, 0, hd + .2, W + .6, H, .4, '#e2e1da'); o.caja(-hw - .2, 0, 0, .4, H, D + .6, '#e2e1da'); o.caja(hw + .2, 0, 0, .4, H, D + .6, '#e2e1da'); });
        o.con('uralita', () => { for (const s of [-1, 1]) o.cara([[-hw - .4, H - .15, s * (hd + .4)], [hw + .4, H - .15, s * (hd + .4)], [hw + .4, H + .75, 0], [-hw - .4, H + .75, 0]], '#cfd0cc', [0, 20, 0]); });
        for (const s of [-1, 1]) o.con('bloque', () => o.cara([[s * hw, H - .2, -hd], [s * hw, H - .2, hd], [s * hw, H + .75, 0]], '#e2e1da', [s * 20, 5, 0]));
        // cerchas de hierro
        for (const z of [-4.5, 0, 4.5]) { const V = '#5b3a30'; o.caja(0, H - .3, z, W, .14, .1, V); for (let i = -4; i <= 4; i++) o.caja(i * 2, H - .2, z, .06, .3 + .6 * (1 - Math.abs(z) / hd), .06, V); }
        for (const z of [-6.2, -3, 3, 6.2]) o.caja(0, H - .12 + .78 * (1 - Math.abs(z) / hd), z, W, .08, .06, '#6d6258');
        // cabina del DJ: tarima, frente con listones, mesa de mezclas y dos platos
        o.bisel(.4, 0, -4.8, 2.6, .92, .95, '#23262b', .03); for (let i = 0; i < 13; i++) o.caja(-.78 + i * .197, .06, -4.31, .1, .8, .025, i % 2 ? '#c93822' : '#2f3339'); o.bisel(.4, .92, -4.8, 2.72, .06, 1.06, '#3a3e44', .015);
        for (const s of [-1, 1]) { const x = .4 + s * .82; o.bisel(x, .98, -4.82, .62, .07, .5, '#15171a', .012); o.tubo(x - .05, 1.05, -4.82, .2, .2, .018, 22, '#0b0c0d'); o.tubo(x - .05, 1.068, -4.82, .065, .065, .006, 14, s > 0 ? '#c93822' : '#d9a42a'); o.caja(x + .24, 1.05, -4.86, .02, .035, .3, '#b9bdc1'); } o.bisel(.4, .98, -4.82, .72, .09, .5, '#1e2125', .012); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o.tubo(.16 + i * .16, 1.07, -5 + j * .085, .016, .014, .02, 6, ['#d9dcde', '#d94a26', '#d9a42a', '#4a90c9'][(i + j) % 4]); for (let i = 0; i < 4; i++) o.caja(.16 + i * .16, 1.07, -4.63, .02, .025, .05, '#e8e8e4');
        // cajones de bebida con la nevera azul encima
        o.con('madera', () => { o.caja(-4.4, 0, -4.9, 2, .1, 1, '#b8854f'); for (let i = 0; i < 4; i++) for (const z of [-5.38, -4.42]) o.caja(-4.4, .13 + i * .185, z, 2, .15, .05, '#b8854f'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.caja(-4.4 + s * .98, .13 + i * .185, -4.9, .05, .15, .95, '#a87642'); o.caja(-4.4, .82, -4.9, 2.04, .04, 1.04, '#c0905a'); });
        o.bisel(-4.4, .86, -4.9, 1, .48, .6, '#2b6cb0', .05); o.bisel(-4.4, 1.34, -4.9, 1.04, .1, .64, '#eef0f0', .03); for (let i = 0; i < 9; i++) botella(o, -5.22 + (i % 3) * .13, .86, -5.12 + Math.floor(i / 3) * .17, i * 2 + 1); for (let i = 0; i < 5; i++) vaso(o, -3.72 + (i % 3) * .11, .86, -4.72 - Math.floor(i / 3) * .14);
        sofa(o, -7.8, 1, 1.2, 3.8, '#7a4232', 1); sofa(o, 7.8, 1, 1.2, 3.8, '#7a4232', -1);
        // paneles, estantería de copas y extintor en las paredes, sin pisar el paso
        o.con('madera', () => { o.caja(-hw + .17, 1.9, -3, .3, .05, 2.2, '#a87642'); o.caja(-hw + .17, 2.4, -3, .3, .05, 2.2, '#a87642'); }); for (let i = 0; i < 6; i++) { const z = -3.9 + i * .36, y = i % 2 ? 1.95 : 2.45, G = '#d9b24a'; o.tubo(-hw + .17, y, z, .06, .05, .05, 8, '#2a211a'); o.tubo(-hw + .17, y + .05, z, .018, .018, .08, 6, G); o.tubo(-hw + .17, y + .13, z, .03, .075, .12, 8, G); } o.tubo(hw - .13, 1.05, -2.4, .08, .08, .42, 10, '#c9201c'); o.tubo(hw - .13, 1.47, -2.4, .04, .03, .08, 8, '#1a1a1a');
        // bufandas y banderines de la peña
        for (let i = 0; i < 22; i++) { const x = -hw + .6 + i * .8, y = H - .55 - .12 * Math.sin(i * 1.05), c = ['#c93822', '#f3ead6', '#d9a42a'][i % 3]; for (const z of [-2.2, 2.4]) { o.cara([[x - .15, y, z], [x + .15, y, z], [x, y - .34, z]], c, [x, y, z - 1]); o.cara([[x - .15, y, z], [x + .15, y, z], [x, y - .34, z]], c, [x, y, z + 1]); } }
      }, ...P0, 0, false, gw);
      brillo(b => { for (const [x, z] of [[-4.5, -1.5], [4.5, -1.5], [-4.5, 4], [4.5, 4]]) b.caja(x, H - .42, z, 1.3, .05, .1, '#fff1d2'); for (let i = 0; i < 34; i++) b.tubo(-hw + .3 + i * .53, H - .62 - .08 * Math.sin(i * .9), -hd + .1, .025, .03, .05, 6, ['#ff5a3a', '#ffd04a', '#5ad08a', '#5aa8ff'][i % 4]); }, ...P0, 0, gw);
      const mRot = rotulo('PEÑA EL JALEO · OROPESA', '#c93822', 640, 112);
      const pan = new THREE.Mesh(new THREE.BoxGeometry(6.0, .95, .12), [mMarco, mMarco, mMarco, mMarco, mRot, mRot]);
      pan.position.set(0, 3.6, -rPena.hd + .12); g.add(pan);
      const alt = new THREE.Group();
      const mNeg = new THREE.MeshPhongMaterial({ color: color('#1b1c20'), specular: 0x222226, shininess: 26 });
      const mCono = new THREE.MeshPhongMaterial({ color: color('#3a3d43'), specular: 0x2a2c30, shininess: 40 });
      const mLed = new THREE.MeshBasicMaterial({ color: '#38b6ff' });
      const cuerpoA = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, .95), mNeg);
      cuerpoA.position.y = 1.05; alt.add(cuerpoA); for (const s of [-1, 1]) { const asa = new THREE.Mesh(new THREE.BoxGeometry(.03, .34, .2), mCono); asa.position.set(s * .71, 1.3, 0); alt.add(asa); } for (const y of [.02, 2.08]) { const c = new THREE.Mesh(new THREE.BoxGeometry(1.44, .06, .99), mCono); c.position.y = y; alt.add(c); } const chapa = new THREE.Mesh(new THREE.BoxGeometry(.34, .07, .02), new THREE.MeshLambertMaterial({ color: color('#c93822') })); chapa.position.set(0, 1.95, .485); alt.add(chapa);
      for (const cy of [.62, 1.52]) {
        const rr = cy > 1 ? .28 : .4;
        const cono = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * .7, .08, 16), mCono);
        cono.rotation.x = Math.PI / 2; cono.position.set(0, cy, .48); alt.add(cono); const copaA = new THREE.Mesh(new THREE.SphereGeometry(rr * .36, 14, 8, 0, 6.2832, 0, 1.3), mNeg); copaA.rotation.x = Math.PI / 2; copaA.position.set(0, cy, .48); alt.add(copaA); const suspA = new THREE.Mesh(new THREE.TorusGeometry(rr * .8, rr * .09, 6, 20), mNeg); suspA.position.set(0, cy, .515); alt.add(suspA);
        const aro = new THREE.Mesh(new THREE.TorusGeometry(rr, .026, 6, 16), mLed);
        aro.position.set(0, cy, .51); alt.add(aro);
      }
      alt.position.set(4.2, 0, -5.1); g.add(alt);
      altavozRef.m = alt;
      for (const [x, z, k] of [[-4.5, -1.5, 1.5], [4.5, -1.5, 1.5], [-4.5, 4, 1.2], [4.5, 4, 1.2]]) GRAFICA.foco({ x: rPena.cx + x, y: rPena.floorY + 4.3, z: rPena.cz + z, r: 15, c: '#ffe2b4', k, si: () => GRAFICA.interior == rPena });
      GRAFICA.foco({ x: rPena.cx + .4, y: rPena.floorY + 2.6, z: rPena.cz - 6.6, r: 7, c: '#ff6a3a', k: 1.1, si: () => GRAFICA.interior == rPena });
      ponPuertaSalida(g, rPena);
      [
        { n: 'Sofá Peña izq 1', dx: -6.4, dz: -0.2, a: Math.PI / 2 },
        { n: 'Sofá Peña izq 2', dx: -6.4, dz:  2.2, a: Math.PI / 2 },
        { n: 'Sofá Peña der 1', dx:  6.4, dz: -0.2, a: -Math.PI / 2 },
        { n: 'Sofá Peña der 2', dx:  6.4, dz:  2.2, a: -Math.PI / 2 }
      ].forEach((s, idx) => {
        PUNTOS.push({
          id: 'pena_silla_' + idx, n: s.n, ic: '', c: '#c93822',
          modInt: 'pena', radio: 1.5,
          x: rPena.cx + s.dx, z: rPena.cz + s.dz, m: new THREE.Group(),
          txt: 'Sentarse (' + s.n + ')',
          f: () => sientaEn({ x: rPena.cx + s.dx, y: rPena.floorY + .3, z: rPena.cz + s.dz, a: s.a })
        });
      });
      g.position.set(rPena.cx, rPena.floorY, rPena.cz);
      E.add(g);
    })();

    const herreroAct = nuevoActor('ami', 'herrero', rPena.cx + .4, rPena.cz - 6.1, { intocable: true, arma: null, mira: true });
    rPena.actores.push(herreroAct);

    const pPenaEnt = {
      id: 'pena_ent', n: 'Peña el Jaleo', ic: 'J', c: '#d94a26',
      x: posPena.x - 3.9, z: posPena.z, txt: 'Entrar a la Peña el Jaleo',
      f: () => entraInterior('pena')
    };
    pPenaEnt.m = senal(pPenaEnt, 1.5); PUNTOS.push(pPenaEnt);

    const pHerrero = {
      id: 'pena_herrero', n: 'DJ Herrero', ic: 'H', c: '#d94a26', trab: 1,
      modInt: 'pena', radio: 2.6,
      x: rPena.cx + .4, z: rPena.cz - 3.3,
      get txt() { return partida.herrero ? 'Hablar con DJ Herrero' : 'Hablar con DJ Herrero (Misión)'; },
      f: () => {
        if (partida.herrero) return charla(['DJ Herrero', '¡Dale caña al micrófono! Aquí en la peña siempre hay temazo.']);
        trabajo('El carro de la peña', function* () {
          mis.tit = '¡Carro recuperado!';
          mis.sub = 'Nuevo arma: El Micrófono';
          yield* hablan(
            ['DJ Herrero', '¡Ey! Menos mal que pasas por la Peña el Jaleo. Tengo la música a tope pero nos falta lo más importante.'],
            ['Tú', '¿Qué ha pasado, Herrero?'],
            ['DJ Herrero', 'Dos listos nos han mangado el carro de las bebidas y se lo están bebiendo al lado del castillo. Dales un repaso y tráetelo rodando hasta aquí.'],
            ['DJ Herrero', 'Van seis botellas: cada porrazo que te des es una menos. Si me lo traes, te regalo mi micrófono bueno. Pega unos leñazos que flipas.']
          );
          // el carro, siempre en una calle por la que se puede salir rodando
          const posCarro = paraCoche(-48, -236, 150, 2.6);
          const carro = hazVeh('carrito', '#d94a26', posCarro.x, posCarro.z, 0);
          { let b = [-1, 0]; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, l = Math.min(campo(posCarro.x + Math.sin(a) * 4, posCarro.z + Math.cos(a) * 4), campo(posCarro.x + Math.sin(a) * 2, posCarro.z + Math.cos(a) * 2)); if (l > b[0]) b = [l, a]; } carro.a = carro.va = b[1]; }
          carro.fijo = true; carro.vida = 400;
          const mBot1 = new THREE.MeshLambertMaterial({ color: '#2f8a45' });
          const mBot2 = new THREE.MeshLambertMaterial({ color: '#d9a42a' });
          const botes = [];
          for (let i = 0; i < 6; i++) {
            const b = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .28, 7), i % 2 ? mBot1 : mBot2);
            b.position.set(-.18 + (i % 3) * .18, .92, -.12 + Math.floor(i / 3) * .24);
            carro.m.caja.add(b); botes.push(b);
          }
          const seis = () => { for (let i = botes.length; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .28, 7), i % 2 ? mBot1 : mBot2); b.position.set(-.18 + (i % 3) * .18, .92, -.12 + Math.floor(i / 3) * .24); carro.m.caja.add(b); botes.push(b); } };
          mis.cosas.push(carro); mis.blip = carro;
          objetivo('Sal de la peña y ve a por el carro, junto al castillo');
          ponMeta(posCarro, 2.6);
          while (GRAFICA.interior) yield;
          { const c = cocheCerca('quad', '#e2661a'); if (c != J.coche) nota('Herrero te deja su quad en la puerta', 4); }
          while (dist(pos(), posCarro) > 24) yield;
          const listos = matones(2, posCarro.x, posCarro.z, 50);
          globo(listos[0], '¡Este carro ya tiene dueño!');
          ponMeta(null);
          yield* aGuantazos(listos, 'Quítales el carro a guantazos');
          objetivo('Súbete al carro'); ponMeta(posCarro, 2);
          while (J.coche != carro) { if (carro.quemado) falla('El carro de bebidas ha ardido'); if (dist(J, carro) > 90) falla('Has abandonado el carro'); yield; }
          ponMeta(null); mis.blip = null;
          const entrega = { x: posPena.x - 5.2, z: posPena.z };
          charla(['Tú', '¡Agarraos, que esto no tiene frenos!']);
          const D0 = rutaDe(entrega), total = metrosA(D0); mis.cuenta = 30 + total / 8.2;
          ponMeta(entrega, 3.2);
          let choc = carro.vida, prox = 0, vienen = false;
          while (!(J.coche == carro && dist(carro, entrega) < 5.5 && lento())) {
            objetivo(J.coche == carro ? `Baja el carro a la peña · ${botes.length} de 6 botellas` : 'Vuelve al carro');
            if (carro.quemado) falla('El carro de bebidas ha ardido');
            if (mis.cuenta <= 0) falla('Se ha hecho de día y la bebida está caliente');
            if (carro.vida < choc - 4) { choc = carro.vida; if (reloj > prox) { prox = reloj + 1.4; const b = botes.pop(); if (b) { carro.m.caja.remove(b); b.geometry.dispose(); } ruido(.4, 4200, .22, 0); chispa(carro.x, carro.y + 1, carro.z, '#bfe6c4', 8, 4); if (!botes.length) falla('No queda ni una botella entera'); nota(`¡Una botella menos! Quedan ${botes.length}`, 2); } }
            if (!vienen && dist(carro, posCarro) > total * .3) { vienen = true; if (galgosEnCoche(40, 95, 2)) charla(['Un Galgo', '¡Trae para acá esas litronas!']); }
            if (J.coche != carro && dist(J, carro) > 120) falla('Has abandonado el carro');
            yield;
          }
          const sanas = botes.length; mis.cuenta = null; ponMeta(null); carro.v = 0; baja(true); carro.fijo = false; gana(sanas * 50);
          mis.sub = `${sanas} botellas enteras · +${300 + sanas * 50} € y El Micrófono`; seis();
          yield* hablan(
            ['DJ Herrero', '¡Ole tú! Ya tenemos bebida para toda la noche.'],
            ['DJ Herrero', 'Lo prometido es deuda: quédate con el micrófono. ¡Úsalo con ritmo!']
          );
          partida.herrero = 1; J.carg.micro = 1; J.muni.micro = 1; J.arma = 'micro'; salva();
          gana(300); return 300;
        });
      }
    };
    pHerrero.m = senal(pHerrero, 1.2, 1.1); PUNTOS.push(pHerrero);

    /* ---- 9. PISTAS DE LA CALLE FERIAL (fútbol sala 40×20 y baloncesto 3×3, con gradas) + SANTI ---- */
    MONUMENTOS.push({ n: 'Pistas de la Calle Ferial', x: posPistas.x, z: posPistas.z, r: 30 });
    (() => {
      const P = PISTAS, [F, B] = P.L, giro = (g, q) => { g.rotation.order = 'YXZ'; g.rotation.set(-Math.atan(q.sz), P.r, Math.atan(q.sx)); }, L = '#f1f2ec', VERDE = '#4d6b5e', GRIS = '#8d9599';
      const red_ = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.strokeStyle = '#fff'; q.lineWidth = 3.4; for (const d of [-64, 0, 64]) { q.beginPath(); q.moveTo(d, 0); q.lineTo(d + 64, 64); q.moveTo(d + 64, 0); q.lineTo(d, 64); q.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })(), mRed = {};
      const malla = (g, w, h, x, y, z, ry, paso, col, rx = 0) => { const p = new THREE.PlaneGeometry(w, h), u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / paso, u.getY(i) * h / paso); const q = new THREE.Mesh(p, mRed[col] || (mRed[col] = new THREE.MeshLambertMaterial({ map: red_, color: color(col), alphaTest: .3, side: THREE.DoubleSide }))); q.position.set(x, y, z); q.rotation.set(rx, ry, 0, 'YXZ'); g.add(q); };
      const lineas = o => { const Y = .012, lin = (x, z, w, d, c = L, y = 0) => o.caja(x, 0, z, w, .035 + y, d, c), arco = (cx, cz, r, a0, a1, n, c = L, g = .04) => { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, f = (a, k) => [cx + Math.cos(a) * k, .036, cz + Math.sin(a) * k]; o.cara([f(p, r - g), f(q, r - g), f(q, r + g), f(p, r + g)], c, [cx, -5, cz]); } }, sector = (cx, cz, r, a0, a1, n, c) => { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; o.cara([[cx, .02, cz], [cx + Math.cos(p) * r, .02, cz + Math.sin(p) * r], [cx + Math.cos(q) * r, .02, cz + Math.sin(q) * r]], c, [cx, -5, cz]); } }; return { lin, arco, sector }; };
      const valla = (g, y, tr, h) => { const L_ = tr.map(a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; }); levanta(o => { for (const a of L_) for (let i = 1; i < a.length; i++) { const [p, q] = [a[i - 1], a[i]], D = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(D / 3)), an = Math.atan2(q[0] - p[0], q[1] - p[1]); o.con('hormigon', () => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; o.caja(m[0], -.9, m[1], Math.abs(q[0] - p[0]) + .22, 1.08, Math.abs(q[1] - p[1]) + .22, '#bcb8ae'); }); for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; o.tubo(x, .1, z, .04, .04, h, 8, VERDE); o.tubo(x, h + .1, z, .055, .02, .05, 8, VERDE); } for (const y of [h + .06, h * .5]) { const c = new THREE.CylinderGeometry(.026, .026, D, 6); c.rotateX(Math.PI / 2); o.geo(c, VERDE, (p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, 0, an, 0); } } }, 0, 0, 0, 0, true, g); for (const a of L_) for (let i = 1; i < a.length; i++) { const [p, q] = [a[i - 1], a[i]], D = Math.hypot(q[0] - p[0], q[1] - p[1]); malla(g, D, h - .1, (p[0] + q[0]) / 2, .15 + (h - .1) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), .3, '#9db3a6'); } };

      // --- pista grande: fútbol sala reglamentario (40 × 20 m) con las líneas de tenis en claro, como en la real
      { const g = new THREE.Group(), c = F.bz; g.position.set(P.cx, F.y, P.cz); giro(g, F);
        levanta(o => { const { lin, arco, sector } = lineas(o);
          o.con('hormigon', () => o.caja(0, -1.7, c, F.hx * 2, 1.69, F.hz * 2, '#a9b3a6')); o.con('asfalto', () => o.caja(0, -.2, c, 40.1, .21, 20.1, '#8fb09e'));
          for (const s of [-1, 1]) { const b = s > 0 ? Math.PI : 0, R = '#b8695c'; sector(s * 20, c - 1.5, 6, s > 0 ? Math.PI : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : 0, 16, R); sector(s * 20, c + 1.5, 6, s > 0 ? Math.PI / 2 : 0, s > 0 ? Math.PI : Math.PI / 2, 16, R); o.cara([[s * 20, .02, c - 1.5], [s * 14, .02, c - 1.5], [s * 14, .02, c + 1.5], [s * 20, .02, c + 1.5]], R, [s * 17, -5, c]);
            arco(s * 20, c - 1.5, 6, s > 0 ? Math.PI : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : 0, 18); arco(s * 20, c + 1.5, 6, s > 0 ? Math.PI / 2 : 0, s > 0 ? Math.PI : Math.PI / 2, 18); lin(s * 14, c, .08, 3.0); o.tubo(s * 14, 0, c, .1, .1, .045, 12, L); o.tubo(s * 10, 0, c, .1, .1, .04, 12, L);
            lin(s * 20, c, .08, 20.08); lin(0, c + s * 10, 40.08, .08); for (const q of [5, 10]) lin(s * q, c + 10, .08, .8);
            const T = '#d7e2da'; lin(s * 11.885, c, .05, 10.97, T, -.008); lin(s * 6.4, c, .05, 8.23, T, -.008); lin(0, c + s * 4.115, 23.77, .05, T, -.008); lin(0, c + s * 5.485, 23.77, .05, T, -.008); }
          lin(0, c, 12.8, .05, '#d7e2da', -.008); lin(0, c, .08, 20); sector(0, c, 3, 0, 6.2832, 28, '#b8695c'); arco(0, c, 3, 0, 6.2832, 40); o.tubo(0, 0, c, .11, .11, .05, 12, L);
          // porterías reglamentarias: 3 × 2 m, palos a franjas y arco trasero
          for (const s of [-1, 1]) { const px = s * 20.05; for (const z of [-1.54, 1.54]) { for (let i = 0; i < 7; i++) o.caja(px, i * .296, c + z, .08, .296, .08, i % 2 ? '#c4231f' : '#f4f4f0'); o.geo(new THREE.CylinderGeometry(.03, .03, 1.0, 7), '#d9dcde', px + s * .5, .06, c + z, 0, 0, Math.PI / 2); o.geo(new THREE.CylinderGeometry(.03, .03, 2.12, 7), '#d9dcde', px + s * .66, 1.05, c + z, 0, 0, s * .36); } for (let i = 0; i < 11; i++) o.caja(px, 2.0, c - 1.5 + i * .3, .08, .08, .3, i % 2 ? '#f4f4f0' : '#c4231f'); o.geo(new THREE.CylinderGeometry(.03, .03, 3.08, 7), '#d9dcde', px + s * 1.0, .06, c, Math.PI / 2); }
          // graderío de hormigón: tres peldaños y barandilla
          const G = P.gradas, W = G.x1 - G.x0, X = (G.x0 + G.x1) / 2; o.con('hormigon', () => { for (let i = 0; i < 3; i++) o.caja(X, -2.6, G.z1 - .4 - i * .85, W, 2.6 + .42 * (i + 1), .86, i % 2 ? '#c2beb3' : '#cbc7bc'); o.caja(X, -2.6, G.z1 - 2.8, W, 3.0, .5, '#b7b3a8'); });
          for (let x = G.x0; x <= G.x1 + .1; x += 3) o.tubo(x, .3, G.z1 - 2.9, .03, .03, 2.0, 7, GRIS); for (const y of [1.35, 1.85, 2.28]) o.geo(new THREE.CylinderGeometry(.026, .026, W, 6), GRIS, X, y, G.z1 - 2.9, 0, 0, Math.PI / 2);
          // red parabalones detrás de cada portería
          for (const s of [-1, 1]) for (const z of [-6, 6]) o.tubo(s * 21.98, .1, c + z, .05, .05, 5.4, 8, VERDE);
        }, 0, 0, 0, 0, true, g);
        for (const s of [-1, 1]) { const px = s * 20.05; malla(g, 3.08, 2.2, px + s * .78, 1.03, c, Math.PI / 2, .16, '#ffffff', 0); for (const z of [-1.54, 1.54]) malla(g, .8, 1.9, px + s * .4, .98, c + z, 0, .16, '#ffffff'); malla(g, 12, 2.3, s * 21.98, 4.3, c, Math.PI / 2, .3, '#dfe6e1'); }
        valla(g, 0, P.valla, 3); E.add(g); }

      // --- baloncesto 3×3 reglamentario (15 × 11 m), detrás de las gradas
      { const g = new THREE.Group(), [X, Z] = P.p(B.bx, B.bz); g.position.set(X, B.y, Z); giro(g, B);
        levanta(o => { const { lin, arco, sector } = lineas(o), A = '#3f6f9a', T = '#c0603e';
          o.con('hormigon', () => o.caja(0, -1.6, 0, B.hx * 2, 1.59, B.hz * 2, '#b0aca2')); o.con('asfalto', () => o.caja(0, -.2, 0, 15.1, .21, 11.1, A));
          o.caja(0, 0, -2.6, 4.9, .02, 5.8, T); sector(0, .3, 1.8, 0, Math.PI, 16, T); for (const s of [-1, 1]) { lin(s * 7.5, 0, .05, 11.05); lin(0, s * 5.5, 15.05, .05); lin(s * 2.45, -2.6, .05, 5.8); lin(s * 6.6, -4.005, .05, 2.99); } lin(0, .3, 4.95, .05); arco(0, .3, 1.8, 0, Math.PI, 18, L, .025); arco(0, -3.925, 1.25, 0, Math.PI, 14, L, .025);
          const u = Math.asin(1.415 / 6.75); arco(0, -3.925, 6.75, u, Math.PI - u, 34, L, .025);
          // canasta: poste, brazo, tablero de 1,80 × 1,05 y aro a 3,05 m
          o.bisel(0, -.1, -6.35, .5, 1.5, .4, '#1f3f63', .06); o.tubo(0, 0, -6.35, .09, .08, 3.4, 10, '#2f4a68'); o.geo(new THREE.BoxGeometry(.12, .14, 1.95), '#2f4a68', 0, 3.3, -5.4, -.06); o.caja(0, 2.9, -4.32, 1.8, 1.05, .05, '#eef2f2'); for (const [x, y, w, h] of [[0, 2.9, 1.8, .05], [0, 3.9, 1.8, .05], [-.875, 2.9, .05, 1.05], [.875, 2.9, .05, 1.05], [0, 3.05, .59, .05], [0, 3.45, .59, .05], [-.27, 3.05, .05, .45], [.27, 3.05, .05, .45]]) o.caja(x, y, -4.29, w, h, .03, '#c4231f');
          o.geo(new THREE.TorusGeometry(.23, .012, 6, 20), '#d9541e', 0, 3.05, -3.93, Math.PI / 2); o.caja(0, 3.02, -4.2, .12, .05, .16, '#d9541e');
        }, 0, 0, 0, 0, true, g);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; malla(g, .22, .42, Math.cos(a) * .17, 2.83, -3.93 + Math.sin(a) * .17, -a + Math.PI / 2, .1, '#ffffff', -.12); }
        valla(g, 0, P.vallaB.map(a => a.map((v, i) => v - (i % 2 ? B.bz : B.bx))), 2.4); E.add(g); }

      // --- focos, bancos, papeleras y cartel: a la altura del terreno de cada punto
      const en = ([a, b], f, giro_ = 0) => { const [x, z] = P.p(a, b), y = alto(x, z); levanta(f, x, y, z, P.r + giro_); return [x, y, z]; };
      P.farolas.forEach(([a, b], i) => { const hac = i == 4 ? Math.PI / 2 : b < -5 ? 0 : Math.PI, H = i == 4 ? 6.5 : 9; const [x, y, z] = en([a, b], o => { o.con('hormigon', () => o.caja(0, -.5, 0, .55, .62, .55, '#b5b1a7')); o.tubo(0, 0, 0, .1, .06, H, 10, '#7a858a'); o.caja(0, H - .1, .1, 1.7, .1, .1, '#5a6268'); for (const s of [-.55, .55]) { o.bisel(s, H - .3, .28, .62, .42, .2, '#2f3438', .04); } }, hac + (i < 4 ? (a < 0 ? .7 : -.7) * (b < -5 ? 1 : -1) : 0));
        brillo(q => { for (const s of [-.55, .55]) q.caja(s, H - .24, .4, .52, .3, .02, '#fff6d8'); }, x, y, z, P.r + hac + (i < 4 ? (a < 0 ? .7 : -.7) * (b < -5 ? 1 : -1) : 0));
        const [lx, lz] = i == 4 ? P.p(B.bx, B.bz) : P.p(a * .55, b * .4); GRAFICA.foco({ x: lx, y: y + H - 1, z: lz, r: i == 4 ? 26 : 38, c: '#fff3d2', k: i == 4 ? 3.4 : 4.6, si: () => LUZ.uNo.value > 0 }); });
      for (const [a, b, g] of P.bancos) en([a, b], o => { o.con('madera', () => { for (let i = 0; i < 4; i++) o.caja(0, .44, -.2 + i * .13, 1.8, .045, .11, '#a87642'); for (let i = 0; i < 3; i++) o.caja(0, .62 + i * .15, -.3 - i * .03, 1.8, .1, .04, '#a87642'); }); for (const s of [-.7, .7]) { o.caja(s, -.1, 0, .06, .55, .5, '#2f3438'); o.caja(s, .44, -.3, .05, .55, .05, '#2f3438'); } }, g ? (a > 0 ? -Math.PI / 2 : -Math.PI / 2) : 0);
      for (const q of P.papeleras) en(q, o => { o.tubo(0, .25, 0, .2, .24, .62, 12, '#3f5f4a'); o.tubo(0, .87, 0, .26, .26, .05, 12, '#2f4638'); o.tubo(0, -.1, 0, .05, .05, .4, 8, '#2f3438'); });
      const mRot = rotulo('PISTAS CALLE FERIAL', '#1f5fa8', 512, 112), [sx, sz] = P.p(-22.15, 7.6), car = new THREE.Mesh(new THREE.BoxGeometry(3.4, .74, .08), [mMarco, mMarco, mMarco, mMarco, mRot, mRot]);
      car.position.set(sx, alto(sx, sz) + 2.35, sz); car.rotation.y = P.r - Math.PI / 2; E.add(car);
    })();

    const santiActor = nuevoActor('ami', 'santi', posSanti.x, posSanti.z, { intocable: true, arma: null, mira: true });
    santiActor.m.scale.set(1.14, 1.02, 1.14);

    /* ---- 10. LAGARTERA FUERA DEL PUEBLO (borde oeste, final de Calle Lagartera, 4 casas mal puestas) ---- */
    MONUMENTOS.push({ n: 'Lagartera', x: LAG.centro.x, z: LAG.centro.z, r: 52 });
    const llamasLagartera = [];
    const fuegosMallaLag = [];
    (() => {
      const g = new THREE.Group();
      // el camino y la explanada se amoldan al terreno, con el borde comido por la hierba
      const manto = (x0, x1, z0, z1, n, m, dy, col, o) => { const P = [], C = [], U = [], I = [], k = color(col), rn = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v); };
        for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { let u = i / n, v = j / m, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v; const px = (x1 - x0) / n * .8, pz = (z1 - z0) / m * .8; if (j == 0 || j == m) z += (j ? -1 : 1) * rn(i, j + o) * pz; if (i == 0) x += rn(j, o) * px; if (i == n) x -= rn(j, o + 5) * px; P.push(x, alto(x, z) + dy, z); C.push(k.r, k.g, k.b, 1); U.push(x / 7, z / 7); if (i < n && j < m) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }
        const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); b.setIndex(I); b.computeVertexNormals(); const q = new THREE.Mesh(b, conMat('tierra', { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 - o, polygonOffsetUnits: -4 - o })); q.receiveShadow = true; q.renderOrder = 1 + o * .1; g.add(q); };
      manto(-679, -611, 319.4, 385.4, 34, 34, .09, '#d9c49a', 1); manto(-652, -590, 342.9, 353.9, 40, 6, .12, '#efe0bd', 2);

      // Cartel de carretera a la salida de Calle Lagartera
      const yC = alto(-600, 339.4);
      levanta(o => { for (const q of [-1.45, 1.45]) { o.tubo(q, -.5, 0, .05, .05, 4.0, 10, '#9aa0a4'); o.tubo(q, -.1, 0, .16, .14, .14, 10, '#a8a49a'); } o.bisel(0, 2.56, 0, 3.5, .9, .1, '#c9cdd0', .03); }, -600, yC, 339.4, Math.PI / 2);
      const mCartel = rotulo('LAGARTERA · 0 km', '#1f5fa8', 512, 128);
      const cartelM = new THREE.Mesh(new THREE.BoxGeometry(3.4, .82, .12), [mMarco, mMarco, mMarco, mMarco, mCartel, mCartel]);
      cartelM.position.set(-600, yC + 3.0, 339.4); cartelM.rotation.y = Math.PI / 2; g.add(cartelM);

      // 4 casas mal puestas (torcidas, irregulares, tejados inclinados, chapuzas fuera)
      for (const c of LAG.casas) {
        const y0 = alto(c.x, c.z), W = c.w / 2, D = c.d / 2, H = c.h, k = c.inc, alm = c.id == 'almacen';
        levanta(o => {
          o.con(alm ? 'bloque' : 'cal', () => o.caja(0, -.8, 0, c.w, H + .8, c.d, alm ? '#e2dccd' : c.pared)); o.con('mamp', () => { o.caja(0, -.8, 0, c.w + .1, 1.55 + k * 4, c.d + .1, LADR); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) o.caja(s * (W - .12), i * H / 6, D - .1, i % 2 ? .42 : .3, H / 6 - .02, .28, LADR); });
          // tejado vencido: cada esquina cae a su aire, como en las casas viejas
          const e = .42, E1 = [[-W - e, H - .1 + k * 3, D + e], [W + e, H - .1 - k * 2, D + e], [W + e, H - .05 + k * 2.4, -D - e], [-W - e, H - .1 - k * 2.6, -D - e]], c0 = [-W * .55, H + 1.75 - k * 3, .15], c1 = [W * .6, H + 1.6 + k * 4, -.12], caras = [[E1[0], E1[1], c1, c0], [E1[2], E1[3], c0, c1], [E1[1], E1[2], c1], [E1[3], E1[0], c0]];
          o.con(alm ? 'uralita' : 'teja', () => { for (const q of caras) o.cara(q, alm ? '#b9bcb9' : c.id == 'pajar' ? '#d8bd86' : '#cfa88c', [0, H - 6, 0]); }); for (const q of caras) o.cara(q.map(p => [p[0], p[1] - .07, p[2]]), '#6b4a34', [0, H + 12, 0]); for (let i = 0; i < 4; i++) { const a = E1[i], b = E1[(i + 1) % 4]; o.cara([a, b, [b[0], b[1] - .09, b[2]], [a[0], a[1] - .09, a[2]]], '#7a5238', [0, H, 0]); }
          for (let i = 0; i < 7; i++) o.geo(new THREE.CylinderGeometry(.055, .06, .5, 7), '#5a3f2a', -W + .3 + i * (c.w - .6) / 6, H - .22, D + .2, Math.PI / 2);
          // puerta de tablas y ventana con postigos, torcidas
          const z = D + .055; o.con('madera', () => { for (let i = 0; i < 5; i++) o.geo(new THREE.BoxGeometry(.215, 2.02, .06), '#7a5236', .4 - .46 + i * .23, 1.02, z + .02, 0, 0, k * .8); for (const y of [.45, 1.6]) o.geo(new THREE.BoxGeometry(1.1, .12, .04), '#5f3f29', .4, y, z + .07, 0, 0, k * .8); o.geo(new THREE.BoxGeometry(1.45, .16, .14), '#6a4a33', .4, 2.14, z + .02, 0, 0, k * .8); for (const s of [-1, 1]) o.geo(new THREE.BoxGeometry(.13, 2.1, .12), '#6a4a33', .4 + s * .64, 1.05, z + .02, 0, 0, k * .8); o.geo(new THREE.BoxGeometry(1.3, .1, .14), '#6a4a33', -1.3, 1.62, z + .03, 0, 0, -k * 1.1); o.geo(new THREE.BoxGeometry(1.3, .1, .14), '#6a4a33', -1.3, 2.58, z + .03, 0, 0, -k * 1.1); for (const s of [-1, 1]) o.geo(new THREE.BoxGeometry(.42, .92, .05), '#55704f', -1.3 + s * .82, 2.1, z + .06, 0, s * .22, -k * 1.1); });
          o.con('cristal', () => o.geo(new THREE.BoxGeometry(1.06, .88, .04), '#ffffff', -1.3, 2.1, z - .01, 0, 0, -k * 1.1)); for (const q of [-.0]) o.geo(new THREE.BoxGeometry(.05, .88, .05), '#5a4030', -1.3, 2.1, z + .03, 0, 0, -k * 1.1); o.geo(new THREE.BoxGeometry(.05, .16, .06), '#22201e', .78, 1.05, z + .08);
          o.con(alm ? 'visto' : 'cal', () => o.geo(new THREE.BoxGeometry(.6, 2.0, .6), c.pared, -1.2, H + 1.15, -.8, 0, 0, k * 2.2)); o.geo(new THREE.BoxGeometry(.78, .1, .78), '#a5563c', -1.2 - k * 2.2, H + 2.18, -.8, 0, 0, k * 2.2);
          // palé apoyado fuera, en el mismo sitio
          o.con('madera', () => { for (let i = 0; i < 5; i++) o.caja(W + .8, .19, .2 + i * .2, 1.2, .025, .13, '#b8935f'); for (const q of [-.5, 0, .5]) o.caja(W + .8 + q, 0, .6, .09, .19, 1, '#a37f4e'); });
        }, c.x, y0, c.z, c.rot);
      }
      E.add(g);
    })();

    // Icono en el mapa para que Lagartera salga claramente en el borde oeste
    const pLagMapa = {
      id: 'lagartera_cartel', n: 'Lagartera (afueras oeste)', ic: 'L', c: '#c96f24',
      x: -605, z: 340.4, txt: 'Cartel de Lagartera',
      f: () => charla(['Tú', 'Aquí acaba Calle Lagartera y empieza el pueblo de Lagartera... ¡4 casas mal puestas en mitad del campo!'])
    };
    pLagMapa.m = senal(pLagMapa, 1.3, 1.1); PUNTOS.push(pLagMapa);

    const limpiaFuegosLag = () => {
      for (const fm of fuegosMallaLag) { E.remove(fm); GRAFICA.quita(fm.foco); fm.children.forEach(q => { q.geometry.dispose(); q.material.dispose(); }); }
      fuegosMallaLag.length = 0;
    };
    const prendeCasaLag = c => {
      const y = alto(c.x, c.z) + c.h + .5;
      boom(c.x, c.z, 'J');
      llamasLagartera.push({ x: c.x, z: c.z, y, t: reloj + 220 });
      const fg = new THREE.Group();
      const l1 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.2, 7), new THREE.MeshBasicMaterial({ color: '#ff6a00', transparent: true, opacity: .82 }));
      l1.position.y = 1.6;
      const l2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.0, 6), new THREE.MeshBasicMaterial({ color: '#ffd038', transparent: true, opacity: .9 }));
      l2.position.y = 1.3; for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(new THREE.ConeGeometry(.55 + .2 * (i % 3), 1.7 + .5 * (i % 2), 6), i % 2 ? l1.material : l2.material), a = i * 1.26; q.position.set(Math.cos(a) * 1.5, .5 + .2 * (i % 3), Math.sin(a) * 1.3); q.rotation.z = Math.cos(a) * -.16; fg.add(q); }
      fg.foco = GRAFICA.foco({ x: c.x, y: y + 1.8, z: c.z, r: 26, c: '#ff8c2b', k: 3.4, late: 1 }); // con PointLight, cada incendio obligaba a rehacer todos los materiales
      fg.add(l1, l2);
      fg.position.set(c.x, y + .5, c.z);
      E.add(fg);
      fuegosMallaLag.push(fg);
    };

    const puntoSanti = {
      id: 'santi', n: 'Santi (Pistas del Ferial)', ic: 'S', c: '#b83227', trab: 1,
      x: posSanti.x, z: posSanti.z,
      get txt() { return partida.santi ? 'Hablar con Santi' : 'Hablar con Santi (Misión)'; },
      f: () => {
        if (partida.santi) return charla(['Santi', '¡Menuda liada en Lagartera, socio! Aitana todavía me mira raro, pero al menos la sacamos a tiempo.']);
        trabajo('Fuego a Lagartera', function* () {
          limpiaFuegosLag();
          mis.tit = '¡Lagartera en llamas!';
          mis.sub = 'Las 4 casas ardiendo y Aitana a salvo · +1.800 €';
          yield* hablan(
            ['Santi', '¡Eh! Ven a las pistas, que estoy echando humo. Los de Lagartera nos han rajado la pancarta de la Peña el Jaleo y se están riendo de todo Oropesa.'],
            ['Tú', '¿Y qué quieres hacer, Santi?'],
            ['Santi', 'Coge estas granadas y el quad, sal por la Calle Lagartera y préndele fuego a las 4 casas mal puestas de allí. Ojo, que tienen vigilancia.'],
            ['Santi', 'Eso sí... mi novia Aitana es de allí. Hoy en teoría estaba en Talavera, así que tranquilo. ¡Quema las cuatro!']
          );
          J.gran = Math.max(J.gran || 0, 6);
          cocheCerca('quad', '#b83227'); nota('Coge el quad de Santi y sal por la Calle Lagartera', 5);
          for (let i = 0; i < LAG.casas.length; i++) {
            const c = LAG.casas[i];
            objetivo(`Prende fuego a ${c.n} en Lagartera (${i + 1}/4)`);
            ponMeta({ x: c.x, z: c.z }, 3.4);
            let guardas = null;
            while (dist(pos(), c) > 8.5) {
              if (!guardas && i < 3 && dist(pos(), c) < (i ? 60 : 45)) { guardas = []; for (let k = 0; k < (i ? 2 : 1); k++) { const q = cerca(c.x + (k ? 9 : -9), c.z + 8, .8), g = nuevoActor('galgo', 'galgo' + (i + k) % 3, q.x, q.z, { hostil: true, fijo: true, arma: k ? 'escopeta' : 'pistola', vida: 50 }); mis.cosas.push(g); guardas.push(g); } globo(guardas[0], '¡Que vienen los de Oropesa!'); }
              if (mis.cuenta != null && mis.cuenta <= 0) falla('El fuego ha llegado antes que tú');
              yield;
            }
            ponMeta(null);
            prendeCasaLag(c);
            if (i === 0) {
              pide(2);
              charla(['Tú', '¡Primera casa ardiendo! Menuda columna de humo sale de Lagartera...']);
            } else if (i === 2) {
              pide(3);
              yield* hablan(
                ['Santi', '¡HOSTIA! ¡PARA TODO! Me acaba de escribir Aitana... ¡QUE NO SE FUE A TALAVERA! Está en la cuarta casa de Lagartera y el fuego llega allí.'],
                ['Tú', '¡Mierda, Santi! Le abro un cortafuegos y la saco ya mismo.']
              );
              mis.cuenta = 45;
            }
          }
          // Rescate de Aitana justo fuera de la 4ª casa en llamas
          const pAitana = { x: -656, z: 370.4 };
          const aitana = nuevoActor('ami', 'aitana', pAitana.x, pAitana.z, { intocable: true, arma: null, mira: true, manos: true });
          mis.cosas.push(aitana); mis.blip = aitana;
          for (const [gx, gz] of [[-647, 361.4], [-643, 369.4]]) {
            const g = nuevoActor('galgo', 'galgo0', gx, gz, { hostil: true, fijo: true, arma: 'pistola', vida: 65 });
            mis.cosas.push(g);
          }
          mis.cuenta = 40; objetivo('¡Saca a Aitana de entre las llamas, corre!');
          ponMeta(pAitana, 3.0);
          while (dist(pos(), pAitana) > 5.5) { if (mis.cuenta <= 0) falla('No has llegado a tiempo a por Aitana'); yield; }
          mis.cuenta = null; ponMeta(null);
          yield* hablan(
            ['Aitana', '¡¿Pero qué habéis hecho?! ¡Habéis quemado las 4 casas de Lagartera!'],
            ['Tú', '¡Me manda Santi! ¡Sube rápido que volvemos a las pistas de Oropesa!']
          );
          quitaActor(aitana); mis.blip = null; ruido(.18, 420, .14);
          nota('Aitana va contigo · ¡Llévala con Santi a las pistas de la Calle Ferial!');
          objetivo('Lleva a Aitana con Santi, a las pistas de la Calle Ferial');
          ponMeta(posSanti, 3.5);
          mis.cuenta = 60 + metrosA(rutaDe(posSanti)) / 9; galgosEnCoche(35, 80, 2); let otroCoche = reloj + 28;
          while (!(dist(pos(), posSanti) < 7.0 && lento())) {
            if (otroCoche && reloj > otroCoche) { otroCoche = 0; galgosEnCoche(40, 95, 2); }
            if (mis.cuenta <= 0) falla('Aitana se ha bajado en marcha y se ha ido a su casa');
            yield;
          }
          mis.cuenta = null; ponMeta(null); limpia();
          yield* hablan(
            ['Santi', '¡AITANA! ¡Estás bien! Perdóname, cariño, se nos fue un poco de las manos...'],
            ['Aitana', '¡Un poco dice! ¡Has quemado 4 casas! Ya hablaremos tú y yo, Santi...'],
            ['Santi', 'Toma 1.800 €, máquina. Me has salvado el pellejo hoy.']
          );
          partida.santi = 1; salva();
          gana(1800); return 1800;
        });
      }
    };
    puntoSanti.m = senal(puntoSanti, 1.4); PUNTOS.push(puntoSanti);

    /* ---- 11. BAZAR CHINO "ALIKO" (esquina sur Calle Moguer y Plaza del Navarro) ---- */
    const posAliko = cercaSeguro(-167, 61.7, .9);
    (() => {
      const g = new THREE.Group();
      const y0 = alto(posAliko.x - 1.4, posAliko.z);
      const mRot = rotulo('ALIKO · BAZAR', '#c82424', 640, 112);
      const letM = new THREE.Mesh(new THREE.BoxGeometry(3.8, .72, .14), [mMarco, mMarco, mMarco, mMarco, mRot, mRot]);
      letM.position.set(0, 3.05, .1); g.add(letM);
      levanta(o => { o.caja(0, 0, .05, 1.5, 2.3, .1, '#a52222'); for (const s of [-1, 1]) { o.caja(s * .74, 0, .08, .09, 2.36, .14, '#6e1414'); o.con('cristal', () => o.cara([[s * .36 - .3, .75, .12], [s * .36 + .3, .75, .12], [s * .36 + .3, 2.15, .12], [s * .36 - .3, 2.15, .12]], '#ffffff', [0, 1, -3])); o.caja(s * .07, .95, .14, .03, .34, .04, '#c9ccd0'); } o.caja(0, 2.28, .08, 1.56, .1, .14, '#6e1414'); for (let i = 0; i < 3; i++) o.tubo(-1.2 + i * .28, 0, .35, .11, .13, .3, 10, ['#3a78c9', '#d9a42a', '#c9364a'][i]); }, posAliko.x - 1.4, y0, posAliko.z, Math.PI / 2, false);
      g.position.set(posAliko.x - 1.4, y0, posAliko.z);
      g.rotation.y = Math.PI / 2;
      E.add(g);
    })();
    nuevoActor('ami', 'aliko', posAliko.x - .6, posAliko.z + .9, { intocable: true, arma: null, mira: true });

    const menuAliko = () => [
      { n: 'Monster / Energética', s: '4 € · +40 salud', p: 0, f: () => tomaCopa('Bebida energética', 4, ['Aliko', '¡Mucha energía para correr, amigo!'], 40, 0) },
      { n: 'Bolsa de pipas y chuches', s: '2 € · +20 salud', p: 0, f: () => tomaCopa('Pipas y chuches', 2, ['Aliko', 'Muy rico, muy barato.'], 20, 0) },
      { n: 'Botiquín del bazar', s: '18 € · +80 salud', p: 0, f: () => tomaCopa('Botiquín del bazar', 18, ['Aliko', 'Con esto como nuevo.'], 80, 0) },
      { n: 'Chaleco "táctico" barato', s: '45 € · +40 blindaje', p: 45, no: J.chaleco >= 100, f: () => { J.chaleco = Math.min(100, (J.chaleco || 0) + 40); nota('+40 chaleco'); charla(['Aliko', 'Calidad primera, resiste todo.']); } },
      { n: 'Pack de petardos gordos', s: '90 € · +2 granadas', p: 90, f: () => { J.gran = (J.gran || 0) + 2; nota('+2 granadas'); charla(['Aliko', '¡Cuidado no explotar en la tienda!']); } },
      { n: 'Caja de balines y cartuchos', s: '60 € · +30 balas pistola y escopeta', p: 60, f: () => { daMuni('pistola', 30); daMuni('escopeta', 8); nota('Munición recargada'); } }
    ];
    const pAliko = {
      id: 'aliko', n: 'Aliko (Bazar)', ic: 'Z', c: '#c82424',
      x: posAliko.x, z: posAliko.z, txt: 'Entrar al Bazar Aliko',
      f: () => abreTienda('Bazar Aliko · Todo a 100', menuAliko)
    };
    pAliko.m = senal(pAliko, 1.4); PUNTOS.push(pAliko);

    /* ---- 12. DONER KEBAB (antiguo Bar La Fragua) ---- */
    const posKebab = cercaSeguro(-207, 11, .9);
    (() => {
      const g = new THREE.Group();
      const y0 = alto(-207.47, 9.9);
      const mRot = rotulo('DONER KEBAB AMIGO', '#d43a2a', 640, 112);
      const letM = new THREE.Mesh(new THREE.BoxGeometry(4.3, .72, .18), [mMarco, mMarco, mMarco, mMarco, mRot, mRot]);
      letM.position.set(0, 2.75, .22); g.add(letM);
      g.position.set(-207.47, y0, 9.9);
      g.rotation.y = Math.atan2(4.1, 6.2);
      E.add(g);
    })();
    nuevoActor('ami', 'kebab', posKebab.x - .6, posKebab.z - .4, { intocable: true, arma: null, mira: true });

    const menuKebab = () => {
      const vmax = partida.vidaMax || 100;
      return [
        { n: 'Durum Mixto (con todo)', s: '5 € · +75 salud', p: 0, f: () => tomaCopa('Durum Mixto', 5, ['Doner Kebab', '¡Marchando un durum calentito, amego! ¿Con salsa blanca y picante?'], 75, 0) },
        { n: 'Pita Kebab de Pollo', s: '4 € · +60 salud', p: 0, f: () => tomaCopa('Pita Kebab', 4, ['Doner Kebab', 'Toma amego, el mejor kebab de toda Oropesa.'], 60, 0) },
        { n: 'Menú Kebab + Patatas + Bebida', s: '8 € · Salud al máximo', p: 0, f: () => tomaCopa('Menú Kebab Completo', 8, ['Doner Kebab', '¡Buen provecho, amego! Con esto aguantas toda la noche.'], vmax, 0) }
      ];
    };
    const pKebab = {
      id: 'kebab', n: 'Doner Kebab', ic: 'D', c: '#d43a2a',
      x: posKebab.x, z: posKebab.z, txt: 'Pedir un kebab al amego',
      f: () => abreTienda('Doner Kebab · "¿Qué quieres, amego?"', menuKebab)
    };
    pKebab.m = senal(pKebab, 1.4); PUNTOS.push(pKebab);

    /* ---- 13. EL MEDIEVO (interior 3D, Ángel calvo y Gabriel DE EL JALEO con misión guapa) ---- */
    const rMed = INTERIORES.medievo;
    (() => {
      const g = new THREE.Group();
      const W = rMed.hw * 2, D = rMed.hd * 2, H = 4.9;
      const hw = rMed.hw, hd = rMed.hd; rMed.salas = [g, new THREE.Group()]; const gw = rMed.salas[1]; E.add(gw); const P0 = [rMed.cx, rMed.floorY, rMed.cz];
      const luzM = []; levanta(o => {
        o.con('madera', () => { o.caja(0, -.24, 0, W + .6, .24, D + .6, '#8a6244'); });
        const pared = (x, z, w, d) => { o.con('sillarejo', () => o.caja(x, 1.25, z, w, H - 1.25, d, '#d9c3a0')); o.con('madera', () => o.caja(x, 0, z, w, 1.25, d, '#6b4630')); };
        pared(0, -hd - .2, W + .6, .4); pared(0, hd + .2, W + .6, .4); pared(-hw - .2, 0, .4, D + .6); pared(hw + .2, 0, .4, D + .6);
        o.con('madera', () => { for (const s of [-1, 1]) { o.caja(0, 1.22, s * (hd - .04), W, .1, .1, '#4f3322'); o.caja(s * (hw - .04), 1.22, 0, .1, .1, D, '#4f3322'); o.caja(0, 0, s * (hd - .03), W, .16, .07, '#4f3322'); o.caja(s * (hw - .03), 0, 0, .07, .16, D, '#4f3322'); } });
        // techo de tablas sobre vigas y pies derechos adosados
        o.con('madera', () => { o.caja(0, H, 0, W + .6, .2, D + .6, '#5a3d2a'); for (let i = 0; i < 9; i++) o.caja(0, H - .24, -7.2 + i * 1.8, W, .26, .2, '#5b3c28'); for (const x of [-4.5, 4.5]) o.caja(x, H - .46, 0, .3, .24, D, '#4f3322'); for (const s of [-1, 1]) for (const z of [-7.8, -2.6, 2.6, 7.8]) { o.caja(s * (hw - .11), 0, z, .22, H - .4, .26, '#4f3322'); o.geo(new THREE.BoxGeometry(.9, .16, .16), '#4f3322', s * (hw - .5), H - .75, z, 0, 0, s * .75); } });
        // barra: frente de cuarterones, encimera gruesa, reposapiés y grifo
        o.con('madera', () => { o.caja(0, 0, -4.6, 8.3, 1.02, 1.16, '#6a432b'); o.bisel(0, 1.0, -4.6, 8.5, .11, 1.38, '#8f5f3a', .03); for (let i = 0; i < 8; i++) { const x = -3.6 + i * 1.03; o.caja(x, .2, -4.0, .86, .66, .04, '#7a5034'); o.caja(x, .28, -3.975, .66, .5, .03, '#5f3d27'); } }); o.geo(new THREE.CylinderGeometry(.028, .028, 8.2, 8), '#c79a3e', 0, .2, -3.78, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) o.caja(-4 + i * 2, .18, -3.87, .04, .05, .2, '#a87f2e');
        o.tubo(1.4, 1.11, -4.75, .1, .08, .05, 12, '#c9ccd0'); o.tubo(1.4, 1.16, -4.75, .05, .05, .34, 10, '#c79a3e'); o.geo(new THREE.CylinderGeometry(.045, .045, .56, 10), '#c79a3e', 1.4, 1.5, -4.75, 0, 0, Math.PI / 2); for (const q of [-.18, 0, .18]) { o.geo(new THREE.CylinderGeometry(.014, .014, .14, 6), '#c9ccd0', 1.4 + q, 1.44, -4.66, .5); o.tubo(1.4 + q, 1.55, -4.75, .02, .028, .17, 8, ['#8f2424', '#1b1b1b', '#2f6a3a'][Math.round(q / .18) + 1]); }
        for (let i = 0; i < 6; i++) vaso(o, -2.9 + i * .13, 1.11, -4.85 + (i % 2) * .12, i % 3 ? '#e2b23a' : '#e8e4da'); for (let i = 0; i < 3; i++) vaso(o, 2.6 + i * .34, 1.11, -4.3 + (i % 2) * .1);
        // estantería del fondo con el botellero lleno
        o.con('madera', () => { o.caja(0, .95, -hd + .06, 7.6, 1.95, .1, '#553722'); for (const y of [.95, 1.5, 2.05, 2.62, 2.9]) o.caja(0, y, -hd + .28, 7.7, .05, .42, '#7a5034'); for (let i = 0; i <= 5; i++) o.caja(-3.8 + i * 1.52, .95, -hd + .28, .07, 1.95, .42, '#6a432b'); o.caja(0, 0, -hd + .3, 7.7, .95, .5, '#5f3d27'); });
        for (let e = 0; e < 3; e++) for (let i = 0; i < 40; i++) { const x = -3.66 + i * .188; if (Math.abs((x + 3.8) % 1.52) < .09 || (i * 7 + e * 5) % 11 == 0) continue; botella(o, x, 1.0 + e * .55, -hd + .3 + ((i * 5 + e) % 3) * .05, i * 3 + e * 5 + (i % 4)); }
        // mesas de roble con vela y jarras
        for (const s of [-1, 1]) { const x = s * 4.6, z = 1.4; o.con('madera', () => { o.bisel(x, .74, z, 1.5, .08, 1.5, '#a5733f', .02); o.caja(x, .62, z, 1.2, .12, 1.2, '#6a432b'); for (const a of [-1, 1]) for (const b of [-1, 1]) o.caja(x + a * .56, 0, z + b * .56, .12, .64, .12, '#6a432b'); o.caja(x, .16, z, 1.05, .08, .1, '#6a432b'); }); o.tubo(x, .82, z, .09, .1, .02, 12, '#8d8f92'); o.tubo(x, .84, z, .035, .032, .13, 8, '#f0e6cc'); vaso(o, x - .4, .82, z + .2); vaso(o, x + .42, .82, z - .25); o.tubo(x + .1, .82, z + .45, .13, .14, .015, 14, '#e8e2d4'); luzM.push([x, .98, z]); }
        // escudos, espadas y pendones en la piedra
        for (const [x, y, z, a, c1, c2] of [[-hw + .06, 2.7, -.2, Math.PI / 2, '#8f2424', '#d9b24a'], [hw - .06, 2.7, -.2, -Math.PI / 2, '#1f3f7a', '#e8e2d4'], [-5.6, 2.6, -hd + .06, 0, '#2f5a3a', '#d9b24a'], [5.6, 2.6, -hd + .06, 0, '#8f2424', '#e8e2d4']]) { const c = Math.cos(a), s = Math.sin(a), P = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c], F = P(0, 0, -2); const esc = (k, w, col) => o.cara([[-.34, .4], [.34, .4], [.34, -.05], [.2, -.32], [0, -.48], [-.2, -.32], [-.34, -.05]].map(q => P(q[0] * k, q[1] * k, w)), col, F); for (const g of [-1, 1]) { o.cara([P(-.62 * g, -.52, .02), P(-.56 * g, -.56, .02), P(.6 * g, .56, .02), P(.55 * g, .6, .02)], '#b9bdc2', F); } esc(1.08, .045, '#8d8f92'); esc(1, .055, c1); o.cara([P(-.06, .38, .062), P(.06, .38, .062), P(.06, -.42, .062), P(-.06, -.42, .062)], c2, F); o.cara([P(-.32, .12, .062), P(.32, .12, .062), P(.32, .0, .062), P(-.32, .0, .062)], c2, F); }
        for (const s of [-1, 1]) for (const z of [-5, 5]) { const x = s * (hw - .05), c = z < 0 ? '#7a1f24' : '#24407a'; o.cara([[x, 3.9, z - .45], [x, 3.9, z + .45], [x, 2.1, z + .45], [x, 1.75, z], [x, 2.1, z - .45]], c, [s * 20, 3, z]); o.cara([[x - s * .01, 3.6, z - .45], [x - s * .01, 3.6, z + .45], [x - s * .01, 3.45, z + .45], [x - s * .01, 3.45, z - .45]], '#d9b24a', [s * 20, 3, z]); o.geo(new THREE.CylinderGeometry(.022, .022, 1.1, 6), '#2a211a', x - s * .03, 3.92, z, Math.PI / 2); }
        // apliques de hierro y dos coronas de luz
        for (const s of [-1, 1]) for (const z of [-2.6, 2.6]) { o.caja(s * (hw - .3), 2.55, z, .22, .04, .04, '#1a1a1a'); o.tubo(s * (hw - .4), 2.52, z, .07, .1, .09, 10, '#1a1a1a'); luzM.push([s * (hw - .4), 2.62, z]); }
        for (const z of [-1.4, 3.6]) { o.geo(new THREE.TorusGeometry(.75, .035, 6, 28), '#1a1a1a', 0, 3.45, z, Math.PI / 2); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .4; o.geo(new THREE.CylinderGeometry(.01, .01, 1.35, 5), '#1a1a1a', Math.cos(a) * .37, 4.05, z + Math.sin(a) * .37, Math.sin(a) * -.58, 0, Math.cos(a) * .58); } for (let i = 0; i < 8; i++) { const a = i * .7854; o.tubo(Math.cos(a) * .75, 3.47, z + Math.sin(a) * .75, .03, .03, .1, 7, '#f0e6cc'); luzM.push([Math.cos(a) * .75, 3.58, z + Math.sin(a) * .75]); } }
      }, ...P0, 0, false, gw);
      brillo(b => { for (const [x, y, z] of luzM) { b.tubo(x, y, z, .018, .024, .03, 6, '#fff0b8'); b.tubo(x, y + .03, z, .024, 0, .06, 6, '#ffb347'); } }, ...P0, 0, gw);
      const mRot = rotulo('EL MEDIEVO · Cervecería', '#4a3826', 640, 112);
      const l = new THREE.Mesh(new THREE.BoxGeometry(5.5, .85, .12), [mMarco, mMarco, mMarco, mMarco, mRot, mRot]);
      l.position.set(0, 3.6, -rMed.hd + .12); g.add(l);
      for (const [x, y, z, k, r] of [[0, 3.6, -1.4, 3.1, 17], [0, 3.6, 3.6, 2.9, 17], [-hw + .8, 2.8, 0, 1.7, 11], [hw - .8, 2.8, 0, 1.7, 11], [0, 2.9, -6.2, 2.0, 9]]) GRAFICA.foco({ x: rMed.cx + x, y: rMed.floorY + y, z: rMed.cz + z, r, c: '#ffc680', k, late: y > 3 ? 0 : 0, si: () => GRAFICA.interior == rMed });
      ponPuertaSalida(g, rMed);
      [
        { n: 'Taburete barra izq', dx: -3.0, dz: -2.8, a: Math.PI },
        { n: 'Taburete barra der', dx:  2.8, dz: -2.8, a: Math.PI },
        { n: 'Mesa izq (A)',       dx: -6.2, dz:  1.4, a: Math.PI / 2 },
        { n: 'Mesa izq (B)',       dx: -3.0, dz:  1.4, a: -Math.PI / 2 },
        { n: 'Mesa der (A)',       dx:  3.0, dz:  1.4, a: Math.PI / 2 },
        { n: 'Mesa der (B)',       dx:  6.2, dz:  1.4, a: -Math.PI / 2 }
      ].forEach((s, idx) => {
        levanta(o => taburete(o, 0, 0, '#8f2424'), rMed.cx + s.dx, rMed.floorY, rMed.cz + s.dz, s.a, false, rMed.salas[1]);
        PUNTOS.push({
          id: 'med_silla_' + idx, n: s.n, ic: '', c: '#8a5a34',
          modInt: 'medievo', radio: 1.45,
          x: rMed.cx + s.dx, z: rMed.cz + s.dz, m: new THREE.Group(),
          txt: 'Sentarse (' + s.n + ')',
          f: () => sientaEn({ x: rMed.cx + s.dx, y: rMed.floorY + .3, z: rMed.cz + s.dz, a: s.a })
        });
      });
      g.position.set(rMed.cx, rMed.floorY, rMed.cz);
      E.add(g);
    })();

    const angelAct   = nuevoActor('ami', 'angel',   rMed.cx,       rMed.cz - 6.1, { intocable: true, arma: null, mira: true });
    const gabrielAct = nuevoActor('ami', 'gabriel', rMed.cx + 5.6, rMed.cz - 2.6, { intocable: true, arma: null, mira: true });
    rMed.actores.push(angelAct, gabrielAct);

    const menuMedievo = () => {
      const gratis = !!partida.gabriel;
      return [
        ...(mis && mis.birra === 0 ? [{ n: 'Cerveza para llevar · para Katy', s: J.din < 5 ? 'Ángel te la fía' : '5 €', p: J.din < 5 ? 0 : 5, f: () => { mis.birra = 1; pitido(784, .1); pitido(1047, .14, .09); cierraTodo(); nota('Cerveza para Katy, bien fría'); } }] : []),
        { n: 'Caña bien tirada', s: gratis ? 'GRATIS (barra libre de El Jaleo) · +35 salud' : '3 € · +35 salud', p: 0, f: () => tomaCopa('Caña bien tirada', gratis ? 0 : 3, ['Ángel', gratis ? '¡Invita la casa, crack de Peña el Jaleo!' : '¡Ahí va esa caña bien fresquita!']) },
        { n: 'Cubata de la casa', s: gratis ? 'GRATIS (barra libre de El Jaleo) · +35 salud' : '6 € · +35 salud y alegría', p: 0, f: () => tomaCopa('Cubata de la casa', gratis ? 0 : 6, ['Ángel', gratis ? '¡Otro cubata gratis por recuperar el equipo!' : 'Cargadito, como le gusta a la gente de Oropesa.']) },
        { n: 'Chupito medieval', s: gratis ? 'GRATIS (barra libre de El Jaleo) · pega fuerte' : '4 € · pega fuerte', p: 0, f: () => tomaCopa('Chupito medieval', gratis ? 0 : 4, ['Ángel', '¡Hasta el fondo, campeón!']) },
        ...TAPAS()
      ];
    };

    const pMedEnt = {
      id: 'medievo_ent', n: 'El Medievo', ic: 'E', c: '#6b4a2e',
      x: rMed.ext.x, z: rMed.ext.z, txt: 'Entrar a El Medievo',
      f: () => entraInterior('medievo')
    };
    pMedEnt.m = senal(pMedEnt, 1.4); PUNTOS.push(pMedEnt);

    const pMedBarra = {
      id: 'medievo_barra', n: 'Barra · Ángel', ic: 'B', c: '#d99a10',
      modInt: 'medievo', radio: 2.5,
      x: rMed.cx, z: rMed.cz - 3.1,
      txt: 'Pedir una copa a Ángel',
      f: () => abreTienda('El Medievo · Barra de Ángel', menuMedievo)
    };
    pMedBarra.m = senal(pMedBarra, 1.2, 1.1); PUNTOS.push(pMedBarra);


    /* ---- 13b. «TRES TORRES»: tragaperras de El Medievo. Ficticia y solo con dinero del juego ---- */
    const pTorres = (() => {
      const X = rMed.cx + rMed.hw - .5, Z = rMed.cz + 5.1, F = rMed.floorY;
      const pinta = (g, k, x, y, r) => { g.save(); g.translate(x, y); g.scale(r, r); g.lineWidth = .07; g.lineJoin = 'round'; g.strokeStyle = '#2a1a12'; const P = (c, ...q) => { g.fillStyle = c; g.beginPath(); q.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); g.stroke(); }, O = (c, a, b, u, v = u) => { g.fillStyle = c; g.beginPath(); g.ellipse(a, b, u, v, 0, 0, 7); g.fill(); g.stroke(); };
        if (k == 0) { P('#cdb48a', [-.52,.85], [-.45,-.42], [-.62,-.42], [-.62,-.86], [-.36,-.86], [-.36,-.64], [-.13,-.64], [-.13,-.86], [.13,-.86], [.13,-.64], [.36,-.64], [.36,-.86], [.62,-.86], [.62,-.42], [.45,-.42], [.52,.85]); P('#3a2418', [-.17,.85], [-.17,.4], [0,.2], [.17,.4], [.17,.85]); P('#3a2418', [-.07,.02], [-.07,-.25], [.07,-.25], [.07,.02]); }
        if (k == 1) { P('#e8b93a', [-.75,.5], [-.85,-.45], [-.4,.02], [0,-.7], [.4,.02], [.85,-.45], [.75,.5]); O('#b3262b', 0, .28, .13); O('#2f6a3a', -.42, .3, .09); O('#2f6a3a', .42, .3, .09); }
        if (k == 2) { P('#1b1c20', [.1,.12], [.9,.02], [.35,.42]); O('#f4f2ea', 0, .1, .48, .3); P('#f4f2ea', [-.42,.02], [-.55,-.62], [-.38,-.66], [-.2,-.05]); O('#f4f2ea', -.5, -.66, .17); P('#d4482a', [-.64,-.7], [-.98,-.54], [-.62,-.58]); g.strokeStyle = '#d4482a'; g.beginPath(); g.moveTo(-.02,.4); g.lineTo(-.06,.9); g.moveTo(.16,.38); g.lineTo(.16,.9); g.stroke(); }
        if (k == 3) { O('#c98a1c', 0, .1, .78, .56); P('#f2d583', [0,.1], [.76,-.02], [.5,.55], [.1,.66]); g.strokeStyle = '#8a5a14'; for (const q of [-.4, -.1]) { g.beginPath(); g.moveTo(q-.2, -.22); g.lineTo(q+.05, .3); g.stroke(); } }
        if (k == 4) { O('#6f8a3c', -.22, .2, .4, .5); O('#56702c', .3, .26, .36, .46); O('#b3262b', -.2, -.12, .11); P('#4f7a3a', [0,-.3], [.1,-.85], [.55,-.7], [.3,-.4]); }
        if (k == 5) { P('#d9a531', [-.68,.5], [-.46,.2], [-.4,-.4], [-.12,-.7], [.12,-.7], [.4,-.4], [.46,.2], [.68,.5]); O('#7a5312', 0, .62, .15); } g.restore(); };
      const mueble = document.createElement('canvas'); mueble.width = 256; mueble.height = 512; { const g = mueble.getContext('2d'), b = g.createLinearGradient(0, 0, 0, 512); b.addColorStop(0, '#7a1f24'); b.addColorStop(1, '#2a0f12'); g.fillStyle = b; g.fillRect(0, 0, 256, 512); g.fillStyle = '#e8b93a'; g.fillRect(14, 16, 228, 92); g.fillStyle = '#4a1216'; g.fillRect(20, 22, 216, 80); g.fillStyle = '#ffe2a0'; g.textAlign = 'center'; g.font = '44px "Alfa Slab One",Georgia,serif'; g.fillText('TRES', 128, 62); g.font = '30px "Alfa Slab One",Georgia,serif'; g.fillText('TORRES', 128, 94); g.fillStyle = '#e8b93a'; g.fillRect(18, 128, 220, 112); for (let i = 0; i < 3; i++) { g.fillStyle = '#fbf6e6'; g.fillRect(26+i*70, 136, 64, 96); pinta(g, i ? (i == 1 ? 0 : 2) : 0, 58+i*70, 184, 26); } g.fillStyle = '#1b1210'; g.fillRect(24, 262, 208, 44); for (const [x, c] of [[62, '#d8362f'], [128, '#e8b93a'], [194, '#3f8a4a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, 284, 14, 0, 7); g.fill(); } pinta(g, 0, 128, 392, 62); g.fillStyle = '#ffe2a0'; g.font = '15px sans-serif'; g.fillText('SOLO DINERO DEL JUEGO', 128, 492); }
      const tx = new THREE.CanvasTexture(mueble); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 4; const mF = new THREE.MeshLambertMaterial({ map: tx, emissiveMap: tx, emissive: '#ffffff', emissiveIntensity: .42 }), mL = new THREE.MeshLambertMaterial({ color: '#2a1214' }), M = new THREE.Mesh(new THREE.BoxGeometry(.78, 1.62, .62), [mL, mL, mL, mL, mL, mF]); M.rotation.y = Math.PI/2; M.position.set(X, F+.98, Z); const pie = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .5), mL); pie.rotation.y = Math.PI/2; pie.position.set(X, F+.1, Z); rMed.salas[1].add(M, pie); rMed.obs.push([rMed.hw-.5, 5.1, .42, .48]);
      GRAFICA.foco({ x: X-.7, y: F+1.6, z: Z, r: 3.2, c: '#ff9a5a', k: .8, late: .3, si: () => GRAFICA.interior == rMed });
      let caja = null, gira = 0, res = [0, 1, 2], ap = 1, txt = '', RAF = 0; const alza = Array(3).fill(0);
      // 6 dibujos con distinto peso: de media devuelve 91 de cada 100
      const PESO = [2, 3, 4, 5, 6, 7], SUMA = PESO.reduce((a, b) => a+b), saca = () => { let q = Math.random()*SUMA; for (let i = 0; i < 6; i++) if ((q -= PESO[i]) < 0) return i; return 5; };
      const premio = r => r[0] == r[1] && r[1] == r[2] ? [120, 45, 25, 14, 8, 5][r[0]] : r.filter(q => q == 0).length == 2 ? 5 : r.filter(q => q == 0).length == 1 && (r[0] == r[1] || r[1] == r[2] || r[0] == r[2]) ? 2 : r[0] == r[1] || r[1] == r[2] ? 1 : 0;
      const cierra = () => { if (!caja) return; cancelAnimationFrame(RAF); caja.remove(); caja = null; est = 'juego'; salva(); };
      function abre() { if (caja) return; est = 'tienda'; suelta_(); caja = document.createElement('section'); caja.className = 'capa'; caja.id = 'torres'; caja.innerHTML = '<div class="tt"><h2>Tres Torres</h2><canvas width="660" height="230"></canvas><p class="tt-t" role="status"></p><div class="tt-b"><button class="bg" data-a="ap"></button><button class="bg tt-g" data-a="t">Tirar</button><button class="bg" data-a="x">Salir</button></div><small>Juego inventado, solo con dinero de la partida. Tres torres: ×120 · dos torres: ×5 · tres iguales: de ×5 a ×45</small></div>'; document.querySelector('#todo').append(caja); caja.onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (a == 'x') cierra(); else if (a == 'ap' && !gira) { ap = ap == 1 ? 5 : ap == 5 ? 20 : 1; } else if (a == 't') tira(); }; txt = 'Elige apuesta y tira'; bucle(); }
      function tira() { if (gira) return; if (J.din < ap) { txt = 'No te llega para esa apuesta'; return; } gana(-ap); res = [saca(), saca(), saca()]; gira = performance.now(); txt = '…'; pitido(220, .08); }
      function bucle() { if (!caja) return; RAF = requestAnimationFrame(bucle); const g = caja.querySelector('canvas').getContext('2d'), t = gira ? performance.now()-gira : 1e9; g.fillStyle = '#e8b93a'; g.fillRect(0, 0, 660, 230); for (let i = 0; i < 3; i++) { const fin = 900+i*550, on = gira && t < fin, x = 14+i*216; g.save(); g.beginPath(); g.rect(x, 14, 200, 202); g.clip(); g.fillStyle = '#fbf6e6'; g.fillRect(x, 14, 200, 202); const f = on ? (t*.012*(1-.45*t/fin))%1 : 0, b = on ? Math.floor(t*.012+i*2) : 0; if (on) { for (let k = -1; k < 2; k++) pinta(g, ((b-k)%6+6)%6, x+100, 115+(k+f)*170, 66); alza[i] = 1; } else { if (alza[i]) { alza[i] = 0; pitido(330+i*110, .07); } const s = Math.max(0, 1-(t-fin)/220); pinta(g, res[i], x+100, 115+Math.sin(s*9)*14*s, 66); } const o = g.createLinearGradient(0, 14, 0, 216); o.addColorStop(0, 'rgba(40,20,10,.55)'); o.addColorStop(.25, 'rgba(40,20,10,0)'); o.addColorStop(.75, 'rgba(40,20,10,0)'); o.addColorStop(1, 'rgba(40,20,10,.55)'); g.fillStyle = o; g.fillRect(x, 14, 200, 202); g.restore(); }
        if (gira && t > 2150) { gira = 0; const n = premio(res)*ap; if (n) { gana(n); txt = res.every(q => q == 0) ? `¡TRES TORRES! +${n} €` : `Premio: +${n} €`; pitido(784, .1); pitido(988, .12, .1); pitido(1319, .2, .22); } else txt = 'Nada. Otra vez será'; salva(); }
        caja.querySelector('.tt-t').textContent = `${txt}   ·   Tienes ${J.din} €`; caja.querySelector('[data-a=ap]').textContent = `Apuesta: ${ap} €`; caja.querySelector('[data-a=t]').disabled = !!gira; }
      addEventListener('keydown', e => { if (!caja) return; if (e.key == 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cierra(); } else if (e.key == ' ' || e.key == 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); tira(); } }, true);
      const p = { id: 'tres_torres', n: 'Tres Torres', ic: 'T', c: '#b3262b', modInt: 'medievo', radio: 1.7, x: X-1.1, z: Z, m: new THREE.Group(), txt: 'Jugar a la tragaperras Tres Torres', f: abre }; PUNTOS.push(p); return Object.assign(p, { premio, PESO, SUMA, cierra });
    })();

    // GABRIEL (Peña el Jaleo) con misión épica: "El altavoz secuestrado"
    const pMedGabriel = {
      id: 'medievo_gabriel', n: 'Gabriel (Peña el Jaleo)', ic: 'G', c: '#2a7a4a', trab: 1,
      modInt: 'medievo', radio: 2.5,
      x: rMed.cx + 5.6, z: rMed.cz - 1.6,
      get txt() { return partida.gabriel ? 'Hablar con Gabriel' : 'Hablar con Gabriel (Misión)'; },
      f: () => {
        if (partida.gabriel) {
          return charla(['Gabriel', elegir([
            '¡Grande, tío! Pídete lo que quieras con Ángel, que desde lo del equipo tienes barra libre aquí en El Medievo.',
            'El sábado montamos la mejor fiesta de Oropesa gracias a ti. ¡Viva Peña el Jaleo!',
            '¿Has probado ya el Rally 4x4 que te dejé en la puerta de la peña?'
          ])]);
        }
        trabajo('El altavoz secuestrado', function* () {
          mis.tit = '¡Fiesta salvada!';
          mis.sub = '+1.200 €, subfusil, chaleco y barra libre en El Medievo';
          yield* hablan(
            ['Gabriel', '¡Tío, menos mal que entras a El Medievo! Soy de la Peña el Jaleo y nos acaban de hacer una faena gorda.'],
            ['Tú', '¿Qué ha pasado ahora, Gabriel?'],
            ['Gabriel', 'Los Galgos han reventado la cerradura y se han llevado nuestra furgoneta con la etapa de potencia y los barriles de cerveza. La tienen escondida en la nave del Recinto Ferial.'],
            ['Gabriel', 'Sal, recupera la furgo y tráela a la puerta de Peña el Jaleo. Si lo consigues, te pago 1.200 €, te equipo hasta arriba y te consigo barra libre de por vida aquí en El Medievo.']
          );
          const posFurgo = paraCoche(LUG.nave.x, LUG.nave.z, 60, 2.2);
          const furgo = hazVeh(2, '#1f2326', posFurgo.x, posFurgo.z, azar(TAU));
          furgo.fijo = true; furgo.vida = 340;
          // Altavoces con luces neón en el techo de la furgo de Peña el Jaleo
          const mAltB = new THREE.MeshLambertMaterial({ color: '#17181b' });
          const mLedB = new THREE.MeshBasicMaterial({ color: '#38b6ff' });
          for (const ox of [-.42, .42]) {
            const box = new THREE.Mesh(new THREE.BoxGeometry(.55, .42, .65), mAltB);
            box.position.set(ox, 2.18, -.55); furgo.m.caja.add(box);
            const led = new THREE.Mesh(new THREE.RingGeometry(.1, .16, 12), mLedB);
            led.position.set(ox, 2.18, -.21); furgo.m.caja.add(led);
          }
          mis.cosas.push(furgo); mis.blip = furgo;

          // 3 Galgos custodiando la furgoneta robada
          const guardias = [];
          for (let k = 0; k < 3; k++) {
            const ang = k * TAU / 3;
            const pg = cercaSeguro(posFurgo.x + Math.cos(ang) * 5.2, posFurgo.z + Math.sin(ang) * 5.2, .8, 12);
            const e = nuevoActor('galgo', 'galgo' + k, pg.x, pg.z, { hostil: true, fijo: true, arma: k == 0 ? 'escopeta' : 'pistola', vida: 75 });
            mis.cosas.push(e); guardias.push(e);
          }

          objetivo('Sal de El Medievo y ve al Recinto Ferial a por la furgo de Peña el Jaleo');
          ponMeta(posFurgo, 3.2); while (GRAFICA.interior) yield; if (cocheCerca('rally', '#1f7ec2') != J.coche) nota('Gabriel te deja un coche en la puerta', 4);
          while (J.coche != furgo) {
            if (furgo.quemado) falla('La furgoneta de Peña el Jaleo ha ardido');
            const vivos = guardias.filter(g => !g.muerto && !g.fuera).length;
            if (dist(pos(), posFurgo) < 42 && vivos > 0) {
              objetivo(`Quítale la furgo de El Jaleo a Los Galgos (quedan ${vivos} guardias)`);
            }
            yield;
          }
          ponMeta(null); mis.blip = null;

          // ¡Emboscada y persecución!
          pide(2);
          if (typeof galgosEnCoche == 'function') galgosEnCoche(38, 72, 2);
          charla(['Tú', '¡La tengo! ¡Los Galgos y la Guardia vienen detrás! ¡Directo a Peña el Jaleo!']);
          objetivo('Lleva la furgoneta robada a la puerta de Peña el Jaleo (junto al Instituto)');
          const entrega = { x: posPena.x - 5.2, z: posPena.z };
          ponMeta(entrega, 3.6);
          while (!(J.coche == furgo && dist(furgo, entrega) < 6.5 && lento())) {
            if (furgo.quemado) falla('La furgoneta de Peña el Jaleo ha ardido');
            if (J.coche != furgo && dist(J, furgo) > 130) falla('Has abandonado la furgoneta');
            yield;
          }
          ponMeta(null); furgo.v = 0; baja(true); furgo.fijo = false; limpia();
          // Recompensas épicas
          partida.gabriel = 1;
          daMuni('subfusil', 120);
          J.chaleco = 100;
          try {
            const pReg = paraCoche(posPena.x - 8, posPena.z + 6, 40, 1.6);
            const reg = hazVeh('rally', '#1f7ec2', pReg.x, pReg.z, 0);
            reg.regalo = reg.mia = true;
          } catch (e) {}
          salva();
          yield* hablan(
            ['Gabriel', '¡OLE TÚ, MÁQUINA! Acabas de salvar la fiesta de Peña el Jaleo.'],
            ['Gabriel', 'Te dejo un Rally 4x4 en la puerta, munición y chaleco a tope... ¡y dile a Ángel que tienes barra libre gratis en El Medievo!']
          );
          gana(1200); return 1200;
        });
      }
    };
    pMedGabriel.m = senal(pMedGabriel, 1.15, 1.1); PUNTOS.push(pMedGabriel);

    /* ---- 14. EL CUCHI-TRILL (interior 3D + Daniela) ---- */
    const rCuchi = INTERIORES.cuchi;
    const pDisco = PUNTOS.find(p => p.id == 'disco');
    if (pDisco) {
      rCuchi.ext = { x: pDisco.x, z: pDisco.z };
      pDisco.n = 'El Cuchi-Trill'; pDisco.ic = 'C'; pDisco.c = '#9c27b0';
      if (pDisco.local && pDisco.local.children[0]) {
        const mRotC = rotulo('EL CUCHI-TRILL', pDisco.c);
        pDisco.local.children[0].material = [mMarco, mMarco, mMarco, mMarco, mRotC, mMarco];
      }
      pDisco.f = p => abreTienda(p.n, () => {
        const items = itemsNegocio('disco');
        if (partida.prop && partida.prop.disco != null) {
          items.unshift({
            n: 'Entrar a El Cuchi-Trill',
            s: 'Pasa dentro con amigos y pídele una copa a Daniela',
            p: 0, ya: true,
            f: () => { cierraTodo(); entraInterior('cuchi'); }
          });
        }
        return items;
      });
    }

    const lucesCuchi = [];
    let bolaCuchi = null;
    (() => {
      const g = new THREE.Group();
      const W = rCuchi.hw * 2, D = rCuchi.hd * 2, H = 5.0;
      const hw = rCuchi.hw, hd = rCuchi.hd; rCuchi.salas = [g, new THREE.Group()]; const gw = rCuchi.salas[1]; E.add(gw); const P0 = [rCuchi.cx, rCuchi.floorY, rCuchi.cz];
      levanta(o => {
        o.con('baldosa', () => { o.caja(0, -.24, 0, W + .6, .24, D + .6, '#3a3052'); for (let i = -3; i < 3; i++) for (let j = -2; j < 3; j++) if ((i + j) % 2 == 0) o.cara([[i * 1.2, .012, j * 1.2], [i * 1.2 + 1.2, .012, j * 1.2], [i * 1.2 + 1.2, .012, j * 1.2 + 1.2], [i * 1.2, .012, j * 1.2 + 1.2]], '#6a5a92', [0, -5, 0]); });
        o.con('cal', () => { o.caja(0, 0, -hd - .2, W + .6, H, .4, '#5a4482'); o.caja(0, 0, hd + .2, W + .6, H, .4, '#5a4482'); o.caja(-hw - .2, 0, 0, .4, H, D + .6, '#5a4482'); o.caja(hw + .2, 0, 0, .4, H, D + .6, '#5a4482'); o.caja(0, H, 0, W + .6, .2, D + .6, '#2a2140'); });
        // paredes con listones acolchados y zócalo negro
        for (const s of [-1, 1]) { for (let i = 0; i < 14; i++) o.bisel(s * (hw - .05), .5, -hd + .7 + i * 1.2, .1, 2.5, 1.08, '#3d2c5e', .05); o.caja(s * (hw - .04), 0, 0, .08, .4, D, '#14101f'); } for (let i = 0; i < 15; i++) if (Math.abs(-hw + .66 + i * 1.26) > 1.5) o.bisel(-hw + .66 + i * 1.26, .5, hd - .05, 1.14, 2.5, .1, '#3d2c5e', .05);
        // estructura de focos en el techo
        for (const z of [-2, 2.6]) { for (const q of [-.12, .12]) o.geo(new THREE.CylinderGeometry(.022, .022, W - 1, 6), '#a9adb3', 0, H - .55 + Math.abs(q), z + q, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) o.caja(-8 + i * 2, H - .43, z, .03, .45, .03, '#a9adb3'); for (const x of [-6, -2, 2, 6]) { o.tubo(x, H - .95, z, .13, .09, .3, 10, '#15161a'); o.caja(x, H - .66, z, .05, .16, .3, '#2a2c31'); } }
        // barra retroiluminada, botellero y taburetes altos de fondo
        o.bisel(0, .08, -5, 8.3, .94, 1.16, '#241a3a', .04); o.con('baldosa', () => o.bisel(0, 1.02, -5, 8.5, .08, 1.38, '#d9d2e6', .02)); for (let i = 0; i < 9; i++) o.caja(-4 + i, .14, -4.41, .05, .8, .03, '#5a4482');
        o.caja(0, .9, -hd + .06, 7.4, 2.2, .08, '#17111f'); for (const y of [1.1, 1.75, 2.4]) o.con('baldosa', () => o.caja(0, y, -hd + .28, 7.2, .04, .36, '#cfc6e2')); for (let e = 0; e < 3; e++) for (let i = 0; i < 36; i++) if ((i * 5 + e * 3) % 9) botella(o, -3.45 + i * .197, 1.14 + e * .65, -hd + .28 + (i % 2) * .07, i * 5 + e * 3);
        for (let i = 0; i < 5; i++) vaso(o, -3.4 + i * .16, 1.1, -4.72 - (i % 2) * .12, ['#e23a7a', '#3ad0d8', '#e2b23a'][i % 3]); o.tubo(3.1, 1.1, -4.95, .16, .19, .22, 14, '#b9bdc3'); for (let i = 0; i < 3; i++) botella(o, 3.05 + i * .07, 1.14, -4.98 + (i % 2) * .08, i * 2);
        sofa(o, -8.2, 1, 1.2, 4, '#b02a68', 1); sofa(o, 8.2, 1, 1.2, 4, '#b02a68', -1);
      }, ...P0, 0, false, gw);
      brillo(b => { for (const y of [1.08, 1.73, 2.38]) b.caja(0, y, -hd + .47, 7.2, .02, .02, '#ff5ab0'); b.caja(0, .06, -4.4, 8.2, .03, .03, '#ff3a9a'); b.caja(0, .98, -4.3, 8.3, .025, .03, '#38e0ff'); for (const s of [-1, 1]) { b.caja(s * (hw - .1), 3.08, 0, .04, .04, D - .6, s > 0 ? '#38e0ff' : '#ff3a9a'); b.caja(s * (hw - .1), .42, 0, .04, .03, D - .6, '#9a5aff'); } b.caja(0, 3.08, hd - .1, W - .6, .04, .04, '#9a5aff'); for (const z of [-2, 2.6]) [-6, -2, 2, 6].forEach((x, i) => b.tubo(x, H - .965, z, .11, .11, .02, 10, ['#ff5ab0', '#5ae6ff', '#c98aff', '#ffd45a'][i])); }, ...P0, 0, gw);
      const mRot = rotulo('EL CUCHI-TRILL', '#b8256a', 640, 112);
      const l = new THREE.Mesh(new THREE.BoxGeometry(5.8, .9, .12), [mMarco, mMarco, mMarco, mMarco, mRot, mRot]);
      l.position.set(0, 3.7, -rCuchi.hd + .12); g.add(l);
      const gB = (() => { const P = [], N = [], C = []; for (let j = 0; j < 14; j++) { const a0 = j / 14 * Math.PI, a1 = (j + .9) / 14 * Math.PI, n = Math.max(4, Math.round(26 * Math.sin((a0 + a1) / 2))); for (let i = 0; i < n; i++) { const b0 = i / n * 6.2832, b1 = (i + .9) / n * 6.2832, q = (a, b) => [Math.sin(a) * Math.cos(b) * .6, Math.cos(a) * .6, Math.sin(a) * Math.sin(b) * .6], v = [q(a0, b0), q(a0, b1), q(a1, b1), q(a1, b0)], m = q((a0 + a1) / 2, (b0 + b1) / 2).map(t => t / .6), k = .55 + .45 * Math.abs(Math.sin(i * 12.9 + j * 78.2)); for (const t of [0, 1, 2, 0, 2, 3]) { P.push(...v[t]); N.push(...m); C.push(k, k, k); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; })();
      bolaCuchi = new THREE.Mesh(gB, new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, color: 0x9aa0a8, specular: 0xffffff, shininess: 60 }));
      bolaCuchi.position.set(0, 4.1, .5); g.add(bolaCuchi);
      for (const [lx, lz, col] of [[-5, -1, '#ff2a85'], [5, -1, '#00e5ff'], [0, 3.0, '#d06dff']]) {
        lucesCuchi.push(GRAFICA.foco({ x: rCuchi.cx + lx, y: rCuchi.floorY + 4.3, z: rCuchi.cz + lz, r: 17, c: col, k: 1.8, set intensity(v) { this.k = v * 2.4; }, si: () => GRAFICA.interior == rCuchi }));
      }
      GRAFICA.foco({ x: rCuchi.cx, y: rCuchi.floorY + 2.2, z: rCuchi.cz - 7, r: 8, c: '#ffa0cc', k: 2.4, si: () => GRAFICA.interior == rCuchi });
      ponPuertaSalida(g, rCuchi);
      [
        { n: 'Barra Cuchi izq', dx: -3.0, dz: -3.2, a: Math.PI },
        { n: 'Barra Cuchi der', dx:  3.0, dz: -3.2, a: Math.PI },
        { n: 'Sofá VIP izq 1',  dx: -6.7, dz: -0.2, a: Math.PI / 2 },
        { n: 'Sofá VIP izq 2',  dx: -6.7, dz:  2.2, a: Math.PI / 2 },
        { n: 'Sofá VIP der 1',  dx:  6.7, dz: -0.2, a: -Math.PI / 2 },
        { n: 'Sofá VIP der 2',  dx:  6.7, dz:  2.2, a: -Math.PI / 2 }
      ].forEach((s, idx) => {
        PUNTOS.push({
          id: 'cuchi_silla_' + idx, n: s.n, ic: '', c: '#b8256a',
          modInt: 'cuchi', radio: 1.5,
          x: rCuchi.cx + s.dx, z: rCuchi.cz + s.dz, m: new THREE.Group(),
          txt: 'Sentarse (' + s.n + ')',
          f: () => sientaEn({ x: rCuchi.cx + s.dx, y: rCuchi.floorY + .3, z: rCuchi.cz + s.dz, a: s.a })
        });
      });
      g.position.set(rCuchi.cx, rCuchi.floorY, rCuchi.cz);
      E.add(g);
    })();

    const danielaAct = nuevoActor('ami', 'daniela', rCuchi.cx, rCuchi.cz - 6.5, { intocable: true, arma: null, mira: true });
    rCuchi.actores.push(danielaAct);

    const menuCuchi = () => [
      { n: 'Copa Cuchi-Trill', s: '7 € · +35 salud', p: 0, f: () => tomaCopa('Copa Cuchi-Trill', 7, ['Daniela', '¡Marchando una copa de la casa! A pasarlo bien.']) },
      { n: 'Mojito de Daniela', s: '8 € · +35 salud y ritmo', p: 0, f: () => tomaCopa('Mojito de Daniela', 8, ['Daniela', 'Este es mi especialidad, ya verás qué bueno está.']) },
      { n: 'Ronda de chupitos', s: '10 € · para toda la cuadrilla', p: 0, f: () => tomaCopa('Ronda de chupitos', 10, ['Daniela', '¡Arriba esos vasos, que la noche es joven!']) }
    ];
    const pCuchiBarra = {
      id: 'cuchi_barra', n: 'Barra · Daniela', ic: 'B', c: '#b8256a',
      modInt: 'cuchi', radio: 2.5,
      x: rCuchi.cx, z: rCuchi.cz - 3.5,
      txt: 'Pedir una copa a Daniela',
      f: () => abreTienda('El Cuchi-Trill · Barra de Daniela', menuCuchi)
    };
    pCuchiBarra.m = senal(pCuchiBarra, 1.2, 1.1); PUNTOS.push(pCuchiBarra);

    /* ---- 15. Prioridad por punto MÁS CERCANO en interiores ---- */
    const btnUsar = $('#usar');
    const puntosOrig = puntos;
    puntos = function(dt) {
      puntosOrig(dt);
      if (!interiorActual) return;
      const P = pos(), quieto = lento();
      let mejor = null, dMejor = 1e9;
      for (const p of PUNTOS) {
        if (p.modInt != interiorActual.id) continue;
        if (p.trab && mis) continue;
        const r = p.radio || 2.5;
        const d = Math.hypot(p.x - P.x, p.z - P.z);
        if (d <= r && d < dMejor && !J.muerto && !J.coche && quieto) { dMejor = d; mejor = p; }
      }
      cercaP = mejor;
      const txt = mejor ? (mejor.txt || mejor.n) : '';
      if (btnUsar) { btnUsar.hidden = !txt; if (txt && btnUsar.textContent != txt) btnUsar.textContent = txt; }
    };

    /* ---- 16. RENOMBRES: Carrasquilla (Taxis) y Las Alicias ---- */
    const pTaxi = PUNTOS.find(p => p.id == 'taxi');
    if (pTaxi) {
      pTaxi.n = 'Taxis Carrasquilla';
      pTaxi.txt = 'Empezar turno con Carrasquilla';
      pTaxi.sin = 'Carrasquilla dice: trae un coche para hacer de taxista';
      const pC = cercaSeguro(pTaxi.x + 2.2, pTaxi.z + 1.4, .8);
      nuevoActor('ami', 'carrasq', pC.x, pC.z, { intocable: true, arma: null, mira: true });
    }
    const pModas = PUNTOS.find(p => p.id == 'modas');
    if (pModas) {
      pModas.n = 'Las Alicias';
      if (pModas.local && pModas.local.children[0]) {
        const mRotAli = rotulo('LAS ALICIAS', pModas.c);
        pModas.local.children[0].material = [mMarco, mMarco, mMarco, mMarco, mRotAli, mMarco];
      }
    }

    /* ---- 17. MÁS GARAJES Y ESTABLECIMIENTOS ---- */
    Object.assign(NEGO, {
      churros:  { p: 3500,  r: 95 },
      lavadero: { p: 6500,  r: 180 },
      hostal:   { p: 9000,  r: 250 },
      gaso:     { p: 15000, r: 420 }
    });
    for (const p of [
      { id: 'churros',  n: 'Churrería del Navarro', ic: '€', c: '#c97a24', ...sitio(680, 1720),  f: p => abreTienda(p.n, () => itemsNegocio('churros')) },
      { id: 'lavadero', n: 'Lavadero El Ferial',    ic: '€', c: '#2f82a8', ...sitio(2250, 720),  f: p => abreTienda(p.n, () => itemsNegocio('lavadero')) },
      { id: 'hostal',   n: 'Hostal La Muralla',     ic: '€', c: '#6e5294', ...sitio(940, 820),   f: p => abreTienda(p.n, () => itemsNegocio('hostal')) },
      { id: 'gaso',     n: 'Gasolinera La Salida',  ic: '€', c: '#2f8a45', ...sitio(1650, 2900), f: p => abreTienda(p.n, () => itemsNegocio('gaso')) },
      { id: 'gar_ferial',   n: 'Garaje del Ferial',   ic: 'G', c: '#8a5a9c', coche: 1, txt: 'Guardar vehículo en garaje', sin: 'Trae un vehículo para guardarlo', ...sitio(2450, 620, 2.8),  f: () => guardaCoche() },
      { id: 'gar_castillo', n: 'Garaje del Castillo', ic: 'G', c: '#8a5a9c', coche: 1, txt: 'Guardar vehículo en garaje', sin: 'Trae un vehículo para guardarlo', ...sitio(1020, 680, 2.8), f: () => guardaCoche() }
    ]) {
      p.m = senal(p, p.coche ? 2.4 : 1.5);
      PUNTOS.push(p);
    }

    /* ---- 18. LOS TESTIGOS DEL CUTTYSARK ---- */
    const rutaBares = [
      cercaSeguro(rMed.ext.x + 2, rMed.ext.z, 1.5),
      cercaSeguro(INTERIORES.cuchi.ext.x + 2, INTERIORES.cuchi.ext.z + 2, 1.5),
      cercaSeguro(posKebab.x + 2, posKebab.z, 1.5),
      cercaSeguro(-153.3, 96.7, 1.5)
    ];
    let idxBarCutty = 0, tBrindis = 0, tRonda = 0;
    const cuttyGroup = [];
    const CUTTY = [['blanco', 'Blanco'], ['alejandro', 'Alejandro'], ['vazquez', 'Vázquez']];
    // van de bar en bar por las calles, con el mismo buscador de caminos que guía al jugador
    let rutaD = null, rutaI = -1; const corro = { fin: 0, harto: 0, g: null }; // se paran y arrancan los tres a la vez
    const haciaBar = () => { if (rutaI != idxBarCutty) { rutaI = idxBarCutty; rutaD = rutaHasta(rutaBares[rutaI].x, rutaBares[rutaI].z); } return rutaD; };
    CUTTY.forEach(([look, nombre_], i) => {
      const p0 = cercaSeguro(rutaBares[0].x + (i - 1) * 1.4, rutaBares[0].z + (i % 2) * 1.2, .8);
      const a = nuevoActor('ami', look, p0.x, p0.z, { intocable: true, arma: null });
      a.nombre = nombre_; a.offX = (i - 1) * 1.25; a.offZ = i % 2 ? 1 : -.4; a.fase = i * 1.7; a.tc = 0; a.qx = p0.x; a.qz = p0.z; a.tq = 2; a.atasco = 0;
      a.guion = (e, ddt) => {
        if (corro.g) return corro.g(e, ddt);
        const bar = rutaBares[idxBarCutty], enSitio = campo(bar.x + e.offX, bar.z + e.offZ) > .55;
        const tx = bar.x + (enSitio ? e.offX : e.offX * .3), tz = bar.z + (enSitio ? e.offZ : e.offZ * .3);
        const mira = (x, z, k) => { e.a += angulo(Math.atan2(x - e.x, z - e.z) - e.a) * Math.min(1, ddt * k); };
        const dJ = J.coche || J.muerto ? 99 : dist(e, J);
        // si te acercas andando, se paran a charlar un rato
        if (dJ < 3.4 && J.v < 2.5 && !(corro.harto > reloj) && corro.fin < reloj) corro.fin = corro.harto = reloj + 11, corro.harto += 9;
        if (corro.fin > reloj && dist(e, J) < 9 && !J.coche) { e.v = 0; e.tq = 2; mira(J.x, J.z, 6); return; }
        const d = Math.hypot(tx - e.x, tz - e.z);
        if (d < .6 || d < 1.6 && e.v == 0) { e.v = 0; const o = cuttyGroup[(i + 1) % cuttyGroup.length]; if (o && o != e && dist(o, e) < 5) mira(o.x, o.z, 2.5); return; }
        rumbo(e, haciaBar(), tx, tz, d, { dt: ddt, s: dist(e, pos()) > 120 ? 1.2 : .35 });
        if ((e.tq -= ddt) <= 0) { e.tq = 2; e.atasco = Math.hypot(e.x - e.qx, e.z - e.qz) < .5 ? e.atasco + 1 : 0; e.qx = e.x; e.qz = e.z;
          if (e.atasco > 3 && dist(e, pos()) > 30 && e.meta) { e.x = e.meta[0]; e.z = e.meta[1]; e.atasco = 0; } }
        const lider = cuttyGroup[0], ultimo = Math.max(...cuttyGroup.map(o => dist(o, lider)));
        const vaiven = Math.sin(reloj * 3.2 + e.fase) * .32 * lim(campo(e.x, e.z) - .8, 0, 1) + (e.atasco > 1 ? Math.sin(reloj * 1.3 + e.fase) * 1.1 : 0);
        const ob = Math.atan2(e.meta[0] - e.x, e.meta[1] - e.z) + vaiven;
        e.a += angulo(ob - e.a) * Math.min(1, ddt * 6);
        const suD = Math.hypot(bar.x - e.x, bar.z - e.z), atras = Math.max(...cuttyGroup.map(o => Math.hypot(bar.x - o.x, bar.z - o.z)));
        if (ultimo > 7 && atras - suD > 5) { e.v = 0; e.tq = 2; return; } // el que va delante espera al rezagado
        e.v = e != lider && dist(e, lider) > 5 ? 2.5 : 1.85;
        pasea(e, Math.sin(e.a) * e.v * ddt, Math.cos(e.a) * e.v * ddt, .45);
        for (const o of cuttyGroup) if (o != e) { const x = e.x - o.x, z = e.z - o.z, l = Math.hypot(x, z) || .01; if (l < .85) pasea(e, x / l * (.85 - l) * .4, z / l * (.85 - l) * .4, .45); }
      };
      cuttyGroup.push(a);
    });
    const unoDeEllos = () => elegir(CUTTY)[1];
    const puntoCutty = {
      id: 'cuttysark', n: 'Testigos del CuttySark', ic: '', c: '#d4a62a', trab: 1,
      x: cuttyGroup[0].x, z: cuttyGroup[0].z, m: new THREE.Group(),
      get txt() { return partida.ronda ? 'Hablar con los Testigos del CuttySark' : 'Hablar con los Testigos del CuttySark (Misión)'; },
      f: () => abreTienda('Testigos del CuttySark', () => [
        { n: 'La ronda del CuttySark', s: partida.ronda ? 'Repetir la misión · +300 €' : 'Misión · carrera, pelea y fuga por los bares · +900 €', p: 0, no: !!mis, f: () => { cierraTienda(); trabajo('La ronda del CuttySark', rondaCutty); } },
        { n: 'Brindar con ellos', s: 'Gratis · +45 salud', p: 0, no: reloj < tRonda, f: () => { cierraTienda(); brindis(); } }
      ])
    };
    const brindis = () => {
      tRonda = reloj + 35;
      tomaCopa('Ronda de Cutty Sark', 0, elegir([
        ['Blanco', '¡POR EL CUTTY SARK! ¡Un chupito contigo y nos vamos al siguiente bar!'],
        ['Alejandro', '¡Eh! ¡Tú eres de los nuestros! Toma un trago que hoy no se duerme en Oropesa.'],
        ['Vázquez', '¡Testigos del CuttySark presentes! ¡Salud y a liarla por la plaza!']
      ]), 45, 16);
      chispa(J.x, alto(J.x, J.z) + 1.4, J.z, '#ffd24a', 10, 4);
      if (!partida.cutty) { partida.cutty = 1; gana(200); salva(); aviso('¡Testigo Honorífico!', 'Has sobrevivido a la ronda · +200 €', 'bien'); }
    };
    // La ronda: carrera al bar, pelea en la puerta, chupitos con buen pulso y fuga en coche hasta la peña
    function* rondaCutty() {
      const primera = !partida.ronda, G = cuttyGroup, nom = Object.fromEntries(CUTTY.map(([k, n]) => [k, n]));
      mis.tit = '¡Ronda completada!'; mis.titMal = 'La ronda se ha ido al traste'; J.amparo = true; mis.amigos = G;
      mis.fin = () => { corro.g = null; corro.harto = reloj + 15; for (const e of G) { if (e.dentro) { const q = cerca(pos().x + azar(3, -3), pos().z + azar(3, -3), .7); e.x = q.x; e.z = q.z; } e.dentro = e.guardia = false; e.m.visible = true; e.meta = null; } };
      if (J.coche) { baja(true); }
      corro.g = e => { e.v = 0; e.a = Math.atan2(J.x - e.x, J.z - e.z); };
      yield* hablan(['Blanco', '¡Hombre, el sobrino de Ventura! Hoy toca ronda. ¡El último en llegar al bar, paga!'], ['Alejandro', 'Tú no bebes, que luego conduces.']);
      // 1. carrera a pie
      const bares = rutaBares.filter(b => dist(b, J) > 45).sort((a, b) => dist(a, J) - dist(b, J)), bar = bares[0] || rutaBares[(idxBarCutty + 1) % 4], D = rutaDe(bar), V = { blanco: 5.0, alejandro: 4.7, vazquez: 5.25 }, llegado = [];
      ponMeta(bar, 2.4);
      for (const n of ['3', '2', '1']) { aviso(n); pitido(520, .15, 0, 'square', .09); const t = reloj + .7; while (reloj < t) { J.v = 0; yield; } }
      aviso('¡Ya!', 'Mayús para esprintar', 'bien'); pitido(1040, .4, 0, 'square', .09);
      corro.g = (e, dt) => { const q = { x: bar.x + e.offX * .8, z: bar.z + e.offZ * .8 }; if (!llegado.includes(e)) { if (correA(e, dt, D, campo(q.x, q.z) > .5 ? q : bar, V[e.look] * (.94 + .06 * Math.sin(reloj * .7 + e.fase))) || dist(e, bar) < 2.6) { llegado.push(e); globo(e, llegado.length == 1 ? '¡Primero!' : '¡Ya estoy!'); } } else { e.v = 0; e.a += angulo(Math.atan2(J.x - e.x, J.z - e.z) - e.a) * Math.min(1, dt * 5); } };
      const t0 = reloj; let puesto = 0;
      while (dist(J, bar) > 3.4 || J.coche) { const m = metrosA(D, J); puesto = 1 + G.filter(e => llegado.includes(e) || metrosA(D, e) < m).length; objetivo(J.coche ? '¡A pie, tramposo!' : `¡El último paga! Vas ${puesto}º · ${Math.round(m)} m`); if (reloj - t0 > 110) falla('Se han cansado de esperarte'); yield; }
      puesto = llegado.length + 1; ponMeta(null);
      if (puesto == 4) { gana(-20); aviso('Último', 'Te toca pagar: -20 €', 'mal'); } else { const n = [200, 100, 50][puesto - 1]; gana(n); aviso(`¡${puesto}º!`, `+${n} €`, 'bien'); HAB.sube('resistencia', 1.5); }
      for (const e of G) if (dist(e, J) > 14) { const q = cerca(bar.x + e.offX * 2, bar.z + e.offZ * 2, .6); e.x = q.x; e.z = q.z; }
      yield* pausa_(.8);
      // 2. pelea en la puerta
      const L = matones(4, bar.x, bar.z, 48); globo(L[0], '¡Este bar es de Los Galgos!'); corro.g = guionAmigo;
      yield* hablan(['Vázquez', '¿De quién dices que es el bar? ¡Sujétame el vaso!']);
      yield* aGuantazos(L, 'Pelea junto a los Testigos');
      J.vida = Math.max(J.vida, 70); aviso('¡Bar despejado!', '', 'bien');
      // 3. servir los chupitos con pulso
      corro.g = (e, dt) => { const d = dist(e, J); if (d > 2.6) andaA(e, J.x, J.z, 4.5, dt); else { e.v = 0; e.a += angulo(Math.atan2(J.x - e.x, J.z - e.z) - e.a) * Math.min(1, dt * 6); } };
      yield* hablan(['Alejandro', 'Tú sirves. ¡Sin derramar ni gota!']);
      const bien = yield* ritmo('Sirve los chupitos', 4, 1.05);
      if (bien) gana(bien * 40); aviso(bien == 4 ? '¡Pulso de cirujano!' : bien ? `${bien} de 4` : 'Todo por el suelo', bien ? `+${bien * 40} €` : 'Vaya mano', bien > 1 ? 'bien' : 'mal');
      // 4. fuga en coche
      petardo(bar.x + 6, bar.z + 4, .8); J.amparo = false; pide(2);
      const co = cocheCerca('ber', '#27406b', 3); co.vida = co.V.vida; for (const e of G) e.dentro = false; corro.g = sigueme;
      yield* hablan(['Blanco', '¡La Guardia! ¡Todos al coche, que conduce este!']);
      mis.blip = co; let sub = 0;
      while (!(J.coche && plazas(J.coche) >= 3 && G.every(e => e.dentro))) { objetivo(!J.coche ? 'Sube al coche' : plazas(J.coche) < 3 ? 'Aquí no cabéis los cuatro: busca un coche' : 'Espera, que suben los Testigos'); if (J.coche == co) mis.blip = null; if (J.coche && plazas(J.coche) >= 3) { if (!sub) sub = reloj + 4; if (reloj > sub) for (const e of G) if (dist(e, pos()) < 30) e.dentro = true; } yield; }
      mis.blip = null; const fin = { x: posPena.x - 5.2, z: posPena.z }, D2 = rutaDe(fin); mis.cuenta = 35 + metrosA(D2) / 8.5; ponMeta(fin, 3.6);
      charla(['Vázquez', elegir(['¡Písale, que nos cogen!', '¡A la peña, a la peña!'])]); let grita = reloj + 9;
      while (!(J.coche && dist(pos(), fin) < 6.5 && lento())) { objetivo(J.coche ? 'Llévalos a la Peña el Jaleo' : 'Vuelve al coche con los Testigos'); if (mis.cuenta <= 0) falla('Se han mareado y se han bajado'); if (reloj > grita && callados()) { grita = reloj + azar(13, 8); charla(elegir([['Alejandro', '¡Mis gafas! ¡Frena un poco!'], ['Blanco', '¡Por ahí no, por la otra!'], ['Vázquez', '¡Que nos adelantan!'], ['Alejandro', '¡Esto es mejor que la feria!']])); } yield; }
      mis.cuenta = null; ponMeta(null); limpia(); fuegos(fin.x, fin.z, 6);
      yield* hablan(['Blanco', '¡Vaya ronda! Ya eres Testigo del CuttySark.']);
      const n = primera ? 900 : 300; partida.ronda = (partida.ronda || 0) + 1; partida.cutty = 1; mis.sub = `+${n} €`; salva(); gana(n); return n;
    }
    PUNTOS.push(puntoCutty);

    /* ---- 19. GUSI (ratio reducido) ---- */
    let gusiActor = null, tGusi = 25, gusiTrastada = 0;
    const puntoGusi = {
      id: 'gusi', n: 'Gusi', ic: '', c: '#c94a28', trab: 1, x: 1e5, z: 1e5,
      m: new THREE.Group(),
      get txt() { return partida.gusi ? 'Hablar con Gusi' : 'Hablar con Gusi (Misión)'; },
      f: () => {
        if (partida.gusi) return charla(['Gusi', '¡Qué pasa, máquina! A ver qué liamos hoy por el pueblo.']);
        trabajo('La trastada de Gusi', function* () {
          mis.tit = '¡Trastada completada!';
          mis.sub = '+400 € y 3 granadas';
          yield* hablan(
            ['Gusi', '¡Shhh! ¿Has visto el susto que le he metido al personal? Jeje...'],
            ['Tú', 'Gusi, un día te van a encerrar en el cuartelillo.'],
            ['Gusi', 'Qué va, si tengo un plan mejor: tres petardos de los gordos y tres sitios. Los pones, enciendes la mecha y a correr. ¡Vas contrarreloj!']
          );
          for (let k = 1; k <= 3; k++) {
            const P = callePunto(32, 62 + k * 12);
            ponMeta(P, 2.2); mis.cuenta = 16 + metrosA(rutaDe(P)) / 3.3;
            while (!(dist(pos(), P) < 3 && lento())) { objetivo(`Coloca el petardo ${k} de 3`); if (mis.cuenta <= 0) falla('Se te ha apagado la mecha por el camino'); yield; }
            ponMeta(null); mis.cuenta = null;
            const m = new THREE.Mesh(gBot, mBot); m.scale.set(.6, 1.5, .6); m.position.set(P.x, alto(P.x, P.z) + .3, P.z); E.add(m); mis.mallas.push(m);
            charla(['Tú', elegir(['¡Mecha encendida! ¡Pies para qué os quiero!', '¡Que revienta, que revienta!', '¡Fuego en el agujero!'])]);
            const t0 = reloj + 3.6; let tic = 0;
            while (reloj < t0) { objetivo(`¡Corre! Revienta en ${Math.ceil(t0 - reloj)}`); if (reloj > tic) { tic = reloj + .3; pitido(1500, .04, 0, 'square', .05); chispa(P.x, alto(P.x, P.z) + .7, P.z, '#ffd27a', 2, 2); } yield; }
            E.remove(m); petardo(P.x, P.z, 1.2); if (dist(pos(), P) > 9) { gana(40); aviso('¡Pum!', '+40 € por salir a tiempo', 'bien'); }
            if (k == 2) { pide(1); charla(['Tú', '¡La Guardia! Pues queda el mejor…']); } if (k == 3) pide(2);
            yield* pausa_(.8);
          }
          objetivo('¡A esconderse! Despista a la Guardia');
          yield* espera(() => !estrellas);
          { const P = pos(); fuegos(P.x + Math.sin(camY) * 30, P.z + Math.cos(camY) * 30, 9); }
          yield* llama('Gusi', '¡Brutal! ¡Se ha oído hasta en Lagartera! Mira al cielo, que esta va por ti. Y toma, unas granadas de regalo.');
          yield* pausa_(3);
          partida.gusi = 1; J.gran = (J.gran || 0) + 3; salva();
          gana(400); return 400;
        });
      }
    };
    PUNTOS.push(puntoGusi);

    // El coche de Gusi: un compacto negro que no lleva nadie más en el pueblo. Lo deja cerca de la peña y él suele andar por allí.
    const sitioGusi = hueco(posPena.x, posPena.z, 140), cocheGusi = { t: 'gus', c: '#0d0e10', x: sitioGusi.x, z: sitioGusi.z, a: sitioGusi.a, v: hazVeh('gus', '#0d0e10', sitioGusi.x, sitioGusi.z, sitioGusi.a) };
    cocheGusi.v.fijo = true; FIJOS.push(cocheGusi);
    let tCocheGusi = 0, vidaGusi = 135;
    function miraCocheGusi() {
      const c = cocheGusi.v, mio = J.coche == c;
      if (!c || c.quitado || c.quemado || mis) return;
      if (!c.alSubir) { vidaGusi = c.vida; c.alSubir = () => { if (reloj < tCocheGusi || mis) return; tCocheGusi = reloj + 90; vidaGusi = c.vida; charla(['Gusi', partida.gusi ? elegir(['Toma, anda, llévatelo. Pero como me lo rayes te quedas sin petardos.', 'Cuídamelo, que lo tengo recién lavado.']) : elegir(['¡Eh, eh, eh! ¡Que ese es el mío! Bueno… una vuelta y me lo traes.', '¿Mi coche? ¡Mi coche! Como le hagas un bollo, verás.'])]); }; }
      if (mio && c.vida < vidaGusi - 25 && reloj > tCocheGusi - 70) { vidaGusi = c.vida; tCocheGusi = reloj + 90; charla(['Gusi', elegir(['¿Qué ha sido ese ruido? ¡Dime que no ha sido mi coche!', '¡Que me lo estás dejando hecho un acordeón!'])]); }
    }

    function actualizaGusi(dt) {
      if (interiorActual) return;
      miraCocheGusi();
      if (!gusiActor || gusiActor.fuera) {
        if (mis || J.muerto || (tGusi -= dt) > 0) return;
        const suyo = cocheGusi.v, dC = suyo && !suyo.quitado && suyo != J.coche ? dist(suyo, pos()) : 1e9, alLado = dC > 20 && dC < 75;
        if (dC <= 20) { tGusi = 5; return; }
        if (!alLado && Math.random() > .3) { tGusi = azar(160, 90); return; }
        const q = alLado ? cerca(suyo.x + 2.4, suyo.z + 1.2, 1) : callePunto(22, 48);
        if (!q) { tGusi = 25; return; }
        gusiActor = nuevoActor('ami', 'gusi', q.x, q.z, { intocable: true, arma: null });
        gusiActor.dirG = azar(TAU); gusiActor.tDir = 3;
        gusiActor.guion = (e, ddt) => {
          const dJ = dist(e, pos());
          if (dJ < 4.5 && !J.coche) { e.v = 0; e.a += angulo(Math.atan2(pos().x - e.x, pos().z - e.z) - e.a) * Math.min(1, ddt * 6); return; }
          e.tDir -= ddt;
          if (e.tDir <= 0 || campo(e.x + Math.sin(e.dirG) * 2.2, e.z + Math.cos(e.dirG) * 2.2) < .8) { e.dirG += azar(1.8, -1.8); e.tDir = azar(5, 2); }
          e.v = 2.2; e.a += angulo(e.dirG - e.a) * Math.min(1, ddt * 5);
          pasea(e, Math.sin(e.a) * e.v * ddt, Math.cos(e.a) * e.v * ddt, .42);
        };
        gusiTrastada = 5;
        return;
      }
      const d = dist(gusiActor, pos());
      puntoGusi.x = gusiActor.x; puntoGusi.z = gusiActor.z;
      if (d > 95 && !mis) { quitaActor(gusiActor); gusiActor = null; puntoGusi.x = puntoGusi.z = 1e5; tGusi = azar(260, 160); return; }
      if (d < 20 && !mis && (gusiTrastada -= dt) <= 0) {
        gusiTrastada = 35;
        humo(gusiActor.x, alto(gusiActor.x, gusiActor.z) + .6, gusiActor.z, '#e8e2d0', 5, 1.2, 1.1);
        chispa(gusiActor.x, alto(gusiActor.x, gusiActor.z) + .8, gusiActor.z, '#ffd27a', 8, 4);
        ruido(.4, 650, .25, d); espanta(gusiActor.x, gusiActor.z, 16);
        nota('¡Gusi ha tirado un petardo en la calle! Acércate a hablar con él', 4.5);
      }
    }

    /* ---- 20. Enganche al bucle principal ---- */
    let tHumoLag = 0, tCambioBar = 35;
    const extrasOrig = extras;
    extras = function(dt) {
      extrasOrig(dt);
      try {
        if (interiorActual && buscaInteriorEn(J.x, J.z, 12) != interiorActual) {
          interiorActual = null; sentado = null;
        }
        if (interiorActual && !J.coche) {
          if (!sentado) { const q = interiorActual; J.y = q.floorY + (q.sube ? q.sube(J.x - q.cx, J.z - q.cz) : 0); J.m.position.y = J.y + (J.h || 0) * (q.sube ? 1 : 0); }
          for (const a of interiorActual.actores) {
            if (a && !a.fuera && a.m) a.m.position.y = interiorActual.floorY;
          }
        }
        { const s = buscaInteriorEn(J.x, J.z, 1); if (s !== GRAFICA.interior) { GRAFICA.interior = s; for (const k in INTERIORES) for (const q of INTERIORES[k].salas || []) q.visible = INTERIORES[k] == s; } }
        aplicaVidaMax();
        actualizaGusi(dt);
        gestionaAsiento();

        const lider = cuttyGroup[0];
        if (lider && !lider.fuera) {
          puntoCutty.x = lider.x; puntoCutty.z = lider.z;
          if (dist(lider, rutaBares[idxBarCutty]) < 4) {
            if ((tCambioBar -= dt) <= 0) {
              idxBarCutty = (idxBarCutty + 1) % rutaBares.length;
              tCambioBar = 35;
            }
          }
          if (!interiorActual && dist(pos(), lider) < 15 && (tBrindis -= dt) <= 0) {
            tBrindis = 25;
            nota('Testigos del CuttySark: "¡Venga, una rondita más!"', 3.5);
          }
        }
        if (altavozRef.m && interiorActual == rPena) {
          const s = 1 + Math.max(0, Math.sin(reloj * 14)) * .06;
          altavozRef.m.scale.set(s, 1, s);
        }
        if (bolaCuchi && interiorActual == rCuchi) {
          bolaCuchi.rotation.y += dt * 1.4;
          lucesCuchi.forEach((l, i) => { l.intensity = 1.2 + Math.sin(reloj * 6 + i * 2.1) * .7; });
        }
        if (reloj < mareoHasta && !J.coche && !sentado) {
          camY += Math.sin(reloj * 3.5) * dt * .18;
        }
        if (llamasLagartera.length && (tHumoLag -= dt) <= 0) {
          tHumoLag = .22;
          for (let i = llamasLagartera.length; i--;) {
            const f = llamasLagartera[i];
            if (reloj > f.t) { llamasLagartera.splice(i, 1); continue; }
            if (dist(pos(), f) < 220) {
              const fy = f.y != null ? f.y : alto(f.x, f.z) + 2.2;
              humo(f.x + azar(2.2, -2.2), fy, f.z + azar(2.2, -2.2), '#2b2522', 1, 2.4, 2.6);
              chispa(f.x + azar(1.8, -1.8), fy - .6, f.z + azar(1.8, -1.8), '#ff7a1a', 2, 3.5);
            }
          }
        }
        // Animación de llamas 3D en Lagartera
        for (const fg of fuegosMallaLag) {
          const s = .88 + Math.sin(reloj * 13 + fg.position.x) * .16;
          fg.scale.set(1, s, 1);
          fg.rotation.y += dt * 1.5;
        }
      } catch (err) { console.error('[MOD loop]', err); }
    };

    // para los interiores que viven en su propio archivo (casino.js)
    window.LOCALES = { INTERIORES, entra: entraInterior, sale: salirInterior, puerta: ponPuertaSalida, levanta, brillo, sofa, taburete, botella, vaso, lampara, sueloDe: calcFloorY, sdf: sdfCajaRot, get actual() { return interiorActual; } };
    for (const k in INTERIORES) for (const q of INTERIORES[k].salas || []) q.visible = false;
    console.log('%c[MOD Oropesa v5] Cargado correctamente', 'color:#4ade80;font-weight:bold');
  } catch (err) {
    console.error('[MOD Oropesa v5] Error al cargar:', err);
  }
})();
