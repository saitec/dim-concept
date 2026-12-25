// Sound: one switch for everything, and only files (assets/sfx), nothing synthesised in code. Greetings are Fish Audio voices; the rest is Seed Audio. See CREDITS.md.
const FILES = ['day', 'dusk', 'stone', 'chisel', 'bell', 'hi', 'te', 'ta', 'kn', 'ml'];
const HELLO = ['hi', null, 'te', 'ta', 'kn', 'ml', 'ta', null]; // what each stop says when you arrive

export class Sound {
  on = false; buffers = {}; said = new Set(); rung = false;
  start() { this.on = true; if (!this.ctx) this.build(); this.ctx.resume(); this.out.gain.setTargetAtTime(1, this.ctx.currentTime, .4); }
  stop() { this.on = false; if (this.ctx) this.out.gain.setTargetAtTime(0, this.ctx.currentTime, .15); }
  build() {
    const c = this.ctx = new AudioContext(), gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }; this.out = gain(0, c.destination); this.fx = gain(.7, this.out); this.beds = [gain(0, this.out), gain(0, this.out)];
    Promise.all(FILES.map((n) => fetch(`assets/sfx/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => c.decodeAudioData(b)).then((b) => { this.buffers[n] = b; }).catch((e) => console.warn(`[sound] ${n}:`, e.message))))
      .then(() => ['day', 'dusk'].forEach((n, i) => { const b = this.buffers[n]; if (!b) return; const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .06; s.connect(this.beds[i]); s.start(); }));
  }
  /** a one-shot, a touch different every time */
  play(name, volume = .5, drift = .05) { const b = this.buffers[name]; if (!this.on || !b) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = 1 + (Math.random() * 2 - 1) * drift; g.gain.value = volume; s.connect(g).connect(this.fx); s.start(); }
  press() { this.play('chisel', .5); }
  /** the city says hello, once */
  greet(stop) { const n = HELLO[stop]; if (n && this.buffers[n] && !this.said.has(stop)) { this.said.add(stop); this.play(n, .8, 0); } }
  /** dusk 0..1, where we are 0..7 */
  update(dusk, s) { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; this.beds[0].gain.setTargetAtTime(.55 * (1 - dusk), t, .8); this.beds[1].gain.setTargetAtTime(.6 * dusk, t, .8); if (s > 5.8 && !this.rung && this.buffers.bell) { this.rung = true; this.play('bell', .55, 0); } if (s < 5) this.rung = false; }
}
