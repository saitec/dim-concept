// Sound: one switch for everything, and only recorded files (assets/sfx), nothing synthesised.
// One-shots are from the Wyzowl SFX kit (CC0). The two ambient loops are from the
// Oculus Audio Pack (CC BY 4.0, credited in the footer). All one-shots are peak-normalised to -3 dB.
const FILES = ['press', 'release', 'toggle-on', 'toggle-off', 'enter', 'film', 'burst',
  'whoosh-1', 'whoosh-2', 'whoosh-3', 'whoosh-back', 'shimmer', 'shimmer-long', 'bed-wind', 'bed-chimes'];
const rand = (a, b) => a + Math.random() * (b - a);

export class Sound {
  on = false;
  buffers = {};
  lastPress = 0;
  streak = 0;
  lastWhoosh = '';

  start() {
    this.on = true;
    if (!this.ctx) this.build();
    this.ctx.resume();
    this.out.gain.setTargetAtTime(1, this.ctx.currentTime, 0.4);
  }

  stop() {
    this.on = false;
    if (this.ctx) this.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
  }

  build() {
    const c = this.ctx = new AudioContext();
    this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination);
    this.fx = c.createGain(); this.fx.gain.value = 0.55; this.fx.connect(this.out);
    // ambient: wind through trees (rises with scroll speed) + distant chimes (fades on the light page)
    this.windGain = c.createGain(); this.windGain.gain.value = 0; this.windGain.connect(this.out);
    this.chimeGain = c.createGain(); this.chimeGain.gain.value = 0; this.chimeGain.connect(this.out);
    this.loaded = Promise.all(FILES.map((n) => fetch(`assets/sfx/${n}.mp3`)
      .then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).then((buf) => { this.buffers[n] = buf; })
      .catch(() => {})));
    this.loaded.then(() => { this.loop('bed-wind', this.windGain); this.loop('bed-chimes', this.chimeGain); });
  }

  loop(name, dest) {
    const buf = this.buffers[name];
    if (!buf) return;
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.loop = true; s.connect(dest);
    s.start(0, Math.random() * buf.duration); // start mid-loop so the two beds never line up
  }

  // a sample with small drift in pitch and level, so repeats never sound copied
  play(name, volume = 0.5, delay = 0) {
    const buf = this.buffers[name];
    if (!this.on || !buf) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf;
    s.playbackRate.value = rand(0.95, 1.05);
    g.gain.value = volume * rand(0.88, 1.04);
    s.connect(g).connect(this.fx);
    s.start(c.currentTime + delay);
  }

  // button press: quieter when pressed fast and often
  press() {
    const now = performance.now();
    this.streak = now - this.lastPress < 180 ? this.streak + 1 : 0;
    this.lastPress = now;
    this.play('press', 0.45 * 0.75 ** Math.min(this.streak, 4));
  }

  // chapter change: never the same whoosh twice in a row; forward lands on a shimmer
  whoosh(forward) {
    if (!forward) return this.play('whoosh-back', 0.5);
    const pick = ['whoosh-1', 'whoosh-2', 'whoosh-3'].filter((n) => n !== this.lastWhoosh);
    this.lastWhoosh = pick[Math.floor(Math.random() * pick.length)];
    this.play(this.lastWhoosh, 0.5);
    this.play('shimmer', 0.22, 0.18);
  }

  // m = how much of the 3D world is on screen (0..1), v = scroll speed
  update(m, v) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime, k = Math.min(1, v);
    this.windGain.gain.setTargetAtTime((0.12 + 0.3 * k) * (0.35 + 0.65 * m), t, 0.3);
    this.chimeGain.gain.setTargetAtTime(0.16 * m, t, 0.8);
  }
}
