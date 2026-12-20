# The WebGL world (`js/world.js`)

`js/world.js` (709 lines) builds and renders the 3D scene behind the story section and the reveal screen: a dusk sky, a hilly terrain with a mirror lake, a ring of rocks, eight glowing shards, an instanced meadow (grass, reeds, flower stems, flower heads), falling petals, fireflies, and a bead sculpture that changes shape once per chapter and blows apart at the end. Everything goes through bloom and one lens pass. It also has a dream mode, where the camera drifts on its own, and it honours `prefers-reduced-motion`.

It uses three.js r170 (`three@0.170.0`), loaded from jsDelivr through the importmap in `index.html`. There is no build step. Addons come from `three/addons/` (`Reflector`, `MeshSurfaceSampler`, `mergeGeometries`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `ShaderPass`), see `js/world.js:6-13`.

For how the page loads this module and drives it, see [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 1. File layout

| Lines | What |
|---|---|
| `js/world.js:15-36` | Colour management off, `THREE` re-export, constants (`FOG`, `PAGE`, `S`, `LAKE`, `BEADS`), camera stops (`KEYS`, `REVEAL`) |
| `js/world.js:38-76` | Helpers (`ss`, `hash`, `vnoise`, `lakeD`, `heightAt`) and camera maths (`stopAt`, `place`, `PATH`, `nearPath`) |
| `js/world.js:78-133` | Shape builders (`crystalGeometry`, exported; `heartGeometry`; `sampleSurface`) and `BEAD_FRAG` |
| `js/world.js:136-179` | `World` constructor: state (reduced motion, dream, lost, reused scratch objects), renderer, context-loss listener, scene, lights, build order, window listeners |
| `js/world.js:181-292` | `sky()`, `terrain()`, `water()`, `rocks()`, `shards()` |
| `js/world.js:294-450` | `meadow(N)` |
| `js/world.js:452-539` | `sculpture(N)` and the halo rings |
| `js/world.js:541-609` | `petals(N)`, `fireflies(N)` |
| `js/world.js:611-636` | `post()` (bloom + lens) |
| `js/world.js:638-709` | Setters, `resize()`, `render(velocity)` |

Coordinates: y is up. The camera looks roughly toward −z. The sculpture floats at `S = (0, 9.5, -30)`. The lake is centred at `z = -24`. Most of the meadow is between `z = 34` and `z = -86`.

---

## 2. Public API

`main.js` imports the module dynamically (`await import('./world.js')`, `js/main.js:74`) and uses only the following.

| Export / member | Line | Used by `main.js` for |
|---|---|---|
| `class World(canvas)` | `js/world.js:136` | `new W.World($('#world'))` (`js/main.js:76`) |
| `world.render(velocity = 0)` | `js/world.js:658` | Called every animation frame while the story or reveal section is on screen, and every frame in dream mode (with `0`). `velocity` is the smoothed scroll speed in px/frame. |
| `world.setProgress(p)` | `js/world.js:638` | Story progress, `0..5` from scroll; in dream mode a `0..4` loop (section 15) |
| `world.progress` | `js/world.js:140` | Read by `setDream()` (`js/main.js:251`) so dream mode starts where the camera is |
| `world.setMode(m)` | `js/world.js:639` | `'story'` or `'reveal'` (always `'story'` in dream mode) |
| `world.setGust(g)` | `js/world.js:640` | Wind strength `0..1` from scroll speed (`min(1, abs(vel)/60)`); `0.25` in dream mode |
| `world.pulse()` | `js/world.js:641` | Lens kick on chapter change. Does nothing with reduced motion. |
| `world.setDream(on)` | `js/world.js:642` | Dream mode on or off (section 15) |
| `world.onLost` | `js/world.js:160` | Callback `main.js` sets (`js/main.js:77`); called when the WebGL context is lost |

`crystalGeometry()` (`js/world.js:79`) and `THREE` (`js/world.js:16`) are still exported, but `main.js` no longer uses either (the awards trophy that used them is gone). Inside `world.js`, `crystalGeometry()` builds the first sculpture shape (`js/world.js:454`). Nothing outside `world.js` imports `THREE` from it.

`resize()` (`js/world.js:644`) binds itself to `window` resize in the constructor (`js/world.js:177`). The constructor also listens to `pointermove` for the mouse parallax (`js/world.js:178`). There is no `dispose()`; the world lives for the page's lifetime. With `?debug`, `main.js` puts `world` on `window` so you can poke at it from the console (`js/main.js:79`).

The constructor throws if WebGL is not available, because `new THREE.WebGLRenderer` fails. `main.js` catches that and switches to the CSS fallback (`js/main.js:80-84`).

---

## 3. Renderer and scene setup

```js
THREE.ColorManagement.enabled = false; // colours are authored straight in sRGB
...
const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
r.setPixelRatio(Math.min(devicePixelRatio, this.mobile ? 1.5 : 1.6));
r.outputColorSpace = THREE.LinearSRGBColorSpace;
r.setClearColor(FOG);
```
(`js/world.js:15`, `js/world.js:155-158`)

- **Colour management is off** and the output colour space is `LinearSRGBColorSpace`. All hex colours and shader constants are written as sRGB values and reach the screen unchanged. Do not turn colour management back on without re-tuning every colour.
- **Tone mapping** is never set, so it stays three's default `NoToneMapping`. Values above 1.0 survive in the composer's render targets (three's `EffectComposer` and `UnrealBloomPass` use half-float targets) and are what the bloom picks up.
- **No MSAA** (`antialias: false`). Edges are softened only by bloom and grain.
- **Pixel ratio cap**: 1.6 on desktop, 1.5 on mobile.
- **Fog**: `new THREE.Fog(FOG, 45, 240)` with `FOG = #d9b3e3` (`js/world.js:162`). The custom shaders (water, meadow, petals) do their own fog with the same `smoothstep(45., 240., depth)`.
- **Camera**: `PerspectiveCamera(44, 1, 0.1, 900)` (`js/world.js:163`). `resize()` switches the FOV to 64 when the viewport is taller than wide (`w / h < 0.8`, `js/world.js:651`).
- **Lights** (`js/world.js:167-169`): `HemisphereLight('#efe2ff', '#6a3388', 3.1)`, a sun `DirectionalLight('#ffd9e8', 2.6)` at `(40, 50, -80)`, and a fill `DirectionalLight('#c9b2ff', 1.6)` at `(-30, 20, 40)`. They only affect the Lambert materials (terrain, rocks, shards). Everything else is a `ShaderMaterial` with baked lighting.

### Context loss

```js
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.onLost?.(); });
```
(`js/world.js:160`)

If the GPU drops the context, the world sets `lost` and calls `onLost`. From then on `render()` returns at once (`js/world.js:659`). `main.js`'s `onLost` turns dream mode off, drops its `world` reference and adds `body.no-webgl`, so the page falls back to the CSS gradient (`js/main.js:77`). There is no `webglcontextrestored` handler; the world does not come back until the page is reloaded.

### Quality tiers

There are two tiers, picked once in the constructor:

```js
this.mobile = window.matchMedia('(max-width: 900px)').matches;
const q = this.mobile ? 0.45 : 1;
```
(`js/world.js:138-139`)

| Thing | Desktop | Mobile (`<= 900px` wide at load) | Line |
|---|---|---|---|
| Pixel ratio cap | 1.6 | 1.5 | `js/world.js:156` |
| Terrain segments | 220 × 220 | 140 × 140 | `js/world.js:211` |
| Reflector texture scale | 0.5 × viewport | 0.35 × viewport | `js/world.js:244`, `:654` |
| Rocks per variant (6 variants) | 22 | 13 | `js/world.js:263` |
| Meadow `N` | 150000 | 67500 | `js/world.js:172` |
| Sculpture beads | 22000 | 9900 | `js/world.js:172` |
| Halo beads | 2600 | 1200 | `js/world.js:508` |
| Petals | 1600 | 720 | `js/world.js:173` |
| Fireflies | 520 | 234 | `js/world.js:173` |

`resize()` re-evaluates `this.mobile = w <= 900` (`js/world.js:646`), the same test as the CSS breakpoint `(max-width:900px)` and the constructor's `matchMedia`, so the two agree at exactly 900 px. On resize, that only changes the camera framing and the reflector size. Instance counts are fixed at construction. There is no FPS-based adaptive quality.

---

## 4. Shared constants and helpers

```js
const FOG = new THREE.Color('#d9b3e3');
const PAGE = new THREE.Vector3(0.973, 0.945, 0.957); // --bg, so the fade meets the page
const S = new THREE.Vector3(0, 9.5, -30);            // where the sculpture floats
const LAKE = { cx: 0, cz: -24, rx: 64, rz: 27 };
```
(`js/world.js:18-21`)

- `PAGE` is `--bg: #F8F1F4` from `css/style.css:9` written as 0..1 floats. If you change `--bg`, change `PAGE` too, or the end-of-story fade will not match the light page.
- `ss(e0, e1, x)` is a JS `smoothstep` (`js/world.js:38`). It is used everywhere for timing on `p`.
- `hash` / `vnoise` (`js/world.js:39-45`) are a deterministic 2D value noise returning `-1..1`. The terrain shape and the flower and reed patches are therefore the same on every load. Placement inside them uses `Math.random()`, so individual blades, rocks and beads differ each visit.

### Frame-rate-independent easing

`render()` defines a small helper at the top of every frame:

```js
const per = (k) => 1 - Math.pow(1 - k, dt * 60);   // a per-frame easing at 60 fps, the same speed at any frame rate
```
(`js/world.js:661`)

`x += (target - x) * per(k)` moves `x` the fraction `k` of the way per 60 fps frame, and the same distance per second at 30, 120 or 144 Hz. It is used for the dream blend (`0.02`), the gust (`0.1`), the pointer smoothing (`0.05`) and the burst (`0.15`). The camera, the morph and the lens kick use their own `Math.pow(base, dt)` forms, which are also frame-rate independent. `dt` is capped at 0.05 s (`js/world.js:660`).

---

## 5. Sky

`sky()` (`js/world.js:181-208`) is a `SphereGeometry(500, 48, 24)` rendered from inside (`BackSide`, `depthWrite: false`, `fog: false`). The vertex shader writes `gl_Position = p.xyww`, which pins the sky to the far plane.

The fragment shader, from bottom to top:

1. Horizon pink `(.99,.80,.84)` to lilac `(.80,.69,.95)` over `y = -0.02..0.22`, then to violet `(.55,.47,.88)` over `y = 0.22..0.85`.
2. A sun in direction `normalize(.42, .06, -1)`: a wide glow `pow(s, 6) * .32` and a tight disk `pow(s, 260) * 1.5`. The disk goes above 1.0 and blooms. The same sun direction is the meadow's `uSun` (`js/world.js:360`), so blades glow when the camera looks toward the sun.
3. Clouds: two-level domain-warped `fbm` (5 octaves) on `d.xz / (y + .18)`, drifting with `uTime * (.006, .002)`. They are masked to `y = 0..0.95` and tinted pink.
4. Below the horizon it fades to `(.85,.70,.89)`.

`frustumCulled = false` on the sky mesh.

---

## 6. Terrain and `heightAt()`

```js
function heightAt(x, z) {
  const d = lakeD(x, z);
  let h = ss(0.86, 1.25, d) * 1.25 - 0.8;                         // lake bowl and shore
  h += vnoise(x * 0.035, z * 0.035) * 1.4 * ss(1.0, 1.5, d);       // rolling ground, flat near water
  h += vnoise(x * 0.14, z * 0.14) * 0.22;                          // small bumps
  h += ss(60, 170, -z) * 9 * (0.55 + 0.45 * vnoise(x * 0.012, 3.1)); // hills behind the lake
  h += ss(90, 150, Math.abs(x)) * 6;                               // hills at the sides
  return h;
}
```
(`js/world.js:47-55`, comments added here)

`lakeD(x, z)` (`js/world.js:46`) is the elliptical distance from the lake centre: `< 1` inside the ellipse `LAKE.rx × LAKE.rz`, `1` on the shore.

- Inside the lake (`d < 0.86`) the ground sits at about `-0.8`, below the water plane at `y = 0`.
- The shore ramps up between `d = 0.86` and `1.25` to about `+0.45`.
- Far behind (`z < -60`) hills rise up to 9 units. Toward the sides (`|x| > 90`) they rise up to 6 more.

`heightAt()` is the single source of ground height. Terrain vertices, rocks, shards, every meadow instance and the low fireflies all call it. If you change the terrain, everything else stays on the ground.

`terrain()` (`js/world.js:210-225`) builds a `PlaneGeometry(520, 520, seg, seg)` moved to `z = -90`, so it spans `x = -260..260`, `z = -350..170`. It sets each vertex's y from `heightAt` and writes vertex colours: `#4a1a6c`→`#6e2c94` by noise, toward sand `#b59bbf` where `y < 0.5` (the shore), toward `#7d4f9c` where `y` is 4..10 (hills). Material: `MeshLambertMaterial({ vertexColors: true, flatShading: true })`.

---

## 7. The lake (Reflector)

`water()` (`js/world.js:227-251`) uses three's `Reflector` with a custom shader.

```js
this.mirror = new Reflector(new THREE.PlaneGeometry(260, 140), {
  textureWidth: innerWidth * k, textureHeight: innerHeight * k, color: new THREE.Color('#ad98d6'), shader, clipBias: 0.003,
});
this.mirror.rotation.x = -Math.PI / 2;
this.mirror.position.set(0, 0, LAKE.cz);
```

- The plane is 260 × 140, flat at `y = 0`, centred at `z = LAKE.cz = -24`. It is larger than the lake ellipse (128 × 54). The terrain hides the parts outside the shore.
- The reflection texture is `k = 0.5` of the viewport (0.35 on mobile). `resize()` resizes it with the same factor (`js/world.js:654-655`).
- The fragment shader (`js/world.js:233-242`) offsets the projected UV by two layers of sine ripples (scale `.0045`), mixes the reflection 28% toward `color`, adds glints where `sin(...) * sin(...)` exceeds `.985` (these bloom), and fogs toward `fogColor` with `smoothstep(45., 240., vDepth)`.

**Cost:** the Reflector renders the whole scene a second time every frame from a mirrored camera, meadow included. This is the most expensive single item in the scene. See [Performance](#18-performance).

---

## 8. Rocks and shards

### Rocks (`js/world.js:253-278`)

- Six variants. Each is an `IcosahedronGeometry(1, v % 2)` whose vertices are pushed out by noise (`±28%`) with a lifted top.
- Each variant is one `InstancedMesh` with `per = 22` (13 on mobile) instances, so 132 rocks (78 on mobile) in 6 draw calls.
- Placement: a ring at `1.08..1.53 ×` the lake radii, rejecting spots within 14 units of the camera path (`nearPath(x, z) < 14 * 14`). 20% are "big" (base scale `2.4..4.6`), the rest `1.2..2.8`, all stretched tall (`y` scale `1.3..2.9×`).
- Colour: `#8a7795` with small per-instance HSL jitter via `setColorAt`. Lambert, flat shaded.

### Shards (`js/world.js:280-292`)

- Eight glowing crystals at fixed `(x, z)` positions listed in the code, for example `[-48, -62]` and `[52, -58]`.
- `OctahedronGeometry(1, 0)` scaled `(0.6, 2.4, 0.6)`; `MeshLambertMaterial` `#f472b6`, emissive `#ff4fa8` at 1.35.
- Scale is `1.4 + (i % 3) * .7`. Each floats `2.2 * scale` above the ground.
- `render()` spins them (`0.2 rad/s`) and bobs them `±0.4` (`js/world.js:701`). With reduced motion it skips this, so they stand still.
- They are 8 separate `Mesh` objects (8 draw calls), sharing one geometry and material.

---

## 9. The meadow: `meadow(N)`

`meadow(N)` (`js/world.js:294-450`) draws every grass blade, reed and flower stem as **one instanced mesh**, and every flower head as **one `Points` object**. Both use the same wind function, so the heads stay on their stems.

### 9.1 Blade geometry

```js
const SEG = 6, verts = [], idx = [];
for (let i = 0; i <= SEG; i++) { const t = i / SEG, w = 0.5 * Math.pow(1 - t, 0.85); verts.push(-w, t, 0, w, t, 0); }
for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
```
(`js/world.js:297-299`)

One blade is a flat strip: 7 rows × 2 vertices = 14 vertices, 12 triangles. It is 1 unit tall (`y = 0..1`) and 1 unit wide at the root, tapering to a point (`(1 - t)^0.85`). `position.y` doubles as the height parameter `h` (0 root, 1 tip) in the shader.

### 9.2 Per-instance attributes

Every instance is pushed by the `add(x, z, scale, width, kind, shade)` helper (`js/world.js:305-309`). Attributes are set at `js/world.js:353-357`.

| Attribute | Size | Meaning | Value |
|---|---|---|---|
| `aOffset` | 3 | Root position | `(x, heightAt(x, z) - 0.05, z)` |
| `aScale` | 1 | Height in world units | per kind, see below |
| `aRot` | 1 | Yaw | `0..2π` random |
| `aShade` | 1 | Colour variant | `0..1` random |
| `aCurve` | 1 | Static forward bend | `(rand - 0.3) * 0.5`, i.e. `-0.15..0.35` |
| `aWidth` | 1 | Width in world units | per kind |
| `aKind` | 1 | `0` grass, `1` reed, `2` flower stem | |

The vertex shader divides the strip's x by `aScale` before `plant()` multiplies by `aScale`. So **`aWidth` is the absolute world width** and does not grow with height.

### 9.3 Where instances go

`ok(x, z)` (`js/world.js:310`) accepts ground with `0.12 < heightAt < 6`. That keeps plants out of the water and off the high hills. `nearPath(x, z)` returns the **squared** distance to the nearest camera-path sample (section 11).

| Pass | Lines | Count target | Area | Rules | Scale | Width | Kind |
|---|---|---|---|---|---|---|---|
| Grass | `:313-321` | `N` | `x ±85`, `z 34..-86` | Rejected if `near < 16` (4 units). Kept with probability 1 within 30 units, 0.5 within ~65 units, 0.12 beyond. Blades within ~11 units (`near < 120`) are scaled by 0.55. | `0.3..0.75`, `+0.25` beyond 30 units | `0.05..0.09` | 0 |
| Lush patch | `:323-334` | `N * 0.2` | Disc of radius 3.5..33.5 around the `REVEAL` camera | `ok()` only, no path check. 6% chance (where `vnoise > -0.1`) of an extra flower stem + head. | `0.28..0.63` (stem `0.4..0.8`) | `0.035..0.065` (stem `0.022`) | 0 (stem 2) |
| Reeds | `:335-341` | `N * 0.02` | Shore band, `0.97..1.11 ×` lake radii | Rejected within 6 units of the path or where `vnoise < 0`. Clumps of 5 within ±0.8. | `1.4..2.8` | `0.06` | 1 |
| Wildflowers | `:342-351` | `N * 0.045` | `x ±75`, `z 30..-70` | Patches where `vnoise(x*.06+7, z*.06) >= 0.02`. Rejected within ~4.5 units of the path; 70% rejected beyond 50 units. | `0.45..0.95` | `0.025` | 2 + head |

Grass (kind 0) also has colour variants chosen in the fragment shader by `aShade`: `> .94` is dry gold (about 1 in 17) and `.86..0.94` is pale (about 1 in 12). The code comment says "1 in 12 pale, 1 in 18 dry gold".

Each loop has a `guard` counter that caps attempts: `N * 30` for grass, `N` or `N * 2` for the others. If a loop hits its guard you get fewer plants than the target, without any warning.

**Resulting counts.** The code does not log these. A one-off simulation of the placement loops (same `heightAt`, `nearPath` and probabilities; not in the repo) gives:

| | Desktop (`N = 150000`) | Mobile (`N = 67500`) |
|---|---|---|
| Blade instances (all kinds) | about 191,000 | about 86,000 |
| Flower heads (`Points`) | about 7,900 | about 3,600 |
| Grass placement attempts | about 740,000 | about 330,000 |

Because placement uses `Math.random()`, these vary slightly per load.

### 9.4 The lush patch near `REVEAL`

```js
// the last screen looks out over the meadow, so the patch in front of that camera is lush
const cam = new THREE.Vector3(); place(REVEAL, cam, new THREE.Vector3(), false);
```
(`js/world.js:322-323`)

The reveal camera sits at about `(18.7, 3.6, 16.4)`. The lush pass adds `N * 0.2` short, thin blades in a disc around it with a bias toward the centre (`rand ** 0.7`). It does not check `nearPath`, so the grass sits right under the lens. Short scales keep it from blocking the view.

![Reveal meadow](screenshots/15-reveal-meadow.jpg)

### 9.5 `nearPath` exclusion

Grass, reeds, wildflowers and rocks all call `nearPath` to keep a clear tunnel along the camera's flight. That stops blades or rocks from sweeping across the lens. Since `PATH` is computed from `KEYS` and `REVEAL` at module load, moving a camera key moves the clearing with it. The dream-mode orbit (section 15) is not part of `PATH`.

### 9.6 The shared wind function

`WIND` (`js/world.js:361-375`) is a GLSL string prepended to both the blade and the flower-head vertex shaders:

```glsl
vec3 plant(vec3 p, float h){
  p.z += aCurve * h * h;                                   // static bend
  float c = cos(aRot), s = sin(aRot);
  p.xz = mat2(c, -s, s, c) * p.xz;                         // yaw
  p *= aScale;
  float roll = sin(dot(aOffset.xz, vec2(.05, .032)) - uTime * 1.15) * .5 + .5;   // waves rolling over the field
  float w = (sin(uTime * 1.6 + aOffset.x * .13 + aOffset.z * .09) * .4
           + sin(uTime * 2.9 + aOffset.x * .43 + aOffset.z * .27) * .12 + roll * .75) * (1. + uGust * 2.);
  vec2 d = vec2(w + .2, w * .3) * h * h * aScale * .5;
  return aOffset + p + vec3(d.x, -dot(d, d) * .3, d.y);
}
```

The bend grows with `h²`, so roots stay fixed and tips move most, and taller plants (bigger `aScale`) sway further. The wind blows mostly toward +x with a constant lean of `.2`. Tips dip slightly as they bend (`-dot(d, d) * .3`) so blades seem to keep their length. A rolling wave (`roll`) travels across the field; two faster sines add flutter. `uGust` multiplies the whole sway by up to 3×.

### 9.7 Gust uniform

`this.gust = { value: 0 }` (`js/world.js:359`) is shared by the blades, the flower heads and the petals (`js/world.js:551`).

```js
setGust(g) { this.gustT = g; }
...
this.gust.value += ((this.gustT || 0) - this.gust.value) * per(0.1);
```
(`js/world.js:640`, `js/world.js:666`)

`setGust` only stores a target. `render()` eases the uniform toward it by `per(0.1)`, 10% per 60 fps frame at any frame rate. `main.js` calls `setGust(Math.min(1, Math.abs(vel) / 60))` every frame, so scrolling fast makes the meadow and petals blow harder. In dream mode it calls `setGust(0.25)`.

### 9.8 Blade colour and backlight

The vertex shader (`js/world.js:378-390`) computes `vBack = pow(max(dot(-toCam, uSun), 0.), 4.)` (how much the camera looks toward the sun), `vSide = .72 + .28 * sin(aRot * 3.1 + aOffset.x)` (per-blade brightness so neighbours don't match) and `vFog`.

The fragment shader (`js/world.js:391-406`) works in three steps:

1. **Gradient.** Root `(.10,.02,.17)` to mid to tip by height. Mid and tip are mixed by `aShade` between violet and pink.
2. **Variants.** Dry gold and pale blades (kind 0 by `aShade`), reeds (kind 1, darker), and flower stems (kind 2, flat `(.36,.22,.48)`).
3. **Lighting.** Darken at the base (`.55 + .45 * smoothstep(0., .35, vH)`) and multiply by `vSide`. Add backlight `vec3(1., .58, .76) * vBack * vH * vH * 1.1`, so tips glow pink against the sun. Then fog.

The blades use `DoubleSide` and no lighting from the scene lights.

### 9.9 Flower heads

Flower heads are a `THREE.Points` (`js/world.js:411-449`). For each head the code copies its stem's `aOffset`, `aScale`, `aRot` and `aCurve` into plain attributes, plus `aColor` from `FLOWER` (`js/world.js:311`). `FLOWER` has five colours: pink, hot pink, white, amber and lilac.

The vertex shader places the point at `plant(vec3(0., 1., 0.), 1.)`, the stem's tip under the same wind, so heads ride their stems. Point size is `(.16 + aScale * .1) * uScale / -mv.z`.

The fragment shader draws five petals:

```glsl
float r = length(c), a = atan(c.y, c.x) + vSpin;
float edge = .55 + .4 * pow(abs(cos(a * 2.5)), .7);                  // five petals
if (r > edge) discard;
vec3 col = vColor * (.75 + .35 * (1. - r / edge));
col = mix(col, vec3(1.45, 1.1, .52), smoothstep(.28, .12, r));        // warm centre, over the 1.0 bloom threshold
```
(`js/world.js:440-444`)

`abs(cos(2.5a))` has five lobes per turn. `vSpin = aRot` rotates each flower. The centre is warm yellow, `(1.45, 1.1, .52)`. Its Rec. 709 luminance is about 1.13, above the bloom threshold of 1.0, so flower centres glow.

---

## 10. The bead sculpture: `sculpture(N)`

`N = 22000` on desktop and `9900` on mobile (`js/world.js:172`). The sculpture is one `THREE.Points` holding all five shapes as separate attributes. The vertex shader blends between them.

| Chapter | Shape | Screenshot |
|---|---|---|
| 1 | DIM crystal | ![Crystal](screenshots/02-chapter-1-crystal.jpg) |
| 2 | Cube | ![Cube chapter](screenshots/03-chapter-2-cube.jpg) |
| 3 | Heart | ![Heart chapter](screenshots/04-chapter-3-heart.jpg) |
| 4 | Sphere | ![Sphere chapter](screenshots/05-chapter-4-sphere.jpg) |
| 5 | Torus (ring) | ![Torus chapter](screenshots/06-chapter-5-torus.jpg) |

### 10.1 Generating the shapes

```js
const shapes = [
  sampleSurface(crystalGeometry().translate(0, -0.2, 0), N, .5),
  sampleSurface(new THREE.BoxGeometry(7.4, 7.4, 7.4, 4, 4, 4), N, .6),
  sampleSurface(heartGeometry(), N, .5),
  sampleSurface(new THREE.IcosahedronGeometry(5.2, 6), N, .7),
  sampleSurface(new THREE.TorusGeometry(4.6, 1.7, 24, 96), N, .5),
];
```
(`js/world.js:453-459`)

`sampleSurface(geo, n, sink)` (`js/world.js:111-120`) uses `MeshSurfaceSampler` to pick `n` random points on the mesh surface. It then pushes each point inward along the surface normal by a random `0..sink`. That gives the shell some thickness, so it reads as a pile of beads rather than a skin.

- **Crystal** (`crystalGeometry`, `js/world.js:79-95`). Five lathe "shards", merged with `mergeGeometries`. Each is a 4-point profile (point below, widest at 0, narrowing, point on top) with 5 or 6 sides, rotated and offset to fan out from one point. This is the only place the function is called.
- **Heart** (`heartGeometry`, `js/world.js:97-109`). A `THREE.Shape` of six bezier curves, extruded with depth 1.6, bevel thickness 1.1, bevel size 0.9 and 6 bevel segments. It is then centred and scaled by 1.12.
- **Cube**, **sphere** and **torus** are the stock geometries in the snippet above.

The five arrays go into attributes `p0`..`p4`. `position` is also set to `shapes[0]` because three needs a `position` attribute; the shader does not read it. The whole `Points` object sits at `S` and is scaled by `1.45` (`js/world.js:502-503`).

### 10.2 Bead colour and size

Each bead picks a colour from `BEADS` (`js/world.js:22-23`) by weight, then gets small hue and lightness jitter (`js/world.js:465-472`).

| Colour | Weight | Share |
|---|---|---|
| `#7B2FBE` | 3.2 | 17.1% |
| `#9D4EDD` | 3 | 16.0% |
| `#B66BF0` | 2.4 | 12.8% |
| `#E5245E` | 1.6 | 8.5% |
| `#F45C9C` | 2.6 | 13.9% |
| `#F78FC9` | 1.6 | 8.5% |
| `#F7941D` | 0.35 | 1.9% |
| `#FFE9F6` | 2.2 | 11.7% |
| `#D8A6FF` | 1.8 | 9.6% |

- `aSize = 0.7 + rand^2.4`, so `0.7..1.7`, with most beads small.
- `aRand` is a per-bead random `0..1`. It staggers the morph and the burst.

`BEAD_FRAG` (`js/world.js:123-133`) shades each point sprite as a lit sphere: a normal from `gl_PointCoord`, a diffuse term, a sharp specular (`pow(.., 24.)`) and a rim term, all multiplied by `1 + uGlow`. Pale beads and highlights go above 1.0 and bloom.

### 10.3 Morphing

Vertex shader (`js/world.js:480-499`):

```glsl
vec3 shape(float i){ return i < .5 ? p0 : i < 1.5 ? p1 : i < 2.5 ? p2 : i < 3.5 ? p3 : p4; }
...
float m = clamp(uMorph, 0., 4.), i0 = min(floor(m), 3.), f = m - i0;
float t = smoothstep(aRand * .45, aRand * .45 + .55, f);
vec3 pos = mix(shape(i0), shape(i0 + 1.), t);
float mid = sin(t * 3.14159);                       // beads swirl outward mid-morph
pos += normalize(pos + .001) * mid * (1.2 + aRand * 3.2);
```

- `uMorph` runs from `0` (crystal) to `4` (torus). Bead *k* in shape *i* turns into bead *k* in shape *i+1*. Matching is by index only, and the sample points are random, so beads cross the sculpture as they travel.
- Each bead starts its move at a different time (`aRand * .45`), so the change ripples rather than snapping.
- In the middle of a move (`sin(t * π)`), beads swell outward by `1.2..4.4` units and wobble more.
- An idle wobble of `0.05` units is always present.

Driving `uMorph` from scroll progress `p` (`js/world.js:683-685`):

```js
const U = this.U, m = Math.max(0, Math.min(4, p - 0.55)), i = Math.floor(m);
const morph = i + ss(0, 0.55, m - i);
U.uMorph.value = this.reduced ? morph : U.uMorph.value + (morph - U.uMorph.value) * (1 - Math.pow(0.002, dt));
```

| `p` | Target `uMorph` |
|---|---|
| `0 .. 0.55` | 0 (crystal) |
| `0.55 .. 1.10` | 0 → 1 (to cube) |
| `1.10 .. 1.55` | 1 (holds; same pattern between later transitions) |
| `1.55 .. 2.10` | 1 → 2 (to heart) |
| `2.55 .. 3.10` | 2 → 3 (to sphere) |
| `3.55 .. 4.10` | 3 → 4 (to torus) |
| `>= 4.10` | 4 |

So each shape changes in the first half of the next chapter. The value then eases toward the target at a frame-rate-independent rate (`1 - 0.002^dt`). With reduced motion it is set to the target directly, with no easing.

### 10.4 Pointer push

`render()` casts a ray from the smoothed mouse position onto a plane through the sculpture facing the camera. It converts the hit into the sculpture's local space and stores it in `uMouse` (`js/world.js:696-699`). The ray, plane, hit point and direction are the reused `_ray`, `_plane`, `_hit` and `_dir` (section 18). In the shader, beads within 3.5 local units of that point are pushed away by up to 1.6 units (`js/world.js:491-492`). Before the first frame, `uMouse` is `(99, 99, 99)`, far away.

### 10.5 Burst

```glsl
float b = uBurst * (.6 + aRand);                     // the last chapter blows it apart
pos *= 1. + b * b * 5.; pos.z += b * 14.;
...
gl_PointSize = aSize * .21 * uScale / -mv.z * (1. + uBurst * 1.5);
vColor = aColor; vAlpha = 1. - smoothstep(.55, 1., uBurst);
```
(`js/world.js:493-498`)

- `uBurst` target is `ss(4.55, 5.0, p)` in story mode, and `0` in reveal mode, in dream mode and with reduced motion (`js/world.js:686`). It eases toward the target by `per(0.15)` (`js/world.js:687`).
- At full burst, beads are pushed out to 2.8–13.8× their distance from the centre (depending on `aRand`) and 8–22 units toward local +z.
- They grow up to 2.5× and fade out from `uBurst = 0.55`.
- During the burst, `uGlow = uBurst * 1.5 + kick * .4` (`js/world.js:688`). Spin speeds up (`0.08 + uBurst * 1.4` rad/s, `js/world.js:690`). Bloom strength rises to 1.8 (`js/world.js:707`).

![Burst](screenshots/07-burst.jpg)

In reveal mode `p` is treated as `0`. `uMorph` therefore eases back to the crystal and `uBurst` to 0. The sculpture re-forms as the crystal behind the "Inspire me again" button.

### 10.6 Idle motion

Set in `render()` (`js/world.js:689-694`): rotation `x = sin(t * .3) * .08`, `y = sin(t * .22) * .55 + spin * .3`; the sculpture bobs `±0.35` around `S.y`; the halo follows the same y, rotates at `0.12` rad/s and tilts `±0.15`. Spin advances with `dt * slow`, so it slows in dream mode. Every term is multiplied by `still`, which is `0` with reduced motion, so the sculpture and halo then hold still.

### 10.7 Halo rings

These are three tilted rings of small beads (`js/world.js:507-538`):

- `H = 2600` beads (1200 on mobile), ring `i % 3`, radius `9 + ring * 2.2` (±0.45 radial, ±0.25 vertical jitter), tilted by `Euler(.5 + ring * .55, ring * 1.3, ring * .4)`.
- Colours: 12% `#FDB913` (gold). The rest split about evenly between `#F78FC9` and `#FFE9F6`.
- They use the same `BEAD_FRAG` with a fixed `uGlow` of `.6`, and they twinkle (`.55 + .45 * sin(...)`).
- They share `uBurst` with the sculpture. On burst they expand to 4× radius and fade to 0.
- The halo is a sibling of the sculpture, not a child. It is not scaled by 1.45 and does not morph.

---

## 11. Camera: `KEYS`, `PATH`, `REVEAL`

### 11.1 Stops

```js
// a = angle (deg, 0 = in front), r = distance, h = camera height,
// x = look-target offset sideways (negative puts the sculpture right of the text), y = up/down.
const KEYS = [
  { a: 0, r: 34, h: 2.6, x: -10, y: -1 },   // crystal
  { a: -38, r: 36, h: 4.2, x: -11, y: 0 },  // cube
  { a: 32, r: 33, h: 2, x: -11, y: 1 },     // heart, from below
  { a: -14, r: 28, h: 7, x: -10, y: -.5 },  // sphere, high
  { a: 0, r: 27, h: 1.3, x: 0, y: -1.5 },   // ring, centred and low
  { a: 0, r: 3.5, h: 9.5, x: 0, y: 0 },     // into the beads
];
const REVEAL = { a: 22, r: 50, h: 3.6, x: 0, y: -6 };
```
(`js/world.js:28-36`)

`place(s, pos, tgt, mobile)` (`js/world.js:65-71`) turns a stop into a camera:

- **Position**: an orbit around `S` in the xz-plane, `S + (sin(a) * r, 0, cos(a) * r)`, at absolute height `h`. `h` is not relative to `S.y`.
- **Look target**: `S`, shifted sideways by `x` along the camera's right vector and up by `y`.
- **On mobile** the sideways shift is ignored, so the sculpture is centred, and the target drops by an extra 3.5 units so the sculpture sits higher in the frame, above the text.

Resulting camera positions:

| Key | Camera at |
|---|---|
| 0 crystal | `(0, 2.6, 4)` |
| 1 cube | `(-22.2, 4.2, -1.6)` |
| 2 heart | `(17.5, 2, -2.0)` |
| 3 sphere | `(-6.8, 7, -2.8)` |
| 4 ring | `(0, 1.3, -3)` |
| 5 into the beads | `(0, 9.5, -26.5)`, 3.5 units in front of the sculpture centre |
| `REVEAL` | `(18.7, 3.6, 16.4)` |

### 11.2 Progress to camera

`stopAt(p)` (`js/world.js:59-64`) blends between `KEYS[i]` and `KEYS[i + 1]`, where `i = floor(p)`. All five fields are interpolated linearly, including the angle, with weight `ss(0.15, 0.9, p - i)`. The camera therefore holds still for the first 15% and the last 10% of each chapter and glides in between.

| `p` | Camera |
|---|---|
| `0 .. 1` | crystal → cube (moves during `0.15 .. 0.9`) |
| `1 .. 2` | cube → heart |
| `2 .. 3` | heart → sphere |
| `3 .. 4` | sphere → ring |
| `4 .. 5` | ring → into the beads (the fly-in, during the burst) |

In `render()` (`js/world.js:668-680`):

```js
const tp = this._tp, tt = this._tt, stop = { ...(story ? stopAt(p) : REVEAL) };
this.orbit += dt * D * 4.5;                          // degrees per second
if (!this.dream && D < 0.001) this.orbit = 0;       // back on the story path once awake
stop.a += this.orbit * D; stop.r += D * 6 * Math.sin(t * 0.07); stop.h += D * 3 * (0.5 + 0.5 * Math.sin(t * 0.05)); stop.x *= 1 - D;
place(stop, tp, tt, this.mobile);
this.mouseS.lerp(this.mouse, per(0.05));
tp.x += this.mouseS.x * 0.9; tp.y = Math.max(0.9, tp.y + this.mouseS.y * 0.45);
const k = this.reduced ? 1 : 1 - Math.pow(0.0016, dt) * (1 - D) - Math.pow(0.15, dt) * D;
this.camPos.lerp(tp, k); this.camTgt.lerp(tt, k);
```

- `stop` is a copy, so the dream-mode changes on the second and third lines never touch `KEYS` or `REVEAL`. With dream mode off (`D = 0`) those lines change nothing. While waking, the orbit angle is scaled by `D`, so the camera turns back to the story path as `D` eases to 0, and `orbit` resets to 0 once `D` is below 0.001.
- The pointer nudges the camera up to ±0.9 in world x and ±0.45 in y, never below `y = 0.9`. The pointer itself is smoothed by `per(0.05)`.
- Outside dream mode the camera and target ease toward the goal at a frame-rate-independent rate (`1 - 0.0016^dt`; about 99.8% of the way in one second). In dream mode the rate blends toward the softer `1 - 0.15^dt` (85% per second).
- With reduced motion `k = 1`: the camera jumps straight to the goal every frame, with no glide.
- A slow bob of `±0.06` in y is added, except with reduced motion (`js/world.js:679`).
- When `setMode('reveal')` is called, the goal becomes `REVEAL` and the camera flies there with the same easing.

### 11.3 `PATH`

```js
const PATH = [];
for (let p = 0; p <= 4.4; p += 0.05) { const v = new THREE.Vector3(); place(stopAt(p), v, new THREE.Vector3(), false); PATH.push(v); }
{ const v = new THREE.Vector3(); place(REVEAL, v, new THREE.Vector3(), false); PATH.push(v); }
```
(`js/world.js:73-75`)

That gives 89 samples along the story path, plus the reveal position, for 90 points. Only `p <= 4.4` is sampled; the fly-in to the beads is in the air and needs no clearing. `nearPath` is a linear scan over all 90 points. It is called hundreds of thousands of times while the meadow is built.

---

## 12. Petals and fireflies

### Petals (`js/world.js:541-574`)

`1600` points (720 on mobile) in a box `x ±60`, `y 0..34`, `z 30..-80`. They fall at `0.5..1.2` units/s and wrap in y (`mod(.., 34.)`), drift in x with `uGust` (`uTime * (.6 + uGust * 3.)`) and wrap within ±60. Each is a spinning ellipse: 70% dark `(.30,.16,.34)`, 30% pink `(.95,.55,.82)`. They fog over a nearer range, `smoothstep(30., 140., depth)`.

### Fireflies (`js/world.js:576-609`)

`520` points (234 on mobile). 40% sit in a shell of radius 8..24 around `S`; 60% float 0.4..3.9 units above the meadow (`x ±60`, `z 30..-70`). Additive blending. Colours are above 1.0 so they bloom: 20% amber `(2.2, 1.5, .6)`, the rest pink `(2., 1.3, 1.8)`. Each drifts slowly and pulses (`pow(.5 + .5 * sin(...), 3.)`).

---

## 13. Post-processing

```js
this.composer = new EffectComposer(this.renderer);
this.composer.addPass(new RenderPass(this.scene, this.camera));
this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 1.0);
this.composer.addPass(this.bloom);
this.lens = new ShaderPass({ ... });
this.composer.addPass(this.lens);
```
(`js/world.js:612-636`)

**RenderPass** renders the scene; the Reflector renders its mirror view during this pass.

**UnrealBloomPass**: strength `0.6`, radius `0.5`, **threshold `1.0`**, so only pixels with luminance above 1.0 bloom: the sun disk, water glints, fireflies, emissive shards, flower centres, bright beads (more with `uGlow`). Strength is overwritten every frame to `0.6 + uBurst * 1.2 - D * 0.15` (`js/world.js:707`), where `D` is the dream blend. The `256 × 256` resolution argument is replaced by the real size on the first `composer.setSize`.

**Lens ShaderPass.** The lens pass (`js/world.js:617-634`) is the last pass, so it draws to the screen. In order, it applies:

1. **Barrel warp**: `uv = vUv - c * r2 * uAberr * .5`.
2. **Chromatic aberration**: red and blue are sampled at `±c * (.0012 + uAberr * .04) * (.4 + r2 * 2.5)`. There is a small split even at rest, and it grows toward the edges.
3. **Vignette**: the edges are tinted toward `col * (.72, .6, .86)`, up to 55%.
4. **Dream wash** (`js/world.js:627-630`): blended in by `uDream`, see section 15.
5. **Grain**: hash noise of ±0.0225, re-seeded each frame by `fract(uTime)`.
6. **Fade**: `mix(col, uPage, uFade)`.

Uniform drivers in `render()` (`js/world.js:703-707`):

```js
this.kick *= Math.pow(0.02, dt);
this.lens.uniforms.uAberr.value = this.reduced ? 0 : Math.min(1.2, this.kick + Math.min(1, Math.abs(velocity) / 80) * .35);
this.lens.uniforms.uFade.value = story ? ss(4.68, 4.98, p) * (1 - D) : 0;
this.lens.uniforms.uDream.value = D;
this.bloom.strength = 0.6 + U.uBurst.value * 1.2 - D * 0.15;
```

- `pulse()` sets `kick = 1` (unless reduced motion is on). It decays to 2% in one second. `main.js` calls `pulse()` on every chapter change after the first (`js/main.js:167`).
- Scroll speed adds up to `0.35` more aberration.
- With reduced motion `uAberr` is always `0`: no warp, no pulse and no scroll-driven split. The small resting split (`.0012`) stays.
- `uFade` takes the image to the page colour between `p = 4.68` and `4.98`. That is how the 3D world hands over to the light page without a hard edge. If you remove the lens pass, you lose this transition. It is scaled by `1 − D`, so it eases out as dream mode comes in.

---

## 14. Per-frame timeline in story mode

This is the full map of what `p` (0..5) controls. `main.js` computes `p` from the story section's scroll position (`js/main.js:291`, see ARCHITECTURE.md).

| `p` | World (`js/world.js`) | Page (`js/main.js`) |
|---|---|---|
| 0 | Crystal, camera at key 0 | Chapter 1 text |
| 0.15–0.9 | Camera glides to key 1 | |
| 0.55–1.1 | Crystal → cube | |
| 1, 2, 3, 4 | | Chapter 2, 3, 4, 5 text in; lens pulse (chapter changes are otherwise silent) |
| 3.55–4.1 | Sphere → torus | |
| 4.15–4.9 | Camera flies into the beads | |
| 4.5 | | `burst` sound, not with reduced motion (`js/main.js:294`) |
| 4.55–5.0 | `uBurst` 0 → 1 (stays 0 with reduced motion) | |
| 4.62 | | Chapter text leaves (`setChapter(-1)`, `js/main.js:293`) |
| 4.68–4.98 | Lens fades to page colour | |

---

## 15. Dream mode

Dream mode hands the camera to the world. The page's chrome fades out and the camera drifts slowly through the chapters on its own, with a pastel wash over the image. It is turned on by the header button (`#dreamBtn`) or by `?dream` in the URL (900 ms after entering), and off by the "Wake up" button (`#wake`), by Escape, or by losing the WebGL context (`js/main.js:77`, `:102`, `:140`, `:258-259`). The button is hidden with `body.no-webgl` (`css/style.css:60`).

![Dream mode](screenshots/16-dream-mode.jpg)

### 15.1 What `main.js` does

`setDream(on)` (`js/main.js:240-261`) refuses to turn on without a world. Turning on, it toggles `body.is-dreaming`, calls `world.setDream(true)`, remembers the scroll position, scrolls to the top, hides the chapter text and adds `dream-settled` after 4 s. Turning off, it scrolls back to where the reader was. The CSS for the dream overlay and hidden chrome is at `css/style.css:184-191`.

While dreaming, each frame (`js/main.js:277-286`) skips the scroll logic and drives the world itself:

```js
dreamT += dt;
world.setMode('story');
world.setProgress(2 - 2 * Math.cos(2 * Math.PI * dreamT / DREAM_LOOP));   // crystal to ring and back
world.setGust(0.25);
world.render(0);
```

With `DREAM_LOOP = 90` (`js/main.js:239`), `p` follows `2 − 2·cos`: it rises from 0 (crystal) to 4 (ring) over 45 s and falls back over the next 45 s, slowing at both ends. It never passes 4, so the burst and the fade (which start at 4.55 and 4.68) are never reached. On entry, `dreamT` is set from the current `world.progress` (clamped to `0..4`) with `acos`, so the loop starts where the camera already is (`js/main.js:251-252`). `render(0)` means no scroll-driven aberration.

### 15.2 What `world.js` does

`setDream(on)` (`js/world.js:642`) only sets `this.dream`. Each frame `render()` eases a blend toward it:

```js
this.dreamK += ((this.dream ? 1 : 0) - this.dreamK) * per(0.02);
const D = this.dreamK, slow = 1 - D * 0.45;          // dream mode runs the world at about half speed
const t = (this.uTime.value += dt * slow);
```
(`js/world.js:662-664`)

`D` goes `0 → 1` over a few seconds (2% per 60 fps frame). Everything below scales with `D`, so dream mode fades in and out rather than switching:

| Effect | Code | Line |
|---|---|---|
| **Slower time.** `uTime` advances at `1 − 0.45·D`, so at full dream the wind, water, clouds, petals, fireflies, twinkle and sculpture sway run at 55% speed. The sculpture's spin uses the same factor. | `slow = 1 - D * 0.45` | `js/world.js:663-664`, `:690` |
| **Orbit.** The camera angle gains `4.5·D` degrees per real second. | `this.orbit += dt * D * 4.5` | `js/world.js:670` |
| **Breathing distance and height.** Distance swings `±6·D` (`sin(t * 0.07)`), height rises by `0..3·D` (`0.5 + 0.5 * sin(t * 0.05)`). Both run on world time `t`. | `stop.r`, `stop.h` | `js/world.js:672` |
| **Centred sculpture.** The sideways look offset `x` is scaled by `1 − D`, so the sculpture moves to the middle of the screen. | `stop.x *= 1 - D` | `js/world.js:672` |
| **Softer camera.** Easing blends from `1 − 0.0016^dt` to `1 − 0.15^dt`, so the camera trails its goal more loosely. | `k` | `js/world.js:676` |
| **No burst, no fade.** The burst target is `0` while `this.dream` is true (it eases out by `per(0.15)`), and `uFade` is scaled by `1 − D`. | `!this.dream`, `1 - D` | `js/world.js:686`, `:705` |
| **Pastel wash.** `uDream = D` in the lens pass. | see below | `js/world.js:706`, `:627-630` |
| **Softer bloom.** Bloom strength drops by `0.15·D`. | `- D * 0.15` | `js/world.js:707` |

The lens wash:

```glsl
vec3 tint = .5 + .5 * cos(6.2832 * (uTime * .015 + vec3(0., .33, .67)) + vec3(0., .6, 1.2));
vec3 dream = pow(max(col, 0.), vec3(1.08)) * mix(vec3(1.), .8 + .4 * tint, .5);
col = mix(col, dream * (1. - r2 * .9), uDream);
```
(`js/world.js:628-630`)

`tint` is a cosine palette that cycles once every `1 / .015 ≈ 67` units of world time (about two minutes of real time at full dream, since time runs at 55%). The image is multiplied by `0.9..1.1` per channel from that tint, so the colour drifts between rose, lilac and peach. `pow(col, 1.08)` slightly deepens mid-tones. `1 − r2 * .9` darkens toward the corners, by up to 45%, on top of the normal vignette.

The orbit and the dream drift are not limited by reduced motion. With reduced motion the camera snaps to the drifting goal every frame instead of gliding (section 16).

### 15.3 How to tune it

| Want | Change | Where |
|---|---|---|
| A shorter or longer loop | `DREAM_LOOP = 90` (seconds) | `js/main.js:239` |
| A different chapter range | `2 - 2 * Math.cos(...)` gives `0..4`. Keep the entry phase in `setDream` (`clamp(.., 0, 4)` and `1 - p / 2`) in step with it. | `js/main.js:280`, `:246-247` |
| More or less wind | `world.setGust(0.25)` | `js/main.js:281` |
| Faster or slower fade in and out | `per(0.02)` | `js/world.js:662` |
| How much time slows | `0.45` in `slow = 1 - D * 0.45` | `js/world.js:663` |
| Orbit speed | `4.5` (degrees per second) | `js/world.js:670` |
| Distance and height drift | `6` and `0.07` (distance), `3` and `0.05` (height) | `js/world.js:672` |
| Keep the story framing | remove `stop.x *= 1 - D` | `js/world.js:672` |
| Looser or tighter camera | `0.15` in `Math.pow(0.15, dt)` | `js/world.js:676` |
| Wash colours, speed, strength | `.015` (speed), the two phase vectors (colours), `.5` (strength), `1.08`, `.9` (corner falloff) | `js/world.js:628-630` |
| Bloom in dream | `0.15` in `- D * 0.15` | `js/world.js:707` |
| Overlay and caption | `.dream`, `.dream__caption`, `body.is-dreaming` rules | `css/style.css:184-191` |

---

## 16. Reduced motion

The world reads `prefers-reduced-motion: reduce` once, in the constructor (`this.reduced`, `js/world.js:148`). It does not listen for changes, so a change to the OS setting needs a reload. With it on:

| What | Behaviour | Line |
|---|---|---|
| Camera | `k = 1`: snaps to its goal each frame instead of gliding. No `±0.06` bob. | `js/world.js:676`, `:679` |
| Morph | `uMorph` is set to its target directly, with no easing. | `js/world.js:685` |
| Burst | Target is always `0`, so the sculpture never blows apart. The fade to the page still runs. | `js/world.js:686` |
| Spin and sway | `still = 0`: no sculpture rotation, bob or spin, and no halo rotation or tilt. | `js/world.js:689-694` |
| Shards | Not spun or bobbed. | `js/world.js:701` |
| Lens | `uAberr = 0`: no warp, no pulse, no scroll split. | `js/world.js:704` |
| `pulse()` | Does nothing. | `js/world.js:641` |

What still moves: everything driven by `uTime` in the shaders (clouds, water ripples and glints, grass and flower wind and gusts, petals, fireflies, halo twinkle, the beads' idle wobble and the mid-morph swirl as you scroll), the pointer push on the beads, and the pointer nudge on the camera (now instant). Dream mode also still works, and its orbit and drift still move the camera. `main.js` separately skips Lenis and the burst sound under reduced motion (`js/main.js:86`, `:289`).

---

## 17. How to change things

### Swap one sculpture shape

Replace the geometry in the `shapes` array (`js/world.js:453-459`). Any `BufferGeometry` with a surface works. Keep it roughly 7–10 units across to match the others. Set the third argument (`sink`) to `0.5..0.7`. Nothing else needs to change.

```js
sampleSurface(new THREE.TorusKnotGeometry(3.6, 1.1, 160, 24), N, .5),   // instead of the torus
```

For a 2D outline (like the heart), build a `THREE.Shape`, use `ExtrudeGeometry` with a bevel, then `center()` it. A flat extrude without bevel samples badly at the edges.

### Add a sixth sculpture shape (and a sixth chapter)

The chapter count is spread over several files as literal numbers. Change all of these together:

1. **`js/world.js`, sculpture.** Push a sixth `sampleSurface(...)` into `shapes` (it becomes attribute `p5` through the `forEach`). In the vertex shader declare `p5`, change `shape()` to `... i < 3.5 ? p3 : i < 4.5 ? p4 : p5`, and change `clamp(uMorph, 0., 4.)` to `5.` and `min(floor(m), 3.)` to `4.`.
2. **`js/world.js`, camera.** Insert a new entry in `KEYS` before the last ("into the beads") entry, and extend the `PATH` loop from `p <= 4.4` to `p <= 5.4`.
3. **`js/world.js`, `render()`.** `Math.min(4, p - 0.55)` → `Math.min(5, ...)`; burst `ss(4.55, 5.0, p)` → `ss(5.55, 6.0, p)`; fade `ss(4.68, 4.98, p)` → `ss(5.68, 5.98, p)`.
4. **`js/main.js`.** Progress `* 5` → `* 6` (`js/main.js:291`); chapter cut-off `p < 4.62` → `5.62` and `Math.min(4, ...)` → `5` (`:288`); burst sound trigger `4.5` → `5.5` and re-arm `4.3` → `5.3` (`:289-290`). If dream mode should reach the new shape, widen its range too (section 15.3).
5. **`index.html`.** Add a sixth `<article class="chapter">`.
6. **`css/style.css`.** Change `.story{height:600vh}` to `700vh` (`css/style.css:86`).

The beads use 9 vertex attributes. Adding `p5` makes 10, which is within WebGL's guaranteed minimum of 16.

### Retune the meadow density

- **Overall**: change `150000` in `this.meadow(Math.round(150000 * q))` (`js/world.js:172`). Reeds, wildflowers and the lush patch scale with it (`N * 0.02`, `N * 0.045`, `N * 0.2`).
- **Mobile only**: change `q` (`js/world.js:139`). It also scales petals and fireflies.
- **Distribution, not count**: the keep probabilities `1 / 0.5 / 0.12` by squared path distance `900 / 4200` are at `js/world.js:317`. Raising `0.12` puts more of the budget far from the camera, where it is barely visible.
- **More flowers**: raise `N * 0.045` (`js/world.js:342`) or lower the patch threshold `0.02` (`js/world.js:344`). For the lush patch, raise `0.06` (`js/world.js:329`).
- **Taller or thinner grass**: the `add(...)` arguments in each pass. Scale is height, width is the absolute width (section 9.2).

### Move a camera key

Edit the entry in `KEYS` (`js/world.js:28-35`). `a` orbits around the sculpture (sign picks the side), `r` is distance, `h` is absolute height (the sculpture is at `y = 9.5`). `x`/`y` move the look target, which moves the sculpture across the screen; negative `x` pushes it right, leaving room for the headline on the left.

`PATH` is recomputed at load, so grass and rocks move out of the new path automatically. Keep `h` above roughly 1 near the lake and check that the path does not pass through a shard. Shard positions are fixed (`js/world.js:283`) and are not checked against `PATH`.

To change the last screen, edit `REVEAL` (`js/world.js:36`). The lush patch follows it.

### Change the palette

Colours are spread over the file. All of them are sRGB values (colour management is off).

| Element | Where |
|---|---|
| Fog, clear colour, water/meadow/petal fog | `FOG`, `js/world.js:18` (also `theme-color` in `index.html:10`) |
| Fade target | `PAGE`, `js/world.js:19`. Must equal `--bg` in `css/style.css:9`. |
| Sky gradient, sun, clouds | `js/world.js:193-201` |
| Terrain | `lo`, `hi`, `sand`, `hill` at `js/world.js:215` |
| Lake tint | `'#ad98d6'` at `js/world.js:246` |
| Rocks | `'#8a7795'` at `js/world.js:254` and `:273` |
| Shards | `js/world.js:282` |
| Grass, reeds, stems | `js/world.js:394-400`; backlight colour `:404` |
| Flower heads | `FLOWER`, `js/world.js:311`; centre colour `:444` |
| Sculpture beads | `BEADS`, `js/world.js:22-23` |
| Halo | `js/world.js:514` |
| Petals | `js/world.js:568` |
| Fireflies | `js/world.js:604` |
| Vignette tint | `js/world.js:626` |
| Dream wash | `js/world.js:628-630` |
| Lights | `js/world.js:167-169` |
| No-WebGL fallback gradient | `.world-fallback` in `css/style.css:57` |

### Turn off bloom (performance)

The simplest option is `this.bloom.enabled = false;` at the end of `post()`. `render()` still writes `this.bloom.strength`, which is harmless. Things tuned to glow (fireflies, sun disk, glints, flower centres, burst) will then clip to flat bright colour. Consider lowering their values above 1.0.

Do **not** drop the whole composer and call `renderer.render()` directly unless you also re-create the fade. The story-to-page transition depends on the lens pass's `uFade`, and dream mode's wash lives in the same pass.

### Cheapen the lake

Lower `k` in both `water()` (`js/world.js:244`) and `resize()` (`js/world.js:654`); they must match. Going from 0.5 to 0.25 cuts the reflection fill cost by 4×. The reflection still redraws every object, though, so the vertex cost of the meadow is paid twice regardless.

### Add a new scene element

Write a method like `petals(N)` and call it from the constructor's build list (`js/world.js:171-173`). Share `this.uTime` and `this.uProj` (for point sizes) rather than making new uniforms, use `heightAt` to sit things on the ground and `nearPath` to keep them out of the camera's way, set `frustumCulled = false` on anything whose vertices move in the shader, and fog with `smoothstep(45., 240., depth)` toward `FOG` like the other shaders. Animate from `uTime` (or `t` in `render()`), not from real time, so dream mode slows it too. Multiply any JS-side motion by `still` or check `this.reduced`, and ease with `per(k)` rather than a fixed fraction per frame.

---

## 18. Performance

### Draw calls per frame

These are counted from the code.

| Object | Draws | Instances / points (desktop) |
|---|---|---|
| Sky | 1 | |
| Terrain | 1 | 221 × 221 vertices |
| Lake (Reflector) | 1 | |
| Rocks | 6 | 132 |
| Shards | 8 | 8 |
| Meadow blades | 1 | about 191,000 × 14 vertices |
| Flower heads | 1 | about 7,900 |
| Sculpture | 1 | 22,000 |
| Halo | 1 | 2,600 |
| Petals | 1 | 1,600 |
| Fireflies | 1 | 520 |
| **Main scene** | **23** | |
| Mirror pass (everything except the mirror) | about 22 | the same instances again |
| Bloom | 13 full-screen passes (high-pass, 5 mips × 2 blur, composite, blend) | |
| Lens | 1 full-screen pass | |

There is no separate trophy renderer any more. The film carousels create their own `WebGLRenderer` (`js/carousel.js:109`).

`main.js` stops calling `world.render()` when neither the story nor the reveal section is on screen and dream mode is off. While the reader is on the light page, the world costs nothing per frame. In dream mode it renders every frame.

### What to cut first on weak GPUs

1. **The reflection.** It doubles the vertex work of the whole scene, including about 2.7M meadow vertices on desktop. Options: lower the texture scale `k`, or replace the `Reflector` with a plain tinted plane.
2. **Meadow `N`.** The blades are the largest vertex load. Halving `150000` roughly halves it, and the camera-near grass stays dense because of the distance-based keep probability.
3. **Pixel ratio cap** (`js/world.js:156`). Going from 1.6 to 1.0 on desktop cuts fill cost by about 2.5×, for every pass including bloom and lens.
4. **Bloom.** 13 extra full-screen passes at half resolution and below.
5. **Sculpture `N`.** 22,000 point sprites with overdraw. They are close to the camera in the fly-in, so fill cost spikes at `p` 4–5.

### CPU cost at load

Building the meadow is done on the main thread. On desktop it makes about 740,000 grass placement attempts, each scanning 90 `PATH` points, plus the other passes. `MeshSurfaceSampler` runs five times at 22,000 samples each. This all runs inside the `new World()` call, while the loader shows 60%.

### Per-frame allocations

`render()` makes no three.js objects. The camera goal, look target, pointer hit, view direction, raycaster and plane are created once in the constructor and reused (`_tp`, `_tt`, `_hit`, `_dir`, `_ray`, `_plane`, `js/world.js:152-153`). What is still created each frame is small: the `per` arrow function (`js/world.js:661`), the object `stopAt()` returns (`js/world.js:61`) and the `stop` copy made from it or from `REVEAL` (`js/world.js:669`).

---

## 19. Known limitations and oddities

- **No adaptive quality.** The tier is chosen once from viewport width. A slow desktop GPU gets the full desktop load.
- **Reduced motion is read once.** Changing the OS setting needs a reload. Dream mode's orbit and drift are not limited by it.
- **Context loss is one-way.** After `webglcontextlost` the world stops and the page shows the gradient; there is no restore handler.
- **Point sizes ignore object scale.** The sculpture is scaled 1.45, but `gl_PointSize` uses only view depth, so beads are not 1.45× bigger. This is consistent, just worth knowing when tuning `.21`.
- **Random placement every load.** There is no seeded RNG, so screenshots of the meadow and rocks are not exactly reproducible.
- **Shards are not checked against `PATH`.** If you move a camera key near one of the eight fixed shard positions, the camera can pass through it.
- **No `dispose()`.** The `World` cannot be torn down and rebuilt (for example, to change quality at runtime) without leaking GPU memory.
