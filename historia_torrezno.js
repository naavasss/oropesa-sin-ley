/**
 * ============================================================================
 * OROPESA SIN LEY — MODO HISTORIA EXPANDIDO (v2.0)
 * "LA CRÓNICA DEL TORREZNO DE ORO"
 * ============================================================================
 * Personajes:
 *  - Don García (antes Don Fulgencio)
 *  - La Charo (antes La Chari / La Chari Turbo)
 *  - DJ Apocalipsis, El Emperador del Subgrave (antes DJ Pitufo de Lagartera)
 *
 * Incluye:
 *  - 8 capítulos completos con diálogos, objetivos, distancias y marcadores 3D
 *  - Entrega de dinero blindada (compatible con gana(), J.din, partida.din y HUD)
 *  - 4 propiedades especiales con ingresos pasivos por minuto y beneficios reales
 *  - Sistema de audio Web Audio API (fanfarria de misión, coleccionables y cobros)
 *  - 14 coleccionables de la historia (8 reliquias de capítulo + 6 ocultos en 3D)
 *  - Panel interactivo (tecla H) + guardado automático en localStorage
 *
 * INSTALACIÓN:
 *  Añade esta línea al final de tu index.html (justo después de mod.js):
 *    <script src="historia_torrezno.js"></script>
 * ============================================================================
 */
(function () {
  'use strict';

  if (window.__HISTORIA_TORREZNO_V2_LOADED__) {
    console.warn('[HistoriaTorrezno] Ya estaba cargado. Evitando doble carga.');
    return;
  }
  window.__HISTORIA_TORREZNO_V2_LOADED__ = true;

  const STORAGE_KEY = 'osl_historia_torrezno_v2';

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

    getMoneyValue() {
      const p = this.getPlayer();
      if (p && typeof p.din === 'number') return p.din;
      const part = this.getPartida();
      if (part && typeof part.din === 'number') return part.din;
      if (p && typeof p.dinero === 'number') return p.dinero;
      return null;
    },

    /**
     * Entrega dinero de forma BLINDADA:
     * 1) Intenta usar la función nativa gana(cantidad) del juego.
     * 2) Verifica si el saldo real (J.din / partida.din) aumentó de verdad.
     * 3) Si gana() no existe o no modificó el saldo, aplica el ingreso directo.
     * 4) Fuerza refresco del HUD, guardado de partida y feedback visual.
     */
    entregarDinero(cantidad, motivo = 'Recompensa') {
      const monto = Math.round(Number(cantidad) || 0);
      if (monto <= 0) return false;

      const antes = this.getMoneyValue();
      let llamadoGana = false;

      // Intento 1: llamar a gana() nativa (ámbito global o léxico)
      try {
        if (typeof gana === 'function') {
          gana(monto);
          llamadoGana = true;
        } else if (typeof window.gana === 'function') {
          window.gana(monto);
          llamadoGana = true;
        }
      } catch (err) {
        console.warn('[HistoriaTorrezno] Error invocando gana():', err);
      }

      // Verificación real del saldo tras gana()
      const despuesGana = this.getMoneyValue();
      const yaSeSumo =
        antes !== null &&
        despuesGana !== null &&
        Math.abs((despuesGana - antes) - monto) < 0.5;

      // Intento 2 (Fallback seguro): sumar directamente sin duplicar
      if (!yaSeSumo) {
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

        // Sincronizar partida.din solo si es un objeto distinto y lleva contador propio
        if (part && typeof part.din === 'number' && (!p || part !== p)) {
          if (!aplicado || (antes !== null && part.din === antes)) {
            part.din += monto;
            aplicado = true;
          }
        }

        // Si el motor aún no inicializó J.din, lo acumulamos para entregarlo en cuanto exista
        if (!aplicado) {
          state.dineroPendiente = (state.dineroPendiente || 0) + monto;
          saveState();
          console.warn(
            `[HistoriaTorrezno] Motor no listo aún. ${monto}€ guardados en cola pendiente.`
          );
          return false;
        }
      }

      // Forzar actualización de HUD y guardado del juego base
      this.refrescarHUDYGuardar();

      const finalSaldo = this.getMoneyValue();
      console.info(
        `[HistoriaTorrezno] +${monto}€ entregados (${motivo}) | via gana(): ${llamadoGana} | Antes: ${antes} -> Ahora: ${finalSaldo}`
      );

      UI.toastDinero(monto, motivo);
      return true;
    },

    drenarDineroPendiente() {
      if (!state.dineroPendiente || state.dineroPendiente <= 0) return;
      if (this.getMoneyValue() === null) return;
      const pendiente = state.dineroPendiente;
      state.dineroPendiente = 0;
      saveState();
      this.entregarDinero(pendiente, 'Recompensa pendiente');
    },

    refrescarHUDYGuardar() {
      // Llamar funciones de actualización de HUD / guardado si existen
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

      // Actualizar nodos DOM comunes de dinero por si el juego no repinta solo
      const saldo = this.getMoneyValue();
      if (saldo !== null) {
        const selectores = ['#dinero', '#hud-din', '#money', '#ui-dinero', '.hud-dinero'];
        for (const sel of selectores) {
          const el = document.querySelector(sel);
          if (el) {
            const tieneEuro = el.textContent.includes('€');
            const tieneDolar = el.textContent.includes('$');
            const prefijo = tieneDolar ? '$' : '';
            const sufijo = tieneEuro ? ' €' : tieneDolar ? '' : ' €';
            el.textContent = `${prefijo}${Math.floor(saldo).toLocaleString('es-ES')}${sufijo}`;
          }
        }
      }
    },

    curarJugador(cantidad = 100) {
      const p = this.getPlayer();
      if (!p) return;
      if (typeof p.vida === 'number') {
        p.vida = Math.min(100, Math.max(p.vida, cantidad));
      }
      if (typeof p.salud === 'number') {
        p.salud = Math.min(100, Math.max(p.salud, cantidad));
      }
      this.refrescarHUDYGuardar();
    },

    registrarPropiedadEnMotor(propDef) {
      const part = this.getPartida();
      if (part) {
        if (!part.prop || typeof part.prop !== 'object') {
          part.prop = {};
        }
        part.prop[propDef.id] = true;
        if (propDef.motorAlias) {
          part.prop[propDef.motorAlias] = true;
        }
      }
      this.refrescarHUDYGuardar();
    },

    notificarJuego(texto) {
      try {
        if (typeof notif === 'function') {
          notif(texto);
          return;
        }
        if (typeof window.notif === 'function') {
          window.notif(texto);
          return;
        }
      } catch (_) {}
      UI.toastInfo(texto);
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
      if (!this.ctx) {
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    playTone(freq, startOffset, duration, type = 'triangle', volume = 0.16, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.03);
    },

    fallbackPitido(freq, dur) {
      try {
        if (typeof pitido === 'function') pitido(freq, dur);
        else if (typeof window.pitido === 'function') window.pitido(freq, dur);
      } catch (_) {}
    },

    // Sonido corto al completar un objetivo intermedio
    pasoCompletado() {
      const ctx = this.ensureContext();
      if (!ctx) return this.fallbackPitido(660, 0.12);
      this.playTone(523.25, 0.0, 0.13, 'triangle', 0.14); // C5
      this.playTone(659.25, 0.1, 0.18, 'triangle', 0.16); // E5
      this.playTone(783.99, 0.2, 0.24, 'sine', 0.14); // G5
    },

    // Fanfarria épica al completar una misión de la historia
    misionCompletada(esFinal = false) {
      const ctx = this.ensureContext();
      if (!ctx) {
        this.fallbackPitido(523, 0.15);
        setTimeout(() => this.fallbackPitido(784, 0.25), 160);
        return;
      }

      // Acorde arpegiado triunfal + bajo cálido
      const melodia = esFinal
        ? [
            [523.25, 0.0, 0.16],  // C5
            [659.25, 0.14, 0.16], // E5
            [783.99, 0.28, 0.16], // G5
            [1046.5, 0.44, 0.22], // C6
            [987.77, 0.66, 0.14], // B5
            [1046.5, 0.80, 0.55], // C6
            [1318.5, 0.82, 0.58], // E6 (armonía)
          ]
        : [
            [440.0, 0.0, 0.13],   // A4
            [554.37, 0.12, 0.13], // C#5
            [659.25, 0.24, 0.16], // E5
            [880.0, 0.40, 0.48],  // A5
            [1108.73, 0.42, 0.46],// C#6 (armonía)
          ];

      melodia.forEach(([f, t, d]) => {
        this.playTone(f, t, d, 'triangle', 0.17);
        this.playTone(f * 2, t + 0.01, d * 0.7, 'sine', 0.05); // brillo armónico
      });

      // Bajo de refuerzo en el golpe final
      const tFinal = esFinal ? 0.8 : 0.4;
      const fBajo = esFinal ? 130.81 : 110.0;
      this.playTone(fBajo, 0.0, 0.35, 'sawtooth', 0.06);
      this.playTone(fBajo * 2, tFinal, 0.55, 'triangle', 0.14);
    },

    // Tintineo cristalino para coleccionables
    coleccionable() {
      const ctx = this.ensureContext();
      if (!ctx) return this.fallbackPitido(988, 0.18);
      this.playTone(880.0, 0.0, 0.12, 'sine', 0.14);
      this.playTone(1174.66, 0.09, 0.14, 'sine', 0.15);
      this.playTone(1567.98, 0.18, 0.32, 'sine', 0.16);
      this.playTone(2093.0, 0.24, 0.28, 'triangle', 0.07);
    },

    // Efecto "ka-ching" al desbloquear propiedad o cobrar rentas
    propiedad() {
      const ctx = this.ensureContext();
      if (!ctx) return this.fallbackPitido(880, 0.2);
      this.playTone(1396.91, 0.0, 0.09, 'square', 0.07, 1760);
      this.playTone(1760.0, 0.08, 0.28, 'sine', 0.15);
      this.playTone(2349.32, 0.12, 0.32, 'triangle', 0.09);
    },
  };

  // Desbloquear Web Audio API en la primera interacción del usuario
  ['pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => AudioFX.ensureContext(), { once: true, passive: true });
  });

  // ==========================================================================
  // 3. PROPIEDADES ESPECIALES (RECOMPENSAS DE HISTORIA)
  // ==========================================================================
  const PROPIEDADES = [
    {
      id: 'bodega_garcia',
      nombre: 'Bodega Clandestina de Don García',
      icono: '🍷',
      ingresoMinuto: 250,
      beneficio: '+250 €/min y recarga de energía al visitar',
      coords: { x: 45, z: -38 },
      color: 0xd97706,
      capitulo: 2,
      descripcion:
        'Don García te cede el sótano donde destila el famoso Aguardiente Cuántico de Oropesa.',
    },
    {
      id: 'taller_charo',
      nombre: 'Taller & Peluquería Turbo de La Charo',
      icono: '🔧',
      ingresoMinuto: 450,
      beneficio: '+450 €/min y cura salud al 100% al acercarte',
      coords: { x: 185, z: 95 },
      color: 0xec4899,
      capitulo: 4,
      curaAlVisitar: true,
      descripcion:
        'Entre tintes y carburadores, La Charo monta los mejores escapes ilegales de la comarca.',
    },
    {
      id: 'chiringuito_pistas',
      nombre: 'Chiringuito del Polideportivo',
      icono: '⚽',
      ingresoMinuto: 700,
      beneficio: '+700 €/min en bocadillos y cañas post-partido',
      coords: { x: 905, z: -405 },
      color: 0x10b981,
      capitulo: 6,
      descripcion:
        'El bar oficial junto a las pistas de fútbol sala (917, -421). Lleno hasta la bandera cada tarde.',
    },
    {
      id: 'disco_torrezno',
      motorAlias: 'disco',
      nombre: 'Sala Imperial "El Torrezno de Oro"',
      icono: '👑',
      ingresoMinuto: 1500,
      beneficio: '+1.500 €/min y acceso VIP desbloqueado (partida.prop.disco)',
      coords: { x: -340, z: 120 },
      color: 0xfacc15,
      capitulo: 8,
      curaAlVisitar: true,
      descripcion:
        'El antiguo imperio de verbena de DJ Apocalipsis reconvertido en tu discoteca legendaria.',
    },
  ];

  // ==========================================================================
  // 4. COLECCIONABLES DE LA HISTORIA (8 RELIQUIAS + 6 OCULTOS EN EL MAPA)
  // ==========================================================================
  const COLECCIONABLES = [
    // --- 8 Reliquias (se obtienen al completar cada capítulo) ---
    {
      id: 'col_receta_adobo',
      tipo: 'reliquia',
      capitulo: 1,
      nombre: 'Receta Secreta del Adobo (1894)',
      icono: '📜',
      lore: 'Manuscrito grasiento que Don García guardaba bajo llave en las almenas del Castillo.',
    },
    {
      id: 'col_garrafa_cuantica',
      tipo: 'reliquia',
      capitulo: 2,
      nombre: 'Garrafa de Aguardiente Cuántico',
      icono: '🧪',
      lore: 'Brilla en la oscuridad y sirve tanto para sobornar porteros como para arrancar un tractor.',
    },
    {
      id: 'col_prismaticos_charo',
      tipo: 'reliquia',
      capitulo: 3,
      nombre: 'Prismáticos de Visillo Pro',
      icono: '🔭',
      lore: 'Herramienta táctica de La Charo: detectan un chisme a 800 metros a través de cortinas.',
    },
    {
      id: 'col_cassette_oro',
      tipo: 'reliquia',
      capitulo: 4,
      nombre: 'Cinta Cassette Edición Oro',
      icono: '📼',
      lore: 'Requisada de la furgoneta de contrabando. Suena a gasolinera de la A-5 en verano.',
    },
    {
      id: 'col_balon_derbi',
      tipo: 'reliquia',
      capitulo: 5,
      nombre: 'Balón Firmado del Derbi',
      icono: '⚽',
      lore: 'Superviviente del choque épico en las pistas (917, -421). Huele a caucho y victoria.',
    },
    {
      id: 'col_fusible_10kw',
      tipo: 'reliquia',
      capitulo: 6,
      nombre: 'Fusible Chamuscado de 10.000W',
      icono: '⚡',
      lore: 'Arrancado de la subestación pirata que alimentaba los subgraves de Lagartera.',
    },
    {
      id: 'col_vinilo_maldito',
      tipo: 'reliquia',
      capitulo: 7,
      nombre: 'Vinilo Maldito del Emperador',
      icono: '💿',
      lore: 'Contiene el drop prohibido capaz de rajar las ventanas del Ayuntamiento.',
    },
    {
      id: 'col_torrezno_oro',
      tipo: 'reliquia',
      capitulo: 8,
      nombre: 'El Torrezno de Oro',
      icono: '🥓',
      lore: 'La reliquia suprema de Oropesa. Crujiente, eterno y de 24 quilates puros.',
    },

    // --- 6 Coleccionables ocultos por el mundo (recogibles en 3D + 500€ c/u) ---
    {
      id: 'oculto_boina_garcia',
      tipo: 'oculto',
      nombre: 'Boina Blindada de Don García',
      icono: '🎩',
      recompensa: 500,
      coords: { x: 18, z: -62 },
      pista: 'Cerca de los muros antiguos junto a la zona del Castillo.',
      lore: 'Resistió tres granizadas históricas y una discusión sobre lindes en 1998.',
    },
    {
      id: 'oculto_rulo_charo',
      tipo: 'oculto',
      nombre: 'Rulo Turbo de La Charo',
      icono: '💈',
      recompensa: 500,
      coords: { x: 142, z: 68 },
      pista: 'Escondido por el barrio donde La Charo controla los cotilleos.',
      lore: 'Aerodinámica pura: da volumen al pelo y 15 caballos extra en recta.',
    },
    {
      id: 'oculto_servilleta_sagrada',
      tipo: 'oculto',
      nombre: 'Servilleta de Grasa Sagrada',
      icono: '🍽️',
      recompensa: 500,
      coords: { x: -45, z: 54 },
      pista: 'Rondando la zona de bares y tapas del centro de Oropesa.',
      lore: 'Un mapa rudimentario del robo está dibujado con salsa brava en una esquina.',
    },
    {
      id: 'oculto_silbato_pistas',
      tipo: 'oculto',
      nombre: 'Silbato de Oro del Árbitro',
      icono: '📯',
      recompensa: 500,
      coords: { x: 932, z: -435 },
      pista: 'En una esquina exterior de las pistas de fútbol sala (917, -421).',
      lore: 'El árbitro lo tiró y salió corriendo cuando vio llegar a los de Lagartera.',
    },
    {
      id: 'oculto_pendrive_remix',
      tipo: 'oculto',
      nombre: 'Pendrive con el Remix Prohibido',
      icono: '💾',
      recompensa: 500,
      coords: { x: -290, z: -40 },
      pista: 'Abandonado a medio camino hacia Lagartera, al oeste.',
      lore: 'Mezcla pasodobles con hardcore a 190 BPM. Clasificado como arma acústica.',
    },
    {
      id: 'oculto_gafas_apocalipsis',
      tipo: 'oculto',
      nombre: 'Gafas LED de DJ Apocalipsis',
      icono: '🕶️',
      recompensa: 500,
      coords: { x: -610, z: 45 },
      pista: 'En las inmediaciones de la entrada de Lagartera, al extremo oeste.',
      lore: 'Proyectan ecualizadores verdes aunque estés en mitad de un olivar.',
    },
  ];

  // ==========================================================================
  // 5. LOS 8 CAPÍTULOS DE "LA CRÓNICA DEL TORREZNO DE ORO"
  // ==========================================================================
  const CAPITULOS = [
    {
      id: 1,
      titulo: 'Capítulo 1: El Chivato del Castillo',
      personaje: 'Don García',
      dinero: 800,
      propiedadId: null,
      coleccionableId: 'col_receta_adobo',
      intro:
        'Don García: "¡Chaval, despierta! Han robado el Torrezno de Oro del pueblo. Un chivato escondió un sobre cifrado junto al Castillo antes de desaparecer. Tráemelo antes de que los de Lagartera lo encuentren."',
      cierre:
        'Don García: "¡Bien jugado! Aquí pone que detrás de todo está DJ Apocalipsis, El Emperador del Subgrave. Quédate este dinero y la vieja Receta del Adobo."',
      pasos: [
        {
          texto: 'Habla con Don García en el centro de Oropesa',
          x: 20,
          z: -15,
          radio: 10,
          dialogo: 'Don García: "El sobre del chivato está escondido junto a la muralla norte. ¡Corre!"',
        },
        {
          texto: 'Recupera el sobre cifrado del chivato',
          x: -25,
          z: -95,
          radio: 9,
          dialogo: 'Has recuperado el sobre cifrado. Vuelve a entregárselo a Don García.',
        },
        {
          texto: 'Entrega las pruebas a Don García',
          x: 20,
          z: -15,
          radio: 10,
        },
      ],
    },
    {
      id: 2,
      titulo: 'Capítulo 2: Aguardiente Cuántico',
      personaje: 'Don García',
      dinero: 1200,
      propiedadId: 'bodega_garcia',
      coleccionableId: 'col_garrafa_cuantica',
      intro:
        'Don García: "Para sacar información a los contactos nocturnos necesitamos tres garrafas de mi Aguardiente Cuántico. Están escondidas en los depósitos secretos del pueblo. ¡Que no se te caiga ni una gota!"',
      cierre:
        'Don García: "¡Oro líquido! Como te has portado, te cedo las llaves de mi Bodega Clandestina. Te dará pasta cada minuto."',
      pasos: [
        {
          texto: 'Recoge la 1ª garrafa de Aguardiente Cuántico (Zona Norte)',
          x: 95,
          z: -130,
          radio: 9,
          dialogo: '1/3 garrafas recogidas. ¡Quema solo con olerla!',
        },
        {
          texto: 'Recoge la 2ª garrafa de Aguardiente Cuántico (Plaza / Bares)',
          x: -60,
          z: 35,
          radio: 9,
          dialogo: '2/3 garrafas recogidas. Solo falta la última en la salida este.',
        },
        {
          texto: 'Recoge la 3ª garrafa de Aguardiente Cuántico (Salida Este)',
          x: 220,
          z: -30,
          radio: 9,
          dialogo: '¡3/3 garrafas listas! Llévaselas a la bodega de Don García.',
        },
        {
          texto: 'Entrega el cargamento en la Bodega de Don García',
          x: 45,
          z: -38,
          radio: 10,
        },
      ],
    },
    {
      id: 3,
      titulo: 'Capítulo 3: La Red del Visillo',
      personaje: 'La Charo',
      dinero: 1500,
      propiedadId: null,
      coleccionableId: 'col_prismaticos_charo',
      intro:
        'La Charo: "¿Que buscas a los secuaces de DJ Apocalipsis? Cariño, en Oropesa no se mueve ni una mosca sin que yo lo sepa. Haz mi ruta del cotilleo por los 3 puntos calientes y te saco hasta la matrícula de su furgoneta."',
      cierre:
        'La Charo: "¡Lo sabía! Están moviendo altavoces robados por la comarcal. Toma tu parte y estos prismáticos tácticos."',
      pasos: [
        {
          texto: 'Reúnete con La Charo en su esquina de operaciones',
          x: 150,
          z: 80,
          radio: 10,
          dialogo: 'La Charo: "Apunta: panadería, fuente vieja y rotonda sur. Escucha todo y vuelve."',
        },
        {
          texto: 'Recoge el rumor #1 cerca de la panadería',
          x: 80,
          z: 140,
          radio: 10,
          dialogo: 'Vecina #1: "Anoche pasó una furgoneta negra pitando reggaetón hacia las afueras..."',
        },
        {
          texto: 'Recoge el rumor #2 en la fuente vieja',
          x: -95,
          z: 120,
          radio: 10,
          dialogo: 'Vecina #2: "¡Llevaban bafles gigantes con el logo de DJ Apocalipsis!"',
        },
        {
          texto: 'Recoge el rumor #3 en el mirador sur',
          x: 30,
          z: 240,
          radio: 10,
          dialogo: 'Vecina #3: "Escondieron tres alijos por la comarcal. ¡Cuéntaselo a La Charo!"',
        },
        {
          texto: 'Informa a La Charo de todos los cotilleos',
          x: 150,
          z: 80,
          radio: 10,
        },
      ],
    },
    {
      id: 4,
      titulo: 'Capítulo 4: Contrabando en la Comarcal',
      personaje: 'La Charo',
      dinero: 2200,
      propiedadId: 'taller_charo',
      coleccionableId: 'col_cassette_oro',
      intro:
        'La Charo: "¡Al loro! Los matones de DJ Apocalipsis han dejado 3 alijos de contrabando repartidos por las afueras para montar su macro-verbena. ¡Intercepta los 3 paquetes antes de que los recojan y tráemelos al taller!"',
      cierre:
        'La Charo: "¡Menudo golpe les hemos dado! El Taller & Peluquería Turbo ahora es socio tuyo: cobra cada minuto y pásate cuando quieras para curarte al 100%."',
      pasos: [
        {
          texto: 'Intercepta el alijo #1 en el cruce oeste',
          x: -185,
          z: -60,
          radio: 11,
          dialogo: 'Alijo #1 requisado: amplificadores pirateados de Lagartera.',
        },
        {
          texto: 'Intercepta el alijo #2 en el polígono / camino norte',
          x: 310,
          z: -210,
          radio: 11,
          dialogo: 'Alijo #2 requisado: focos láser y cables de alta tensión.',
        },
        {
          texto: 'Intercepta el alijo #3 cerca del desvío a las pistas',
          x: 580,
          z: -290,
          radio: 11,
          dialogo: '¡Alijo #3 requisado! Entre las cajas hay una nota: "La llave está en el derbi de las pistas".',
        },
        {
          texto: 'Lleva el botín al Taller Turbo de La Charo',
          x: 185,
          z: 95,
          radio: 11,
        },
      ],
    },
    {
      id: 5,
      titulo: 'Capítulo 5: El Derbi del Siglo',
      personaje: 'Don García & La Charo',
      dinero: 2800,
      propiedadId: null,
      coleccionableId: 'col_balon_derbi',
      intro:
        'Don García: "El lugarteniente de DJ Apocalipsis tiene la llave del recinto de Lagartera y se cree el rey de las pistas de fútbol sala (917, -421). ¡Baja allí, dales un repaso en las dos porterías y quítale la llave!"',
      cierre:
        'La Charo: "¡Goleada histórica en (917, -421)! Ya tenemos la llave de acceso a la zona de Lagartera."',
      pasos: [
        {
          texto: 'Acude a las pistas de fútbol sala (917, -421)',
          x: 917,
          z: -421,
          radio: 14,
          dialogo: 'Matón de Lagartera: "¿El Torrezno? Si quieres la llave, ¡hazte el circuito de las dos áreas!"',
        },
        {
          texto: 'Clava el primer gol en el fondo norte de las pistas',
          x: 932,
          z: -435,
          radio: 8,
          dialogo: '¡GOLAZO! 1-0 para Oropesa. Ahora remata en la portería contraria.',
        },
        {
          texto: 'Clava el gol definitivo en el fondo sur de las pistas',
          x: 902,
          z: -407,
          radio: 8,
          dialogo: '¡2-0 y humillación! El capitán rival suelta la llave maestra en el centro del campo.',
        },
        {
          texto: 'Recoge la llave maestra en el centro de la pista',
          x: 917,
          z: -421,
          radio: 8,
        },
      ],
    },
    {
      id: 6,
      titulo: 'Capítulo 6: Apagón en la Subestación',
      personaje: 'Don García',
      dinero: 3500,
      propiedadId: 'chiringuito_pistas',
      coleccionableId: 'col_fusible_10kw',
      intro:
        'Don García: "Antes de cruzar a Lagartera hay un problema: DJ Apocalipsis ha montado un muro de subgraves que te tumba el coche si te acercas. Sabotea los 3 generadores clandestinos que alimentan la línea eléctrica."',
      cierre:
        'Don García: "¡Apagón total! Su escudo acústico ha caído. Además, el dueño del Chiringuito de las Pistas te ha cedido el negocio como agradecimiento."',
      pasos: [
        {
          texto: 'Sabotea el Generador #1 (Torreta Norte)',
          x: -220,
          z: -195,
          radio: 11,
          dialogo: '¡CHISPAZO! Generador #1 fuera de combate (1/3).',
        },
        {
          texto: 'Sabotea el Generador #2 (Cruce de la Carretera)',
          x: -360,
          z: 10,
          radio: 11,
          dialogo: '¡BUM! Generador #2 destruido (2/3). Los graves de Lagartera ya tartamudean.',
        },
        {
          texto: 'Sabotea el Generador #3 (Subestación Sur)',
          x: -440,
          z: 175,
          radio: 11,
          dialogo: '¡3/3 generadores saboteados! Vuelve al punto de reunión con Don García.',
        },
        {
          texto: 'Confirma el apagón con Don García',
          x: 45,
          z: -38,
          radio: 12,
        },
      ],
    },
    {
      id: 7,
      titulo: 'Capítulo 7: El Asedio a la Verbena',
      personaje: 'La Charo',
      dinero: 4500,
      propiedadId: null,
      coleccionableId: 'col_vinilo_maldito',
      intro:
        'La Charo: "¡Esto ya es personal! Hemos localizado la entrada del bastión de Lagartera al extremo oeste. Quema las 3 torres de bafles perimetrales para dejar a DJ Apocalipsis sin defensa."',
      cierre:
        'La Charo: "¡Las torres están ardiendo! DJ Apocalipsis está furioso en su cabina principal. Prepárate para el asalto final."',
      pasos: [
        {
          texto: 'Quema la Torre de Bafles Norte en Lagartera',
          x: -590,
          z: -95,
          radio: 12,
          dialogo: '¡Torre Norte en llamas! (1/3) — DJ Apocalipsis grita por megafonía.',
        },
        {
          texto: 'Quema la Torre de Bafles Central en Lagartera',
          x: -660,
          z: 20,
          radio: 12,
          dialogo: '¡Torre Central calcinada! (2/3) — Solo queda una torre en el flanco sur.',
        },
        {
          texto: 'Quema la Torre de Bafles Sur en Lagartera',
          x: -610,
          z: 145,
          radio: 12,
          dialogo: '¡3/3 torres reducidas a cenizas! Recoge el Vinilo Maldito entre los restos.',
        },
      ],
    },
    {
      id: 8,
      titulo: 'Capítulo 8: La Caída de DJ Apocalipsis',
      personaje: 'Don García & La Charo',
      dinero: 15000,
      propiedadId: 'disco_torrezno',
      coleccionableId: 'col_torrezno_oro',
      esFinal: true,
      intro:
        'Don García & La Charo: "¡Llegó la hora! Entra en el corazón de Lagartera, destroza la Mega-Cabina de DJ Apocalipsis, El Emperador del Subgrave, recupera el Torrezno de Oro y devuélvelo triunfal a Oropesa."',
      cierre:
        '¡LEYENDA DE OROPESA! Has derrotado a DJ Apocalipsis, devuelto el Torrezno de Oro al pueblo, ganado 15.000€ y te has quedado con la Sala Imperial "El Torrezno de Oro" (1.500 €/min).',
      pasos: [
        {
          texto: 'Asalta el escenario de DJ Apocalipsis en Lagartera',
          x: -740,
          z: 10,
          radio: 14,
          dialogo:
            'DJ Apocalipsis: "¡NADIE APAGA MI VERBENA! ¡Siente los 50.000 vatios de Lagartera!"',
        },
        {
          texto: 'Destruye el núcleo de la Mega-Cabina (Mesa Suprema)',
          x: -765,
          z: 35,
          radio: 10,
          dialogo:
            '¡CRACK-BUM! La mesa explota en confeti y chispas. DJ Apocalipsis huye en patinete.',
        },
        {
          texto: 'Recoge el Torrezno de Oro del altar sónico',
          x: -750,
          z: -15,
          radio: 10,
          dialogo:
            '¡Tienes el TORREZNO DE ORO en tus manos! Regresa al centro de Oropesa para celebrarlo.',
        },
        {
          texto: 'Devuelve el Torrezno de Oro a Don García y La Charo en Oropesa',
          x: 20,
          z: -15,
          radio: 13,
        },
      ],
    },
  ];

  // ==========================================================================
  // 6. ESTADO PERSISTENTE (localStorage)
  // ==========================================================================
  function createDefaultState() {
    return {
      activa: false,
      capituloIdx: 0, // 0..7 (8 = historia completada)
      pasoIdx: 0,
      completada: false,
      propiedades: [], // ids de PROPIEDADES desbloqueadas
      coleccionables: [], // ids de COLECCIONABLES obtenidos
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
      const parsed = JSON.parse(raw);
      return Object.assign(createDefaultState(), parsed);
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
  // 7. MARCADORES 3D EN THREE.JS (OBJETIVO, COLECCIONABLES Y PROPIEDADES)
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

    crearMarcadorObjetivo(x, z, colorHex = 0xfacc15) {
      const T = this.getTHREE();
      const root = this.ensureGroup();
      if (!T || !root) return;

      this.limpiarObjetivo();

      const g = new T.Group();
      g.position.set(x, 0, z);

      // Anillo brillante en el suelo
      const ringGeo = new T.RingGeometry(2.2, 3.2, 32);
      const ringMat = new T.MeshBasicMaterial({
        color: colorHex,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const ring = new T.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.25;
      g.add(ring);

      // Haz vertical visible desde lejos
      const beamGeo = new T.CylinderGeometry(0.45, 1.3, 42, 16, 1, true);
      const beamMat = new T.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.24,
        side: T.DoubleSide,
        depthWrite: false,
      });
      const beam = new T.Mesh(beamGeo, beamMat);
      beam.position.y = 21;
      g.add(beam);

      // Rombo flotante
      const octGeo = new T.OctahedronGeometry(1.1, 0);
      const octMat = new T.MeshBasicMaterial({ color: 0xffffff, wireframe: false });
      const oct = new T.Mesh(octGeo, octMat);
      oct.position.y = 3.2;
      oct.userData.esFlotante = true;
      g.add(oct);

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

      const ocultos = COLECCIONABLES.filter((c) => c.tipo === 'oculto');
      for (const col of ocultos) {
        const yaRecogido = state.coleccionables.includes(col.id);
        const existe = this.mallasColeccionables.has(col.id);

        if (yaRecogido && existe) {
          root.remove(this.mallasColeccionables.get(col.id));
          this.mallasColeccionables.delete(col.id);
        } else if (!yaRecogido && !existe) {
          const g = new T.Group();
          g.position.set(col.coords.x, 1.6, col.coords.z);

          const gem = new T.Mesh(
            new T.IcosahedronGeometry(0.85, 0),
            new T.MeshBasicMaterial({ color: 0x38bdf8 })
          );
          const halo = new T.Mesh(
            new T.TorusGeometry(1.3, 0.08, 10, 24),
            new T.MeshBasicMaterial({ color: 0xfacc15 })
          );
          halo.rotation.x = Math.PI / 2;

          g.add(gem);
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
        const desbloqueada = state.propiedades.includes(prop.id);
        if (desbloqueada && !this.mallasPropiedades.has(prop.id)) {
          const g = new T.Group();
          g.position.set(prop.coords.x, 0.2, prop.coords.z);

          const ring = new T.Mesh(
            new T.RingGeometry(2.6, 3.3, 28),
            new T.MeshBasicMaterial({
              color: prop.color,
              side: T.DoubleSide,
              transparent: true,
              opacity: 0.75,
            })
          );
          ring.rotation.x = -Math.PI / 2;
          g.add(ring);

          const pillar = new T.Mesh(
            new T.CylinderGeometry(0.25, 0.25, 10, 10),
            new T.MeshBasicMaterial({
              color: prop.color,
              transparent: true,
              opacity: 0.25,
            })
          );
          pillar.position.y = 5;
          g.add(pillar);

          root.add(g);
          this.mallasPropiedades.set(prop.id, g);
        }
      }
    },

    animar(t) {
      if (this.marcadorObjetivo) {
        this.marcadorObjetivo.children.forEach((child) => {
          if (child.userData && child.userData.esFlotante) {
            child.rotation.y = t * 2.2;
            child.position.y = 3.2 + Math.sin(t * 3.5) * 0.45;
          }
        });
      }
      this.mallasColeccionables.forEach((g) => {
        g.rotation.y = t * 1.8;
        g.position.y = 1.6 + Math.sin(t * 3.0) * 0.3;
      });
    },
  };

  // ==========================================================================
  // 8. LÓGICA PRINCIPAL DE MISIONES, PROPIEDADES Y COLECCIONABLES
  // ==========================================================================
  const Historia = {
    getCapituloActual() {
      if (state.completada || state.capituloIdx >= CAPITULOS.length) return null;
      return CAPITULOS[state.capituloIdx];
    },

    getPasoActual() {
      const cap = this.getCapituloActual();
      if (!cap) return null;
      return cap.pasos[state.pasoIdx] || null;
    },

    iniciarOContinuar() {
      if (state.completada) {
        UI.toastInfo('Ya completaste "La Crónica del Torrezno de Oro". ¡Busca los coleccionables ocultos o disfruta tus propiedades!');
        return;
      }
      state.activa = true;
      saveState();

      const cap = this.getCapituloActual();
      const paso = this.getPasoActual();
      if (cap && paso) {
        World3D.crearMarcadorObjetivo(paso.x, paso.z, cap.esFinal ? 0xef4444 : 0xfacc15);
        UI.mostrarDialogo(cap.personaje, cap.intro, cap.titulo);
        AudioFX.pasoCompletado();
      }
      UI.actualizarTracker();
      UI.renderModal();
    },

    avanzarPaso() {
      if (enTransicion || !state.activa || state.completada) return;
      const cap = this.getCapituloActual();
      const paso = this.getPasoActual();
      if (!cap || !paso) return;

      enTransicion = true;
      try {
        if (paso.dialogo) {
          UI.mostrarDialogo(cap.personaje, paso.dialogo, cap.titulo);
        }

        const esUltimoPaso = state.pasoIdx >= cap.pasos.length - 1;
        if (!esUltimoPaso) {
          state.pasoIdx += 1;
          saveState();
          AudioFX.pasoCompletado();
          const siguiente = this.getPasoActual();
          if (siguiente) {
            World3D.crearMarcadorObjetivo(siguiente.x, siguiente.z, cap.esFinal ? 0xef4444 : 0xfacc15);
          }
        } else {
          this.completarCapitulo(cap);
        }
      } finally {
        setTimeout(() => {
          enTransicion = false;
        }, 450);
      }

      UI.actualizarTracker();
      UI.renderModal();
    },

    completarCapitulo(cap) {
      World3D.limpiarObjetivo();

      // 1. Entregar dinero de forma blindada
      Bridge.entregarDinero(cap.dinero, cap.titulo);
      state.totalGanadoHistoria += cap.dinero;

      // 2. Desbloquear propiedad especial si corresponde
      let propDesbloqueada = null;
      if (cap.propiedadId && !state.propiedades.includes(cap.propiedadId)) {
        state.propiedades.push(cap.propiedadId);
        propDesbloqueada = PROPIEDADES.find((p) => p.id === cap.propiedadId) || null;
        if (propDesbloqueada) {
          Bridge.registrarPropiedadEnMotor(propDesbloqueada);
          setTimeout(() => AudioFX.propiedad(), 650);
        }
      }

      // 3. Otorgar coleccionable/reliquia del capítulo
      let colDesbloqueado = null;
      if (cap.coleccionableId && !state.coleccionables.includes(cap.coleccionableId)) {
        state.coleccionables.push(cap.coleccionableId);
        colDesbloqueado = COLECCIONABLES.find((c) => c.id === cap.coleccionableId) || null;
      }

      // 4. Avanzar al siguiente capítulo o finalizar historia
      state.capituloIdx += 1;
      state.pasoIdx = 0;

      if (state.capituloIdx >= CAPITULOS.length) {
        state.completada = true;
        state.activa = false;
      }
      saveState();

      // 5. Reproducir fanfarria de misión completada
      AudioFX.misionCompletada(Boolean(cap.esFinal));

      // 6. Banner épico estilo GTA + diálogo de cierre
      UI.mostrarBannerMisionSuperada(cap, propDesbloqueada, colDesbloqueado);
      UI.mostrarDialogo(cap.personaje, cap.cierre, `${cap.titulo} — ¡COMPLETADO!`);

      // 7. Verificar si completó los 14 coleccionables
      this.verificarColeccionCompleta();

      // 8. Preparar automáticamente el siguiente capítulo tras unos segundos
      World3D.sincronizarPropiedades();
      if (!state.completada && state.activa) {
        const sigCap = this.getCapituloActual();
        const sigPaso = this.getPasoActual();
        if (sigCap && sigPaso) {
          World3D.crearMarcadorObjetivo(sigPaso.x, sigPaso.z, sigCap.esFinal ? 0xef4444 : 0xfacc15);
          setTimeout(() => {
            UI.mostrarDialogo(sigCap.personaje, sigCap.intro, sigCap.titulo);
            UI.actualizarTracker();
          }, 5200);
        }
      }
    },

    recogerColeccionableOculto(col) {
      if (state.coleccionables.includes(col.id)) return;
      state.coleccionables.push(col.id);
      saveState();

      AudioFX.coleccionable();
      if (col.recompensa) {
        Bridge.entregarDinero(col.recompensa, `Coleccionable: ${col.nombre}`);
        state.totalGanadoHistoria += col.recompensa;
      }

      UI.toastInfo(`${col.icono} ¡Coleccionable encontrado! ${col.nombre} (+${col.recompensa} €)`);
      World3D.sincronizarColeccionables();
      this.verificarColeccionCompleta();
      UI.actualizarTracker();
      UI.renderModal();
    },

    verificarColeccionCompleta() {
      if (state.bonusMaestroCobrado) return;
      if (state.coleccionables.length >= COLECCIONABLES.length) {
        state.bonusMaestroCobrado = true;
        saveState();
        setTimeout(() => {
          AudioFX.misionCompletada(true);
          Bridge.entregarDinero(10000, 'Colección Completa (14/14)');
          state.totalGanadoHistoria += 10000;
          saveState();
          UI.toastInfo('🏆 ¡COLECCIÓN 14/14 COMPLETA! +10.000 € y título "Leyenda Absoluta de Oropesa"');
        }, 1200);
      }
    },

    getIngresosPorMinuto() {
      return PROPIEDADES.reduce((acc, p) => {
        return acc + (state.propiedades.includes(p.id) ? p.ingresoMinuto : 0);
      }, 0);
    },

    procesarRentasPropiedades() {
      const ingresoMin = this.getIngresosPorMinuto();
      if (ingresoMin <= 0) {
        state.ultimoCobroRenta = Date.now();
        return;
      }
      const ahora = Date.now();
      const transcurrido = ahora - (state.ultimoCobroRenta || ahora);
      if (transcurrido >= 60000) {
        const minutos = Math.min(5, Math.floor(transcurrido / 60000)); // tope 5 min por lote
        const totalCobro = ingresoMin * minutos;
        state.ultimoCobroRenta = ahora;
        state.totalRentasCobradas += totalCobro;
        saveState();

        AudioFX.propiedad();
        Bridge.entregarDinero(totalCobro, `Rentas de propiedades (${state.propiedades.length})`);
        UI.actualizarTracker();
      }
    },

    tick() {
      const nowSec = performance.now() * 0.001;
      Bridge.drenarDineroPendiente();
      World3D.sincronizarColeccionables();
      World3D.sincronizarPropiedades();
      World3D.animar(nowSec);
      this.procesarRentasPropiedades();

      const pos = Bridge.getPlayerPos();
      if (!pos) return;

      // 1. Comprobar proximidad al objetivo de la misión activa
      if (state.activa && !state.completada) {
        const paso = this.getPasoActual();
        if (paso) {
          const dist = Math.hypot(pos.x - paso.x, pos.z - paso.z);
          UI.actualizarDistancia(dist);
          if (dist <= (paso.radio || 10)) {
            this.avanzarPaso();
          }
        }
      }

      // 2. Comprobar proximidad a coleccionables ocultos
      for (const col of COLECCIONABLES) {
        if (col.tipo !== 'oculto' || state.coleccionables.includes(col.id)) continue;
        const dCol = Math.hypot(pos.x - col.coords.x, pos.z - col.coords.z);
        if (dCol <= 6.0) {
          this.recogerColeccionableOculto(col);
        }
      }

      // 3. Beneficio especial de propiedades curativas al pasar cerca
      if (Date.now() - ultimaCuraProp > 15000) {
        for (const prop of PROPIEDADES) {
          if (!prop.curaAlVisitar || !state.propiedades.includes(prop.id)) continue;
          const dProp = Math.hypot(pos.x - prop.coords.x, pos.z - prop.coords.z);
          if (dProp <= 9.0) {
            ultimaCuraProp = Date.now();
            Bridge.curarJugador(100);
            UI.toastInfo(`${prop.icono} ${prop.nombre}: ¡Salud restaurada al 100%!`);
          }
        }
      }
    },

    reiniciar() {
      World3D.limpiarObjetivo();
      state = createDefaultState();
      saveState();
      World3D.sincronizarColeccionables();
      UI.actualizarTracker();
      UI.renderModal();
      UI.toastInfo('Progreso de "La Crónica del Torrezno de Oro" reiniciado.');
    },
  };

  // ==========================================================================
  // 9. INTERFAZ HUD, BANNER DE MISIÓN Y DIARIO (TECLA H)
  // ==========================================================================
  const UI = {
    elTracker: null,
    elDialogo: null,
    elBanner: null,
    elModal: null,
    elToasts: null,
    tabActiva: 'historia',
    dialogoTimer: null,

    init() {
      this.inyectarEstilos();
      this.crearElementos();
      this.actualizarTracker();

      window.addEventListener('keydown', (e) => {
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        if (e.key === 'h' || e.key === 'H') {
          this.toggleModal();
        }
      });
    },

    inyectarEstilos() {
      const style = document.createElement('style');
      style.id = 'osl-historia-styles';
      style.textContent = `
        #osl-hist-tracker {
          position: fixed; top: 14px; right: 14px; z-index: 9500;
          width: 300px; max-width: calc(100vw - 28px);
          background: rgba(15, 18, 28, 0.88); color: #f8fafc;
          border: 1px solid rgba(250, 204, 21, 0.55); border-radius: 12px;
          padding: 11px 13px; font-family: 'Segoe UI', system-ui, sans-serif;
          box-shadow: 0 10px 28px rgba(0,0,0,0.45); backdrop-filter: blur(8px);
        }
        #osl-hist-tracker .ht-head {
          display: flex; align-items: center; justify-content: space-between;
          gap: 8px; margin-bottom: 6px;
        }
        #osl-hist-tracker .ht-title {
          font-size: 12px; font-weight: 800; letter-spacing: 0.4px;
          color: #facc15; text-transform: uppercase;
        }
        #osl-hist-tracker .ht-btn {
          background: rgba(250, 204, 21, 0.16); color: #fde047;
          border: 1px solid rgba(250, 204, 21, 0.4); border-radius: 6px;
          padding: 3px 8px; font-size: 11px; font-weight: 700; cursor: pointer;
        }
        #osl-hist-tracker .ht-btn:hover { background: rgba(250, 204, 21, 0.3); }
        #osl-hist-tracker .ht-obj { font-size: 13px; line-height: 1.35; color: #e2e8f0; }
        #osl-hist-tracker .ht-meta {
          margin-top: 7px; display: flex; justify-content: space-between;
          font-size: 11px; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.08);
          padding-top: 6px;
        }
        #osl-hist-dialogo {
          position: fixed; bottom: 26px; left: 50%; transform: translateX(-50%);
          z-index: 9600; width: 640px; max-width: calc(100vw - 32px);
          background: linear-gradient(135deg, rgba(15,23,42,0.96), rgba(30,27,75,0.94));
          color: #f8fafc; border: 2px solid #facc15; border-radius: 14px;
          padding: 14px 18px; font-family: 'Segoe UI', system-ui, sans-serif;
          box-shadow: 0 18px 40px rgba(0,0,0,0.65); display: none;
        }
        #osl-hist-dialogo .hd-npc {
          font-size: 12px; font-weight: 800; color: #facc15;
          text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 4px;
        }
        #osl-hist-dialogo .hd-txt { font-size: 14px; line-height: 1.45; }
        #osl-hist-banner {
          position: fixed; top: 18%; left: 50%; transform: translate(-50%, -20px) scale(0.92);
          z-index: 9800; min-width: 340px; max-width: 90vw;
          background: radial-gradient(circle at top, rgba(45,35,10,0.97), rgba(10,12,20,0.96));
          border: 2px solid #facc15; border-radius: 16px; padding: 22px 28px;
          text-align: center; color: #fff; font-family: 'Segoe UI', system-ui, sans-serif;
          box-shadow: 0 0 45px rgba(250, 204, 21, 0.35);
          opacity: 0; pointer-events: none; transition: all 0.35s ease;
        }
        #osl-hist-banner.visible { opacity: 1; transform: translate(-50%, 0) scale(1); }
        #osl-hist-banner .hb-sup {
          font-size: 26px; font-weight: 900; color: #facc15;
          letter-spacing: 1.5px; text-shadow: 0 2px 12px rgba(250,204,21,0.5);
        }
        #osl-hist-banner .hb-sub { font-size: 14px; color: #e2e8f0; margin-top: 4px; }
        #osl-hist-banner .hb-recomp {
          margin-top: 12px; display: flex; flex-direction: column; gap: 5px;
          font-size: 14px; font-weight: 700;
        }
        #osl-hist-toasts {
          position: fixed; top: 155px; right: 14px; z-index: 9700;
          display: flex; flex-direction: column; gap: 8px; pointer-events: none;
        }
        .osl-toast {
          background: rgba(15, 23, 42, 0.94); color: #f8fafc;
          border-left: 4px solid #22c55e; border-radius: 8px;
          padding: 9px 13px; font-size: 13px; font-weight: 700;
          font-family: 'Segoe UI', system-ui, sans-serif;
          box-shadow: 0 6px 18px rgba(0,0,0,0.45);
          animation: oslSlideIn 0.25s ease;
        }
        .osl-toast.info { border-left-color: #38bdf8; }
        @keyframes oslSlideIn {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        #osl-hist-modal {
          position: fixed; inset: 0; z-index: 9900;
          background: rgba(2, 6, 23, 0.78); backdrop-filter: blur(6px);
          display: none; align-items: center; justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
        }
        #osl-hist-modal.open { display: flex; }
        #osl-hist-modal .hm-box {
          width: 760px; max-width: 94vw; max-height: 86vh; overflow-y: auto;
          background: #0f172a; color: #f8fafc; border: 1px solid rgba(250,204,21,0.5);
          border-radius: 16px; padding: 20px; box-shadow: 0 25px 60px rgba(0,0,0,0.7);
        }
        .hm-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
        .hm-top h2 { margin: 0; font-size: 19px; color: #facc15; }
        .hm-tabs { display: flex; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; }
        .hm-tab {
          background: #1e293b; color: #cbd5e1; border: 1px solid #334155;
          border-radius: 8px; padding: 7px 14px; font-weight: 700; cursor: pointer;
        }
        .hm-tab.active { background: #facc15; color: #0f172a; border-color: #facc15; }
        .hm-card {
          background: #1e293b; border: 1px solid #334155; border-radius: 10px;
          padding: 12px 14px; margin-bottom: 10px;
        }
        .hm-card.done { border-color: #22c55e; }
        .hm-card.current { border-color: #facc15; background: rgba(250,204,21,0.08); }
        .hm-badge {
          display: inline-block; padding: 2px 8px; border-radius: 999px;
          font-size: 11px; font-weight: 700; margin-right: 6px;
        }
        .hm-badge.ok { background: rgba(34,197,94,0.2); color: #4ade80; }
        .hm-badge.gold { background: rgba(250,204,21,0.2); color: #fde047; }
        .hm-badge.lock { background: rgba(148,163,184,0.2); color: #94a3b8; }
        .hm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
        .hm-action {
          background: #facc15; color: #0f172a; border: none; border-radius: 8px;
          padding: 8px 14px; font-weight: 800; cursor: pointer; font-size: 13px;
        }
        .hm-action.sec { background: #334155; color: #f8fafc; }
      `;
      document.head.appendChild(style);
    },

    crearElementos() {
      this.elTracker = document.createElement('div');
      this.elTracker.id = 'osl-hist-tracker';
      document.body.appendChild(this.elTracker);

      this.elDialogo = document.createElement('div');
      this.elDialogo.id = 'osl-hist-dialogo';
      document.body.appendChild(this.elDialogo);

      this.elBanner = document.createElement('div');
      this.elBanner.id = 'osl-hist-banner';
      document.body.appendChild(this.elBanner);

      this.elToasts = document.createElement('div');
      this.elToasts.id = 'osl-hist-toasts';
      document.body.appendChild(this.elToasts);

      this.elModal = document.createElement('div');
      this.elModal.id = 'osl-hist-modal';
      this.elModal.addEventListener('click', (e) => {
        if (e.target === this.elModal) this.toggleModal(false);
      });
      document.body.appendChild(this.elModal);
    },

    actualizarTracker() {
      if (!this.elTracker) return;
      const cap = Historia.getCapituloActual();
      const paso = Historia.getPasoActual();
      const rentas = Historia.getIngresosPorMinuto();
      const cols = `${state.coleccionables.length}/${COLECCIONABLES.length}`;

      let cuerpo = '';
      if (state.completada) {
        cuerpo = `<div class="ht-obj">👑 Historia completada (8/8). ¡Disfruta tus negocios y completa los coleccionables!</div>`;
      } else if (!state.activa) {
        cuerpo = `
          <div class="ht-obj"><b>${cap.titulo}</b><br>Habla con <b>${cap.personaje}</b> para empezar.</div>
          <div style="margin-top:8px;">
            <button class="ht-btn" id="osl-btn-start">▶ Iniciar Historia</button>
          </div>
        `;
      } else {
        cuerpo = `
          <div class="ht-obj">
            <div style="color:#fde047;font-weight:700;font-size:12px;">${cap.titulo} (${state.pasoIdx + 1}/${cap.pasos.length})</div>
            <div>${paso.texto}</div>
            <div id="osl-hist-dist" style="color:#38bdf8;font-size:12px;margin-top:3px;">📍 Calculando distancia...</div>
          </div>
        `;
      }

      this.elTracker.innerHTML = `
        <div class="ht-head">
          <span class="ht-title">🥓 Crónica del Torrezno</span>
          <button class="ht-btn" id="osl-btn-diario">Diario [H]</button>
        </div>
        ${cuerpo}
        <div class="ht-meta">
          <span>🏢 ${state.propiedades.length}/${PROPIEDADES.length} (+${rentas}€/m)</span>
          <span>🏆 ${cols}</span>
        </div>
      `;

      const btnDiario = this.elTracker.querySelector('#osl-btn-diario');
      if (btnDiario) btnDiario.onclick = () => this.toggleModal();
      const btnStart = this.elTracker.querySelector('#osl-btn-start');
      if (btnStart) btnStart.onclick = () => Historia.iniciarOContinuar();
    },

    actualizarDistancia(dist) {
      const el = document.getElementById('osl-hist-dist');
      if (el) {
        el.textContent = `📍 A ${Math.round(dist)} m del objetivo`;
      }
    },

    mostrarDialogo(personaje, texto, subtitulo = '') {
      if (!this.elDialogo) return;
      this.elDialogo.innerHTML = `
        <div class="hd-npc">💬 ${personaje}${subtitulo ? ` — ${subtitulo}` : ''}</div>
        <div class="hd-txt">${texto}</div>
      `;
      this.elDialogo.style.display = 'block';
      clearTimeout(this.dialogoTimer);
      this.dialogoTimer = setTimeout(() => {
        this.elDialogo.style.display = 'none';
      }, 7500);
    },

    mostrarBannerMisionSuperada(cap, prop, col) {
      if (!this.elBanner) return;
      const items = [`<div style="color:#4ade80;">💵 +${cap.dinero.toLocaleString('es-ES')} € entregados</div>`];
      if (prop) {
        items.push(`<div style="color:#f472b6;">🏢 Nueva Propiedad: ${prop.icono} ${prop.nombre} (+${prop.ingresoMinuto} €/min)</div>`);
      }
      if (col) {
        items.push(`<div style="color:#38bdf8;">🏆 Reliquia obtenida: ${col.icono} ${col.nombre}</div>`);
      }

      this.elBanner.innerHTML = `
        <div class="hb-sup">${cap.esFinal ? '¡HISTORIA COMPLETADA!' : '¡MISIÓN SUPERADA!'}</div>
        <div class="hb-sub">${cap.titulo}</div>
        <div class="hb-recomp">${items.join('')}</div>
      `;
      this.elBanner.classList.add('visible');
      setTimeout(() => this.elBanner.classList.remove('visible'), 4800);
    },

    toastDinero(monto, motivo) {
      const d = document.createElement('div');
      d.className = 'osl-toast';
      d.textContent = `💵 +${monto.toLocaleString('es-ES')} € — ${motivo}`;
      this.elToasts.appendChild(d);
      setTimeout(() => d.remove(), 4200);
    },

    toastInfo(texto) {
      const d = document.createElement('div');
      d.className = 'osl-toast info';
      d.textContent = texto;
      this.elToasts.appendChild(d);
      setTimeout(() => d.remove(), 4600);
    },

    toggleModal(forceState = null) {
      const open = forceState !== null ? forceState : !this.elModal.classList.contains('open');
      this.elModal.classList.toggle('open', open);
      if (open) this.renderModal();
    },

    renderModal() {
      if (!this.elModal || !this.elModal.classList.contains('open')) return;

      let contenido = '';

      if (this.tabActiva === 'historia') {
        contenido = CAPITULOS.map((cap, idx) => {
          const done = idx < state.capituloIdx || state.completada;
          const curr = idx === state.capituloIdx && !state.completada;
          const prop = PROPIEDADES.find((p) => p.id === cap.propiedadId);
          const col = COLECCIONABLES.find((c) => c.id === cap.coleccionableId);
          return `
            <div class="hm-card ${done ? 'done' : curr ? 'current' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <span class="hm-badge ${done ? 'ok' : curr ? 'gold' : 'lock'}">
                    ${done ? 'COMPLETADO' : curr ? 'EN CURSO' : 'BLOQUEADO'}
                  </span>
                  <b>${cap.titulo}</b>
                </div>
                <span style="color:#4ade80;font-weight:800;">+${cap.dinero.toLocaleString('es-ES')} €</span>
              </div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:6px;">
                <b>Personaje:</b> ${cap.personaje}
                ${prop ? ` · <b>Propiedad:</b> ${prop.icono} ${prop.nombre}` : ''}
                ${col ? ` · <b>Reliquia:</b> ${col.icono} ${col.nombre}` : ''}
              </div>
            </div>
          `;
        }).join('');
      } else if (this.tabActiva === 'propiedades') {
        const totalMin = Historia.getIngresosPorMinuto();
        contenido = `
          <div style="margin-bottom:12px;font-size:13px;color:#cbd5e1;">
            Ingresos pasivos actuales: <b style="color:#4ade80;">+${totalMin.toLocaleString('es-ES')} € / minuto</b>
            · Total cobrado en rentas: <b>${state.totalRentasCobradas.toLocaleString('es-ES')} €</b>
          </div>
          <div class="hm-grid">
            ${PROPIEDADES.map((p) => {
              const own = state.propiedades.includes(p.id);
              return `
                <div class="hm-card ${own ? 'done' : ''}">
                  <div style="font-size:16px;font-weight:800;">${p.icono} ${p.nombre}</div>
                  <div style="margin:6px 0;">
                    <span class="hm-badge ${own ? 'ok' : 'lock'}">${own ? 'EN PROPIEDAD' : `CAPÍTULO ${p.capitulo}`}</span>
                    <span class="hm-badge gold">+${p.ingresoMinuto} €/min</span>
                  </div>
                  <div style="font-size:12px;color:#cbd5e1;">${p.descripcion}</div>
                  <div style="font-size:11px;color:#38bdf8;margin-top:6px;">✨ ${p.beneficio}</div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else {
        contenido = `
          <div style="margin-bottom:12px;font-size:13px;color:#cbd5e1;">
            Encontrados: <b style="color:#facc15;">${state.coleccionables.length} / ${COLECCIONABLES.length}</b>
            (Completa los 14 para ganar un bono maestro de <b>+10.000 €</b>)
          </div>
          <div class="hm-grid">
            ${COLECCIONABLES.map((c) => {
              const got = state.coleccionables.includes(c.id);
              return `
                <div class="hm-card ${got ? 'done' : ''}">
                  <div style="font-size:15px;font-weight:800;">${got ? c.icono : '❓'} ${got ? c.nombre : 'Coleccionable bloqueado'}</div>
                  <div style="margin:5px 0;">
                    <span class="hm-badge ${got ? 'ok' : 'lock'}">${c.tipo === 'reliquia' ? `RELIQUIA CAP. ${c.capitulo}` : 'OCULTO EN MAPA (+500€)'}</span>
                  </div>
                  <div style="font-size:12px;color:#cbd5e1;">
                    ${got ? c.lore : c.tipo === 'oculto' ? `💡 Pista: ${c.pista}` : `Completa el Capítulo ${c.capitulo} para conseguir esta reliquia.`}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      this.elModal.innerHTML = `
        <div class="hm-box">
          <div class="hm-top">
            <h2>🥓 La Crónica del Torrezno de Oro</h2>
            <button class="hm-action sec" id="osl-close-modal">Cerrar [H]</button>
          </div>
          <div class="hm-tabs">
            <button class="hm-tab ${this.tabActiva === 'historia' ? 'active' : ''}" data-tab="historia">📖 Historia (8)</button>
            <button class="hm-tab ${this.tabActiva === 'propiedades' ? 'active' : ''}" data-tab="propiedades">🏢 Propiedades (${state.propiedades.length}/${PROPIEDADES.length})</button>
            <button class="hm-tab ${this.tabActiva === 'coleccionables' ? 'active' : ''}" data-tab="coleccionables">🏆 Coleccionables (${state.coleccionables.length}/${COLECCIONABLES.length})</button>
          </div>
          <div>${contenido}</div>
          <div style="margin-top:14px;display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap;border-top:1px solid #334155;padding-top:12px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${!state.activa && !state.completada ? '<button class="hm-action" id="osl-modal-start">▶ Iniciar / Continuar</button>' : ''}
              <button class="hm-action sec" id="osl-test-sound">🔊 Probar sonido</button>
            </div>
            <button class="hm-action sec" id="osl-reset-story">↺ Reiniciar Historia</button>
          </div>
        </div>
      `;

      this.elModal.querySelector('#osl-close-modal').onclick = () => this.toggleModal(false);
      this.elModal.querySelectorAll('.hm-tab').forEach((btn) => {
        btn.onclick = () => {
          this.tabActiva = btn.dataset.tab;
          this.renderModal();
        };
      });
      const btnStart = this.elModal.querySelector('#osl-modal-start');
      if (btnStart) {
        btnStart.onclick = () => {
          this.toggleModal(false);
          Historia.iniciarOContinuar();
        };
      }
      this.elModal.querySelector('#osl-test-sound').onclick = () => AudioFX.misionCompletada(false);
      this.elModal.querySelector('#osl-reset-story').onclick = () => {
        if (confirm('¿Seguro que quieres reiniciar todo el progreso de la historia?')) {
          Historia.reiniciar();
        }
      };
    },
  };

  // ==========================================================================
  // 10. ARRANQUE Y API PÚBLICA DE DEPURACIÓN
  // ==========================================================================
  function arrancar() {
    UI.init();

    // Re-registrar propiedades ya obtenidas en partida.prop cuando el motor esté listo
    setTimeout(() => {
      state.propiedades.forEach((id) => {
        const p = PROPIEDADES.find((x) => x.id === id);
        if (p) Bridge.registrarPropiedadEnMotor(p);
      });
      if (state.activa && !state.completada) {
        const cap = Historia.getCapituloActual();
        const paso = Historia.getPasoActual();
        if (cap && paso) {
          World3D.crearMarcadorObjetivo(paso.x, paso.z, cap.esFinal ? 0xef4444 : 0xfacc15);
        }
      }
    }, 1200);

    // Bucle ligero (10 veces por segundo para distancia/colisión + animación fluida)
    setInterval(() => Historia.tick(), 100);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancar);
  } else {
    arrancar();
  }

  // API global útil para probar desde la consola del navegador (F12)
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

  console.info(
    '[HistoriaTorrezno v2.0] Cargado correctamente. Pulsa H para abrir el Diario o usa window.HistoriaTorrezno en consola.'
  );
})();
