// What everything is made of: granite, painted lime plaster, brass, leaf, and letters cut into black stone.
// Every object is drawn by one material, matter(). What a piece is made of travels with the piece as a number (KIND).
import * as THREE from 'three';

/** phones: a shader that may throw a pixel away stops the chip from skipping stones that are hidden behind others, so there it never does */
export const MODE = { lite: false };
export const U = { uB: { value: 1 }, uB0: { value: 1 }, uVP: { value: new THREE.Matrix4() }, uVP0: { value: new THREE.Matrix4() }, uClip: { value: -99 }, uDetail: { value: null }, uFogN: { value: new THREE.Color() }, uFogS: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(.5, .6, .6).normalize() }, uFog: { value: .0042 }, uFogD: { value: 160 }, uT: { value: 0 }, uT0: { value: 0 }, tDepth: { value: null }, tGran: { value: null }, tPlas: { value: null }, uLamp: { value: 0 }, uClay: { value: 0 }, uHard: { value: 0 }, uJ: { value: 0 }, uHand: { value: new THREE.Vector4(0, -99, 0, 0) }, uHand0: { value: new THREE.Vector4(0, -99, 0, 0) }, uTap: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, -99)) }, uOut: { value: .42 }, uAcc: { value: 0 }, uLit: { value: new THREE.Vector4(0, 1, 0, 0) }, uSunL: { value: new THREE.Color() }, uKey: { value: new THREE.Vector3(-.52, .60, .61).normalize() }, uPool: { value: new THREE.Vector4(0, 20, 0, 1e4) }, tVol: { value: null }, uVolA: { value: new THREE.Vector3() }, uVolB: { value: new THREE.Vector3(1, 1, 1) }, uVolK: { value: new THREE.Vector3(1, 1.25, .16) }, uPen: { value: new THREE.Vector4(96, 250, .035, 12) } };

const PLACE = `
uniform float uB,uB0,uT,uT0,uWind,uOut; uniform vec4 uHand,uHand0,uTap[4]; uniform mat4 uVP, uVP0, uM0; attribute vec4 iA, iB, iC; attribute vec4 iD; attribute vec4 ink;
float h1(float n){ return fract(sin(n*91.7)*4375.5); }
mat3 spin(float y,float x){ float c=cos(y),s=sin(y),k=cos(x),q=sin(x); return mat3(c,0.,-s, 0.,1.,0., s,0.,c)*mat3(1.,0.,0., 0.,k,q, 0.,-q,k); }
float land(float B){ return iB.w<0. ? 1. : clamp((B*1.06-iB.w)/.06,0.,1.); }
/* the stones feel a hand: they lean out under the pointer, and a tap runs through them like a ripple. iD.w: 1 = stands free (dolls, bells), so it hops and turns; 0 = laid in a wall */
float feel(float t,vec4 H){ if(iB.w<0.&&iD.w<.5) return 0.; vec3 c=iA.xyz+vec3(0.,.6,0.); float d=distance(c,H.xyz),k=H.w*exp(-d*d*.16); for(int i=0;i<4;i++){ float a=t-uTap[i].w; if(a>0.&&a<2.6){ float r=distance(c,uTap[i].xyz),q=a*15.-r; k+=step(0.,q)*exp(-q*.42-r*.13)*sin(q*1.25)*1.15; } } return k; }
mat3 turnOf(float B,float f){ float e=1.-land(B); e*=e; float r=h1(iA.x*3.1+iA.y*7.7+iA.z); return spin(iA.w+e*(r-.5)*9.+f*(iD.w>.5?.55:(r-.5)*.16), iD.x+e*(h1(r*9.)-.5)*7.+(iD.w>.5?0.:f*.05)); }
vec3 breeze(vec3 p,float t){ float y=iA.y+p.y; return uWind*(vec3(sin(t*1.1+iA.x*.09),0.,cos(t*.8+iA.z*.11))*y*y*.0011+vec3(0.,sin(t*2.3+iA.w*7.+iA.x)*p.x*p.x*.014,0.)); }
vec3 place(vec3 p,float B,float t,vec4 H){ float f=feel(t,H); float k=land(B),e=1.-k,r=h1(iA.x*3.1+iA.y*7.7+iA.z); vec3 out3=normalize(vec3(iA.x+.01,0.,iA.z+4.)); return turnOf(B,f)*(p*vec3(1.,iD.y,1.)*iC.x*smoothstep(0.,.25,k))+iA.xyz+(iD.w>.5?vec3(0.,abs(f)*.55,0.):vec3(sin(iA.w),0.,cos(iA.w))*uOut*f)+e*e*(vec3(0.,16.+r*10.,0.)+out3*(5.+r*13.)); }`;


// the sun is a disc: find how far away the thing casting the shadow is, then blur by that much. Tight at the foot, soft far off.
const PCSS = `#ifdef USE_SHADOWMAP
float sunShade(sampler2D m,vec2 size,float k,float b,float rad,vec4 c){ vec3 q=c.xyz/c.w; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uJ)*6.2832,W=uPen.x,D=uPen.y; int N=int(uPen.w);
  if(N<1){ float s=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)-.5; s+=step(q.z-.12/D,texture(m,q.xy+o/size).r); } return s*.25; }
  float far=0.,hit=0.; for(int i=0;i<8;i++){ float r=sqrt((float(i)+.5)/8.),a=float(i)*2.39996+n; float z=texture(m,q.xy+vec2(cos(a),sin(a))*r*1.5/W).r,d=(q.z-z)*D; if(d>.12+r*.8){ far+=d; hit+=1.; } } if(hit<.5) return 1.;
  float R=clamp(far/hit*uPen.z,.6*W/size.x,1.5),s=0.; for(int i=0;i<N;i++){ float r=sqrt((float(i)+.5)/float(N)),a=float(i)*2.39996+n; s+=step((q.z-texture(m,q.xy+vec2(cos(a),sin(a))*r*R/W).r)*D,.09+r*R*.9); } return s/float(N); }
#endif`;
/** two tiles of real surface, worked out once on the graphics card. Granite: slope, slope, mineral grain, height. Plaster: slope, slope, where paint lets go, cracks and dirt. */
export function quarry(r, N) {
  const lib = `precision highp float; in vec2 u; out vec4 o; vec2 h2(vec2 p,float n){ p=mod(p,n); vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+n*.013); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
    float vn(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i,n).x,h2(i+vec2(1.,0.),n).x,f.x),mix(h2(i+vec2(0.,1.),n).x,h2(i+1.,n).x,f.x),f.y); }
    float fbm(vec2 q,float n,int O){ float s=0.,a=.5; for(int i=0;i<O;i++){ s+=a*vn(q*n,n); n*=2.; a*=.5; } return s; }
    vec3 vor(vec2 q,float n){ vec2 p=q*n,i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),h=h2(i+g,n); float d=length(g+h-f); if(d<a){ b=a; a=d; id=h.x*.6+h.y*.4; } else if(d<b) b=d; } return vec3(a,b,id); } `;
  const src = [`${lib} float H(vec2 q){ vec2 w=q+.02*vec2(fbm(q,5.,3),fbm(q+.37,5.,3)); vec3 dent=vor(w*vec2(1.,1.),26.); vec3 pit=vor(q,90.); return fbm(q,4.,6)*.9+smoothstep(.0,.75,dent.x)*.09*step(.35,dent.z)-smoothstep(.34,.0,pit.x)*.05*step(.7,pit.z)+fbm(q,48.,4)*.22; }
    void main(){ float e=1./SIZE,h=H(u); vec3 g=vor(u+.004*fbm(u,40.,2),120.),k=vor(u+.31,60.); float m=mix(.55,.35+.65*g.z,.75); m=mix(m,1.,step(.86,k.z)*smoothstep(.5,.3,k.x)*.7); m=mix(m,.04,step(k.z,.17)*smoothstep(.46,.36,k.x)); vec2 s=vec2(H(u-vec2(e,0.))-H(u+vec2(e,0.)),H(u-vec2(0.,e))-H(u+vec2(0.,e)))*SIZE/60.; o=vec4(clamp(s*.5+.5,0.,1.),m,clamp(h/1.4,0.,1.)); }`,
  `${lib} float crack(vec2 q){ vec2 w=q+.035*vec2(fbm(q,7.,4),fbm(q+.61,7.,4)); vec3 v=vor(w,5.); return 1.-smoothstep(.0,.018,(v.y-v.x)*(.5+1.6*vn(q*9.,9.))); }
    float H(vec2 q){ return fbm(q*vec2(1.,1.),3.,3)*1.5+fbm(q,22.,4)*.34+vn(q*vec2(170.),170.)*.035-crack(q)*.07; }
    void main(){ float e=1./SIZE; vec2 s=vec2(H(u-vec2(e,0.))-H(u+vec2(e,0.)),H(u-vec2(0.,e))-H(u+vec2(0.,e)))*SIZE/60.; float chip=fbm(u,9.,7); o=vec4(clamp(s*.5+.5,0.,1.),clamp((chip-.25)*2.,0.,1.),clamp(fbm(u+.5,9.,5)*.8+.1-crack(u)*.75,0.,1.)); }`];
  const sc = new THREE.Scene(), cam = new THREE.Camera(), q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), null); q.frustumCulled = false; sc.add(q);
  [U.tGran, U.tPlas].forEach((slot, i) => { const t = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }); q.material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: src[i].replaceAll('SIZE', N + '.'), depthTest: false, depthWrite: false }); r.setRenderTarget(t); r.render(sc, cam); q.material.dispose(); slot.value = t.texture; }); r.setRenderTarget(null);
}

/** soft ripples for water and earth, and the big slow noise that decides where rain and dust go. rgb = normal, a = noise */
export function detail(N = 512) {
  const H = new Float32Array(N * N), R = new Float32Array(N * N); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, W = (i) => ((i % N) + N) % N;
  const soft = (F, cell, amp) => { const g = Array.from({ length: cell * cell }, r), f = (x) => x * x * (3 - 2 * x); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cell, v = y / N * cell, i = u | 0, j = v | 0, a = f(u - i), b = f(v - j), q = (p, o) => g[(p % cell) + (o % cell) * cell]; F[y * N + x] += amp * ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b - .5); } };
  soft(H, 26, 1.1); soft(H, 64, .42); soft(R, 5, .5); soft(R, 13, .35); soft(R, 90, .16);
  const px = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const at = (i, j) => H[W(j) * N + W(i)], dx = (at(x - 1, y) - at(x + 1, y)) * 1.5, dy = (at(x, y - 1) - at(x, y + 1)) * 1.5, l = 1 / Math.hypot(dx, dy, 1), q = (y * N + x) * 4; px[q] = 127.5 + dx * l * 127; px[q + 1] = 127.5 + dy * l * 127; px[q + 2] = 127.5 + l * 127; px[q + 3] = Math.max(0, Math.min(255, 128 + R[y * N + x] * 190)); }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** What each spot around the tower can see: how much open sky (a), and how much sunlit colour (rgb). Worked out once, by walking rays through a coarse block model of the pieces. */
export function survey(parts, build, sun, cell) {
  const lo = new THREE.Vector3(-24, -1, -14), n = [48 / cell | 0, 66 / cell | 0, 30 / cell | 0], [X, Y, Z] = n, C = new Float32Array(X * Y * Z * 3), F = new Uint8Array(X * Y * Z), col = new THREE.Color(), id = (x, y, z) => x + X * (y + Y * z);
  for (const k in parts) { if (/bulb|flame|frond|trunk|coconut|lamp/.test(k)) continue; const g = build(k); g.computeBoundingBox(); const b = g.boundingBox; for (const p of parts[k]) { const s = p.s ?? 1, c = Math.abs(Math.cos(p.yaw || 0)), q = Math.abs(Math.sin(p.yaw || 0)), hx = (b.max.x - b.min.x) / 2 * s, hz = (b.max.z - b.min.z) / 2 * s, wx = hx * c + hz * q, wz = hx * q + hz * c; col.set(p.c ?? 0xffffff); const at = (v, o, m) => Math.min(m, Math.max(0, Math.round((v - o) / cell - .5)));
    for (let z = at(p.z - wz * .8, lo.z, Z - 1), z1 = at(p.z + wz * .8, lo.z, Z - 1); z <= z1; z++) for (let y = at(p.y + .1, lo.y, Y - 1), y1 = at(p.y + (b.max.y * s * (p.sy ?? 1)) - .2, lo.y, Y - 1); y <= y1; y++) for (let x = at(p.x - wx * .8, lo.x, X - 1), x1 = at(p.x + wx * .8, lo.x, X - 1); x <= x1; x++) { const i = id(x, y, z); F[i] = 1; C[i * 3] = col.r; C[i * 3 + 1] = col.g; C[i * 3 + 2] = col.b; } } }
  const walk = (x, y, z, d, N, first) => { let t = first; for (let i = 0; i < N; i++) { const a = Math.round(x + d[0] * t), b = Math.round(y + d[1] * t), c = Math.round(z + d[2] * t); if (a < 0 || b < 0 || c < 0 || a >= X || b >= Y || c >= Z) return -1; const k = id(a, b, c); if (F[k]) return k; t += 1; } return -1; };
  const lit = new Float32Array(F.length), S = [sun.x, sun.y, sun.z]; for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = id(x, y, z); if (F[i]) lit[i] = walk(x, y, z, S, 12, 1.6) < 0 ? 1 : 0; }
  const R = 18, dirs = Array.from({ length: R }, (_, i) => { const y = 1 - (i + .5) / R * 1.5, a = i * 2.4, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }), out = new Uint8Array(F.length * 4);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = id(x, y, z); let o = 0, r = 0, g = 0, b = 0; for (const d of dirs) { const h = walk(x, y, z, d, 9, 1); if (h < 0) o++; else if (lit[h]) { r += C[h * 3]; g += C[h * 3 + 1]; b += C[h * 3 + 2]; } } const q = 255 / R; out.set([r * q, g * q, b * q, o * q], i * 4); }
  const t = new THREE.Data3DTexture(out, X, Y, Z); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.tVol.value = t; U.uVolA.value.copy(lo); U.uVolB.value.set(X * cell, Y * cell, Z * cell);
}

export const KIND = { plaster: 0, granite: 1, leaf: 2, enamel: 3, polished: 4 };
const SURFACE = `
  vec3 no=normalize(vNo),an=abs(no),pw=an*an*an; pw*=pw; pw*=pw; pw/=pw.x+pw.y+pw.z; float dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uJ); int ax=dz<pw.x?0:dz<pw.x+pw.y?1:2; // look at each point from its nearest side; the seams are dithered and the anti-aliasing melts them
  vec3 Pp=vP*uGrain,Px=dFdx(Pp),Py=dFdy(Pp); vec2 q=ax==0?Pp.zy:ax==1?Pp.xz:Pp.xy,qx=ax==0?Px.zy:ax==1?Px.xz:Px.xy,qy=ax==0?Py.zy:ax==1?Py.xz:Py.xy;
  #define TX(t,k) textureGrad(t,q*k,qx*k,qy*k)
  vec3 wn=normalize(vWN); float side=1.-abs(wn.y),along=abs(wn.z)>abs(wn.x)?vW.x:vW.z; vec2 slope=vec2(0.);
  float big=texture2D(uDetail,vec2(along*.021+vW.y*.013,vW.y*.017-along*.004)).a, run=texture2D(uDetail,vec2(along*.19,vW.y*.0085+big*.06)).a*.65+texture2D(uDetail,vec2(along*.57,vW.y*.021)).a*.35; // rain runs straight down
  float curv=length(fwidth(no))/max(length(fwidth(vP)),1e-4),edge=smoothstep(3.5,15.,curv)*uEdge; vec3 base=vInk.rgb; gMetal=vMR.x;
  if(gMetal>.5){ vec4 a=TX(tPlas,.31); float tarn=smoothstep(.35,.75,a.a*.6+(1.-vMR.z)*.5+big*.25); base=mix(base,vec3(.30,.17,.065),tarn*.62); gRough=clamp(vMR.y+.10+.18*a.b+tarn*.30,.2,1.); slope=(a.xy-.5)*.22; }
  else if(vKind<.5){ vec4 a=TX(tPlas,.17),b=TX(tPlas,.71); float up=smoothstep(.35,.95,wn.y); // painted lime plaster
    float lime=dot(base,vec3(.3,.59,.11)); base=mix(vec3(lime)*vec3(1.02,.96,.86),base,.62)*.80*(.72+.30*a.a)*(.96+.05*vH)*(.82+.36*big); base=mix(base,vec3(.80,.74,.62)*lime*1.2,.08+.24*up*big); /* sun-faded */
    float let=a.b*.70+b.b*.30+edge*.12+(big-.5)*.62,off=smoothstep(.845,.87,let),deep=smoothstep(.93,.96,let),lip=smoothstep(.80,.845,let)*(1.-off); base*=1.-lip*.22; base=mix(base,vec3(.60,.52,.40)*(.66+.45*b.a),off); base=mix(base,vec3(.36,.17,.105)*(.6+.8*b.b),deep);
    float rain=smoothstep(.50,.80,run)*side*(.35+.65*smoothstep(1.,.5,vMR.z+big*.4)); base*=mix(vec3(1.),vec3(.30,.285,.27),rain*.62); base=mix(base,vec3(.12,.115,.10),up*smoothstep(.52,.78,big*.6+a.a*.4)*.5); base*=mix(1.,.62,smoothstep(.22,.03,a.a)); /* cracks hold dirt */
    gRough=mix(.74,.93,max(off,rain))-.1*a.a; slope=(a.xy-.5)*.95+(b.xy-.5)*.55; slope*=1.+off*.8; gCav=mix(.80,1.,a.a)*mix(1.,.86,deep); }
  else if(vKind<1.5){ vec4 a=TX(tGran,.125),b=TX(tGran,.55); // hand-dressed granite
    base*=(.50+.72*mix(a.b,b.b,.6))*(.88+.2*vH); base=mix(base,vec3(.60,.55,.42)*(.7+.5*b.b),smoothstep(.56,.72,big*.55+a.a*.45)*.45); float rain=smoothstep(.46,.78,run)*side; base*=mix(vec3(1.),vec3(.34,.33,.32),rain*.66); base=mix(base,vec3(.10,.125,.05),smoothstep(5.,-1.5,vW.y)*smoothstep(.5,.7,big*.6+b.a*.4)*.6); base*=1.+edge*.28;
    gRough=clamp(.86-.26*b.b*(1.-rain),.3,1.); slope=(a.xy-.5)*1.7+(b.xy-.5)*1.0; gCav=mix(.66,1.,smoothstep(.15,.65,a.a)); }
  else if(vKind<2.5){ vec4 a=TX(tPlas,.42); base*=(.62+.62*a.a)*(.80+.42*vH); base=mix(base,vec3(.42,.36,.10),smoothstep(.62,.9,a.b)*.4); gRough=.46+.3*a.b; slope=(a.xy-.5)*.9; }
  else if(vKind<3.5){ vec4 a=TX(tPlas,.2); gRough=.30+.25*a.b; base*=.86+.2*a.a; slope=(a.xy-.5)*.08; }
  else { vec4 a=TX(tGran,.16),b=TX(tGran,.62); float hewn=1.-smoothstep(.55,.62,max(0.,1.-edge)*step(.5,no.z)); // black temple granite, polished on the face, rough where it was split
    #ifdef CARVE
    vec2 rim=min(vQ,1.-vQ)*uBox/uRim; hewn=max(hewn,1.-smoothstep(.85,1.05,min(rim.x,rim.y)+(a.a-.5)*.9));
    #endif
    vec3 pol=vec3(.0075,.0074,.0076)+vec3(.045,.043,.040)*pow(b.b,4.)+.006*a.a; base=mix(pol,vec3(.135,.128,.118)*(.45+.9*b.b),hewn); gRough=mix(.30+.12*a.a,.88,hewn); slope=(a.xy-.5)*mix(.035,1.5,hewn)+(b.xy-.5)*mix(.02,.8,hewn); gCav=mix(1.,mix(.6,1.,a.a),hewn); }
  #ifdef CARVE
  if(no.z>.8){ vec2 sz=vec2(textureSize(tCut,0)),tx=1./sz,Qx=dFdx(vQ)*sz,Qy=dFdy(vQ)*sz; vec2 Q=(vCell+vQ)*uGrid; tx=1./sz; float l=max(0.,.5*log2(max(dot(Qx,Qx),dot(Qy,Qy))*uGrid.x*uGrid.x+1e-6)-.35);
    gSw=smoothstep(0.,.10,uCut*1.25-vQ.x+(TX(tGran,.62).a-.5)*.2); vec4 m=cutAt(Q,l); float cut=smoothstep(.12,.88,m.r),pl=m.b*(1.-cut);
    vec2 d1=tx*exp2(l)*1.2,d3=tx*4.; vec2 g1=vec2(cutAt(Q+vec2(d1.x,0.),l+.6).r-cutAt(Q-vec2(d1.x,0.),l+.6).r,cutAt(Q+vec2(0.,d1.y),l+.6).r-cutAt(Q-vec2(0.,d1.y),l+.6).r),g3=vec2(cutAt(Q+vec2(d3.x,0.),2.6).r-cutAt(Q-vec2(d3.x,0.),2.6).r,cutAt(Q+vec2(0.,d3.y),2.6).r-cutAt(Q-vec2(0.,d3.y),2.6).r); float deepcut=clamp(m.g/max(m.r,.05),0.,1.)*(1.-step(.02,m.b)); slope+=g1*mix(.10,.42,deepcut)+g3*1.5*cut*deepcut;
    vec3 Lv=normalize((viewMatrix*vec4(uLit.xyz,0.)).xyz),R2=cross(vR0,vR1),Lt=vec3(dot(vR0,Lv),dot(vR1,Lv),max(dot(R2,Lv),.12)); float d0=cutAt(Q,1.6).r; if(d0>.04) for(int i=0;i<6;i++){ float t=(float(i)+dz)/6.; gSh=min(gSh,1.-.95*mix(.0,1.,step(.5,m.g/max(m.r,.05)))*smoothstep(.03,.22,d0*(1.-t)-cutAt(Q+Lt.xy/Lt.z*uDeep*d0*t*tx,1.2).r)); } // the lip of the cut throws a real shadow into it
    vec4 b=TX(tGran,.62); vec3 leaf=mix(vec3(1.,.66,.235),vec3(.86,.47,.13),b.a*.6),pale=vec3(.80,.755,.67)*(.80+.3*b.b),dark=vec3(.03,.018,.012); vec3 fill=mix(mix(pale,leaf,m.g/max(m.r,.05)),dark,clamp(m.b/max(m.r,.05),0.,1.)*step(.02,m.b)); float gold=max(cut*clamp(m.g/max(m.r,.05),0.,1.),pl);
    base=mix(mix(base,leaf*.92,pl),fill,cut); gMetal=pl*.8+(gold-pl*gold)*.30; gRough=mix(gRough,mix(.95,.42+.22*b.a,gold),max(cut,pl)); float down=smoothstep(.95,.25,cutAt(Q+vec2(0.,tx.y*uDeep*.8),2.2).r)*cut*deepcut; gCav*=1.-.62*down; slope+=(b.xy-.5)*cut*.35; gGlow=base*max(cut,pl)*uGlow; { /* a lamp held to the stone: it follows the pointer and rakes across the cuts */ vec2 to=uGl.xy-vQ; to.x*=uGl.w; float near=exp(-dot(to,to)*9.)*uGl.z; vec3 l=normalize(vec3(to*1.4,.30)); vec3 nn=normalize(vec3(-slope*1.6,1.)); gRake=vec3(1.,.62,.30)*near*(base*(.25+1.9*max(dot(nn,l),0.))+gold*vec3(1.,.72,.36)*pow(max(dot(nn,normalize(l+vec3(0.,0.,1.))),0.),24.)*1.3+.02*(1.-cut)); } gCav*=1.-.25*smoothstep(.0,.5,d0)*(1.-cut); }
  #endif
  if(uClay>.5&&vKind<3.5){ base=vInk.rgb; gRough=.85; gCav=1.; slope*=0.; }
  gG=ax==0?vec3(0.,slope.y,slope.x):ax==1?vec3(slope.x,0.,slope.y):vec3(slope,0.); diffuseColor.rgb=base;`;
const PARS = `layout(location=1) out highp vec4 oVel; layout(location=2) out highp vec4 oNr; varying vec4 vC1,vC0,vInk; varying vec3 vMR,vW,vWN,vP,vNo,vR0,vR1; varying float vH,vKind; varying vec2 vQ,vCell; uniform float uClip,uFogD,uFog,uGlow,uLamp,uT,uGrain,uEdge,uCut,uDeep,uRim; uniform float uClay,uJ,uAcc; uniform vec4 uPool,uLit; uniform vec3 uSunL,uKey; uniform vec2 uGrid,uBox; uniform vec4 uGl; uniform vec3 uFogN,uFogS,uSun; uniform vec4 uPen; uniform highp sampler3D tVol; uniform vec3 uVolA,uVolB,uVolK; uniform sampler2D uDetail,tGran,tPlas,tCut,tWas;
  float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); } vec3 gG=vec3(0.),gGlow=vec3(0.),gRake=vec3(0.); float gRough=.8,gMetal=0.,gCav=1.,gSh=1.,gSw=1.;
  vec4 cutAt(vec2 q,float l){ vec4 a=textureLod(tCut,q,l);
  #ifdef SWAP
  if(gSw<.999) a=mix(textureLod(tWas,q,l),a,gSw);
  #endif
  return a; }`;
/** map: a flat picture (film stills). light: glows by itself. sand: the land. carve: { tex, grid, box, rim, deep, swap } letters cut into the +z face */
export function matter({ map = null, light = 0, own = null, wind = 0, sand = false, carve = null, grain = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map }); m.uWind = { value: wind }; m.uM0 = { value: new THREE.Matrix4() }; m.uGlow = { value: light };
  const c = carve || {}; m.cut = { tCut: { value: c.tex || null }, tWas: { value: c.tex || null }, uCut: { value: 1 }, uGrid: { value: c.grid || new THREE.Vector2(1, 1) }, uBox: { value: c.box || new THREE.Vector2(1, 1) }, uRim: { value: c.rim ?? .1 }, uDeep: { value: c.deep ?? 7 }, uGrain: { value: grain }, uGl: { value: new THREE.Vector4(0, 0, 0, 1) }, uEdge: { value: grain > 1 ? 0 : 1 } }; if (carve) { m.defines = { ...m.defines, CARVE: 1 }; if (c.swap) m.defines.SWAP = 1; }
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, m.cut, { uM0: m.uM0, uGlow: m.uGlow, uWind: m.uWind }, own || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PLACE}\nvarying vec4 vC1,vC0,vInk; varying vec3 vMR,vW,vWN,vP,vNo,vR0,vR1; varying float vH,vKind; varying vec2 vQ,vCell; uniform vec2 uBox;`)
      .replace('#include <beginnormal_vertex>', 'mat3 T3=turnOf(uB,feel(uT,uHand)); vec3 objectNormal=T3*normal; vWN=mat3(modelMatrix)*objectNormal; vNo=normal; vR0=normalize(mat3(modelViewMatrix)*T3[0]); vR1=normalize(mat3(modelViewMatrix)*T3[1]); vH=h1(iA.x*1.7+iA.y*3.3+iA.z*.9);')
      .replace('#include <begin_vertex>', `vec3 transformed=place(position,uB,uT,uHand)+breeze(position,uT); vec4 w1=modelMatrix*vec4(transformed,1.); vW=w1.xyz; vC1=uVP*w1; vC0=uVP0*uM0*vec4(place(position,uB0,uT0,uHand0)+breeze(position,uT0),1.); vInk=vec4(mix(iB.rgb,ink.rgb,step(.25,ink.a)),1.); float g=step(.25,ink.a)*step(ink.a,.75); vMR=vec3(max(iC.y,g),mix(iC.z,.3,g),iC.w); vKind=iD.z;
        vP=position*vec3(1.,iD.y,1.)*iC.x+(iD.z<.5?iA.xyz*spin(iA.w,iD.x):vec3(h1(iA.x+iA.y*2.1),h1(iA.z-iA.y),h1(iA.x*3.+iA.z))*23.); /* paint runs on across the joints, stones are each their own */ vQ=vec2(position.x/uBox.x+.5,position.y/uBox.y); vCell=vec2(iD.w,0.);`.replace('vCell=vec2(iD.w,0.);', 'vCell=vec2(mod(iD.w,64.),floor(iD.w/64.));'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${PCSS}`).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('getShadow( directionalShadowMap', 'sunShade( directionalShadowMap'))
      .replace('#include <clipping_planes_fragment>', MODE.lite ? '' : 'if(vW.y<uClip) discard;')
      .replace('#include <color_fragment>', map ? 'float dn=texture2D(uDetail,vMapUv*2.).a; diffuseColor.rgb*=.86+.2*dn; gRough=.34+.3*dn;' : sand ? `vec2 sp=vW.xz; float big=texture2D(uDetail,sp*.0021).a,mid=texture2D(uDetail,sp*.0137).a; vec4 near=texture2D(tGran,sp*.11),far0=texture2D(tPlas,sp*.027); diffuseColor.rgb=vInk.rgb*(.62+.5*big)*(.80+.34*mid)*(.70+.5*near.b); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.205,.055)*(.6+.7*far0.a),smoothstep(.46,.66,big+mid*.25-.06+far0.b*.12-.06)*.85); gRough=.95; if(uClay>.5) diffuseColor.rgb=vInk.rgb; vec2 sl=(near.xy-.5)*.7+(far0.xy-.5)*1.1; gG=vec3(sl.x,0.,sl.y)*(1.-uClay);` : SURFACE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.08,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${sand ? 'normal=normalize(normal+(viewMatrix*vec4(gG,0.)).xyz);' : map ? '' : 'normal=normalize(normal+(vR0*gG.x+vR1*gG.y+cross(vR0,vR1)*gG.z));'}`)
      .replace('#include <aomap_fragment>', `float occ=mix(vMR.z*mix(.62,1.,clamp(normal.y*.5+.75,0.,1.)),1.,uAcc)*gCav; vec3 vq=(vW+normalize(vWN)*1.2-uVolA)/uVolB; vec4 vol=all(lessThan(abs(vq-.5),vec3(.5)))?texture(tVol,vq):vec4(0.,0.,0.,1.); float open=mix(1.,min(1.,vol.a*uVolK.y),uVolK.x),spO=vMR.z*gCav*open,rs=smoothstep(.35,.5,gRough)*uAcc; occ*=mix(open,1.,uAcc); reflectedLight.indirectDiffuse*=occ*(1.-uAcc); /* a photograph gets its sky light from the samples, not from here */
        #if NUM_DIR_LIGHTS > 0
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-gMetal)*vol.rgb*uSunL*uVolK.z*gCav;
        #endif
        reflectedLight.indirectSpecular*=(1.-rs)*(1.+.5*gMetal)*mix(spO,1.,.3)*clamp(.45+vMR.z*.6,0.,1.); if(vKind>3.5) reflectedLight.indirectSpecular*=mix(.07,1.,gMetal); { /* the last sun comes through trees: a pool of light on what matters, broken by leaves, and shade round it */
          vec3 g=vW-uPool.xyz; float q=length(g*vec3(1.,.72,1.))/uPool.w; vec2 lp=vec2(dot(vW,normalize(cross(uSun,vec3(0.,1.,0.)))),vW.y-dot(vW.xz,uSun.xz)*.25); float leaf0=texture2D(uDetail,lp*.0105).a+.35*(texture2D(uDetail,lp*.043+uT*.0006).a-.5); float round0=smoothstep(1.15,.4,q); reflectedLight.indirectDiffuse*=mix(1.,.30+.70*round0,1.-uClay); reflectedLight.indirectSpecular*=mix(1.,.45+.55*round0,1.-uClay); if(uLit.w>.5&&uLit.y>0.) gSh*=mix(1.,.30+.70*round0,1.-uClay); float pool=mix(1.,.10+.90*smoothstep(1.,.35,q)*mix(.12,1.,smoothstep(.40,.53,leaf0)),1.-uClay); if(uLit.w<.5){ if(vKind<3.5||gMetal>.5) gSh*=pool; else if(gMetal<.2) gSh*=.22; } }
        reflectedLight.directDiffuse*=gSh*mix(1.,gCav,.4); reflectedLight.directSpecular*=gSh*(vKind>3.5?mix(.12,1.,gMetal):1.)*mix(1.,rs,uLit.w);
        #if NUM_DIR_LIGHTS > 0
        if(vKind>1.5&&vKind<2.5) reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.15,.4)*directionalLights[0].color*max(dot(-normal,directionalLights[0].direction),0.)*.16; // sun through a leaf
        #endif
        ${map ? 'totalEmissiveRadiance+=diffuseColor.rgb*uGlow*(.35+uLamp);' : carve ? 'totalEmissiveRadiance+=gGlow*(.4+1.7*uLamp)+gRake;' : 'totalEmissiveRadiance+=vInk.rgb*uGlow*uLamp;'}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        float lA=max(lum(outgoingLight),1e-4),lI=lum(reflectedLight.indirectDiffuse),lS=lum(reflectedLight.indirectSpecular);
        vec3 vd=vW-cameraPosition; float far=length(vd); vd/=far; float fg=1.-exp(-(min(far,150.)*.3+max(far-uFogD,0.)*2.6)*uFog*exp(-max(vW.y,0.)*.012)); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFogN,uFogS,pow(max(dot(vd,uSun),0.),6.)),fg);
        gl_FragColor.a=clamp(lI/lA,0.,1.)*(1.-fg); oVel=vec4((vC1.xy/vC1.w-vC0.xy/vC0.w)*.5,lS*(1.-fg),gMetal); oNr=vec4(normal*.5+.5,roughnessFactor);`).replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', ''); };
  m.customProgramCacheKey = () => `stone${map ? 1 : 0}${sand ? 1 : 0}${carve ? 1 : 0}${carve?.swap ? 1 : 0}`; return m;
}
const depthMat = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uM0: { value: new THREE.Matrix4() }, uWind: { value: 0 } }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PLACE}`).replace('#include <begin_vertex>', 'vec3 transformed=place(position,uB,uT,uHand);'); }; return m; };
export function pieces(geo, list, mat, shadow = true) { // list of { x,y,z,yaw,s,sy,tilt,c,metal,rough,ao,order,kind,cell }
  const n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n * 4), E = new Float32Array(n * 4), c = new THREE.Color(); list.forEach((p, i) => { A.set([p.x, p.y, p.z, p.yaw || 0], i * 4); c.set(p.c ?? 0xffffff); B.set([c.r, c.g, c.b, p.order ?? -1], i * 4); D.set([p.s ?? 1, p.metal || 0, p.rough ?? .3, p.ao ?? 1], i * 4); E.set([p.tilt || 0, p.sy ?? 1, p.kind || 0, p.cell || 0], i * 4); });
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (!g.attributes.ink) g.setAttribute('ink', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(D, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(E, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.customDepthMaterial = pieces.depth ||= depthMat(); return m;
}

