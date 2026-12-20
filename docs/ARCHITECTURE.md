# Architecture

How the page is put together: which file does what, how it boots, how scroll drives the story, and where to make common changes. For the 3D scene itself, see [WEBGL-WORLD.md](WEBGL-WORLD.md).

## File map

| File | Lines | Role |
|---|---|---|
| `index.html` | 123 | All markup: loader, header, 5 story chapters, light page sections, reveal. Importmap. |
| `css/style.css` | 167 | All styles and design tokens. No preprocessor. |
| `js/main.js` | 286 | Entry module. Renders sections from data, boot and loader, scroll loop, chapters, sound wiring, film cards, trophy. |
| `js/world.js` | 685 | The WebGL world (three.js). Loaded dynamically by `main.js`. |
| `js/audio.js` | 84 | `Sound` class: Web Audio playback of recorded files in `assets/sfx/`. |
| `js/data.js` | 43 | Content arrays: services, films, wins, shows, clients, founding date. |
| `assets/sfx/` | 15 files | `.mp3` one-shots and two ambient loops. |
| `assets/films/` | 8 files | `.jpg` stills, one per film, named by YouTube id. |
| `assets/brands/` | 54 files + `prompts.json` | `.webp` client tiles, named by slug (see [Clients](#clients-and-the-slug-rule)). |
| `assets/mark.svg` | 1 | Favicon. |
| `fonts/` | | `GLF-Amara-VF.ttf` (+ `OFL.txt`); `Fabric-Grotesk-Variable-VF.ttf` if licensed. |

Line counts are from `wc -l`.

## Stack

There is no build step, no bundler and no `package.json`. The browser loads ES modules directly.

```html
<script type="importmap">
{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/",
  "lenis": "https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.mjs"
} }
</script>
```
(`index.html:15-21`)

- **three 0.170.0** and **Lenis 1.1.18**, both from `cdn.jsdelivr.net`. Without network, `world.js` fails to import and the page uses the no-WebGL fallback. Lenis falls back to native scrolling.
- **Fonts**:
  - GLF Amara is preloaded (`index.html:12`).
  - Hanken Grotesk comes from Google Fonts (`index.html:13`) as the fallback for Fabric Grotesk.
  - Both `@font-face` rules are at `css/style.css:5-6`.
- **Serve over HTTP**, not `file://`. Modules and `fetch()` of the sound files need it.

## Module graph

```text
index.html
 ├─ css/style.css
 ├─ <script type="importmap">   three@0.170.0, three/addons/, lenis@1.1.18  (cdn.jsdelivr.net)
 └─ <script type="module" src="js/main.js">
      ├─ import { Sound }            from './audio.js'   ──> fetch assets/sfx/*.mp3 (on first start())
      ├─ import { SERVICES, FILMS,
      │          WINS, SHOWS,
      │          CLIENTS, FOUNDED }  from './data.js'
      ├─ import('lenis')             dynamic, optional (skipped under reduced motion)
      └─ import('./world.js')        dynamic, skipped with ?nogl
            ├─ three
            └─ three/addons/  Reflector, MeshSurfaceSampler, BufferGeometryUtils,
                              EffectComposer, RenderPass, UnrealBloomPass, ShaderPass
```

`main.js` is the only file that touches the DOM. `world.js` and `audio.js` know nothing about the page. They expose small APIs that `main.js` calls.

## Page structure

| Element | Markup | Styles | Notes |
|---|---|---|---|
| Loader | `index.html:35-44` | `css/style.css:36` on | Fixed, `z-index: 100` |
| World canvas | `#world`, `index.html:46` | `css/style.css:51` | Fixed, full screen, behind everything |
| Fallback | `.world-fallback`, `index.html:47` | `css/style.css:52-56` | CSS gradient, shown only with `body.no-webgl` |
| Header | `#header`, `index.html:49-57` | `css/style.css:59` on | Fixed. White over the world, ink (`.is-ink`) over the light page. |
| Story | `#story`, `index.html:60-69` | `css/style.css:74` on | `600vh` tall, with a `100vh` sticky inner (`.story__sticky`) holding 5 `.chapter` articles |
| Light page | `.page`, `index.html:71-114` | `css/style.css:96` on | `z-index: 2`, solid `--bg`, covers the world canvas |
| About | `#about` | `.what` | Paragraph, `#services`, `#clock` |
| Work | `#work` | `.cards`, `.c1`–`.c8` | 8 film cards on a 12-column grid |
| Awards | `#awards` | `.awards` | `#trophy` canvas, `#awardCount`, `#wins`, `#shows` |
| Clients | `#clients` | `.brands` | 54 tiles |
| Contact | `footer#contact` | `.footer` | Mail button, copy buttons, phones, address, socials |
| Reveal | `#reveal`, `index.html:116-118` | `css/style.css:148` | `100vh`, transparent, `z-index: 1`, so the fixed world shows through |

There is one breakpoint, `@media (max-width:900px)` (`css/style.css:153`). `world.js` uses the same 900 px to pick its mobile quality tier.

## Boot sequence

![Loader](screenshots/01-loader.jpg)

1. `body` starts with `is-loading`, which sets `overflow: hidden` (`css/style.css:19`). The loader covers the screen.
2. `main.js` runs (module scripts are deferred). Synchronously it splits every `.chapter h1, .chapter h2` into per-letter `<span class="ch" style="--i:N">` inside per-word `<span class="w">` (`js/main.js:16-20`), splits `.what__para` into per-word `<span class="fw">` (`:21-22`), renders the lists from `data.js` (`:24-33`), and starts the clock and the frame loop.
3. **Percentage loop** (`js/main.js:36-45`). `pctShown` eases 8% per frame toward `pctTarget` and prints as three digits (`000`–`100`). `#loaderFill` scales with it. The target moves in steps:

   | Target | When |
   |---|---|
   | 8 | Start |
   | 35 | `document.fonts.ready` resolves |
   | 60 | `world.js` (and three.js) has been imported |
   | 100 | World built, Lenis loaded or failed, and fonts ready |

4. **Async boot** (`js/main.js:47-66`):
   1. Start `import('lenis')` in parallel.
   2. Unless `?nogl` is set, `await import('./world.js')`, then `new W.World($('#world'))`, one `world.render()`, and `makeTrophy(W)`.
   3. Any error goes to the fallback (see [No-WebGL fallback](#no-webgl-fallback)).
   4. If Lenis loaded and reduced motion is off, `new L({ lerp: 0.085, wheelMultiplier: 0.9 })`, then `lenis.stop()` until the user enters.
5. **At 100%**, `?skip` calls `enter(false)` straight away. Otherwise the loader gets `.is-ready`, which shows **"Enter with sound"** (`#enterAudio`) and **"or without"** (`#enterSilent`).
6. **`enter(withAudio)`** (`js/main.js:68-77`) runs once. It starts audio and plays `enter` if `withAudio` is true, sets the toggle's `aria-pressed`, fades the loader (`.is-gone`, 1.2 s), removes `is-loading`, calls `lenis.start()`, and calls `setChapter(0)` after 450 ms.

### URL flags

Both are read from `location.search` in `js/main.js:10`.

| Flag | Code | Effect |
|---|---|---|
| `?skip` | `js/main.js:43` | Skips the enter buttons and enters without sound once loading reaches 100. |
| `?nogl` | `js/main.js:51` | Throws before importing `world.js`, so the page uses the no-WebGL fallback. |

## Scroll model

### Lenis

Lenis smooths wheel and touch scrolling. It is driven from the same `requestAnimationFrame` loop as everything else (`lenis?.raf(time)`, `js/main.js:235`). It is not created when `prefers-reduced-motion: reduce` is set, or when the import fails. In both cases the page uses native scroll. `html.lenis` gets `height: auto` (`css/style.css:17`).

### Story progress `p`

The frame loop (`js/main.js:233-285`) measures the story section every frame:

```js
const sr = story.getBoundingClientRect(), rr = reveal.getBoundingClientRect();
const p = clamp(-sr.top / (sr.height - vh)) * 5;
const inStory = sr.bottom > 0, inReveal = rr.top < vh;
if (entered) setChapter(inStory && p < 4.62 ? Math.min(4, Math.floor(p)) : -1);
```
(`js/main.js:240-243`)

`#story` is `600vh` and its sticky child is `100vh`, so there is `500vh` of scroll. That maps to `p = 0..5`, one chapter per viewport height.

| `p` | Chapter shown | 3D |
|---|---|---|
| `0 – 1` | 1 "We craft inspiring stories…" | Crystal |
| `1 – 2` | 2 "We understand where you stand" | Cube |
| `2 – 3` | 3 "One part tenacity, one part coffee" | Heart |
| `3 – 4` | 4 "Every detail, with importance" | Sphere |
| `4 – 4.62` | 5 "Let's make a whole lot of noise" | Torus, then burst from 4.55 |
| `4.62 – 5` | none (`-1`) | Burst, fade to page colour (4.68–4.98) |

The frame loop also does the following each frame:

- Passes `p` to `world.setProgress(p)`.
- Passes the mode to `world.setMode(inStory ? 'story' : 'reveal')`.
- Computes `vel`, the smoothed scroll delta (`vel += (scrollY - lastY - vel) * 0.2`). It drives wind (`setGust`), lens aberration (`render(vel)`), ambient wind volume and the film-card tilt.
- Toggles `.is-scrolled` on `#story` once `p > 0.04`, which hides the "Scroll" hint.
- Sets `.is-ink` on the header unless the header is over the story or the reveal (`js/main.js:247`).
- Hides the world canvas (`visibility: hidden`) and skips `world.render()` whenever neither section is on screen (`:249-255`).
- Returns early while in the story (`if (inStory) return;`, `:257`), so the light-page effects below run only after the story.

### Chapter switching

`setChapter(i)` (`js/main.js:110-122`) adds `.is-in` to chapter `i` and swaps any other `.is-in` chapter to `.is-out`, removing it after 900 ms.

The CSS does the animation (`css/style.css:85-90`):

- **In.** Each `.ch` letter goes from blurred, skewed and lowered to sharp. Letters are staggered `18ms × --i`.
- **Out.** Letters smear sideways with a cyan/magenta `text-shadow` split, staggered `6ms × --i`.

After the first chapter, every change also calls `sound.whoosh(forward)` and `world.pulse()`.

`-1` means both "not started" and "past the story". As a result, scrolling back up from the light page into chapter 5 plays no whoosh and no lens pulse.

## Content from `data.js`

All lists are built with template strings into `innerHTML` (`js/main.js:24-33`). The data is static and trusted, so nothing is escaped. Add escaping if the data ever comes from a CMS or user input.

| Data | Target | Markup per item |
|---|---|---|
| `SERVICES` `[name, what]` ×5 | `#services` | `<li><b>0N</b><span class="svc">name</span><span class="sub">what</span></li>` |
| `FILMS` `[youtubeId, title]` ×8 | `#cards` | `<a class="card cN" data-id href="https://www.youtube.com/watch?v=ID" target="_blank">` with a `<canvas>` and title |
| `WINS` `[what, show, year]` ×7 | `#wins` | `<li><span>what</span><i>show</i><b>year</b></li>` |
| `SHOWS` ×6 | `#shows` | One line: `Also · IMA South · Foxglove · …` |
| `CLIENTS` ×54 | `#brands` | `<li><img src="assets/brands/SLUG.webp" loading="lazy" width="400" height="500" alt=""><span>name</span></li>` |
| `FOUNDED` | `#clock` | See [Clock](#clock) |

The card layout classes `.c1`–`.c8` (`css/style.css:117-120`) place each card on the grid. A ninth film needs a `.c9` rule.

### Clients and the slug rule

```js
const slug = (n) => n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
```
(`js/main.js:31`)

The rule: lowercase, decompose accents, turn every run of other characters into one `-`, and trim dashes at the ends. Examples:

- `Saint-Gobain` → `saint-gobain`
- `Woodward’s` → `woodward-s` (the curly apostrophe is not a letter)
- `The Indian Express` → `the-indian-express`

All 54 names in `CLIENTS` have a matching file in `assets/brands/`, with no extra files. The section heading "54 brands" is hard-coded in `index.html:93`, so update it by hand when the list changes.

### Film cards

Each card loads `assets/films/{id}.jpg` into an `Image` and draws it, cover-fitted, on its own `<canvas>` (`js/main.js:141-188`).

- **Glitch.** Level `g` eases 9% per frame toward a target `gT`, redrawing at most every 55 ms. The look is pixelated slices with random x-offsets, a `screen` colour ghost and `overlay` bars in five DIM colours. Cards glitch in from 1 on first sight (`IntersectionObserver`, threshold 0.15); hover sets `gT` to 0.5 for 240 ms.
- **Tilt.** Visible cards tilt with scroll speed (`rotateX(-v * .18deg)`).

Under reduced motion the glitch and tilt are off. Clicking a card opens the film on YouTube in a new tab.

## Light-page effects

These run only when the story is off screen (`js/main.js:259-283`).

- **Paragraph.** `.fw` words in `.what__para` turn on in order as the paragraph scrolls through the viewport.
- **Services.** The `#services li` nearest the viewport's vertical centre gets `.is-on` (full opacity).
- **Award count.** When `#awards` reaches 70% of the viewport height, `#awardCount` counts from 0 to **150** over 2 s, easing out (cubic). It runs once. The 150 is hard-coded at `js/main.js:281`.
- **Trophy.** While `#awards` is on screen, the trophy renders each frame. Its turn follows the section position (`-ar.top * .002`).

![Awards](screenshots/10-awards.jpg)

### Trophy

`makeTrophy(W)` (`js/main.js:192-226`) lives in `main.js`, not `world.js`.

It creates a **second** `WebGLRenderer` on `#trophy` (antialias, alpha) and reuses `W.crystalGeometry()` and `W.THREE`. Faces are coloured from a 9-colour palette by height (purple top, amber bottom) with some randomness, with white edges (`EdgesGeometry`) and hemisphere, key and rim lights. Dragging turns it with inertia (`dragV *= 0.94`).

## Clock

`clock()` (`js/main.js:125-132`) runs every second. It writes `Yy MMm DDd HH:MM:SS` into `#clock`, after the label "In existence for".

- `Y`, `M` and `D` are the years, months and days since `FOUNDED` (`2012-05-08T00:00:00+05:30`, `js/data.js:43`), with month and day borrowing.
- `HH:MM:SS` is the **current local time of day**, not time elapsed since founding. Because the founding moment is midnight IST, the two are the same for a reader in IST. They differ in other time zones.
- The y/m/d maths uses local date fields, so near midnight it can be a day off for readers outside IST.

## Copy-to-clipboard

`.copy` buttons (`index.html:103-104`) hold the text in `data-copy`. On click (`js/main.js:134-137`) they call `navigator.clipboard?.writeText(...)`, ignore any failure, and add `.is-copied` for 1400 ms. The CSS shows a "Copied" label through `::after` (`css/style.css:144-145`). The label appears even if the clipboard write failed, for example on a non-secure origin.

## In-page links and the reveal

Every `a[href^="#"]` click is intercepted (`js/main.js:97-105`):

| Target | With Lenis | Without Lenis |
|---|---|---|
| `#top` | `lenis.scrollTo(0)`, 3 s | `scrollIntoView({ behavior: 'smooth' })` |
| Other anchors | `lenis.scrollTo(target)`, 2.2 s | `scrollIntoView({ behavior: 'smooth' })` |

With Lenis, the easing is `1 - (1 - t)^4`.

The **reveal** section comes after the footer. When its top enters the viewport (`rr.top < vh`), the world is shown again in `'reveal'` mode: the camera flies to the `REVEAL` stop over the meadow, and the sculpture re-forms as the crystal. Its only content is the **"Inspire me again"** pill, an `href="#top"` link, which scrolls back to the start over 3 s. On the way up, the story replays from chapter 5 backwards.

![Reveal](screenshots/14-reveal-meadow.jpg)

## Audio wiring

Sound is off until the user picks "Enter with sound" or presses the header toggle. The `AudioContext` is created on the first `sound.start()`, which always happens inside a click. All 15 files are then fetched and decoded.

### `Sound` API (`js/audio.js`)

| Member | What it does |
|---|---|
| `start()` / `stop()` | Master gain to 1 (time constant 0.4 s) or 0 (0.15 s). `start()` builds the graph on first call. |
| `loaded` | Promise that resolves when all files are decoded. Starts the two ambient loops. |
| `play(name, volume = 0.5, delay = 0)` | One-shot with ±5% pitch and 0.88–1.04× level drift. Silent if sound is off. |
| `press()` | `press` at `0.45 × 0.75^streak`. The streak grows (up to 4) when presses come within 180 ms. |
| `whoosh(forward)` | Forward: `whoosh-1/2/3` (never the same twice in a row) at 0.5, plus `shimmer` at 0.22 after 0.18 s. Back: `whoosh-back` at 0.5. |
| `update(m, v)` | Ambient mix. Wind gain `(0.12 + 0.3·min(1, v)) × (0.35 + 0.65·m)`, chimes `0.16·m`. |
| `on` | Current state |

One-shots go through an `fx` gain of 0.55. Ambient loops go straight to the master. Both loops start at a random offset.

### Which sound plays when

| Interaction | Code | Sound(s) | Volume |
|---|---|---|---|
| "Enter with sound" | `js/main.js:71` | `enter` | 0.6 |
| Header toggle on | `js/main.js:84` | `toggle-on` | 0.5 |
| Header toggle off | `js/main.js:85` | `toggle-off`, then `stop()` after 200 ms | 0.5 |
| Pointer down on any `a` or `button` (not the toggle, not in the loader) | `js/main.js:89-92` | `press` | 0.45, quieter in fast streaks |
| The next pointer up, anywhere | `js/main.js:93` | `film` if the pressed element is a `.card`, otherwise `release` | 0.4 |
| Chapter change forward (including leaving the story downward) | `js/main.js:121` | `whoosh-1/2/3` + `shimmer` | 0.5 / 0.22 |
| Chapter change backward | `js/main.js:121` | `whoosh-back` | 0.5 |
| `p` passes 4.5 (re-armed below 4.3) | `js/main.js:244-245` | `burst` + `shimmer-long` (0.25 s later) | 0.7 / 0.35 |
| Every frame | `js/main.js:256` | Ambient `bed-wind` and `bed-chimes` | `m = 1` while the story or reveal is on screen, else 0; `v = abs(vel)/50` |

Keyboard activation (Enter or Space on a focused button) does not trigger the press and release pair, because those listen to pointer events only.

## No-WebGL fallback

Triggers: `?nogl`; a failed `import('./world.js')` (for example, the CDN is unreachable); or a throw from `new World()` (no WebGL context) or `makeTrophy()`.

The `catch` (`js/main.js:57-61`) logs `[world] no WebGL, using the flat background:`, sets `world = null` and adds `body.no-webgl`. That hides `#world` and `#trophy`, shows the fixed `.world-fallback` gradient, and makes `.awards` a single column (`css/style.css:53-56`).

Chapters, text animations, sounds and the rest of the page work as normal. The code calls `world?.…` everywhere it touches the world.

If `new World()` succeeds but `makeTrophy()` throws, the page also falls back. The already-created world renderer is then left unused.

## Reduced motion

`prefers-reduced-motion: reduce` turns off Lenis, forces the film glitch to 0 and skips the card tilt (`js/main.js:156`, `:272`). CSS removes animations and shortens transitions to 0.01 ms (`css/style.css:167`). The WebGL world does not check it.

## Where do I change X

| I want to change… | Where |
|---|---|
| Chapter headlines | `index.html:62-66` |
| The small note above chapter 1 | `.chapter__note`, `index.html:62` |
| Number of chapters | Several files; see "Add a sixth sculpture shape" in [WEBGL-WORLD.md](WEBGL-WORLD.md#15-how-to-change-things) |
| Scroll length per chapter | `.story{height:600vh}`, `css/style.css:74` (keep `(height − 100vh) / 5` per chapter) |
| When chapter 5 text leaves | `p < 4.62`, `js/main.js:243` |
| Chapter text animation | `.ch`, `.chapter.is-in .ch`, `.chapter.is-out .ch`, `css/style.css:85-90` |
| The About paragraph | `index.html:73` |
| Services | `SERVICES`, `js/data.js:2-8` |
| Films | `FILMS`, `js/data.js:11-20`; still in `assets/films/{id}.jpg`; layout `.c1`–`.c8`, `css/style.css:117-120` |
| Film glitch look | `draw()`, `js/main.js:154-181` |
| Award titles | `WINS`, `js/data.js:23-31` |
| "Also …" award shows | `SHOWS`, `js/data.js:32` |
| Award count (150) | `js/main.js:281`; also the meta description, `index.html:9` |
| Trophy look or lighting | `makeTrophy`, `js/main.js:192-226` |
| Clients | `CLIENTS`, `js/data.js:34-41`, plus `assets/brands/{slug}.webp`, plus "54 brands" in `index.html:93` |
| Founding date | `FOUNDED`, `js/data.js:43` |
| Clock format | `clock()`, `js/main.js:125-131` |
| Contact details, socials | `index.html:98-111` |
| Footer credits line | `index.html:112` |
| Loader text and buttons | `index.html:35-44`; styles from `css/style.css:36` |
| Colours, spacing, type scale | `:root` tokens, `css/style.css:8-16` |
| Fonts | `@font-face`, `css/style.css:5-6`; preload and Google Fonts link, `index.html:12-13` |
| Pill button style | `.pill`, `css/style.css:30` |
| Mobile layout | `@media (max-width:900px)`, `css/style.css:153-166` |
| Smooth-scroll feel | `new L({ lerp: 0.085, wheelMultiplier: 0.9 })`, `js/main.js:63` |
| Anchor scroll speed and easing | `js/main.js:97-104` |
| Header colour switch | `js/main.js:247`; `.header.is-ink`, `css/style.css:60` |
| Which sound plays on an event | `js/main.js` (see the table above) |
| Sound files or ambient mix | `FILES` and `update()`, `js/audio.js:4-5`, `:78-83` |
| No-WebGL look | `.world-fallback`, `css/style.css:52` |
| three.js or Lenis version | importmap, `index.html:15-21` |
| Anything in the 3D scene | `js/world.js`; see [WEBGL-WORLD.md](WEBGL-WORLD.md) |

## Known gaps

- **Chapter count is duplicated.** The five-chapter structure is in literal numbers across `index.html`, `css/style.css`, `main.js` and `world.js`. Nothing derives it from the number of `.chapter` elements.
- **Hard-coded counts.** "54 brands" and the count-up target 150 do not read from `data.js`.
- **Screen readers.** Chapter headlines are split into one `<span>` per letter. Some screen readers may read them letter by letter. Nothing adds an `aria-label` with the full text.
- **The frame loop never stops.** It reads layout (`getBoundingClientRect`) on every frame, even when nothing is moving.
