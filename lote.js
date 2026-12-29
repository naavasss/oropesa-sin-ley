// Lotes (v17): las piezas del pueblo que comparten material se mandan juntas a la tarjeta gráfica.
// Antes cada trozo de calle o de fachada era una orden suelta y en el móvil se iban cientos por fotograma; ahora va una por material.
// Cada pieza se sigue encendiendo y apagando por separado, igual que una malla normal.
const LOTE = (() => {
  const G = new THREE.Group(), L = new Map(), CERO = { lengthSq: () => 0, x: 0, y: 0, z: 0 }; G.name = 'lotes';
  class Pieza { constructor(l, m) { this.l = l; this.name = m.name; this.v = true; this.geometry = { boundingSphere: m.geometry.boundingSphere, dispose() {} }; this.matrixAutoUpdate = false; this.position = CERO; this.castShadow = m.castShadow; }
    get visible() { return this.v; } set visible(x) { x = !!x; if (x === this.v || this.i == null) return; this.v = x; this.l.b.setVisibleAt(this.i, x); }
    quita() { if (this.i == null) return; const b = this.l.b; b.deleteGeometry(this.g); this.i = this.g = null; this.l.n--; } }
  const cuenta = g => [g.attributes.position.count, g.index ? g.index.count : 0], clave = (m, z) => [z, m.material.uuid, m.castShadow ? 1 : 0, m.receiveShadow ? 1 : 0, m.renderOrder, Object.keys(m.geometry.attributes).sort().join()].join('|');
  const vale = m => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !m.isBatchedMesh && !Array.isArray(m.material) && m.geometry.index && m.geometry.attributes.position && m.geometry.attributes.position.array && !m.matrixAutoUpdate && !m.customDepthMaterial && m.position.lengthSq() == 0 && m.scale.x == 1 && m.scale.y == 1 && m.rotation.y == 0 && m.rotation.x == 0 && !m.children.length;
  function lote(k, m, ni, nv, nx) { let l = L.get(k); if (l) return l; const b = new THREE.BatchedMesh(ni, nv, nx, m.material); b.sortObjects = false; b.frustumCulled = false; b.perObjectFrustumCulled = true; b.castShadow = m.castShadow; b.receiveShadow = m.receiveShadow; b.renderOrder = m.renderOrder; b.matrixAutoUpdate = false; b.name = 'lote'; G.add(b); L.set(k, l = { b, n: 0, max: ni, nv, nx }); return l; }
  function mete(l, m) { const [nv, nx] = cuenta(m.geometry), b = l.b; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    if (l.n+1 >= l.max) { l.max = Math.ceil(l.max*1.6)+8; b.setInstanceCount(l.max); }
    if (b.unusedVertexCount < nv || b.unusedIndexCount < nx) { b.optimize(); if (b.unusedVertexCount < nv || b.unusedIndexCount < nx) { l.nv = Math.ceil(Math.max(l.nv*1.4, l.nv+nv*2)); l.nx = Math.ceil(Math.max(l.nx*1.4, l.nx+nx*2)); b.setGeometrySize(l.nv, l.nx); } }
    const p = new Pieza(l, m); p.g = b.addGeometry(m.geometry); p.i = b.addInstance(p.g); l.n++; return p; }
  // lo fijo: se sabe el tamaño justo de antemano. Devuelve qué pieza sustituye a cada malla
  function junta(ms) { const T = new Map(), C = new Map(); for (const m of ms) { if (!vale(m)) continue; const k = clave(m, 'f'); let c = C.get(k); if (!c) C.set(k, c = []); c.push(m); } for (const [k, c] of C) { if (c.length < 2) continue; let nv = 0, nx = 0; for (const m of c) { const q = cuenta(m.geometry); nv += q[0]; nx += q[1]; } const l = lote(k, c[0], c.length+1, nv, nx); for (const m of c) { T.set(m, mete(l, m)); if (m.parent) m.parent.remove(m); m.geometry.dispose(); } for (const a of [...Object.values(l.b.geometry.attributes), l.b.geometry.index]) a.onUpload(function () { this.array = new this.array.constructor(0); }); l.fijo = true; } return T; } // lo fijo no cambia: su copia en memoria sobra
  // lo que se levanta al acercarse y se quita al alejarse
  function zona(g) { g.piezas = []; const T = new Map(); for (const m of [...g.children]) { if (!vale(m)) continue; const k = clave(m, 'z'), [nv, nx] = cuenta(m.geometry), l = lote(k, m, 40, Math.max(6000, nv*10), Math.max(9000, nx*10)), p = mete(l, m); T.set(m, p); g.piezas.push(p); g.remove(m); m.geometry.dispose(); } for (const k of ['fino', 'noche']) if (g[k]) g[k] = g[k].map(m => T.get(m) || m); return g; }
  const quita = g => { for (const p of g.piezas || []) p.quita(); };
  return { G, L, junta, zona, quita, vale }; })();
