/**
 * ============================================================================
 * OROPESA SIN LEY — MÓDULO DE OCIO Y ACTIVIDADES (v1.0)
 * Borracheras & Resaca + Tragaperras + Pachangas de Fútbol Sala
 * ============================================================================
 * Archivo independiente diseñado para convivir con mod.js e historia_torrezno.js.
 *
 * Incluye:
 *  1) BORRACHERAS, RESACA Y DESMAYOS:
 *     - Locales: El Medievo, El Cuchi-Trill y Peña El Jaleo (con marcadores 3D)
 *     - Carta de copas, chupitos y remedios anti-resaca con cobro blindado
 *     - Efectos visuales progresivos (visión borrosa, balanceo, viñeta, resaca)
 *     - Desmayo al 100% de alcohol con teletransporte a ubicaciones aleatorias
 *
 *  2) TRAGAPERRAS DE OROPESA:
 *     - Máquinas 3D en los locales + acceso interactivo desde el menú [O]
 *     - 3 rodillos animados, apuestas (10€ - 250€), bote progresivo (Jackpot)
 *     - Pagos/cobros verificados con gana(), J.din, partida.din y refresco HUD
 *
 *  3) PACHANGAS DE FÚTBOL SALA (Pistas en 917, -421):
 *     - Campo 3D con porterías, marcador en vivo y balón con física realista
 *     - Conducción automática al acercarse + chut potente [F] + saque [R]
 *     - Modo Libre y Partido Oficial (2 min / 5 goles) con portero IA y premio
 *     - Preparado para sincronización multijugador PeerJS/WebRTC
 *
 * INSTALACIÓN:
 *  Añade esta línea al final de tu index.html (después de mod.js):
 *    <script src="ocio_oropesa.js"></script>
 * ============================================================================
 */
(function () {
  'use strict';

  if (window.__OCIO_OROPESA_V1_LOADED__) {
    console.warn('[OcioOropesa] Ya estaba cargado. Evitando doble carga.');
    return;
  }
  window.__OCIO_OROPESA_V1_LOADED__ = true;

  const STORAGE_KEY = 'osl_ocio_oropesa_v1';

  // ==========================================================================
  // 1. PUENTE SEGURO CON EL MOTOR DE OROPESA SIN LEY
  // ==========================================================================
  const Bridge = {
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

      // Intentar obtener orientación de varias propiedades habituales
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

      if (ang !== null) {
        return { x: -Math.sin(ang), z: -Math.cos(ang) };
      }
      return { x: 0, z: -1 };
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
      // Frenar velocidad residual si existe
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

    /**
     * Modifica el dinero (positivo o negativo) de forma blindada:
     * evita dobles cobros/pagos y sincroniza gana(), J.din, partida.din y HUD.
     */
    modificarDinero(delta, motivo = '') {
      const monto = Math.round(Number(delta) || 0);
      if (monto === 0) return true;

      const antes = this.getMoneyValue();

      // Si es un gasto, validar saldo disponible cuando el motor está activo
      if (monto < 0 && antes !== null && antes < Math.abs(monto)) {
        UI.toast(`❌ No tienes suficiente dinero (necesitas ${Math.abs(monto)} €).`, 'err');
        return false;
      }

      // 1) Intentar vía gana() nativa
      try {
        if (typeof gana === 'function') {
          gana(monto);
        } else if (typeof window.gana === 'function') {
          window.gana(monto);
        }
      } catch (err) {
        console.warn('[OcioOropesa] Error llamando a gana():', err);
      }

      // 2) Verificar si el saldo cambió exactamente en monto
      const despuesGana = this.getMoneyValue();
      const aplicadoViaGana =
        antes !== null &&
        despuesGana !== null &&
        Math.abs((despuesGana - antes) - monto) < 0.5;

      // 3) Fallback directo sin duplicar
      if (!aplicadoViaGana) {
        const p = this.getPlayer();
        const part = this.getPartida();
        let aplicado = false;

        if (p && typeof p.din === 'number') {
          p.din = Math.max(0, p.din + monto);
          aplicado = true;
        } else if (p && typeof p.dinero === 'number') {
          p.dinero = Math.max(0, p.dinero + monto);
          aplicado = true;
        }

        if (part && typeof part.din === 'number' && (!p || part !== p)) {
          if (!aplicado || (antes !== null && part.din === antes)) {
            part.din = Math.max(0, part.din + monto);
            aplicado = true;
          }
        }

        // Modo standalone si aún no hay objeto jugador (usa saldo local de prueba)
        if (!aplicado) {
          if (monto < 0 && state.saldoFallback < Math.abs(monto)) {
            UI.toast(`❌ Saldo insuficiente (${state.saldoFallback} €).`, 'err');
            return false;
          }
          state.saldoFallback = Math.max(0, state.saldoFallback + monto);
          saveState();
        }
      }

      this.refrescarHUDYGuardar();
      if (motivo) {
        if (monto > 0) {
          UI.toast(`💵 +${monto.toLocaleString('es-ES')} € — ${motivo}`, 'ok');
        } else {
          UI.toast(`💸 -${Math.abs(monto).toLocaleString('es-ES')} € — ${motivo}`, 'info');
        }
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
      const hooks = [
        'actualizaHUD',
        'actualizarHUD',
        'updateHUD',
        'refrescaUI',
        'guarda',
        'guardar',
        'guardarPartida',
        'saveGame',
      ];
      for (const fnName of hooks) {
        try {
          if (typeof window[fnName] === 'function') window[fnName]();
        } catch (_) {}
      }

      const saldo = this.getMoneyValue();
      if (saldo !== null) {
        const selectores = ['#dinero', '#hud-din', '#money', '#ui-dinero', '.hud-dinero'];
        for (const sel of selectores) {
          const el = document.querySelector(sel);
          if (el) {
            const tieneDolar = el.textContent.includes('$');
            el.textContent = tieneDolar
              ? `$${Math.floor(saldo).toLocaleString('es-ES')}`
              : `${Math.floor(saldo).toLocaleString('es-ES')} €`;
          }
        }
      }
    },

    enviarMultijugador(payload) {
      // 1) Evento DOM para integración limpia con cualquier script de red
      window.dispatchEvent(new CustomEvent('osl:pachanga:send', { detail: payload }));

      // 2) Hook explícito si el usuario define window.enviarPachanga
      try {
        if (typeof window.enviarPachanga === 'function') {
          window.enviarPachanga(payload);
          return;
        }
      } catch (_) {}

      // 3) Auto-detección PeerJS (window.conns array/map o window.conn)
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
  // 2. SISTEMA DE AUDIO SINTETIZADO (WEB AUDIO API + FALLBACK pitido())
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
      this.tone(720 + Math.random() * 180, 0.0, 0.035, 'square', 0.045);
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
  // 3. DATOS: LOCALES, BEBIDAS, DESMAYOS, TRAGAPERRAS Y PISTAS
  // ==========================================================================
  const LOCALES = [
    {
      id: 'medievo',
      nombre: 'El Medievo',
      icono: '🍺',
      coords: { x: -18, z: 22 },
      color: 0xf59e0b,
      tieneTragaperras: true,
      descripcion: 'Taberna clásica de Oropesa. Cañas heladas y tragaperras siempre caliente.',
    },
    {
      id: 'cuchitrill',
      nombre: 'El Cuchi-Trill',
      icono: '🥃',
      coords: { x: 58, z: 46 },
      color: 0xec4899,
      tieneTragaperras: true,
      descripcion: 'Copas cargadas, música a tope y la tragaperras con mejor fama del pueblo.',
    },
    {
      id: 'pena_jaleo',
      nombre: 'Peña El Jaleo',
      icono: '🎉',
      coords: { x: 112, z: -28 },
      color: 0x22c55e,
      tieneTragaperras: true,
      descripcion: 'Base oficial de las fiestas. Litronas baratas, ruido y desmayos garantizados.',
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
      texto: 'Entra sola. Te notas más suelto por Oropesa.',
    },
    {
      id: 'kalimotxo',
      nombre: 'Mini de Kalimotxo Peñista',
      icono: '🍷',
      precio: 25,
      alcohol: 24,
      curaResaca: 0,
      vida: 8,
      texto: 'El combustible oficial de la Peña El Jaleo.',
    },
    {
      id: 'cubata',
      nombre: 'Cubata Cargado de La Charo',
      icono: '🥃',
      precio: 45,
      alcohol: 34,
      curaResaca: 0,
      vida: 0,
      texto: '90% ron, 10% hielo. Las farolas empiezan a multiplicarse.',
    },
    {
      id: 'aguardiente',
      nombre: 'Chupito de Aguardiente Cuántico',
      icono: '🧪',
      precio: 70,
      alcohol: 52,
      curaResaca: 0,
      vida: -5,
      texto: 'Receta secreta de Don García. Pega un viaje que dobla el espacio-tiempo.',
    },
    {
      id: 'cafe',
      nombre: 'Café Solo + Ibuprofeno',
      icono: '☕',
      precio: 30,
      alcohol: -25,
      curaResaca: 60,
      vida: 20,
      texto: 'Te devuelve el alma al cuerpo y te quita media resaca de golpe.',
    },
    {
      id: 'bocata',
      nombre: 'Bocadillo de Torreznos con Agua',
      icono: '🥖',
      precio: 50,
      alcohol: -45,
      curaResaca: 100,
      vida: 40,
      texto: 'Mano de santo: resaca a 0% y estómago blindado.',
    },
  ];

  const PUNTOS_DESMAYO = [
    {
      nombre: 'las almenas del Castillo de Oropesa',
      coords: { x: -22, y: 1, z: -88 },
      nota: 'No recuerdas cómo subiste hasta aquí, pero tienes un zapato menos.',
    },
    {
      nombre: 'el centro de las pistas de fútbol sala',
      coords: { x: 917, y: 1, z: -421 },
      nota: 'Te quedaste dormido abrazado a un poste tras intentar tirar un penalti a las 5 AM.',
    },
    {
      nombre: 'un banco al final de la Calle Ferial',
      coords: { x: 260, y: 1, z: -140 },
      nota: 'Un par de vecinos de La Charo ya han difundido la foto por el grupo del pueblo.',
    },
    {
      nombre: 'un olivar camino de Lagartera',
      coords: { x: -240, y: 1, z: 30 },
      nota: 'A lo lejos aún retumban los subgraves de DJ Apocalipsis.',
    },
    {
      nombre: 'la puerta de la Peña El Jaleo',
      coords: { x: 112, y: 1, z: -22 },
      nota: 'Te dejaron una manta y un vaso de agua. Buena gente.',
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
    mitadLargoZ: 17, // Portería Norte en cz - 17, Portería Sur en cz + 17
    mitadAnchoX: 11, // Bandas en cx ± 11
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
      alcohol: 0, // 0..100
      resaca: 0, // 0..100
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
      const raw = localStorage.getItem(STORAGE_KEY);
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
  // 5. MÓDULO DE BORRACHERAS, RESACA Y DESMAYOS
  // ==========================================================================
  const Borrachera = {
    enDesmayo: false,

    beber(bebidaId, nombreLocal = 'la barra') {
      if (this.enDesmayo) return;
      const beb = BEBIDAS.find((b) => b.id === bebidaId);
      if (!beb) return;

      if (!Bridge.modificarDinero(-beb.precio, `${beb.icono} ${beb.nombre} en ${nombreLocal}`)) {
        return;
      }

      AudioFX.trago();

      if (beb.alcohol > 0) {
        state.copasBebidas += 1;
      }
      state.alcohol = Math.max(0, Math.min(100, state.alcohol + beb.alcohol));
      if (beb.curaResaca > 0) {
        state.resaca = Math.max(0, state.resaca - beb.curaResaca);
      }
      if (beb.vida !== 0) {
        Bridge.curarJugador(beb.vida);
      }

      saveState();
      UI.toast(`${beb.icono} ${beb.texto}`, 'info');
      UI.actualizarHUD();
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
        <div class="oo-bo-title">😵 ¡TE HAS DESMAYADO!</div>
        <div class="oo-bo-sub">Te pasaste con las copas en <b>${nombreLocal}</b>...</div>
        <div class="oo-bo-small">Horas después...</div>
      `;
      overlay.classList.add('active');

      setTimeout(() => {
        Bridge.teletransportarJugador(destino.coords.x, destino.coords.y, destino.coords.z);
        state.alcohol = 18;
        state.resaca = 95;
        saveState();

        overlay.innerHTML = `
          <div class="oo-bo-title">🌅 Despiertas con una resaca monumental</div>
          <div class="oo-bo-sub">Apareces en <b>${destino.nombre}</b>.</div>
          <div class="oo-bo-small">${destino.nota}</div>
        `;
        UI.actualizarHUD();
        UI.renderModal();
      }, 2400);

      setTimeout(() => {
        overlay.classList.remove('active');
        this.enDesmayo = false;
        UI.toast('🤕 Resaca activa: tómate un Café o Bocadillo de Torreznos en cualquier bar [O].', 'info');
      }, 5400);
    },

    tick(dt, tSec) {
      // Metabolizar alcohol poco a poco y convertir exceso en ligera resaca
      let cambio = false;
      if (state.alcohol > 0 && !this.enDesmayo) {
        const bajada = dt * 0.45; // ~3.5 min de 100 a 0
        const previo = state.alcohol;
        state.alcohol = Math.max(0, state.alcohol - bajada);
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

      if (alc < 0.08 && res < 0.08) {
        fx.style.opacity = '0';
        fx.style.backdropFilter = 'none';
        const canvas = document.querySelector('canvas');
        if (canvas && canvas.dataset.ooTouched) {
          canvas.style.transform = '';
          delete canvas.dataset.ooTouched;
        }
        return;
      }

      // Overlay de borrachera / resaca
      const blurPx = (alc * 3.2 + res * 1.1).toFixed(2);
      const hueDeg = Math.round(Math.sin(tSec * 1.4) * alc * 28);
      const sat = (1 + alc * 0.45 - res * 0.5).toFixed(2);
      const vignetteAlpha = Math.min(0.65, alc * 0.45 + res * 0.35).toFixed(2);

      fx.style.opacity = '1';
      fx.style.backdropFilter = `blur(${blurPx}px) saturate(${sat}) hue-rotate(${hueDeg}deg)`;
      fx.style.background =
        res > alc
          ? `radial-gradient(circle, rgba(255,255,230,${(res * 0.14).toFixed(2)}) 40%, rgba(15,15,20,${vignetteAlpha}) 100%)`
          : `radial-gradient(circle, rgba(250,204,21,0) 45%, rgba(88,28,135,${vignetteAlpha}) 100%)`;

      // Ligero balanceo del canvas solo cuando vas muy bebido (>30%)
      const canvas = document.querySelector('canvas');
      if (canvas) {
        if (alc > 0.3) {
          const intensidad = (alc - 0.3) / 0.7;
          const rot = Math.sin(tSec * 1.8) * intensidad * 2.2;
          const scale = 1 + intensidad * 0.035;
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
  // 6. MÓDULO DE TRAGAPERRAS DE OROPESA
  // ==========================================================================
  const Tragaperras = {
    girando: false,
    rodillos: [SLOT_SIMBOLOS[0], SLOT_SIMBOLOS[1], SLOT_SIMBOLOS[2]],
    ultimoMensaje: 'Elige tu apuesta y tira de la palanca.',

    elegirSimboloAleatorio() {
      const totalPeso = SLOT_SIMBOLOS.reduce((a, s) => a + s.peso, 0);
      let r = Math.random() * totalPeso;
      for (const s of SLOT_SIMBOLOS) {
        r -= s.peso;
        if (r <= 0) return s;
      }
      return SLOT_SIMBOLOS[SLOT_SIMBOLOS.length - 1];
    },

    setApuesta(valor) {
      if (this.girando) return;
      state.apuestaSlot = valor;
      saveState();
      UI.renderModal();
    },

    girar() {
      if (this.girando) return;
      const apuesta = state.apuestaSlot;

      if (!Bridge.modificarDinero(-apuesta, '')) {
        return;
      }

      this.girando = true;
      state.slotTiradas += 1;
      state.slotApostadoTotal += apuesta;
      state.boteTragaperras += Math.max(5, Math.round(apuesta * 0.25));
      this.ultimoMensaje = '🎰 Girando rodillos... ¡Mucha suerte!';
      saveState();
      UI.renderModal();

      const finales = [
        this.elegirSimboloAleatorio(),
        this.elegirSimboloAleatorio(),
        this.elegirSimboloAleatorio(),
      ];

      // Animación visual escalonada de los 3 rodillos
      const parado = [false, false, false];
      const animTimer = setInterval(() => {
        AudioFX.slotTick();
        for (let i = 0; i < 3; i++) {
          if (!parado[i]) {
            this.rodillos[i] = SLOT_SIMBOLOS[Math.floor(Math.random() * SLOT_SIMBOLOS.length)];
          }
        }
        UI.actualizarRodillosDOM();
      }, 75);

      [550, 950, 1400].forEach((ms, idx) => {
        setTimeout(() => {
          parado[idx] = true;
          this.rodillos[idx] = finales[idx];
          AudioFX.slotStop(idx);
          UI.actualizarRodillosDOM();

          if (idx === 2) {
            clearInterval(animTimer);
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
          this.ultimoMensaje = `🔥 ¡¡¡JACKPOT DEL TORREZNO DE ORO!!! Ganas ${premio.toLocaleString('es-ES')} €`;
        } else if (a.mult3 > 0) {
          premio = Math.round(apuesta * a.mult3);
          this.ultimoMensaje = `🎉 ¡TRÍO DE ${a.nombre.toUpperCase()}! +${premio.toLocaleString('es-ES')} €`;
        } else {
          this.ultimoMensaje = '💀 Triple Resaca... La máquina se ríe de ti.';
        }
      } else {
        // Comprobar parejas válidas
        const pareja =
          a.id === b.id ? a : b.id === c.id ? b : a.id === c.id ? a : null;
        if (pareja && pareja.mult2 > 0) {
          premio = Math.round(apuesta * pareja.mult2);
          this.ultimoMensaje = `✨ Pareja de ${pareja.nombre}: +${premio.toLocaleString('es-ES')} €`;
        } else {
          this.ultimoMensaje = 'Sin premio esta vez. ¡El bote sigue subiendo!';
        }
      }

      if (premio > 0) {
        state.slotGanadoTotal += premio;
        AudioFX.slotWin(esJackpot);
        Bridge.modificarDinero(
          premio,
          esJackpot ? 'JACKPOT Tragaperras Oropesa' : 'Premio Tragaperras'
        );
      }

      saveState();
      UI.actualizarHUD();
      UI.renderModal();
    },
  };

  // ==========================================================================
  // 7. MÓDULO DE PACHANGAS DE FÚTBOL SALA (917, -421)
  // ==========================================================================
  const Pachanga = {
    grupoCampo: null,
    mallaBalon: null,
    mallaPortero: null,
    inicializado3D: false,

    // Física del balón
    ball: {
      x: PISTA_FUTBOL.cx,
      y: 0.45,
      z: PISTA_FUTBOL.cz,
      vx: 0,
      vy: 0,
      vz: 0,
      radio: 0.45,
    },

    // Estado del partido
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

      // Líneas del campo (rectángulo + línea central + círculo central)
      const lineMat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
      const addLine = (w, l, x, z) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, l), lineMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.14, z);
        root.add(m);
      };
      addLine(mitadAnchoX * 2, 0.25, cx, cz); // Línea central
      addLine(mitadAnchoX * 2, 0.25, cx, cz - mitadLargoZ); // Fondo norte
      addLine(mitadAnchoX * 2, 0.25, cx, cz + mitadLargoZ); // Fondo sur
      addLine(0.25, mitadLargoZ * 2, cx - mitadAnchoX, cz); // Banda oeste
      addLine(0.25, mitadLargoZ * 2, cx + mitadAnchoX, cz); // Banda este

      const circ = new T.Mesh(new T.RingGeometry(2.8, 3.05, 32), lineMat);
      circ.rotation.x = -Math.PI / 2;
      circ.position.set(cx, 0.14, cz);
      root.add(circ);

      // Función para construir porterías 3D
      const crearPorteria = (zPos, colorRed) => {
        const g = new T.Group();
        const postMat = new T.MeshBasicMaterial({ color: 0xf8fafc });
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

        const larguero = new T.Mesh(
          new T.CylinderGeometry(0.11, 0.11, anchoPorteria + 0.22, 10),
          postMat
        );
        larguero.rotation.z = Math.PI / 2;
        larguero.position.set(0, altoPorteria, 0);

        const prof = zPos < cz ? -1.8 : 1.8;
        const redFondo = new T.Mesh(new T.PlaneGeometry(anchoPorteria, altoPorteria), netMat);
        redFondo.position.set(0, altoPorteria / 2, prof);

        g.add(izq, der, larguero, redFondo);
        g.position.set(cx, 0, zPos);
        root.add(g);
      };

      crearPorteria(cz - mitadLargoZ, 0xef4444); // Portería rival (Norte)
      crearPorteria(cz + mitadLargoZ, 0x3b82f6); // Portería Oropesa (Sur)

      // Balón físico 3D
      const balonGeo = new T.IcosahedronGeometry(this.ball.radio, 1);
      const balonMat = new T.MeshBasicMaterial({ color: 0xffffff, wireframe: false });
      const balon = new T.Mesh(balonGeo, balonMat);
      const parche = new T.Mesh(
        new T.IcosahedronGeometry(this.ball.radio + 0.015, 0),
        new T.MeshBasicMaterial({ color: 0x0f172a, wireframe: true })
      );
      balon.add(parche);
      balon.position.set(this.ball.x, this.ball.y, this.ball.z);
      root.add(balon);
      this.mallaBalon = balon;

      // Portero IA rival en portería norte (visible durante partido oficial)
      const portero = new T.Group();
      const cuerpo = new T.Mesh(
        new T.CylinderGeometry(0.45, 0.55, 1.5, 10),
        new T.MeshBasicMaterial({ color: 0xef4444 })
      );
      cuerpo.position.y = 0.85;
      const cabeza = new T.Mesh(
        new T.SphereGeometry(0.32, 10, 10),
        new T.MeshBasicMaterial({ color: 0xfde68a })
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
      if (this.mallaBalon) {
        this.mallaBalon.position.set(this.ball.x, this.ball.y, this.ball.z);
      }
      this.emitirRed();
    },

    irAPistas() {
      Bridge.teletransportarJugador(PISTA_FUTBOL.cx, 1, PISTA_FUTBOL.cz + 6);
      this.resetBalon();
      UI.toast('⚽ Teletransportado a las pistas de fútbol sala (917, -421). Pulsa [F] para chutar.', 'info');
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
      UI.toast(
        `⚽ ¡Empieza la pachanga! Marca en la portería NORTE (roja). Premio: +${PISTA_FUTBOL.premioVictoria} €`,
        'ok'
      );
      UI.actualizarHUD();
      UI.toggleModal(false);
    },

    terminarPartido(motivo = '') {
      this.modoPartido = false;
      if (this.mallaPortero) this.mallaPortero.visible = false;
      AudioFX.silbato();

      if (this.golesOropesa > this.golesRival) {
        state.pachangasGanadas += 1;
        saveState();
        Bridge.modificarDinero(
          PISTA_FUTBOL.premioVictoria,
          `Victoria en la pachanga (${this.golesOropesa}-${this.golesRival})`
        );
        UI.toast(
          `🏆 ¡VICTORIA DE OROPESA (${this.golesOropesa}-${this.golesRival})! ${motivo}`,
          'ok'
        );
      } else if (this.golesOropesa === this.golesRival) {
        Bridge.modificarDinero(400, `Empate en la pachanga (${this.golesOropesa}-${this.golesRival})`);
        UI.toast(`🤝 Empate (${this.golesOropesa}-${this.golesRival}). Te llevas 400 € de bote.`, 'info');
      } else {
        UI.toast(`😅 Derrota (${this.golesOropesa}-${this.golesRival}). ¡Pide revancha!`, 'err');
      }

      UI.actualizarHUD();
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

      if (dist > 4.2) {
        UI.toast('⚽ Acércate más al balón para chutar.', 'info');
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

      // Un pelín de caos en la puntería si vas borracho
      const desvio = (state.alcohol / 100) * 0.28 * (Math.random() - 0.5);
      const cos = Math.cos(desvio);
      const sin = Math.sin(desvio);
      const fx = dirX * cos - dirZ * sin;
      const fz = dirX * sin + dirZ * cos;

      this.ball.vx = fx * potencia;
      this.ball.vz = fz * potencia;
      this.ball.vy = 5.2 + Math.random() * 2.2;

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
        UI.toast(`⚽ ¡¡¡GOLAZO DE OROPESA!!! (${this.golesOropesa} - ${this.golesRival})`, 'ok');
      } else {
        this.golesRival += 1;
        UI.toast(`😬 Gol en contra (${this.golesOropesa} - ${this.golesRival})`, 'err');
      }

      UI.actualizarHUD();

      setTimeout(() => {
        this.resetBalon();
        this.enCelebracionGol = false;
        if (this.modoPartido) {
          if (this.golesOropesa >= PISTA_FUTBOL.golesVictoria) {
            this.terminarPartido('¡5 goles!');
          } else if (this.golesRival >= PISTA_FUTBOL.golesVictoria) {
            this.terminarPartido('El rival llegó a 5 goles.');
          }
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
      UI.actualizarHUD();
    },

    tick(dt) {
      this.ensure3D();
      const { cx, cz, mitadAnchoX, mitadLargoZ, anchoPorteria, altoPorteria } = PISTA_FUTBOL;

      // Temporizador de partido oficial
      if (this.modoPartido) {
        this.tiempoRestante = Math.max(0, this.tiempoRestante - dt);
        if (this.tiempoRestante <= 0) {
          this.terminarPartido('¡Final del tiempo reglamentario!');
        }
      }

      // Movimiento del portero IA
      if (this.modoPartido && this.mallaPortero) {
        const limite = anchoPorteria / 2 - 0.55;
        const objetivoX = Math.max(cx - limite, Math.min(cx + limite, this.ball.x));
        const velPortero = 3.2;
        if (Math.abs(objetivoX - this.porteroX) > 0.15) {
          this.porteroX += Math.sign(objetivoX - this.porteroX) * velPortero * dt;
        } else {
          this.porteroX += this.porteroDir * 1.8 * dt;
          if (this.porteroX > cx + limite) this.porteroDir = -1;
          if (this.porteroX < cx - limite) this.porteroDir = 1;
        }
        const pz = cz - mitadLargoZ + 1.4;
        this.mallaPortero.position.set(this.porteroX, 0, pz);

        // Parada del portero IA si el balón choca con él
        const dPort = Math.hypot(this.ball.x - this.porteroX, this.ball.z - pz);
        if (dPort < 1.15 && this.ball.y < 2.2) {
          this.ball.vz = Math.abs(this.ball.vz) * 0.9 + 9.5; // despeje hacia el sur
          this.ball.vx += (Math.random() - 0.5) * 6;
          this.ball.vy = 3.5;
          AudioFX.patada();
          UI.toast('🧤 ¡Parada del portero rival!', 'info');
        }
      }

      // Interacción jugador <-> balón (conducción suave)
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

      // Física del balón (gravedad, bote y rozamiento)
      const b = this.ball;
      b.vy -= 19.5 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;

      if (b.y <= b.radio) {
        b.y = b.radio;
        if (Math.abs(b.vy) > 1.4) {
          b.vy = -b.vy * 0.58;
        } else {
          b.vy = 0;
        }
        const fric = Math.pow(0.24, dt);
        b.vx *= fric;
        b.vz *= fric;
      } else {
        const air = Math.pow(0.88, dt);
        b.vx *= air;
        b.vz *= air;
      }

      // Detección de gol y rebote en paredes de la pista
      const enAnchoPorteria = Math.abs(b.x - cx) <= anchoPorteria / 2 - 0.25 && b.y <= altoPorteria;

      if (!this.enCelebracionGol) {
        if (b.z < cz - mitadLargoZ && enAnchoPorteria) {
          this.registrarGol(true);
        } else if (b.z > cz + mitadLargoZ && enAnchoPorteria) {
          this.registrarGol(false);
        }
      }

      // Rebotes en bandas y fondos
      if (b.x < cx - mitadAnchoX + b.radio) {
        b.x = cx - mitadAnchoX + b.radio;
        b.vx = Math.abs(b.vx) * 0.72;
      } else if (b.x > cx + mitadAnchoX - b.radio) {
        b.x = cx + mitadAnchoX - b.radio;
        b.vx = -Math.abs(b.vx) * 0.72;
      }

      if (!enAnchoPorteria || this.enCelebracionGol) {
        if (b.z < cz - mitadLargoZ + b.radio) {
          b.z = cz - mitadLargoZ + b.radio;
          b.vz = Math.abs(b.vz) * 0.72;
        } else if (b.z > cz + mitadLargoZ - b.radio) {
          b.z = cz + mitadLargoZ - b.radio;
          b.vz = -Math.abs(b.vz) * 0.72;
        }
      }

      // Actualizar malla 3D del balón y rotación realista
      if (this.mallaBalon) {
        this.mallaBalon.position.set(b.x, b.y, b.z);
        this.mallaBalon.rotation.x += b.vz * dt * 1.4;
        this.mallaBalon.rotation.z -= b.vx * dt * 1.4;
      }

      // Mostrar barra flotante de pachanga si el jugador está cerca de las pistas
      if (pos) {
        const distPista = Math.hypot(pos.x - cx, pos.z - cz);
        UI.actualizarBarraPachanga(distPista < 38 || this.modoPartido);
      }
    },
  };

  // ==========================================================================
  // 8. MARCADORES 3D DE LOCALES Y MÁQUINAS TRAGAPERRAS
  // ==========================================================================
  const Locales3D = {
    creados: false,
    grupo: null,

    ensure() {
      if (this.creados) return;
      const T = Bridge.getTHREE();
      const scene = Bridge.getScene();
      if (!T || !scene || typeof scene.add !== 'function') return;

      const root = new T.Group();
      root.name = 'OcioOropesa_Locales';

      for (const loc of LOCALES) {
        const g = new T.Group();
        g.position.set(loc.coords.x, 0, loc.coords.z);

        // Anillo de entrada al local
        const ring = new T.Mesh(
          new T.RingGeometry(2.0, 2.7, 28),
          new T.MeshBasicMaterial({
            color: loc.color,
            side: T.DoubleSide,
            transparent: true,
            opacity: 0.8,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.2;
        g.add(ring);

        // Máquina tragaperras 3D estilizada junto al marcador
        if (loc.tieneTragaperras) {
          const cab = new T.Mesh(
            new T.BoxGeometry(0.95, 1.85, 0.7),
            new T.MeshBasicMaterial({ color: 0x7c2d12 })
          );
          cab.position.set(1.8, 0.92, 0);
          const screen = new T.Mesh(
            new T.PlaneGeometry(0.72, 0.52),
            new T.MeshBasicMaterial({ color: 0xfacc15 })
          );
          screen.position.set(1.8, 1.25, 0.36);
          g.add(cab, screen);
        }

        root.add(g);
      }

      scene.add(root);
      this.grupo = root;
      this.creados = true;
    },

    getLocalCercano() {
      const pos = Bridge.getPlayerPos();
      if (!pos) return null;
      for (const loc of LOCALES) {
        if (Math.hypot(pos.x - loc.coords.x, pos.z - loc.coords.z) <= 8.5) {
          return loc;
        }
      }
      return null;
    },
  };

  // ==========================================================================
  // 9. INTERFAZ HUD Y PANEL DE OCIO (TECLA O)
  // ==========================================================================
  const UI = {
    elBtnOcio: null,
    elPrompt: null,
    elPachangaBar: null,
    elModal: null,
    elToasts: null,
    elDrunkFX: null,
    elBlackout: null,
    tab: 'bares',
    localCercano: null,

    init() {
      this.inyectarEstilos();
      this.crearDOM();
      this.actualizarHUD();

      window.addEventListener('keydown', (e) => {
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        const k = e.key.toLowerCase();
        if (k === 'o') {
          this.toggleModal();
        } else if (k === 'f') {
          Pachanga.chutar();
        } else if (k === 'r') {
          const pos = Bridge.getPlayerPos();
          if (pos && Math.hypot(pos.x - PISTA_FUTBOL.cx, pos.z - PISTA_FUTBOL.cz) < 42) {
            Pachanga.resetBalon();
            UI.toast('⚽ Balón colocado en el centro de la pista.', 'info');
          }
        } else if (k === 'e' && this.localCercano) {
          this.tab = 'bares';
          this.toggleModal(true);
        }
      });
    },

    inyectarEstilos() {
      const s = document.createElement('style');
      s.id = 'osl-ocio-styles';
      s.textContent = `
        #oo-drunk-fx {
          position: fixed; inset: 0; z-index: 9100; pointer-events: none;
          opacity: 0; transition: opacity 0.35s ease;
        }
        #oo-blackout {
          position: fixed; inset: 0; z-index: 9990; background: #020617;
          color: #f8fafc; display: flex; flex-direction: column;
          align-items: center; justify-content: center; text-align: center;
          padding: 24px; font-family: 'Segoe UI', system-ui, sans-serif;
          opacity: 0; pointer-events: none; transition: opacity 0.8s ease;
        }
        #oo-blackout.active { opacity: 1; pointer-events: all; }
        .oo-bo-title { font-size: 32px; font-weight: 900; color: #facc15; margin-bottom: 10px; }
        .oo-bo-sub { font-size: 18px; color: #e2e8f0; }
        .oo-bo-small { font-size: 14px; color: #94a3b8; margin-top: 12px; max-width: 520px; }

        #oo-hud-pill {
          position: fixed; bottom: 16px; right: 16px; z-index: 9510;
          display: flex; align-items: center; gap: 10px;
          background: rgba(15, 23, 42, 0.9); color: #f8fafc;
          border: 1px solid rgba(236, 72, 153, 0.65); border-radius: 999px;
          padding: 8px 14px; font-family: 'Segoe UI', system-ui, sans-serif;
          box-shadow: 0 8px 24px rgba(0,0,0,0.45); backdrop-filter: blur(8px);
          cursor: pointer; font-size: 12px; font-weight: 700;
        }
        #oo-hud-pill:hover { border-color: #facc15; }
        .oo-meter { display: inline-flex; align-items: center; gap: 4px; }

        #oo-prompt {
          position: fixed; bottom: 72px; left: 50%; transform: translateX(-50%);
          z-index: 9520; background: rgba(15,23,42,0.92); color: #facc15;
          border: 1px solid #facc15; border-radius: 10px; padding: 8px 16px;
          font-family: 'Segoe UI', system-ui, sans-serif; font-size: 13px; font-weight: 800;
          display: none; cursor: pointer;
        }

        #oo-pachanga-bar {
          position: fixed; top: 14px; left: 50%; transform: translateX(-50%);
          z-index: 9530; background: rgba(15, 23, 42, 0.92); color: #f8fafc;
          border: 1px solid #10b981; border-radius: 12px; padding: 8px 16px;
          font-family: 'Segoe UI', system-ui, sans-serif; font-size: 13px;
          display: none; align-items: center; gap: 14px;
          box-shadow: 0 8px 25px rgba(0,0,0,0.5);
        }
        .oo-pb-score { font-size: 16px; font-weight: 900; color: #34d399; }
        .oo-mini-btn {
          background: #10b981; color: #052e16; border: none; border-radius: 6px;
          padding: 4px 10px; font-size: 12px; font-weight: 800; cursor: pointer;
        }

        #oo-toasts {
          position: fixed; bottom: 68px; right: 16px; z-index: 9710;
          display: flex; flex-direction: column-reverse; gap: 7px; pointer-events: none;
        }
        .oo-toast {
          background: rgba(15, 23, 42, 0.95); color: #f8fafc;
          border-left: 4px solid #38bdf8; border-radius: 8px;
          padding: 8px 12px; font-size: 13px; font-weight: 700;
          font-family: 'Segoe UI', system-ui, sans-serif;
          box-shadow: 0 6px 18px rgba(0,0,0,0.45);
        }
        .oo-toast.ok { border-left-color: #22c55e; }
        .oo-toast.err { border-left-color: #ef4444; }

        #oo-modal {
          position: fixed; inset: 0; z-index: 9910;
          background: rgba(2, 6, 23, 0.8); backdrop-filter: blur(6px);
          display: none; align-items: center; justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
        }
        #oo-modal.open { display: flex; }
        .oo-box {
          width: 780px; max-width: 94vw; max-height: 88vh; overflow-y: auto;
          background: #0f172a; color: #f8fafc; border: 1px solid rgba(236,72,153,0.55);
          border-radius: 16px; padding: 20px; box-shadow: 0 25px 60px rgba(0,0,0,0.75);
        }
        .oo-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px; }
        .oo-top h2 { margin: 0; font-size: 19px; color: #f472b6; }
        .oo-tabs { display: flex; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; }
        .oo-tab {
          background: #1e293b; color: #cbd5e1; border: 1px solid #334155;
          border-radius: 8px; padding: 7px 14px; font-weight: 700; cursor: pointer;
        }
        .oo-tab.active { background: #ec4899; color: #fff; border-color: #ec4899; }
        .oo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
        .oo-card {
          background: #1e293b; border: 1px solid #334155; border-radius: 10px;
          padding: 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
        }
        .oo-btn {
          background: #facc15; color: #0f172a; border: none; border-radius: 8px;
          padding: 8px 14px; font-weight: 800; cursor: pointer; font-size: 13px;
        }
        .oo-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .oo-btn.sec { background: #334155; color: #f8fafc; }
        .oo-btn.pink { background: #ec4899; color: #fff; }
        .oo-btn.green { background: #10b981; color: #052e16; }

        .oo-slot-machine {
          background: linear-gradient(180deg, #3b0764, #1e1b4b);
          border: 3px solid #facc15; border-radius: 16px; padding: 18px;
          text-align: center; box-shadow: inset 0 0 25px rgba(250,204,21,0.2);
        }
        .oo-reels {
          display: flex; justify-content: center; gap: 14px; margin: 16px 0;
        }
        .oo-reel {
          width: 96px; height: 96px; background: #0f172a;
          border: 2px solid #facc15; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          font-size: 48px; box-shadow: inset 0 0 14px rgba(0,0,0,0.85);
        }
        .oo-bar-bg {
          width: 100%; height: 10px; background: #334155; border-radius: 999px; overflow: hidden;
        }
        .oo-bar-fill { height: 100%; transition: width 0.25s ease; }
      `;
      document.head.appendChild(s);
    },

    crearDOM() {
      this.elDrunkFX = document.createElement('div');
      this.elDrunkFX.id = 'oo-drunk-fx';
      document.body.appendChild(this.elDrunkFX);

      this.elBlackout = document.createElement('div');
      this.elBlackout.id = 'oo-blackout';
      document.body.appendChild(this.elBlackout);

      this.elBtnOcio = document.createElement('div');
      this.elBtnOcio.id = 'oo-hud-pill';
      this.elBtnOcio.onclick = () => this.toggleModal();
      document.body.appendChild(this.elBtnOcio);

      this.elPrompt = document.createElement('div');
      this.elPrompt.id = 'oo-prompt';
      this.elPrompt.onclick = () => {
        this.tab = 'bares';
        this.toggleModal(true);
      };
      document.body.appendChild(this.elPrompt);

      this.elPachangaBar = document.createElement('div');
      this.elPachangaBar.id = 'oo-pachanga-bar';
      document.body.appendChild(this.elPachangaBar);

      this.elToasts = document.createElement('div');
      this.elToasts.id = 'oo-toasts';
      document.body.appendChild(this.elToasts);

      this.elModal = document.createElement('div');
      this.elModal.id = 'oo-modal';
      this.elModal.addEventListener('click', (e) => {
        if (e.target === this.elModal) this.toggleModal(false);
      });
      document.body.appendChild(this.elModal);
    },

    toast(texto, tipo = 'info') {
      if (!this.elToasts) return;
      const el = document.createElement('div');
      el.className = `oo-toast ${tipo}`;
      el.textContent = texto;
      this.elToasts.appendChild(el);
      setTimeout(() => el.remove(), 4200);
    },

    actualizarHUD() {
      if (!this.elBtnOcio) return;
      const alc = Math.round(state.alcohol);
      const res = Math.round(state.resaca);
      this.elBtnOcio.innerHTML = `
        <span>🎉 Ocio [O]</span>
        <span class="oo-meter" style="color:${alc >= 75 ? '#ef4444' : '#facc15'};">🍺 ${alc}%</span>
        ${res > 5 ? `<span class="oo-meter" style="color:#c084fc;">🤕 ${res}%</span>` : ''}
        <span class="oo-meter" style="color:#34d399;">🎰 ${state.boteTragaperras}€</span>
      `;
    },

    actualizarBarraPachanga(visible) {
      if (!this.elPachangaBar) return;
      if (!visible) {
        this.elPachangaBar.style.display = 'none';
        return;
      }
      this.elPachangaBar.style.display = 'flex';
      const mins = Math.floor(Pachanga.tiempoRestante / 60);
      const segs = Math.floor(Pachanga.tiempoRestante % 60)
        .toString()
        .padStart(2, '0');

      this.elPachangaBar.innerHTML = `
        <span>⚽ <b>Pachanga (917, -421)</b></span>
        <span class="oo-pb-score">Oropesa ${Pachanga.golesOropesa} - ${Pachanga.golesRival} Rival</span>
        ${
          Pachanga.modoPartido
            ? `<span style="color:#facc15;font-weight:800;">⏱ ${mins}:${segs}</span>`
            : `<button class="oo-mini-btn" id="oo-pb-start">▶ Partido (+${PISTA_FUTBOL.premioVictoria}€)</button>`
        }
        <button class="oo-mini-btn" id="oo-pb-kick" style="background:#38bdf8;color:#082f49;">Chutar [F]</button>
      `;

      const bStart = this.elPachangaBar.querySelector('#oo-pb-start');
      if (bStart) bStart.onclick = () => Pachanga.iniciarPartido();
      const bKick = this.elPachangaBar.querySelector('#oo-pb-kick');
      if (bKick) bKick.onclick = () => Pachanga.chutar();
    },

    actualizarPromptLocal(loc) {
      this.localCercano = loc;
      if (!this.elPrompt) return;
      if (!loc) {
        this.elPrompt.style.display = 'none';
      } else {
        this.elPrompt.style.display = 'block';
        this.elPrompt.textContent = `${loc.icono} Estás en ${loc.nombre} — Pulsa [E] para barra y tragaperras`;
      }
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
      const localNombre = this.localCercano ? this.localCercano.nombre : 'El Medievo / Peña El Jaleo';
      let body = '';

      if (this.tab === 'bares') {
        const alc = Math.round(state.alcohol);
        const res = Math.round(state.resaca);
        body = `
          <div class="oo-card" style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;font-size:13px;">
              <span>🍺 Alcohol: <b style="color:${alc >= 75 ? '#ef4444' : '#facc15'};">${alc}%</b> (100% = Desmayo aleatorio)</span>
              <span>🤕 Resaca: <b style="color:#c084fc;">${res}%</b></span>
              <span>😵 Desmayos: <b>${state.desmayosTotales}</b></span>
            </div>
            <div class="oo-bar-bg"><div class="oo-bar-fill" style="width:${alc}%;background:linear-gradient(90deg,#22c55e,#facc15,#ef4444);"></div></div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            ${LOCALES.map(
              (l) => `
                <button class="oo-btn sec oo-tp-local" data-x="${l.coords.x}" data-z="${l.coords.z}" data-n="${l.nombre}">
                  ${l.icono} Ir a ${l.nombre}
                </button>
              `
            ).join('')}
          </div>

          <div class="oo-grid">
            ${BEBIDAS.map(
              (b) => `
                <div class="oo-card">
                  <div>
                    <div style="font-size:15px;font-weight:800;">${b.icono} ${b.nombre}</div>
                    <div style="font-size:12px;color:#94a3b8;margin-top:4px;">${b.texto}</div>
                    <div style="font-size:11px;color:#38bdf8;margin-top:6px;">
                      ${b.alcohol > 0 ? `+${b.alcohol}% alcohol` : `${b.alcohol}% alcohol`}
                      ${b.curaResaca > 0 ? ` · -${b.curaResaca}% resaca` : ''}
                      ${b.vida ? ` · ${b.vida > 0 ? '+' : ''}${b.vida} vida` : ''}
                    </div>
                  </div>
                  <button class="oo-btn ${b.curaResaca > 0 ? 'green' : 'pink'} oo-drink-btn" data-id="${b.id}">
                    Pedir (${b.precio} €)
                  </button>
                </div>
              `
            ).join('')}
          </div>
        `;
      } else if (this.tab === 'tragaperras') {
        const apuestas = [10, 25, 50, 100, 250];
        body = `
          <div class="oo-slot-machine">
            <div style="font-size:13px;color:#fde047;font-weight:800;letter-spacing:1px;">
              🏆 BOTE PROGRESIVO (🥓🥓🥓): ${state.boteTragaperras.toLocaleString('es-ES')} €
            </div>
            <div class="oo-reels">
              <div class="oo-reel" id="oo-reel-0">${Tragaperras.rodillos[0].icono}</div>
              <div class="oo-reel" id="oo-reel-1">${Tragaperras.rodillos[1].icono}</div>
              <div class="oo-reel" id="oo-reel-2">${Tragaperras.rodillos[2].icono}</div>
            </div>
            <div style="min-height:24px;font-size:14px;font-weight:700;color:#e2e8f0;margin-bottom:14px;">
              ${Tragaperras.ultimoMensaje}
            </div>
            <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
              ${apuestas
                .map(
                  (ap) => `
                  <button class="oo-btn ${state.apuestaSlot === ap ? '' : 'sec'} oo-bet-btn" data-ap="${ap}">
                    ${ap} €
                  </button>
                `
                )
                .join('')}
            </div>
            <button class="oo-btn green" id="oo-spin-btn" style="font-size:16px;padding:11px 28px;" ${
              Tragaperras.girando ? 'disabled' : ''
            }>
              🎰 TIRAR (${state.apuestaSlot} €)
            </button>
          </div>
          <div style="margin-top:12px;font-size:12px;color:#94a3b8;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span>Premios trío: 🥓 Bote/x25 · 👑 x14 · 🍺 x7 · 🎩 x5 · 💈 x4 · 🍋 x3 (parejas también pagan)</span>
            <span>Tiradas: <b>${state.slotTiradas}</b> · Ganado: <b style="color:#4ade80;">${state.slotGanadoTotal.toLocaleString('es-ES')} €</b></span>
          </div>
        `;
      } else {
        body = `
          <div class="oo-card" style="margin-bottom:12px;">
            <div style="font-size:16px;font-weight:800;color:#34d399;">⚽ Pistas de Fútbol Sala (917, -421)</div>
            <div style="font-size:13px;color:#cbd5e1;line-height:1.45;">
              Acércate al balón para conducirlo, pulsa <b>[F]</b> para chutar fuerte (si vas borracho el tiro se desvía) y <b>[R]</b> para sacar de centro.
              En <b>Partido Oficial</b> juegas 2 minutos (o a 5 goles) contra un portero rival en 3D con premio de <b>+${PISTA_FUTBOL.premioVictoria.toLocaleString('es-ES')} €</b>.
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;">
              <button class="oo-btn green" id="oo-fut-start">🏆 Empezar Partido Oficial (+${PISTA_FUTBOL.premioVictoria}€)</button>
              <button class="oo-btn sec" id="oo-fut-tp">📍 TP a las Pistas (917, -421)</button>
              <button class="oo-btn sec" id="oo-fut-reset">⚽ Resetear Balón</button>
            </div>
          </div>
          <div class="oo-grid">
            <div class="oo-card">
              <div style="font-size:12px;color:#94a3b8;">Pachangas ganadas</div>
              <div style="font-size:24px;font-weight:900;color:#34d399;">${state.pachangasGanadas}</div>
            </div>
            <div class="oo-card">
              <div style="font-size:12px;color:#94a3b8;">Goles totales marcados</div>
              <div style="font-size:24px;font-weight:900;color:#facc15;">${state.golesTotales}</div>
            </div>
            <div class="oo-card">
              <div style="font-size:12px;color:#94a3b8;">Multijugador</div>
              <div style="font-size:12px;color:#cbd5e1;">Sincronización automática PeerJS (<code>window.conns</code>) + evento <code>osl:pachanga:send</code>.</div>
            </div>
          </div>
        `;
      }

      this.elModal.innerHTML = `
        <div class="oo-box">
          <div class="oo-top">
            <h2>🎉 Ocio de Oropesa — Saldo: <span style="color:#4ade80;">${Math.floor(saldo).toLocaleString('es-ES')} €</span></h2>
            <button class="oo-btn sec" id="oo-close">Cerrar [O]</button>
          </div>
          <div class="oo-tabs">
            <button class="oo-tab ${this.tab === 'bares' ? 'active' : ''}" data-tab="bares">🍺 Bares & Borracheras</button>
            <button class="oo-tab ${this.tab === 'tragaperras' ? 'active' : ''}" data-tab="tragaperras">🎰 Tragaperras</button>
            <button class="oo-tab ${this.tab === 'pachanga' ? 'active' : ''}" data-tab="pachanga">⚽ Pachanga Fútbol Sala</button>
          </div>
          <div>${body}</div>
        </div>
      `;

      this.elModal.querySelector('#oo-close').onclick = () => this.toggleModal(false);
      this.elModal.querySelectorAll('.oo-tab').forEach((b) => {
        b.onclick = () => {
          this.tab = b.dataset.tab;
          this.renderModal();
        };
      });

      this.elModal.querySelectorAll('.oo-drink-btn').forEach((b) => {
        b.onclick = () => Borrachera.beber(b.dataset.id, localNombre);
      });

      this.elModal.querySelectorAll('.oo-tp-local').forEach((b) => {
        b.onclick = () => {
          Bridge.teletransportarJugador(Number(b.dataset.x), 1, Number(b.dataset.z) + 3);
          UI.toast(`📍 Has llegado a ${b.dataset.n}.`, 'info');
          this.toggleModal(false);
        };
      });

      this.elModal.querySelectorAll('.oo-bet-btn').forEach((b) => {
        b.onclick = () => Tragaperras.setApuesta(Number(b.dataset.ap));
      });

      const spinBtn = this.elModal.querySelector('#oo-spin-btn');
      if (spinBtn) spinBtn.onclick = () => Tragaperras.girar();

      const futStart = this.elModal.querySelector('#oo-fut-start');
      if (futStart) futStart.onclick = () => Pachanga.iniciarPartido();

      const futTp = this.elModal.querySelector('#oo-fut-tp');
      if (futTp) futTp.onclick = () => Pachanga.irAPistas();

      const futReset = this.elModal.querySelector('#oo-fut-reset');
      if (futReset) {
        futReset.onclick = () => {
          Pachanga.resetBalon();
          UI.toast('⚽ Balón en el punto de saque.', 'info');
        };
      }
    },
  };

  // ==========================================================================
  // 10. BUCLE PRINCIPAL Y API PÚBLICA
  // ==========================================================================
  let lastTime = performance.now();

  function loop() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    Locales3D.ensure();
    Borrachera.tick(dt, now * 0.001);
    Pachanga.tick(dt);
    UI.actualizarPromptLocal(Locales3D.getLocalCercano());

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
    abrirMenu: (tab = 'bares') => {
      UI.tab = tab;
      UI.toggleModal(true);
    },
    beber: (id) => Borrachera.beber(id),
    forzarDesmayo: () => Borrachera.dispararDesmayo('la fiesta'),
    abrirTragaperras: () => {
      UI.tab = 'tragaperras';
      UI.toggleModal(true);
    },
    iniciarPachanga: () => Pachanga.iniciarPartido(),
    irAPistas: () => Pachanga.irAPistas(),
    chutar: () => Pachanga.chutar(),
    aplicarEstadoRemoto: (data) => Pachanga.aplicarEstadoRemoto(data),
    getEstado: () => ({ ...state }),
    LOCALES,
    BEBIDAS,
    PISTA_FUTBOL,
  };

  console.info(
    '[OcioOropesa v1.0] Cargado: Borracheras, Tragaperras y Pachanga. Pulsa [O] para abrir el menú.'
  );
})();
