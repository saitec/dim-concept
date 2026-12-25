// The loader. Every morning in the south, someone draws a kolam at the door: one line of rice flour, looped round a grid of dots, then filled with colour.
// This one is drawn from the top of the screen to the bottom, as fast as the site loads. Then the floor is swept away in the same direction and you are in.
// It runs on its own thread, so it stays smooth while the main one builds a temple.
const FRAG = `#version 300 es
precision highp float; out vec4 o; uniform vec2 uR; uniform float uP,uOut,uT,uC;
float h(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.25+vn(p*4.1+3.)*.125+vn(p*8.3)*.0625; }
/* is the line open between two neighbouring dots? The same answer in all eight mirror images, so the drawing is symmetrical like a real one */
float gate(vec2 a){ a=abs(a); return step(.30,h(vec2(max(a.x,a.y),min(a.x,a.y))*1.7+4.)); }
/* signed distance to the line, in cells. Inside the loop round a dot is negative */
float loop(vec2 q,vec2 id){ vec2 s=sign(q+1e-5),p=abs(q); float X=gate(id*2.+vec2(s.x,0.)),Y=gate(id*2.+vec2(0.,s.y)); if(X>.5&&Y>.5) return (p.x+p.y-.5)*.7071; if(X<.5&&Y<.5) return length(p)-.2071; return (X>.5?length(p+vec2(0.,.5)):length(p+vec2(.5,0.)))-.7071; }
vec3 powder(float k){ k=mod(k,5.); return k<1.?vec3(.93,.05,.33):k<2.?vec3(1.,.62,.02):k<3.?vec3(.0,.55,.56):k<4.?vec3(.95,.24,.04):vec3(.28,.10,.62); }
void main(){ vec2 px=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y); float y=px.y/uC; vec2 c=(px-uR*.5)/uC,id=floor(c+.5),q=c-id; float rows=uR.y/uC,g=h(floor(px/1.5)),n=fbm(px/uC*7.);
  /* where the hand has got to: it goes down, and swings a little from side to side as it goes */
  float hand=uP*(rows+3.)-1.2, lag=.55*sin(c.x*1.3+uT*.6)+.35*vn(vec2(c.x*2.,uT*.4)), front=hand-y+lag;
  float f1=fbm(px/uC*2.3+20.); vec3 col=mix(vec3(.022,.030,.062),vec3(.050,.062,.115),f1)*(.8+.4*n); col+=step(.985,g)*.05; vec3 N=normalize(vec3((fbm(px/uC*7.+vec2(.05,0.))-n)*2.2,(fbm(px/uC*7.+vec2(0.,.05))-n)*2.2,1.)); float lit=.75+.5*dot(N,normalize(vec3(-.5,-.7,.6))); col*=lit;
  float d=loop(q,id),w=.052+.016*(n-.45),r=length(q);
  /* colour first in the middle of each loop, spreading out to the line */
  float ring=max(abs(id.x),abs(id.y))+min(abs(id.x),abs(id.y))*2., fill=smoothstep(.0,1.,(front-1.0)/1.4), edge=(g-.5)*.05+(n-.45)*.10; float inn=step(d,-w*.6), grow=mix(-.02,.62,fill), a1=smoothstep(.03,-.03,r-grow+edge)*inn*smoothstep(-w*.9,-w*1.5,d+edge*.25);
  float heap=.80+.34*g+.25*(n-.45); vec3 pw=powder(ring+1.); pw=mix(pw,powder(ring+2.),smoothstep(.19,.17,r+edge*.5)); col=mix(col,pw*heap*lit,a1*.97);
  vec2 q2=fract(c)-.5; float r2=length(q2),id2=dot(abs(floor(c)+.5),vec2(1.)); float a2=smoothstep(.03,-.03,r2-mix(-.05,.30,smoothstep(0.,1.,(front-1.7)/1.4))+edge)*step(w*1.5,d); col=mix(col,powder(id2+3.)*heap*lit*.9,a2*.95);
  /* the line itself: dry rice flour, heaped in the middle, spilling grains at the side */
  float on=smoothstep(0.,.10,front), l=smoothstep(w+.012,w-.012,abs(d)+(g-.5)*.030), dust=step(.90,g)*smoothstep(w*2.6,w,abs(d)); float dot0=smoothstep(.062,.045,r+(g-.5)*.02)*smoothstep(0.,.1,front+.8); float m=max(max(l,dust*.8)*on,dot0); float ridge=.80+.28*smoothstep(w,0.,abs(d))+.18*(g-.5); col=mix(col,vec3(.98,.95,.90)*ridge*lit,m);
  /* grains falling just ahead of the hand, and the lamp that follows it */
  float near=exp(-front*front*1.6); col+=vec3(1.,.90,.72)*step(.982,h(floor(px/2.)+floor(uT*24.)))*near*smoothstep(.35,.0,abs(d))*.8; float lamp=exp(-pow((y-hand)/(rows*.42),2.)); col*=.42+1.25*lamp+.55*smoothstep(.9,1.,uP); col*=mix(vec3(.80,.90,1.15),vec3(1.10,1.0,.88),lamp);
  /* swept away, top to bottom */
  float cut=uOut*(rows+3.)-1.5-y+(n-.45)*1.3+.45*sin(c.x*1.1)+(g-.5)*.35; float a=1.-smoothstep(-.02,.06,cut); col+=vec3(1.,.72,.34)*exp(-cut*cut*14.)*step(.001,uOut)*.55; vec3 s=mix(col*12.92,1.055*pow(max(col,0.),vec3(1./2.4))-.055,step(.0031308,col)); o=vec4(clamp(s,0.,1.)*a,a); }`;

/** draws on canvas. to(k): how much is loaded, 0..1. onFull: the drawing is finished. leave(): sweep it away, then onGone */
export function kolam(canvas, W, H, calm, say) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) { say('full'); return { to() {}, leave: () => say('gone') }; }
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.; gl_Position=vec4(v,0.,1.); }'], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('[kolam]', gl.getProgramInfoLog(p)); gl.useProgram(p);
  const u = (n) => gl.getUniformLocation(p, n), [uP, uOut, uT] = ['uP', 'uOut', 'uT'].map(u), uR = u('uR'), uC = u('uC'), fit = () => { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); gl.uniform2f(uR, W, H); gl.uniform1f(uC, Math.max(Math.min(W, H) / 7, Math.max(W, H) / 13)); }; fit();
  let want = 0, k = calm ? 1 : 0, out = 0, going = false, full = false, last = 0, t = 0, n = 0, slow = 0; const next = globalThis.requestAnimationFrame ? (f) => requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 16);
  const tick = (now) => { const dt = Math.min(.25, (now - (last || now)) / 1000); last = now; if (dt > .034) slow++; if (++n % 8 === 0) { if (slow > 5 && W > 300) { W = W * .6 | 0; H = H * .6 | 0; fit(); } slow = 0; } /* a weak chip draws a smaller one */ t += dt; /* never faster than a hand could, never quite still */ k = Math.min(1, k + dt * Math.min(.62, Math.max(.02, (want - k) * 3.2))); if (k > want && want < 1) k = Math.min(k, want + .06); if (k > .995 && want >= 1 && !full) { k = 1; full = true; say('full'); } if (going) out += dt / (calm ? .2 : 1.15);
    gl.uniform1f(uP, k); gl.uniform1f(uOut, out > 0 ? out * out * (1.6 - .6 * out) : 0); gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); if (out >= 1) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return say('gone'); } next(tick); }; next(tick);
  return { to(v) { want = Math.max(want, v); }, leave() { going = true; } };
}
if (typeof document === 'undefined') { let k; onmessage = ({ data: d }) => { if (d.canvas) k = kolam(d.canvas, d.W, d.H, d.calm, (m) => postMessage(m)); else if (d.leave) k.leave(); else k.to(d.to); }; }
/** the page's side of it: a worker where the browser can, the same code here where it can't */
export function open(canvas, calm) {
  const s = Math.min(devicePixelRatio || 1, 2) * Math.min(1, 1500 / Math.max(innerWidth, innerHeight)), W = Math.round(innerWidth * s), H = Math.round(innerHeight * s), when = {}, done = Object.fromEntries(['full', 'gone'].map((n) => [n, new Promise((r) => { when[n] = r; })])), say = (m) => when[m]?.();
  // in a worker when the host allows one, so loading can't make it stutter. Otherwise the same drawing, here
  let hand, last = 0, left = false; const here = () => { const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); hand = kolam(fresh, W, H, calm, say); hand.to(last); if (left) hand.leave(); };
  try { if (!canvas.transferControlToOffscreen) throw 0; const w = new Worker(new URL('./kolam.js', import.meta.url), { type: 'module' }), c = canvas.transferControlToOffscreen(); w.onmessage = ({ data }) => { say(data); if (data === 'gone') w.terminate(); }; w.onerror = () => { w.terminate(); here(); }; hand = { to: (v) => w.postMessage({ to: v }), leave: () => w.postMessage({ leave: 1 }) }; w.postMessage({ canvas: c, W, H, calm }, [c]); } catch { here(); }
  return { ...done, to: (v) => { last = v; hand.to(v); }, leave: () => { left = true; hand.leave(); } };
}
