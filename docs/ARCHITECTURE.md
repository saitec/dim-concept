# Architecture

How the page is put together: which file does what, how it boots, how scroll drives the story, and where to make common changes. For the 3D scene itself, see [WEBGL-WORLD.md](WEBGL-WORLD.md).

## File map

| File | Lines | Role |
|---|---|---|
| `index.html` | 133 | All markup: loader, header, 5 story chapters, light page sections, reveal, dream overlay. Importmap. |
| `css/style.css` | 231 | All styles and design tokens. No preprocessor. |
| `js/main.js` | 314 | Entry module. Renders sections from data, draws the laurels, boot and loader, scroll loop, chapters, sound wiring, carousels, ShopOS frame, dream mode, mobile menu. |
| `js/world.js` | 710 | The WebGL world (three.js). Loaded dynamically by `main.js`. |
| `js/carousel.js` | 466 | `mountCarousel()`: the liquid-glass WebGL carousel used for films and brands. Loaded dynamically by `main.js`. |
| `js/audio.js` | 75 | `Sound` class: Web Audio playback of recorded files in `assets/sfx/`. |
| `js/data.js` | 53 | Content: services, films, wins, shows, `AWARDS_TOTAL`, `SHOPOS`, clients, founding date. |
| `shopos/` | `index.html` 138, `app.js` 545, `shaders.js` 534 | The ShopOS presence shader study. The page shows it in an iframe as `shopos/index.html?embed#embed`. Also `wordmark.svg` and `fonts/` (Geist). |
| `assets/sfx/` | 9 files | `.mp3` one-shots and two ambient loops. |
| `assets/films/` | 8 files | `.webp` stills, 1280 x 720, one per film, named by YouTube id. Each is a real frame from the film. |
| `assets/brands/` | 54 files + `prompts.json` | `.webp` client tiles, named by slug (see [Clients](#clients-and-the-slug-rule)). |
| `assets/mark.svg` | 1 | Favicon, and the crystal mark as `<g id="crystal">`, which the loader and wordmark show with `<use href="assets/mark.svg#crystal">`. |
| `fonts/` | | `GLF-Amara-VF.ttf` (+ `OFL.txt`); `Fabric-Grotesk-Variable-VF.ttf` if licensed. |

Line counts are from `wc -l`.

## Stack

There is no build step, no bundler and no `package.json`. The browser loads ES modules directly.

```html
<script type="importmap">
{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/",
  "lenis": "https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.mjs",
  "gsap": "https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm"
} }
</script>
```
(`index.html:15-22`)

- **three 0.170.0**, **Lenis 1.1.18** and **GSAP 3.12.5**, all from `cdn.jsdelivr.net`. Without network, `world.js` fails to import and the page uses the no-WebGL fallback; the carousels then fall back to plain sideways scrollers. Lenis falls back to native scrolling. GSAP is used only by `carousel.js`.
- **Fonts**:
  - GLF Amara is preloaded (`index.html:12`).
  - Hanken Grotesk comes from Google Fonts (`index.html:13`) as the fallback for Fabric Grotesk.
  - Both `@font-face` rules are at `css/style.css:5-6`.
- **Serve over HTTP**, not `file://`. Modules, `fetch()` of the sound files and the same-origin messages to the ShopOS frame need it.

## Module graph

```text
index.html
 ├─ css/style.css
 ├─ <script type="importmap">   three@0.170.0, three/addons/, lenis@1.1.18, gsap@3.12.5  (cdn.jsdelivr.net)
 ├─ <script type="module" src="js/main.js">
 │    ├─ import { Sound }            from './audio.js'   ──> fetch assets/sfx/*.mp3 (on first start())
 │    ├─ import { SERVICES, FILMS,
 │    │          WINS, SHOWS,
 │    │          CLIENTS, FOUNDED,
 │    │          AWARDS_TOTAL, SHOPOS } from './data.js'
 │    ├─ import('lenis')             dynamic, optional (not used under reduced motion)
 │    ├─ import('./world.js')        dynamic, skipped with ?nogl
 │    │     ├─ three
 │    │     └─ three/addons/  Reflector, MeshSurfaceSampler, BufferGeometryUtils,
 │    │                       EffectComposer, RenderPass, UnrealBloomPass, ShaderPass
 │    └─ import('./carousel.js')     dynamic, only when the world was built
 │          ├─ three
 │          └─ gsap
 └─ <iframe id="presence">  shopos/index.html?embed  (set by main.js near the ShopOS section)
       ├─ shopos/shaders.js
       └─ shopos/app.js
```

`main.js` owns the page. `carousel.js` only builds markup inside the element it is given. `world.js` and `audio.js` know nothing about the page. They expose small APIs that `main.js` calls. The ShopOS study is a separate document; `main.js` talks to it only through `postMessage`.

## Page structure

| Element | Markup | Styles | Notes |
|---|---|---|---|
| Loader | `index.html:31-38` | `css/style.css:43-53` | Fixed, `z-index: 100` |
| World canvas | `#world`, `index.html:40` | `css/style.css:56` | Fixed, full screen, behind everything |
| Fallback | `.world-fallback`, `index.html:41` | `css/style.css:57-60` | CSS gradient, shown only with `body.no-webgl` |
| Header | `#header`, `index.html:43-53` | `css/style.css:63-83` | Fixed. Wordmark, nav, dream button, sound toggle, menu button (phones). White over the world and over `[data-dark]` sections, ink (`.is-ink`) elsewhere. |
| Story | `#story`, `index.html:56-65` | `css/style.css:86-105` | `600vh` tall, with a `100vh` sticky inner (`.story__sticky`) holding 5 `.chapter` articles |
| Light page | `.page`, `index.html:67-119` | `css/style.css:108-109` on | `z-index: 2`, solid `--bg`, covers the world canvas |
| About | `#about`, `index.html:68-72` | `.what` | Paragraph, `#services`, `#clock` with "(India time)" |
| Work | `#work`, `index.html:74-78`, `data-dark` | `.work`, `.carousel`, `.lgc` | Films carousel `#films` on `#120818` |
| Awards | `#awards`, `index.html:80-84` | `.awards`, `.laurels` | `#awardCount`, seven laurels in `#laurels`, `#shows` |
| ShopOS | `#studio`, `index.html:86-95`, `data-dark` | `.studio` | `#presence` iframe, ShopOS wordmark, `#shoposLine`, `#shoposSisters`, `#shoposLink` |
| Clients | `#clients`, `index.html:97-101` | `.clients` | "We work with the biggest brands in the world", brands carousel `#brands`, `#brandCount` note |
| Contact | `footer#contact`, `index.html:103-118` | `.footer` | Mail button, copy buttons, phones, address, socials, credits bar |
| Reveal | `#reveal`, `index.html:121-123` | `css/style.css:205-206` | `100vh`, transparent, `z-index: 1`, so the fixed world shows through |
| Dream overlay | `#dream`, `index.html:126-129` | `css/style.css:185-191` | Fixed, `z-index: 30`. Caption and "Wake up" button; visible only with `body.is-dreaming` |

There is one breakpoint, `@media (max-width:900px)` (`css/style.css:210-230`). `world.js` uses the same 900 px: `matchMedia('(max-width: 900px)')` picks its quality tier at load, and `resize()` sets `this.mobile = w <= 900` for camera framing and reflection size.

## Boot sequence

1. `body` starts with `is-loading`, which sets `overflow: hidden` (`css/style.css:19`). The loader covers the screen.
2. `main.js` runs (module scripts are deferred). Synchronously it:
   - splits every `.chapter h1, .chapter h2` into per-letter `<span class="ch" style="--i:N">` inside per-word `<span class="w" aria-hidden="true">`, and puts the full line on the heading as `aria-label` (`js/main.js:17-23`);
   - splits `.what__para` into per-word `<span class="fw">` (`:24-25`);
   - renders services, shows, the brand count and the ShopOS text from `data.js` (`:27-33`);
   - draws the seven laurels and adds the `#gold` gradient to the top of `body` (`:35-54`);
   - starts the clock, the frame loop and the section observers.
3. **Percentage loop** (`js/main.js:57-67`). `pctShown` eases 8% per frame toward `pctTarget` and prints as three digits (`000`–`100`) in `#loaderPct`, which is `aria-hidden`. `#loaderFill` scales with it. Screen readers get `#loaderStatus` (`role="status"`, `.sr-only`), which reads "Loading" and changes to "Loaded" at 100. The target moves in steps:

   | Target | When |
   |---|---|
   | 8 | Start |
   | 35 | `document.fonts.ready` resolves |
   | 60 | `world.js` (and three.js) has been imported |
   | 100 | World built or failed, Lenis loaded or failed, and fonts ready |

4. **Async boot** (`js/main.js:69-90`):
   1. Start `import('lenis')` in parallel.
   2. Unless `?nogl` is set, `await import('./world.js')`, then `new W.World($('#world'))`, set `world.onLost`, and one `world.render()`. With `?debug`, `world` and `sound` are put on `window`.
   3. Any error goes to the fallback (see [No-WebGL fallback](#no-webgl-fallback)).
   4. If Lenis loaded and reduced motion is off, `new L({ lerp: 0.085, wheelMultiplier: 0.9 })`, then `lenis.stop()` until the user enters.
   5. Wait for fonts, set the target to 100, and call `mountCarousels()` (not awaited).
5. **At 100%**, `?skip` calls `enter()` straight away. Otherwise the loader gets `.is-ready`, which shows the one **"Enter"** button (`#enter`) and focuses it.
6. **`enter()`** (`js/main.js:93-104`) runs once. It always turns sound on: `sound.start()`, then `enter` at 0.6 once the files are loaded. It sets the toggle's `aria-pressed="true"`, fades the loader (`.is-gone`, 1.2 s), removes `is-loading`, calls `lenis.start()`, and calls `setChapter(0)` after 450 ms. With `?dream` it also starts dream mode 900 ms later.

### URL flags

All are read from `location.search` (`params`, `js/main.js:11`). They combine, for example `?skip&dream`.

| Flag | Code | Effect |
|---|---|---|
| `?skip` | `js/main.js:65` | Enters as soon as loading reaches 100, with no click. Sound is switched on, but without a click the browser keeps the `AudioContext` suspended until the first pointer or key press (see [Audio wiring](#audio-wiring)). |
| `?nogl` | `js/main.js:73` | Throws before importing `world.js`, so the page uses the no-WebGL fallback. |
| `?dream` | `js/main.js:102` | Starts dream mode 900 ms after entering. Does nothing without WebGL. |
| `?debug` | `js/main.js:79` | Exposes `window.world` and `window.sound` for the console. |

## Scroll model

### Lenis

Lenis smooths wheel and touch scrolling. It is driven from the same `requestAnimationFrame` loop as everything else (`lenis?.raf(time)`, `js/main.js:274`). It is not created when `prefers-reduced-motion: reduce` is set, or when the import fails. In both cases the page uses native scroll. `html.lenis` gets `height: auto` (`css/style.css:17`).

### Story progress `p`

The frame loop (`js/main.js:271-318`) measures the story section every frame:

```js
const sr = story.getBoundingClientRect(), rr = reveal.getBoundingClientRect();
const p = clamp(-sr.top / (sr.height - vh)) * 5;
const inStory = sr.bottom > 0, inReveal = rr.top < vh;
if (entered) setChapter(inStory && p < 4.62 ? Math.min(4, Math.floor(p)) : -1);
```
(`js/main.js:290-293`)

`#story` is `600vh` and its sticky child is `100vh`, so there is `500vh` of scroll. That maps to `p = 0..5`, one chapter per viewport height.

| `p` | Chapter shown | 3D |
|---|---|---|
| `0 – 1` | 1 "We craft inspiring stories…" | Crystal |
| `1 – 2` | 2 "We understand where you stand" | Cube |
| `2 – 3` | 3 "One part tenacity, one part coffee" | Heart |
| `3 – 4` | 4 "Every detail, with importance" | Sphere |
| `4 – 4.62` | 5 "Let's make a whole lot of noise" | Torus, then burst from 4.55 |
| `4.62 – 5` | none (`-1`) | Burst, fade to page colour (4.68–4.98) |

While dream mode is on, the frame loop runs its own short branch instead and returns (`js/main.js:277-286`; see [Dream mode](#dream-mode)). Otherwise it does the following each frame:

- Computes `dt` (capped at 0.05 s) and `vel`, the smoothed scroll delta: `vel += (scrollY - lastY - vel) * (1 - 0.8^(dt·60))`, the same smoothing at any frame rate (`:283`). It drives wind (`setGust`), lens aberration (`render(vel)`) and the ambient wind volume.
- Plays the burst sound once when `p` passes 4.5, re-armed below 4.3; skipped under reduced motion (`:289-290`).
- Toggles `.is-scrolled` on `#story` once `p > 0.04`, which hides the "Scroll" hint (`:291`).
- Sets `.is-ink` on the header unless the header is over the story, the reveal, or a `[data-dark]` section (Work, ShopOS) at 40 px from the top (`:292-293`).
- Passes `p` and the mode (`inStory ? 'story' : 'reveal'`) to the world, and renders it. It hides the world canvas (`visibility: hidden`) and skips `world.render()` whenever neither section is on screen (`:295-301`).
- Calls `sound.update()` (`:302`).
- Returns early while in the story (`if (inStory) return;`, `:303`), so the light-page effects below run only after the story.

### Chapter switching

`setChapter(i)` (`js/main.js:156-168`) adds `.is-in` to chapter `i` and swaps any other `.is-in` chapter to `.is-out`, removing it after 900 ms.

The CSS does the animation (`css/style.css:97-101`):

- **In.** Each `.ch` letter goes from blurred, skewed and lowered to sharp. Letters are staggered `18ms × --i`.
- **Out.** Letters smear sideways with a cyan/magenta `text-shadow` split, staggered `6ms × --i`.

Chapter changes are silent. After the first chapter, every change calls `world.pulse()`, a short lens pulse (skipped under reduced motion).

`-1` means "not started", "past the story" and "dreaming". Because `pulse()` only runs when the previous chapter was not `-1`, scrolling back up from the light page into chapter 5 gives no lens pulse.

## Content from `data.js`

Lists are built with template strings into `innerHTML` (`js/main.js:27-54`, `:189-195`). The data is static and trusted, so nothing is escaped. Add escaping if the data ever comes from a CMS or user input. (Carousel titles are set with `textContent`.)

| Data | Target | Markup or use |
|---|---|---|
| `SERVICES` `[name, what]` ×5 | `#services` | `<li><b>0N</b><span class="svc">name</span><span class="sub">what</span></li>` |
| `FILMS` `[youtubeId, title]` ×8 | `#films` carousel | Items `{ src: 'assets/films/ID.webp', title, href: 'https://www.youtube.com/watch?v=ID', aspect: 16/9 }` |
| `WINS` `[what, show, year]` ×7 | `#laurels` | `<li class="laurel" style="--i:N">` + laurel SVG + `<p class="laurel__text">` with `.laurel__show`, `.laurel__what`, `.laurel__yr` |
| `SHOWS` ×6 | `#shows` | One line: `Also from IMA South · Foxglove · …` |
| `AWARDS_TOTAL` (150) | `#awardCount` | Target of the count-up |
| `SHOPOS` `{ line, studios, url }` | `#shoposLine`, `#shoposSisters`, `#shoposLink` | The line; "Alongside Herd Unherd, Content Factory, Crafeed, 4Lunches, KTLG and Sloosh."; the link's `href` |
| `CLIENTS` ×54 | `#brands` carousel, `#brandCount` | Items `{ src: 'assets/brands/SLUG.webp', title, aspect: 4/5 }`; the count is `CLIENTS.length` |
| `FOUNDED` | `#clock` | See [Clock](#clock) |

### Clients and the slug rule

```js
const slug = (n) => n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
```
(`js/main.js:190`)

The rule: lowercase, decompose accents, turn every run of other characters into one `-`, and trim dashes at the ends. Examples:

- `Saint-Gobain` → `saint-gobain`
- `Woodward’s` → `woodward-s` (the curly apostrophe is not a letter)
- `The Indian Express` → `the-indian-express`

All 54 names in `CLIENTS` have a matching file in `assets/brands/`, with no extra files. The count in the note under the carousel is written from `CLIENTS.length`; the `54` in `index.html:100` is only what shows before the script runs.

## Carousels

![Films carousel](screenshots/09-films-carousel.jpg)

Films and brands are two liquid-glass carousels. `js/carousel.js` is ported to plain JS from the "Liquid Glass Carousel" on 21st.dev (@harshjadhavconnect); its header comment lists what was changed for this page.

`mountCarousels()` (`js/main.js:198-210`) runs once loading reaches 100. It imports `carousel.js` only if the world was built, then calls `mountCarousel(el, items, opts)` for each:

| | `#films` | `#brands` |
|---|---|---|
| `panelHeight` | 430 | 470 |
| `background` | `#120818` | `#F8F1F4` |
| `ring` (lens ring colour) | `#ff6fa8` | `#e5245e` |
| `label` (`aria-label`) | "Films" | "Brands we work with" |
| `goLabel` | "Watch the film" | none (no `href`) |

How one carousel works:

- **Rendering.** One `WebGLRenderer` per carousel, with an orthographic camera. Each item is a textured plane; the row is repeated 4 times (`REPEATS`) so it loops endlessly. The row is drawn to a render target, then through a full-screen lens shader (`FRAG`): an oval lens turned 65°, colour split at its rim (16 samples), a white glow, a ring in the `ring` colour that shimmers, a thin rim line and a sideways warp at the edge. The numbers are in `LENS` at the top of the file.
- **Size.** Panel height is the smallest of `panelHeight`, 56% of the carousel height, and 80% of its width divided by the widest aspect (never under 120 px). Pictures shrink up to 25% while the row moves fast.
- **Input.** Sideways wheel and drags move the row; vertical wheel and vertical swipes scroll the page (`touch-action: pan-y`). Flicks keep momentum, and the row snaps to the nearest picture 120 ms after input stops. With the carousel focused, the arrow keys step one picture (from the current target, so quick presses add up), Enter or Space brings the middle picture forward or puts it back, and Escape puts it back.
- **Bringing a picture forward.** Clicking the middle picture scales it to 1.18 and drops the others away in a stagger while the lens effects fade out. Clicking a side picture first slides it to the middle, then brings it forward. While a picture is forward, clicking anywhere or the Close button puts it back. Films then show a "Watch the film" pill (`.lgc__go`) linking to YouTube.

  ![A film brought forward](screenshots/10-film-forward.jpg)

- **Overlay.** Title above (`.lgc__title`), counter below (`.lgc__count`, "01/08"), a "View" label that follows the mouse over a picture (`.lgc__cursor`), the Close button, and an `.sr-only` `aria-live="polite"` line ("Title, 1 of 8"). The root gets `role="region"`, `aria-roledescription="carousel"`, its `aria-label` and `tabindex="0"`.
- **Entry.** The first time a carousel is at least 35% in view, thin slivers rise from below and grow into full pictures (`ENTRY`); then title and counter fade in (`.is-ready`). Skipped under reduced motion.
- **Frame loop.** Each carousel has its own `requestAnimationFrame` loop, which runs only while the carousel is on screen and the tab is visible.
- **Sound hooks.** `onActive` plays `release` at 0.16 when the middle picture changes; `onFocus` plays `film` at 0.45 when a picture comes forward and `release` at 0.3 when it goes back (`js/main.js:205-206`).
- **Reduced motion.** No entry, no ring shimmer, and faster easing (`EASE` 0.28, `SNAP_EASE` 0.22).

**Without WebGL** (no world, `carousel.js` failed to import, or its renderer throws), `flat()` (`js/main.js:193-197`) turns the element into `.is-flat`: a plain sideways scroller of `<figure><img><figcaption>`, with each film picture linked to YouTube. If a carousel's own WebGL context is lost later, it stops drawing and calls `onLost`, and `main.js` rebuilds it with the same `flat()`.

## Light-page effects

These run only when the story is off screen (`js/main.js:310-317`), except the awards and ShopOS observers, which run on their own.

- **Paragraph.** `.fw` words in `.what__para` turn on in order as the paragraph scrolls through the viewport.
- **Services.** The `#services li` nearest the viewport's vertical centre gets `.is-on` (full opacity).

### Awards

![Awards](screenshots/11-awards-laurels.jpg)

`laurel()` (`js/main.js:36-49`) draws one gold laurel as an SVG string, used for all seven wins: a 200 x 200 viewBox, an arc branch (radius 84, from 118° to 246°) with 12 pairs of leaves, mirrored for the other side. Every leaf is its own `<path class="leaf" style="--l:N">` so it can grow in. The fill is the `#gold` gradient (`#F6D98B` → `#D9A441` → `#A87420`), added to the top of `body` at `:53-54`.

When 20% of `#laurels` is on screen (`:210-218`), it gets `.is-in` once. The CSS then raises each laurel in turn (110 ms apart) and grows its leaves from their base (34 ms apart). At the same time `#awardCount` counts from 0 to `AWARDS_TOTAL` (150) over 2 s, easing out (cubic). Under reduced motion it shows 150 at once.

### ShopOS

![ShopOS](screenshots/12-shopos-studio.jpg)

"Digitally Inspired is a ShopOS studio." The section (`#studio`, `data-dark`) shows the ShopOS presence shader study in an iframe (`#presence`), with the ShopOS wordmark, the line and sister studios from `SHOPOS`, and a "Meet ShopOS" link.

The frame is `tabindex="-1"`, `aria-hidden` and `pointer-events: none`. On desktop it fills the right 62% of the section with a fade on its left edge; under 900 px it sits full width at the top (66svh) with a fade at its bottom.

An `IntersectionObserver` on the section (`js/main.js:225-235`, `rootMargin: '50% 0px'`):

- sets `src` to `shopos/index.html?embed#embed` the first time the section comes within half a viewport, so the study loads lazily; on `load` the frame fades in (`.is-on`, 1.6 s);
- sends `{ paused: true }` when the section moves out of that zone and `{ paused: false }` when it comes back;
- sends `{ surge: true }` when more than half the section is in that zone.

Messages go through `postMessage(…, location.origin)`. Embed mode turns on with `?embed` or `#embed`. The hash is there because the Claude artifact host drops query strings, so the frame loaded as the full study page until the hash was added. In `shopos/app.js`, embed mode hides the header, dock, hint, dialog and no-WebGL note (CSS `[data-embed]`), skips `localStorage`, starts in a fixed look (state `musing`, mood `dawn`, heat mark, no fill, silk or edge glow), and steps through `musing, thinking, answer, musing, listening` every 5.2 s unless paused. It ignores messages from other origins. `paused` stops and restarts its frame loop; `surge` restarts the halo surge and switches to `answer`.

## Dream mode

![Dream mode](screenshots/16-dream-mode.jpg)

The header button `#dreamBtn` (or `?dream`) hands the camera to the world and hides everything else. Escape, the "Wake up" button (`#wake`) or the dream button again end it. The button is hidden without WebGL (`.no-webgl .dream-btn`).

`setDream(on)` (`js/main.js:240-262`) does nothing if the state is unchanged or there is no world. Turning on:

- adds `body.is-dreaming`, sets `aria-pressed` on the button and `aria-hidden="false"` on `#dream`, calls `world.setDream(true)`;
- closes the mobile menu, remembers `scrollY`, stops Lenis and jumps to the top, hides the chapters (`setChapter(-1)`), focuses "Wake up";
- after 4 s adds `.dream-settled`, which fades the caption.

Turning off removes the classes, restarts Lenis and jumps back to the remembered scroll position.

While dreaming, the frame loop (`:272-281`) advances `dreamT` and sets `world.setProgress(2 - 2·cos(2π·dreamT/90))`, so the camera drifts from the crystal to the ring and back every 90 s (`DREAM_LOOP`). It starts at the point of that loop that matches where the camera already is. It also sets a steady gust of 0.25 and calls `sound.update(1, 0, 1)`.

In `world.js`, `dreamK` eases toward 1 and the world then runs at about half speed, orbits 4.5° a second, drifts in distance and height, centres the sculpture, never bursts or fades, and adds the lens `uDream` wash (rose, lilac and peach tint, lifted shadows, wider vignette). CSS hides the header, chapters, scroll cue and scrim, and stops page scroll (`css/style.css:185-191`).

## Clock

`clock()` (`js/main.js:172-180`) runs every second. It writes `Yy MMm DDd HH:MM:SS` into `#clock`, after "In existence for" and before "(India time)".

Both the date and the time are counted on India time (IST, UTC+05:30) wherever the visitor is: the current moment and `FOUNDED` (`2012-05-08T00:00:00+05:30`, `js/data.js:53`) are both shifted by 5.5 hours and read with UTC fields. Years, months and days borrow from the previous month when needed. `HH:MM:SS` is the time of day in India, which, since the founding moment was midnight IST, is also the hours elapsed.

## Copy-to-clipboard

`.copy` buttons (`index.html:108-109`) hold the text in `data-copy`. On click (`js/main.js:183-187`) they call `navigator.clipboard.writeText(...)`. Only if that succeeds do they add `.is-copied` for 1400 ms, which shows "Copied" through `::after` (`css/style.css:200-202`). If the write fails, or the API is missing (for example on a non-secure origin), the button's text is selected instead so it can be copied by hand.

## In-page links, the menu and the reveal

Every `a[href^="#"]` click is intercepted (`js/main.js:142-150`). It closes the mobile menu, then:

| Target | With Lenis | Without Lenis |
|---|---|---|
| `#top` | `lenis.scrollTo(0)`, 3 s | `scrollIntoView`, smooth (instant under reduced motion) |
| Other anchors | `lenis.scrollTo(target)`, 2.2 s | `scrollIntoView`, smooth (instant under reduced motion) |

With Lenis, the easing is `1 - (1 - t)^4`.

**Mobile menu.** Under 900 px the nav is a full-screen sheet and `#menuBtn` opens it. `setMenu(open)` (`:134-138`) sets `aria-expanded` on the button, `.is-open` on `#nav` and `.menu-open` on the header (which turns it ink). Escape closes it (`:140`), as does any in-page link.

The **reveal** section comes after the footer. When its top enters the viewport (`rr.top < vh`), the world is shown again in `'reveal'` mode: the camera flies to the `REVEAL` stop over the meadow, and the sculpture re-forms as the crystal. Its only content is the **"Inspire me again"** pill, an `href="#top"` link, which scrolls back to the start over 3 s. On the way up, the story replays from chapter 5 backwards.

![Reveal](screenshots/15-reveal-meadow.jpg)

## Audio wiring

Entering always turns sound on, and the header toggle turns it off and on. The `AudioContext` is created on the first `sound.start()`, inside the Enter click (or, with `?skip`, without a click, in which case it stays suspended until the first pointer press or key press, which call `sound.ctx?.resume()`). All 9 files are then fetched and decoded. More detail in [AUDIO.md](AUDIO.md).

### `Sound` API (`js/audio.js`)

| Member | What it does |
|---|---|
| `start()` / `stop()` | Master gain to 1 (time constant 0.4 s) or 0 (0.15 s). `start()` builds the graph on first call. |
| `loaded` | Promise that settles when every file has loaded or failed. Starts the two ambient loops. |
| `play(name, volume = 0.5, delay = 0)` | One-shot with ±5% pitch and 0.88–1.04× level drift. Silent if sound is off. |
| `press()` | `press` at `0.45 × 0.75^streak`. The streak grows (up to 4) when presses come within 180 ms. |
| `update(m, v, dream = 0)` | Ambient mix. Wind gain `(0.12 + 0.3·min(1, v)) × (0.35 + 0.65·m) × (1 − 0.5·dream)`, chimes `0.16·m + 0.22·dream`. |
| `on` | Current state |

One-shots go through an `fx` gain of 0.55. Ambient loops go straight to the master. Both loops start at a random offset. A file that fails to load logs `[sound] could not load assets/sfx/NAME.mp3: …`.

### Which sound plays when

| Interaction | Code | Sound(s) | Volume |
|---|---|---|---|
| "Enter" (or `?skip`) | `js/main.js:96` | `enter` | 0.6 |
| Header toggle on | `js/main.js:109` | `toggle-on` | 0.5 |
| Header toggle off | `js/main.js:110` | `toggle-off`, then `stop()` after 200 ms | 0.5 |
| Pointer down on any `a` or `button` (not the toggle, not in the loader) | `js/main.js:115-121` | `press` | 0.45, quieter in fast streaks |
| The next pointer up, anywhere | `js/main.js:120` | `release` | 0.4 |
| Enter or Space on a focused `a` or `button` (same exceptions, no key repeat) | `js/main.js:123-130` | `press`, then `release` 90 ms later | 0.45 / 0.4 |
| Carousel: the middle picture changes | `js/main.js:205` | `release` | 0.16 |
| Carousel: a picture comes forward / goes back | `js/main.js:206` | `film` / `release` | 0.45 / 0.3 |
| `p` passes 4.5 (re-armed below 4.3), not under reduced motion | `js/main.js:294` | `burst` | 0.7 |
| Every frame | `js/main.js:307` (dream: `:279`) | Ambient `bed-wind` and `bed-chimes` | `m = 1` while the story or reveal is on screen, else 0; `v = abs(vel)/50`; dream passes `(1, 0, 1)` |

Chapter changes play nothing.

## No-WebGL fallback

Triggers: `?nogl`; a failed `import('./world.js')` (for example, the CDN is unreachable); a throw from `new World()` (no WebGL context); or a lost WebGL context later.

The `catch` (`js/main.js:80-84`) logs `[world] no WebGL, using the flat background:`, sets `world = null` and adds `body.no-webgl`. That hides `#world` and the dream button and shows the fixed `.world-fallback` gradient (`css/style.css:57-60`). Because `world` is null, `mountCarousels()` does not load `carousel.js`, and both carousels become plain sideways scrollers.

If the world's context is lost after boot, `world.js` stops rendering and calls `world.onLost` (`js/main.js:77`), which ends dream mode, sets `world = null` and adds `body.no-webgl`.

Chapters, text animations, sounds, laurels and the rest of the page work as normal. The code calls `world?.…` everywhere it touches the world. The ShopOS frame is separate: it needs WebGL 2 for itself, and in `?embed` its own "needs WebGL" note is hidden.

## Reduced motion

`prefers-reduced-motion: reduce`:

- **CSS** removes animations and shortens transitions to 0.01 ms (`css/style.css:231`), so laurels and leaves appear at once.
- **`main.js`** does not create Lenis, skips the burst sound, and shows the award total at once.
- **Carousels** skip the entry, turn off the ring shimmer and ease faster.
- **`world.js`** moves the camera straight to each stop instead of gliding, drops the camera bob, sets the sculpture's shape at once, skips the burst, the bead and halo spin, sway and float, the shard spin, the lens pulse and the colour-split aberration.
- **ShopOS study** runs at 0.3 speed (`shopos/app.js`).

Still moving: the grass, petals, fireflies, water and clouds (shader time keeps running), the pointer's nudge on the camera, the end-of-story fade, and dream mode if the visitor starts it.

## Where do I change X

| I want to change… | Where |
|---|---|
| Chapter headlines | `index.html:58-62` |
| The small note above chapter 1 | `.chapter__note`, `index.html:58` |
| Number of chapters | Several files; see "Add a sixth sculpture shape" in [WEBGL-WORLD.md](WEBGL-WORLD.md#15-how-to-change-things) |
| Scroll length per chapter | `.story{height:600vh}`, `css/style.css:86` (keep `(height − 100vh) / 5` per chapter) |
| When chapter 5 text leaves | `p < 4.62`, `js/main.js:293` |
| Chapter text animation | `.ch`, `.chapter.is-in .ch`, `.chapter.is-out .ch`, `css/style.css:97-101` |
| The About paragraph | `index.html:69` |
| Services | `SERVICES`, `js/data.js:2-8` |
| Films | `FILMS`, `js/data.js:12-21`; still in `assets/films/{id}.webp` |
| Carousel options (size, colours, labels) | `mountCarousels()`, `js/main.js:198-210` |
| Carousel lens look | `LENS`, `js/carousel.js` (top of file); motion in `FOCUS` and `ENTRY` |
| Carousel layout and overlay | `.carousel`, `.lgc…`, `css/style.css:127-150` |
| Award titles | `WINS`, `js/data.js:24-32` |
| "Also from …" award shows | `SHOWS`, `js/data.js:33` |
| Award count (150) | `AWARDS_TOTAL`, `js/data.js:35`; the "150+" in the chapter note and meta description, `index.html:58`, `:9` |
| Laurel drawing | `laurel()` and the `#gold` gradient, `js/main.js:36-54`; styles `css/style.css:156-166` |
| ShopOS text and link | `SHOPOS`, `js/data.js:38-42`; heading `index.html:90` |
| ShopOS frame behaviour | `js/main.js:225-235`; embed mode in `shopos/app.js` (`EMBED`) |
| Clients | `CLIENTS`, `js/data.js:44-51`, plus `assets/brands/{slug}.webp` |
| Founding date | `FOUNDED`, `js/data.js:53` |
| Clock format | `clock()`, `js/main.js:172-180` |
| Contact details, socials | `index.html:103-116` |
| Footer credits line | `index.html:117` |
| Loader text and button | `index.html:31-38`; styles `css/style.css:43-53` |
| Dream mode loop and behaviour | `DREAM_LOOP` and `setDream()`, `js/main.js:238-264`; world side in `World.render()`; overlay `index.html:126-129`, `css/style.css:185-191` |
| Mobile menu | `setMenu()`, `js/main.js:134-141`; `css/style.css:210-219` |
| Colours, spacing, type scale | `:root` tokens, `css/style.css:8-15` |
| Fonts | `@font-face`, `css/style.css:5-6`; preload and Google Fonts link, `index.html:12-13` |
| Pill button style | `.pill`, `css/style.css:32-40` |
| Focus ring | `:focus-visible`, `css/style.css:25` |
| Mobile layout | `@media (max-width:900px)`, `css/style.css:210-230` |
| Smooth-scroll feel | `new L({ lerp: 0.085, wheelMultiplier: 0.9 })`, `js/main.js:86` |
| Anchor scroll speed and easing | `js/main.js:133`, `:141-149` |
| Header colour switch | `js/main.js:297-298`; `.header.is-ink`, `css/style.css:64`; `data-dark` on sections |
| Which sound plays on an event | `js/main.js` (see the table above) |
| Sound files or ambient mix | `FILES` and `update()`, `js/audio.js:5`, `:69-74` |
| No-WebGL look | `.world-fallback`, `css/style.css:57` |
| three.js, Lenis or GSAP version | importmap, `index.html:15-22` |
| Anything in the 3D scene | `js/world.js`; see [WEBGL-WORLD.md](WEBGL-WORLD.md) |

## Known gaps

- **Chapter count is duplicated.** The five-chapter structure is in literal numbers across `index.html`, `css/style.css`, `main.js` and `world.js`. Nothing derives it from the number of `.chapter` elements.
- **"150+" is written twice by hand.** `AWARDS_TOTAL` drives only the count-up; the chapter note and the meta description say "150+" in `index.html`.
- **The frame loop never stops.** It reads layout (`getBoundingClientRect`) on every frame, even when nothing is moving. The carousels' own loops do stop off screen.
