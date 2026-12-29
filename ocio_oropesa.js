/**
 * ============================================================================
 * OROPESA SIN LEY — OCIO INTERNO (v3.0)
 * Borracheras silenciosas + Tragaperras en Interiores + Pachanga en Pistas
 * ============================================================================
 * - SIN HUD permanente de ocio ni medidores de alcohol/resaca en pantalla.
 * - Beber en cualquier bar (via barra o hook de tomaCopa) emborracha de forma
 *   interna con efectos visuales progresivos y desmayo aleatorio al límite.
 * - Tragaperras 3D colocadas ÚNICAMENTE dentro de los interiores reales:
 *   El Medievo, El Cuchi-Trill y Peña El Jaleo.
 * - Pachanga de fútbol sala interactuable directamente en las pistas (917,-421)
 *   con organizador 3D, balón físico, portero IA y botones táctiles en móvil.
 * ============================================================================
 */
(function () {
  'use strict';

  if (window.__OCIO_OROPESA_V3_LOADED__) return;
  window.__OCIO_OROPESA_V3_LOADED__ = true;

  const STORAGE_KEY = 'osl_ocio_oropesa_v3';

  // ==========================================================================
  // 1. UTILIDAD TÁCTIL BLINDADA PARA MÓVIL + PC (EVITA QUE dedos.js SE COMA EL TOQUE)
  // ==========================================================================
  function bindTap(el, handler) {
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let lastFire = 0;

    const fire = (e) => {
      const now = performance.now();
      if (now - lastFire < 350) return;
      lastFire = now;
      if (e) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }
      handler(e);
    };

    el.addEventListener(
      'touchstart',
      (e) => {
        e.stopPropagation();
        if (e.touches && e.touches[0]) {
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
        }
      },
      { passive: false }
    );

    el.addEventListener(
      'touchend',
      (e) => {
        e.stopPropagation();
        if (e.changedTouches && e.changedTouches[0]) {
          const dx = e.changedTouches[0].clientX - startX;
          const dy = e.changedTouches[0].clientY - startY;
          if (Math.hypot(dx, dy) > 22) return;
        }
        fire(e);
      },
      { passive: false }
    );

    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => fire(e));
  }

  // ==========================================================================
  // 2. PUENTE SEGURO CON EL MOTOR DE OROPESA SIN LEY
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

    enJuego() {
      return document.body.getAttribute('data-est') === 'juego';
    },

    getPlayerPos() {
      const p = this.getPlayer();
      if (!p) return null;
      if (p.pos && typeof p.pos.x === 'number') return { x: p.pos.x, y: p.pos.y || 0, z: p.pos.z };
      if (p.position && typeof p.position.x === 'number') return { x: p.position.x, y: p.position.y || 0, z: p.position.z };
      if (p.mesh && p.mesh.position) return { x: p.mesh.position.x, y: p.mesh.position.y || 0, z: p.mesh.position.z };
      if (typeof p.x === 'number' && typeof p.z === 'number') return { x: p.x, y: p.y || 0, z: p.z };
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
      // Si el jugador está dentro de un interior y va a salir al exterior, avisar a salirInterior si existe
      try {
        if (Math.abs(z - 960) > 40) {
          if (typeof salirInterior === 'function') salirInterior();
          else if (typeof window.salirInterior === 'function') window.salirInterior();
        }
      } catch (_) {}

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
        UI.toast(`No tienes suficiente dinero (${Math.abs(monto)} €)`, 'err');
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
      for (const fn of ['actualizaHUD', 'actualizarHUD', 'updateHUD', 'guarda', 'guardar', 'saveGame']) {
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
  // 3. AUDIO SINTETIZADO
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

  ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => AudioFX.ensureContext(), { once: true, passive: true });
  });

  // ==========================================================================
  // 4. DATOS DE INTERIORES, BEBIDAS, TRAGAPERRAS Y PISTAS
  // ==========================================================================
  const BEBIDAS = [
    { id: 'cana', nombre: 'Caña Fresquita', icono: '🍺', precio: 15, alcohol: 16, curaResaca: 0, vida: 5 },
    { id: 'kalimotxo', nombre: 'Mini de Kalimotxo', icono: '🍷', precio: 25, alcohol: 26, curaResaca: 0, vida: 8 },
    { id: 'cubata', nombre: 'Cubata de La Charo', icono: '🥃', precio: 45, alcohol: 38, curaResaca: 0, vida: 0 },
    { id: 'aguardiente', nombre: 'Aguardiente Cuántico', icono: '🧪', precio: 70, alcohol: 55, curaResaca: 0, vida: -5 },
    { id: 'cafe', nombre: 'Café Solo + Agua', icono: '☕', precio: 25, alcohol: -28, curaResaca: 65, vida: 20 },
    { id: 'bocata', nombre: 'Bocata de Torreznos', icono: '🥖', precio: 45, alcohol: -50, curaResaca: 100, vida: 40 },
  ];

  const PUNTOS_DESMAYO = [
    { nombre: 'las almenas del Castillo', coords: { x: -22, y: 1, z: -88 } },
    { nombre: 'las pistas de fútbol sala', coords: { x: 917, y: 1, z: -421 } },
    { nombre: 'un banco en la Calle Ferial', coords: { x: 260, y: 1, z: -140 } },
    { nombre: 'un olivar camino de Lagartera', coords: { x: -240, y: 1, z: 30 } },
    { nombre: 'la plaza de Oropesa', coords: { x: 10, y: 1, z: 12 } },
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
    organizador: { x: 905.2, z: -421 },
    premioVictoria: 1500,
    duracionPartidoSec: 120,
    golesVictoria: 5,
  };

  function defaultState() {
    return {
      alcohol: 0,
      resaca: 0,
      boteTragaperras: 2500,
      apuestaSlot: 25,
      slotGanadoTotal: 0,
      pachangasGanadas: 0,
      saldoFallback: 1000,
    };
  }

  let state = loadState();
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('osl_ocio_oropesa_v2');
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
  // 5. BORRACHERA SILENCIOSA (100% INTERNA, CERO HUD) + HOOK A tomaCopa
  // ==========================================================================
  const Borrachera = {
    enDesmayo: false,
    hookInstalado: false,

    instalarHookTomaCopa() {
      if (this.hookInstalado) return;
      try {
        if (typeof window.tomaCopa === 'function' && !window.tomaCopa.__oslWrapped) {
          const orig = window.tomaCopa;
          const wrapped = function (...args) {
            const res = orig.apply(this, args);
            Borrachera.sumarAlcoholInterno(24);
            return res;
          };
          wrapped.__oslWrapped = true;
          window.tomaCopa = wrapped;
          this.hookInstalado = true;
        }
      } catch (_) {}
    },

    sumarAlcoholInterno(deltaAlcohol, curaResaca = 0) {
      if (this.enDesmayo) return;
      state.alcohol = Math.max(0, Math.min(100, state.alcohol + deltaAlcohol));
      if (curaResaca > 0) {
        state.resaca = Math.max(0, state.resaca - curaResaca);
      }
      saveState();
      if (state.alcohol >= 100) {
        this.dispararDesmayo();
      }
    },

    beberDesdeBarra(bebidaId) {
      if (this.enDesmayo) return;
      const beb = BEBIDAS.find((b) => b.id === bebidaId);
      if (!beb) return;
      if (!Bridge.modificarDinero(-beb.precio, '')) return;

      AudioFX.trago();
      if (beb.vida !== 0) Bridge.curarJugador(beb.vida);
      // Efecto silencioso: NO muestra porcentaje ni texto de alcohol
      this.sumarAlcoholInterno(beb.alcohol, beb.curaResaca);
      UI.cerrarModal();
    },

    dispararDesmayo() {
      if (this.enDesmayo) return;
      this.enDesmayo = true;
      UI.cerrarModal();
      AudioFX.desmayo();

      const destino = PUNTOS_DESMAYO[Math.floor(Math.random() * PUNTOS_DESMAYO.length)];
      const ov = UI.elBlackout;
      ov.innerHTML = `<div class="oo-bo-title">SE TE APAGÓ LA LUZ</div><div class="oo-bo-sub">Unas horas después…</div>`;
      ov.classList.add('active');

      setTimeout(() => {
        Bridge.teletransportarJugador(destino.coords.x, destino.coords.y, destino.coords.z);
        state.alcohol = 16;
        state.resaca = 92;
        saveState();
        ov.innerHTML = `<div class="oo-bo-title">MENUDA RESACA</div><div class="oo-bo-sub">Despiertas en ${destino.nombre}.</div>`;
      }, 2200);

      setTimeout(() => {
        ov.classList.remove('active');
        this.enDesmayo = false;
      }, 4800);
    },

    tick(dt, tSec) {
      this.instalarHookTomaCopa();
      let cambio = false;
      if (state.alcohol > 0 && !this.enDesmayo) {
        const prev = state.alcohol;
        state.alcohol = Math.max(0, state.alcohol - dt * 0.42);
        if (prev > 55 && state.resaca < 45) {
          state.resaca = Math.min(45, state.resaca + dt * 0.16);
        }
        cambio = true;
      }
      if (state.resaca > 0 && !this.enDesmayo) {
        state.resaca = Math.max(0, state.resaca - dt * 0.85);
        cambio = true;
      }
      if (cambio && Math.floor(tSec) !== this._lastSave) {
        this._lastSave = Math.floor(tSec);
        saveState();
      }
      this.aplicarEfectos(tSec);
    },

    aplicarEfectos(tSec) {
      const fx = UI.elDrunkFX;
      if (!fx) return;
      const alc = state.alcohol / 100;
      const res = state.resaca / 100;
      const canvas = document.getElementById('lienzo') || document.querySelector('canvas');

      if (alc < 0.12 && res < 0.1) {
        fx.style.opacity = '0';
        fx.style.backdropFilter = 'none';
        if (canvas && canvas.dataset.ooTouched) {
          canvas.style.transform = '';
          delete canvas.dataset.ooTouched;
        }
        return;
      }

      const blurPx = (alc * 3.1 + res * 1.1).toFixed(2);
      const hueDeg = Math.round(Math.sin(tSec * 1.35) * alc * 22);
      const sat = (1 + alc * 0.38 - res * 0.46).toFixed(2);
      const vig = Math.min(0.6, alc * 0.4 + res * 0.34).toFixed(2);

      fx.style.opacity = '1';
      fx.style.backdropFilter = `blur(${blurPx}px) saturate(${sat}) hue-rotate(${hueDeg}deg)`;
      fx.style.background =
        res > alc
          ? `radial-gradient(circle, rgba(247,239,223,${(res * 0.12).toFixed(2)}) 40%, rgba(27,23,21,${vig}) 100%)`
          : `radial-gradient(circle, rgba(255,194,71,0) 46%, rgba(156,34,20,${vig}) 100%)`;

      if (canvas) {
        if (alc > 0.32) {
          const k = (alc - 0.32) / 0.68;
          const rot = Math.sin(tSec * 1.65) * k * 2.2;
          const scale = 1 + k * 0.034;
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
  // 6. TRAGAPERRAS 3D SOLO DENTRO DE LOS INTERIORES DE LOS BARES
  // ==========================================================================
  const Interiores3D = {
    creados: false,
    locales: [],
    luces: [],
    intentos: 0,

    detectarLocalesReales() {
      // 1) Si mod.js expone INTERIORES globalmente, leemos sus dimensiones y centros exactos
      let rawInt = null;
      try {
        if (typeof INTERIORES !== 'undefined' && INTERIORES) rawInt = INTERIORES;
        else if (window.INTERIORES) rawInt = window.INTERIORES;
      } catch (_) {}

      const fallback = [
        { id: 'medievo', nombre: 'El Medievo', icono: '🍺', cx: 760, cz: 960, hw: 7, hd: 6, colorCab: 0x7c1f14, numSlots: 1 },
        { id: 'cuchitrill', nombre: 'El Cuchi-Trill', icono: '🥃', cx: 860, cz: 960, hw: 8, hd: 7, colorCab: 0x5c1729, numSlots: 2 },
        { id: 'jaleo', nombre: 'Peña El Jaleo', icono: '🎉', cx: 960, cz: 960, hw: 7, hd: 6, colorCab: 0x2f5420, numSlots: 1 },
      ];

      // Comprobar en la escena si Peña El Jaleo está en x=1020 o x=960
      const scene = Bridge.getScene();
      if (scene && !rawInt) {
        let cerca960 = 0;
        let cerca1020 = 0;
        scene.traverse((obj) => {
          if (!obj.isMesh || !obj.position) return;
          if (Math.abs(obj.position.z - 960) < 12) {
            if (Math.abs(obj.position.x - 960) < 10) cerca960++;
            if (Math.abs(obj.position.x - 1020) < 10) cerca1020++;
          }
        });
        if (cerca1020 > cerca960 && cerca1020 > 2) {
          fallback[2].cx = 1020;
        }
      }

      if (rawInt) {
        const lista = Array.isArray(rawInt) ? rawInt : Object.values(rawInt);
        for (const item of lista) {
          const nom = String(item.nombre || item.id || '').toLowerCase();
          const cx = typeof item.cx === 'number' ? item.cx : typeof item.x === 'number' ? item.x : null;
          const cz = typeof item.cz === 'number' ? item.cz : typeof item.z === 'number' ? item.z : null;
          if (cx === null || cz === null) continue;
          const hw = item.hw || (item.w ? item.w / 2 : 7);
          const hd = item.hd || (item.d ? item.d / 2 : 6);
          if (nom.includes('medievo')) Object.assign(fallback[0], { cx, cz, hw, hd });
          else if (nom.includes('cuchi')) Object.assign(fallback[1], { cx, cz, hw, hd });
          else if (nom.includes('jaleo')) Object.assign(fallback[2], { cx, cz, hw, hd });
        }
      }

      // Colocar las máquinas pegadas a la pared derecha (este) de cada interior, mirando al centro
      return fallback.map((loc) => {
        const wallX = loc.cx + loc.hw - 0.82;
        const slots = [];
        if (loc.numSlots === 2) {
          slots.push({ id: `${loc.id}_1`, x: wallX, z: loc.cz - 1.3, rotY: -Math.PI / 2, etiqueta: `Tragaperras · ${loc.nombre}` });
          slots.push({ id: `${loc.id}_2`, x: wallX, z: loc.cz + 0.9, rotY: -Math.PI / 2, etiqueta: `Tragaperras VIP · ${loc.nombre}` });
        } else {
          slots.push({ id: `${loc.id}_1`, x: wallX, z: loc.cz - 0.4, rotY: -Math.PI / 2, etiqueta: `Tragaperras · ${loc.nombre}` });
        }
        return {
          ...loc,
          barra: { x: loc.cx, z: loc.cz - loc.hd + 2.4, radio: 3.4 },
          tragaperras: slots,
        };
      });
    },

    crearTexPantalla(T) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#1b1715';
      g.fillRect(0, 0, 256, 128);
      ['🥓', '👑', '🍺'].forEach((ico, i) => {
        g.fillStyle = '#f7efdf';
        g.fillRect(14 + i * 78, 16, 70, 96);
        g.strokeStyle = '#ffc247';
        g.lineWidth = 4;
        g.strokeRect(14 + i * 78, 16, 70, 96);
        g.font = '46px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(ico, 49 + i * 78, 66);
      });
      return new T.CanvasTexture(c);
    },

    crearTexCartel(T) {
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
      g.fillText('TORREZNO SLOT', 128, 34);
      return new T.CanvasTexture(c);
    },

    ensure() {
      if (this.creados) return;
      const T = Bridge.getTHREE();
      const scene = Bridge.getScene();
      if (!T || !scene || typeof scene.add !== 'function') return;

      // Esperar brevemente a que mod.js termine de construir los interiores antes de escanear
      if (this.intentos < 15) {
        this.intentos++;
        return;
      }

      this.locales = this.detectarLocalesReales();
      const root = new T.Group();
      root.name = 'OcioOropesa_SlotsInteriores';
      const texReels = this.crearTexPantalla(T);
      const texTop = this.crearTexCartel(T);
      const matOro = new T.MeshBasicMaterial({ color: 0xffc247 });
      const matNegro = new T.MeshBasicMaterial({ color: 0x1b1715 });
      const matRojo = new T.MeshBasicMaterial({ color: 0xdd3b26 });

      for (const loc of this.locales) {
        const matCab = new T.MeshBasicMaterial({ color: loc.colorCab });
        for (const s of loc.tragaperras) {
          const g = new T.Group();
          g.position.set(s.x, 0, s.z);
          g.rotation.y = s.rotY;

          const base = new T.Mesh(new T.BoxGeometry(0.92, 0.84, 0.72), matNegro);
          base.position.y = 0.42;
          const cuerpo = new T.Mesh(new T.BoxGeometry(0.88, 1.14, 0.64), matCab);
          cuerpo.position.y = 1.4;
          const marco = new T.Mesh(new T.BoxGeometry(0.82, 0.5, 0.05), matOro);
          marco.position.set(0, 1.38, 0.32);
          const pantalla = new T.Mesh(new T.PlaneGeometry(0.74, 0.42), new T.MeshBasicMaterial({ map: texReels }));
          pantalla.position.set(0, 1.38, 0.355);
          const topBox = new T.Mesh(new T.BoxGeometry(0.86, 0.28, 0.58), matNegro);
          topBox.position.set(0, 2.1, 0);
          const cartel = new T.Mesh(new T.PlaneGeometry(0.8, 0.22), new T.MeshBasicMaterial({ map: texTop }));
          cartel.position.set(0, 2.1, 0.3);
          const botonera = new T.Mesh(new T.BoxGeometry(0.86, 0.14, 0.22), matOro);
          botonera.position.set(0, 0.94, 0.38);
          const pal = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.44, 8), matOro);
          pal.position.set(0.5, 1.32, 0.06);
          pal.rotation.x = 0.25;
          const bola = new T.Mesh(new T.SphereGeometry(0.075, 10, 10), matRojo);
          bola.position.set(0.5, 1.54, 0.12);

          const anillo = new T.Mesh(
            new T.RingGeometry(0.42, 0.58, 24),
            new T.MeshBasicMaterial({ color: 0xffc247, side: T.DoubleSide, transparent: true, opacity: 0.7 })
          );
          anillo.rotation.x = -Math.PI / 2;
          anillo.position.set(0, 0.05, 0.92);

          g.add(base, cuerpo, marco, pantalla, topBox, cartel, botonera, pal, bola, anillo);
          root.add(g);
          this.luces.push(anillo);
        }
      }

      scene.add(root);
      this.creados = true;
    },

    animar(tSec) {
      const op = 0.45 + Math.sin(tSec * 4) * 0.25;
      for (const l of this.luces) {
        if (l.material) l.material.opacity = op;
      }
    },

    detectarContexto() {
      const pos = Bridge.getPlayerPos();
      if (!pos || !this.locales.length) return { interior: null, slot: null, barra: false };

      let interior = null;
      for (const loc of this.locales) {
        if (Math.abs(pos.x - loc.cx) <= loc.hw + 1.5 && Math.abs(pos.z - loc.cz) <= loc.hd + 1.5) {
          interior = loc;
          break;
        }
      }
      if (!interior) return { interior: null, slot: null, barra: false };

      let slot = null;
      let minD = 2.8;
      for (const s of interior.tragaperras) {
        const d = Math.hypot(pos.x - s.x, pos.z - s.z);
        if (d < minD) {
          minD = d;
          slot = s;
        }
      }

      const dBarra = Math.hypot(pos.x - interior.barra.x, pos.z - interior.barra.z);
      return { interior, slot, barra: dBarra <= interior.barra.radio };
    },
  };

  const Tragaperras = {
    girando: false,
    rodillos: [SLOT_SIMBOLOS[0], SLOT_SIMBOLOS[1], SLOT_SIMBOLOS[2]],
    ultimoMensaje: 'Elige apuesta y dale a TIRAR.',
    maquinaActiva: null,

    elegirSimbolo() {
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
      state.boteTragaperras += Math.max(5, Math.round(apuesta * 0.25));
      this.ultimoMensaje = 'Girando…';
      saveState();
      UI.renderModal();

      const finales = [this.elegirSimbolo(), this.elegirSimbolo(), this.elegirSimbolo()];
      const parado = [false, false, false];
      const anim = setInterval(() => {
        AudioFX.slotTick();
        for (let i = 0; i < 3; i++) {
          if (!parado[i]) this.rodillos[i] = SLOT_SIMBOLOS[Math.floor(Math.random() * SLOT_SIMBOLOS.length)];
        }
        UI.actualizarRodillosDOM();
      }, 75);

      [500, 900, 1340].forEach((ms, idx) => {
        setTimeout(() => {
          parado[idx] = true;
          this.rodillos[idx] = finales[idx];
          AudioFX.slotStop(idx);
          UI.actualizarRodillosDOM();
          if (idx === 2) {
            clearInterval(anim);
            this.resolver(finales, apuesta);
          }
        }, ms);
      });
    },

    resolver(res, apuesta) {
      this.girando = false;
      const [a, b, c] = res;
      let premio = 0;
      let jackpot = false;

      if (a.id === b.id && b.id === c.id) {
        if (a.id === 'torrezno') {
          premio = Math.max(apuesta * a.mult3, state.boteTragaperras);
          state.boteTragaperras = 2500;
          jackpot = true;
          this.ultimoMensaje = `¡BOTE DEL TORREZNO! +${premio.toLocaleString('es-ES')} €`;
        } else if (a.mult3 > 0) {
          premio = Math.round(apuesta * a.mult3);
          this.ultimoMensaje = `¡TRÍO DE ${a.nombre.toUpperCase()}! +${premio.toLocaleString('es-ES')} €`;
        } else {
          this.ultimoMensaje = 'Mala suerte…';
        }
      } else {
        const par = a.id === b.id ? a : b.id === c.id ? b : a.id === c.id ? a : null;
        if (par && par.mult2 > 0) {
          premio = Math.round(apuesta * par.mult2);
          this.ultimoMensaje = `Pareja de ${par.nombre}: +${premio.toLocaleString('es-ES')} €`;
        } else {
          this.ultimoMensaje = 'Sin premio. El bote sube.';
        }
      }

      if (premio > 0) {
        state.slotGanadoTotal += premio;
        AudioFX.slotWin(jackpot);
        Bridge.modificarDinero(premio, jackpot ? 'JACKPOT Tragaperras' : 'Tragaperras');
      }
      saveState();
      UI.renderModal();
    },
  };

  // ==========================================================================
  // 7. PACHANGA INTERACTUABLE EN LAS PISTAS DE FÚTBOL SALA (917, -421)
  // ==========================================================================
  const Pachanga = {
    inicializado3D: false,
    mallaBalon: null,
    mallaPortero: null,
    mallaOrganizador: null,
    marcadorBalonOrg: null,

    ball: { x: PISTA_FUTBOL.cx, y: 0.45, z: PISTA_FUTBOL.cz, vx: 0, vy: 0, vz: 0, radio: 0.45 },
    modoPartido: false,
    golesOropesa: 0,
    golesRival: 0,
    tiempoRestante: PISTA_FUTBOL.duracionPartidoSec,
    ultimoChut: 0,
    ultimoSync: 0,
    enGol: false,
    porteroX: PISTA_FUTBOL.cx,
    porteroDir: 1,

    crearArbitro3D(T) {
      const g = new T.Group();
      const mPiel = new T.MeshBasicMaterial({ color: 0xf1c29b });
      const mCamiseta = new T.MeshBasicMaterial({ color: 0x1b1715 });
      const mFranja = new T.MeshBasicMaterial({ color: 0xffc247 });
      const mPantalon = new T.MeshBasicMaterial({ color: 0x262626 });

      const piernaI = new T.Mesh(new T.CylinderGeometry(0.11, 0.1, 0.78, 8), mPantalon);
      piernaI.position.set(-0.15, 0.39, 0);
      const piernaD = new T.Mesh(new T.CylinderGeometry(0.11, 0.1, 0.78, 8), mPantalon);
      piernaD.position.set(0.15, 0.39, 0);
      const torso = new T.Mesh(new T.BoxGeometry(0.52, 0.66, 0.28), mCamiseta);
      torso.position.y = 1.1;
      const franja = new T.Mesh(new T.BoxGeometry(0.54, 0.14, 0.3), mFranja);
      franja.position.y = 1.16;
      const cabeza = new T.Mesh(new T.SphereGeometry(0.21, 12, 12), mPiel);
      cabeza.position.y = 1.65;
      const gorra = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.1, 10), mCamiseta);
      gorra.position.y = 1.81;

      const aro = new T.Mesh(
        new T.RingGeometry(0.85, 1.1, 24),
        new T.MeshBasicMaterial({ color: 0x5f7d34, side: T.DoubleSide, transparent: true, opacity: 0.85 })
      );
      aro.rotation.x = -Math.PI / 2;
      aro.position.y = 0.08;

      const marca = new T.Mesh(
        new T.OctahedronGeometry(0.24, 0),
        new T.MeshBasicMaterial({ color: 0xffc247 })
      );
      marca.position.y = 2.35;
      this.marcadorBalonOrg = marca;

      g.add(piernaI, piernaD, torso, franja, cabeza, gorra, aro, marca);
      return g;
    },

    ensure3D() {
      if (this.inicializado3D) return true;
      const T = Bridge.getTHREE();
      const scene = Bridge.getScene();
      if (!T || !scene || typeof scene.add !== 'function') return false;

      const root = new T.Group();
      root.name = 'OcioOropesa_PachangaPistas';
      const { cx, cz, mitadAnchoX, mitadLargoZ, anchoPorteria, altoPorteria, organizador } = PISTA_FUTBOL;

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
        const netMat = new T.MeshBasicMaterial({ color: colorRed, transparent: true, opacity: 0.28, side: T.DoubleSide });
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

      const balon = new T.Mesh(new T.IcosahedronGeometry(this.ball.radio, 1), new T.MeshBasicMaterial({ color: 0xf7efdf }));
      balon.add(new T.Mesh(new T.IcosahedronGeometry(this.ball.radio + 0.015, 0), new T.MeshBasicMaterial({ color: 0x1b1715, wireframe: true })));
      balon.position.set(this.ball.x, this.ball.y, this.ball.z);
      root.add(balon);
      this.mallaBalon = balon;

      // Organizador / árbitro en la banda de las pistas para empezar el partido interactuando ahí mismo
      const org = this.crearArbitro3D(T);
      org.position.set(organizador.x, 0, organizador.z);
      org.rotation.y = Math.PI / 2;
      root.add(org);
      this.mallaOrganizador = org;

      // Portero IA rival
      const port = new T.Group();
      const cuerpo = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 1.45, 10), new T.MeshBasicMaterial({ color: 0xdd3b26 }));
      cuerpo.position.y = 0.85;
      const cab = new T.Mesh(new T.SphereGeometry(0.28, 10, 10), new T.MeshBasicMaterial({ color: 0xf1c29b }));
      cab.position.y = 1.78;
      port.add(cuerpo, cab);
      port.position.set(cx, 0, cz - mitadLargoZ + 1.4);
      port.visible = false;
      root.add(port);
      this.mallaPortero = port;

      scene.add(root);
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

    iniciarPartido() {
      this.ensure3D();
      this.modoPartido = true;
      this.golesOropesa = 0;
      this.golesRival = 0;
      this.tiempoRestante = PISTA_FUTBOL.duracionPartidoSec;
      this.enGol = false;
      if (this.mallaPortero) this.mallaPortero.visible = true;
      this.resetBalon();
      AudioFX.silbato();
      UI.toast(`¡Pachanga! Marca en la portería roja (+${PISTA_FUTBOL.premioVictoria} €)`, 'ok');
    },

    terminarPartido() {
      this.modoPartido = false;
      if (this.mallaPortero) this.mallaPortero.visible = false;
      AudioFX.silbato();
      if (this.golesOropesa > this.golesRival) {
        state.pachangasGanadas += 1;
        saveState();
        Bridge.modificarDinero(PISTA_FUTBOL.premioVictoria, `Pachanga ganada (${this.golesOropesa}-${this.golesRival})`);
      } else if (this.golesOropesa === this.golesRival) {
        Bridge.modificarDinero(400, `Empate (${this.golesOropesa}-${this.golesRival})`);
      } else {
        UI.toast(`Derrota ${this.golesOropesa}-${this.golesRival}`, 'err');
      }
    },

    chutar(potencia = 24) {
      const now = performance.now();
      if (now - this.ultimoChut < 260) return;
      const pos = Bridge.getPlayerPos();
      if (!pos) return;
      const dx = this.ball.x - pos.x;
      const dz = this.ball.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 4.6) return;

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
      if (this.enGol) return;
      this.enGol = true;
      AudioFX.gol();
      if (paraOropesa) {
        this.golesOropesa += 1;
        UI.toast(`¡GOLAZO DE OROPESA! (${this.golesOropesa}-${this.golesRival})`, 'ok');
      } else {
        this.golesRival += 1;
        UI.toast(`Gol en contra (${this.golesOropesa}-${this.golesRival})`, 'err');
      }

      setTimeout(() => {
        this.resetBalon();
        this.enGol = false;
        if (this.modoPartido) {
          if (this.golesOropesa >= PISTA_FUTBOL.golesVictoria || this.golesRival >= PISTA_FUTBOL.golesVictoria) {
            this.terminarPartido();
          }
        }
      }, 1450);
    },

    emitirRed() {
      const now = performance.now();
      if (now - this.ultimoSync < 65) return;
      this.ultimoSync = now;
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

    tick(dt, tSec) {
      this.ensure3D();
      const { cx, cz, mitadAnchoX, mitadLargoZ, anchoPorteria, altoPorteria, organizador } = PISTA_FUTBOL;

      if (this.marcadorBalonOrg) {
        this.marcadorBalonOrg.rotation.y = tSec * 2.2;
        this.marcadorBalonOrg.position.y = 2.35 + Math.sin(tSec * 3.2) * 0.14;
      }

      if (this.modoPartido) {
        this.tiempoRestante = Math.max(0, this.tiempoRestante - dt);
        if (this.tiempoRestante <= 0) this.terminarPartido();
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
        }
      }

      const pos = Bridge.getPlayerPos();
      let cercaOrganizador = false;
      let cercaBalon = false;
      let enPistas = false;

      if (pos) {
        const dPista = Math.hypot(pos.x - cx, pos.z - cz);
        enPistas = dPista < 28 || this.modoPartido;
        const dOrg = Math.hypot(pos.x - organizador.x, pos.z - organizador.z);
        cercaOrganizador = dOrg <= 4.2 && !this.modoPartido;

        // El organizador mira hacia el jugador si está cerca
        if (this.mallaOrganizador && dOrg < 12) {
          this.mallaOrganizador.rotation.y = Math.atan2(pos.x - organizador.x, pos.z - organizador.z);
        }

        const dx = this.ball.x - pos.x;
        const dz = this.ball.z - pos.z;
        const distBalon = Math.hypot(dx, dz);
        cercaBalon = distBalon < 5.0 && enPistas;

        if (!this.enGol && distBalon < 1.65 && distBalon > 0.01 && this.ball.y < 1.5) {
          const push = (1.65 - distBalon) * 14;
          this.ball.vx += (dx / distBalon) * push * dt * 8;
          this.ball.vz += (dz / distBalon) * push * dt * 8;
          this.emitirRed();
        }
      }

      // Física del balón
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
      if (!this.enGol) {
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

      if (!enAncho || this.enGol) {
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

      UI.actualizarFutbol(this.modoPartido, cercaBalon || this.modoPartido);
      return { cercaOrganizador };
    },
  };

  // ==========================================================================
  // 8. INTERFAZ CONTEXTUAL MÍNIMA (CERO HUD FIJO DE OCIO)
  // ==========================================================================
  const UI = {
    elPrompt: null,
    elFutBar: null,
    elFutTouch: null,
    elModal: null,
    elToasts: null,
    elDrunkFX: null,
    elBlackout: null,
    modalModo: null, // 'barra' | 'tragaperras' | null
    accionActual: null, // { tipo, texto, fn }

    init() {
      this.inyectarEstilos();
      this.crearDOM();

      window.addEventListener('keydown', (e) => {
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        const k = e.key.toLowerCase();
        if (k === 'escape' && this.modalModo) {
          this.cerrarModal();
        } else if (k === 'e' && this.accionActual && !this.modalModo) {
          this.accionActual.fn();
        } else if (k === 'f') {
          const pos = Bridge.getPlayerPos();
          if (pos && Math.hypot(pos.x - PISTA_FUTBOL.cx, pos.z - PISTA_FUTBOL.cz) < 35) {
            Pachanga.chutar();
          }
        } else if (k === 'r') {
          const pos = Bridge.getPlayerPos();
          if (pos && Math.hypot(pos.x - PISTA_FUTBOL.cx, pos.z - PISTA_FUTBOL.cz) < 35) {
            Pachanga.resetBalon();
            UI.toast('Balón al centro', 'info');
          }
        }
      });
    },

    inyectarEstilos() {
      if (document.getElementById('osl-ocio-v3-css')) return;
      const s = document.createElement('style');
      s.id = 'osl-ocio-v3-css';
      s.textContent = `
        #oo-drunk-fx {
          position: absolute; inset: 0; z-index: 2; pointer-events: none;
          opacity: 0; transition: opacity .35s ease;
        }
        #oo-blackout {
          position: absolute; inset: 0; z-index: 10; background: #120907;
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

        /* Botón contextual nativo estilo #usar (táctil + PC) */
        #oo-prompt {
          display: none;
          position: absolute;
          left: 50%;
          top: calc(var(--H, 100vh) * 0.67);
          transform: translateX(-50%);
          z-index: 6;
          min-height: 46px;
          padding: 0 18px;
          background: var(--sol, #ffc247);
          color: var(--tinta, #1b1715);
          font: 700 17px/1 "Barlow Semi Condensed", sans-serif;
          white-space: nowrap;
          box-shadow: 0 3px 0 var(--tinta, #1b1715);
          pointer-events: auto;
          touch-action: manipulation;
        }
        #oo-prompt:active { transform: translateX(-50%) translateY(2px); }
        body[data-est="juego"] #oo-prompt.show { display: inline-flex; align-items: center; gap: 8px; }

        /* Marcador de Pachanga: solo visible durante partido activo */
        #oo-fut-bar {
          display: none;
          position: absolute;
          top: calc(12px + var(--sa, 0px));
          left: 50%;
          transform: translateX(-50%);
          z-index: 6;
          background: rgba(27, 23, 21, 0.88);
          border-left: 4px solid var(--oliva, #5f7d34);
          padding: 6px 14px;
          align-items: center;
          gap: 12px;
          color: var(--hueso, #f7efdf);
          white-space: nowrap;
        }
        body[data-est="juego"] #oo-fut-bar.show { display: flex; }
        .oo-fut-sc { font: 400 24px/1 "Passion One", Impact, sans-serif; color: var(--sol, #ffc247); }

        /* Botón táctil de CHUTAR: solo visible cerca del balón en las pistas */
        #oo-fut-touch {
          display: none;
          position: absolute;
          left: calc(180px + var(--sl, 0px));
          bottom: calc(28px + var(--sb, 0px));
          z-index: 6;
          gap: 8px;
          align-items: center;
        }
        body[data-est="juego"] #oo-fut-touch.show { display: flex; }
        .oo-kick-pad {
          width: 66px; height: 66px; border-radius: 50%;
          background: rgba(95, 125, 52, 0.9);
          border: 2px solid var(--hueso, #f7efdf);
          color: var(--hueso, #f7efdf);
          font: 400 18px/1 "Passion One", Impact, sans-serif;
          pointer-events: auto;
          touch-action: manipulation;
        }
        .oo-kick-pad.sec { width: 46px; height: 46px; background: rgba(27, 23, 21, 0.82); font-size: 13px; }
        .oo-kick-pad:active { transform: scale(.92); }

        #oo-toasts {
          position: absolute; left: 50%; bottom: calc(78px + var(--sb, 0px));
          transform: translateX(-50%); z-index: 7;
          display: flex; flex-direction: column; align-items: center; gap: 5px;
          pointer-events: none; max-width: min(440px, 84%);
        }
        .oo-toast {
          background: rgba(27, 23, 21, 0.92); color: var(--hueso, #f7efdf);
          border-left: 4px solid var(--sol, #ffc247);
          padding: 6px 12px; font-size: 15px; font-weight: 700; text-align: center;
        }
        .oo-toast.ok { border-left-color: var(--oliva, #5f7d34); }
        .oo-toast.err { border-left-color: var(--pim, #dd3b26); }

        /* Modal estilo .capa nativo (barra o tragaperras) */
        #oo-modal {
          display: none; position: absolute; inset: 0; z-index: 9;
          background: rgba(27, 23, 21, 0.94); color: var(--hueso, #f7efdf);
          padding: calc(12px + var(--sa, 0px)) calc(18px + var(--sr, 0px)) calc(14px + var(--sb, 0px)) calc(18px + var(--sl, 0px));
          overflow-y: auto; touch-action: pan-y; pointer-events: auto;
        }
        #oo-modal.open { display: block; }
        .oo-head {
          display: flex; justify-content: space-between; align-items: center;
          gap: 10px; margin-bottom: 12px; border-bottom: 2px solid #fff2; padding-bottom: 8px;
        }
        .oo-head h2 {
          font: 400 clamp(28px, 5vw, 44px)/.88 "Passion One", Impact, sans-serif;
          color: var(--hueso, #f7efdf); text-shadow: 0 2px 0 var(--pim2, #9c2214);
        }
        .oo-saldo { font: 400 28px/1 "Passion One", Impact, sans-serif; color: #d5ecab; }
        .oo-btn {
          min-height: 44px; padding: 0 16px;
          background: var(--pim, #dd3b26); color: var(--hueso, #f7efdf);
          font: 400 24px/1 "Passion One", Impact, sans-serif;
          pointer-events: auto; touch-action: manipulation;
        }
        .oo-btn:active { background: var(--pim2, #9c2214); }
        .oo-btn:disabled { opacity: .45; }
        .oo-btn.oliva { background: var(--oliva, #5f7d34); }
        .oo-btn.sec { background: #fff2; font: 700 15px/1 "Barlow Semi Condensed", sans-serif; }
        .oo-btn.sec.on { background: var(--hueso, #f7efdf); color: var(--tinta, #1b1715); }

        .oo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 8px; }
        .oo-card {
          background: #ffffff14; border-left: 3px solid var(--sol, #ffc247);
          padding: 10px 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
        }
        .oo-card-t { font-size: 18px; font-weight: 700; }

        .oo-slot-layout { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); gap: 14px; }
        @media (max-width: 580px) { .oo-slot-layout { grid-template-columns: 1fr; } }
        .oo-slot-box {
          background: linear-gradient(180deg, #4a1510, #1b1715);
          border: 3px solid var(--sol, #ffc247); padding: 14px; text-align: center;
          display: flex; flex-direction: column; justify-content: space-between;
        }
        .oo-slot-jack { font: 400 22px/1 "Passion One", Impact, sans-serif; color: var(--sol, #ffc247); }
        .oo-reels { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 12px 0; }
        .oo-reel {
          aspect-ratio: 1 / 1; max-height: 88px;
          background: var(--hueso, #f7efdf); border: 3px solid var(--tinta, #1b1715);
          display: grid; place-items: center; font-size: clamp(32px, 6vw, 46px);
        }
        .oo-slot-ctrl { background: #ffffff12; padding: 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; }
        .oo-bets { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
        .oo-bets button { min-height: 40px; padding: 0; font-size: 14px; }
        .bajo .oo-reel { max-height: 66px; }
      `;
      document.head.appendChild(s);
    },

    crearDOM() {
      const root = Bridge.getRootUI();

      this.elDrunkFX = document.createElement('div');
      this.elDrunkFX.id = 'oo-drunk-fx';
      root.appendChild(this.elDrunkFX);

      this.elBlackout = document.createElement('div');
      this.elBlackout.id = 'oo-blackout';
      root.appendChild(this.elBlackout);

      this.elPrompt = document.createElement('button');
      this.elPrompt.id = 'oo-prompt';
      bindTap(this.elPrompt, () => {
        if (this.accionActual && this.accionActual.fn) this.accionActual.fn();
      });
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
      bindTap(this.elFutTouch.querySelector('#oo-touch-kick'), () => Pachanga.chutar());
      bindTap(this.elFutTouch.querySelector('#oo-touch-reset'), () => {
        Pachanga.resetBalon();
        UI.toast('Balón al centro', 'info');
      });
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
      setTimeout(() => el.remove(), 3400);
    },

    setPrompt(accion) {
      this.accionActual = accion;
      if (!this.elPrompt) return;
      if (!accion || this.modalModo) {
        this.elPrompt.classList.remove('show');
        return;
      }
      const pref = Bridge.isTactil() ? '' : '[E] ';
      const txt = `${pref}${accion.texto}`;
      if (this.elPrompt.textContent !== txt) this.elPrompt.textContent = txt;
      this.elPrompt.classList.add('show');
    },

    actualizarFutbol(enPartido, mostrarChutar) {
      if (this.elFutTouch) this.elFutTouch.classList.toggle('show', mostrarChutar);
      if (!this.elFutBar) return;
      this.elFutBar.classList.toggle('show', enPartido);
      if (!enPartido) return;
      const mins = Math.floor(Pachanga.tiempoRestante / 60);
      const segs = Math.floor(Pachanga.tiempoRestante % 60).toString().padStart(2, '0');
      const key = `${Pachanga.golesOropesa}-${Pachanga.golesRival}-${mins}:${segs}`;
      if (this._lastFutKey === key) return;
      this._lastFutKey = key;
      this.elFutBar.innerHTML = `<span class="oo-fut-sc">OROPESA ${Pachanga.golesOropesa} - ${Pachanga.golesRival} RIVAL</span><b>${mins}:${segs}</b>`;
    },

    abrirModal(modo, meta = null) {
      this.modalModo = modo;
      this.modalMeta = meta;
      this.elPrompt.classList.remove('show');
      this.elModal.classList.add('open');
      this.renderModal();
    },

    cerrarModal() {
      this.modalModo = null;
      this.modalMeta = null;
      if (this.elModal) this.elModal.classList.remove('open');
    },

    actualizarRodillosDOM() {
      for (let i = 0; i < 3; i++) {
        const el = document.getElementById(`oo-reel-${i}`);
        if (el) el.textContent = Tragaperras.rodillos[i].icono;
      }
    },

    renderModal() {
      if (!this.elModal || !this.modalModo) return;
      const saldo = Bridge.getSaldoMostrable();

      if (this.modalModo === 'barra') {
        const loc = this.modalMeta;
        this.elModal.innerHTML = `
          <div class="oo-head">
            <h2>${loc ? loc.nombre.toUpperCase() : 'BARRA'}</h2>
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="oo-saldo">${Math.floor(saldo).toLocaleString('es-ES')} €</span>
              <button class="oo-btn" id="oo-close">SALIR</button>
            </div>
          </div>
          <div class="oo-grid">
            ${BEBIDAS.map(
              (b) => `
              <div class="oo-card">
                <div class="oo-card-t">${b.icono} ${b.nombre}</div>
                <button class="oo-btn ${b.curaResaca > 0 ? 'oliva' : ''}" data-drink="${b.id}">PEDIR · ${b.precio} €</button>
              </div>
            `
            ).join('')}
          </div>
        `;
        bindTap(this.elModal.querySelector('#oo-close'), () => this.cerrarModal());
        this.elModal.querySelectorAll('[data-drink]').forEach((btn) => {
          bindTap(btn, () => Borrachera.beberDesdeBarra(btn.dataset.drink));
        });
      } else if (this.modalModo === 'tragaperras') {
        const apuestas = [10, 25, 50, 100, 250];
        const titulo = Tragaperras.maquinaActiva ? Tragaperras.maquinaActiva.etiqueta : 'TRAGAPERRAS';
        this.elModal.innerHTML = `
          <div class="oo-head">
            <h2>${titulo.toUpperCase()}</h2>
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="oo-saldo">${Math.floor(saldo).toLocaleString('es-ES')} €</span>
              <button class="oo-btn" id="oo-close">SALIR</button>
            </div>
          </div>
          <div class="oo-slot-layout">
            <div class="oo-slot-box">
              <div class="oo-slot-jack">BOTE (🥓🥓🥓): ${state.boteTragaperras.toLocaleString('es-ES')} €</div>
              <div class="oo-reels">
                <div class="oo-reel" id="oo-reel-0">${Tragaperras.rodillos[0].icono}</div>
                <div class="oo-reel" id="oo-reel-1">${Tragaperras.rodillos[1].icono}</div>
                <div class="oo-reel" id="oo-reel-2">${Tragaperras.rodillos[2].icono}</div>
              </div>
              <div style="font-size:16px;font-weight:700;min-height:22px;">${Tragaperras.ultimoMensaje}</div>
            </div>
            <div class="oo-slot-ctrl">
              <div>
                <div style="font-size:13px;opacity:.85;margin-bottom:6px;">APUESTA</div>
                <div class="oo-bets">
                  ${apuestas.map((ap) => `<button class="oo-btn sec ${state.apuestaSlot === ap ? 'on' : ''}" data-ap="${ap}">${ap}€</button>`).join('')}
                </div>
              </div>
              <button class="oo-btn oliva" id="oo-spin" style="min-height:54px;font-size:30px;" ${Tragaperras.girando ? 'disabled' : ''}>
                TIRAR (${state.apuestaSlot} €)
              </button>
              <div style="font-size:13px;opacity:.85;">Tríos: 🥓 Bote/x25 · 👑 x14 · 🍺 x7 · 🎩 x5 · 💈 x4 · 🍋 x3 (parejas pagan)</div>
            </div>
          </div>
        `;
        bindTap(this.elModal.querySelector('#oo-close'), () => this.cerrarModal());
        this.elModal.querySelectorAll('[data-ap]').forEach((btn) => {
          bindTap(btn, () => Tragaperras.setApuesta(Number(btn.dataset.ap)));
        });
        bindTap(this.elModal.querySelector('#oo-spin'), () => Tragaperras.girar());
      }
    },
  };

  // ==========================================================================
  // 9. BUCLE PRINCIPAL
  // ==========================================================================
  let lastT = performance.now();

  function loop() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const tSec = now * 0.001;

    Interiores3D.ensure();
    Interiores3D.animar(tSec);
    Borrachera.tick(dt, tSec);
    const futCtx = Pachanga.tick(dt, tSec);

    if (Bridge.enJuego()) {
      const intCtx = Interiores3D.detectarContexto();
      if (intCtx.slot) {
        UI.setPrompt({
          texto: `🎰 Jugar (${intCtx.slot.etiqueta})`,
          fn: () => {
            Tragaperras.maquinaActiva = intCtx.slot;
            UI.abrirModal('tragaperras', intCtx.interior);
          },
        });
      } else if (intCtx.barra && intCtx.interior) {
        UI.setPrompt({
          texto: `${intCtx.interior.icono} Pedir en ${intCtx.interior.nombre}`,
          fn: () => UI.abrirModal('barra', intCtx.interior),
        });
      } else if (futCtx.cercaOrganizador) {
        UI.setPrompt({
          texto: `⚽ Jugar pachanga (+${PISTA_FUTBOL.premioVictoria} €)`,
          fn: () => Pachanga.iniciarPartido(),
        });
      } else {
        UI.setPrompt(null);
      }
    } else {
      UI.setPrompt(null);
    }

    requestAnimationFrame(loop);
  }

  function arrancar() {
    UI.init();
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();

  window.OcioOropesa = {
    sumarAlcohol: (n = 25) => Borrachera.sumarAlcoholInterno(n),
    iniciarPachanga: () => Pachanga.iniciarPartido(),
    chutar: () => Pachanga.chutar(),
    aplicarEstadoRemoto: (data) => Pachanga.aplicarEstadoRemoto(data),
  };

  console.info('[OcioOropesa v3.0] Activo: borrachera silenciosa, tragaperras en interiores y pachanga en pistas.');
})();
