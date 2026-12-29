/**
 * ============================================================================
 * OROPESA SIN LEY — MÓDULO DE OCIO Y ACTIVIDADES (v2.0)
 * Borracheras & Resaca + Tragaperras en Interiores + Pachangas Fútbol Sala
 * ============================================================================
 * Rediseñado para integrarse al 100% con el estilo cartel de Oropesa sin ley
 * y con soporte completo para móvil apaisado (#todo, .gir, .tactil, .bajo).
 *
 * Ubicación 3D de las Tragaperras (dentro de los interiores):
 *  - El Medievo     (centro 760, 960 · 14x12m): pared este (766.15, 959.2)
 *  - El Cuchi-Trill (centro 860, 960 · 16x14m): pared este (867.15, 958.2) y (867.15, 960.6)
 *  - Peña El Jaleo  (centro 960, 960 · 14x12m): pared este (966.15, 959.4)
 * ============================================================================
 */
(function () {
  'use strict';

  if (window.__OCIO_OROPESA_V2_LOADED__) {
    console.warn('[OcioOropesa] Ya cargado.');
    return;
  }
  window.__OCIO_OROPESA_V2_LOADED__ = true;

  const STORAGE_KEY = 'osl_ocio_oropesa_v2';

  // ==========================================================================
  // 1. PUENTE CON EL MOTOR Y CONTENEDOR #todo (MÓVIL + PC)
  // ==========================================================================
  const Bridge = {
    getRootUI() {
      return document.getElementById('todo') || document.body;
    },

    getPlayer() {
      try {
        if (typeof J !== 'undefined' && J) return J;
      } catch (_) {}
      return window.J || window.jugador || window.player || null;
    },

    getScene() {
      try {
        if (typeof E !== 'undefined' && E) return E;
      } catch (_) {}
      return window.E || window.escena || window.scene || null;
    },

    getPartida() {
      try {
        if (typeof partida !== 'undefined' && partida) return partida;
      } catch (_) {}
      return window.partida || window.estadoJuego || null;
    },

    getTHREE() {
      return typeof THREE !== 'undefined' ? THREE : window.THREE || null;
    },

    isTactil() {
      return (
        document.body.classList.contains('tactil') ||
        (typeof TACTIL !== 'undefined' && Boolean(TACTIL))
      );
    },

    getPlayerPos() {
      const p = this.getPlayer();
      if (!p) return null;
      if (p.pos && typeof p.pos.x === 'number') {
        return { x: p.pos.x, y: p.pos.y || 0, z: p.pos.z };
      }
      if (p.position && typeof p.position.x === 'number') {
        return { x: p.position.x, y: p.position.y || 0, z: p.position.z };
      }
      if (p.mesh && p.mesh.position) {
        return { x: p.mesh.position.x, y: p.mesh.position.y || 0, z: p.mesh.position.z };
      }
      if (typeof p.x === 'number' && typeof p.z === 'number') {
        return { x: p.x, y: p.y || 0, z: p.z };
      }
      return null;
    },

    getPlayerForward() {
      const p = this.getPlayer();
      if (!p) return { x: 0, z: -1 };
      const ang =
        typeof p.yaw === 'number'
          ? p.yaw
          : typeof p.rot === 'number'
          ? p.rot
          : typeof p.ang === 'number'
          ? p.ang
          : p.rotation && typeof p.rotation.y === 'number'
          ? p.rotation.y
          : p.mesh && p.mesh.rotation && typeof p.mesh.rotation.y === 'number'
          ? p.mesh.rotation.y
          : null;
      return ang !== null ? { x: -Math.sin(ang), z: -Math.cos(ang) } : { x: 0, z: -1 };
    },

    teletransportarJugador(x, y, z) {
      const p = this.getPlayer();
      if (!p) return false;
      let ok = false;
      if (p.pos && typeof p.pos.x === 'number') {
        p.pos.x = x;
        if (typeof p.pos.y === 'number') p.pos.y = y;
        p.pos.z = z;
        ok = true;
      }
      if (p.position && typeof p.position.x === 'number') {
        p.position.x = x;
        if (typeof p.position.y === 'number') p.position.y = y;
        p.position.z = z;
        ok = true;
      }
      if (p.mesh && p.mesh.position) {
        p.mesh.position.set(x, y, z);
        ok = true;
      }
      if (typeof p.x === 'number' && typeof p.z === 'number') {
        p.x = x;
        if (typeof p.y === 'number') p.y = y;
        p.z = z;
        ok = true;
      }
      if (p.vel && typeof p.vel.x === 'number') {
        p.vel.x = 0;
        if (typeof p.vel.y === 'number') p.vel.y = 0;
        p.vel.z = 0;
      }
      return ok;
    },

    entrarEnLocal(loc) {
      // Intentar usar entraInterior del mod si existe y acepta id/nombre
      try {
        if (typeof entraInterior === 'function') {
          entraInterior(loc.interiorKey || loc.id);
          return true;
        }
        if (typeof window.entraInterior === 'function') {
          window.entraInterior(loc.interiorKey || loc.id);
          return true;
        }
      } catch (_) {}
      // Fallback directo al punto de spawn del interior
      return this.teletransportarJugador(loc.spawn.x, 0.5, loc.spawn.z);
    },

    getMoneyValue() {
      const p = this.getPlayer();
      if (p && typeof p.din === 'number') return p.din;
      const part = this.getPartida();
      if (part && typeof part.din === 'number') return part.din;
      if (p && typeof p.dinero === 'number') return p.dinero;
      return null;
    },

    modificarDinero(delta, motivo = '') {
      const monto = Math.round(Number(delta) || 0);
      if (monto === 0) return true;

      const antes = this.getMoneyValue();
      if (monto < 0 && antes !== null && antes < Math.abs(monto)) {
        UI.toast(`No te llega: necesitas ${Math.abs(monto)} €`, 'err');
        return false;
      }

      try {
        if (typeof gana === 'function') gana(monto);
        else if (typeof window.gana === 'function') window.gana(monto);
      } catch (err) {
        console.warn('[OcioOropesa] Error en gana():', err);
      }

      const despuesGana = this.getMoneyValue();
      const yaAplicado =
        antes !== null &&
        despuesGana !== null &&
        Math.abs((despuesGana - antes) - monto) < 0.5;

      if (!yaAplicado) {
        const p = this.getPlayer();
        const part = this.getPartida();
        let ok = false;

        if (p && typeof p.din === 'number') {
          p.din = Math.max(0, p.din + monto);
          ok = true;
        } else if (p && typeof p.dinero === 'number') {
          p.dinero = Math.max(0, p.dinero + monto);
          ok = true;
        }

        if (part && typeof part.din === 'number' && (!p || part !== p)) {
          if (!ok || (antes !== null && part.din === antes)) {
            part.din = Math.max(0, part.din + monto);
            ok = true;
          }
        }

        if (!ok) {
          if (monto < 0 && state.saldoFallback < Math.abs(monto)) {
            UI.toast(`Saldo insuficiente (${state.saldoFallback} €)`, 'err');
            return false;
          }
          state.saldoFallback = Math.max(0, state.saldoFallback + monto);
          saveState();
        }
      }

      this.refrescarHUDYGuardar();
      if (motivo) {
        const signo = monto > 0 ? '+' : '-';
        UI.toast(`${signo}${Math.abs(monto).toLocaleString('es-ES')} € · ${motivo}`, monto > 0 ? 'ok' : 'info');
      }
      return true;
    },

    getSaldoMostrable() {
      const m = this.getMoneyValue();
      return m !== null ? m : state.saldoFallback;
    },

    curarJugador(cantidad) {
      const p = this.getPlayer();
      if (!p) return;
      if (typeof p.vida === 'number') p.vida = Math.min(100, Math.max(0, p.vida + cantidad));
      if (typeof p.salud === 'number') p.salud = Math.min(100, Math.max(0, p.salud + cantidad));
      this.refrescarHUDYGuardar();
    },

    refrescarHUDYGuardar() {
      const hooks = ['actualizaHUD', 'actualizarHUD', 'updateHUD', 'guarda', 'guardar', 'saveGame'];
      for (const fn of hooks) {
        try {
          if (typeof window[fn] === 'function') window[fn]();
        } catch (_) {}
      }

      const saldo = this.getMoneyValue();
      if (saldo !== null) {
        const texto = `${Math.floor(saldo).toLocaleString('es-ES')} €`;
        for (const sel of ['#din', '#t-din', '#dinero', '#hud-din']) {
          const el = document.querySelector(sel);
          if (el) el.textContent = texto;
        }
      }
    },

    enviarMultijugador(payload) {
      window.dispatchEvent(new CustomEvent('osl:pachanga:send', { detail: payload }));
      try {
        if (typeof window.enviarPachanga === 'function') {
          window.enviarPachanga(payload);
          return;
        }
      } catch (_) {}
      try {
        const msg = { tipo: 'osl_pachanga', ...payload };
        if (Array.isArray(window.conns)) {
          window.conns.forEach((c) => c && c.open && c.send && c.send(msg));
        } else if (window.conns && typeof window.conns === 'object') {
          Object.values(window.conns).forEach((c) => c && c.open && c.send && c.send(msg));
        } else if (window.conn && window.conn.open && window.conn.send) {
          window.conn.send(msg);
        }
      } catch (_) {}
    },
  };

  // ==========================================================================
  // 2. AUDIO SINTETIZADO (WEB AUDIO API + FALLBACK pitido())
  // ==========================================================================
  const AudioFX = {
    ctx: null,

    ensureContext() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },

    tone(freq, offset, dur, type = 'triangle', vol = 0.14, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    },

    fallback(f, d) {
      try {
        if (typeof pitido === 'function') pitido(f, d);
        else if (typeof window.pitido === 'function') window.pitido(f, d);
      } catch (_) {}
    },

    trago() {
      if (!this.ensureContext()) return this.fallback(420, 0.12);
      this.tone(320, 0.0, 0.09, 'sine', 0.15, 580);
      this.tone(420, 0.11, 0.1, 'sine', 0.14, 680);
      this.tone(620, 0.22, 0.12, 'triangle', 0.11, 480);
    },

    desmayo() {
      if (!this.ensureContext()) return this.fallback(180, 0.5);
      this.tone(480, 0.0, 0.45, 'sawtooth', 0.1, 140);
      this.tone(300, 0.35, 0.65, 'sine', 0.14, 65);
    },

    slotTick() {
      if (!this.ensureContext()) return;
      this.tone(720 + Math.random() * 180, 0.0, 0.03, 'square', 0.04);
    },

    slotStop(idx = 0) {
      if (!this.ensureContext()) return this.fallback(520, 0.08);
      this.tone(360 + idx * 90, 0.0, 0.09, 'triangle', 0.14, 240);
    },

    slotWin(esJackpot = false) {
      if (!this.ensureContext()) return this.fallback(880, 0.3);
      const notas = esJackpot
        ? [523, 659, 784, 1046, 784, 1046, 1318, 1568]
        : [523, 659, 784, 1046];
      notas.forEach((f, i) => {
        this.tone(f, i * 0.09, i === notas.length - 1 ? 0.42 : 0.12, 'triangle', 0.16);
        this.tone(f * 2, i * 0.09 + 0.01, 0.1, 'sine', 0.05);
      });
    },

    patada() {
      if (!this.ensureContext()) return this.fallback(140, 0.09);
      this.tone(175, 0.0, 0.12, 'sine', 0.22, 52);
      this.tone(110, 0.0, 0.08, 'triangle', 0.14, 42);
    },

    silbato() {
      if (!this.ensureContext()) return this.fallback(2200, 0.25);
      this.tone(2450, 0.0, 0.14, 'sine', 0.12, 2650);
      this.tone(2550, 0.16, 0.26, 'sine', 0.12, 2400);
    },

    gol() {
      if (!this.ensureContext()) return this.fallback(740, 0.35);
      this.tone(440, 0.0, 0.14, 'sawtooth', 0.09);
      this.tone(554.37, 0.12, 0.14, 'sawtooth', 0.1);
      this.tone(659.25, 0.24, 0.18, 'sawtooth', 0.11);
      this.tone(880, 0.4, 0.55, 'triangle', 0.18);
      this.tone(1108.73, 0.42, 0.52, 'sine', 0.11);
    },
  };

  ['pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => AudioFX.ensureContext(), { once: true, passive: true });
  });

  // ==========================================================================
  // 3. INTERIORES DE LOS BARES Y UBICACIÓN DE TRAGAPERRAS DENTRO DE ELLOS
  // ==========================================================================
  // Interiores reales del mod:
  //  - El Medievo     (760, 960) -> 14x12m (hw=7, hd=6)
  //  - El Cuchi-Trill (860, 960) -> 16x14m (hw=8, hd=7)
  //  - Peña El Jaleo  (960, 960) -> 14x12m (hw=7, hd=6)
  const LOCALES_INTERIORES = [
    {
      id: 'medievo',
      interiorKey: 'medievo',
      nombre: 'El Medievo',
      icono: '🍺',
      centro: { x: 760, z: 960 },
      hw: 7,
      hd: 6,
      spawn: { x: 760, z: 962.5 },
      barra: { x: 760, z: 956.8, radio: 3.4 },
      colorCabina: 0x7c1f14,
      tragaperras: [
        { id: 'slot_medievo_1', x: 766.15, z: 959.2, rotY: -Math.PI / 2, etiqueta: 'Tragaperras El Medievo' },
      ],
    },
    {
      id: 'cuchitrill',
      interiorKey: 'cuchitrill',
      nombre: 'El Cuchi-Trill',
      icono: '🥃',
      centro: { x: 860, z: 960 },
      hw: 8,
      hd: 7,
      spawn: { x: 860, z: 962.6 },
      barra: { x: 860, z: 956.0, radio: 3.8 },
      colorCabina: 0x5c1729,
      tragaperras: [
        { id: 'slot_cuchi_1', x: 867.15, z: 958.2, rotY: -Math.PI / 2, etiqueta: 'Tragaperras VIP #1' },
        { id: 'slot_cuchi_2', x: 867.15, z: 960.5, rotY: -Math.PI / 2, etiqueta: 'Tragaperras VIP #2' },
      ],
    },
    {
      id: 'pena_jaleo',
      interiorKey: 'jaleo',
      nombre: 'Peña El Jaleo',
      icono: '🎉',
      centro: { x: 960, z: 960 },
      hw: 7,
      hd: 6,
      spawn: { x: 960, z: 962.5 },
      barra: { x: 960, z: 956.8, radio: 3.4 },
      colorCabina: 0x2f5420,
      tragaperras: [
        { id: 'slot_jaleo_1', x: 966.15, z: 959.4, rotY: -Math.PI / 2, etiqueta: 'Tragaperras de la Peña' },
      ],
    },
  ];

  const BEBIDAS = [
    {
      id: 'cana',
      nombre: 'Caña Fresquita',
      icono: '🍺',
      precio: 15,
      alcohol: 14,
      curaResaca: 0,
      vida: 5,
      texto: 'Entra sola. Te notas más suelto.',
    },
    {
      id: 'kalimotxo',
      nombre: 'Mini de Kalimotxo',
      icono: '🍷',
      precio: 25,
      alcohol: 24,
      curaResaca: 0,
      vida: 8,
      texto: 'Combustible oficial de Peña El Jaleo.',
    },
    {
      id: 'cubata',
      nombre: 'Cubata de La Charo',
      icono: '🥃',
      precio: 45,
      alcohol: 34,
      curaResaca: 0,
      vida: 0,
      texto: '90% ron, 10% hielo. Las farolas se doblan.',
    },
    {
      id: 'aguardiente',
      nombre: 'Aguardiente Cuántico',
      icono: '🧪',
      precio: 70,
      alcohol: 52,
      curaResaca: 0,
      vida: -5,
      texto: 'Receta de Don García. Pega viaje fuerte.',
    },
    {
      id: 'cafe',
      nombre: 'Café + Ibuprofeno',
      icono: '☕',
      precio: 30,
      alcohol: -25,
      curaResaca: 60,
      vida: 20,
      texto: 'Te quita media resaca de golpe.',
    },
    {
      id: 'bocata',
      nombre: 'Bocata de Torreznos',
      icono: '🥖',
      precio: 50,
      alcohol: -45,
      curaResaca: 100,
      vida: 40,
      texto: 'Mano de santo: resaca a 0%.',
    },
  ];

  const PUNTOS_DESMAYO = [
    {
      nombre: 'las almenas del Castillo',
      coords: { x: -22, y: 1, z: -88 },
      nota: 'No recuerdas cómo subiste, pero te falta un zapato.',
    },
    {
      nombre: 'las pistas de fútbol sala',
      coords: { x: 917, y: 1, z: -421 },
      nota: 'Dormiste abrazado al poste tras tirar un penalti a las 5 AM.',
    },
    {
      nombre: 'el final de la Calle Ferial',
      coords: { x: 260, y: 1, z: -140 },
      nota: 'Las vecinas de La Charo ya han pasado la foto por WhatsApp.',
    },
    {
      nombre: 'un olivar hacia Lagartera',
      coords: { x: -240, y: 1, z: 30 },
      nota: 'A lo lejos aún retumban los subgraves de DJ Apocalipsis.',
    },
    {
      nombre: 'la salida de Peña El Jaleo',
      coords: { x: 960, y: 0.5, z: 964.2 },
      nota: 'Te dejaron una manta y un vaso de agua.',
    },
  ];

  const SLOT_SIMBOLOS = [
    { id: 'torrezno', icono: '🥓', nombre: 'Torrezno de Oro', mult3: 25, mult2: 4, peso: 4 },
    { id: 'corona', icono: '👑', nombre: 'Corona Castillo', mult3: 14, mult2: 3, peso: 7 },
    { id: 'cana', icono: '🍺', nombre: 'Caña Fresquita', mult3: 7, mult2: 2, peso: 13 },
    { id: 'boina', icono: '🎩', nombre: 'Boina Don García', mult3: 5, mult2: 1.5, peso: 16 },
    { id: 'rulo', icono: '💈', nombre: 'Rulo La Charo', mult3: 4, mult2: 1.2, peso: 19 },
    { id: 'limon', icono: '🍋', nombre: 'Limón Verbena', mult3: 3, mult2: 1, peso: 22 },
    { id: 'calavera', icono: '💀', nombre: 'Resaca', mult3: 0, mult2: 0, peso: 19 },
  ];

  const PISTA_FUTBOL = {
    cx: 917,
    cz: -421,
    mitadLargoZ: 17,
    mitadAnchoX: 11,
    anchoPorteria: 4.8,
    altoPorteria: 2.8,
    premioVictoria: 1500,
    duracionPartidoSec: 120,
    golesVictoria: 5,
  };

  // ==========================================================================
  // 4. ESTADO PERSISTENTE
  // ==========================================================================
  function defaultState() {
    return {
      alcohol: 0,
      resaca: 0,
      desmayosTotales: 0,
      copasBebidas: 0,
      boteTragaperras: 2500,
      apuestaSlot: 25,
      slotTiradas: 0,
      slotGanadoTotal: 0,
      slotApostadoTotal: 0,
      pachangasGanadas: 0,
      golesTotales: 0,
      saldoFallback: 1000,
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('osl_ocio_oropesa_v1');
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  // ==========================================================================
  // 5. BORRACHERAS, RESACA Y DESMAYOS
  // ==========================================================================
  const Borrachera = {
    enDesmayo: false,

    beber(bebidaId, nombreLocal = 'la barra') {
      if (this.enDesmayo) return;
      const beb = BEBIDAS.find((b) => b.id === bebidaId);
      if (!beb) return;

      if (!Bridge.modificarDinero(-beb.precio, `${beb.nombre} (${nombreLocal})`)) return;

      AudioFX.trago();
      if (beb.alcohol > 0) state.copasBebidas += 1;
      state.alcohol = Math.max(0, Math.min(100, state.alcohol + beb.alcohol));
      if (beb.curaResaca > 0) state.resaca = Math.max(0, state.resaca - beb.curaResaca);
      if (beb.vida !== 0) Bridge.curarJugador(beb.vida);

      saveState();
      UI.toast(`${beb.icono} ${beb.texto}`, 'info');
      UI.actualizarDock();
      UI.renderModal();

      if (state.alcohol >= 100) {
        this.dispararDesmayo(nombreLocal);
      }
    },

    dispararDesmayo(nombreLocal) {
      if (this.enDesmayo) return;
      this.enDesmayo = true;
      state.desmayosTotales += 1;
      AudioFX.desmayo();

      const destino = PUNTOS_DESMAYO[Math.floor(Math.random() * PUNTOS_DESMAYO.length)];
      const overlay = UI.elBlackout;
      overlay.innerHTML = `
        <div class="oo-bo-title">TE HAS DESMAYADO</div>
        <div class="oo-bo-sub">Te pasaste con las copas en <b>${nombreLocal}</b>…</div>
        <div class="oo-bo-small">Unas horas después…</div>
      `;
      overlay.classList.add('active');

      setTimeout(() => {
        Bridge.teletransportarJugador(destino.coords.x, destino.coords.y, destino.coords.z);
        state.alcohol = 18;
        state.resaca = 95;
        saveState();

        overlay.innerHTML = `
          <div class="oo-bo-title">RESACA MONUMENTAL</div>
          <div class="oo-bo-sub">Despiertas en <b>${destino.nombre}</b>.</div>
          <div class="oo-bo-small">${destino.nota}</div>
        `;
        UI.actualizarDock();
        UI.renderModal();
      }, 2400);

      setTimeout(() => {
        overlay.classList.remove('active');
        this.enDesmayo = false;
        UI.toast('Resaca activa: pide un Café o Bocata en cualquier bar.', 'info');
      }, 5200);
    },

    tick(dt, tSec) {
      let cambio = false;
      if (state.alcohol > 0 && !this.enDesmayo) {
        const previo = state.alcohol;
        state.alcohol = Math.max(0, state.alcohol - dt * 0.45);
        if (previo > 55 && state.resaca < 45) {
          state.resaca = Math.min(45, state.resaca + dt * 0.18);
        }
        cambio = true;
      }
      if (state.resaca > 0 && !this.enDesmayo) {
        state.resaca = Math.max(0, state.resaca - dt * 0.9);
        cambio = true;
      }
      if (cambio && Math.floor(tSec * 2) !== this._lastSaveTick) {
        this._lastSaveTick = Math.floor(tSec * 2);
        saveState();
      }
      this.aplicarEfectosVisuales(tSec);
    },

    aplicarEfectosVisuales(tSec) {
      const fx = UI.elDrunkFX;
      if (!fx) return;

      const alc = state.alcohol / 100;
      const res = state.resaca / 100;
      const canvas = document.getElementById('lienzo') || document.querySelector('canvas');

      if (alc < 0.08 && res < 0.08) {
        fx.style.opacity = '0';
        fx.style.backdropFilter = 'none';
        if (canvas && canvas.dataset.ooTouched) {
          canvas.style.transform = '';
          delete canvas.dataset.ooTouched;
        }
        return;
      }

      const blurPx = (alc * 3.0 + res * 1.0).toFixed(2);
      const hueDeg = Math.round(Math.sin(tSec * 1.4) * alc * 24);
      const sat = (1 + alc * 0.4 - res * 0.48).toFixed(2);
      const vig = Math.min(0.62, alc * 0.42 + res * 0.34).toFixed(2);

      fx.style.opacity = '1';
      fx.style.backdropFilter = `blur(${blurPx}px) saturate(${sat}) hue-rotate(${hueDeg}deg)`;
      fx.style.background =
        res > alc
          ? `radial-gradient(circle, rgba(247,239,223,${(res * 0.12).toFixed(2)}) 40%, rgba(27,23,21,${vig}) 100%)`
          : `radial-gradient(circle, rgba(255,194,71,0) 46%, rgba(156,34,20,${vig}) 100%)`;

      if (canvas) {
        if (alc > 0.32) {
          const intensidad = (alc - 0.32) / 0.68;
          const rot = Math.sin(tSec * 1.7) * intensidad * 2.1;
          const scale = 1 + intensidad * 0.032;
          canvas.style.transform = `scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;
          canvas.dataset.ooTouched = '1';
        } else if (canvas.dataset.ooTouched) {
          canvas.style.transform = '';
          delete canvas.dataset.ooTouched;
        }
      }
    },
  };

  // ==========================================================================
  // 6. TRAGAPERRAS DE LOS INTERIORES
  // ==========================================================================
  const Tragaperras = {
    girando: false,
    rodillos: [SLOT_SIMBOLOS[0], SLOT_SIMBOLOS[1], SLOT_SIMBOLOS[2]],
    ultimoMensaje: 'Elige apuesta y dale a TIRAR.',
    maquinaActiva: null,

    elegirSimboloAleatorio() {
      const total = SLOT_SIMBOLOS.reduce((a, s) => a + s.peso, 0);
      let r = Math.random() * total;
      for (const s of SLOT_SIMBOLOS) {
        r -= s.peso;
        if (r <= 0) return s;
      }
      return SLOT_SIMBOLOS[SLOT_SIMBOLOS.length - 1];
    },

    setApuesta(val) {
      if (this.girando) return;
      state.apuestaSlot = val;
      saveState();
      UI.renderModal();
    },

    girar() {
      if (this.girando) return;
      const apuesta = state.apuestaSlot;
      if (!Bridge.modificarDinero(-apuesta, '')) return;

      this.girando = true;
      state.slotTiradas += 1;
      state.slotApostadoTotal += apuesta;
      state.boteTragaperras += Math.max(5, Math.round(apuesta * 0.25));
      this.ultimoMensaje = 'Girando rodillos…';
      saveState();
      UI.renderModal();

      const finales = [
        this.elegirSimboloAleatorio(),
        this.elegirSimboloAleatorio(),
        this.elegirSimboloAleatorio(),
      ];

      const parado = [false, false, false];
      const anim = setInterval(() => {
        AudioFX.slotTick();
        for (let i = 0; i < 3; i++) {
          if (!parado[i]) {
            this.rodillos[i] = SLOT_SIMBOLOS[Math.floor(Math.random() * SLOT_SIMBOLOS.length)];
          }
        }
        UI.actualizarRodillosDOM();
      }, 75);

      [520, 920, 1360].forEach((ms, idx) => {
        setTimeout(() => {
          parado[idx] = true;
          this.rodillos[idx] = finales[idx];
          AudioFX.slotStop(idx);
          UI.actualizarRodillosDOM();

          if (idx === 2) {
            clearInterval(anim);
            this.resolverTirada(finales, apuesta);
          }
        }, ms);
      });
    },

    resolverTirada(res, apuesta) {
      this.girando = false;
      const [a, b, c] = res;
      let premio = 0;
      let esJackpot = false;

      if (a.id === b.id && b.id === c.id) {
        if (a.id === 'torrezno') {
          premio = Math.max(apuesta * a.mult3, state.boteTragaperras);
          state.boteTragaperras = 2500;
          esJackpot = true;
          this.ultimoMensaje = `¡BOTE DEL TORREZNO! +${premio.toLocaleString('es-ES')} €`;
        } else if (a.mult3 > 0) {
          premio = Math.round(apuesta * a.mult3);
          this.ultimoMensaje = `¡TRÍO DE ${a.nombre.toUpperCase()}! +${premio.toLocaleString('es-ES')} €`;
        } else {
          this.ultimoMensaje = 'Triple Resaca… mala suerte.';
        }
      } else {
        const pareja = a.id === b.id ? a : b.id === c.id ? b : a.id === c.id ? a : null;
        if (pareja && pareja.mult2 > 0) {
          premio = Math.round(apuesta * pareja.mult2);
          this.ultimoMensaje = `Pareja de ${pareja.nombre}: +${premio.toLocaleString('es-ES')} €`;
        } else {
          this.ultimoMensaje = 'Sin premio. El bote sigue subiendo.';
        }
      }

      if (premio > 0) {
        state.slotGanadoTotal += premio;
        AudioFX.slotWin(esJackpot);
        Bridge.modificarDinero(premio, esJackpot ? 'JACKPOT Tragaperras' : 'Tragaperras');
      }

      saveState();
      UI.actualizarDock();
      UI.renderModal();
    },
  };

  // ==========================================================================
  // 7. MODELADO 3D DE TRAGAPERRAS DENTRO DE EL MEDIEVO, CUCHI-TRILL Y JALEO
  // ==========================================================================
  const Interiores3D = {
    creados: false,
    grupo: null,
    lucesMarquesina: [],

    crearTexturaPantalla(T) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#1b1715';
      g.fillRect(0, 0, 256, 128);
      // 3 ventanas de rodillo
      const iconos = ['🥓', '👑', '🍺'];
      for (let i = 0; i < 3; i++) {
        g.fillStyle = '#f7efdf';
        g.fillRect(14 + i * 78, 16, 70, 96);
        g.strokeStyle = '#ffc247';
        g.lineWidth = 4;
        g.strokeRect(14 + i * 78, 16, 70, 96);
        g.font = '48px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(iconos[i], 49 + i * 78, 66);
      }
      const tex = new T.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    },

    crearTexturaCartel(T, titulo) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#dd3b26';
      g.fillRect(0, 0, 256, 64);
      g.strokeStyle = '#ffc247';
      g.lineWidth = 6;
      g.strokeRect(3, 3, 250, 58);
      g.fillStyle = '#f7efdf';
      g.font = 'bold 28px Impact, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(titulo, 128, 34);
      const tex = new T.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    },

    ensure() {
      if (this.creados) return;
      const T = Bridge.getTHREE();
      const scene = Bridge.getScene();
      if (!T || !scene || typeof scene.add !== 'function') return;

      const root = new T.Group();
      root.name = 'OcioOropesa_TragaperrasInteriores';
      const texReels = this.crearTexturaPantalla(T);
      const texTop = this.crearTexturaCartel(T, 'TORREZNO SLOT');

      const matLaton = new T.MeshStandardMaterial
        ? new T.MeshStandardMaterial({ color: 0xffc247, metalness: 0.6, roughness: 0.35 })
        : new T.MeshBasicMaterial({ color: 0xffc247 });
      const matNegro = new T.MeshBasicMaterial({ color: 0x1b1715 });
      const matRojo = new T.MeshBasicMaterial({ color: 0xdd3b26 });

      for (const loc of LOCALES_INTERIORES) {
        const matCab = new T.MeshBasicMaterial({ color: loc.colorCabina });

        for (const slot of loc.tragaperras) {
          const g = new T.Group();
          g.position.set(slot.x, 0, slot.z);
          g.rotation.y = slot.rotY;

          // Base + mueble principal
          const base = new T.Mesh(new T.BoxGeometry(0.92, 0.85, 0.72), matNegro);
          base.position.y = 0.425;
          const cuerpo = new T.Mesh(new T.BoxGeometry(0.88, 1.15, 0.64), matCab);
          cuerpo.position.y = 1.42;

          // Marco dorado frontal + pantalla de rodillos
          const marco = new T.Mesh(new T.BoxGeometry(0.82, 0.5, 0.05), matLaton);
          marco.position.set(0, 1.38, 0.32);
          const pantalla = new T.Mesh(
            new T.PlaneGeometry(0.74, 0.42),
            new T.MeshBasicMaterial({ map: texReels })
          );
          pantalla.position.set(0, 1.38, 0.355);

          // Marquesina superior iluminada
          const topBox = new T.Mesh(new T.BoxGeometry(0.86, 0.28, 0.58), matNegro);
          topBox.position.set(0, 2.12, 0);
          const cartel = new T.Mesh(
            new T.PlaneGeometry(0.8, 0.22),
            new T.MeshBasicMaterial({ map: texTop })
          );
          cartel.position.set(0, 2.12, 0.3);

          // Bandeja de monedas y botonera
          const botonera = new T.Mesh(new T.BoxGeometry(0.86, 0.14, 0.22), matLaton);
          botonera.position.set(0, 0.94, 0.38);
          const bandeja = new T.Mesh(new T.BoxGeometry(0.68, 0.16, 0.16), matNegro);
          bandeja.position.set(0, 0.62, 0.36);

          // Palanca lateral derecha
          const barraPal = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.45, 8), matLaton);
          barraPal.position.set(0.5, 1.32, 0.06);
          barraPal.rotation.x = 0.25;
          const bolaPal = new T.Mesh(new T.SphereGeometry(0.075, 10, 10), matRojo);
          bolaPal.position.set(0.5, 1.54, 0.12);

          // Señal discreta en el suelo delante de la máquina
          const marca = new T.Mesh(
            new T.RingGeometry(0.45, 0.62, 24),
            new T.MeshBasicMaterial({
              color: 0xffc247,
              side: T.DoubleSide,
              transparent: true,
              opacity: 0.72,
            })
          );
          marca.rotation.x = -Math.PI / 2;
          marca.position.set(0, 0.05, 0.95);

          g.add(base, cuerpo, marco, pantalla, topBox, cartel, botonera, bandeja, barraPal, bolaPal, marca);
          root.add(g);
          this.lucesMarquesina.push(marca);
        }
      }

      scene.add(root);
      this.grupo = root;
      this.creados = true;
    },

    animar(tSec) {
      const op = 0.45 + Math.sin(tSec * 4) * 0.25;
      for (const m of this.lucesMarquesina) {
        if (m.material) m.material.opacity = op;
      }
    },

    /**
     * Detecta si el jugador está dentro de uno de los 3 interiores
     * y si está frente a una tragaperras o frente a la barra.
     */
    detectarContexto() {
      const pos = Bridge.getPlayerPos();
      if (!pos) return { interior: null, slot: null, barra: false };

      let interiorActual = null;
      for (const loc of LOCALES_INTERIORES) {
        if (
          Math.abs(pos.x - loc.centro.x) <= loc.hw + 1.5 &&
          Math.abs(pos.z - loc.centro.z) <= loc.hd + 1.5
        ) {
          interiorActual = loc;
          break;
        }
      }
      if (!interiorActual) return { interior: null, slot: null, barra: false };

      // 1) Comprobar proximidad a alguna máquina tragaperras dentro del local
      let slotCercana = null;
      let minDist = 3.0;
      for (const s of interiorActual.tragaperras) {
        const d = Math.hypot(pos.x - s.x, pos.z - s.z);
        if (d < minDist) {
          minDist = d;
          slotCercana = s;
        }
      }

      // 2) Comprobar proximidad a la barra del local
      const dBarra = Math.hypot(pos.x - interiorActual.barra.x, pos.z - interiorActual.barra.z);
      const enBarra = dBarra <= interiorActual.barra.radio;

      return { interior: interiorActual, slot: slotCercana, barra: enBarra };
    },
  };

  // ==========================================================================
  // 8. PACHANGAS DE FÚTBOL SALA (917, -421)
  // ==========================================================================
  const Pachanga = {
    grupoCampo: null,
    mallaBalon: null,
    mallaPortero: null,
    inicializado3D: false,

    ball: { x: PISTA_FUTBOL.cx, y: 0.45, z: PISTA_FUTBOL.cz, vx: 0, vy: 0, vz: 0, radio: 0.45 },
    modoPartido: false,
    golesOropesa: 0,
    golesRival: 0,
    tiempoRestante: PISTA_FUTBOL.duracionPartidoSec,
    ultimoChut: 0,
    ultimoSyncRed: 0,
    enCelebracionGol: false,
    porteroX: PISTA_FUTBOL.cx,
    porteroDir: 1,

    ensure3D() {
      if (this.inicializado3D) return true;
      const T = Bridge.getTHREE();
      const scene = Bridge.getScene();
      if (!T || !scene || typeof scene.add !== 'function') return false;

      const root = new T.Group();
      root.name = 'OcioOropesa_Pachanga';
      const { cx, cz, mitadAnchoX, mitadLargoZ, anchoPorteria, altoPorteria } = PISTA_FUTBOL;

      const lineMat = new T.MeshBasicMaterial({ color: 0xf7efdf, side: T.DoubleSide });
      const addLine = (w, l, x, z) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, l), lineMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.14, z);
        root.add(m);
      };
      addLine(mitadAnchoX * 2, 0.24, cx, cz);
      addLine(mitadAnchoX * 2, 0.24, cx, cz - mitadLargoZ);
      addLine(mitadAnchoX * 2, 0.24, cx, cz + mitadLargoZ);
      addLine(0.24, mitadLargoZ * 2, cx - mitadAnchoX, cz);
      addLine(0.24, mitadLargoZ * 2, cx + mitadAnchoX, cz);

      const circ = new T.Mesh(new T.RingGeometry(2.8, 3.04, 32), lineMat);
      circ.rotation.x = -Math.PI / 2;
      circ.position.set(cx, 0.14, cz);
      root.add(circ);

      const crearPorteria = (zPos, colorRed) => {
        const g = new T.Group();
        const postMat = new T.MeshBasicMaterial({ color: 0xf7efdf });
        const netMat = new T.MeshBasicMaterial({
          color: colorRed,
          transparent: true,
          opacity: 0.28,
          side: T.DoubleSide,
        });
        const postGeo = new T.CylinderGeometry(0.11, 0.11, altoPorteria, 10);
        const izq = new T.Mesh(postGeo, postMat);
        izq.position.set(-anchoPorteria / 2, altoPorteria / 2, 0);
        const der = new T.Mesh(postGeo, postMat);
        der.position.set(anchoPorteria / 2, altoPorteria / 2, 0);
        const larg = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, anchoPorteria + 0.22, 10), postMat);
        larg.rotation.z = Math.PI / 2;
        larg.position.set(0, altoPorteria, 0);
        const red = new T.Mesh(new T.PlaneGeometry(anchoPorteria, altoPorteria), netMat);
        red.position.set(0, altoPorteria / 2, zPos < cz ? -1.8 : 1.8);
        g.add(izq, der, larg, red);
        g.position.set(cx, 0, zPos);
        root.add(g);
      };

      crearPorteria(cz - mitadLargoZ, 0xdd3b26);
      crearPorteria(cz + mitadLargoZ, 0x3f86c4);

      const balon = new T.Mesh(
        new T.IcosahedronGeometry(this.ball.radio, 1),
        new T.MeshBasicMaterial({ color: 0xf7efdf })
      );
      balon.add(
        new T.Mesh(
          new T.IcosahedronGeometry(this.ball.radio + 0.015, 0),
          new T.MeshBasicMaterial({ color: 0x1b1715, wireframe: true })
        )
      );
      balon.position.set(this.ball.x, this.ball.y, this.ball.z);
      root.add(balon);
      this.mallaBalon = balon;

      const portero = new T.Group();
      const cuerpo = new T.Mesh(
        new T.CylinderGeometry(0.45, 0.55, 1.5, 10),
        new T.MeshBasicMaterial({ color: 0xdd3b26 })
      );
      cuerpo.position.y = 0.85;
      const cabeza = new T.Mesh(
        new T.SphereGeometry(0.32, 10, 10),
        new T.MeshBasicMaterial({ color: 0xf7efdf })
      );
      cabeza.position.y = 1.85;
      portero.add(cuerpo, cabeza);
      portero.position.set(cx, 0, cz - mitadLargoZ + 1.4);
      portero.visible = false;
      root.add(portero);
      this.mallaPortero = portero;

      scene.add(root);
      this.grupoCampo = root;
      this.inicializado3D = true;
      return true;
    },

    resetBalon() {
      this.ball.x = PISTA_FUTBOL.cx;
      this.ball.y = this.ball.radio;
      this.ball.z = PISTA_FUTBOL.cz;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.ball.vz = 0;
      if (this.mallaBalon) this.mallaBalon.position.set(this.ball.x, this.ball.y, this.ball.z);
      this.emitirRed();
    },

    irAPistas() {
      Bridge.teletransportarJugador(PISTA_FUTBOL.cx, 1, PISTA_FUTBOL.cz + 6);
      this.resetBalon();
      UI.toast('Pistas de fútbol sala (917, -421)', 'info');
      UI.toggleModal(false);
    },

    iniciarPartido() {
      this.ensure3D();
      this.modoPartido = true;
      this.golesOropesa = 0;
      this.golesRival = 0;
      this.tiempoRestante = PISTA_FUTBOL.duracionPartidoSec;
      this.enCelebracionGol = false;
      if (this.mallaPortero) this.mallaPortero.visible = true;

      const pos = Bridge.getPlayerPos();
      if (!pos || Math.hypot(pos.x - PISTA_FUTBOL.cx, pos.z - PISTA_FUTBOL.cz) > 35) {
        Bridge.teletransportarJugador(PISTA_FUTBOL.cx, 1, PISTA_FUTBOL.cz + 6);
      }

      this.resetBalon();
      AudioFX.silbato();
      UI.toast(`Pachanga iniciada · Marca en la portería roja (+${PISTA_FUTBOL.premioVictoria} €)`, 'ok');
      UI.toggleModal(false);
    },

    terminarPartido(motivo = '') {
      this.modoPartido = false;
      if (this.mallaPortero) this.mallaPortero.visible = false;
      AudioFX.silbato();

      if (this.golesOropesa > this.golesRival) {
        state.pachangasGanadas += 1;
        saveState();
        Bridge.modificarDinero(PISTA_FUTBOL.premioVictoria, `Pachanga ${this.golesOropesa}-${this.golesRival}`);
        UI.toast(`¡VICTORIA! ${this.golesOropesa}-${this.golesRival} ${motivo}`, 'ok');
      } else if (this.golesOropesa === this.golesRival) {
        Bridge.modificarDinero(400, `Empate ${this.golesOropesa}-${this.golesRival}`);
      } else {
        UI.toast(`Derrota ${this.golesOropesa}-${this.golesRival}`, 'err');
      }
      UI.renderModal();
    },

    chutar(potencia = 24) {
      const now = performance.now();
      if (now - this.ultimoChut < 260) return;

      const pos = Bridge.getPlayerPos();
      if (!pos) return;
      const dx = this.ball.x - pos.x;
      const dz = this.ball.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 4.4) {
        UI.toast('Acércate más al balón para chutar', 'info');
        return;
      }

      this.ultimoChut = now;
      let dirX = dx;
      let dirZ = dz;
      if (dist < 0.2) {
        const fwd = Bridge.getPlayerForward();
        dirX = fwd.x;
        dirZ = fwd.z;
      } else {
        dirX /= dist;
        dirZ /= dist;
      }

      const desvio = (state.alcohol / 100) * 0.28 * (Math.random() - 0.5);
      const cos = Math.cos(desvio);
      const sin = Math.sin(desvio);
      this.ball.vx = (dirX * cos - dirZ * sin) * potencia;
      this.ball.vz = (dirX * sin + dirZ * cos) * potencia;
      this.ball.vy = 5.2 + Math.random() * 2.0;

      AudioFX.patada();
      this.emitirRed();
    },

    registrarGol(paraOropesa) {
      if (this.enCelebracionGol) return;
      this.enCelebracionGol = true;
      AudioFX.gol();

      if (paraOropesa) {
        this.golesOropesa += 1;
        state.golesTotales += 1;
        saveState();
        UI.toast(`¡GOLAZO DE OROPESA! (${this.golesOropesa}-${this.golesRival})`, 'ok');
      } else {
        this.golesRival += 1;
        UI.toast(`Gol en contra (${this.golesOropesa}-${this.golesRival})`, 'err');
      }

      setTimeout(() => {
        this.resetBalon();
        this.enCelebracionGol = false;
        if (this.modoPartido) {
          if (this.golesOropesa >= PISTA_FUTBOL.golesVictoria) this.terminarPartido('5 goles');
          else if (this.golesRival >= PISTA_FUTBOL.golesVictoria) this.terminarPartido('Rival a 5');
        }
      }, 1500);
    },

    emitirRed() {
      const now = performance.now();
      if (now - this.ultimoSyncRed < 65) return;
      this.ultimoSyncRed = now;
      Bridge.enviarMultijugador({
        ball: {
          x: Number(this.ball.x.toFixed(2)),
          y: Number(this.ball.y.toFixed(2)),
          z: Number(this.ball.z.toFixed(2)),
          vx: Number(this.ball.vx.toFixed(2)),
          vy: Number(this.ball.vy.toFixed(2)),
          vz: Number(this.ball.vz.toFixed(2)),
        },
        marcador: [this.golesOropesa, this.golesRival],
      });
    },

    aplicarEstadoRemoto(data) {
      if (!data || !data.ball) return;
      Object.assign(this.ball, data.ball);
      if (Array.isArray(data.marcador)) {
        this.golesOropesa = data.marcador[0] || 0;
        this.golesRival = data.marcador[1] || 0;
      }
    },

    tick(dt) {
      this.ensure3D();
      const { cx, cz, mitadAnchoX, mitadLargoZ, anchoPorteria, altoPorteria } = PISTA_FUTBOL;

      if (this.modoPartido) {
        this.tiempoRestante = Math.max(0, this.tiempoRestante - dt);
        if (this.tiempoRestante <= 0) this.terminarPartido('Tiempo');
      }

      if (this.modoPartido && this.mallaPortero) {
        const lim = anchoPorteria / 2 - 0.55;
        const objX = Math.max(cx - lim, Math.min(cx + lim, this.ball.x));
        if (Math.abs(objX - this.porteroX) > 0.15) {
          this.porteroX += Math.sign(objX - this.porteroX) * 3.2 * dt;
        } else {
          this.porteroX += this.porteroDir * 1.8 * dt;
          if (this.porteroX > cx + lim) this.porteroDir = -1;
          if (this.porteroX < cx - lim) this.porteroDir = 1;
        }
        const pz = cz - mitadLargoZ + 1.4;
        this.mallaPortero.position.set(this.porteroX, 0, pz);

        if (Math.hypot(this.ball.x - this.porteroX, this.ball.z - pz) < 1.15 && this.ball.y < 2.2) {
          this.ball.vz = Math.abs(this.ball.vz) * 0.9 + 9.5;
          this.ball.vx += (Math.random() - 0.5) * 6;
          this.ball.vy = 3.5;
          AudioFX.patada();
          UI.toast('Parada del portero', 'info');
        }
      }

      const pos = Bridge.getPlayerPos();
      if (pos && !this.enCelebracionGol) {
        const dx = this.ball.x - pos.x;
        const dz = this.ball.z - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.65 && dist > 0.01 && this.ball.y < 1.5) {
          const push = (1.65 - dist) * 14;
          this.ball.vx += (dx / dist) * push * dt * 8;
          this.ball.vz += (dz / dist) * push * dt * 8;
          this.emitirRed();
        }
      }

      const b = this.ball;
      b.vy -= 19.5 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;

      if (b.y <= b.radio) {
        b.y = b.radio;
        b.vy = Math.abs(b.vy) > 1.4 ? -b.vy * 0.58 : 0;
        const fric = Math.pow(0.24, dt);
        b.vx *= fric;
        b.vz *= fric;
      } else {
        const air = Math.pow(0.88, dt);
        b.vx *= air;
        b.vz *= air;
      }

      const enAncho = Math.abs(b.x - cx) <= anchoPorteria / 2 - 0.25 && b.y <= altoPorteria;
      if (!this.enCelebracionGol) {
        if (b.z < cz - mitadLargoZ && enAncho) this.registrarGol(true);
        else if (b.z > cz + mitadLargoZ && enAncho) this.registrarGol(false);
      }

      if (b.x < cx - mitadAnchoX + b.radio) {
        b.x = cx - mitadAnchoX + b.radio;
        b.vx = Math.abs(b.vx) * 0.72;
      } else if (b.x > cx + mitadAnchoX - b.radio) {
        b.x = cx + mitadAnchoX - b.radio;
        b.vx = -Math.abs(b.vx) * 0.72;
      }

      if (!enAncho || this.enCelebracionGol) {
        if (b.z < cz - mitadLargoZ + b.radio) {
          b.z = cz - mitadLargoZ + b.radio;
          b.vz = Math.abs(b.vz) * 0.72;
        } else if (b.z > cz + mitadLargoZ - b.radio) {
          b.z = cz + mitadLargoZ - b.radio;
          b.vz = -Math.abs(b.vz) * 0.72;
        }
      }

      if (this.mallaBalon) {
        this.mallaBalon.position.set(b.x, b.y, b.z);
        this.mallaBalon.rotation.x += b.vz * dt * 1.4;
        this.mallaBalon.rotation.z -= b.vx * dt * 1.4;
      }

      if (pos) {
        const enPistas = Math.hypot(pos.x - cx, pos.z - cz) < 38 || this.modoPartido;
        UI.actualizarHUDFutbol(enPistas);
      }
    },
  };

  // ==========================================================================
  // 9. NUEVO HUD ESTILO CARTEL NATIVO (MÓVIL + PC, DENTRO DE #todo)
  // ==========================================================================
  const UI = {
    elDockBtn: null,
    elPrompt: null,
    elFutBar: null,
    elFutTouch: null,
    elModal: null,
    elToasts: null,
    elDrunkFX: null,
    elBlackout: null,
    tab: 'bares',
    ctx: { interior: null, slot: null, barra: false },

    init() {
      this.inyectarEstilos();
      this.crearDOM();
      this.actualizarDock();

      window.addEventListener('keydown', (e) => {
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        const k = e.key.toLowerCase();
        if (k === 'o') {
          this.toggleModal();
        } else if (k === 'escape' && this.elModal.classList.contains('open')) {
          this.toggleModal(false);
        } else if (k === 'f') {
          const pos = Bridge.getPlayerPos();
          if (pos && Math.hypot(pos.x - PISTA_FUTBOL.cx, pos.z - PISTA_FUTBOL.cz) < 42) {
            Pachanga.chutar();
          }
        } else if (k === 'r') {
          const pos = Bridge.getPlayerPos();
          if (pos && Math.hypot(pos.x - PISTA_FUTBOL.cx, pos.z - PISTA_FUTBOL.cz) < 42) {
            Pachanga.resetBalon();
            UI.toast('Balón al centro', 'info');
          }
        } else if (k === 'e') {
          if (this.ctx.slot) {
            Tragaperras.maquinaActiva = this.ctx.slot;
            this.tab = 'tragaperras';
            this.toggleModal(true);
          } else if (this.ctx.barra) {
            this.tab = 'bares';
            this.toggleModal(true);
          }
        }
      });
    },

    ensureSharedDock() {
      const root = Bridge.getRootUI();
      let dock = document.getElementById('osl-dock');
      if (!dock) {
        dock = document.createElement('div');
        dock.id = 'osl-dock';
        root.appendChild(dock);
      }
      return dock;
    },

    inyectarEstilos() {
      if (document.getElementById('osl-ocio-v2-css')) return;
      const s = document.createElement('style');
      s.id = 'osl-ocio-v2-css';
      s.textContent = `
        /* Dock compartido superior-central: solo visible en partida */
        #osl-dock {
          display: none;
          position: absolute;
          top: calc(10px + var(--sa, 0px));
          left: 50%;
          transform: translateX(-50%);
          z-index: 4;
          gap: 6px;
          align-items: center;
          pointer-events: none;
        }
        body[data-est="juego"] #osl-dock { display: flex; }

        .osl-chip {
          pointer-events: auto;
          min-height: 36px;
          padding: 0 12px;
          background: rgba(27, 23, 21, 0.84);
          color: var(--hueso, #f7efdf);
          border-left: 4px solid var(--sol, #ffc247);
          font: 700 15px/1 "Barlow Semi Condensed", "Arial Narrow", sans-serif;
          letter-spacing: .3px;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          touch-action: manipulation;
          text-shadow: 0 1px 2px #000b;
          white-space: nowrap;
        }
        .osl-chip:active { background: var(--pim, #dd3b26); }
        .osl-chip.ocio { border-left-color: var(--pim, #dd3b26); }
        .osl-chip .car-sm {
          font-family: "Passion One", Impact, sans-serif;
          font-weight: 400;
          font-size: 19px;
          letter-spacing: .4px;
        }
        .osl-chip .tag-alc { color: var(--sol, #ffc247); font-size: 14px; }
        .osl-chip .tag-alc.alto { color: #ff6b50; }
        .bajo .osl-chip { min-height: 32px; padding: 0 9px; font-size: 13px; }
        .bajo .osl-chip .car-sm { font-size: 17px; }

        /* Efectos de alcohol y blackout dentro de #todo (rota en móvil) */
        #oo-drunk-fx {
          position: absolute; inset: 0; z-index: 2; pointer-events: none;
          opacity: 0; transition: opacity .35s ease;
        }
        #oo-blackout {
          position: absolute; inset: 0; z-index: 8; background: #120907;
          color: var(--hueso, #f7efdf); display: flex; flex-direction: column;
          align-items: center; justify-content: center; text-align: center;
          padding: 24px; opacity: 0; pointer-events: none; transition: opacity .7s ease;
        }
        #oo-blackout.active { opacity: 1; pointer-events: all; }
        .oo-bo-title {
          font: 400 clamp(38px, 9vw, 68px)/.9 "Passion One", Impact, sans-serif;
          color: var(--sol, #ffc247); text-shadow: 0 3px 0 var(--pim2, #9c2214);
        }
        .oo-bo-sub { font-size: 19px; margin-top: 10px; }
        .oo-bo-small { font-size: 15px; opacity: .8; margin-top: 8px; max-width: 44ch; }

        /* Botón contextual estilo #usar nativo (táctil y teclado) */
        #oo-prompt {
          display: none;
          position: absolute;
          left: 50%;
          top: calc(var(--H, 100vh) * 0.68);
          transform: translateX(-50%);
          z-index: 4;
          min-height: 46px;
          padding: 0 18px;
          background: var(--sol, #ffc247);
          color: var(--tinta, #1b1715);
          font: 700 17px/1 "Barlow Semi Condensed", sans-serif;
          letter-spacing: .3px;
          white-space: nowrap;
          box-shadow: 0 3px 0 var(--tinta, #1b1715);
          touch-action: manipulation;
        }
        #oo-prompt:active { transform: translateX(-50%) translateY(2px); }
        body[data-est="juego"] #oo-prompt.show { display: inline-flex; align-items: center; gap: 8px; }

        /* Marcador compacto de Pachanga */
        #oo-fut-bar {
          display: none;
          position: absolute;
          top: calc(52px + var(--sa, 0px));
          left: 50%;
          transform: translateX(-50%);
          z-index: 4;
          background: rgba(27, 23, 21, 0.88);
          border-left: 4px solid var(--oliva, #5f7d34);
          padding: 5px 12px;
          align-items: center;
          gap: 10px;
          font-size: 15px;
          color: var(--hueso, #f7efdf);
          white-space: nowrap;
        }
        body[data-est="juego"] #oo-fut-bar.show { display: flex; }
        .oo-fut-sc {
          font: 400 22px/1 "Passion One", Impact, sans-serif;
          color: var(--sol, #ffc247);
          letter-spacing: .5px;
        }
        .oo-fut-btn {
          background: var(--oliva, #5f7d34);
          color: var(--hueso, #f7efdf);
          min-height: 32px;
          padding: 0 10px;
          font-weight: 700;
          font-size: 14px;
          touch-action: manipulation;
        }

        /* Botón táctil de CHUTAR en móvil (zona libre centro-izquierda) */
        #oo-fut-touch {
          display: none;
          position: absolute;
          left: calc(182px + var(--sl, 0px));
          bottom: calc(30px + var(--sb, 0px));
          z-index: 4;
          gap: 8px;
          align-items: center;
        }
        body[data-est="juego"] #oo-fut-touch.show { display: flex; }
        .oo-kick-pad {
          width: 66px; height: 66px; border-radius: 50%;
          background: rgba(95, 125, 52, 0.88);
          border: 2px solid var(--hueso, #f7efdf);
          color: var(--hueso, #f7efdf);
          font: 400 18px/1 "Passion One", Impact, sans-serif;
          letter-spacing: .5px;
          touch-action: manipulation;
          box-shadow: 0 3px 10px #0007;
        }
        .oo-kick-pad.sec {
          width: 48px; height: 48px;
          background: rgba(27, 23, 21, 0.78);
          font-size: 14px;
        }
        .oo-kick-pad:active { transform: scale(.93); }

        /* Toasts discretos estilo cartel */
        #oo-toasts {
          position: absolute;
          left: 50%;
          bottom: calc(74px + var(--sb, 0px));
          transform: translateX(-50%);
          z-index: 6;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          pointer-events: none;
          max-width: min(440px, 84%);
        }
        .oo-toast {
          background: rgba(27, 23, 21, 0.92);
          color: var(--hueso, #f7efdf);
          border-left: 4px solid var(--sol, #ffc247);
          padding: 6px 12px;
          font-size: 15px;
          font-weight: 700;
          text-align: center;
          box-shadow: 0 3px 10px #0008;
        }
        .oo-toast.ok { border-left-color: var(--oliva, #5f7d34); }
        .oo-toast.err { border-left-color: var(--pim, #dd3b26); }

        /* Modal estilo .capa nativo (100% responsive en móvil apaisado) */
        #oo-modal {
          display: none;
          position: absolute;
          inset: 0;
          z-index: 7;
          background: rgba(27, 23, 21, 0.94);
          color: var(--hueso, #f7efdf);
          padding: calc(12px + var(--sa, 0px)) calc(18px + var(--sr, 0px)) calc(14px + var(--sb, 0px)) calc(18px + var(--sl, 0px));
          overflow-y: auto;
          touch-action: pan-y;
        }
        #oo-modal.open { display: block; }
        .oo-head {
          display: flex; justify-content: space-between; align-items: center;
          gap: 10px; flex-wrap: wrap; margin-bottom: 10px;
          border-bottom: 2px solid #fff2; padding-bottom: 8px;
        }
        .oo-head h2 {
          font: 400 clamp(30px, 5vw, 44px)/.88 "Passion One", Impact, sans-serif;
          color: var(--hueso, #f7efdf);
          text-shadow: 0 2px 0 var(--pim2, #9c2214);
        }
        .oo-head-r { display: flex; align-items: center; gap: 10px; }
        .oo-saldo {
          font: 400 28px/1 "Passion One", Impact, sans-serif;
          color: #d5ecab;
        }
        .oo-tabs { display: flex; gap: 4px; margin-bottom: 12px; flex-wrap: wrap; }
        .oo-tab {
          min-height: 40px; padding: 0 14px;
          background: #fff2; color: var(--hueso, #f7efdf);
          font-weight: 700; font-size: 15px; touch-action: manipulation;
        }
        .oo-tab.active { background: var(--hueso, #f7efdf); color: var(--tinta, #1b1715); }

        .oo-btn {
          min-height: 44px; padding: 0 16px;
          background: var(--pim, #dd3b26); color: var(--hueso, #f7efdf);
          font: 400 24px/1 "Passion One", Impact, sans-serif;
          letter-spacing: .4px; touch-action: manipulation;
        }
        .oo-btn:active { background: var(--pim2, #9c2214); }
        .oo-btn:disabled { opacity: .45; }
        .oo-btn.oliva { background: var(--oliva, #5f7d34); }
        .oo-btn.sol { background: var(--sol, #ffc247); color: var(--tinta, #1b1715); }
        .oo-btn.sec {
          background: #fff2; font: 700 15px/1 "Barlow Semi Condensed", sans-serif;
        }
        .oo-btn.sec.on { background: var(--hueso, #f7efdf); color: var(--tinta, #1b1715); }

        .oo-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: 8px;
        }
        .oo-card {
          background: #ffffff14;
          border-left: 3px solid var(--sol, #ffc247);
          padding: 10px 12px;
          display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
        }
        .oo-card.cura { border-left-color: var(--oliva, #5f7d34); }
        .oo-card-t { font-size: 17px; font-weight: 700; }
        .oo-card-d { font-size: 13px; opacity: .85; line-height: 1.25; }
        .oo-meter-wrap {
          background: #ffffff12; padding: 8px 12px; margin-bottom: 10px;
          display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center;
        }
        .oo-bar { flex: 1 1 160px; height: 10px; background: #0008; }
        .oo-bar b { display: block; height: 100%; background: var(--sol, #ffc247); transition: width .2s; }

        /* Tragaperras apaisada 2 columnas (cabe entera en móvil sin scroll) */
        .oo-slot-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
          gap: 14px;
          align-items: stretch;
        }
        @media (max-width: 580px) {
          .oo-slot-layout { grid-template-columns: 1fr; }
        }
        .oo-slot-box {
          background: linear-gradient(180deg, #4a1510, #1b1715);
          border: 3px solid var(--sol, #ffc247);
          padding: 14px;
          display: flex; flex-direction: column; justify-content: space-between;
          text-align: center;
        }
        .oo-slot-jack {
          font: 400 22px/1 "Passion One", Impact, sans-serif;
          color: var(--sol, #ffc247);
          letter-spacing: .6px;
        }
        .oo-reels { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 12px 0; }
        .oo-reel {
          aspect-ratio: 1 / 1; max-height: 92px;
          background: var(--hueso, #f7efdf);
          border: 3px solid var(--tinta, #1b1715);
          box-shadow: inset 0 0 12px #0005;
          display: grid; place-items: center;
          font-size: clamp(32px, 6vw, 46px);
        }
        .oo-slot-msg { font-size: 16px; font-weight: 700; min-height: 22px; color: var(--hueso, #f7efdf); }
        .oo-slot-ctrl {
          background: #ffffff12; padding: 14px;
          display: flex; flex-direction: column; justify-content: space-between; gap: 10px;
        }
        .oo-bets { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
        .oo-bets button { min-height: 40px; padding: 0; font-size: 14px; }
        .bajo .oo-head { margin-bottom: 6px; padding-bottom: 5px; }
        .bajo .oo-tabs { margin-bottom: 8px; }
        .bajo .oo-reel { max-height: 68px; }
      `;
      document.head.appendChild(s);
    },

    crearDOM() {
      const root = Bridge.getRootUI();
      const dock = this.ensureSharedDock();

      this.elDrunkFX = document.createElement('div');
      this.elDrunkFX.id = 'oo-drunk-fx';
      root.appendChild(this.elDrunkFX);

      this.elBlackout = document.createElement('div');
      this.elBlackout.id = 'oo-blackout';
      root.appendChild(this.elBlackout);

      this.elDockBtn = document.createElement('button');
      this.elDockBtn.className = 'osl-chip ocio';
      this.elDockBtn.onclick = () => this.toggleModal();
      dock.appendChild(this.elDockBtn);

      this.elPrompt = document.createElement('button');
      this.elPrompt.id = 'oo-prompt';
      this.elPrompt.onclick = () => {
        if (this.ctx.slot) {
          Tragaperras.maquinaActiva = this.ctx.slot;
          this.tab = 'tragaperras';
          this.toggleModal(true);
        } else if (this.ctx.barra) {
          this.tab = 'bares';
          this.toggleModal(true);
        }
      };
      root.appendChild(this.elPrompt);

      this.elFutBar = document.createElement('div');
      this.elFutBar.id = 'oo-fut-bar';
      root.appendChild(this.elFutBar);

      this.elFutTouch = document.createElement('div');
      this.elFutTouch.id = 'oo-fut-touch';
      this.elFutTouch.innerHTML = `
        <button class="oo-kick-pad" id="oo-touch-kick">CHUTAR</button>
        <button class="oo-kick-pad sec" id="oo-touch-reset">SAQUE</button>
      `;
      this.elFutTouch.querySelector('#oo-touch-kick').onclick = () => Pachanga.chutar();
      this.elFutTouch.querySelector('#oo-touch-reset').onclick = () => {
        Pachanga.resetBalon();
        UI.toast('Balón al centro', 'info');
      };
      root.appendChild(this.elFutTouch);

      this.elToasts = document.createElement('div');
      this.elToasts.id = 'oo-toasts';
      root.appendChild(this.elToasts);

      this.elModal = document.createElement('section');
      this.elModal.id = 'oo-modal';
      root.appendChild(this.elModal);
    },

    toast(texto, tipo = 'info') {
      if (!this.elToasts) return;
      const el = document.createElement('div');
      el.className = `oo-toast ${tipo}`;
      el.textContent = texto;
      this.elToasts.appendChild(el);
      setTimeout(() => el.remove(), 3600);
    },

    actualizarDock() {
      if (!this.elDockBtn) return;
      const alc = Math.round(state.alcohol);
      const res = Math.round(state.resaca);
      const extra =
        alc >= 10
          ? `<span class="tag-alc ${alc >= 75 ? 'alto' : ''}">🍺${alc}%</span>`
          : res >= 10
          ? `<span class="tag-alc">🤕${res}%</span>`
          : '';
      this.elDockBtn.innerHTML = `<span class="car-sm">OCIO</span>${extra}`;
    },

    actualizarContextoInterior(ctx) {
      this.ctx = ctx;
      if (!this.elPrompt) return;

      const tecla = Bridge.isTactil() ? 'Toca:' : '[E]';
      if (ctx.slot) {
        this.elPrompt.textContent = `🎰 ${tecla} ${ctx.slot.etiqueta}`;
        this.elPrompt.classList.add('show');
      } else if (ctx.barra && ctx.interior) {
        this.elPrompt.textContent = `${ctx.interior.icono} ${tecla} Pedir en ${ctx.interior.nombre}`;
        this.elPrompt.classList.add('show');
      } else {
        this.elPrompt.classList.remove('show');
      }
    },

    actualizarHUDFutbol(visible) {
      if (!this.elFutBar || !this.elFutTouch) return;
      this.elFutBar.classList.toggle('show', visible);
      this.elFutTouch.classList.toggle('show', visible);
      if (!visible) return;

      const mins = Math.floor(Pachanga.tiempoRestante / 60);
      const segs = Math.floor(Pachanga.tiempoRestante % 60).toString().padStart(2, '0');
      const key = `${Pachanga.golesOropesa}-${Pachanga.golesRival}-${Pachanga.modoPartido}-${mins}:${segs}`;
      if (this._lastFutKey === key) return;
      this._lastFutKey = key;

      this.elFutBar.innerHTML = `
        <span class="oo-fut-sc">OROPESA ${Pachanga.golesOropesa} - ${Pachanga.golesRival} RIVAL</span>
        ${
          Pachanga.modoPartido
            ? `<b>${mins}:${segs}</b>`
            : `<button class="oo-fut-btn" id="oo-fb-go">PARTIDO (+${PISTA_FUTBOL.premioVictoria}€)</button>`
        }
      `;
      const btn = this.elFutBar.querySelector('#oo-fb-go');
      if (btn) btn.onclick = () => Pachanga.iniciarPartido();
    },

    actualizarRodillosDOM() {
      for (let i = 0; i < 3; i++) {
        const el = document.getElementById(`oo-reel-${i}`);
        if (el) el.textContent = Tragaperras.rodillos[i].icono;
      }
    },

    toggleModal(force = null) {
      const open = force !== null ? force : !this.elModal.classList.contains('open');
      this.elModal.classList.toggle('open', open);
      if (open) this.renderModal();
    },

    renderModal() {
      if (!this.elModal || !this.elModal.classList.contains('open')) return;

      const saldo = Bridge.getSaldoMostrable();
      const interior = this.ctx.interior;
      const nombreLocal = interior ? interior.nombre : 'Barra de Oropesa';
      let body = '';

      if (this.tab === 'bares') {
        const alc = Math.round(state.alcohol);
        const res = Math.round(state.resaca);
        body = `
          <div class="oo-meter-wrap">
            <span>🍺 Alcohol: <b style="color:${alc >= 75 ? '#ff6b50' : 'var(--sol)'}">${alc}%</b></span>
            <div class="oo-bar"><b style="width:${alc}%;background:${alc >= 75 ? 'var(--pim)' : 'var(--sol)'}"></b></div>
            <span>🤕 Resaca: <b>${res}%</b></span>
            <span>😵 Desmayos: <b>${state.desmayosTotales}</b></span>
          </div>

          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
            ${LOCALES_INTERIORES.map(
              (l) => `
                <button class="oo-btn sec ${interior && interior.id === l.id ? 'on' : ''} oo-go-bar" data-id="${l.id}">
                  ${l.icono} Entrar a ${l.nombre}
                </button>
              `
            ).join('')}
          </div>

          <div class="oo-grid">
            ${BEBIDAS.map(
              (b) => `
                <div class="oo-card ${b.curaResaca > 0 ? 'cura' : ''}">
                  <div>
                    <div class="oo-card-t">${b.icono} ${b.nombre}</div>
                    <div class="oo-card-d">${b.texto}</div>
                    <div class="oo-card-d" style="color:var(--sol);margin-top:4px;">
                      ${b.alcohol > 0 ? `+${b.alcohol}% alcohol` : `${b.alcohol}% alcohol`}
                      ${b.curaResaca > 0 ? ` · -${b.curaResaca}% resaca` : ''}
                    </div>
                  </div>
                  <button class="oo-btn ${b.curaResaca > 0 ? 'oliva' : ''}" data-drink="${b.id}">
                    PEDIR · ${b.precio} €
                  </button>
                </div>
              `
            ).join('')}
          </div>
        `;
      } else if (this.tab === 'tragaperras') {
        const apuestas = [10, 25, 50, 100, 250];
        if (!interior) {
          // Las tragaperras están dentro de los bares
          body = `
            <div class="oo-card" style="max-width:640px;">
              <div class="oo-card-t">🎰 Las tragaperras están dentro de los bares</div>
              <div class="oo-card-d" style="font-size:15px;">
                Hemos instalado las máquinas en el interior de <b>El Medievo</b>, <b>El Cuchi-Trill</b> (2 máquinas VIP) y <b>Peña El Jaleo</b>, pegadas a la pared derecha.
                Entra a cualquiera de los locales y acércate a la máquina para jugar.
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
                ${LOCALES_INTERIORES.map(
                  (l) => `
                    <button class="oo-btn sol oo-go-slot" data-id="${l.id}">
                      ${l.icono} IR A ${l.nombre.toUpperCase()}
                    </button>
                  `
                ).join('')}
              </div>
            </div>
          `;
        } else {
          const nomMaq = Tragaperras.maquinaActiva
            ? Tragaperras.maquinaActiva.etiqueta
            : `Tragaperras · ${interior.nombre}`;
          body = `
            <div class="oo-slot-layout">
              <div class="oo-slot-box">
                <div class="oo-slot-jack">🏆 BOTE (🥓🥓🥓): ${state.boteTragaperras.toLocaleString('es-ES')} €</div>
                <div style="font-size:13px;opacity:.8;margin-top:2px;">${interior.icono} ${nomMaq}</div>
                <div class="oo-reels">
                  <div class="oo-reel" id="oo-reel-0">${Tragaperras.rodillos[0].icono}</div>
                  <div class="oo-reel" id="oo-reel-1">${Tragaperras.rodillos[1].icono}</div>
                  <div class="oo-reel" id="oo-reel-2">${Tragaperras.rodillos[2].icono}</div>
                </div>
                <div class="oo-slot-msg">${Tragaperras.ultimoMensaje}</div>
              </div>

              <div class="oo-slot-ctrl">
                <div>
                  <div style="font-size:13px;opacity:.85;margin-bottom:6px;">APUESTA POR TIRADA</div>
                  <div class="oo-bets">
                    ${apuestas
                      .map(
                        (ap) => `
                        <button class="oo-btn sec ${state.apuestaSlot === ap ? 'on' : ''} oo-bet" data-ap="${ap}">
                          ${ap}€
                        </button>
                      `
                      )
                      .join('')}
                  </div>
                </div>
                <button class="oo-btn oliva" id="oo-spin" style="min-height:54px;font-size:30px;" ${
                  Tragaperras.girando ? 'disabled' : ''
                }>
                  🎰 TIRAR (${state.apuestaSlot} €)
                </button>
                <div style="font-size:13px;opacity:.85;line-height:1.3;">
                  Tríos: 🥓 Bote/x25 · 👑 x14 · 🍺 x7 · 🎩 x5 · 💈 x4 · 🍋 x3<br>
                  Parejas también pagan · Ganado total: <b style="color:#d5ecab">${state.slotGanadoTotal.toLocaleString('es-ES')} €</b>
                </div>
              </div>
            </div>
          `;
        }
      } else {
        body = `
          <div class="oo-card" style="margin-bottom:10px;border-left-color:var(--oliva);">
            <div class="oo-card-t">⚽ Pistas de Fútbol Sala (917, -421)</div>
            <div class="oo-card-d" style="font-size:15px;">
              Conduce el balón acercándote y chuta con el botón táctil <b>CHUTAR</b> (o tecla <b>F</b> en PC).
              Partido oficial de 2 minutos (o 5 goles) contra portero rival: <b>+${PISTA_FUTBOL.premioVictoria.toLocaleString('es-ES')} €</b> al ganar.
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
              <button class="oo-btn oliva" id="oo-fut-start">EMPEZAR PARTIDO</button>
              <button class="oo-btn sol" id="oo-fut-tp">IR A LAS PISTAS</button>
              <button class="oo-btn sec" id="oo-fut-reset">Resetear balón</button>
            </div>
          </div>
          <div class="oo-grid">
            <div class="oo-card"><div class="oo-card-d">Pachangas ganadas</div><div class="oo-saldo">${state.pachangasGanadas}</div></div>
            <div class="oo-card"><div class="oo-card-d">Goles marcados</div><div class="oo-saldo" style="color:var(--sol)">${state.golesTotales}</div></div>
          </div>
        `;
      }

      this.elModal.innerHTML = `
        <div class="oo-head">
          <h2>OCIO DE OROPESA</h2>
          <div class="oo-head-r">
            <span class="oo-saldo">${Math.floor(saldo).toLocaleString('es-ES')} €</span>
            <button class="oo-btn" id="oo-close">SALIR</button>
          </div>
        </div>
        <div class="oo-tabs">
          <button class="oo-tab ${this.tab === 'bares' ? 'active' : ''}" data-tab="bares">🍺 Bares & Copas</button>
          <button class="oo-tab ${this.tab === 'tragaperras' ? 'active' : ''}" data-tab="tragaperras">🎰 Tragaperras</button>
          <button class="oo-tab ${this.tab === 'pachanga' ? 'active' : ''}" data-tab="pachanga">⚽ Pachanga</button>
        </div>
        <div>${body}</div>
      `;

      this.elModal.querySelector('#oo-close').onclick = () => this.toggleModal(false);
      this.elModal.querySelectorAll('.oo-tab').forEach((b) => {
        b.onclick = () => {
          this.tab = b.dataset.tab;
          this.renderModal();
        };
      });

      this.elModal.querySelectorAll('[data-drink]').forEach((b) => {
        b.onclick = () => Borrachera.beber(b.dataset.drink, nombreLocal);
      });

      this.elModal.querySelectorAll('.oo-go-bar').forEach((b) => {
        b.onclick = () => {
          const loc = LOCALES_INTERIORES.find((x) => x.id === b.dataset.id);
          if (loc) {
            Bridge.entrarEnLocal(loc);
            UI.toast(`Dentro de ${loc.nombre}`, 'info');
            this.toggleModal(false);
          }
        };
      });

      this.elModal.querySelectorAll('.oo-go-slot').forEach((b) => {
        b.onclick = () => {
          const loc = LOCALES_INTERIORES.find((x) => x.id === b.dataset.id);
          if (loc) {
            Bridge.entrarEnLocal(loc);
            const s = loc.tragaperras[0];
            if (s) {
              // Coloca al jugador justo delante de la tragaperras dentro del bar
              Bridge.teletransportarJugador(s.x - 1.5, 0.5, s.z);
              Tragaperras.maquinaActiva = s;
            }
            UI.toast(`Frente a la tragaperras de ${loc.nombre}`, 'info');
            this.toggleModal(false);
          }
        };
      });

      this.elModal.querySelectorAll('.oo-bet').forEach((b) => {
        b.onclick = () => Tragaperras.setApuesta(Number(b.dataset.ap));
      });
      const spin = this.elModal.querySelector('#oo-spin');
      if (spin) spin.onclick = () => Tragaperras.girar();

      const fs = this.elModal.querySelector('#oo-fut-start');
      if (fs) fs.onclick = () => Pachanga.iniciarPartido();
      const ft = this.elModal.querySelector('#oo-fut-tp');
      if (ft) ft.onclick = () => Pachanga.irAPistas();
      const fr = this.elModal.querySelector('#oo-fut-reset');
      if (fr) fr.onclick = () => { Pachanga.resetBalon(); UI.toast('Balón al centro', 'info'); };
    },
  };

  // ==========================================================================
  // 10. BUCLE Y API PÚBLICA
  // ==========================================================================
  let lastT = performance.now();

  function loop() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    Interiores3D.ensure();
    Interiores3D.animar(now * 0.001);
    Borrachera.tick(dt, now * 0.001);
    Pachanga.tick(dt);
    UI.actualizarContextoInterior(Interiores3D.detectarContexto());

    requestAnimationFrame(loop);
  }

  function arrancar() {
    UI.init();
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancar);
  } else {
    arrancar();
  }

  window.OcioOropesa = {
    abrirMenu: (tab = 'bares') => { UI.tab = tab; UI.toggleModal(true); },
    beber: (id) => Borrachera.beber(id),
    forzarDesmayo: () => Borrachera.dispararDesmayo('la fiesta'),
    irATragaperras: (localId = 'medievo') => {
      const loc = LOCALES_INTERIORES.find((l) => l.id === localId) || LOCALES_INTERIORES[0];
      Bridge.entrarEnLocal(loc);
      const s = loc.tragaperras[0];
      if (s) Bridge.teletransportarJugador(s.x - 1.5, 0.5, s.z);
    },
    iniciarPachanga: () => Pachanga.iniciarPartido(),
    irAPistas: () => Pachanga.irAPistas(),
    chutar: () => Pachanga.chutar(),
    aplicarEstadoRemoto: (data) => Pachanga.aplicarEstadoRemoto(data),
    getEstado: () => ({ ...state }),
    LOCALES_INTERIORES,
    BEBIDAS,
    PISTA_FUTBOL,
  };

  console.info('[OcioOropesa v2.0] Cargado con tragaperras en interiores y HUD nativo móvil/PC.');
})();
