/**
 * ============================================================================
 * OROPESA SIN LEY — MODO HISTORIA (v3.0)
 * "LA CRÓNICA DEL TORREZNO DE ORO"
 * ============================================================================
 * - Personajes modelados en 3D dentro del mundo:
 *     * Don García (boina, bigote, chaleco y bastón)
 *     * La Charo (rulos en el moño, delantal y prismáticos)
 *     * Matón de Lagartera (en las pistas del derbi)
 *     * DJ Apocalipsis, El Emperador del Subgrave (visor LED + Mega-Cabina 3D)
 * - No te da la misión "por la cara": simplemente te orienta hacia el personaje
 *   (flecha de brújula + marcador 3D) y al acercarte hablas con él para aceptarla.
 * - Táctil 100% arreglado para móvil (bindTap con stopPropagation en touchstart/touchend).
 * - 8 capítulos, dinero blindado, 4 propiedades con rentas, fanfarria y 14 coleccionables.
 * ============================================================================
 */
(function () {
  'use strict';

  if (window.__HISTORIA_TORREZNO_V3_LOADED__) return;
  window.__HISTORIA_TORREZNO_V3_LOADED__ = true;

  const STORAGE_KEY = 'osl_historia_torrezno_v3';

  // ==========================================================================
  // 1. UTILIDAD TÁCTIL BLINDADA PARA MÓVIL + PC
  // ==========================================================================
  function bindTap(el, handler) {
    if (!el) return;
    let sx = 0;
    let sy = 0;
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
          sx = e.touches[0].clientX;
          sy = e.touches[0].clientY;
        }
      },
      { passive: false }
    );

    el.addEventListener(
      'touchend',
      (e) => {
        e.stopPropagation();
        if (e.changedTouches && e.changedTouches[0]) {
          const dx = e.changedTouches[0].clientX - sx;
          const dy = e.changedTouches[0].clientY - sy;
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
  // 2. PUENTE CON EL MOTOR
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

    getPlayerYaw() {
      const p = this.getPlayer();
      if (!p) return 0;
      if (typeof p.yaw === 'number') return p.yaw;
      if (typeof p.rot === 'number') return p.rot;
      if (typeof p.ang === 'number') return p.ang;
      if (p.rotation && typeof p.rotation.y === 'number') return p.rotation.y;
      if (p.mesh && p.mesh.rotation && typeof p.mesh.rotation.y === 'number') return p.mesh.rotation.y;
      return 0;
    },

    getMoneyValue() {
      const p = this.getPlayer();
      if (p && typeof p.din === 'number') return p.din;
      const part = this.getPartida();
      if (part && typeof part.din === 'number') return part.din;
      if (p && typeof p.dinero === 'number') return p.dinero;
      return null;
    },

    entregarDinero(cantidad, motivo = 'Recompensa') {
      const monto = Math.round(Number(cantidad) || 0);
      if (monto <= 0) return false;

      const antes = this.getMoneyValue();
      try {
        if (typeof gana === 'function') gana(monto);
        else if (typeof window.gana === 'function') window.gana(monto);
      } catch (err) {
        console.warn('[HistoriaTorrezno] Error en gana():', err);
      }

      const despuesGana = this.getMoneyValue();
      const yaSumado =
        antes !== null &&
        despuesGana !== null &&
        Math.abs((despuesGana - antes) - monto) < 0.5;

      if (!yaSumado) {
        const p = this.getPlayer();
        const part = this.getPartida();
        let aplicado = false;

        if (p && typeof p.din === 'number') {
          p.din += monto;
          aplicado = true;
        } else if (p && typeof p.dinero === 'number') {
          p.dinero += monto;
          aplicado = true;
        }

        if (part && typeof part.din === 'number' && (!p || part !== p)) {
          if (!aplicado || (antes !== null && part.din === antes)) {
            part.din += monto;
            aplicado = true;
          }
        }

        if (!aplicado) {
          state.dineroPendiente = (state.dineroPendiente || 0) + monto;
          saveState();
          return false;
        }
      }

      this.refrescarHUDYGuardar();
      UI.toast(`+${monto.toLocaleString('es-ES')} € · ${motivo}`, 'ok');
      return true;
    },

    drenarDineroPendiente() {
      if (!state.dineroPendiente || state.dineroPendiente <= 0) return;
      if (this.getMoneyValue() === null) return;
      const pend = state.dineroPendiente;
      state.dineroPendiente = 0;
      saveState();
      this.entregarDinero(pend, 'Recompensa pendiente');
    },

    refrescarHUDYGuardar() {
      for (const fn of ['actualizaHUD', 'actualizarHUD', 'updateHUD', 'guarda', 'guardar', 'saveGame']) {
        try {
          if (typeof window[fn] === 'function') window[fn]();
        } catch (_) {}
      }
      const saldo = this.getMoneyValue();
      if (saldo !== null) {
        const txt = `${Math.floor(saldo).toLocaleString('es-ES')} €`;
        for (const sel of ['#din', '#t-din', '#dinero', '#hud-din']) {
          const el = document.querySelector(sel);
          if (el) el.textContent = txt;
        }
      }
    },

    curarJugador(cantidad = 100) {
      const p = this.getPlayer();
      if (!p) return;
      if (typeof p.vida === 'number') p.vida = Math.min(100, Math.max(p.vida, cantidad));
      if (typeof p.salud === 'number') p.salud = Math.min(100, Math.max(p.salud, cantidad));
      this.refrescarHUDYGuardar();
    },

    registrarPropiedadEnMotor(propDef) {
      const part = this.getPartida();
      if (part) {
        if (!part.prop || typeof part.prop !== 'object') part.prop = {};
        part.prop[propDef.id] = true;
        if (propDef.motorAlias) part.prop[propDef.motorAlias] = true;
      }
      this.refrescarHUDYGuardar();
    },
  };

  // ==========================================================================
  // 3. AUDIO SINTETIZADO (FANFARRIA DE MISIÓN, COLECCIONABLES Y RENTAS)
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

    playTone(freq, offset, dur, type = 'triangle', vol = 0.16, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    },

    fallbackPitido(f, d) {
      try {
        if (typeof pitido === 'function') pitido(f, d);
        else if (typeof window.pitido === 'function') window.pitido(f, d);
      } catch (_) {}
    },

    pasoCompletado() {
      if (!this.ensureContext()) return this.fallbackPitido(660, 0.12);
      this.playTone(523.25, 0.0, 0.13, 'triangle', 0.14);
      this.playTone(659.25, 0.1, 0.18, 'triangle', 0.16);
      this.playTone(783.99, 0.2, 0.24, 'sine', 0.14);
    },

    misionCompletada(esFinal = false) {
      if (!this.ensureContext()) {
        this.fallbackPitido(523, 0.15);
        setTimeout(() => this.fallbackPitido(784, 0.25), 160);
        return;
      }
      const melodia = esFinal
        ? [
            [523.25, 0.0, 0.16],
            [659.25, 0.14, 0.16],
            [783.99, 0.28, 0.16],
            [1046.5, 0.44, 0.22],
            [987.77, 0.66, 0.14],
            [1046.5, 0.8, 0.55],
            [1318.5, 0.82, 0.58],
          ]
        : [
            [440.0, 0.0, 0.13],
            [554.37, 0.12, 0.13],
            [659.25, 0.24, 0.16],
            [880.0, 0.4, 0.48],
            [1108.73, 0.42, 0.46],
          ];
      melodia.forEach(([f, t, d]) => {
        this.playTone(f, t, d, 'triangle', 0.17);
        this.playTone(f * 2, t + 0.01, d * 0.7, 'sine', 0.05);
      });
      const tFinal = esFinal ? 0.8 : 0.4;
      const fBajo = esFinal ? 130.81 : 110.0;
      this.playTone(fBajo, 0.0, 0.35, 'sawtooth', 0.06);
      this.playTone(fBajo * 2, tFinal, 0.55, 'triangle', 0.14);
    },

    coleccionable() {
      if (!this.ensureContext()) return this.fallbackPitido(988, 0.18);
      this.playTone(880.0, 0.0, 0.12, 'sine', 0.14);
      this.playTone(1174.66, 0.09, 0.14, 'sine', 0.15);
      this.playTone(1567.98, 0.18, 0.32, 'sine', 0.16);
      this.playTone(2093.0, 0.24, 0.28, 'triangle', 0.07);
    },

    propiedad() {
      if (!this.ensureContext()) return this.fallbackPitido(880, 0.2);
      this.playTone(1396.91, 0.0, 0.09, 'square', 0.07, 1760);
      this.playTone(1760.0, 0.08, 0.28, 'sine', 0.15);
      this.playTone(2349.32, 0.12, 0.32, 'triangle', 0.09);
    },
  };

  ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => AudioFX.ensureContext(), { once: true, passive: true });
  });

  // ==========================================================================
  // 4. PERSONAJES, PROPIEDADES, COLECCIONABLES Y 8 CAPÍTULOS
  // ==========================================================================
  const PERSONAJES_POS = {
    don_garcia: { id: 'don_garcia', nombre: 'Don García', x: 20, z: -15 },
    la_charo: { id: 'la_charo', nombre: 'La Charo', x: 150, z: 80 },
    dj_apocalipsis: { id: 'dj_apocalipsis', nombre: 'DJ Apocalipsis', x: -740, z: 10 },
  };

  const PROPIEDADES = [
    {
      id: 'bodega_garcia',
      nombre: 'Bodega Clandestina de Don García',
      icono: '🍷',
      ingresoMinuto: 250,
      beneficio: '+250 €/min automáticos',
      coords: { x: 45, z: -38 },
      color: 0xd97706,
      capitulo: 2,
      descripcion: 'Sótano secreto donde Don García destila su Aguardiente Cuántico.',
    },
    {
      id: 'taller_charo',
      nombre: 'Taller & Peluquería Turbo de La Charo',
      icono: '🔧',
      ingresoMinuto: 450,
      beneficio: '+450 €/min y cura salud al 100% al pasar',
      coords: { x: 185, z: 95 },
      color: 0xdd3b26,
      capitulo: 4,
      curaAlVisitar: true,
      descripcion: 'Entre tintes y carburadores, los mejores escapes de la comarca.',
    },
    {
      id: 'chiringuito_pistas',
      nombre: 'Chiringuito del Polideportivo',
      icono: '⚽',
      ingresoMinuto: 700,
      beneficio: '+700 €/min junto a las pistas (917, -421)',
      coords: { x: 905, z: -405 },
      color: 0x5f7d34,
      capitulo: 6,
      descripcion: 'El bar oficial de las pistas de fútbol sala, siempre lleno.',
    },
    {
      id: 'disco_torrezno',
      motorAlias: 'disco',
      nombre: 'Sala Imperial "El Torrezno de Oro"',
      icono: '👑',
      ingresoMinuto: 1500,
      beneficio: '+1.500 €/min, cura al pasar y acceso VIP (partida.prop.disco)',
      coords: { x: -340, z: 120 },
      color: 0xffc247,
      capitulo: 8,
      curaAlVisitar: true,
      descripcion: 'El antiguo imperio de verbena de DJ Apocalipsis ahora es tuyo.',
    },
  ];

  const COLECCIONABLES = [
    { id: 'col_receta_adobo', tipo: 'reliquia', capitulo: 1, nombre: 'Receta Secreta del Adobo (1894)', icono: '📜', lore: 'Manuscrito grasiento que Don García guardaba bajo llave.' },
    { id: 'col_garrafa_cuantica', tipo: 'reliquia', capitulo: 2, nombre: 'Garrafa de Aguardiente Cuántico', icono: '🧪', lore: 'Brilla en la oscuridad y sirve para arrancar tractores.' },
    { id: 'col_prismaticos_charo', tipo: 'reliquia', capitulo: 3, nombre: 'Prismáticos de Visillo Pro', icono: '🔭', lore: 'Detectan un chisme a 800 metros a través de cortinas.' },
    { id: 'col_cassette_oro', tipo: 'reliquia', capitulo: 4, nombre: 'Cinta Cassette Edición Oro', icono: '📼', lore: 'Requisada de la furgoneta de contrabando de Lagartera.' },
    { id: 'col_balon_derbi', tipo: 'reliquia', capitulo: 5, nombre: 'Balón Firmado del Derbi', icono: '⚽', lore: 'Superviviente del choque épico en las pistas (917, -421).' },
    { id: 'col_fusible_10kw', tipo: 'reliquia', capitulo: 6, nombre: 'Fusible Chamuscado 10.000W', icono: '⚡', lore: 'Arrancado de la subestación pirata de subgraves.' },
    { id: 'col_vinilo_maldito', tipo: 'reliquia', capitulo: 7, nombre: 'Vinilo Maldito del Emperador', icono: '💿', lore: 'Contiene el drop prohibido capaz de rajar cristales.' },
    { id: 'col_torrezno_oro', tipo: 'reliquia', capitulo: 8, nombre: 'El Torrezno de Oro', icono: '🥓', lore: 'La reliquia suprema de Oropesa en 24 quilates.' },
    { id: 'oculto_boina_garcia', tipo: 'oculto', nombre: 'Boina Blindada de Don García', icono: '🎩', recompensa: 500, coords: { x: 18, z: -62 }, pista: 'Cerca de los muros del Castillo.', lore: 'Resistió tres granizadas y una discusión de lindes.' },
    { id: 'oculto_rulo_charo', tipo: 'oculto', nombre: 'Rulo Turbo de La Charo', icono: '💈', recompensa: 500, coords: { x: 142, z: 68 }, pista: 'Por el barrio de La Charo.', lore: 'Da volumen al pelo y 15 caballos extra en recta.' },
    { id: 'oculto_servilleta_sagrada', tipo: 'oculto', nombre: 'Servilleta de Grasa Sagrada', icono: '🍽️', recompensa: 500, coords: { x: -45, z: 54 }, pista: 'Zona de bares del centro de Oropesa.', lore: 'Tiene un mapa del robo dibujado con salsa brava.' },
    { id: 'oculto_silbato_pistas', tipo: 'oculto', nombre: 'Silbato de Oro del Árbitro', icono: '📯', recompensa: 500, coords: { x: 932, z: -435 }, pista: 'Esquina exterior de las pistas (917, -421).', lore: 'El árbitro salió corriendo cuando llegaron los de Lagartera.' },
    { id: 'oculto_pendrive_remix', tipo: 'oculto', nombre: 'Pendrive del Remix Prohibido', icono: '💾', recompensa: 500, coords: { x: -290, z: -40 }, pista: 'A medio camino hacia Lagartera, al oeste.', lore: 'Pasodobles mezclados con hardcore a 190 BPM.' },
    { id: 'oculto_gafas_apocalipsis', tipo: 'oculto', nombre: 'Gafas LED de DJ Apocalipsis', icono: '🕶️', recompensa: 500, coords: { x: -610, z: 45 }, pista: 'Entrada de Lagartera, extremo oeste.', lore: 'Proyectan ecualizadores verdes en mitad de un olivar.' },
  ];

  // Cada capítulo se inicia HABLANDO CON SU PERSONAJE EN EL MUNDO 3D (giverId)
  const CAPITULOS = [
    {
      id: 1,
      titulo: 'Cap. 1: El Chivato del Castillo',
      giverId: 'don_garcia',
      personaje: 'Don García',
      dinero: 800,
      propiedadId: null,
      coleccionableId: 'col_receta_adobo',
      intro: '¡Chaval, menos mal que vienes! Han robado el Torrezno de Oro del pueblo. Un chivato dejó un sobre cifrado junto a la muralla norte del Castillo. ¡Tráemelo antes que los de Lagartera!',
      cierre: '¡Bien jugado! Aquí pone que detrás de todo está DJ Apocalipsis, El Emperador del Subgrave. Quédate este dinero y mi Receta del Adobo.',
      pasos: [
        { texto: 'Recupera el sobre cifrado junto al Castillo', x: -25, z: -95, radio: 9, dialogo: 'Has cogido el sobre cifrado. Vuelve con Don García.' },
        { texto: 'Entrega las pruebas a Don García', x: 20, z: -15, radio: 8 },
      ],
    },
    {
      id: 2,
      titulo: 'Cap. 2: Aguardiente Cuántico',
      giverId: 'don_garcia',
      personaje: 'Don García',
      dinero: 1200,
      propiedadId: 'bodega_garcia',
      coleccionableId: 'col_garrafa_cuantica',
      intro: 'Para sacarles información esta noche necesito 3 garrafas de mi Aguardiente Cuántico escondidas por Oropesa. Tráelas a mi bodega y te haré socio.',
      cierre: '¡Oro líquido! Te cedo las llaves de mi Bodega Clandestina (+250 €/min automáticos). Ahora pásate a ver a La Charo, que sabe algo.',
      pasos: [
        { texto: 'Recoge la 1ª garrafa (Zona Norte)', x: 95, z: -130, radio: 9, dialogo: '1/3 garrafas recogidas.' },
        { texto: 'Recoge la 2ª garrafa (Centro / Bares)', x: -60, z: 35, radio: 9, dialogo: '2/3 garrafas recogidas.' },
        { texto: 'Recoge la 3ª garrafa (Salida Este)', x: 220, z: -30, radio: 9, dialogo: '¡3/3 listas! Llévalas a la bodega de Don García.' },
        { texto: 'Entrega el cargamento en la Bodega', x: 45, z: -38, radio: 10 },
      ],
    },
    {
      id: 3,
      titulo: 'Cap. 3: La Red del Visillo',
      giverId: 'la_charo',
      personaje: 'La Charo',
      dinero: 1500,
      propiedadId: null,
      coleccionableId: 'col_prismaticos_charo',
      intro: '¿Que buscas a los de DJ Apocalipsis? Cariño, aquí no se mueve ni una mosca sin que yo me entere. Haz mi ruta del cotilleo por 3 puntos del pueblo y vuelve a contarme.',
      cierre: '¡Lo sabía! Están moviendo altavoces robados por la comarcal. Toma tu paga y mis Prismáticos de Visillo Pro.',
      pasos: [
        { texto: 'Escucha el rumor #1 (Panadería)', x: 80, z: 140, radio: 10, dialogo: 'Vecina #1: "Anoche pasó una furgoneta negra hacia las afueras…"' },
        { texto: 'Escucha el rumor #2 (Fuente vieja)', x: -95, z: 120, radio: 10, dialogo: 'Vecina #2: "¡Llevaban bafles gigantes con el logo de DJ Apocalipsis!"' },
        { texto: 'Escucha el rumor #3 (Mirador sur)', x: 30, z: 240, radio: 10, dialogo: 'Vecina #3: "Escondieron tres alijos por la comarcal. ¡Díselo a La Charo!"' },
        { texto: 'Informa a La Charo', x: 150, z: 80, radio: 8 },
      ],
    },
    {
      id: 4,
      titulo: 'Cap. 4: Contrabando en la Comarcal',
      giverId: 'la_charo',
      personaje: 'La Charo',
      dinero: 2200,
      propiedadId: 'taller_charo',
      coleccionableId: 'col_cassette_oro',
      intro: 'Los matones de DJ Apocalipsis han escondido 3 alijos de sonido por las afueras para su macro-verbena. ¡Requisa los 3 paquetes y tráemelos al taller!',
      cierre: '¡Menudo golpazo! Ahora eres socio de mi Taller Turbo (+450 €/min y te cura al 100% al pasar). Ve a hablar con Don García.',
      pasos: [
        { texto: 'Intercepta alijo #1 (Cruce oeste)', x: -185, z: -60, radio: 11, dialogo: 'Alijo #1 requisado.' },
        { texto: 'Intercepta alijo #2 (Camino norte)', x: 310, z: -210, radio: 11, dialogo: 'Alijo #2 requisado.' },
        { texto: 'Intercepta alijo #3 (Desvío pistas)', x: 580, z: -290, radio: 11, dialogo: '¡Alijo #3 listo! Nota: "La llave está en el derbi de las pistas".' },
        { texto: 'Entrega el botín en el Taller de La Charo', x: 185, z: 95, radio: 11 },
      ],
    },
    {
      id: 5,
      titulo: 'Cap. 5: El Derbi del Siglo',
      giverId: 'don_garcia',
      personaje: 'Don García',
      dinero: 2800,
      propiedadId: null,
      coleccionableId: 'col_balon_derbi',
      intro: 'El lugarteniente de DJ Apocalipsis tiene la llave del recinto de Lagartera y está chuleando en las pistas de fútbol sala (917, -421). ¡Baja allí, clávales dos goles y quítale la llave!',
      cierre: '¡Goleada histórica en las pistas! Ya tenemos la llave de acceso a Lagartera.',
      pasos: [
        { texto: 'Ve a las pistas de fútbol sala (917, -421)', x: 917, z: -421, radio: 14, dialogo: 'Matón: "¿Quieres la llave? ¡Pasa por las dos porterías si te atreves!"' },
        { texto: 'Clava el primer gol (fondo norte)', x: 932, z: -435, radio: 8, dialogo: '¡1-0 para Oropesa! Remata en el otro fondo.' },
        { texto: 'Clava el segundo gol (fondo sur)', x: 902, z: -407, radio: 8, dialogo: '¡2-0! Suelta la llave en el centro del campo.' },
        { texto: 'Recoge la llave en el centro de la pista', x: 917, z: -421, radio: 8 },
      ],
    },
    {
      id: 6,
      titulo: 'Cap. 6: Apagón en la Subestación',
      giverId: 'don_garcia',
      personaje: 'Don García',
      dinero: 3500,
      propiedadId: 'chiringuito_pistas',
      coleccionableId: 'col_fusible_10kw',
      intro: 'Antes de entrar en Lagartera hay que tumbar su muro de subgraves. Sabotea los 3 generadores clandestinos que alimentan la línea eléctrica hacia el oeste.',
      cierre: '¡Apagón total! Su escudo acústico ha caído y el Chiringuito de las Pistas ahora es tuyo (+700 €/min). Habla con La Charo para el asedio.',
      pasos: [
        { texto: 'Sabotea Generador #1 (Torreta Norte)', x: -220, z: -195, radio: 11, dialogo: 'Generador 1/3 destruido.' },
        { texto: 'Sabotea Generador #2 (Cruce Carretera)', x: -360, z: 10, radio: 11, dialogo: 'Generador 2/3 destruido.' },
        { texto: 'Sabotea Generador #3 (Subestación Sur)', x: -440, z: 175, radio: 11, dialogo: '¡3/3 generadores fuera! Avisa a Don García.' },
        { texto: 'Confirma el apagón con Don García', x: 20, z: -15, radio: 9 },
      ],
    },
    {
      id: 7,
      titulo: 'Cap. 7: El Asedio a la Verbena',
      giverId: 'la_charo',
      personaje: 'La Charo',
      dinero: 4500,
      propiedadId: null,
      coleccionableId: 'col_vinilo_maldito',
      intro: '¡Esto ya es personal! Hemos localizado las 3 torres de bafles a la entrada de Lagartera (extremo oeste). Quémalas todas para dejar sin defensa a DJ Apocalipsis.',
      cierre: '¡Las torres están ardiendo! DJ Apocalipsis está furioso en su cabina principal. Habla con Don García para el asalto final.',
      pasos: [
        { texto: 'Quema Torre de Bafles Norte', x: -590, z: -95, radio: 12, dialogo: 'Torre Norte en llamas (1/3).' },
        { texto: 'Quema Torre de Bafles Central', x: -660, z: 20, radio: 12, dialogo: 'Torre Central calcinada (2/3).' },
        { texto: 'Quema Torre de Bafles Sur', x: -610, z: 145, radio: 12, dialogo: '¡3/3 torres abajo! Vinilo Maldito recuperado.' },
      ],
    },
    {
      id: 8,
      titulo: 'Cap. 8: La Caída de DJ Apocalipsis',
      giverId: 'don_garcia',
      personaje: 'Don García',
      dinero: 15000,
      propiedadId: 'disco_torrezno',
      coleccionableId: 'col_torrezno_oro',
      esFinal: true,
      intro: '¡Llegó la hora! Entra hasta el corazón de Lagartera, destroza la Mega-Cabina de DJ Apocalipsis, El Emperador del Subgrave, y tráenos de vuelta el Torrezno de Oro.',
      cierre: '¡LEYENDA DE OROPESA! Has vencido a DJ Apocalipsis, recuperado el Torrezno de Oro, ganado 15.000 € y te quedas la Sala Imperial (+1.500 €/min).',
      pasos: [
        { texto: 'Asalta el escenario de DJ Apocalipsis', x: -740, z: 10, radio: 14, dialogo: 'DJ Apocalipsis: "¡NADIE APAGA MI VERBENA! ¡Siente los 50.000 vatios!"' },
        { texto: 'Destroza el núcleo de la Mega-Cabina', x: -765, z: 35, radio: 10, dialogo: '¡CRACK-BUM! La mesa explota y DJ Apocalipsis huye en patinete.' },
        { texto: 'Recoge el Torrezno de Oro del altar', x: -750, z: -15, radio: 10, dialogo: '¡Tienes el TORREZNO DE ORO! Vuelve con Don García al centro de Oropesa.' },
        { texto: 'Devuelve el Torrezno de Oro a Don García', x: 20, z: -15, radio: 10 },
      ],
    },
  ];

  // ==========================================================================
  // 5. ESTADO PERSISTENTE
  // ==========================================================================
  function createDefaultState() {
    return {
      activa: false, // false = hay que ir a hablar con el personaje en el mundo
      capituloIdx: 0,
      pasoIdx: 0,
      completada: false,
      propiedades: [],
      coleccionables: [],
      bonusMaestroCobrado: false,
      dineroPendiente: 0,
      totalGanadoHistoria: 0,
      totalRentasCobradas: 0,
      ultimoCobroRenta: Date.now(),
    };
  }

  let state = loadState();
  let enTransicion = false;
  let ultimaCuraProp = 0;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('osl_historia_torrezno_v2');
      if (!raw) return createDefaultState();
      return Object.assign(createDefaultState(), JSON.parse(raw));
    } catch (_) {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  // ==========================================================================
  // 6. MODELADO 3D DE PERSONAJES + MARCADORES EN THREE.JS
  // ==========================================================================
  const World3D = {
    grupoRaiz: null,
    npcs: {}, // { don_garcia, la_charo, dj_apocalipsis }
    marcadorObjetivo: null,
    mallasColeccionables: new Map(),
    mallasPropiedades: new Map(),
    npcsCreados: false,

    getTHREE() {
      return typeof THREE !== 'undefined' ? THREE : window.THREE || null;
    },

    ensureGroup() {
      const T = this.getTHREE();
      const scene = Bridge.getScene();
      if (!T || !scene || typeof scene.add !== 'function') return null;
      if (!this.grupoRaiz) {
        this.grupoRaiz = new T.Group();
        this.grupoRaiz.name = 'HistoriaTorrezno_World3D';
        scene.add(this.grupoRaiz);
      }
      return this.grupoRaiz;
    },

    crearCartelNombre(T, texto, colorBorde = '#ffc247') {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(27,23,21,0.88)';
      g.fillRect(4, 8, 248, 48);
      g.fillStyle = colorBorde;
      g.fillRect(4, 8, 8, 48);
      g.fillStyle = '#f7efdf';
      g.font = 'bold 26px "Barlow Semi Condensed", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(texto, 132, 33);
      const tex = new T.CanvasTexture(c);
      const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sp = new T.Sprite(mat);
      sp.scale.set(2.3, 0.58, 1);
      sp.position.y = 2.45;
      return sp;
    },

    crearDonGarcia(T) {
      const g = new T.Group();
      const mPiel = new T.MeshBasicMaterial({ color: 0xefc19a });
      const mPantalon = new T.MeshBasicMaterial({ color: 0x3b332b });
      const mCamisa = new T.MeshBasicMaterial({ color: 0xf7efdf });
      const mChaleco = new T.MeshBasicMaterial({ color: 0x6b4423 });
      const mBoina = new T.MeshBasicMaterial({ color: 0x1b1715 });
      const mBigote = new T.MeshBasicMaterial({ color: 0xe5e7eb });
      const mBaston = new T.MeshBasicMaterial({ color: 0x8b5a2b });

      // Piernas
      [-0.14, 0.14].forEach((x) => {
        const leg = new T.Mesh(new T.CylinderGeometry(0.1, 0.095, 0.78, 8), mPantalon);
        leg.position.set(x, 0.39, 0);
        g.add(leg);
      });
      // Torso + chaleco
      const torso = new T.Mesh(new T.BoxGeometry(0.5, 0.66, 0.28), mChaleco);
      torso.position.y = 1.1;
      const cuello = new T.Mesh(new T.BoxGeometry(0.22, 0.14, 0.29), mCamisa);
      cuello.position.y = 1.35;
      // Brazos
      const brazoI = new T.Mesh(new T.CylinderGeometry(0.08, 0.075, 0.6, 8), mCamisa);
      brazoI.position.set(-0.33, 1.08, 0);
      const brazoD = new T.Mesh(new T.CylinderGeometry(0.08, 0.075, 0.6, 8), mCamisa);
      brazoD.position.set(0.33, 1.06, 0.08);
      brazoD.rotation.x = -0.35;
      // Bastón en mano derecha
      const baston = new T.Mesh(new T.CylinderGeometry(0.025, 0.022, 0.92, 6), mBaston);
      baston.position.set(0.36, 0.46, 0.25);
      // Cabeza + bigote blanco + boina clásica
      const cabeza = new T.Mesh(new T.SphereGeometry(0.21, 12, 12), mPiel);
      cabeza.position.y = 1.64;
      const bigote = new T.Mesh(new T.BoxGeometry(0.18, 0.05, 0.08), mBigote);
      bigote.position.set(0, 1.58, 0.19);
      const boina = new T.Mesh(new T.CylinderGeometry(0.25, 0.21, 0.09, 12), mBoina);
      boina.position.set(0.02, 1.83, -0.01);
      boina.rotation.z = -0.14;
      const rabillo = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.06, 6), mBoina);
      rabillo.position.set(0.03, 1.89, -0.01);

      g.add(torso, cuello, brazoI, brazoD, baston, cabeza, bigote, boina, rabillo);
      g.add(this.crearCartelNombre(T, 'DON GARCÍA', '#ffc247'));
      return g;
    },

    crearLaCharo(T) {
      const g = new T.Group();
      const mPiel = new T.MeshBasicMaterial({ color: 0xf2c6a0 });
      const mFalda = new T.MeshBasicMaterial({ color: 0x2b3a55 });
      const mBlusa = new T.MeshBasicMaterial({ color: 0xdd3b26 });
      const mDelantal = new T.MeshBasicMaterial({ color: 0xf7efdf });
      const mPelo = new T.MeshBasicMaterial({ color: 0x4a2c1d });
      const mRulo1 = new T.MeshBasicMaterial({ color: 0xffc247 });
      const mRulo2 = new T.MeshBasicMaterial({ color: 0xec4899 });
      const mPris = new T.MeshBasicMaterial({ color: 0x1b1715 });

      // Piernas + falda
      [-0.12, 0.12].forEach((x) => {
        const leg = new T.Mesh(new T.CylinderGeometry(0.085, 0.08, 0.45, 8), mPiel);
        leg.position.set(x, 0.22, 0);
        g.add(leg);
      });
      const falda = new T.Mesh(new T.CylinderGeometry(0.22, 0.32, 0.56, 10), mFalda);
      falda.position.y = 0.65;
      const torso = new T.Mesh(new T.BoxGeometry(0.46, 0.58, 0.26), mBlusa);
      torso.position.y = 1.18;
      const delantal = new T.Mesh(new T.BoxGeometry(0.32, 0.48, 0.04), mDelantal);
      delantal.position.set(0, 0.9, 0.16);
      // Brazos
      [-0.3, 0.3].forEach((x) => {
        const br = new T.Mesh(new T.CylinderGeometry(0.07, 0.065, 0.54, 8), mBlusa);
        br.position.set(x, 1.16, 0);
        g.add(br);
      });
      // Prismáticos colgando al cuello
      const p1 = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.14, 8), mPris);
      p1.position.set(-0.05, 1.24, 0.17);
      p1.rotation.x = Math.PI / 2;
      const p2 = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.14, 8), mPris);
      p2.position.set(0.05, 1.24, 0.17);
      p2.rotation.x = Math.PI / 2;

      // Cabeza + moño + rulos icónicos
      const cabeza = new T.Mesh(new T.SphereGeometry(0.2, 12, 12), mPiel);
      cabeza.position.y = 1.66;
      const pelo = new T.Mesh(new T.SphereGeometry(0.21, 10, 10), mPelo);
      pelo.position.set(0, 1.71, -0.05);
      const rulo1 = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.14, 8), mRulo2);
      rulo1.rotation.z = Math.PI / 2;
      rulo1.position.set(0, 1.9, 0.03);
      const rulo2 = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.12, 8), mRulo1);
      rulo2.rotation.x = Math.PI / 2;
      rulo2.position.set(-0.18, 1.81, 0.02);
      const rulo3 = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.12, 8), mRulo1);
      rulo3.rotation.x = Math.PI / 2;
      rulo3.position.set(0.18, 1.81, 0.02);

      g.add(falda, torso, delantal, p1, p2, cabeza, pelo, rulo1, rulo2, rulo3);
      g.add(this.crearCartelNombre(T, 'LA CHARO', '#dd3b26'));
      return g;
    },

    crearDJApocalipsisYCabina(T) {
      const g = new T.Group();
      const mNegro = new T.MeshBasicMaterial({ color: 0x111118 });
      const mNeon = new T.MeshBasicMaterial({ color: 0x22d3ee });
      const mRojo = new T.MeshBasicMaterial({ color: 0xdd3b26 });
      const mOro = new T.MeshBasicMaterial({ color: 0xffc247 });

      // Mega-Cabina DJ con torres de altavoces
      const mesa = new T.Mesh(new T.BoxGeometry(3.2, 1.15, 1.0), mNegro);
      mesa.position.set(0, 0.58, 1.0);
      const tiraLed = new T.Mesh(new T.BoxGeometry(3.0, 0.14, 0.06), mNeon);
      tiraLed.position.set(0, 0.96, 1.52);
      const platoI = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.06, 14), mOro);
      platoI.position.set(-0.7, 1.18, 1.0);
      const platoD = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.06, 14), mOro);
      platoD.position.set(0.7, 1.18, 1.0);

      // Dos torres gigantes de subgraves a los lados
      [-2.2, 2.2].forEach((sx) => {
        const bafle = new T.Mesh(new T.BoxGeometry(1.1, 3.0, 1.0), mNegro);
        bafle.position.set(sx, 1.5, 0.7);
        const cono1 = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.08, 14), mRojo);
        cono1.rotation.x = Math.PI / 2;
        cono1.position.set(sx, 1.0, 1.22);
        const cono2 = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.08, 14), mNeon);
        cono2.rotation.x = Math.PI / 2;
        cono2.position.set(sx, 2.1, 1.22);
        g.add(bafle, cono1, cono2);
      });

      // El propio DJ Apocalipsis detrás de la mesa
      const dj = new T.Group();
      const cuerpo = new T.Mesh(new T.BoxGeometry(0.62, 0.8, 0.34), mNegro);
      cuerpo.position.y = 1.2;
      const hombrera = new T.Mesh(new T.BoxGeometry(0.84, 0.16, 0.38), mRojo);
      hombrera.position.y = 1.56;
      const cabeza = new T.Mesh(new T.SphereGeometry(0.24, 12, 12), mNegro);
      cabeza.position.y = 1.85;
      const visor = new T.Mesh(new T.BoxGeometry(0.38, 0.11, 0.14), mNeon);
      visor.position.set(0, 1.86, 0.18);
      const cascos = new T.Mesh(new T.TorusGeometry(0.27, 0.045, 8, 16, Math.PI), mOro);
      cascos.position.y = 1.88;
      dj.add(cuerpo, hombrera, cabeza, visor, cascos);
      dj.userData.esDJ = true;

      g.add(mesa, tiraLed, platoI, platoD, dj);
      g.add(this.crearCartelNombre(T, 'DJ APOCALIPSIS', '#22d3ee'));
      return g;
    },

    ensureNPCs() {
      if (this.npcsCreados) return;
      const T = this.getTHREE();
      const root = this.ensureGroup();
      if (!T || !root) return;

      const donG = this.crearDonGarcia(T);
      donG.position.set(PERSONAJES_POS.don_garcia.x, 0, PERSONAJES_POS.don_garcia.z);
      root.add(donG);

      const charo = this.crearLaCharo(T);
      charo.position.set(PERSONAJES_POS.la_charo.x, 0, PERSONAJES_POS.la_charo.z);
      root.add(charo);

      const dj = this.crearDJApocalipsisYCabina(T);
      dj.position.set(PERSONAJES_POS.dj_apocalipsis.x, 0, PERSONAJES_POS.dj_apocalipsis.z);
      root.add(dj);

      this.npcs = { don_garcia: donG, la_charo: charo, dj_apocalipsis: dj };
      this.npcsCreados = true;
    },

    crearMarcadorObjetivo(x, z, colorHex = 0xffc247, altoHaz = 38) {
      const T = this.getTHREE();
      const root = this.ensureGroup();
      if (!T || !root) return;
      this.limpiarObjetivo();

      const g = new T.Group();
      g.position.set(x, 0, z);

      const ring = new T.Mesh(
        new T.RingGeometry(1.7, 2.35, 32),
        new T.MeshBasicMaterial({ color: colorHex, side: T.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.2;

      const beam = new T.Mesh(
        new T.CylinderGeometry(0.35, 1.0, altoHaz, 14, 1, true),
        new T.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false })
      );
      beam.position.y = altoHaz / 2;

      const oct = new T.Mesh(new T.OctahedronGeometry(0.65, 0), new T.MeshBasicMaterial({ color: colorHex }));
      oct.position.y = 3.3;
      oct.userData.esFlotante = true;

      g.add(ring, beam, oct);
      root.add(g);
      this.marcadorObjetivo = g;
    },

    limpiarObjetivo() {
      if (this.marcadorObjetivo && this.grupoRaiz) {
        this.grupoRaiz.remove(this.marcadorObjetivo);
        this.marcadorObjetivo = null;
      }
    },

    sincronizarColeccionables() {
      const T = this.getTHREE();
      const root = this.ensureGroup();
      if (!T || !root) return;

      for (const col of COLECCIONABLES.filter((c) => c.tipo === 'oculto')) {
        const ya = state.coleccionables.includes(col.id);
        const hay = this.mallasColeccionables.has(col.id);
        if (ya && hay) {
          root.remove(this.mallasColeccionables.get(col.id));
          this.mallasColeccionables.delete(col.id);
        } else if (!ya && !hay) {
          const g = new T.Group();
          g.position.set(col.coords.x, 1.5, col.coords.z);
          g.add(new T.Mesh(new T.IcosahedronGeometry(0.65, 0), new T.MeshBasicMaterial({ color: 0xffc247 })));
          const halo = new T.Mesh(new T.TorusGeometry(1.0, 0.07, 10, 24), new T.MeshBasicMaterial({ color: 0xdd3b26 }));
          halo.rotation.x = Math.PI / 2;
          g.add(halo);
          root.add(g);
          this.mallasColeccionables.set(col.id, g);
        }
      }
    },

    sincronizarPropiedades() {
      const T = this.getTHREE();
      const root = this.ensureGroup();
      if (!T || !root) return;
      for (const prop of PROPIEDADES) {
        if (state.propiedades.includes(prop.id) && !this.mallasPropiedades.has(prop.id)) {
          const g = new T.Group();
          g.position.set(prop.coords.x, 0.2, prop.coords.z);
          const ring = new T.Mesh(
            new T.RingGeometry(2.2, 2.8, 28),
            new T.MeshBasicMaterial({ color: prop.color, side: T.DoubleSide, transparent: true, opacity: 0.72 })
          );
          ring.rotation.x = -Math.PI / 2;
          g.add(ring);
          root.add(g);
          this.mallasPropiedades.set(prop.id, g);
        }
      }
    },

    animar(t, playerPos) {
      // Animar flotante del objetivo
      if (this.marcadorObjetivo) {
        this.marcadorObjetivo.children.forEach((c) => {
          if (c.userData && c.userData.esFlotante) {
            c.rotation.y = t * 2.4;
            c.position.y = 3.3 + Math.sin(t * 3.5) * 0.32;
          }
        });
      }

      // Animar NPCs (respiración + girar hacia el jugador al acercarse)
      for (const id of ['don_garcia', 'la_charo']) {
        const npc = this.npcs[id];
        if (!npc) continue;
        npc.position.y = Math.sin(t * 2.4 + (id === 'la_charo' ? 1.5 : 0)) * 0.03;
        if (playerPos) {
          const d = Math.hypot(playerPos.x - npc.position.x, playerPos.z - npc.position.z);
          if (d < 12) {
            npc.rotation.y = Math.atan2(playerPos.x - npc.position.x, playerPos.z - npc.position.z);
          }
        }
      }

      // Animar DJ Apocalipsis botando al ritmo
      const djGrupo = this.npcs.dj_apocalipsis;
      if (djGrupo) {
        djGrupo.children.forEach((c) => {
          if (c.userData && c.userData.esDJ) {
            c.position.y = Math.abs(Math.sin(t * 6.5)) * 0.14;
          }
        });
      }

      this.mallasColeccionables.forEach((g) => {
        g.rotation.y = t * 1.8;
        g.position.y = 1.5 + Math.sin(t * 3.0) * 0.25;
      });
    },
  };

  // ==========================================================================
  // 7. LÓGICA DE HISTORIA (MISIÓN SOLO AL HABLAR CON EL PERSONAJE)
  // ==========================================================================
  const Historia = {
    marcadorActualKey: '',

    getCapituloActual() {
      if (state.completada || state.capituloIdx >= CAPITULOS.length) return null;
      return CAPITULOS[state.capituloIdx];
    },

    getPasoActual() {
      const cap = this.getCapituloActual();
      return cap ? cap.pasos[state.pasoIdx] || null : null;
    },

    getGiverActual() {
      const cap = this.getCapituloActual();
      if (!cap) return null;
      return PERSONAJES_POS[cap.giverId] || PERSONAJES_POS.don_garcia;
    },

    sincronizarMarcadorDestino() {
      if (state.completada) {
        if (this.marcadorActualKey !== 'done') {
          World3D.limpiarObjetivo();
          this.marcadorActualKey = 'done';
        }
        return;
      }

      const cap = this.getCapituloActual();
      if (!cap) return;

      if (!state.activa) {
        const giver = this.getGiverActual();
        const key = `giver_${cap.id}_${giver.id}`;
        if (this.marcadorActualKey !== key) {
          World3D.crearMarcadorObjetivo(giver.x, giver.z, 0xffc247, 45);
          this.marcadorActualKey = key;
        }
      } else {
        const paso = this.getPasoActual();
        if (paso) {
          const key = `step_${cap.id}_${state.pasoIdx}`;
          if (this.marcadorActualKey !== key) {
            World3D.crearMarcadorObjetivo(paso.x, paso.z, cap.esFinal ? 0xdd3b26 : 0xffc247, 38);
            this.marcadorActualKey = key;
          }
        }
      }
    },

    // Se llama únicamente al hablar físicamente con Don García o La Charo
    hablarConGiver() {
      if (state.activa || state.completada) return;
      const cap = this.getCapituloActual();
      if (!cap) return;

      UI.mostrarDialogoMision(cap, () => {
        state.activa = true;
        state.pasoIdx = 0;
        saveState();
        AudioFX.pasoCompletado();
        this.sincronizarMarcadorDestino();
        UI.actualizarHUD();
        UI.renderModal();
      });
    },

    avanzarPaso() {
      if (enTransicion || !state.activa || state.completada) return;
      const cap = this.getCapituloActual();
      const paso = this.getPasoActual();
      if (!cap || !paso) return;

      enTransicion = true;
      try {
        if (paso.dialogo) UI.mostrarDialogoSimple(cap.personaje, paso.dialogo);
        if (state.pasoIdx < cap.pasos.length - 1) {
          state.pasoIdx += 1;
          saveState();
          AudioFX.pasoCompletado();
          this.sincronizarMarcadorDestino();
        } else {
          this.completarCapitulo(cap);
        }
      } finally {
        setTimeout(() => { enTransicion = false; }, 450);
      }

      UI.actualizarHUD();
      UI.renderModal();
    },

    completarCapitulo(cap) {
      World3D.limpiarObjetivo();
      this.marcadorActualKey = '';

      Bridge.entregarDinero(cap.dinero, cap.titulo);
      state.totalGanadoHistoria += cap.dinero;

      let prop = null;
      if (cap.propiedadId && !state.propiedades.includes(cap.propiedadId)) {
        state.propiedades.push(cap.propiedadId);
        prop = PROPIEDADES.find((p) => p.id === cap.propiedadId) || null;
        if (prop) {
          Bridge.registrarPropiedadEnMotor(prop);
          setTimeout(() => AudioFX.propiedad(), 650);
        }
      }

      let col = null;
      if (cap.coleccionableId && !state.coleccionables.includes(cap.coleccionableId)) {
        state.coleccionables.push(cap.coleccionableId);
        col = COLECCIONABLES.find((c) => c.id === cap.coleccionableId) || null;
      }

      // Al terminar el capítulo, vuelve a modo exploración para dirigir al jugador al siguiente personaje
      state.capituloIdx += 1;
      state.pasoIdx = 0;
      state.activa = false;
      if (state.capituloIdx >= CAPITULOS.length) {
        state.completada = true;
      }
      saveState();

      AudioFX.misionCompletada(Boolean(cap.esFinal));
      UI.mostrarBanner(cap, prop, col);
      UI.mostrarDialogoSimple(cap.personaje, cap.cierre);
      this.verificarColeccionCompleta();
      World3D.sincronizarPropiedades();
      this.sincronizarMarcadorDestino();
      UI.actualizarHUD();
    },

    recogerColeccionableOculto(col) {
      if (state.coleccionables.includes(col.id)) return;
      state.coleccionables.push(col.id);
      saveState();
      AudioFX.coleccionable();
      if (col.recompensa) {
        Bridge.entregarDinero(col.recompensa, col.nombre);
        state.totalGanadoHistoria += col.recompensa;
      }
      UI.toast(`${col.icono} ${col.nombre}`, 'info');
      World3D.sincronizarColeccionables();
      this.verificarColeccionCompleta();
      UI.renderModal();
    },

    verificarColeccionCompleta() {
      if (state.bonusMaestroCobrado) return;
      if (state.coleccionables.length >= COLECCIONABLES.length) {
        state.bonusMaestroCobrado = true;
        saveState();
        setTimeout(() => {
          AudioFX.misionCompletada(true);
          Bridge.entregarDinero(10000, 'Colección 14/14 completa');
          state.totalGanadoHistoria += 10000;
          saveState();
        }, 1200);
      }
    },

    getIngresosPorMinuto() {
      return PROPIEDADES.reduce((a, p) => a + (state.propiedades.includes(p.id) ? p.ingresoMinuto : 0), 0);
    },

    procesarRentasPropiedades() {
      const ing = this.getIngresosPorMinuto();
      if (ing <= 0) {
        state.ultimoCobroRenta = Date.now();
        return;
      }
      const ahora = Date.now();
      const trans = ahora - (state.ultimoCobroRenta || ahora);
      if (trans >= 60000) {
        const mins = Math.min(5, Math.floor(trans / 60000));
        const cobro = ing * mins;
        state.ultimoCobroRenta = ahora;
        state.totalRentasCobradas += cobro;
        saveState();
        AudioFX.propiedad();
        Bridge.entregarDinero(cobro, `Rentas (${state.propiedades.length} prop.)`);
      }
    },

    tick() {
      const t = performance.now() * 0.001;
      Bridge.drenarDineroPendiente();
      World3D.ensureNPCs();
      World3D.sincronizarColeccionables();
      World3D.sincronizarPropiedades();
      this.sincronizarMarcadorDestino();
      this.procesarRentasPropiedades();

      const pos = Bridge.getPlayerPos();
      World3D.animar(t, pos);
      if (!pos) return;

      // 1) Dirección y proximidad al objetivo o al personaje
      if (!state.completada) {
        if (!state.activa) {
          const giver = this.getGiverActual();
          if (giver) {
            const dGiver = Math.hypot(pos.x - giver.x, pos.z - giver.z);
            UI.actualizarBrujula(pos, giver.x, giver.z, dGiver, `Habla con ${giver.nombre}`);
            if (Bridge.enJuego() && dGiver <= 4.5 && !UI.dialogoActivo) {
              UI.setPromptHablar(giver);
            } else {
              UI.setPromptHablar(null);
            }
          }
        } else {
          UI.setPromptHablar(null);
          const paso = this.getPasoActual();
          if (paso) {
            const dPaso = Math.hypot(pos.x - paso.x, pos.z - paso.z);
            UI.actualizarBrujula(pos, paso.x, paso.z, dPaso, paso.texto);
            if (dPaso <= (paso.radio || 10)) {
              this.avanzarPaso();
            }
          }
        }
      } else {
        UI.setPromptHablar(null);
        UI.ocultarBrujula();
      }

      // 2) Coleccionables ocultos 3D
      for (const col of COLECCIONABLES) {
        if (col.tipo !== 'oculto' || state.coleccionables.includes(col.id)) continue;
        if (Math.hypot(pos.x - col.coords.x, pos.z - col.coords.z) <= 5.5) {
          this.recogerColeccionableOculto(col);
        }
      }

      // 3) Curación en propiedades propias
      if (Date.now() - ultimaCuraProp > 15000) {
        for (const prop of PROPIEDADES) {
          if (!prop.curaAlVisitar || !state.propiedades.includes(prop.id)) continue;
          if (Math.hypot(pos.x - prop.coords.x, pos.z - prop.coords.z) <= 9.0) {
            ultimaCuraProp = Date.now();
            Bridge.curarJugador(100);
            UI.toast(`${prop.icono} Salud al 100%`, 'ok');
          }
        }
      }
    },

    reiniciar() {
      World3D.limpiarObjetivo();
      this.marcadorActualKey = '';
      state = createDefaultState();
      saveState();
      World3D.sincronizarColeccionables();
      this.sincronizarMarcadorDestino();
      UI.actualizarHUD();
      UI.renderModal();
      UI.toast('Historia reiniciada', 'info');
    },
  };

  // ==========================================================================
  // 8. HUD LIMPIO ESTILO CARTEL + BRÚJULA HACIA PERSONAJES (MÓVIL + PC)
  // ==========================================================================
  const UI = {
    elBtnDiario: null,
    elGuia: null,
    elPrompt: null,
    elDialogo: null,
    elBanner: null,
    elModal: null,
    elToasts: null,
    tabActiva: 'historia',
    dialogoTimer: null,
    dialogoActivo: false,
    giverPrompt: null,

    init() {
      this.inyectarEstilos();
      this.crearDOM();
      this.actualizarHUD();

      window.addEventListener('keydown', (e) => {
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        const k = e.key.toLowerCase();
        if (k === 'h') {
          this.toggleModal();
        } else if (k === 'escape' && this.elModal.classList.contains('open')) {
          this.toggleModal(false);
        } else if (k === 'e' && this.giverPrompt && !this.dialogoActivo) {
          Historia.hablarConGiver();
        }
      });
    },

    inyectarEstilos() {
      if (document.getElementById('osl-hist-v3-css')) return;
      const s = document.createElement('style');
      s.id = 'osl-hist-v3-css';
      s.textContent = `
        /* Barra superior mínima de guía (flecha + objetivo + botón diario) */
        #oh-top {
          display: none;
          position: absolute;
          top: calc(10px + var(--sa, 0px));
          left: 50%;
          transform: translateX(-50%);
          z-index: 6;
          align-items: center;
          gap: 6px;
          max-width: min(430px, 56%);
          pointer-events: none;
        }
        body[data-est="juego"] #oh-top { display: flex; }

        #oh-guia {
          display: none;
          align-items: center;
          gap: 8px;
          background: rgba(27, 23, 21, 0.84);
          color: var(--hueso, #f7efdf);
          border-left: 4px solid var(--sol, #ffc247);
          padding: 5px 10px;
          font-size: 14px;
          line-height: 1.15;
          text-shadow: 0 1px 2px #000b;
          pointer-events: none;
        }
        #oh-guia.show { display: inline-flex; }
        #oh-arrow {
          display: inline-block;
          font-size: 17px;
          color: var(--sol, #ffc247);
          line-height: 1;
          transition: transform .08s linear;
        }
        #oh-gdist { color: #d5ecab; font-weight: 700; white-space: nowrap; }

        #oh-diario-btn {
          pointer-events: auto;
          min-height: 32px;
          padding: 0 10px;
          background: rgba(27, 23, 21, 0.84);
          color: var(--sol, #ffc247);
          font: 400 18px/1 "Passion One", Impact, sans-serif;
          letter-spacing: .4px;
          touch-action: manipulation;
          white-space: nowrap;
        }
        #oh-diario-btn:active { background: var(--pim, #dd3b26); color: var(--hueso, #f7efdf); }
        .bajo #oh-guia { font-size: 12px; padding: 4px 8px; }

        /* Botón contextual para hablar con Don García o La Charo */
        #oh-prompt {
          display: none;
          position: absolute;
          left: 50%;
          top: calc(var(--H, 100vh) * 0.62);
          transform: translateX(-50%);
          z-index: 6;
          min-height: 46px;
          padding: 0 20px;
          background: var(--sol, #ffc247);
          color: var(--tinta, #1b1715);
          font: 700 17px/1 "Barlow Semi Condensed", sans-serif;
          box-shadow: 0 3px 0 var(--tinta, #1b1715);
          white-space: nowrap;
          pointer-events: auto;
          touch-action: manipulation;
        }
        #oh-prompt:active { transform: translateX(-50%) translateY(2px); }
        body[data-est="juego"] #oh-prompt.show { display: inline-flex; align-items: center; }

        /* Cuadro de diálogo en partida (con botón ACEPTAR cuando el NPC ofrece misión) */
        #oh-dialogo {
          display: none;
          position: absolute;
          left: 50%;
          bottom: calc(20px + var(--sb, 0px));
          transform: translateX(-50%);
          z-index: 8;
          width: min(520px, 82%);
          background: rgba(27, 23, 21, 0.95);
          color: var(--hueso, #f7efdf);
          border-left: 5px solid var(--sol, #ffc247);
          padding: 12px 15px;
          font-size: 16px;
          line-height: 1.3;
          box-shadow: 0 8px 24px #000b;
          pointer-events: auto;
        }
        .tactil #oh-dialogo { bottom: calc(88px + var(--sb, 0px)); font-size: 15px; }
        .oh-dlg-nom { font: 400 24px/1 "Passion One", Impact, sans-serif; color: var(--sol, #ffc247); margin-bottom: 4px; }
        .oh-dlg-acts { display: flex; gap: 8px; justify-content: flex-end; margin-top: 10px; }

        /* Banner épico estilo #aviso */
        #oh-banner {
          position: absolute; left: 0; right: 0; top: 24%;
          z-index: 7; text-align: center; pointer-events: none;
          opacity: 0; transition: opacity .3s; padding: 0 16px;
        }
        #oh-banner.ver { opacity: 1; }
        #oh-banner .hb-t {
          font: 400 clamp(42px, 9vw, 84px)/.86 "Passion One", Impact, sans-serif;
          color: var(--sol, #ffc247);
          text-shadow: 0 .05em 0 var(--tinta, #1b1715), 0 .09em 0 var(--pim2, #9c2214);
        }
        #oh-banner .hb-sub {
          display: inline-block; margin-top: 6px; padding: 5px 14px;
          background: rgba(27, 23, 21, 0.9); color: var(--hueso, #f7efdf);
          font-size: 16px; font-weight: 700;
        }

        #oh-toasts {
          position: absolute; left: 50%; top: calc(58px + var(--sa, 0px));
          transform: translateX(-50%); z-index: 7;
          display: flex; flex-direction: column; align-items: center; gap: 4px;
          pointer-events: none;
        }
        .oh-toast {
          background: rgba(27, 23, 21, 0.92); color: var(--hueso, #f7efdf);
          border-left: 4px solid var(--oliva, #5f7d34);
          padding: 5px 12px; font-size: 15px; font-weight: 700;
        }
        .oh-toast.info { border-left-color: var(--sol, #ffc247); }

        /* Diario estilo .capa */
        #oh-modal {
          display: none; position: absolute; inset: 0; z-index: 9;
          background: rgba(27, 23, 21, 0.94); color: var(--hueso, #f7efdf);
          padding: calc(12px + var(--sa, 0px)) calc(18px + var(--sr, 0px)) calc(14px + var(--sb, 0px)) calc(18px + var(--sl, 0px));
          overflow-y: auto; touch-action: pan-y; pointer-events: auto;
        }
        #oh-modal.open { display: block; }
        .oh-head {
          display: flex; justify-content: space-between; align-items: center;
          gap: 10px; margin-bottom: 10px; border-bottom: 2px solid #fff2; padding-bottom: 8px;
        }
        .oh-head h2 { font: 400 clamp(28px, 5vw, 44px)/.88 "Passion One", Impact, sans-serif; color: var(--hueso, #f7efdf); text-shadow: 0 2px 0 var(--pim2, #9c2214); }
        .oh-tabs { display: flex; gap: 4px; margin-bottom: 10px; flex-wrap: wrap; }
        .oh-tab { min-height: 40px; padding: 0 14px; background: #fff2; color: var(--hueso, #f7efdf); font-weight: 700; font-size: 15px; pointer-events: auto; touch-action: manipulation; }
        .oh-tab.active { background: var(--hueso, #f7efdf); color: var(--tinta, #1b1715); }
        .oh-btn { min-height: 42px; padding: 0 16px; background: var(--pim, #dd3b26); color: var(--hueso, #f7efdf); font: 400 22px/1 "Passion One", Impact, sans-serif; pointer-events: auto; touch-action: manipulation; }
        .oh-btn.oliva { background: var(--oliva, #5f7d34); }
        .oh-btn.sec { background: #fff2; font: 700 15px/1 "Barlow Semi Condensed", sans-serif; }
        .oh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 8px; }
        .oh-card { background: #ffffff14; border-left: 4px solid #fff4; padding: 9px 12px; }
        .oh-card.done { border-left-color: var(--oliva, #5f7d34); }
        .oh-card.curr { border-left-color: var(--sol, #ffc247); background: rgba(255, 194, 71, 0.12); }
        .oh-tag { display: inline-block; padding: 1px 6px; font-size: 12px; font-weight: 700; background: #0006; margin-right: 6px; color: var(--sol, #ffc247); }
        .oh-card.done .oh-tag { background: var(--oliva, #5f7d34); color: var(--hueso, #f7efdf); }
      `;
      document.head.appendChild(s);
    },

    crearDOM() {
      const root = Bridge.getRootUI();

      const top = document.createElement('div');
      top.id = 'oh-top';
      top.innerHTML = `
        <div id="oh-guia"><span id="oh-arrow">▲</span><span id="oh-gtxt"></span><span id="oh-gdist"></span></div>
        <button id="oh-diario-btn">DIARIO</button>
      `;
      root.appendChild(top);

      this.elGuia = top.querySelector('#oh-guia');
      this.elBtnDiario = top.querySelector('#oh-diario-btn');
      bindTap(this.elBtnDiario, () => this.toggleModal());

      this.elPrompt = document.createElement('button');
      this.elPrompt.id = 'oh-prompt';
      bindTap(this.elPrompt, () => Historia.hablarConGiver());
      root.appendChild(this.elPrompt);

      this.elDialogo = document.createElement('div');
      this.elDialogo.id = 'oh-dialogo';
      root.appendChild(this.elDialogo);

      this.elBanner = document.createElement('div');
      this.elBanner.id = 'oh-banner';
      root.appendChild(this.elBanner);

      this.elToasts = document.createElement('div');
      this.elToasts.id = 'oh-toasts';
      root.appendChild(this.elToasts);

      this.elModal = document.createElement('section');
      this.elModal.id = 'oh-modal';
      root.appendChild(this.elModal);
    },

    actualizarHUD() {
      if (this.elBtnDiario) {
        const capNum = Math.min(state.capituloIdx + (state.completada ? 0 : 1), CAPITULOS.length);
        this.elBtnDiario.textContent = state.completada ? 'DIARIO 8/8' : `DIARIO ${capNum}/8`;
      }
    },

    actualizarBrujula(pos, tx, tz, dist, texto) {
      if (!this.elGuia) return;
      this.elGuia.classList.add('show');

      const txtEl = document.getElementById('oh-gtxt');
      const distEl = document.getElementById('oh-gdist');
      const arrEl = document.getElementById('oh-arrow');

      if (txtEl && txtEl.textContent !== texto) txtEl.textContent = texto;
      if (distEl) distEl.textContent = `${Math.round(dist)}m`;

      if (arrEl) {
        // Calcular ángulo relativo al jugador para girar la flecha
        const targetAng = Math.atan2(tx - pos.x, -(tz - pos.z));
        const yaw = Bridge.getPlayerYaw();
        const relDeg = ((targetAng + yaw) * 180) / Math.PI;
        arrEl.style.transform = `rotate(${Math.round(relDeg)}deg)`;
      }
    },

    ocultarBrujula() {
      if (this.elGuia) this.elGuia.classList.remove('show');
    },

    setPromptHablar(giver) {
      this.giverPrompt = giver;
      if (!this.elPrompt) return;
      if (!giver) {
        this.elPrompt.classList.remove('show');
        return;
      }
      const pref = Bridge.isTactil() ? '' : '[E] ';
      const txt = `${pref}Hablar con ${giver.nombre}`;
      if (this.elPrompt.textContent !== txt) this.elPrompt.textContent = txt;
      this.elPrompt.classList.add('show');
    },

    mostrarDialogoMision(cap, onAceptar) {
      if (!this.elDialogo) return;
      clearTimeout(this.dialogoTimer);
      this.dialogoActivo = true;
      this.setPromptHablar(null);

      this.elDialogo.innerHTML = `
        <div class="oh-dlg-nom">${cap.personaje.toUpperCase()} · ${cap.titulo}</div>
        <div>"${cap.intro}"</div>
        <div class="oh-dlg-acts">
          <button class="oh-btn sec" id="oh-dlg-no">Luego</button>
          <button class="oh-btn oliva" id="oh-dlg-ok">ACEPTAR MISIÓN (+${cap.dinero.toLocaleString('es-ES')} €)</button>
        </div>
      `;
      this.elDialogo.style.display = 'block';

      bindTap(this.elDialogo.querySelector('#oh-dlg-no'), () => {
        this.elDialogo.style.display = 'none';
        this.dialogoActivo = false;
      });
      bindTap(this.elDialogo.querySelector('#oh-dlg-ok'), () => {
        this.elDialogo.style.display = 'none';
        this.dialogoActivo = false;
        onAceptar();
      });
    },

    mostrarDialogoSimple(personaje, texto) {
      if (!this.elDialogo) return;
      clearTimeout(this.dialogoTimer);
      this.dialogoActivo = false;
      this.elDialogo.innerHTML = `<div class="oh-dlg-nom">${personaje.toUpperCase()}</div><div>${texto}</div>`;
      this.elDialogo.style.display = 'block';
      this.dialogoTimer = setTimeout(() => {
        this.elDialogo.style.display = 'none';
      }, 6500);
    },

    mostrarBanner(cap, prop, col) {
      if (!this.elBanner) return;
      const extras = [`+${cap.dinero.toLocaleString('es-ES')} €`];
      if (prop) extras.push(`${prop.icono} ${prop.nombre}`);
      if (col) extras.push(`${col.icono} ${col.nombre}`);
      this.elBanner.innerHTML = `
        <div class="hb-t">${cap.esFinal ? 'HISTORIA COMPLETADA' : 'MISIÓN SUPERADA'}</div>
        <div class="hb-sub">${cap.titulo} · ${extras.join(' · ')}</div>
      `;
      this.elBanner.classList.add('ver');
      setTimeout(() => this.elBanner.classList.remove('ver'), 4600);
    },

    toast(texto, tipo = 'ok') {
      if (!this.elToasts) return;
      const d = document.createElement('div');
      d.className = `oh-toast ${tipo}`;
      d.textContent = texto;
      this.elToasts.appendChild(d);
      setTimeout(() => d.remove(), 3600);
    },

    toggleModal(force = null) {
      const open = force !== null ? force : !this.elModal.classList.contains('open');
      this.elModal.classList.toggle('open', open);
      if (open) this.renderModal();
    },

    renderModal() {
      if (!this.elModal || !this.elModal.classList.contains('open')) return;
      let body = '';

      if (this.tabActiva === 'historia') {
        body = `<div class="oh-grid">${CAPITULOS.map((cap, idx) => {
          const done = idx < state.capituloIdx || state.completada;
          const curr = idx === state.capituloIdx && !state.completada;
          const prop = PROPIEDADES.find((p) => p.id === cap.propiedadId);
          return `
            <div class="oh-card ${done ? 'done' : curr ? 'curr' : ''}">
              <div style="display:flex;justify-content:space-between;gap:6px;align-items:baseline;">
                <div><span class="oh-tag">${done ? 'HECHA' : curr ? (state.activa ? 'EN CURSO' : 'HABLAR') : `#${cap.id}`}</span><b>${cap.titulo}</b></div>
                <b style="color:#d5ecab;white-space:nowrap;">+${cap.dinero.toLocaleString('es-ES')} €</b>
              </div>
              <div style="font-size:13px;opacity:.85;margin-top:4px;">
                ${cap.personaje}${prop ? ` · ${prop.icono} ${prop.nombre}` : ''}
              </div>
            </div>
          `;
        }).join('')}</div>`;
      } else if (this.tabActiva === 'propiedades') {
        const total = Historia.getIngresosPorMinuto();
        body = `
          <div style="margin-bottom:8px;font-size:15px;">
            Rentas activas: <b style="color:#d5ecab">+${total.toLocaleString('es-ES')} €/min</b> · Cobrado: <b>${state.totalRentasCobradas.toLocaleString('es-ES')} €</b>
          </div>
          <div class="oh-grid">${PROPIEDADES.map((p) => {
            const own = state.propiedades.includes(p.id);
            return `
              <div class="oh-card ${own ? 'done' : ''}">
                <div><span class="oh-tag">${own ? 'TUYA' : `CAP. ${p.capitulo}`}</span><b>${p.icono} ${p.nombre}</b></div>
                <div style="font-size:13px;opacity:.85;margin-top:4px;">${p.descripcion}</div>
                <div style="font-size:13px;color:var(--sol);margin-top:4px;">${p.beneficio}</div>
              </div>
            `;
          }).join('')}</div>
        `;
      } else {
        body = `
          <div style="margin-bottom:8px;font-size:15px;">
            Encontrados: <b style="color:var(--sol)">${state.coleccionables.length}/${COLECCIONABLES.length}</b> (14/14 = +10.000 €)
          </div>
          <div class="oh-grid">${COLECCIONABLES.map((c) => {
            const got = state.coleccionables.includes(c.id);
            return `
              <div class="oh-card ${got ? 'done' : ''}">
                <div><span class="oh-tag">${c.tipo === 'reliquia' ? `CAP. ${c.capitulo}` : 'MAPA +500€'}</span><b>${got ? `${c.icono} ${c.nombre}` : '???'}</b></div>
                <div style="font-size:13px;opacity:.85;margin-top:4px;">
                  ${got ? c.lore : c.tipo === 'oculto' ? `Pista: ${c.pista}` : `Completa el Capítulo ${c.capitulo}.`}
                </div>
              </div>
            `;
          }).join('')}</div>
        `;
      }

      this.elModal.innerHTML = `
        <div class="oh-head">
          <h2>CRÓNICA DEL TORREZNO DE ORO</h2>
          <button class="oh-btn" id="oh-close">SALIR</button>
        </div>
        <div class="oh-tabs">
          <button class="oh-tab ${this.tabActiva === 'historia' ? 'active' : ''}" data-tab="historia">Historia (8)</button>
          <button class="oh-tab ${this.tabActiva === 'propiedades' ? 'active' : ''}" data-tab="propiedades">Propiedades (${state.propiedades.length}/4)</button>
          <button class="oh-tab ${this.tabActiva === 'coleccionables' ? 'active' : ''}" data-tab="coleccionables">Coleccionables (${state.coleccionables.length}/14)</button>
        </div>
        <div>${body}</div>
        <div style="margin-top:12px;display:flex;gap:8px;justify-content:space-between;border-top:1px solid #fff2;padding-top:10px;">
          <button class="oh-btn sec" id="oh-snd">Probar sonido</button>
          <button class="oh-btn sec" id="oh-rst">Reiniciar historia</button>
        </div>
      `;

      bindTap(this.elModal.querySelector('#oh-close'), () => this.toggleModal(false));
      this.elModal.querySelectorAll('.oh-tab').forEach((b) => {
        bindTap(b, () => {
          this.tabActiva = b.dataset.tab;
          this.renderModal();
        });
      });
      bindTap(this.elModal.querySelector('#oh-snd'), () => AudioFX.misionCompletada(false));
      bindTap(this.elModal.querySelector('#oh-rst'), () => {
        if (confirm('¿Reiniciar todo el progreso de la historia?')) Historia.reiniciar();
      });
    },
  };

  // ==========================================================================
  // 9. ARRANQUE Y API PÚBLICA
  // ==========================================================================
  function arrancar() {
    UI.init();
    setTimeout(() => {
      state.propiedades.forEach((id) => {
        const p = PROPIEDADES.find((x) => x.id === id);
        if (p) Bridge.registrarPropiedadEnMotor(p);
      });
    }, 1200);
    setInterval(() => Historia.tick(), 100);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();

  window.HistoriaTorrezno = {
    completarPaso: () => Historia.avanzarPaso(),
    testSonido: (esFinal = false) => AudioFX.misionCompletada(esFinal),
    testDinero: (n = 500) => Bridge.entregarDinero(n, 'Prueba manual'),
    abrirDiario: () => UI.toggleModal(true),
    reiniciar: () => Historia.reiniciar(),
    getEstado: () => ({ ...state }),
  };

  console.info('[HistoriaTorrezno v3.0] Cargado con NPCs 3D (Don García, La Charo, DJ Apocalipsis) y táctil móvil arreglado.');
})();
