# Design system

The visual rules of the DIM concept site, taken from `css/style.css` and `index.html`.
There is one stylesheet, no preprocessor and no build step. Every token below is a CSS
custom property on `:root` unless marked as hard-coded.

![About and services](screenshots/08-about-services.jpg)

## Tokens

| Property | Value | Used for |
|---|---|---|
| `--bg` | `#F8F1F4` | Page background, loader background, mobile menu sheet. The WebGL lens pass fades to this same colour (`PAGE` in `js/world.js`) so the 3D scene meets the page without a seam; the brands carousel clears to it too (hard-coded in `main.js`). |
| `--ink` | `#24102F` | Body text, solid pill background, loader bar, header on the light page, laurel award titles. |
| `--ink-2` | `rgba(36,16,47,.72)` | Secondary text: sub-lines, clock, footer headings, notes. |
| `--line` | `rgba(36,16,47,.16)` | Hairline rules between services and above the footer. |
| `--accent` | `#C8124F` | The one accent: `em` words in display headings, service numbers, pill hover, link hover, text selection, the focus ring, the "Copied" label. |
| `--serif` | `"Amara",Georgia,serif` | Display type. |
| `--sans` | `"Fabric","Hanken Grotesk",system-ui,sans-serif` | Everything else. |
| `--pad` | `clamp(20px,3.4vw,52px)` | Page side padding, header padding, chapter inset. |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` | The only named easing curve in CSS. |
| `--big` | `clamp(46px,8vw,150px)` | Size of every `h1`, `h2` and `.big` heading (the ShopOS heading is smaller, see Scale). |
| `--display` | `650` | Weight of all display (serif) text. |
| `--text` | `500` | Weight of body text. |
| `--label` | `650` | Weight of labels, nav, buttons, names. |

Three weights, one per kind of text (as the CSS comment says). One exception: the show name
on each laurel (`.laurel__show`) is hard-coded at 750.

## Colour

### Core

| Role | Value | Notes |
|---|---|---|
| Background | `#F8F1F4` (`--bg`) | Warm off-white with a pink cast. |
| Ink | `#24102F` (`--ink`) | Deep violet, used instead of black. |
| Ink, secondary | `--ink` at 72% | |
| Rule | `--ink` at 16% | |
| Accent | `#C8124F` (`--accent`) | One solid crimson. No gradient text or gradient buttons. |
| Text on 3D and dark sections | `#fff` (hard-coded) | Chapter headlines, header over the world and dark sections, scroll cue, films and ShopOS sections. |

### Dark sections

Two sections are dark and carry `data-dark`, which turns the header white over them:

| Section | Background | Accent and text |
|---|---|---|
| Films (`.work`) | `#120818` (also the films carousel's clear colour) | `em` in `#ff6fa8`; hint `rgba(255,255,255,.6)`; lens ring `#ff6fa8` |
| ShopOS (`.studio`) | `#0b0b0c` (the ShopOS night colour) | Line `rgba(255,255,255,.82)`; sister studios `rgba(255,255,255,.55)` |

On the dark films section the accent is the lighter pink `#ff6fa8`, so it holds contrast.

### Hard-coded colours outside the tokens

| Where | Value |
|---|---|
| Story scrim (`.story__sticky::before`, `.reveal::before`) | `rgba(26,6,40,.62)` to `rgba(26,6,40,.28)` at 45% to transparent |
| Chapter headline `text-shadow` | `0 2px 24px rgba(26,6,40,.45)` |
| Dream caption `text-shadow` | `0 1px 18px rgba(26,6,40,.5)` |
| Pill shadow | `0 12px 36px rgba(36,16,47,.35)` |
| `.pill--glass` | `rgba(255,255,255,.12)` fill (`.2` on hover), inset 1px `rgba(255,255,255,.35)` ring, 10px backdrop blur |
| Brands carousel lens ring | `#e5245e` (in `main.js`) |
| "Watch the film" pill (`.lgc__go`) | `#fff` with `#120818` text |
| Laurel gold (SVG gradient `#gold`, in `main.js`) | `#F6D98B` → `#D9A441` → `#A87420` |
| Laurel show and year text | `#8a5a12` |
| No-WebGL fallback | `radial-gradient(60% 50% at 62% 40%,#ffd3ec,transparent 70%)` over `linear-gradient(180deg,#8c78e0,#d9b3e3 55%,#4a1a6c)` |
| Headline exit smear | `rgba(0,255,200,.9)` and `rgba(255,40,210,.9)` text-shadows |
| `<meta name="theme-color">` | `#d9b3e3` (same as the WebGL fog colour `FOG`) |

The no-WebGL fallback is the only gradient fill in CSS. It stands in for the 3D sky. The
laurels' gold is an SVG gradient, used only for the laurels.

### Crystal logo

The mark lives in one file, `assets/mark.svg` (viewBox `0 0 40 48`), as `<g id="crystal">`.
It is the favicon, and the loader and header wordmark show it with
`<use href="assets/mark.svg#crystal">`. Change it there only. Eight triangles, top to bottom:

| Facet | Fill |
|---|---|
| Top right | `#5B2A86` |
| Top left | `#8A3AA6` |
| Upper left | `#C21E6B` |
| Upper right | `#E5245E` |
| Middle left | `#EC4B40` |
| Middle right | `#F26A2E` |
| Bottom left | `#F7941D` |
| Bottom right | `#FDB913` |

Use these colours for the mark and illustrations only (the 3D bead sculpture uses the same
family). They are not UI colours: do not use them for text, buttons or rules.

## Typography

### Typefaces

| Family | CSS name | File | Licence | In the public repo |
|---|---|---|---|---|
| GLF Amara (variable, 100 to 900) | `"Amara"` | `fonts/GLF-Amara-VF.ttf` (59,884 bytes) | SIL OFL 1.1, Gliftype Foundry (`fonts/OFL.txt`) | Yes |
| Fabric Grotesk (variable, 100 to 900) | `"Fabric"` | `fonts/Fabric-Grotesk-Variable-VF.ttf` (247,752 bytes) | Commercial, Fontfabric | No |
| Hanken Grotesk (variable, 100 to 900) | `"Hanken Grotesk"` | Google Fonts stylesheet in `index.html` | SIL OFL | Loaded from Google |

The ShopOS study in `shopos/` uses its own font, Geist (`shopos/fonts/`), inside its frame.

Final stacks:

```css
--serif: "Amara", Georgia, serif;
--sans:  "Fabric", "Hanken Grotesk", system-ui, sans-serif;
```

How the sans fallback works: `@font-face` for `"Fabric"` points at
`fonts/Fabric-Grotesk-Variable-VF.ttf`. In the public repo that file is absent, the request
404s, and the browser moves on to Hanken Grotesk from
`https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@100..900&display=swap`.
If you hold a Fabric Grotesk licence, drop the file into `fonts/` locally and it takes over.
Do not commit it.

Amara is preloaded in `index.html`; Fabric is not. Both use `font-display: swap`.

### Weights

All text uses one of three weights, set through tokens:

- Display serif: `--display` = 650
- Body: `--text` = 500
- Labels, nav, buttons, carousel counter and captions, laurel years: `--label` = 650

The exception is `.laurel__show` at 750. The first draft used lighter weights and the
client said it read faint. Weights were raised so the type reads two to three times bolder.
Do not go back below 500 for body or 650 for display and labels.

### Scale

| Element | Family | Size | Line height | Tracking |
|---|---|---|---|---|
| `h1`, `h2`, `.big` | serif | `--big` = `clamp(46px,8vw,150px)` | .92 | -.025em |
| Chapter headings, under 900 px | serif | `clamp(44px,12.5vw,80px)` | .92 | -.025em |
| ShopOS heading (`.studio .big`) | serif | `clamp(40px,6vw,104px)` | .92 | -.025em |
| Mobile menu links | serif | `clamp(40px,11vw,64px)` | 1.1 | |
| `.what__para` | serif | `clamp(30px,3.6vw,62px)` | 1.08 | -.02em |
| `.svc` (service name) | serif | `clamp(34px,3.6vw,60px)` | 1 | -.02em |
| `.lgc__title` (carousel title) | serif | `clamp(22px,2.4vw,38px)` | 1.05 | -.015em |
| `.laurel__what` (award title) | serif | `clamp(17px,1.65vw,25px)` | 1.02 | -.01em |
| `.wordmark` | serif | 22px | inherit | -.01em |
| `.studio__line` | sans | `clamp(17px,1.4vw,21px)` | | |
| Body | sans | 16px | 1.45 | 0 |
| `.pill` | sans | 17px | | .005em |
| `.services .sub`, `.footer__grid`, `.lgc__go`, `.studio__sisters`, dream caption | sans | 15px | | |
| `.loader__pct` | sans | 15px | | .2em, tabular figures |
| Nav, Dream button, chapter note, scroll cue, clock, `.carousel__hint`, `.lgc__count`, `.lgc__close`, `.shows`, `.brands__note` | sans | 14px | | `.lgc__count` .06em, tabular |
| `.laurel__yr` | sans | `clamp(12px,1vw,14px)` | | tabular figures |
| `.laurel__show` | sans, 750, uppercase | `clamp(11px,1vw,13px)` | | .16em |
| `.loader__tag`, `.services b`, footer `h3`, `.footer__bar`, `.lgc__cursor` ("View") | sans | 13px | | |
| "Copied" label, "(India time)" | sans | 12px | | |

Accent words: wrap one word or short phrase in `<em>` inside a `.big` heading. CSS sets
`font-style: normal; color: var(--accent)` (`#ff6fa8` in the films section). One accent
phrase per heading.

Numbers that count or tick (loader percentage, clock, award count, carousel counter, laurel
years) use `font-variant-numeric: tabular-nums` so they do not jitter.

## Components

### `.pill` (primary button)

- Height 58px, padding `0 34px`, radius 999px, 17px at `--label` weight.
- Solid `--ink` background, white text, shadow `0 12px 36px rgba(36,16,47,.35)`.
- Hover: background becomes `--accent`, `translateY(-2px) scale(1.03)`.
- Active: `scale(.97)`.
- Transition: transform .45s `--ease`, background .3s.
- Used for: "Enter", "Start a project", "Inspire me again".
- `.pill--white`: white fill, ink text, no shadow, stays white on hover. Used for "Meet
  ShopOS" on the dark ShopOS section.
- `.pill--glass`: translucent white over the 3D world. Used for "Wake up" in dream mode.

Earlier versions had gradient pills and gradient text. They were removed because they hurt
legibility. Pills are solid (the glass pill only appears over the 3D world). Contrast: white
on ink is 17.6:1, white on accent is 5.7:1.

### Header controls

- `.sound` is the sound toggle: 40px circle, 1px `currentColor` border, four 2px bars that
  animate only when `aria-pressed="true"`.
- `.dream-btn` is the Dream button: 40px tall pill, 1px `currentColor` border, moon icon and
  "Dream" at 14px. Hover fill is white at 14% (ink at 6% when the header is ink). Under
  900 px it becomes a 40px circle with the moon only. Hidden without WebGL.
- `.menu-btn` is the menu button, shown only under 900 px: 40px circle, two 16px bars that
  cross into an X when `aria-expanded="true"` (.4s).

### Header

Fixed, `z-index: 20`, padding `22px var(--pad)`. White over the 3D world and over sections
marked `data-dark` (films, ShopOS); `--ink` with `.is-ink` everywhere else (colour
transition .5s). Nav links sit at 75% opacity and go to 100% on hover.

Under 900 px the nav becomes a full-screen sheet on `--bg`: links in the serif at
`clamp(40px,11vw,64px)`, full opacity. It is hidden until `.is-open` (opacity .45s,
`translateY(-12px)` to none over .55s); the header turns ink while it is open
(`.menu-open`).

### Focus

`:focus-visible` draws a 2px `--accent` outline, offset 4px, radius 6px, on every focusable
element. A focused carousel shows an inset 2px `--accent` ring instead (its outline is off).

### Story chapter text and the scrim

White headlines sit at the bottom left of the 3D scene. The sky is bright, so two things
keep them readable:

1. A dark scrim: `.story__sticky::before` and `.reveal::before` cover the bottom 62% of the
   screen with `linear-gradient(to top, rgba(26,6,40,.62), rgba(26,6,40,.28) 45%, transparent)`.
2. A soft shadow on the headings: `text-shadow: 0 2px 24px rgba(26,6,40,.45)`.

`main.js` splits headlines into `.ch` letter spans so they can blur in and smear out, and
puts the full line on the heading's `aria-label`.

### Carousels

![Films carousel](screenshots/09-films-carousel.jpg)

Films and brands are liquid-glass WebGL carousels (`js/carousel.js`, after the 21st.dev
"Liquid Glass Carousel"). The canvas fills `.carousel`: `height: min(86vh,880px)`,
`min-height: 480px`, `margin-top: 5vh` (under 900 px `min(78vh,640px)`, min 440px).

| | Films | Brands |
|---|---|---|
| Section | Dark `#120818`, no side padding | Page `--bg`; the carousel runs to the page edges (negative `--pad` margins) |
| Picture shape | 16:9 | 4:5 |
| Panel height | up to 430px | up to 470px |
| Lens ring | `#ff6fa8` | `#e5245e` |

Panel height is also capped at 56% of the carousel height and by its width. In the middle
sits the lens: an oval that bends the picture at its rim, splits colour, glows and carries a
shimmering ring.

Overlay, all over the canvas: the title (`.lgc__title`, serif, centred, 4% from the top),
the counter (`.lgc__count`, "01/08", 5% from the bottom), a "View" label that follows the
mouse (`.lgc__cursor`, white with `mix-blend-mode: difference`), a Close pill (top right,
1px `currentColor` border) and, for a film brought forward, the "Watch the film" pill
(`.lgc__go`, 48px, white). Title and counter fade in over 1.2s once the entry is done
(`.is-ready`); while a picture is forward the title lifts and the counter hides.

![A film brought forward](screenshots/10-film-forward.jpg)

Without WebGL (`.is-flat`): a sideways scroll-snap row with 16px gaps; images
`height: min(56vh,420px)`, max 84vw wide, radius 18px; captions under them at `--label`
weight.

### Laurels

![Awards](screenshots/11-awards-laurels.jpg)

Seven gold laurels, one per named award, centred in a wrapping row (max 1280px). Each is a
square `clamp(150px,21vw,270px)` wide with an SVG wreath drawn in `main.js` (gold gradient,
48 leaves). Inside, a text block 64% wide in `#8a5a12`: show name (uppercase, 750, .16em
tracking), award title (serif, `--ink`), year (tabular). Under them, "Also from …" in
`--ink-2` at 14px.

### ShopOS section

![ShopOS](screenshots/12-shopos-studio.jpg)

Full-height dark section (`min-height: 100vh`, `#0b0b0c`, white text), copy at the bottom
left (max 900px). The ShopOS wordmark (`shopos/wordmark.svg`) sits top left, 22px tall (18px
under 900 px). The ShopOS presence study fills an iframe: on desktop the right 62% of the
section, full height, faded in from its left edge (mask `transparent` to black at 30%); under
900 px full width across the top, 66svh tall, fading out at the bottom (black to
`transparent` from 70%), with the copy pushed below it (`padding-top: 58svh`). The frame
fades in over 1.6s once loaded. The heading is `clamp(40px,6vw,104px)`, max 9.5em; the link
is a `.pill--white`.

The mark inside the frame follows the ShopOS rule: the mark stays white, colour only arrives
as light around it.

### Dream overlay

![Dream mode](screenshots/16-dream-mode.jpg)

`.dream` is fixed over everything but the loader (`z-index: 30`), centred at the bottom
(`padding-bottom: 9vh`): the caption "Dream mode. Drift with the camera." (15px, label
weight, white at 85% with a soft violet shadow) and the glass "Wake up" pill. The overlay
fades in over 1.4s; the caption fades out over 2s, 3s after `.dream-settled` is added.
While dreaming, the header, chapters, scroll cue and scrim fade out over 1.2s.

### Brand illustrations

The 54 brand tiles (480 x 600 WebP, 4:5) appear only inside the brands carousel. Keep the
note under it saying they are illustrations.

![Brands carousel](screenshots/13-brands-carousel.jpg)

### Footer

Four-column grid (two under 900 px), 15px, headings 13px `--ink-2`. Emails are `.copy`
buttons that copy to the clipboard and flash "Copied" in `--accent` when the copy worked.

## Spacing

| Where | Value |
|---|---|
| Page side padding | `--pad` |
| Section vertical padding (`what`, `work`, `awards`, `clients`, footer) | `clamp(90px,14vh,170px)` |
| ShopOS section padding | `clamp(90px,14vh,170px) var(--pad) clamp(56px,9vh,110px)`; under 900 px top `58svh` |
| Header | `22px var(--pad)`, gap 32px (10px under 900 px); nav gap 28px |
| Loader stack | gap 28px |
| Chapter text | `bottom: 7vh` (10vh under 900 px); note to heading 22px |
| About grid | `1.25fr 1fr`, gap 6vw |
| Service rows | padding 30px 0, number column 42px, column gap 12px |
| Carousels | top margin 5vh; flat row gap 16px, bottom padding 20px |
| Laurels | gap `clamp(18px,3vw,48px)` rows, `clamp(10px,2vw,36px)` columns; top margin `clamp(48px,8vh,96px)`; text gap 4px; "Also from" top margin `clamp(40px,6vh,64px)` |
| ShopOS copy | line top margin 28px, sisters 10px, pill 34px |
| Brands note | top margin 28px |
| Dream overlay | bottom padding 9vh, gap 18px |
| Footer | heading bottom margin 44px; grid gap 32px, top margin 12vh; bar top margin 10vh |
| Reveal | `padding-bottom: 12vh` |

There is no spacing scale beyond `--pad`; values mix px, vh and vw. If you add a scale,
use it for new work first rather than rewriting the above.

## Radii

`.pill`, `.dream-btn`, `.lgc__go`, `.lgc__close` 999px; flat carousel images 18px; `.sound`
and `.menu-btn` 50%; focus ring 6px.

## Motion

One named easing curve in CSS: `--ease` = `cubic-bezier(.2,.8,.2,1)`.

| What | Duration |
|---|---|
| Loader fade out | 1.2s |
| Loader "Enter" button in | .8s |
| Pill hover transform / background | .45s / .3s |
| Header colour switch | .5s |
| Mobile menu sheet | opacity .45s, transform .55s; menu bars .4s |
| Chapter letters in | opacity and blur .9s, transform 1.15s, 18 ms stagger per letter |
| Chapter letters out | .5s / .65s / .5s, 6 ms stagger; class cleared after 900 ms |
| Chapter note | .8s with .3s delay |
| About paragraph words | .4s per word |
| Service highlight | .5s |
| Carousel title and counter fade in | 1.2s (counter .2s later) |
| "Watch the film" in / Close in | .4s / .3s |
| Laurels rise | opacity 1s, transform 1.2s, 110 ms stagger per laurel |
| Laurel leaves grow | .7s each, 34 ms per leaf, starting 200 ms after their laurel |
| ShopOS frame fade in | 1.6s |
| Dream overlay / caption / page chrome | 1.4s / 2s after 3s / 1.2s |
| Loops: loader mark `spin`, sound bars `eq`, scroll cue `drip` | 3.2s, 1s, 2s |

In JS: Lenis 1.1.18 smooth scroll (`lerp: 0.085`, `wheelMultiplier: 0.9`); anchor jumps
2.2s (3s to top), ease-out quartic; award counter to `AWARDS_TOTAL` (150) over 2s, ease-out
cubic. Carousels (GSAP): the entry rises over 1s (`power3.out`) and grows over 2.15s
(`expo.inOut`); bringing a picture forward scales it over .9s (`power3.out`) while the others
drop over .7s (`power4.out`, .06s stagger). Dream mode: one camera loop every 90s.

Layering (z-index): `.loader` 100, `.dream` 30, `.header` 20, `.page` 2, `.reveal` 1; the
fixed `.world` canvas sits behind everything. Carousel overlay text is `z-index: 2` inside
its carousel. The mobile menu sheet is `z-index: -1` inside the header, so the header
controls stay on top of it.

## Breakpoints

There is one CSS breakpoint: `@media (max-width:900px)`. Under it:

- Nav becomes a full-screen sheet behind the menu button; the Dream button shows the moon
  only; header gap 10px.
- Chapter headings `clamp(44px,12.5vw,80px)`, raised to `bottom: 10vh`.
- Scroll cue hidden.
- About becomes one column; the about paragraph stops being sticky.
- Carousels `min(78vh,640px)` tall, min 440px.
- ShopOS: the frame moves to the top, full width; copy below; wordmark 18px.
- Footer grid goes to two columns.

`js/world.js` also uses 900 px: at load, `matchMedia('(max-width: 900px)')` picks the
lighter scene (fewer grass blades, beads, petals and fireflies, lower pixel ratio); on
resize, `w <= 900` sets the mobile camera framing and reflection size. It widens the camera
to 64 degrees when the screen is taller than wide (aspect under 0.8).

![Mobile](screenshots/18-mobile.jpg)

## Rules for adding new UI

Do:

- Use the tokens. New colours go into `:root` with a name, not inline.
- Use `--serif` at `--display` weight for headings and `--sans` for everything else.
- Size new headings with `--big`. If a heading needs to be smaller, follow the `.svc` or
  `.lgc__title` clamps.
- Keep body text at 500 and labels at 650.
- Use one `<em>` accent phrase per heading at most.
- Use solid fills for buttons: `.pill` (`--ink` at rest, `--accent` on hover), `.pill--white`
  on dark sections, `.pill--glass` only over the 3D world.
- Mark a new dark section with `data-dark` so the header turns white over it.
- Put white text over the 3D world only inside an area covered by the scrim, and give it the
  same `text-shadow` as chapter headings. (The dream caption is the one exception: the scrim
  is hidden in dream mode, so it carries its own shadow and fades away.)
- Use `--ease` for every transition. Keep UI transitions between .3s and .6s.
- Use `tabular-nums` for any number that changes while visible.
- Check the layout at 375 px and at 900 px exactly.

Don't:

- Don't use gradients on text or buttons. They were removed for legibility.
- Don't add a second accent colour. The lighter pink on the dark films section is the same
  accent lifted for contrast. The crystal palette is for the mark and illustrations, not UI.
- Don't use pure black (`#000`). Use `--ink`, or `#0b0b0c` for ShopOS.
- Don't add new font families or weights below 500.
- Don't put text over the 3D scene outside the scrim.
- Don't remove the brand illustration note or the "Unofficial concept redesign" lines.
- Don't use `outline: none` without a replacement focus style.

## Accessibility notes

Contrast (WCAG ratios, computed from the colour values):

| Pair | Ratio |
|---|---:|
| `--ink` on `--bg` | 15.9:1 |
| `--ink-2` on `--bg` | 6.8:1 |
| `--accent` on `--bg` | 5.2:1 |
| White on `--ink` (pill) | 17.6:1 |
| White on `--accent` (pill hover) | 5.7:1 |
| Laurel text `#8a5a12` on `--bg` | 5.3:1 |
| `#ff6fa8` on `#120818` (films accent) | 7.5:1 |
| White at 60% on `#120818` (carousel hint) | 7.3:1 |
| `#120818` on white ("Watch the film") | 19.6:1 |
| White at 82% / 55% on `#0b0b0c` (ShopOS line / studios) | 13.2:1 / 6.3:1 |

- White text over the 3D sky relies on the scrim. Without it, white on the lightest sky
  colour is about 1.4:1. With the scrim at its darkest (.62) it is about 6.8:1; at the
  45% stop (.28) it drops to about 2.6:1. Headlines sit at the bottom where the scrim is
  darkest. Moving text higher up the screen will fail contrast.
- Faded states: unlit services (`opacity:.5`, about 3.3:1) and unread words in the about
  paragraph (`opacity:.42`, about 2.7:1). The full text is in the DOM and readable by
  screen readers, but a sighted user who does not scroll sees it faint.
- Carousel titles sit on the canvas: on films, white on `#120818`; on brands, ink on the page
  colour.
- ARIA present:
  - `aria-hidden="true"` on the decorative SVG sprite, loader mark, loader percentage,
    world canvas, fallback, scroll cue, laurel SVGs, every carousel canvas and "View" label,
    and the ShopOS iframe (which is also `tabindex="-1"` and has a `title`).
  - The loader has a `.sr-only` `role="status"` line that reads "Loading", then "Loaded".
  - Chapter headings carry the full line as `aria-label`; their letter spans are hidden.
  - The wordmark link has `aria-label="Digitally Inspired Media, home"`. The nav has
    `aria-label="Sections"`.
  - The sound toggle has `aria-label="Sound"` and `aria-pressed`. The Dream button has
    `aria-pressed` and `title="Dream mode"`. The menu button has `aria-label="Menu"`,
    `aria-expanded` and `aria-controls="nav"`.
  - Each carousel is `role="region"` with `aria-roledescription="carousel"`, an `aria-label`
    ("Films", "Brands we work with") and `tabindex="0"`; an `aria-live="polite"` line
    announces "Title, n of N"; Close has `aria-label="Put the picture back"`.
  - The dream overlay's `aria-hidden` follows dream mode.
- Images: the ShopOS wordmark has `alt="ShopOS"`. In the flat carousels images use `alt=""`
  because the caption is right under each one.
- Focus: a visible `:focus-visible` ring (see Focus). Keyboard users can step carousels with
  the arrow keys and bring pictures forward with Enter or Space.
- Reduced motion. CSS `@media (prefers-reduced-motion:reduce)` turns off all CSS animations
  and makes transitions near-instant. `main.js` skips Lenis and the burst sound and shows the
  award total at once. Carousels skip their entry and ring shimmer. The WebGL scene jumps the
  camera between stops, skips the burst, spin, sway, lens pulse and colour split. Not handled:
  grass, petals, fireflies, water and clouds still move, and dream mode can still be started.
- Under 900 px the nav is reached through the menu button (Escape closes it).
