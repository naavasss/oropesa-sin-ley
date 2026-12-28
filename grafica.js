// Motor gráfico de la remasterización (v6). Se carga justo después de three.js y antes de pintar las texturas.
// Todo lo de aquí es visual: ni mueve, ni choca, ni manda nada por la red.
//  · luces de interior y de fuego sin PointLight (antes cada una la pagaban todos los materiales del pueblo)
//  · niebla del mismo color que el horizonte, con el halo del sol
//  · sombras en movimiento de personas y vehículos cerca de la cámara
//  · oclusión ambiental, resplandor suave, corrección de color y nitidez en ordenador
const GRAFICA = (() => {
  const guardado = k => { try { return localStorage.getItem('sinley-' + k); } catch (e) { return null; } };
  const TACTO = matchMedia('(pointer:coarse)').matches || /tactil/.test(location.search), LIGERO = guardado('ligero') == 'true';
  const GL2 = (() => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return true; } catch (e) { return false; } })();
  // alta: ordenador con WebGL 2. Lo demás dibuja directo, como en la versión original
  const ALTA = GL2 && !TACTO && !LIGERO;
  const FINO = !LIGERO; // texturas grandes y relieve

  /* ================= uniformes comunes a todos los materiales ================= */
  // three clona los uniformes de cada material; si clone() devuelve el propio objeto, todos leen el mismo valor
  const comun = o => { o.clone = function () { return this; }; return o; };
  const NL = 6, U = {
    uGp: { value: new Float32Array(NL*4) },                      // luces cercanas: posición y alcance
    uGc: { value: new Float32Array(NL*4) },                      // luces cercanas: color
    uGa: { value: comun(new THREE.Vector4(0, 1, 1, 0)) },        // nº de luces, parte del sol, parte del cielo, sombras vivas
    uGs: { value: comun(new THREE.Vector4(0, 1, 0, .45)) },      // hacia el sol y fuerza de su halo en la niebla
    uGh: { value: comun(new THREE.Vector4(1, .9, .7, 0)) },      // color del halo (en pantalla)
    uGm: { value: comun(new THREE.Matrix4()) },                  // de la sombra fija a la sombra viva
    uGd: { value: comun(new THREE.Vector4(0, .001, 0, 0)) },     // sombras vivas: encendidas y tamaño del borde
    uGt: { value: null }
  };
  const vacia = comun(new THREE.DataTexture(new Uint8Array([255,255,255,255]), 1, 1, THREE.RGBAFormat)); vacia.needsUpdate = true; const RES = 1536;
  if (ALTA) { const d = U.uGt.value = comun(new THREE.DepthTexture(RES, RES, THREE.UnsignedIntType)); d.minFilter = d.magFilter = THREE.NearestFilter; } else U.uGt.value = vacia;
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u) for (const q in U) u[q] = U[q]; }

  const C = THREE.ShaderChunk, cambia = (k, a, b) => { if (C[k].indexOf(a) < 0) { console.warn('[gráfica] trozo no encontrado', k); return; } C[k] = C[k].replace(a, b); };
  const DECL = `uniform vec4 uGp[${NL}];uniform vec4 uGc[${NL}];uniform vec4 uGa;\n`;
  C.lights_pars_begin = DECL + C.lights_pars_begin;
  // luz de cada foco: cae con la distancia y se apaga del todo al llegar a su alcance
  const FOCO = 'vec3 gL=(viewMatrix*vec4(uGp[gi].xyz,1.)).xyz-gP;float gd=length(gL);gL/=max(gd,1e-3);float gk=max(0.,1.-gd/uGp[gi].w);gk*=gk;gk/=(1.+.05*gd*gd);';
  cambia('lights_lambert_vertex', '#if NUM_DIR_LIGHTS > 0', `for(int gi=0;gi<${NL};gi++){if(float(gi)>=uGa.x)break;vec3 gP=mvPosition.xyz;${FOCO}float gn=dot(geometry.normal,gL);vLightFront+=uGc[gi].rgb*gk*saturate(gn)*PI;\n#ifdef DOUBLE_SIDED\nvLightBack+=uGc[gi].rgb*gk*saturate(-gn)*PI;\n#endif\n}\n#if NUM_DIR_LIGHTS > 0`);
  C.lights_lambert_vertex = C.lights_lambert_vertex.replace('directLightColor_Diffuse = PI * directLight.color;\n\t\tvLightFront += saturate( dotNL ) * directLightColor_Diffuse;\n\t\t#ifdef DOUBLE_SIDED\n\t\t\tvLightBack += saturate( - dotNL ) * directLightColor_Diffuse;\n\t\t#endif\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if NUM_HEMI', 'directLightColor_Diffuse = PI * directLight.color * uGa.y;\n\t\tvLightFront += saturate( dotNL ) * directLightColor_Diffuse;\n\t\t#ifdef DOUBLE_SIDED\n\t\t\tvLightBack += saturate( - dotNL ) * directLightColor_Diffuse;\n\t\t#endif\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if NUM_HEMI');
  C.lights_fragment_begin = C.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 )', `for(int gi=0;gi<${NL};gi++){if(float(gi)>=uGa.x)break;vec3 gP=geometry.position;${FOCO}IncidentLight gI;gI.direction=gL;gI.color=uGc[gi].rgb*gk;gI.visible=true;RE_Direct(gI,geometry,material,reflectedLight);}\n#if ( NUM_DIR_LIGHTS > 0 )`)
    .replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );', 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );directLight.color*=uGa.y;');
  C.lights_pars_begin = C.lights_pars_begin.replace('vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight )*uGa.z;');

  // dentro de un local los reflejos del cielo se apagan igual que la luz ambiente
  C.lights_pars_begin = C.lights_pars_begin.replace('uniform vec4 uGa;', '\n#ifndef CON_UGA\n#define CON_UGA\nuniform vec4 uGa;\n#endif\n');
  C.envmap_physical_pars_fragment = '#ifndef CON_UGA\n#define CON_UGA\nuniform vec4 uGa;\n#endif\n'+C.envmap_physical_pars_fragment.replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * uGa.z;').replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * uGa.z;');

  /* ---- niebla: el horizonte del cielo y la distancia acaban en el mismo color ---- */
  const HORIZONTE = 'vec3 horizonteG(vec3 b,vec3 d){float s=max(dot(d,uGs.xyz),0.);return mix(b,uGh.rgb,clamp(pow(s,6.)*uGs.w+pow(s,48.)*uGs.w*.5,0.,.85));}\n';
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float fogDepth;varying vec3 vGd;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\nfogDepth=-mvPosition.z;vGd=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying float fogDepth;varying vec3 vGd;uniform vec4 uGs,uGh;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n' + HORIZONTE + '#endif';
  C.fog_fragment = `#ifdef USE_FOG
{float gD=length(vGd);vec3 gd=vGd/max(gD,1e-3);
#ifdef FOG_EXP2
float gf=1.-exp(-fogDensity*fogDensity*gD*gD);
#else
float gf=smoothstep(fogNear,fogFar,gD);gf=max(gf,(1.-exp(-gD*.42/fogFar))*.62);
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,horizonteG(pow(max(fogColor,0.),vec3(.4545)),gd),gf);}
#endif`;

  /* ---- sombras vivas: personas y vehículos, en un mapa pequeño alrededor de la cámara ---- */
  if (ALTA) {
    const g = 'float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {';
    if (C.shadowmap_pars_fragment.indexOf(g) >= 0) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(g, `uniform mat4 uGm;uniform sampler2D uGt;uniform vec4 uGd;
float sombraViva(vec4 c){if(uGd.x<.5)return 1.;vec3 q=(uGm*vec4(c.xyz/c.w,1.)).xyz;vec2 e=abs(q.xy-.5);if(max(e.x,e.y)>.49||q.z>1.)return 1.;float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;mat2 m=mat2(cos(r),-sin(r),sin(r),cos(r));float s=0.;
s+=step(q.z-.0007,texture2D(uGt,q.xy+m*vec2(.35,.1)*uGd.y).r);s+=step(q.z-.0007,texture2D(uGt,q.xy+m*vec2(-.3,.55)*uGd.y).r);s+=step(q.z-.0007,texture2D(uGt,q.xy+m*vec2(-.65,-.35)*uGd.y).r);s+=step(q.z-.0007,texture2D(uGt,q.xy+m*vec2(.4,-.8)*uGd.y).r);s+=step(q.z-.0007,texture2D(uGt,q.xy+m*vec2(.95,.3)*uGd.y).r);s+=step(q.z-.0007,texture2D(uGt,q.xy+m*vec2(-.1,1.)*uGd.y).r);
return mix(1.,s/6.,smoothstep(.49,.42,max(e.x,e.y)));}
float getShadowG( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord );
float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {return min(getShadowG(shadowMap,shadowMapSize,shadowBias,shadowRadius,shadowCoord),sombraViva(shadowCoord));}
float getShadowG( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {`);
  }

  /* ================= luces cercanas ================= */
  // {x, y, z, r: alcance, c: color, k: fuerza, late: parpadeo}. Se eligen las que tocan a la cámara, sin tocar los programas
  const focos = [], _c = {}, lin = h => _c[h] || (_c[h] = new THREE.Color(h).convertSRGBToLinear());
  const foco3 = o => { focos.push(o); return o; }, quita = o => { const i = focos.indexOf(o); if (i >= 0) focos.splice(i, 1); };
  let interior = null; // sala en la que está el jugador
  const cercanas = [];
  function luces(cam, t) { cercanas.length = 0; for (const f of focos) { if (f.si && !f.si()) continue; const d = Math.hypot(f.x-cam.x, f.z-cam.z); if (d < f.r+(interior ? 14 : 55)) { f._d = d; cercanas.push(f); } } if (cercanas.length > 1) cercanas.sort((a, b) => a._d-b._d); const n = Math.min(NL, cercanas.length), P = U.uGp.value, K = U.uGc.value;
    for (let i = 0; i < n; i++) { const f = cercanas[i], c = lin(f.c), k = f.k*(f.late ? .82+.18*Math.sin(t*11+f.x)*Math.sin(t*7.3+f.z) : 1); P[i*4] = f.x; P[i*4+1] = f.y; P[i*4+2] = f.z; P[i*4+3] = f.r; K[i*4] = c.r*k; K[i*4+1] = c.g*k; K[i*4+2] = c.b*k; } U.uGa.value.x = n; const s = interior ? 0 : 1; U.uGa.value.y = s; U.uGa.value.z = interior ? interior.cielo ?? .3 : 1; }

  /* ================= acabado de pantalla ================= */
  const Q = { ao: ALTA, brillo: ALTA, vivas: ALTA, nivel: ALTA ? 2 : 0, escala: 1 }; // nivel 2: todo; 1: sin oclusión; 0: directo
  let R, rt = null, rAO, rAO2, rB1, rB2, rB3, W = 0, H = 0; const plano = new THREE.Mesh(new THREE.BufferGeometry()), Ep = new THREE.Scene(), Cp = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  plano.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3)); plano.frustumCulled = false; Ep.add(plano);
  const VS = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', paso = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const destino = (w, h, o = {}) => { const r = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), Object.assign({ minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false }, o)); r.texture.generateMipmaps = false; return r; };
  const uAO = { tD: { value: null }, p: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } };
  // oclusión en media resolución: dos radios, uno para juntas y contactos y otro para rincones
  const mAO = paso(`varying vec2 v;uniform sampler2D tD;uniform vec4 p;uniform vec2 px,nf;
float lz(vec2 u){float d=texture2D(tD,u).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
vec3 ps(vec2 u){float z=lz(u);return vec3((u*2.-1.)*p.xy*z,-z);}
void main(){vec3 P=ps(v);float z=-P.z;if(z>140.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
vec3 a=ps(v+vec2(px.x,0.))-P,b=P-ps(v-vec2(px.x,0.)),c=ps(v+vec2(0.,px.y))-P,d=P-ps(v-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 N=normalize(cross(dx,dy));
float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,oc=0.,w=0.;
for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,an=float(i)*2.39996+r,R=mix(.12,1.5,f*f);vec2 o=vec2(cos(an),sin(an))*R/(z*p.xy*2.);o=clamp(o,-.18,.18);vec3 q=ps(v+o)-P;float l=length(q);float k=max(0.,dot(N,q)/max(l,1e-3)-.12-.0016*z)*smoothstep(R*2.6,R*.7,l);oc+=k*mix(1.25,.85,f);w+=1.;}
float A=clamp(1.-oc/w*2.1,0.,1.);A=mix(A,1.,smoothstep(70.,140.,z));gl_FragColor=vec4(A,A,0.,1.);}`, uAO);
  const uBl = { tA: { value: null }, tD: { value: null }, d: { value: new THREE.Vector2() }, nf: uAO.nf };
  const mBl = paso(`varying vec2 v;uniform sampler2D tA,tD;uniform vec2 d,nf;float lz(vec2 u){float q=texture2D(tD,u).r;return nf.x*nf.y/(nf.y-q*(nf.y-nf.x));}
void main(){float z=lz(v),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=v+d*float(i);float k=exp(-float(i*i)*.16)*max(0.,1.-abs(lz(u)-z)/(.05*z+.05));s+=texture2D(tA,u).r*k;w+=k;}s/=max(w,1e-3);gl_FragColor=vec4(s,s,0.,1.);}`, uBl);
  const uBr = { t: { value: null }, d: { value: new THREE.Vector2() }, u: { value: 0 } };
  const mBr = paso(`varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float u;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){float k=exp(-float(i*i)*.12);vec3 c=texture2D(t,v+d*float(i)).rgb;if(u>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(u,1.,l);}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`, uBr);
  const uF = { t: { value: null }, tA: { value: vacia }, tB: { value: vacia }, px: { value: new THREE.Vector2() }, k: { value: new THREE.Vector4(.85, .2, .085, 0) }, g: { value: new THREE.Vector4(1, 1, 1, .95) }, tD: { value: vacia }, nf: uAO.nf, s: { value: 0 } };
  // composición: oclusión, resplandor, nitidez contenida, contraste natural y tramado contra las bandas del cielo
  const mF = paso(`varying vec2 v;uniform sampler2D t,tA,tB;uniform vec2 px;uniform vec4 k,g;uniform float s;
void main(){vec3 c=texture2D(t,v).rgb,n=texture2D(t,v+vec2(0.,px.y)).rgb,e=texture2D(t,v+vec2(px.x,0.)).rgb,w=texture2D(t,v-vec2(px.x,0.)).rgb,o=texture2D(t,v-vec2(0.,px.y)).rgb;
vec3 mn=min(c,min(min(n,e),min(w,o))),mx=max(c,max(max(n,e),max(w,o)));vec3 a=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.))*-k.z;c=clamp((c+(n+e+w+o)*a)/(1.+4.*a),0.,1.);
float A=mix(1.,texture2D(tA,v).r,k.x);float l=dot(c,vec3(.3,.59,.11));A=mix(A,1.,smoothstep(.72,1.,l)*.6);c*=mix(vec3(A),pow(vec3(A),vec3(.92,.98,1.06)),.7);
vec3 b=texture2D(tB,v).rgb;c=1.-(1.-c)*(1.-b*k.y);
l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,g.w);c*=g.rgb;vec3 S=c*c*(3.-2.*c);c=mix(c,S,.05);
vec2 q=v-.5;c*=1.-dot(q,q)*.16;
c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`, uF);
  function medida() { const b = R.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, Math.floor(b.x*Q.escala)), h = Math.max(2, Math.floor(b.y*Q.escala)); if (rt && w == W && h == H) return; W = w; H = h; for (const q of [rt, rAO, rAO2, rB1, rB2, rB3]) if (q) { if (q.depthTexture) q.depthTexture.dispose(); q.dispose(); }
    rt = new THREE.WebGLMultisampleRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, stencilBuffer: false }); rt.samples = 4; rt.texture.encoding = THREE.sRGBEncoding; rt.texture.generateMipmaps = false; rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
    const a = w >> 1, c = h >> 1; rAO = destino(a, c); rAO2 = destino(a, c); rB1 = destino(w >> 2, h >> 2); rB2 = destino(w >> 2, h >> 2); rB3 = destino(w >> 3, h >> 3); uAO.px.value.set(1/w, 1/h); uF.px.value.set(1/w, 1/h); }
  const dibujaPaso = (m, d) => { plano.material = m; R.setRenderTarget(d); R.render(Ep, Cp); };

  /* ================= sombras vivas ================= */
  let rS = null, cS = null, mS = null, dinamicos = null; const MS = new THREE.Matrix4(), MI = new THREE.Matrix4(), LADO = 26, _p = new THREE.Vector3(), _q = new THREE.Vector3();
  const CAPA = 3, marca = o => { if (o.userData.capaG) return; o.userData.capaG = true; o.traverse(m => { if (!m.isMesh) return; const t = m.material; if (!t || t.transparent || t.isMeshBasicMaterial && !t.map) return; m.layers.enable(CAPA); }); };
  function sombrasVivas(E, sol, centro) { if (!Q.vivas || !dinamicos || interior || !sol.shadow.map || sol.intensity < .3) { U.uGd.value.x = 0; return; }
    if (!rS) { rS = destino(RES, RES, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }); rS.depthTexture = U.uGt.value; cS = new THREE.OrthographicCamera(-LADO, LADO, LADO, -LADO, 30, 130); cS.layers.set(CAPA); mS = new THREE.MeshBasicMaterial({ skinning: true, colorWrite: false, side: THREE.DoubleSide, fog: false }); U.uGd.value.y = 1.8/RES; E.traverse(o => o.isLight && o.layers.enable(CAPA)); } // las luces, también en esta capa: si cambia su número, three rehace todos los programas
    let n = 0; for (const o of dinamicos()) if (o && o.visible) { marca(o); n++; } if (!n) { U.uGd.value.x = 0; return; }
    _p.copy(sol.position).sub(sol.target.position).normalize(); cS.up.set(0, 1, 0); cS.position.copy(centro).addScaledVector(_p, 80); cS.lookAt(centro); cS.updateMatrixWorld();
    { const t = LADO*2/RES; _q.copy(centro).applyMatrix4(MI.copy(cS.matrixWorld).setPosition(0, 0, 0).invert()); const dx = _q.x-Math.round(_q.x/t)*t, dy = _q.y-Math.round(_q.y/t)*t; _p.set(-dx, -dy, 0).applyMatrix4(MI.copy(cS.matrixWorld).setPosition(0, 0, 0)); cS.position.add(_p); cS.updateMatrixWorld(); } // sin temblor al moverse
    const S = R.shadowMap, nu = S.needsUpdate; S.needsUpdate = false; if (nu) sol.shadow.updateMatrices(sol); E.overrideMaterial = mS; R.setRenderTarget(rS); R.render(E, cS); E.overrideMaterial = null; R.setRenderTarget(null); S.needsUpdate = nu;
    // coordenada de la sombra fija -> mundo -> sombra viva
    MS.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(cS.projectionMatrix).multiply(cS.matrixWorldInverse); U.uGm.value.copy(MS).multiply(MI.copy(sol.shadow.matrix).invert()); U.uGd.value.x = 1; }

  /* ================= un cuadro ================= */
  const info = { calls: 0, triangles: 0 }; let compilado = false;
  function prepara(r, d) { R = r; dinamicos = d; }
  function pinta(E, cam, sol, centro) { R.info.autoReset = false; R.info.reset(); E.updateMatrixWorld(); const au = E.autoUpdate; E.autoUpdate = false; luces(cam.position, performance.now()/1000);
    if (Q.vivas) sombrasVivas(E, sol, centro); info.vivas = R.info.render.calls;
    if (Q.nivel > 0) { medida(); R.setRenderTarget(rt); R.render(E, cam); info.calls = R.info.render.calls; info.triangles = R.info.render.triangles; uAO.tD.value = uBl.tD.value = rt.depthTexture; uAO.nf.value.set(cam.near, cam.far); uAO.p.value.set(1/cam.projectionMatrix.elements[0], 1/cam.projectionMatrix.elements[5], 0, 0);
      const ao = Q.nivel > 1; if (ao) { dibujaPaso(mAO, rAO); uBl.tA.value = rAO.texture; uBl.d.value.set(1/rAO.width, 0); dibujaPaso(mBl, rAO2); uBl.tA.value = rAO2.texture; uBl.d.value.set(0, 1/rAO.height); dibujaPaso(mBl, rAO); } uF.tA.value = ao ? rAO.texture : vacia;
      uBr.t.value = rt.texture; uBr.u.value = Q.umbral || .86; uBr.d.value.set(1/rB1.width, 0); dibujaPaso(mBr, rB1); uBr.u.value = 0; uBr.t.value = rB1.texture; uBr.d.value.set(0, 1/rB1.height); dibujaPaso(mBr, rB2); uBr.t.value = rB2.texture; uBr.d.value.set(1.6/rB3.width, 0); dibujaPaso(mBr, rB3); uBr.t.value = rB3.texture; uBr.d.value.set(0, 1.6/rB3.height); dibujaPaso(mBr, rB1);
      uF.t.value = rt.texture; uF.tB.value = rB1.texture; dibujaPaso(mF, null); }
    else { R.setRenderTarget(null); R.render(E, cam); info.calls = R.info.render.calls; info.triangles = R.info.render.triangles; }
    E.autoUpdate = au; R.info.autoReset = true; }

  return { ALTA, FINO, GL2, TACTO, LIGERO, U, Q, HORIZONTE, foco: foco3, quita, focos, get interior() { return interior; }, set interior(v) { interior = v; }, prepara, pinta, info, grado: uF, marca, comun, lin };
})();
