/**
 * ============================================================================
 * OROPESA SIN LEY — MODO HISTORIA EXPANDIDO (v2.1)
 * "LA CRÓNICA DEL TORREZNO DE ORO"
 * ============================================================================
 * Personajes:
 *  - Don García
 *  - La Charo
 *  - DJ Apocalipsis, El Emperador del Subgrave
 *
 * HUD completamente rediseñado en estética cartel nativa de Oropesa sin ley
 * y montado dentro de #todo para girar y adaptarse perfecto en móvil apaisado.
 * ============================================================================
 */
(function () {
  'use strict';

  if (window.__HISTORIA_TORREZNO_V2_LOADED__) {
    console.warn('[HistoriaTorrezno] Ya cargado.');
    return;
  }
  window.__HISTORIA_TORREZNO_V2_LOADED__ = true;

  const STORAGE_KEY = 'osl_historia_torrezno_v2';

  // ==========================================================================
  // 1. PUENTE CON EL MOTOR Y CONTENEDOR #todo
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

    getPlayerPos() {
      const p = this.getPlayer();
      if (!p) return null;
      if (p.pos && typeof p.pos.x === 'number') return { x: p.pos.x, y: p.pos.y || 0, z: p.pos.z };
      if (p.position && typeof p.position.x === 'number') return { x: p.position.x, y: p.position.y || 0, z: p.position.z };
      if (p.mesh && p.mesh.position) return { x: p.mesh.position.x, y: p.mesh.position.y || 0, z: p.mesh.position.z };
      if (typeof p.x === 'number' && typeof p.z === 'number') return { x: p.x, y: p.y || 0, z: p.z };
      return null;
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
  // 2. AUDIO SINTETIZADO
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

  ['pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => AudioFX.ensureContext(), { once: true, passive: true });
  });

  // ==========================================================================
  // 3. PROPIEDADES, COLECCIONABLES Y 8 CAPÍTULOS
  // ==========================================================================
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

  const CAPITULOS = [
    {
      id: 1,
      titulo: 'Cap. 1: El Chivato del Castillo',
      personaje: 'Don García',
      dinero: 800,
      propiedadId: null,
      coleccionableId: 'col_receta_adobo',
      intro: 'Don García: "Han robado el Torrezno de Oro. Un chivato escondió un sobre cifrado junto al Castillo. ¡Tráemelo!"',
      cierre: 'Don García: "¡Detrás de todo está DJ Apocalipsis, El Emperador del Subgrave! Toma tu parte."',
      pasos: [
        { texto: 'Habla con Don García en el centro', x: 20, z: -15, radio: 10, dialogo: 'Don García: "El sobre está junto a la muralla norte. ¡Corre!"' },
        { texto: 'Recupera el sobre cifrado', x: -25, z: -95, radio: 9, dialogo: 'Sobre recuperado. Vuelve con Don García.' },
        { texto: 'Entrega las pruebas a Don García', x: 20, z: -15, radio: 10 },
      ],
    },
    {
      id: 2,
      titulo: 'Cap. 2: Aguardiente Cuántico',
      personaje: 'Don García',
      dinero: 1200,
      propiedadId: 'bodega_garcia',
      coleccionableId: 'col_garrafa_cuantica',
      intro: 'Don García: "Recoge 3 garrafas de mi Aguardiente Cuántico escondidas por Oropesa para abrir bocas esta noche."',
      cierre: 'Don García: "¡Oro líquido! Te cedo mi Bodega Clandestina (+250 €/min)."',
      pasos: [
        { texto: 'Garrafa 1/3 (Zona Norte)', x: 95, z: -130, radio: 9, dialogo: '1/3 garrafas recogidas.' },
        { texto: 'Garrafa 2/3 (Centro / Bares)', x: -60, z: 35, radio: 9, dialogo: '2/3 garrafas recogidas.' },
        { texto: 'Garrafa 3/3 (Salida Este)', x: 220, z: -30, radio: 9, dialogo: '¡3/3 listas! Llévalas a la bodega.' },
        { texto: 'Entrega en la Bodega de Don García', x: 45, z: -38, radio: 10 },
      ],
    },
    {
      id: 3,
      titulo: 'Cap. 3: La Red del Visillo',
      personaje: 'La Charo',
      dinero: 1500,
      propiedadId: null,
      coleccionableId: 'col_prismaticos_charo',
      intro: 'La Charo: "Haz mi ruta del cotilleo por los 3 puntos calientes y te saco dónde esconden el material los de DJ Apocalipsis."',
      cierre: 'La Charo: "¡Están moviendo altavoces robados por la comarcal! Toma tu paga."',
      pasos: [
        { texto: 'Reúnete con La Charo', x: 150, z: 80, radio: 10, dialogo: 'La Charo: "Panadería, fuente vieja y mirador sur. ¡Vuela!"' },
        { texto: 'Rumor #1 (Panadería)', x: 80, z: 140, radio: 10, dialogo: 'Vecina #1: "Pasó una furgoneta negra pitando hacia las afueras…"' },
        { texto: 'Rumor #2 (Fuente vieja)', x: -95, z: 120, radio: 10, dialogo: 'Vecina #2: "¡Llevaban bafles gigantes de DJ Apocalipsis!"' },
        { texto: 'Rumor #3 (Mirador sur)', x: 30, z: 240, radio: 10, dialogo: 'Vecina #3: "Escondieron tres alijos por la comarcal."' },
        { texto: 'Informa a La Charo', x: 150, z: 80, radio: 10 },
      ],
    },
    {
      id: 4,
      titulo: 'Cap. 4: Contrabando en la Comarcal',
      personaje: 'La Charo',
      dinero: 2200,
      propiedadId: 'taller_charo',
      coleccionableId: 'col_cassette_oro',
      intro: 'La Charo: "Intercepta los 3 alijos de sonido que han dejado por las afueras antes de que monten la macro-verbena."',
      cierre: 'La Charo: "¡Golpazo! Ya eres socio de mi Taller Turbo (+450 €/min y cura al 100%)."',
      pasos: [
        { texto: 'Intercepta alijo #1 (Cruce oeste)', x: -185, z: -60, radio: 11, dialogo: 'Alijo #1 requisado.' },
        { texto: 'Intercepta alijo #2 (Camino norte)', x: 310, z: -210, radio: 11, dialogo: 'Alijo #2 requisado.' },
        { texto: 'Intercepta alijo #3 (Desvío pistas)', x: 580, z: -290, radio: 11, dialogo: '¡Alijo #3 listo! Nota encontrada: "La llave está en el derbi".' },
        { texto: 'Entrega el botín en el Taller de La Charo', x: 185, z: 95, radio: 11 },
      ],
    },
    {
      id: 5,
      titulo: 'Cap. 5: El Derbi del Siglo',
      personaje: 'Don García & La Charo',
      dinero: 2800,
      propiedadId: null,
      coleccionableId: 'col_balon_derbi',
      intro: 'Don García: "El lugarteniente de DJ Apocalipsis tiene la llave en las pistas de fútbol sala (917, -421). ¡Baja y húndeles!"',
      cierre: 'La Charo: "¡Goleada histórica! Ya tenemos la llave de Lagartera."',
      pasos: [
        { texto: 'Ve a las pistas de fútbol sala (917, -421)', x: 917, z: -421, radio: 14, dialogo: 'Matón: "¡Hazte el circuito de las dos áreas si quieres la llave!"' },
        { texto: 'Gol #1 en el fondo norte', x: 932, z: -435, radio: 8, dialogo: '¡1-0 para Oropesa!' },
        { texto: 'Gol #2 en el fondo sur', x: 902, z: -407, radio: 8, dialogo: '¡2-0! Suelta la llave en el centro.' },
        { texto: 'Recoge la llave en el centro', x: 917, z: -421, radio: 8 },
      ],
    },
    {
      id: 6,
      titulo: 'Cap. 6: Apagón en la Subestación',
      personaje: 'Don García',
      dinero: 3500,
      propiedadId: 'chiringuito_pistas',
      coleccionableId: 'col_fusible_10kw',
      intro: 'Don García: "Sabotea los 3 generadores clandestinos que alimentan el muro de subgraves de Lagartera."',
      cierre: 'Don García: "¡Apagón total! Además te han cedido el Chiringuito de las Pistas (+700 €/min)."',
      pasos: [
        { texto: 'Sabotea Generador #1 (Norte)', x: -220, z: -195, radio: 11, dialogo: 'Generador 1/3 destruido.' },
        { texto: 'Sabotea Generador #2 (Carretera)', x: -360, z: 10, radio: 11, dialogo: 'Generador 2/3 destruido.' },
        { texto: 'Sabotea Generador #3 (Sur)', x: -440, z: 175, radio: 11, dialogo: '¡3/3 fuera! Avisa a Don García.' },
        { texto: 'Confirma el apagón con Don García', x: 45, z: -38, radio: 12 },
      ],
    },
    {
      id: 7,
      titulo: 'Cap. 7: El Asedio a la Verbena',
      personaje: 'La Charo',
      dinero: 4500,
      propiedadId: null,
      coleccionableId: 'col_vinilo_maldito',
      intro: 'La Charo: "Quema las 3 torres de bafles a la entrada de Lagartera (extremo oeste) para dejar sin defensa a DJ Apocalipsis."',
      cierre: 'La Charo: "¡Torres calcinadas! DJ Apocalipsis te espera en su cabina principal."',
      pasos: [
        { texto: 'Quema Torre de Bafles Norte', x: -590, z: -95, radio: 12, dialogo: 'Torre Norte en llamas (1/3).' },
        { texto: 'Quema Torre de Bafles Central', x: -660, z: 20, radio: 12, dialogo: 'Torre Central calcinada (2/3).' },
        { texto: 'Quema Torre de Bafles Sur', x: -610, z: 145, radio: 12, dialogo: '¡3/3 torres abajo! Preparado para el asalto final.' },
      ],
    },
    {
      id: 8,
      titulo: 'Cap. 8: La Caída de DJ Apocalipsis',
      personaje: 'Don García & La Charo',
      dinero: 15000,
      propiedadId: 'disco_torrezno',
      coleccionableId: 'col_torrezno_oro',
      esFinal: true,
      intro: 'Don García & La Charo: "¡Asalta la Mega-Cabina de DJ Apocalipsis, El Emperador del Subgrave, y recupera el Torrezno de Oro!"',
      cierre: '¡LEYENDA DE OROPESA! +15.000 €, El Torrezno de Oro y la Sala Imperial (+1.500 €/min).',
      pasos: [
        { texto: 'Asalta el escenario de DJ Apocalipsis', x: -740, z: 10, radio: 14, dialogo: 'DJ Apocalipsis: "¡NADIE APAGA MI VERBENA!"' },
        { texto: 'Destroza la Mega-Cabina', x: -765, z: 35, radio: 10, dialogo: '¡La mesa explota! DJ Apocalipsis huye en patinete.' },
        { texto: 'Recoge el Torrezno de Oro', x: -750, z: -15, radio: 10, dialogo: '¡Tienes el Torrezno de Oro! Vuelve a Oropesa.' },
        { texto: 'Devuelve la reliquia a Don García y La Charo', x: 20, z: -15, radio: 13 },
      ],
    },
  ];

  // ==========================================================================
  // 4. ESTADO PERSISTENTE
  // ==========================================================================
  function createDefaultState() {
    return {
      activa: false,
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
      const raw = localStorage.getItem(STORAGE_KEY);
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
  // 5. MARCADORES 3D EN THREE.JS
  // ==========================================================================
  const World3D = {
    grupoRaiz: null,
    marcadorObjetivo: null,
    mallasColeccionables: new Map(),
    mallasPropiedades: new Map(),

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

    crearMarcadorObjetivo(x, z, colorHex = 0xffc247) {
      const T = this.getTHREE();
      const root = this.ensureGroup();
      if (!T || !root) return;
      this.limpiarObjetivo();

      const g = new T.Group();
      g.position.set(x, 0, z);

      const ring = new T.Mesh(
        new T.RingGeometry(2.2, 3.1, 32),
        new T.MeshBasicMaterial({ color: colorHex, side: T.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.25;

      const beam = new T.Mesh(
        new T.CylinderGeometry(0.42, 1.2, 42, 16, 1, true),
        new T.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false })
      );
      beam.position.y = 21;

      const oct = new T.Mesh(new T.OctahedronGeometry(1.0, 0), new T.MeshBasicMaterial({ color: 0xf7efdf }));
      oct.position.y = 3.2;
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
          g.position.set(col.coords.x, 1.6, col.coords.z);
          g.add(new T.Mesh(new T.IcosahedronGeometry(0.8, 0), new T.MeshBasicMaterial({ color: 0xffc247 })));
          const halo = new T.Mesh(new T.TorusGeometry(1.2, 0.08, 10, 24), new T.MeshBasicMaterial({ color: 0xdd3b26 }));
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
            new T.RingGeometry(2.4, 3.1, 28),
            new T.MeshBasicMaterial({ color: prop.color, side: T.DoubleSide, transparent: true, opacity: 0.72 })
          );
          ring.rotation.x = -Math.PI / 2;
          g.add(ring);
          root.add(g);
          this.mallasPropiedades.set(prop.id, g);
        }
      }
    },

    animar(t) {
      if (this.marcadorObjetivo) {
        this.marcadorObjetivo.children.forEach((c) => {
          if (c.userData && c.userData.esFlotante) {
            c.rotation.y = t * 2.2;
            c.position.y = 3.2 + Math.sin(t * 3.5) * 0.4;
          }
        });
      }
      this.mallasColeccionables.forEach((g) => {
        g.rotation.y = t * 1.8;
        g.position.y = 1.6 + Math.sin(t * 3.0) * 0.28;
      });
    },
  };

  // ==========================================================================
  // 6. LÓGICA DE HISTORIA, PROPIEDADES Y COLECCIONABLES
  // ==========================================================================
  const Historia = {
    getCapituloActual() {
      if (state.completada || state.capituloIdx >= CAPITULOS.length) return null;
      return CAPITULOS[state.capituloIdx];
    },

    getPasoActual() {
      const cap = this.getCapituloActual();
      return cap ? cap.pasos[state.pasoIdx] || null : null;
    },

    iniciarOContinuar() {
      if (state.completada) {
        UI.toast('Historia completada (8/8). ¡Busca los coleccionables!', 'info');
        return;
      }
      state.activa = true;
      saveState();

      const cap = this.getCapituloActual();
      const paso = this.getPasoActual();
      if (cap && paso) {
        World3D.crearMarcadorObjetivo(paso.x, paso.z, cap.esFinal ? 0xdd3b26 : 0xffc247);
        UI.mostrarDialogo(cap.personaje, cap.intro);
        AudioFX.pasoCompletado();
      }
      UI.actualizarHUD();
      UI.renderModal();
    },

    avanzarPaso() {
      if (enTransicion || !state.activa || state.completada) return;
      const cap = this.getCapituloActual();
      const paso = this.getPasoActual();
      if (!cap || !paso) return;

      enTransicion = true;
      try {
        if (paso.dialogo) UI.mostrarDialogo(cap.personaje, paso.dialogo);
        if (state.pasoIdx < cap.pasos.length - 1) {
          state.pasoIdx += 1;
          saveState();
          AudioFX.pasoCompletado();
          const sig = this.getPasoActual();
          if (sig) World3D.crearMarcadorObjetivo(sig.x, sig.z, cap.esFinal ? 0xdd3b26 : 0xffc247);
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

      state.capituloIdx += 1;
      state.pasoIdx = 0;
      if (state.capituloIdx >= CAPITULOS.length) {
        state.completada = true;
        state.activa = false;
      }
      saveState();

      AudioFX.misionCompletada(Boolean(cap.esFinal));
      UI.mostrarBanner(cap, prop, col);
      UI.mostrarDialogo(cap.personaje, cap.cierre);
      this.verificarColeccionCompleta();
      World3D.sincronizarPropiedades();

      if (!state.completada && state.activa) {
        const sigCap = this.getCapituloActual();
        const sigPaso = this.getPasoActual();
        if (sigCap && sigPaso) {
          World3D.crearMarcadorObjetivo(sigPaso.x, sigPaso.z, sigCap.esFinal ? 0xdd3b26 : 0xffc247);
          setTimeout(() => {
            UI.mostrarDialogo(sigCap.personaje, sigCap.intro);
            UI.actualizarHUD();
          }, 5000);
        }
      }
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
      UI.actualizarHUD();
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
      World3D.sincronizarColeccionables();
      World3D.sincronizarPropiedades();
      World3D.animar(t);
      this.procesarRentasPropiedades();

      const pos = Bridge.getPlayerPos();
      if (!pos) return;

      if (state.activa && !state.completada) {
        const paso = this.getPasoActual();
        if (paso) {
          const dist = Math.hypot(pos.x - paso.x, pos.z - paso.z);
          UI.actualizarDistancia(dist);
          if (dist <= (paso.radio || 10)) this.avanzarPaso();
        }
      }

      for (const col of COLECCIONABLES) {
        if (col.tipo !== 'oculto' || state.coleccionables.includes(col.id)) continue;
        if (Math.hypot(pos.x - col.coords.x, pos.z - col.coords.z) <= 6.0) {
          this.recogerColeccionableOculto(col);
        }
      }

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
      state = createDefaultState();
      saveState();
      World3D.sincronizarColeccionables();
      UI.actualizarHUD();
      UI.renderModal();
      UI.toast('Historia reiniciada', 'info');
    },
  };

  // ==========================================================================
  // 7. NUEVO HUD ESTILO CARTEL NATIVO (MÓVIL + PC, DENTRO DE #todo)
  // ==========================================================================
  const UI = {
    elDockBtn: null,
    elStrip: null,
    elDialogo: null,
    elBanner: null,
    elModal: null,
    elToasts: null,
    tabActiva: 'historia',
    dialogoTimer: null,
    stripOculta: false,

    init() {
      this.inyectarEstilos();
      this.crearDOM();
      this.actualizarHUD();

      window.addEventListener('keydown', (e) => {
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        const k = e.key.toLowerCase();
        if (k === 'h') this.toggleModal();
        else if (k === 'escape' && this.elModal.classList.contains('open')) this.toggleModal(false);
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
      if (document.getElementById('osl-hist-v21-css')) return;
      const s = document.createElement('style');
      s.id = 'osl-hist-v21-css';
      s.textContent = `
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
          display: inline-flex; align-items: center; gap: 7px;
          touch-action: manipulation;
          text-shadow: 0 1px 2px #000b;
          white-space: nowrap;
        }
        .osl-chip:active { background: var(--pim, #dd3b26); }
        .osl-chip .car-sm { font: 400 19px/1 "Passion One", Impact, sans-serif; letter-spacing: .4px; }
        .bajo .osl-chip { min-height: 32px; padding: 0 9px; font-size: 13px; }
        .bajo .osl-chip .car-sm { font-size: 17px; }

        /* Tira discreta de objetivo activo justo debajo del dock */
        #oh-strip {
          display: none;
          position: absolute;
          top: calc(50px + var(--sa, 0px));
          left: 50%;
          transform: translateX(-50%);
          z-index: 4;
          max-width: min(360px, 48%);
          background: rgba(27, 23, 21, 0.82);
          color: var(--hueso, #f7efdf);
          border-left: 3px solid var(--sol, #ffc247);
          padding: 4px 10px;
          font-size: 14px;
          line-height: 1.2;
          text-shadow: 0 1px 2px #000b;
          cursor: pointer;
          touch-action: manipulation;
        }
        body[data-est="juego"] #oh-strip.show { display: block; }
        .bajo #oh-strip { top: calc(46px + var(--sa, 0px)); font-size: 13px; max-width: 44%; }
        #oh-strip b { color: var(--sol, #ffc247); }
        #oh-dist { color: #d5ecab; font-weight: 700; margin-left: 6px; }

        /* Subtítulo / diálogo nativo (encima de controles táctiles, sin tapar) */
        #oh-dialogo {
          display: none;
          position: absolute;
          left: 50%;
          bottom: calc(22px + var(--sb, 0px));
          transform: translateX(-50%);
          z-index: 6;
          width: max-content;
          max-width: min(520px, 76%);
          background: rgba(27, 23, 21, 0.92);
          color: var(--hueso, #f7efdf);
          border-left: 4px solid var(--sol, #ffc247);
          padding: 8px 14px;
          font-size: 16px;
          line-height: 1.25;
          text-align: left;
          box-shadow: 0 4px 16px #0009;
        }
        .tactil #oh-dialogo { bottom: calc(92px + var(--sb, 0px)); font-size: 15px; }
        #oh-dialogo b { color: var(--sol, #ffc247); }

        /* Banner épico estilo #aviso nativo */
        #oh-banner {
          position: absolute; left: 0; right: 0; top: 24%;
          z-index: 6; text-align: center; pointer-events: none;
          opacity: 0; transition: opacity .3s;
          padding: 0 16px;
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

        /* Toasts discretos */
        #oh-toasts {
          position: absolute; left: 50%; top: calc(92px + var(--sa, 0px));
          transform: translateX(-50%); z-index: 6;
          display: flex; flex-direction: column; align-items: center; gap: 4px;
          pointer-events: none;
        }
        .oh-toast {
          background: rgba(27, 23, 21, 0.92); color: var(--hueso, #f7efdf);
          border-left: 4px solid var(--oliva, #5f7d34);
          padding: 5px 12px; font-size: 15px; font-weight: 700;
        }
        .oh-toast.info { border-left-color: var(--sol, #ffc247); }

        /* Modal estilo .capa nativo */
        #oh-modal {
          display: none; position: absolute; inset: 0; z-index: 7;
          background: rgba(27, 23, 21, 0.94); color: var(--hueso, #f7efdf);
          padding: calc(12px + var(--sa, 0px)) calc(18px + var(--sr, 0px)) calc(14px + var(--sb, 0px)) calc(18px + var(--sl, 0px));
          overflow-y: auto; touch-action: pan-y;
        }
        #oh-modal.open { display: block; }
        .oh-head {
          display: flex; justify-content: space-between; align-items: center;
          gap: 10px; flex-wrap: wrap; margin-bottom: 10px;
          border-bottom: 2px solid #fff2; padding-bottom: 8px;
        }
        .oh-head h2 {
          font: 400 clamp(28px, 5vw, 44px)/.88 "Passion One", Impact, sans-serif;
          color: var(--hueso, #f7efdf);
          text-shadow: 0 2px 0 var(--pim2, #9c2214);
        }
        .oh-tabs { display: flex; gap: 4px; margin-bottom: 10px; flex-wrap: wrap; }
        .oh-tab {
          min-height: 40px; padding: 0 14px; background: #fff2;
          color: var(--hueso, #f7efdf); font-weight: 700; font-size: 15px;
          touch-action: manipulation;
        }
        .oh-tab.active { background: var(--hueso, #f7efdf); color: var(--tinta, #1b1715); }
        .oh-btn {
          min-height: 44px; padding: 0 16px;
          background: var(--pim, #dd3b26); color: var(--hueso, #f7efdf);
          font: 400 24px/1 "Passion One", Impact, sans-serif;
          touch-action: manipulation;
        }
        .oh-btn.sol { background: var(--sol, #ffc247); color: var(--tinta, #1b1715); }
        .oh-btn.sec { background: #fff2; font: 700 15px/1 "Barlow Semi Condensed", sans-serif; }
        .oh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 8px; }
        .oh-card {
          background: #ffffff14; border-left: 4px solid #fff4;
          padding: 9px 12px;
        }
        .oh-card.done { border-left-color: var(--oliva, #5f7d34); }
        .oh-card.curr { border-left-color: var(--sol, #ffc247); background: rgba(255, 194, 71, 0.12); }
        .oh-tag {
          display: inline-block; padding: 1px 6px; font-size: 12px; font-weight: 700;
          background: #0006; margin-right: 6px; color: var(--sol, #ffc247);
        }
        .oh-card.done .oh-tag { background: var(--oliva, #5f7d34); color: var(--hueso, #f7efdf); }
      `;
      document.head.appendChild(s);
    },

    crearDOM() {
      const root = Bridge.getRootUI();
      const dock = this.ensureSharedDock();

      this.elDockBtn = document.createElement('button');
      this.elDockBtn.className = 'osl-chip';
      this.elDockBtn.onclick = () => this.toggleModal();
      dock.prepend(this.elDockBtn);

      this.elStrip = document.createElement('div');
      this.elStrip.id = 'oh-strip';
      this.elStrip.onclick = () => {
        if (!state.activa && !state.completada) Historia.iniciarOContinuar();
        else this.toggleModal(true);
      };
      root.appendChild(this.elStrip);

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
      if (this.elDockBtn) {
        const capNum = Math.min(state.capituloIdx + (state.completada ? 0 : 1), CAPITULOS.length);
        const rentas = Historia.getIngresosPorMinuto();
        this.elDockBtn.innerHTML = `<span class="car-sm">HISTORIA</span><span>${state.completada ? '8/8' : `${capNum}/8`}</span>${rentas > 0 ? `<span style="color:#d5ecab">+${rentas}€/m</span>` : ''}`;
      }

      if (!this.elStrip) return;
      const cap = Historia.getCapituloActual();
      const paso = Historia.getPasoActual();

      if (state.completada || this.stripOculta) {
        this.elStrip.classList.remove('show');
        return;
      }

      if (!state.activa) {
        this.elStrip.classList.add('show');
        this.elStrip.innerHTML = `<b>▶ ${cap.titulo}</b> · Toca para empezar`;
      } else if (paso) {
        this.elStrip.classList.add('show');
        this.elStrip.innerHTML = `<b>${cap.titulo}:</b> ${paso.texto}<span id="oh-dist"></span>`;
      }
    },

    actualizarDistancia(dist) {
      const el = document.getElementById('oh-dist');
      if (el) el.textContent = `(${Math.round(dist)}m)`;
    },

    mostrarDialogo(personaje, texto) {
      if (!this.elDialogo) return;
      this.elDialogo.innerHTML = `<b>${personaje}:</b> ${texto}`;
      this.elDialogo.style.display = 'block';
      clearTimeout(this.dialogoTimer);
      this.dialogoTimer = setTimeout(() => { this.elDialogo.style.display = 'none'; }, 7000);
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
      setTimeout(() => d.remove(), 3800);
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
                <div><span class="oh-tag">${done ? 'HECHA' : curr ? 'ACTUAL' : `#${cap.id}`}</span><b>${cap.titulo}</b></div>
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
            Rentas activas: <b style="color:#d5ecab">+${total.toLocaleString('es-ES')} €/min</b> · Cobrado total: <b>${state.totalRentasCobradas.toLocaleString('es-ES')} €</b>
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
            Encontrados: <b style="color:var(--sol)">${state.coleccionables.length}/${COLECCIONABLES.length}</b> (14/14 = bono +10.000 €)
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
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${!state.activa && !state.completada ? '<button class="oh-btn sol" id="oh-start">EMPEZAR</button>' : ''}
            <button class="oh-btn" id="oh-close">SALIR</button>
          </div>
        </div>
        <div class="oh-tabs">
          <button class="oh-tab ${this.tabActiva === 'historia' ? 'active' : ''}" data-tab="historia">Historia (8)</button>
          <button class="oh-tab ${this.tabActiva === 'propiedades' ? 'active' : ''}" data-tab="propiedades">Propiedades (${state.propiedades.length}/4)</button>
          <button class="oh-tab ${this.tabActiva === 'coleccionables' ? 'active' : ''}" data-tab="coleccionables">Coleccionables (${state.coleccionables.length}/14)</button>
        </div>
        <div>${body}</div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;border-top:1px solid #fff2;padding-top:10px;">
          <button class="oh-btn sec" id="oh-snd">Probar sonido</button>
          <button class="oh-btn sec" id="oh-rst">Reiniciar historia</button>
        </div>
      `;

      this.elModal.querySelector('#oh-close').onclick = () => this.toggleModal(false);
      this.elModal.querySelectorAll('.oh-tab').forEach((b) => {
        b.onclick = () => { this.tabActiva = b.dataset.tab; this.renderModal(); };
      });
      const st = this.elModal.querySelector('#oh-start');
      if (st) st.onclick = () => { this.toggleModal(false); Historia.iniciarOContinuar(); };
      this.elModal.querySelector('#oh-snd').onclick = () => AudioFX.misionCompletada(false);
      this.elModal.querySelector('#oh-rst').onclick = () => {
        if (confirm('¿Reiniciar todo el progreso de la historia?')) Historia.reiniciar();
      };
    },
  };

  // ==========================================================================
  // 8. ARRANQUE Y API PÚBLICA
  // ==========================================================================
  function arrancar() {
    UI.init();
    setTimeout(() => {
      state.propiedades.forEach((id) => {
        const p = PROPIEDADES.find((x) => x.id === id);
        if (p) Bridge.registrarPropiedadEnMotor(p);
      });
      if (state.activa && !state.completada) {
        const cap = Historia.getCapituloActual();
        const paso = Historia.getPasoActual();
        if (cap && paso) World3D.crearMarcadorObjetivo(paso.x, paso.z, cap.esFinal ? 0xdd3b26 : 0xffc247);
      }
    }, 1200);
    setInterval(() => Historia.tick(), 100);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();

  window.HistoriaTorrezno = {
    iniciar: () => Historia.iniciarOContinuar(),
    completarPaso: () => Historia.avanzarPaso(),
    testSonido: (esFinal = false) => AudioFX.misionCompletada(esFinal),
    testDinero: (n = 500) => Bridge.entregarDinero(n, 'Prueba manual'),
    abrirDiario: () => UI.toggleModal(true),
    reiniciar: () => Historia.reiniciar(),
    getEstado: () => ({ ...state }),
    CAPITULOS,
    PROPIEDADES,
    COLECCIONABLES,
  };

  console.info('[HistoriaTorrezno v2.1] Cargado con HUD nativo móvil/PC.');
})();
