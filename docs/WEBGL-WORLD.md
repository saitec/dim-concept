# The WebGL world (`js/world.js`)

`js/world.js` (685 lines) builds and renders the 3D scene behind the story section and the reveal screen: a dusk sky, a hilly terrain with a mirror lake, a ring of rocks, eight glowing shards, an instanced meadow (grass, reeds, flower stems, flower heads), falling petals, fireflies, and a bead sculpture that changes shape once per chapter and blows apart at the end. Everything goes through bloom and one lens pass.

It uses three.js r170 (`three@0.170.0`), loaded from jsDelivr through the importmap in `index.html`. There is no build step. Addons come from `three/addons/` (`Reflector`, `MeshSurfaceSampler`, `mergeGeometries`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `ShaderPass`), see `js/world.js:6-13`.

For how the page loads this module and drives it, see [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 1. File layout

| Lines | What |
|---|---|
| `js/world.js:15-36` | Colour management off, `THREE` re-export, constants (`FOG`, `PAGE`, `S`, `LAKE`, `BEADS`), camera stops (`KEYS`, `REVEAL`) |
| `js/world.js:38-76` | Helpers (`ss`, `hash`, `vnoise`, `lakeD`, `heightAt`) and camera maths (`stopAt`, `place`, `PATH`, `nearPath`) |
| `js/world.js:78-133` | Shape builders (`crystalGeometry`, exported; `heartGeometry`; `sampleSurface`) and `BEAD_FRAG` |
| `js/world.js:136-171` | `World` constructor: renderer, scene, lights, build order |
| `js/world.js:173-284` | `sky()`, `terrain()`, `water()`, `rocks()`, `shards()` |
| `js/world.js:288-442` | `meadow(N)` |
| `js/world.js:444-531` | `sculpture(N)` and the halo rings |
| `js/world.js:533-601` | `petals(N)`, `fireflies(N)` |
| `js/world.js:604-624` | `post()` (bloom + lens) |
| `js/world.js:626-684` | Setters, `resize()`, `render(velocity)` |

Coordinates: y is up. The camera looks roughly toward −z. The sculpture floats at `S = (0, 9.5, -30)`. The lake is centred at `z = -24`. Most of the meadow is between `z = 34` and `z = -86`.

---

## 2. Public API

`main.js` imports the module dynamically (`await import('./world.js')`) and uses only the following.

| Export / member | Line | Used by `main.js` for |
|---|---|---|
| `class World(canvas)` | `js/world.js:136` | `new W.World($('#world'))` |
| `world.render(velocity = 0)` | `js/world.js:645` | Called every animation frame while the story or reveal section is on screen. `velocity` is the smoothed scroll speed in px/frame. |
| `world.setProgress(p)` | `js/world.js:626` | Story progress, `0..5` |
| `world.setMode(m)` | `js/world.js:627` | `'story'` or `'reveal'` |
| `world.setGust(g)` | `js/world.js:628` | Wind strength `0..1` from scroll speed (`min(1, abs(vel)/60)`) |
| `world.pulse()` | `js/world.js:629` | Lens kick on chapter change |
| `crystalGeometry()` | `js/world.js:79` | The trophy in the awards section (built in `main.js`, not here) |
| `THREE` | `js/world.js:16` | The trophy reuses the same three.js instance |

`resize()` (`js/world.js:631`) binds itself to `window` resize in the constructor. The constructor also listens to `pointermove` for the mouse parallax (`js/world.js:170`). There is no `dispose()`; the world lives for the page's lifetime.

The constructor throws if WebGL is not available, because `new THREE.WebGLRenderer` fails. `main.js` catches that and switches to the CSS fallback.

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
(`js/world.js:15`, `js/world.js:149-152`)

- **Colour management is off** and the output colour space is `LinearSRGBColorSpace`. All hex colours and shader constants are written as sRGB values and reach the screen unchanged. Do not turn colour management back on without re-tuning every colour.
- **Tone mapping** is never set, so it stays three's default `NoToneMapping`. Values above 1.0 survive in the composer's render targets (three's `EffectComposer` and `UnrealBloomPass` use half-float targets) and are what the bloom picks up.
- **No MSAA** (`antialias: false`). Edges are softened only by bloom and grain.
- **Pixel ratio cap**: 1.6 on desktop, 1.5 on mobile.
- **Fog**: `new THREE.Fog(FOG, 45, 240)` with `FOG = #d9b3e3` (`js/world.js:154`). The custom shaders (water, meadow, petals) do their own fog with the same `smoothstep(45., 240., depth)`.
- **Camera**: `PerspectiveCamera(44, 1, 0.1, 900)` (`js/world.js:155`). `resize()` switches the FOV to 64 when the viewport is taller than wide (`w / h < 0.8`).
- **Lights** (`js/world.js:159-161`): `HemisphereLight('#efe2ff', '#6a3388', 3.1)`, a sun `DirectionalLight('#ffd9e8', 2.6)` at `(40, 50, -80)`, and a fill `DirectionalLight('#c9b2ff', 1.6)` at `(-30, 20, 40)`. They only affect the Lambert materials (terrain, rocks, shards). Everything else is a `ShaderMaterial` with baked lighting.

### Quality tiers

There are two tiers, picked once in the constructor:

```js
this.mobile = window.matchMedia('(max-width: 900px)').matches;
const q = this.mobile ? 0.45 : 1;
```
(`js/world.js:138-139`)

| Thing | Desktop | Mobile (`<= 900px` wide at load) | Line |
|---|---|---|---|
| Pixel ratio cap | 1.6 | 1.5 | `js/world.js:150` |
| Terrain segments | 220 × 220 | 140 × 140 | `js/world.js:203` |
| Reflector texture scale | 0.5 × viewport | 0.35 × viewport | `js/world.js:236`, `:641` |
| Rocks per variant (6 variants) | 22 | 13 | `js/world.js:255` |
| Meadow `N` | 150000 | 67500 | `js/world.js:164` |
| Sculpture beads | 22000 | 9900 | `js/world.js:164` |
| Halo beads | 2600 | 1200 | `js/world.js:500` |
| Petals | 1600 | 720 | `js/world.js:165` |
| Fireflies | 520 | 234 | `js/world.js:165` |

`resize()` re-evaluates `this.mobile = w < 900` (`js/world.js:633`). That only changes the camera framing and the reflector size. Instance counts are fixed at construction. There is no FPS-based adaptive quality.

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

---

## 5. Sky

`sky()` (`js/world.js:173-200`) is a `SphereGeometry(500, 48, 24)` rendered from inside (`BackSide`, `depthWrite: false`, `fog: false`). The vertex shader writes `gl_Position = p.xyww`, which pins the sky to the far plane.

The fragment shader, from bottom to top:

1. Horizon pink `(.99,.80,.84)` to lilac `(.80,.69,.95)` over `y = -0.02..0.22`, then to violet `(.55,.47,.88)` over `y = 0.22..0.85`.
2. A sun in direction `normalize(.42, .06, -1)`: a wide glow `pow(s, 6) * .32` and a tight disk `pow(s, 260) * 1.5`. The disk goes above 1.0 and blooms. The same sun direction is the meadow's `uSun` (`js/world.js:352`), so blades glow when the camera looks toward the sun.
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

`terrain()` (`js/world.js:202-217`) builds a `PlaneGeometry(520, 520, seg, seg)` moved to `z = -90`, so it spans `x = -260..260`, `z = -350..170`. It sets each vertex's y from `heightAt` and writes vertex colours: `#4a1a6c`→`#6e2c94` by noise, toward sand `#b59bbf` where `y < 0.5` (the shore), toward `#7d4f9c` where `y` is 4..10 (hills). Material: `MeshLambertMaterial({ vertexColors: true, flatShading: true })`.

---

## 7. The lake (Reflector)

`water()` (`js/world.js:219-243`) uses three's `Reflector` with a custom shader.

```js
this.mirror = new Reflector(new THREE.PlaneGeometry(260, 140), {
  textureWidth: innerWidth * k, textureHeight: innerHeight * k, color: new THREE.Color('#ad98d6'), shader, clipBias: 0.003,
});
this.mirror.rotation.x = -Math.PI / 2;
this.mirror.position.set(0, 0, LAKE.cz);
```

- The plane is 260 × 140, flat at `y = 0`, centred at `z = LAKE.cz = -24`. It is larger than the lake ellipse (128 × 54). The terrain hides the parts outside the shore.
- The reflection texture is `k = 0.5` of the viewport (0.35 on mobile). `resize()` resizes it with the same factor (`js/world.js:641-642`).
- The fragment shader (`js/world.js:225-234`) offsets the projected UV by two layers of sine ripples (scale `.0045`), mixes the reflection 28% toward `color`, adds glints where `sin(...) * sin(...)` exceeds `.985` (these bloom), and fogs toward `fogColor` with `smoothstep(45., 240., vDepth)`.

**Cost:** the Reflector renders the whole scene a second time every frame from a mirrored camera, meadow included. This is the most expensive single item in the scene. See [Performance](#16-performance).

---

## 8. Rocks and shards

### Rocks (`js/world.js:245-270`)

- Six variants. Each is an `IcosahedronGeometry(1, v % 2)` whose vertices are pushed out by noise (`±28%`) with a lifted top.
- Each variant is one `InstancedMesh` with `per = 22` (13 on mobile) instances, so 132 rocks (78 on mobile) in 6 draw calls.
- Placement: a ring at `1.08..1.53 ×` the lake radii, rejecting spots within 14 units of the camera path (`nearPath(x, z) < 14 * 14`). 20% are "big" (base scale `2.4..4.6`), the rest `1.2..2.8`, all stretched tall (`y` scale `1.3..2.9×`).
- Colour: `#8a7795` with small per-instance HSL jitter via `setColorAt`. Lambert, flat shaded.

### Shards (`js/world.js:272-284`)

- Eight glowing crystals at fixed `(x, z)` positions listed in the code, for example `[-48, -62]` and `[52, -58]`.
- `OctahedronGeometry(1, 0)` scaled `(0.6, 2.4, 0.6)`; `MeshLambertMaterial` `#f472b6`, emissive `#ff4fa8` at 1.35.
- Scale is `1.4 + (i % 3) * .7`. Each floats `2.2 * scale` above the ground.
- `render()` spins them (`0.2 rad/s`) and bobs them `±0.4` (`js/world.js:677`).
- They are 8 separate `Mesh` objects (8 draw calls), sharing one geometry and material.

---

## 9. The meadow: `meadow(N)`

`meadow(N)` (`js/world.js:288-442`) draws every grass blade, reed and flower stem as **one instanced mesh**, and every flower head as **one `Points` object**. Both use the same wind function, so the heads stay on their stems.

### 9.1 Blade geometry

```js
const SEG = 6, verts = [], idx = [];
for (let i = 0; i <= SEG; i++) { const t = i / SEG, w = 0.5 * Math.pow(1 - t, 0.85); verts.push(-w, t, 0, w, t, 0); }
for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
```
(`js/world.js:289-291`)

One blade is a flat strip: 7 rows × 2 vertices = 14 vertices, 12 triangles. It is 1 unit tall (`y = 0..1`) and 1 unit wide at the root, tapering to a point (`(1 - t)^0.85`). `position.y` doubles as the height parameter `h` (0 root, 1 tip) in the shader.

### 9.2 Per-instance attributes

Every instance is pushed by the `add(x, z, scale, width, kind, shade)` helper (`js/world.js:297-301`). Attributes are set at `js/world.js:346-348`.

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

`ok(x, z)` (`js/world.js:302`) accepts ground with `0.12 < heightAt < 6`. That keeps plants out of the water and off the high hills. `nearPath(x, z)` returns the **squared** distance to the nearest camera-path sample (section 11).

| Pass | Lines | Count target | Area | Rules | Scale | Width | Kind |
|---|---|---|---|---|---|---|---|
| Grass | `:305-313` | `N` | `x ±85`, `z 34..-86` | Rejected if `near < 16` (4 units). Kept with probability 1 within 30 units, 0.5 within ~65 units, 0.12 beyond. Blades within ~11 units (`near < 120`) are scaled by 0.55. | `0.3..0.75`, `+0.25` beyond 30 units | `0.05..0.09` | 0 |
| Lush patch | `:315-326` | `N * 0.2` | Disc of radius 3.5..33.5 around the `REVEAL` camera | `ok()` only, no path check. 6% chance (where `vnoise > -0.1`) of an extra flower stem + head. | `0.28..0.63` (stem `0.4..0.8`) | `0.035..0.065` (stem `0.022`) | 0 (stem 2) |
| Reeds | `:327-333` | `N * 0.02` | Shore band, `0.97..1.11 ×` lake radii | Rejected within 6 units of the path or where `vnoise < 0`. Clumps of 5 within ±0.8. | `1.4..2.8` | `0.06` | 1 |
| Wildflowers | `:334-343` | `N * 0.045` | `x ±75`, `z 30..-70` | Patches where `vnoise(x*.06+7, z*.06) >= 0.02`. Rejected within ~4.5 units of the path; 70% rejected beyond 50 units. | `0.45..0.95` | `0.025` | 2 + head |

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
(`js/world.js:314-315`)

The reveal camera sits at about `(18.7, 3.6, 16.4)`. The lush pass adds `N * 0.2` short, thin blades in a disc around it with a bias toward the centre (`rand ** 0.7`). It does not check `nearPath`, so the grass sits right under the lens. Short scales keep it from blocking the view.

![Reveal meadow](screenshots/14-reveal-meadow.jpg)

### 9.5 `nearPath` exclusion

Grass, reeds, wildflowers and rocks all call `nearPath` to keep a clear tunnel along the camera's flight. That stops blades or rocks from sweeping across the lens. Since `PATH` is computed from `KEYS` and `REVEAL` at module load, moving a camera key moves the clearing with it.

### 9.6 The shared wind function

`WIND` (`js/world.js:353-367`) is a GLSL string prepended to both the blade and the flower-head vertex shaders:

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

`this.gust = { value: 0 }` (`js/world.js:351`) is shared by the blades, the flower heads and the petals (`js/world.js:543`).

```js
setGust(g) { this.gust.value += (g - this.gust.value) * .1; }
```
(`js/world.js:628`)

`main.js` calls `setGust(Math.min(1, Math.abs(vel) / 60))` every frame. Scrolling fast makes the meadow and petals blow harder. The easing is a fixed 10% per call, so it depends on frame rate.

### 9.8 Blade colour and backlight

The vertex shader (`js/world.js:370-382`) computes `vBack = pow(max(dot(-toCam, uSun), 0.), 4.)` (how much the camera looks toward the sun), `vSide = .72 + .28 * sin(aRot * 3.1 + aOffset.x)` (per-blade brightness so neighbours don't match) and `vFog`.

The fragment shader (`js/world.js:383-398`) works in three steps:

1. **Gradient.** Root `(.10,.02,.17)` to mid to tip by height. Mid and tip are mixed by `aShade` between violet and pink.
2. **Variants.** Dry gold and pale blades (kind 0 by `aShade`), reeds (kind 1, darker), and flower stems (kind 2, flat `(.36,.22,.48)`).
3. **Lighting.** Darken at the base (`.55 + .45 * smoothstep(0., .35, vH)`) and multiply by `vSide`. Add backlight `vec3(1., .58, .76) * vBack * vH * vH * 1.1`, so tips glow pink against the sun. Then fog.

The blades use `DoubleSide` and no lighting from the scene lights.

### 9.9 Flower heads

Flower heads are a `THREE.Points` (`js/world.js:404-441`). For each head the code copies its stem's `aOffset`, `aScale`, `aRot` and `aCurve` into plain attributes, plus `aColor` from `FLOWER` (`js/world.js:303`). `FLOWER` has five colours: pink, hot pink, white, amber and lilac.

The vertex shader places the point at `plant(vec3(0., 1., 0.), 1.)`, the stem's tip under the same wind, so heads ride their stems. Point size is `(.16 + aScale * .1) * uScale / -mv.z`.

The fragment shader draws five petals:

```glsl
float r = length(c), a = atan(c.y, c.x) + vSpin;
float edge = .55 + .4 * pow(abs(cos(a * 2.5)), .7);   // five petals
if (r > edge) discard;
vec3 col = vColor * (.75 + .35 * (1. - r / edge));
col = mix(col, vec3(1.25, .95, .45), smoothstep(.28, .12, r));
```
(`js/world.js:432-436`)

`abs(cos(2.5a))` has five lobes per turn. `vSpin = aRot` rotates each flower. The centre is warm yellow.

---

## 10. The bead sculpture: `sculpture(N)`

`N = 22000` on desktop and `9900` on mobile (`js/world.js:164`). The sculpture is one `THREE.Points` holding all five shapes as separate attributes. The vertex shader blends between them.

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
(`js/world.js:445-451`)

`sampleSurface(geo, n, sink)` (`js/world.js:111-120`) uses `MeshSurfaceSampler` to pick `n` random points on the mesh surface. It then pushes each point inward along the surface normal by a random `0..sink`. That gives the shell some thickness, so it reads as a pile of beads rather than a skin.

- **Crystal** (`crystalGeometry`, `js/world.js:79-95`). Five lathe "shards", merged with `mergeGeometries`. Each is a 4-point profile (point below, widest at 0, narrowing, point on top) with 5 or 6 sides, rotated and offset to fan out from one point. The same geometry is the trophy in the awards section.
- **Heart** (`heartGeometry`, `js/world.js:97-109`). A `THREE.Shape` of six bezier curves, extruded with depth 1.6, bevel thickness 1.1, bevel size 0.9 and 6 bevel segments. It is then centred and scaled by 1.12.
- **Cube**, **sphere** and **torus** are the stock geometries in the snippet above.

The five arrays go into attributes `p0`..`p4`. `position` is also set to `shapes[0]` because three needs a `position` attribute; the shader does not read it. The whole `Points` object sits at `S` and is scaled by `1.45` (`js/world.js:494-495`).

### 10.2 Bead colour and size

Each bead picks a colour from `BEADS` (`js/world.js:22-23`) by weight, then gets small hue and lightness jitter (`js/world.js:457-464`).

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

Vertex shader (`js/world.js:472-491`):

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

Driving `uMorph` from scroll progress `p` (`js/world.js:661-662`):

```js
const U = this.U, m = Math.max(0, Math.min(4, p - 0.55)), i = Math.floor(m);
U.uMorph.value += (i + ss(0, 0.55, m - i) - U.uMorph.value) * (1 - Math.pow(0.002, dt));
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

So each shape changes in the first half of the next chapter. The value then eases toward the target at a frame-rate-independent rate (`1 - 0.002^dt`).

### 10.4 Pointer push

`render()` casts a ray from the smoothed mouse position onto a plane through the sculpture facing the camera. It converts the hit into the sculpture's local space and stores it in `uMouse` (`js/world.js:672-675`). In the shader, beads within 3.5 local units of that point are pushed away by up to 1.6 units (`js/world.js:483-484`). Before the first frame, `uMouse` is `(99, 99, 99)`, far away.

### 10.5 Burst

```glsl
float b = uBurst * (.6 + aRand);                     // the last chapter blows it apart
pos *= 1. + b * b * 5.; pos.z += b * 14.;
...
gl_PointSize = aSize * .21 * uScale / -mv.z * (1. + uBurst * 1.5);
vColor = aColor; vAlpha = 1. - smoothstep(.55, 1., uBurst);
```
(`js/world.js:485-490`)

- `uBurst` target is `ss(4.55, 5.0, p)` in story mode, and `0` otherwise (`js/world.js:663`). It eases 15% per frame.
- At full burst, beads are pushed out to 2.8–13.8× their distance from the centre (depending on `aRand`) and 8–22 units toward local +z.
- They grow up to 2.5× and fade out from `uBurst = 0.55`.
- During the burst, `uGlow = uBurst * 1.5 + kick * .4` (`js/world.js:664`). Spin speeds up (`0.08 + uBurst * 1.4` rad/s, `js/world.js:665`). Bloom strength rises to 1.8 (`js/world.js:682`).

![Burst](screenshots/07-burst.jpg)

In reveal mode `p` is treated as `0`. `uMorph` therefore eases back to the crystal and `uBurst` to 0. The sculpture re-forms as the crystal behind the "Inspire me again" button.

### 10.6 Idle motion

Set in `render()` (`js/world.js:665-669`): rotation `x = sin(t * .3) * .08`, `y = sin(t * .22) * .55 + spin * .3`; the sculpture bobs `±0.35` around `S.y`; the halo follows the same y, rotates at `0.12` rad/s and tilts `±0.15`.

### 10.7 Halo rings

These are three tilted rings of small beads (`js/world.js:499-530`):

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

In `render()` (`js/world.js:650-658`):

```js
place(story ? stopAt(p) : REVEAL, tp, tt, this.mobile);
this.mouseS.lerp(this.mouse, 0.05);
tp.x += this.mouseS.x * 0.9; tp.y = Math.max(0.9, tp.y + this.mouseS.y * 0.45);
const k = 1 - Math.pow(0.0016, dt);
this.camPos.lerp(tp, k); this.camTgt.lerp(tt, k);
```

- The pointer nudges the camera up to ±0.9 in world x and ±0.45 in y, never below `y = 0.9`.
- The camera and target ease toward the goal at a frame-rate-independent rate (`1 - 0.0016^dt`; about 99.8% of the way in one second).
- A slow bob of `±0.06` in y is added.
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

### Petals (`js/world.js:533-566`)

`1600` points (720 on mobile) in a box `x ±60`, `y 0..34`, `z 30..-80`. They fall at `0.5..1.2` units/s and wrap in y (`mod(.., 34.)`), drift in x with `uGust` (`uTime * (.6 + uGust * 3.)`) and wrap within ±60. Each is a spinning ellipse: 70% dark `(.30,.16,.34)`, 30% pink `(.95,.55,.82)`. They fog over a nearer range, `smoothstep(30., 140., depth)`.

### Fireflies (`js/world.js:569-601`)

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
(`js/world.js:605-623`)

**RenderPass** renders the scene; the Reflector renders its mirror view during this pass.

**UnrealBloomPass**: strength `0.6`, radius `0.5`, **threshold `1.0`**, so only pixels with luminance above 1.0 bloom: the sun disk, water glints, fireflies, emissive shards, bright beads (more with `uGlow`). Strength is overwritten every frame to `0.6 + uBurst * 1.2` (`js/world.js:682`). The `256 × 256` resolution argument is replaced by the real size on the first `composer.setSize`.

**Lens ShaderPass.** The lens pass (`js/world.js:609-622`) is the last pass, so it draws to the screen. In order, it applies:

1. **Barrel warp**: `uv = vUv - c * r2 * uAberr * .5`.
2. **Chromatic aberration**: red and blue are sampled at `±c * (.0012 + uAberr * .04) * (.4 + r2 * 2.5)`. There is a small split even at rest, and it grows toward the edges.
3. **Vignette**: the edges are tinted toward `col * (.72, .6, .86)`, up to 55%.
4. **Grain**: hash noise of ±0.0225, re-seeded each frame by `fract(uTime)`.
5. **Fade**: `mix(col, uPage, uFade)`.

Uniform drivers in `render()` (`js/world.js:679-681`):

```js
this.kick *= Math.pow(0.02, dt);
this.lens.uniforms.uAberr.value = Math.min(1.2, this.kick + Math.min(1, Math.abs(velocity) / 80) * .35);
this.lens.uniforms.uFade.value = story ? ss(4.68, 4.98, p) : 0;
```

- `pulse()` sets `kick = 1`. It decays to 2% in one second. `main.js` calls `pulse()` on every chapter change after the first.
- Scroll speed adds up to `0.35` more aberration.
- `uFade` takes the image to the page colour between `p = 4.68` and `4.98`. That is how the 3D world hands over to the light page without a hard edge. If you remove the lens pass, you lose this transition.

---

## 14. Per-frame timeline in story mode

This is the full map of what `p` (0..5) controls. `main.js` computes `p` from the story section's scroll position (see ARCHITECTURE.md).

| `p` | World (`js/world.js`) | Page (`js/main.js`) |
|---|---|---|
| 0 | Crystal, camera at key 0 | Chapter 1 text |
| 0.15–0.9 | Camera glides to key 1 | |
| 0.55–1.1 | Crystal → cube | |
| 1, 2, 3, 4 | | Chapter 2, 3, 4, 5 text in; lens pulse; whoosh |
| 3.55–4.1 | Sphere → torus | |
| 4.15–4.9 | Camera flies into the beads | |
| 4.5 | | `burst` + `shimmer-long` sounds |
| 4.55–5.0 | `uBurst` 0 → 1 | |
| 4.62 | | Chapter text leaves (`setChapter(-1)`) |
| 4.68–4.98 | Lens fades to page colour | |

---

## 15. How to change things

### Swap one sculpture shape

Replace the geometry in the `shapes` array (`js/world.js:445-451`). Any `BufferGeometry` with a surface works. Keep it roughly 7–10 units across to match the others. Set the third argument (`sink`) to `0.5..0.7`. Nothing else needs to change.

```js
sampleSurface(new THREE.TorusKnotGeometry(3.6, 1.1, 160, 24), N, .5),   // instead of the torus
```

For a 2D outline (like the heart), build a `THREE.Shape`, use `ExtrudeGeometry` with a bevel, then `center()` it. A flat extrude without bevel samples badly at the edges.

### Add a sixth sculpture shape (and a sixth chapter)

The chapter count is spread over several files as literal numbers. Change all of these together:

1. **`js/world.js`, sculpture.** Push a sixth `sampleSurface(...)` into `shapes` (it becomes attribute `p5` through the `forEach`). In the vertex shader declare `p5`, change `shape()` to `... i < 3.5 ? p3 : i < 4.5 ? p4 : p5`, and change `clamp(uMorph, 0., 4.)` to `5.` and `min(floor(m), 3.)` to `4.`.
2. **`js/world.js`, camera.** Insert a new entry in `KEYS` before the last ("into the beads") entry, and extend the `PATH` loop from `p <= 4.4` to `p <= 5.4`.
3. **`js/world.js`, `render()`.** `Math.min(4, p - 0.55)` → `Math.min(5, ...)`; burst `ss(4.55, 5.0, p)` → `ss(5.55, 6.0, p)`; fade `ss(4.68, 4.98, p)` → `ss(5.68, 5.98, p)`.
4. **`js/main.js`.** Progress `* 5` → `* 6` (`js/main.js:241`); chapter cut-off `p < 4.62` → `5.62` and `Math.min(4, ...)` → `5` (`:243`); burst sound trigger `4.5` → `5.5` and re-arm `4.3` → `5.3` (`:244-245`).
5. **`index.html`.** Add a sixth `<article class="chapter">`.
6. **`css/style.css`.** Change `.story{height:600vh}` to `700vh` (`css/style.css:74`).

The beads use 9 vertex attributes. Adding `p5` makes 10, which is within WebGL's guaranteed minimum of 16.

### Retune the meadow density

- **Overall**: change `150000` in `this.meadow(Math.round(150000 * q))` (`js/world.js:164`). Reeds, wildflowers and the lush patch scale with it (`N * 0.02`, `N * 0.045`, `N * 0.2`).
- **Mobile only**: change `q` (`js/world.js:139`). It also scales petals and fireflies.
- **Distribution, not count**: the keep probabilities `1 / 0.5 / 0.12` by squared path distance `900 / 4200` are at `js/world.js:309`. Raising `0.12` puts more of the budget far from the camera, where it is barely visible.
- **More flowers**: raise `N * 0.045` (`js/world.js:334`) or lower the patch threshold `0.02` (`js/world.js:336`). For the lush patch, raise `0.06` (`js/world.js:321`).
- **Taller or thinner grass**: the `add(...)` arguments in each pass. Scale is height, width is the absolute width (section 9.2).

### Move a camera key

Edit the entry in `KEYS` (`js/world.js:28-35`). `a` orbits around the sculpture (sign picks the side), `r` is distance, `h` is absolute height (the sculpture is at `y = 9.5`). `x`/`y` move the look target, which moves the sculpture across the screen; negative `x` pushes it right, leaving room for the headline on the left.

`PATH` is recomputed at load, so grass and rocks move out of the new path automatically. Keep `h` above roughly 1 near the lake and check that the path does not pass through a shard. Shard positions are fixed (`js/world.js:275`) and are not checked against `PATH`.

To change the last screen, edit `REVEAL` (`js/world.js:36`). The lush patch follows it.

### Change the palette

Colours are spread over the file. All of them are sRGB values (colour management is off).

| Element | Where |
|---|---|
| Fog, clear colour, water/meadow/petal fog | `FOG`, `js/world.js:18` (also `theme-color` in `index.html:10`) |
| Fade target | `PAGE`, `js/world.js:19`. Must equal `--bg` in `css/style.css:9`. |
| Sky gradient, sun, clouds | `js/world.js:185-193` |
| Terrain | `lo`, `hi`, `sand`, `hill` at `js/world.js:207` |
| Lake tint | `'#ad98d6'` at `js/world.js:238` |
| Rocks | `'#8a7795'` at `js/world.js:246` and `:265` |
| Shards | `js/world.js:274` |
| Grass, reeds, stems | `js/world.js:386-392`; backlight colour `:396` |
| Flower heads | `FLOWER`, `js/world.js:303`; centre colour `:436` |
| Sculpture beads | `BEADS`, `js/world.js:22-23` |
| Halo | `js/world.js:506` |
| Petals | `js/world.js:560` |
| Fireflies | `js/world.js:596` |
| Vignette tint | `js/world.js:618` |
| Lights | `js/world.js:159-161` |
| No-WebGL fallback gradient | `.world-fallback` in `css/style.css:52` |

### Turn off bloom (performance)

The simplest option is `this.bloom.enabled = false;` at the end of `post()`. `render()` still writes `this.bloom.strength`, which is harmless. Things tuned to glow (fireflies, sun disk, glints, burst) will then clip to flat bright colour. Consider lowering their values above 1.0.

Do **not** drop the whole composer and call `renderer.render()` directly unless you also re-create the fade. The story-to-page transition depends on the lens pass's `uFade`.

### Cheapen the lake

Lower `k` in both `water()` (`js/world.js:236`) and `resize()` (`js/world.js:641`); they must match. Going from 0.5 to 0.25 cuts the reflection fill cost by 4×. The reflection still redraws every object, though, so the vertex cost of the meadow is paid twice regardless.

### Add a new scene element

Write a method like `petals(N)` and call it from the constructor's build list (`js/world.js:163-165`). Share `this.uTime` and `this.uProj` (for point sizes) rather than making new uniforms, use `heightAt` to sit things on the ground and `nearPath` to keep them out of the camera's way, set `frustumCulled = false` on anything whose vertices move in the shader, and fog with `smoothstep(45., 240., depth)` toward `FOG` like the other shaders.

---

## 16. Performance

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

The trophy in the awards section has its own `WebGLRenderer` (a second context, created in `main.js`). It only renders while the awards section is on screen and the story is not.

`main.js` stops calling `world.render()` when neither the story nor the reveal section is on screen. While the reader is on the light page, the world costs nothing per frame.

### What to cut first on weak GPUs

1. **The reflection.** It doubles the vertex work of the whole scene, including about 2.7M meadow vertices on desktop. Options: lower the texture scale `k`, or replace the `Reflector` with a plain tinted plane.
2. **Meadow `N`.** The blades are the largest vertex load. Halving `150000` roughly halves it, and the camera-near grass stays dense because of the distance-based keep probability.
3. **Pixel ratio cap** (`js/world.js:150`). Going from 1.6 to 1.0 on desktop cuts fill cost by about 2.5×, for every pass including bloom and lens.
4. **Bloom.** 13 extra full-screen passes at half resolution and below.
5. **Sculpture `N`.** 22,000 point sprites with overdraw. They are close to the camera in the fly-in, so fill cost spikes at `p` 4–5.

### CPU cost at load

Building the meadow is done on the main thread. On desktop it makes about 740,000 grass placement attempts, each scanning 90 `PATH` points, plus the other passes. `MeshSurfaceSampler` runs five times at 22,000 samples each. This all runs inside the `new World()` call, while the loader shows 60%.

### Per-frame allocations

`render()` creates two `Vector3`s, a `Raycaster`, another `Vector3` and a `Plane` every frame (`js/world.js:650`, `:672-674`). This is small but steady garbage. Hoisting them to the module or instance would remove it.

---

## 17. Known limitations and oddities

- **No adaptive quality.** The tier is chosen once from viewport width. A slow desktop GPU gets the full desktop load.
- **Mobile flag mismatch.** The constructor uses `matchMedia('(max-width: 900px)')`, which is true at exactly 900 px. `resize()` uses `w < 900`, which is false at 900. At a 900 px wide viewport, counts are mobile but framing is desktop after the first resize.
- **Frame-rate-dependent easing** in a few places: `mouseS.lerp(.., 0.05)`, the `uBurst` ease of `.15`, and `setGust`'s `.1`. Camera and morph easing are frame-rate independent. On high-refresh screens the burst and gust respond faster than on 60 Hz.
- **Flower centres probably do not bloom.** The comment at `js/world.js:436` says "bright enough to bloom". The centre colour `(1.25, .95, .45)` has a Rec. 709 luminance of about 0.98, which is below the bloom threshold of 1.0. It may still bloom where it overlaps other bright pixels.
- **Point sizes ignore object scale.** The sculpture is scaled 1.45, but `gl_PointSize` uses only view depth, so beads are not 1.45× bigger. This is consistent, just worth knowing when tuning `.21`.
- **No WebGL context-loss handling.** If the GPU resets, the canvas stays blank until reload.
- **Random placement every load.** There is no seeded RNG, so screenshots of the meadow and rocks are not exactly reproducible.
- **Shards are not checked against `PATH`.** If you move a camera key near one of the eight fixed shard positions, the camera can pass through it.
- **No `dispose()`.** The `World` cannot be torn down and rebuilt (for example, to change quality at runtime) without leaking GPU memory.
- **Reduced motion is ignored here.** `main.js` honours `prefers-reduced-motion` for Lenis and the film cards, but `world.js` does not check it: the camera flights, morphs, burst and lens pulse all still play.
