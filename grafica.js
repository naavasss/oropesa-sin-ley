// Motor gráfico (v17, sobre Three.js r188). Se carga justo después de three.js y antes de pintar las texturas.
// Todo lo de aquí es visual: ni mueve, ni choca, ni manda nada por la red.
//  · luces de interior y de fuego sin PointLight (antes cada una la pagaban todos los materiales del pueblo)
//  · niebla del mismo color que el horizonte, con el halo del sol
//  · sombras en movimiento de personas y vehículos cerca de la cámara
//  · en ordenador la escena se pinta en alto rango (luz de verdad, sin recortar) y el revelado se hace al final:
//    oclusión ambiental, resplandor en cinco tamaños, curva de película, antialias y nitidez
//  · en móvil se pinta directo a pantalla, sin pasos intermedios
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
    uGt: { value: null },
    uCr: { value: comun(new THREE.Vector4(0, 0, 0, 0)) },        // cielo abierto: rectángulo del pueblo (0 = sin calcular)
    uCt: { value: comun(new THREE.Vector4(1, 1, 1, 1)) },
    uCv: { value: null }, uTe: { value: null }
  };
  const cieloN = LIGERO ? 512 : TACTO ? 1024 : 2048; { const r = new THREE.WebGLRenderTarget(cieloN, cieloN, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }), t = r.texture; t.rt = r; t.isRenderTargetTexture = false; U.uCv.value = comun(t); const q = comun(new THREE.DataTexture(new Uint16Array(1), 1, 1, THREE.RedFormat, THREE.HalfFloatType)); q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; U.uTe.value = q; }
  const vacia = comun(new THREE.DataTexture(new Uint8Array([255,255,255,255]), 1, 1, THREE.RGBAFormat)); vacia.needsUpdate = true; const RES = 1536;
  if (ALTA) { U.uGd.value.w = 1.12; const d = U.uGt.value = comun(new THREE.DepthTexture(RES, RES, THREE.UnsignedIntType)); d.minFilter = d.magFilter = THREE.NearestFilter; } else U.uGt.value = vacia;
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u) for (const q in U) u[q] = U[q]; }

  const C = THREE.ShaderChunk, cambia = (k, a, b) => { if (C[k].indexOf(a) < 0) { console.warn('[gráfica] trozo no encontrado', k); return; } C[k] = C[k].replace(a, b); };
  const DECL = `uniform vec4 uGp[${NL}];uniform vec4 uGc[${NL}];uniform vec4 uGa;\n`;
  C.lights_pars_begin = DECL + C.lights_pars_begin;
  // luz de cada foco: cae con la distancia y se apaga del todo al llegar a su alcance
  const FOCO = 'vec3 gL=(viewMatrix*vec4(uGp[gi].xyz,1.)).xyz-gP;float gd=length(gL);gL/=max(gd,1e-3);float gk=max(0.,1.-gd/uGp[gi].w);gk*=gk;gk/=(1.+.05*gd*gd);';
  // la r188 ya no multiplica por PI la luz: lo hacemos aquí para conservar las intensidades del juego
  cambia('lights_fragment_begin', '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', `#ifdef RE_Direct\nfor(int gi=0;gi<${NL};gi++){if(float(gi)>=uGa.x)break;vec3 gP=geometryPosition;${FOCO}IncidentLight gI;gI.direction=gL;gI.color=uGc[gi].rgb*gk*PI;gI.visible=true;RE_Direct(gI,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}\n#endif\n#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);
  cambia('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=uGa.y*PI;');
  cambia('lights_pars_begin', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight )*uGa.z*PI;');
  C.color_fragment = '#if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)\ndiffuseColor.rgb*=vColor.rgb;\n#endif'; // el cuarto canal del color guarda la altura sobre la calle, no transparencia

  // cielo abierto: la luz ambiente baja donde las casas tapan el cielo, y lo que falta vuelve rebotado y más cálido
  const HEMI = `vec3 cieloG=vec3(1.);float abG=1.;if(uCr.z>0.&&uGa.y>.5){vec3 wG=(vec4(geometryPosition,0.)*viewMatrix).xyz+cameraPosition,nG=(vec4(geometryNormal,0.)*viewMatrix).xyz;vec2 pG=(wG.xz+nG.xz*(${LIGERO ? '.9' : '1.'})-uCr.xy)/uCr.zw;vec2 eG=abs(pG-.5);if(max(eG.x,eG.y)<.5){float hG=wG.y-texture2D(uTe,((wG.xz-uCr.xy)/uCt.xy*(uCt.zw-1.)+.5)/uCt.zw).r;vec4 c=texture2D(uCv,pG);float a=hG<3.?mix(c.x,c.y,clamp((hG-.4)/2.6,0.,1.)):hG<6.5?mix(c.y,c.z,(hG-3.)/3.5):mix(c.z,c.w,clamp((hG-6.5)/4.5,0.,1.));a=mix(clamp(a/.52,0.,1.),a,smoothstep(.2,.7,nG.y));a=mix(a,1.,smoothstep(12.,17.,hG));a=mix(1.,a,smoothstep(.5,.47,max(eG.x,eG.y)));abG=a;cieloG=vec3(a)+vec3(.68,.58,.46)*(1.-a)*(.55+.45*a);}}`;
  cambia('lights_fragment_begin', '#if defined( RE_IndirectDiffuse )', HEMI+'\n#if defined( RE_IndirectDiffuse )');
  cambia('lights_fragment_begin', '\t#if NUM_LIGHT_PROBE_GRIDS > 0', 'irradiance*=cieloG;\n\t#if NUM_LIGHT_PROBE_GRIDS > 0');
  cambia('lights_fragment_begin', 'vec3 radiance = getIndirectLightRadiance(', 'vec3 radiance = 0.*getIndirectLightRadiance('); // el brillo del cielo ya lo da el mapa de reflejos
  cambia('lights_pars_begin', 'uniform bool receiveShadow;', 'uniform bool receiveShadow;uniform vec4 uCr,uCt;uniform sampler2D uCv,uTe;');
  cambia('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', '\n#ifndef SIN_IRR\nirradiance += getIBLIrradiance( geometryNormal )*cieloG;\n#endif\n');
  cambia('lights_fragment_maps', 'radiance += iblRadiance;', 'radiance += iblRadiance*mix(1.,abG*abG,.88);');
  // dentro de un local los reflejos del cielo se apagan igual que la luz ambiente
  C.lights_pars_begin = C.lights_pars_begin.replace('uniform vec4 uGa;', '\n#ifndef CON_UGA\n#define CON_UGA\nuniform vec4 uGa;\n#endif\n');
  C.envmap_physical_pars_fragment = '#ifndef CON_UGA\n#define CON_UGA\nuniform vec4 uGa;\n#endif\n'+C.envmap_physical_pars_fragment.replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * uGa.z;').replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * uGa.z;');

  /* ---- niebla: el horizonte del cielo y la distancia acaban en el mismo color ---- */
  // de color de pantalla a luz: la inversa de la curva de película, para que cielo y niebla (pensados en color de pantalla) entren en el alto rango
  const ALUZ = !ALTA ? '#ifndef CON_ALUZ\n#define CON_ALUZ\n#define aLuzG(c) (c)\n#endif\n' : '#ifndef CON_ALUZ\n#define CON_ALUZ\nuniform vec4 uGd;\nvec3 aLuzG(vec3 c){if(uGd.w<=0.)return c;c=clamp(c,0.,.985);c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));c=mat3(.64304,.05927,.00596,.31119,.93144,.06393,.04578,.00929,.93012)*c;c=min(c,.985);vec3 a=.983729*c-1.,b=.432951*c-.0245786,d=.238081*c+.000090537;vec3 x=(-b-sqrt(max(b*b-4.*a*d,0.)))/(2.*a);x=mat3(1.76474,-.14703,-.03634,-.67578,1.16025,-.16244,-.08896,-.01322,1.19877)*x;return max(x,0.)*.6/uGd.w;}\n#endif\n';
  const HORIZONTE = 'vec3 horizonteG(vec3 b,vec3 d){float s=max(dot(d,uGs.xyz),0.);return mix(b,uGh.rgb,clamp(pow(s,6.)*uGs.w+pow(s,48.)*uGs.w*.5,0.,.85));}\n';
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vGd;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vGd=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
  C.fog_pars_fragment = ALUZ+'#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vGd;uniform vec4 uGs,uGh;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n' + HORIZONTE + '#endif';
  C.fog_fragment = `#ifdef USE_FOG
{float gD=length(vGd);vec3 gd=vGd/max(gD,1e-3);
#ifdef FOG_EXP2
float gf=1.-exp(-fogDensity*fogDensity*gD*gD);
#else
float gf=smoothstep(fogNear,fogFar,gD);gf=max(gf,(1.-exp(-gD*.42/fogFar))*.62);
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,aLuzG(horizonteG(pow(max(fogColor,0.),vec3(.4545)),gd)),gf);}
#endif`;

  /* ---- sombras vivas: personas y vehículos, en un mapa pequeño alrededor de la cámara ---- */
  if (ALTA) {
    const g = 'float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {';
    cambia('shadowmap_pars_fragment', g, `uniform mat4 uGm;uniform sampler2D uGt;
float sombraViva(vec4 c){if(uGd.x<.5)return 1.;vec3 q=(uGm*vec4(c.xyz/c.w,1.)).xyz;vec2 e=abs(q.xy-.5);if(max(e.x,e.y)>.49||q.z>1.)return 1.;float s=0.,r=interleavedGradientNoise(gl_FragCoord.xy)*PI2;
for(int i=0;i<8;i++)s+=step(q.z-.0007,texture2D(uGt,q.xy+vogelDiskSample(i,8,r)*uGd.y).r);
return mix(1.,s/8.,smoothstep(.49,.42,max(e.x,e.y)));}
float getShadowG( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord );
float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {return min(getShadowG(shadowMap,shadowMapSize,shadowIntensity,shadowBias,shadowRadius,shadowCoord),sombraViva(shadowCoord));}
float getShadowG( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {`);
    C.shadowmap_pars_fragment = ALUZ+C.shadowmap_pars_fragment;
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
  let R, rt = null, rAO, rAO2, rL, rB = [], W = 0, H = 0; const plano = new THREE.Mesh(new THREE.BufferGeometry()), Ep = new THREE.Scene(), Cp = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  plano.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3)); plano.frustumCulled = false; Ep.add(plano);
  const VS = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', paso = (f, u, o) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, fog: false }, o));
  const destino = (w, h, o = {}) => { const r = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), Object.assign({ minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }, o)); return r; };
  const uAO = { tD: { value: null }, p: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } };
  // oclusión por horizontes: en cada píxel se mira, a los dos lados y en tres direcciones, cuánto cielo tapan los vecinos
  const mAO = paso(`varying vec2 v;uniform sampler2D tD;uniform vec4 p;uniform vec2 px,nf;
float lz(vec2 u){float d=texture2D(tD,u).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
vec3 ps(vec2 u){float z=lz(u);return vec3((u*2.-1.)*p.xy*z,-z);}
void main(){vec3 P=ps(v);float z=-P.z;if(z>150.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
vec3 a=ps(v+vec2(px.x,0.))-P,b=P-ps(v-vec2(px.x,0.)),c=ps(v+vec2(0.,px.y))-P,d=P-ps(v-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 N=normalize(cross(dx,dy)),V=normalize(-P);
float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),r2=fract(r*7.13+.37),R=1.9,vi=0.;
vec2 es=R/(z*p.xy*2.);es=min(es,vec2(.22));float mn=1.6*px.x/max(es.x,1e-5);
for(int s=0;s<3;s++){float an=(float(s)+r)*1.0471976;vec2 dr=vec2(cos(an),sin(an));vec3 D=vec3(dr,0.),oD=D-dot(D,V)*V,ax=normalize(cross(oD,V)),pn=N-ax*dot(N,ax);float ln=length(pn),n=sign(dot(oD,pn))*acos(clamp(dot(pn,V)/max(ln,1e-4),-1.,1.));
float h[2];for(int k=0;k<2;k++){float sg=k==0?-1.:1.,ch=cos(n+sg*1.5707963);for(int i=0;i<6;i++){float t=(float(i)+r2)/6.;t=max(t*t,mn*(1.+float(i)*.7));vec3 q=ps(v+dr*sg*es*t)-P;float l=length(q);float cs=dot(q/max(l,1e-4),V);ch=max(ch,mix(cos(n+sg*1.5707963),cs-.012-.0011*z,smoothstep(R,R*.45,l)));}h[k]=sg*acos(clamp(ch,-1.,1.));}
h[0]=n+max(h[0]-n,-1.5707963);h[1]=n+min(h[1]-n,1.5707963);vi+=ln*.25*((cos(n)-cos(2.*h[0]-n)+2.*h[0]*sin(n))+(cos(n)-cos(2.*h[1]-n)+2.*h[1]*sin(n)));}
float A=clamp(vi/3.,0.,1.);A=mix(pow(A,1.35),1.,smoothstep(80.,150.,z));gl_FragColor=vec4(A,A,0.,1.);}`, uAO);
  const uBl = { tA: { value: null }, tD: { value: null }, d: { value: new THREE.Vector2() }, nf: uAO.nf };
  const mBl = paso(`varying vec2 v;uniform sampler2D tA,tD;uniform vec2 d,nf;float lz(vec2 u){float q=texture2D(tD,u).r;return nf.x*nf.y/(nf.y-q*(nf.y-nf.x));}
void main(){float z=lz(v),zg=lz(v+d)-lz(v-d),s=0.,w=0.;for(int i=-4;i<=4;i++){vec2 u=v+d*float(i);float k=exp(-float(i*i)*.1)*max(0.,1.-abs(lz(u)-z-zg*.5*float(i))/(.03*z+.04));s+=texture2D(tA,u).r*k;w+=k;}s/=max(w,1e-3);gl_FragColor=vec4(s,s,0.,1.);}`, uBl);
  // resplandor: cinco reducciones y vuelta arriba, como en una lente; solo rebosa lo que de verdad brilla
  const uBr = { t: { value: null }, d: { value: new THREE.Vector2() }, u: { value: 0 } };
  const mBaja = paso(`varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float u;vec3 q(vec2 o){vec3 c=min(texture2D(t,v+o*d).rgb,vec3(40.));if(!(c.r+c.g+c.b>=0.))c=vec3(0.);if(u>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-u)/max(l,1e-4);c/=1.+l*.12;}return c;}
void main(){vec3 a=q(vec2(-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.)),b=q(vec2(-2.,0.))+q(vec2(2.,0.))+q(vec2(0.,2.))+q(vec2(0.,-2.)),e=q(vec2(-2.))+q(vec2(2.,-2.))+q(vec2(-2.,2.))+q(vec2(2.));gl_FragColor=vec4(a*.125+b*.0625+e*.03125+q(vec2(0.))*.125,1.);}`, uBr);
  const mSube = paso(`varying vec2 v;uniform sampler2D t;uniform vec2 d;vec3 q(vec2 o){return texture2D(t,v+o*d).rgb;}
void main(){gl_FragColor=vec4((q(vec2(-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.))+2.*(q(vec2(-1.,0.))+q(vec2(1.,0.))+q(vec2(0.,1.))+q(vec2(0.,-1.)))+4.*q(vec2(0.)))/16.*.92,1.);}`, uBr, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const uF = { t: { value: null }, tA: { value: vacia }, tB: { value: vacia }, px: { value: new THREE.Vector2() }, k: { value: new THREE.Vector4(.9, .2, .1, 0) }, g: { value: new THREE.Vector4(1, 1, 1, .98) }, e: { value: 1.12 }, tD: { value: vacia }, s: { value: 0 } };
  const PELI = 'vec3 peli(vec3 c){c*=e/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(.41667))-.055,step(.0031308,c));}';
  // revelado: oclusión sobre la luz, resplandor, curva de película y corrección de color
  const mF = paso(`varying vec2 v;uniform sampler2D t,tA,tB;uniform vec4 k,g;uniform float s,e;${PELI}
void main(){vec3 c=max(texture2D(t,v).rgb,0.);if(!(c.r+c.g+c.b>=0.))c=vec3(.02);float A=mix(1.,texture2D(tA,v).r,k.x),l=dot(c,vec3(.2126,.7152,.0722))*e;A=mix(A,1.,smoothstep(.55,1.6,l)*.55);vec3 al=clamp(c*e*.9,0.,.85),mr=max(vec3(A),((A*(2.0404*al-.3324)+(-4.7951*al+.6417))*A+(2.7552*al+.6903))*A);c*=mr;
c+=texture2D(tB,v).rgb*k.y;c=peli(c);
l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,g.w);c*=g.rgb;vec3 S=c*c*(3.-2.*c);c=mix(c,S,.03);
vec2 q=v-.5;c*=1.-dot(q,q)*.14;gl_FragColor=vec4(c,1.);}`, uF);
  // última pasada: suaviza el escalón que deja el brillo fuerte en los cantos, devuelve la nitidez y añade un tramado invisible contra las bandas
  const uN = { t: { value: null }, px: uF.px, n: { value: .075 } };
  const mN = paso(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float n;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 c=texture2D(t,v).rgb,a=texture2D(t,v+vec2(0.,px.y)).rgb,b=texture2D(t,v+vec2(px.x,0.)).rgb,d=texture2D(t,v-vec2(px.x,0.)).rgb,o=texture2D(t,v-vec2(0.,px.y)).rgb;
float lc=L(c),la=L(a),lb=L(b),ld=L(d),lo=L(o),mn=min(lc,min(min(la,lb),min(ld,lo))),mx=max(lc,max(max(la,lb),max(ld,lo))),ra=mx-mn,hi=max(max(la,lb),max(ld,lo)),lw=min(min(la,lb),min(ld,lo)); // un píxel suelto que no se parece a ninguno de sus vecinos es una mota, no un detalle
if(hi-lw<.06&&hi>.12&&abs(lc-(hi+lw)*.5)>.05+(hi-lw)*.5)c=(a+b+d+o)*.25;
else if(ra>max(.09,mx*.18)){vec2 D=vec2(lo-la,lb-ld);float q=1./(min(abs(D.x),abs(D.y))+.06);D=clamp(D*q,-6.,6.)*px;vec3 A=.5*(texture2D(t,v+D*-.1667).rgb+texture2D(t,v+D*.1667).rgb),B=A*.5+.25*(texture2D(t,v-D*.5).rgb+texture2D(t,v+D*.5).rgb);float lB=L(B);c=lB<mn||lB>mx?A:B;}
else{vec3 m1=min(c,min(min(a,b),min(d,o))),m2=max(c,max(max(a,b),max(d,o)));vec3 w=sqrt(clamp(min(m1,1.-m2)/max(m2,1e-3),0.,1.))*-n;c=clamp((c+(a+b+d+o)*w)/(1.+4.*w),0.,1.);}
c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`, uN);
  function medida() { const b = R.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, Math.floor(b.x*Q.escala)), h = Math.max(2, Math.floor(b.y*Q.escala)); if (rt && w == W && h == H) return; W = w; H = h; for (const q of [rt, rAO, rAO2, rL, ...rB]) if (q) { if (q.depthTexture) q.depthTexture.dispose(); q.dispose(); }
    rt = destino(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
    const a = w >> 1, c = h >> 1; rAO = destino(a, c); rAO2 = destino(a, c); rL = destino(w, h); rB = [1,2,3,4,5].map(i => destino(w >> i, h >> i, { type: THREE.HalfFloatType })); uAO.px.value.set(1/w, 1/h); uF.px.value.set(1/w, 1/h); }
  const dibujaPaso = (m, d) => { plano.material = m; R.setRenderTarget(d); R.render(Ep, Cp); };

  /* ================= sombras vivas ================= */
  let rS = null, cS = null, mS = null, dinamicos = null; const MS = new THREE.Matrix4(), MI = new THREE.Matrix4(), LADO = 26, _p = new THREE.Vector3(), _q = new THREE.Vector3();
  const CAPA = 3, marca = o => { if (o.userData.capaG) return; o.userData.capaG = true; o.traverse(m => { if (!m.isMesh) return; const t = m.material; if (!t || t.transparent || t.isMeshBasicMaterial && !t.map) return; m.layers.enable(CAPA); }); };
  function sombrasVivas(E, sol, centro) { if (!Q.vivas || !dinamicos || interior || !sol.shadow.map || sol.intensity < .3) { U.uGd.value.x = 0; return; }
    if (!rS) { rS = destino(RES, RES, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }); rS.depthTexture = U.uGt.value; cS = new THREE.OrthographicCamera(-LADO, LADO, LADO, -LADO, 30, 130); cS.layers.set(CAPA); mS = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, fog: false }); U.uGd.value.y = 1.8/RES; E.traverse(o => o.isLight && o.layers.enable(CAPA)); } // las luces, también en esta capa: si cambia su número, three rehace todos los programas
    let n = 0; for (const o of dinamicos()) if (o && o.visible) { marca(o); n++; } if (!n) { U.uGd.value.x = 0; return; }
    _p.copy(sol.position).sub(sol.target.position).normalize(); cS.up.set(0, 1, 0); cS.position.copy(centro).addScaledVector(_p, 80); cS.lookAt(centro); cS.updateMatrixWorld();
    { const t = LADO*2/RES; _q.copy(centro).applyMatrix4(MI.copy(cS.matrixWorld).setPosition(0, 0, 0).invert()); const dx = _q.x-Math.round(_q.x/t)*t, dy = _q.y-Math.round(_q.y/t)*t; _p.set(-dx, -dy, 0).applyMatrix4(MI.copy(cS.matrixWorld).setPosition(0, 0, 0)); cS.position.add(_p); cS.updateMatrixWorld(); } // sin temblor al moverse
    const S = R.shadowMap, nu = S.needsUpdate; S.needsUpdate = false; if (nu) sol.shadow.updateMatrices(sol); E.overrideMaterial = mS; R.setRenderTarget(rS); R.render(E, cS); E.overrideMaterial = null; R.setRenderTarget(null); S.needsUpdate = nu;
    // coordenada de la sombra fija -> mundo -> sombra viva
    MS.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(cS.projectionMatrix).multiply(cS.matrixWorldInverse); U.uGm.value.copy(MS).multiply(MI.copy(sol.shadow.matrix).invert()); U.uGd.value.x = 1; }

  /* ================= un cuadro ================= */
  const info = { calls: 0, triangles: 0 };
  function prepara(r, d) { R = r; dinamicos = d; }
  function pinta(E, cam, sol, centro) { R.info.autoReset = false; R.info.reset(); E.updateMatrixWorld(); const au = E.autoUpdate; E.autoUpdate = false; luces(cam.position, performance.now()/1000); if (ALTA) { U.uGd.value.w = R.toneMappingExposure; uF.e.value = R.toneMappingExposure; }
    if (Q.vivas) sombrasVivas(E, sol, centro); info.vivas = R.info.render.calls;
    if (Q.nivel > 0) { medida(); R.setRenderTarget(rt); R.render(E, cam); info.calls = R.info.render.calls; info.triangles = R.info.render.triangles; uAO.tD.value = uBl.tD.value = rt.depthTexture; uAO.nf.value.set(cam.near, cam.far); uAO.p.value.set(1/cam.projectionMatrix.elements[0], 1/cam.projectionMatrix.elements[5], 0, 0);
      const ao = Q.nivel > 1; if (ao) { dibujaPaso(mAO, rAO); uBl.tA.value = rAO.texture; uBl.d.value.set(1/rAO.width, 0); dibujaPaso(mBl, rAO2); uBl.tA.value = rAO2.texture; uBl.d.value.set(0, 1/rAO.height); dibujaPaso(mBl, rAO); } uF.tA.value = ao ? rAO.texture : vacia;
      uBr.u.value = Q.umbral || 1.1; let o = rt; for (const b of rB) { uBr.t.value = o.texture; uBr.d.value.set(1/o.width, 1/o.height); dibujaPaso(mBaja, b); uBr.u.value = 0; o = b; }
      const ac = R.autoClear; R.autoClear = false; for (let i = rB.length-1; i > 0; i--) { uBr.t.value = rB[i].texture; uBr.d.value.set(1/rB[i].width, 1/rB[i].height); dibujaPaso(mSube, rB[i-1]); } R.autoClear = ac;
      uF.t.value = rt.texture; uF.tB.value = rB[0].texture; dibujaPaso(mF, rL); uN.t.value = rL.texture; dibujaPaso(mN, null); }
    else { R.setRenderTarget(null); R.render(E, cam); info.calls = R.info.render.calls; info.triangles = R.info.render.triangles; }
    E.autoUpdate = au; R.info.autoReset = true; }
  // materiales que ya vienen en color de pantalla (carteles de luz, sierra, marcas): en alto rango hay que pasarlos a luz
  const planoG = m => { if (!ALTA) return m; const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (f) f.call(m, s, r); Object.assign(s.uniforms, { uGd: U.uGd }); s.fragmentShader = ALUZ+s.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.rgb=aLuzG(mix(gl_FragColor.rgb*12.92,1.055*pow(max(gl_FragColor.rgb,0.),vec3(.41667))-.055,step(.0031308,gl_FragColor.rgb)));'); }; const k = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = () => 'pantalla'+k; return m; };
  // para fotos pequeñas (retratos, armas): que la r188 las pinte ya reveladas, como si fueran la pantalla
  const captura = (w, h) => { const t = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace }); t.isXRRenderTarget = true; return t; };

  return { ALTA, FINO, GL2, TACTO, LIGERO, cieloN, U, Q, HORIZONTE: '\n'+ALUZ+HORIZONTE, planoG, captura, foco: foco3, quita, focos, get interior() { return interior; }, set interior(v) { interior = v; }, prepara, pinta, info, grado: uF, marca, comun, lin };
})();
