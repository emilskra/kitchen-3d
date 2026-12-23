// Drawing: textures, materials, light and models.
// Light is worked out from the shapes when a layout is first shown: several hundred shadow passes from the sky,
// the window side, the floor and the strips under the cabinets are added up into one light picture per layout
// (red = sky, green = window, blue = cabinet strips, alpha = floor). Changing a finish never needs a new one.
let THREE;

const NOISE_GLSL = `
float h2(vec2 p){uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n)/4294967295.;}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+vec2(37.,91.)));}
float pn(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 #define G(o) dot(vec2(cos(6.2832*h2(i+o)),sin(6.2832*h2(i+o))),f-o)
 return 1.4*mix(mix(G(vec2(0,0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1,1)),u.x),u.y);}
float fbm(vec2 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*pn(p);p=p*2.03+17.3;a*=.5;}return s;}
`;
const TEXTURE_GLSL = `precision highp float;precision highp int;
uniform int K;uniform vec3 A,B,C;uniform vec2 S;uniform float V;in vec2 q;out vec4 o;${NOISE_GLSL}
// p in metres: x across the grain, y along it
vec4 wood(vec2 p,float s){
 p+=vec2(h2(vec2(s,3.))*40.,h2(vec2(s,9.))*40.);
 float w=fbm(p*vec2(2.6,.42),3),r=.5+.5*sin(6.2832*(p.x*15.+w*4.2)),r2=pow(r,1.5);
 float broad=fbm(p*vec2(9.,.7),3)+.5,fib=fbm(p*vec2(190.,3.),4)+.5,pore=smoothstep(.12,.55,pn(p*vec2(430.,9.)))*(.35+.65*r);
 vec3 c=mix(A,B,clamp(.30*r2+.42*broad+.5*(fib-.5),0.,1.));
 c=mix(c,C,pore*.42);c*=.95+.1*h2(vec2(s,21.));return vec4(c,1.-pore);}
float cells(vec2 p,out vec2 id,vec2 per){vec2 i=floor(p),f=p-i;float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,per);vec2 d=g+.12+.76*h22(c)-f;float m=dot(d,d);if(m<a){b=a;a=m;id=c;}else if(m<b)b=m;}
 return sqrt(b)-sqrt(a);}
float edge(vec2 f,vec2 s,float g){vec2 d=min(f,1.-f)*s;return smoothstep(g*.5,g*.5+.0016,min(d.x,d.y));}
vec4 stone(vec2 p){ // cloudy marble with two sets of veins
 vec2 w=vec2(fbm(p*1.3,5),fbm(p*1.3+9.7,5));
 float cl=fbm(p*2.2+w*1.6,5)+.5;
 vec2 a=mat2(.82,.57,-.57,.82)*p;
 float v1=1.-abs(pn(a*vec2(1.1,.42)+w*1.9)),v2=1.-abs(pn(a*vec2(2.6,1.1)+w*2.6+5.));
 float br=smoothstep(-.35,.5,pn(p*1.7+3.));
 float big=(.55*smoothstep(.955,1.,v1)+.35*smoothstep(.8,1.,v1)*cl)*br,thin=.5*smoothstep(.965,1.,v2)*cl;
 vec3 c=mix(A,B,clamp(.16*cl*V+(big+thin)*V,0.,1.));
 c=mix(c,C,clamp(smoothstep(.97,1.,v1)*br*.5+smoothstep(.5,.75,pn(p*vec2(9.,14.)+w*6.))*.35*(1.-V),0.,1.));return vec4(c,1.);}
void main(){vec2 p=q*S;vec4 c=vec4(A,1.);
 if(K==0){float w=.3,i=floor(p.x/w);c=wood(vec2(mod(p.x,w),p.y),i);}
 else if(K==1)c=stone(p);
 else if(K==2){float w=fbm(p*vec2(.8,1.6),4),b=fbm(vec2(p.x*1.1+w*.6,p.y*17.+w*7.),5)+.5,f=fbm(vec2(p.x*5.,p.y*90.+w*20.),3)+.5;
  float h=smoothstep(.3,.62,pn(vec2(p.x*34.,p.y*150.)+w*9.))*smoothstep(.42,.75,b);
  c=vec4(mix(mix(A,B,clamp(b*.85+f*.3-.25,0.,1.)),C,h*.6),1.-h);}
 else if(K==3){vec3 k=A*(.98+.04*pn(p*120.));vec2 id;
  for(int i=0;i<3;i++){float s=i==0?22.:i==1?46.:92.;vec2 per=S*s;float e=cells(p*s+(i==0?0.:0.),id,per);float h=h2(id+float(i)*50.),sz=h2(id+float(i)*50.+7.);
   if(sz>(i==0?.45:.35)){vec3 t=h<.3?B:h<.55?C:h<.8?mix(A,vec3(1),.6):mix(C,vec3(.03),.6);k=mix(k,t,smoothstep(.16,.2,e));}}
  c=vec4(k,1.);}
 else if(K==4){float a=fbm(p*1.6,5)+.5,b=fbm(p*14.,4);c=vec4(mix(A,B,clamp(a*.9+b*.35,0.,1.)),1.);}
 else if(K==5){float w=.045,i=floor(p.x/w),L=.6+.5*h2(vec2(i,2.)),y=p.y+h2(vec2(i,5.))*2.,j=floor(y/L);c=wood(vec2(mod(p.x,w),y),i*7.+j);
  c.rgb*=.86+.24*h2(vec2(i,j));float e=min(mod(p.x,w),w-mod(p.x,w));c.rgb*=mix(.72,1.,smoothstep(0.,.0012,e));}
 else if(K==6||K==7){vec2 s=K==6?vec2(.1):vec2(.022,.15),t=p/s,i=floor(t),f=t-i;float h=h2(i),g=edge(f,s,K==6?.0022:.002);
  vec2 tl=(h22(i+13.)-.5)*(K==6?.9:.5);float cloud=fbm(p*(K==6?26.:60.),3);
  vec3 k=mix(A,B,clamp(h*.75+cloud*.7,0.,1.));k*=.97+.06*h2(i+3.);
  float ht=.55+dot(f-.5,tl)*.5+cloud*.28;c=vec4(mix(C,k,g),mix(.0,ht,g));}
 else if(K==8){float w=.075,n=6.;vec2 u=p/w,i=floor(u),f=u-i;float k=mod(i.x-i.y,2.*n);vec2 l,id;
  if(k<n){l=vec2(f.y,k+f.x);id=vec2(i.x-k,i.y);}else{float m=2.*n-1.-k;l=vec2(f.x,m+f.y);id=vec2(i.x,i.y-m)+500.;}
  id=mod(id,4.*n)+(k<n?0.:100.);c=wood(l*w,id.x*31.+id.y);c.rgb*=.88+.22*h2(id);
  vec2 d=min(l,vec2(1.,n)-l)*w;float e=smoothstep(0.,.0016,min(d.x,d.y));c.rgb*=mix(.45,1.,e);c.a=min(c.a,e);}
 else if(K==9){float w=.18,L=1.8;float i=floor(p.x/w),y=p.y+floor(h2(vec2(i,4.))*12.)*.15,j=mod(floor(y/L),2.);vec2 l=vec2(mod(p.x,w),mod(y,L));
  c=wood(l,i*5.+j);c.rgb*=.9+.18*h2(vec2(i,j+40.));vec2 d=min(l,vec2(w,L)-l);float e=smoothstep(0.,.0022,min(d.x,d.y));c.rgb*=mix(.42,1.,e);c.a=min(c.a,e);}
 else if(K==10||K==11){vec2 s=vec2(K==11?.3:S.x>2.?.6:.2),t=p/s,i=floor(t),f=t-i;float g=edge(f,s,.003);vec2 r=p+h22(i)*50.;
  float a=fbm(r*3.,5)+.5,b=fbm(r*22.,3);vec3 k;
  if(K==11){float ch=mod(i.x+i.y,2.);k=mix(A,B,ch);k*=.93+.14*a;k=mix(k,vec3(1),smoothstep(.93,1.,1.-abs(pn(r*2.4+a*2.)))*.18);}
  else k=mix(A,B,clamp(a+b*.4+(h2(i)-.5)*.5,0.,1.));
  c=vec4(mix(C,k,g),g*(.9+.1*b));}
 o=c;}`;

const VS_QUAD = `in vec3 position;out vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;

const Engine = {
  async start(canvas) {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js');
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    const gl = r.getContext();
    this.small = Math.min(screen.width, screen.height) < 700 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.autoClear = false;
    this.cam = new THREE.PerspectiveCamera(45, 1, .05, 40);
    this.tex = new Map(); this.models = new Map();
    const quad = this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
    this.qScene = new THREE.Scene().add(quad);
    this.texMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS_QUAD, fragmentShader: TEXTURE_GLSL, depthTest: false,
      uniforms: { K: { value: 0 }, V: { value: 1 }, A: { value: new THREE.Color() }, B: { value: new THREE.Color() }, C: { value: new THREE.Color() }, S: { value: new THREE.Vector2(1, 1) } } });
    // light colours, shared by every material
    const c = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
    this.L = { kSky: c(0, 0, 0), kKey: c(0, 0, 0), kLed: c(0, 0, 0), kFlo: c(0, 0, 0), kAmb: c(0, 0, 0), kEnv: { value: 1 }, kGlow: { value: 0 } };
    this.eve = 0; this.floorTint = new THREE.Color(1, 1, 1);
    this.env = this.makeEnv(); this.initBake();
  },

  // A plain room with two windows, only seen as reflections
  makeEnv() {
    const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1);
    const add = (c, k, x, y, z, a, b, d, side) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: side || THREE.FrontSide })); m.position.set(x, y, z); m.scale.set(a, b, d); s.add(m); };
    add('#dcd8d1', .8, 0, 1.4, 0, 9, 3, 9, THREE.BackSide); add('#f4f0ea', .8, 0, 2.88, 0, 9, .05, 9); add('#8d857b', .34, 0, -.08, 0, 9, .05, 9);
    for (const z of [-2.2, .2, 2.4]) add('#eef4ff', 7, 4.4, 1.5, z, .05, 1.9, 1.3);
    add('#fff6e8', 5, -1, 1.5, 4.4, 2.2, 1.9, .05); add('#fff6e8', 4, 2.4, 1.5, 4.4, 1.2, 1.9, .05);
    for (const x of [-2, 0, 2]) add('#fff', 9, x, 2.82, 0, .16, .05, 1.6);
    const p = new THREE.PMREMGenerator(this.r), t = p.fromScene(s, .012, .05, 30, { position: new THREE.Vector3(0, 1.3, 0) }).texture; p.dispose(); return t;
  },

  // ---- finishes ------------------------------------------------------------
  drawTexture(f, w, h, S, wrap = {}) {
    const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: w > 256, minFilter: w > 256 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace, ...wrap });
    const u = this.texMat.uniforms; u.K.value = f.k; u.V.value = f.v ?? 1; u.A.value.set(f.c); u.B.value.set(f.d || f.c); u.C.value.set(f.e || f.d || f.c); u.S.value.set(...S);
    this.quad.material = this.texMat; this.r.setRenderTarget(rt); this.r.render(this.qScene, this.cam); this.r.setRenderTarget(null); return rt;
  },
  texture(id) {
    let rt = this.tex.get(id);
    if (!rt) {
      const f = FIN[id], n = this.small ? 1024 : 2048;
      const way = f.k > 5 || f.k === 0 ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping;
      rt = this.drawTexture(f, n, n, f.S, { wrapS: way, wrapT: way, anisotropy: this.r.capabilities.getMaxAnisotropy() }); const t = rt.texture;
      t.repeat.set(1 / f.S[0], 1 / f.S[1]); if (f.k === 8) t.rotation = Math.PI / 4;
    }
    this.tex.delete(id); this.tex.set(id, rt); return rt.texture;
  },
  // small picture of a finish for the panel
  swatch(id) {
    const f = FIN[id]; if (f.k === undefined) return null;
    const n = 88, s = f.k === 7 ? [.13, .13] : f.k === 6 ? [.3, .3] : f.k === 0 || f.k === 5 ? [.3, .3] : f.k === 1 ? [1.1, 1.1] : f.k === 3 ? [.22, .22] : f.k === 9 ? [.54, .54] : f.k === 10 ? [Math.min(1.2, f.S[0] / 2), Math.min(1.2, f.S[0] / 2)] : [.6, .6];
    if (f.k === 10 && f.S[0] < 2) s[0] = s[1] = .5;
    const rt = this.drawTexture(f, n, n, s), px = new Uint8Array(n * n * 4); this.r.readRenderTargetPixels(rt, 0, 0, n, n, px); rt.dispose();
    for (let i = 3; i < px.length; i += 4) px[i] = 255;
    const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), n, n), 0, 0); return c.toDataURL('image/jpeg', .85);
  },
  material(model, id, two) {
    const key = id + (two ? '2' : ''); let m = model.mats.get(key); if (m) return m;
    const f = FIN[id]; m = new THREE.MeshStandardMaterial({ roughness: f.r, metalness: f.m || 0, side: two ? THREE.DoubleSide : THREE.FrontSide });
    if (f.k !== undefined) { m.map = this.texture(id); if (f.b) { m.bumpMap = m.map; m.bumpScale = f.b * 900; } } else m.color.set(f.c);
    const L = this.L;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, L, { kLM: model.lm, kS: model.scale, kIsLed: { value: f.led || 0 }, kFill: { value: f.fill || 0 } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lmuv;varying vec2 vLm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLm=lmuv;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vLm;uniform sampler2D kLM;uniform vec4 kS;uniform vec3 kSky,kKey,kLed,kFlo,kAmb;uniform float kEnv,kGlow,kIsLed,kFill;')
        .replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment.replace(/\)\.x/g, ').a'))
        .replace('#include <lights_fragment_maps>', `
          vec4 kL=max(texture2D(kLM,vLm)*kS,0.);
          float kO=kL.r+kL.a,kB=1./(1.-.52*(1.-min(kO,1.))); // light that bounces once more in half-closed places
          vec3 kE=(kSky*kL.r+kFlo*kL.a)*kB+kKey*kL.g+kLed*kL.b+kAmb+kSky*kFill;
          irradiance+=PI*kE;
          radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*clamp(kO*1.25,0.,1.)*mix(vec3(1.),kE/max(max(kE.r,kE.g),max(kE.b,.001)),.25)*kEnv;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=kIsLed*kGlow*vec3(1.,.8,.55)*2.2;');
    };
    m.customProgramCacheKey = () => 'kitchen'; model.mats.set(key, m); return m;
  },
  setLight(eve, floorHex) {
    this.eve = eve; const L = this.L, m = (a, b) => a.map((v, i) => v + (b[i] - v) * eve), f = new THREE.Color(floorHex);
    L.kSky.value.set(...m([.74, .75, .765], [.43, .375, .315])); L.kKey.value.set(...m([.60, .57, .515], [.05, .06, .09])); L.kLed.value.set(...m([0, 0, 0], [2.05, 1.68, 1.25]));
    const k = m([.92, .90, .87], [.46, .39, .32]); L.kFlo.value.set(k[0] * (.25 + .75 * f.r), k[1] * (.25 + .75 * f.g), k[2] * (.25 + .75 * f.b));
    L.kAmb.value.set(...m([.018, .018, .018], [.006, .0045, .003])); L.kEnv.value = 1.05 - .6 * eve; L.kGlow.value = eve;
  },

  // ---- light ----------------------------------------------------------------
  initBake() {
    const n = 2048;
    this.shadow = new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType), format: THREE.RedFormat });
    this.shadowMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, colorWrite: false, uniforms: {},
      vertexShader: `uniform mat4 modelViewMatrix,projectionMatrix;in vec3 position;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `precision highp float;out vec4 o;void main(){o=vec4(1.);}` });
    this.bakeMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { D: { value: this.shadow.depthTexture }, M: { value: new THREE.Matrix4() }, P: { value: new THREE.Vector4() }, W: { value: new THREE.Vector4() } },
      vertexShader: `uniform mat4 modelMatrix;in vec3 position,normal;in vec2 bkuv;out vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=vec4(bkuv*2.-1.,0.,1.);}`,
      fragmentShader: `precision highp float;uniform highp sampler2D D;uniform mat4 M;uniform vec4 P,W;in vec3 w,n;out vec4 o;
      void main(){vec3 N=normalize(n),l;float e;if(P.w<.5){l=P.xyz;e=dot(N,l);}else{l=P.xyz-w;float r=dot(l,l);l/=sqrt(r);e=dot(N,l)*max(l.y,0.)/max(r,.006);}
       if(e<=0.)discard;vec3 t=normalize(abs(N.y)>.9?cross(N,vec3(1.,0.,0.)):cross(N,vec3(0.,1.,0.))),b=cross(N,t);float seen=0.;
       // four points a centimetre apart on the same surface soften each shadow edge
       for(int i=0;i<4;i++){vec4 s=M*vec4(w+N*.006+l*.004+(t*(i<2?1.:-1.)+b*(i%2==0?1.:-1.)*.6)*.011,1.);vec3 c=s.xyz/s.w*.5+.5;
        bool off=c.x<0.||c.x>1.||c.y<0.||c.y>1.;if(s.w<=0.||(P.w>.5&&off))continue;if(off||texture(D,c.xy).r>=c.z-.0004)seen+=.25;}
       if(seen==0.)discard;o=W*e*seen;}` });
    this.oCam = new THREE.OrthographicCamera(-3.7, 3.7, 3.7, -3.7, 0, 9); this.pCam = new THREE.PerspectiveCamera(155, 1, .02, 5); this.pCam.up.set(0, 0, -1);
    this.key = new THREE.Vector3(.80, .60, .42).normalize();
  },
  samples(model, quality) {
    const out = [], V = THREE.Vector3, ga = Math.PI * (3 - Math.sqrt(5)), up = Math.round(420 * quality), dn = Math.round(150 * quality), kn = Math.round(90 * quality);
    for (let i = 0; i < up; i++) { const y = (i + .5) / up, r = Math.sqrt(1 - y * y); out.push({ c: 0, d: new V(Math.cos(i * ga) * r, y, Math.sin(i * ga) * r), w: 2 / up }); }
    for (let i = 0; i < dn; i++) { const y = -(i + .5) / dn, r = Math.sqrt(1 - y * y); out.push({ c: 3, d: new V(Math.cos(i * ga) * r, y, Math.sin(i * ga) * r), w: 2 / dn }); }
    const a = new V(0, 1, 0).cross(this.key).normalize(), b = this.key.clone().cross(a);
    for (let i = 0; i < kn; i++) { const r = Math.sqrt((i + .5) / kn) * .34, t = i * ga; out.push({ c: 1, d: this.key.clone().addScaledVector(a, r * Math.cos(t) * 1.5).addScaledVector(b, r * Math.sin(t)).normalize(), w: 1 / kn }); }
    for (const p of model.data.leds) out.push({ c: 2, p: new V(...p).multiplyScalar(.001), w: .017 });
    for (let i = out.length - 1, s = 7; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1);[out[i], out[j]] = [out[j], out[i]]; }
    return out;
  },
  startBake(model, quality = 1) {
    if (!this.spare || this.spare.width !== model.size) this.spare = this.lightTarget(model.size);
    model.job = { list: this.samples(model, quality), i: 0, rt: this.spare, first: !model.baked, done: [0, 0, 0, 0], total: [0, 0, 0, 0] }; this.spare = null;
    for (const s of model.job.list) model.job.total[s.c]++;
    this.r.setRenderTarget(model.job.rt); this.r.clear(); this.r.setRenderTarget(null);
    if (model.job.first) model.lm.value = model.job.rt.texture;
  },
  lightTarget(n) { return new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); },
  // adds a few light passes; returns true when finished
  bakeStep(model, count) {
    const j = model.job, r = this.r, s = model.scene, u = this.bakeMat.uniforms; if (!j) return true;
    const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; s.updateMatrixWorld();
    const env = s.environment; s.environment = null;
    for (let k = 0; k < count && j.i < j.list.length; k++, j.i++) {
      const q = j.list[j.i]; let cam;
      if (q.d) { cam = this.oCam; cam.up.set(Math.abs(q.d.y) > .95 ? 1 : 0, Math.abs(q.d.y) > .95 ? 0 : 1, 0); cam.position.set(1.6, 1.35, 1.7).addScaledVector(q.d, 4.5); cam.lookAt(1.6, 1.35, 1.7); u.P.value.set(q.d.x, q.d.y, q.d.z, 0); }
      else { cam = this.pCam; cam.position.copy(q.p); cam.lookAt(q.p.x, 0, q.p.z); u.P.value.set(q.p.x, q.p.y, q.p.z, 1); }
      cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); u.M.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      for (const m of model.nocast) m.visible = false;
      s.overrideMaterial = this.shadowMat; r.setRenderTarget(this.shadow); r.clear(); r.render(s, cam);
      for (const m of model.nocast) m.visible = true;
      u.W.value.set(q.c === 0 ? q.w : 0, q.c === 1 ? q.w : 0, q.c === 2 ? q.w : 0, q.c === 3 ? q.w : 0);
      s.overrideMaterial = this.bakeMat; r.setRenderTarget(j.rt); r.render(s, cam); j.done[q.c]++;
    }
    s.overrideMaterial = null; s.environment = env; r.setRenderTarget(null); r.toneMapping = tm;
    if (j.first) model.scale.value.set(...j.total.map((t, i) => j.done[i] ? t / j.done[i] : 0));
    if (j.i < j.list.length) return false;
    if (model.rt) this.spare = model.rt; model.rt = j.rt; model.lm.value = j.rt.texture; model.scale.value.set(1, 1, 1, 1); model.baked = true; model.job = null; return true;
  },

  // ---- models -----------------------------------------------------------------
  model(layout) {
    const key = layout.mid + '-' + layout.nook + '-' + layout.pen; let m = this.models.get(key); if (m) return m;
    m = { key, data: buildKitchen(layout), mats: new Map(), nocast: [], meshes: [], size: this.small ? 1024 : 2048, lm: { value: null }, scale: { value: new THREE.Vector4(1, 1, 1, 1) }, scene: new THREE.Scene(), doors: {}, baked: false, open: 0 };
    m.scene.environment = this.env; this.build(m); this.models.set(key, m); this.startBake(m); return m;
  },
  build(m) {
    // 1. turn parts into patches: a grid of points that gets its own rectangle in the light picture
    const patches = [], sets = new Map();
    const setFor = p => { const k = p.g + '|' + p.slot + '|' + (p.two || '') + '|' + (p.nocast || ''); let s = sets.get(k); if (!s) sets.set(k, s = { g: p.g, slot: p.slot, two: p.two, nocast: p.nocast, pos: [], nor: [], uv: [], idx: [], lm: [], bk: [] }); return s; };
    for (const p of m.data.parts) {
      const s = setFor(p), d = p.d || 12;
      if (p.box) {
        const [x0, x1, y0, y1, z0, z1] = p.box, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, sk = p.skip || '';
        const face = (name, n, c, w, h, uv) => { if (sk.includes(name)) return; const b = s.pos.length / 3;
          c.forEach((v, i) => { s.pos.push(v[0] / 1000, v[1] / 1000, v[2] / 1000); s.nor.push(...n); const t = uv(v); s.uv.push(...(p.h ? [t[1] / 1000, t[0] / 1000 + .7] : [t[0] / 1000 + .7, t[1] / 1000])); s.lm.push(0, 0); s.bk.push(0, 0); });
          s.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); patches.push({ s, b, uv: [[0, 0], [1, 0], [1, 1], [0, 1]], w: w / d, h: h / d }); };
        const X = v => [v[2], v[1]], Y = v => [v[0], v[2]], Z = v => [v[0], v[1]];
        face('+x', [1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], dz, dy, X); face('-x', [-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], dz, dy, X);
        face('+y', [0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], dx, dz, Y); face('-y', [0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], dx, dz, Y);
        face('+z', [0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], dx, dy, Z); face('-z', [0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], dx, dy, Z);
      } else {
        const { f, nu, nv } = p, b = s.pos.length / 3, uvs = [], V = THREE.Vector3, e = 1e-3;
        // turned shapes keep their hard edges: each ring of the profile gets its own points
        const rows = []; if (p.flat) for (let j = 0; j < nv; j++) rows.push([j / nv, 1], [(j + 1) / nv, -1]); else for (let j = 0; j <= nv; j++) rows.push([j / nv, 0]);
        for (const [v, side] of rows) for (let i = 0; i <= nu; i++) {
          const u = i / nu, P = new V(...f(u, v)), v0 = side > 0 ? v : Math.max(0, v - e * 5), v1 = side < 0 ? v : Math.min(1, v + e * 5), uu = Math.min(Math.max(u, e), 1 - e);
          const N = new V(...f(uu + e, (v0 + v1) / 2)).sub(new V(...f(uu - e, (v0 + v1) / 2))), Q = new V(...f(u, v1)).sub(new V(...f(u, v0)));
          if (N.lengthSq() < 1e-9) { const vv = v < .5 ? v + .02 : v - .02; N.set(...f(uu + e, vv)).sub(new V(...f(uu - e, vv))); }
          N.cross(Q).normalize(); if (!isFinite(N.x) || !N.lengthSq()) N.set(0, 1, 0);
          s.pos.push(P.x / 1000, P.y / 1000, P.z / 1000); s.nor.push(N.x, N.y, N.z); s.uv.push(u * p.w / 1000, v * p.h / 1000); s.lm.push(0, 0); s.bk.push(0, 0); uvs.push([u, v]);
        }
        for (let j = 0; j < rows.length - 1; j += p.flat ? 2 : 1) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; s.idx.push(a, a + 1, c + 1, a, c + 1, c); }
        patches.push({ s, b, uv: uvs, w: p.w / d, h: p.h / d });
      }
    }
    // 2. pack the rectangles
    const N = m.size; patches.sort((a, b) => b.h - a.h); let k = this.small ? .62 : 1.15;
    for (; ; k *= .95) { let x = 0, y = 0, row = 0, ok = true;
      for (const p of patches) { p.W = Math.min(N, Math.max(2, Math.ceil(p.w * k))); p.H = Math.min(N, Math.max(2, Math.ceil(p.h * k))); }
      patches.sort((a, b) => b.H - a.H || b.W - a.W);
      for (const p of patches) { if (x + p.W > N) { x = 0; y += row; row = 0; } if (y + p.H > N) { ok = false; break; } p.x = x; p.y = y; x += p.W; row = Math.max(row, p.H); }
      if (ok) break; }
    m.fill = k;
    for (const p of patches) p.uv.forEach(([u, v], i) => { const j = (p.b + i) * 2; p.s.lm[j] = (p.x + .5 + u * (p.W - 1)) / N; p.s.lm[j + 1] = (p.y + .5 + v * (p.H - 1)) / N; p.s.bk[j] = (p.x + u * p.W) / N; p.s.bk[j + 1] = (p.y + v * p.H) / N; });
    // 3. meshes, with doors as moving groups
    const G = m.data.groups, obj = { static: m.scene }, piv = { static: [0, 0, 0] };
    for (const id in G) { const g = G[id], pp = piv[g.parent], pv = g.pivot || pp; piv[id] = pv; const o = obj[id] = new THREE.Group(); o.position.set(...pv.map((v, i) => (v - pp[i]) / 1000)); o.userData = { id, home: o.position.clone() }; obj[g.parent].add(o); let top = id; while (!G[top].door) top = G[top].parent; (m.doors[top] ||= { t: 0, to: 0, list: [] }).list.push([o, g]); }
    for (const s of sets.values()) {
      const g = new THREE.BufferGeometry(), pv = piv[s.g]; for (let i = 0; i < s.pos.length; i += 3) for (let a = 0; a < 3; a++) s.pos[i + a] -= pv[a] / 1000;
      const at = (n, a, c) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, c)); at('position', s.pos, 3); at('normal', s.nor, 3); at('uv', s.uv, 2); at('lmuv', s.lm, 2); at('bkuv', s.bk, 2); g.setIndex(s.idx);
      const me = new THREE.Mesh(g); me.userData = { slot: s.slot, two: s.two }; me.frustumCulled = false; obj[s.g].add(me); m.meshes.push(me); if (s.nocast) m.nocast.push(me);
    }
  },
  // moves doors towards where they should be; returns true while something moves
  moveDoors(m, dt, instant) {
    let busy = false;
    for (const id in m.doors) { const d = m.doors[id]; if (d.t === d.to) continue; busy = true; const step = instant ? 1 : dt / .55; d.t = d.to > d.t ? Math.min(d.to, d.t + step) : Math.max(d.to, d.t - step);
      const e = d.t * d.t * (3 - 2 * d.t); for (const [o, g] of d.list) { if (g.move) o.position.copy(o.userData.home).add(new THREE.Vector3(...g.move).multiplyScalar(e / 1000)); else o.rotation[g.axis] = g.angle * e; } }
    return busy;
  },
  finishOf(opt, slot) {
    if (slot === 'shelf') return WOOD.includes(opt.tall) ? opt.tall : WOOD.includes(opt.base) ? opt.base : 'oak';
    
    let id = opt[slot] || slot; if (FIN[id] && FIN[id].ref) id = opt[FIN[id].ref]; return id;
  },
  dress(m, opt) { for (const me of m.meshes) me.material = this.material(m, this.finishOf(opt, me.userData.slot), me.userData.two); }
};
