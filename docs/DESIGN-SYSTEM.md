# Design system

The visual rules of the DIM concept site, taken from `css/style.css` and `index.html`.
There is one stylesheet, no preprocessor and no build step. Every token below is a CSS
custom property on `:root` unless marked as hard-coded.

![About and services](screenshots/08-about-services.jpg)

## Tokens

| Property | Value | Used for |
|---|---|---|
| `--bg` | `#F8F1F4` | Page background, loader background. The WebGL lens pass fades to this same colour (`PAGE` in `js/world.js`) so the 3D scene meets the page without a seam. |
| `--ink` | `#24102F` | Body text, solid pill background, loader bar, header on the light page. |
| `--ink-2` | `rgba(36,16,47,.72)` | Secondary text: sub-lines, clock, footer headings, notes. |
| `--line` | `rgba(36,16,47,.16)` | Hairline rules between services, award rows and above the footer. |
| `--accent` | `#C8124F` | The one accent: `em` words in display headings, service numbers, award years, pill hover, link hover, text selection. |
| `--serif` | `"Amara",Georgia,serif` | Display type. |
| `--sans` | `"Fabric","Hanken Grotesk",system-ui,sans-serif` | Everything else. |
| `--pad` | `clamp(20px,3.4vw,52px)` | Page side padding, header padding, chapter inset. |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` | The only easing curve in CSS. |
| `--big` | `clamp(46px,8vw,150px)` | Size of every `h1`, `h2` and `.big` heading. |
| `--display` | `650` | Weight of all display (serif) text. |
| `--text` | `500` | Weight of body text. |
| `--label` | `650` | Weight of labels, nav, buttons, names. |

Three weights, one per kind of text (as the CSS comment says). No others are used.

## Colour

### Core

| Role | Value | Notes |
|---|---|---|
| Background | `#F8F1F4` (`--bg`) | Warm off-white with a pink cast. |
| Ink | `#24102F` (`--ink`) | Deep violet, used instead of black. |
| Ink, secondary | `--ink` at 72% | |
| Rule | `--ink` at 16% | |
| Accent | `#C8124F` (`--accent`) | One solid crimson. No gradient text or gradient buttons. |
| Text on 3D | `#fff` (hard-coded) | Chapter headlines, header over the world, scroll cue. |

### Hard-coded colours outside the tokens

| Where | Value |
|---|---|
| Story scrim (`.story__sticky::before`, `.reveal::before`) | `rgba(26,6,40,.62)` to `rgba(26,6,40,.28)` at 45% to transparent |
| Chapter headline `text-shadow` | `0 2px 24px rgba(26,6,40,.45)` |
| Pill shadow | `0 12px 36px rgba(36,16,47,.35)` |
| Film card media background | `#140a1c` (also the glitch fill colour in `main.js`) |
| Brand tile placeholder | `#e9dcea` |
| No-WebGL fallback | `radial-gradient(60% 50% at 62% 40%,#ffd3ec,transparent 70%)` over `linear-gradient(180deg,#8c78e0,#d9b3e3 55%,#4a1a6c)` |
| Headline exit smear | `rgba(0,255,200,.9)` and `rgba(255,40,210,.9)` text-shadows |
| `<meta name="theme-color">` | `#d9b3e3` (same as the WebGL fog colour `FOG`) |
| Film glitch bars (`main.js`) | `#7b2fbe`, `#e5245e`, `#f7941d`, `#fdb913`, `#ff2bd6` |

The no-WebGL fallback is the only gradient fill left in CSS. It stands in for the 3D sky.

### Crystal logo

The mark is an SVG `<symbol id="crystal">` (viewBox `0 0 40 48`) at the top of `index.html`,
used by the loader and the header wordmark. The favicon `assets/mark.svg` is a separate copy
of the same eight polygons; change both together. Eight triangles, top to bottom:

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

The 3D trophy in the awards section (`makeTrophy` in `main.js`) uses the same palette plus
`#7B2FBE`, purple at the top and amber at the bottom. Use these colours for the mark and
illustrations only. They are not UI colours: do not use them for text, buttons or rules.

## Typography

### Typefaces

| Family | CSS name | File | Licence | In the public repo |
|---|---|---|---|---|
| GLF Amara (variable, 100 to 900) | `"Amara"` | `fonts/GLF-Amara-VF.ttf` (59,884 bytes) | SIL OFL 1.1, Gliftype Foundry (`fonts/OFL.txt`) | Yes |
| Fabric Grotesk (variable, 100 to 900) | `"Fabric"` | `fonts/Fabric-Grotesk-Variable-VF.ttf` (247,752 bytes) | Commercial, Fontfabric | No |
| Hanken Grotesk (variable, 100 to 900) | `"Hanken Grotesk"` | Google Fonts stylesheet in `index.html` | SIL OFL | Loaded from Google |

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
- Labels, nav, buttons, client names, award years: `--label` = 650

The first draft used lighter weights and the client said it read faint. Weights were raised
so the type reads two to three times bolder. Do not go back below 500 for body or 650 for
display and labels.

### Scale

| Element | Family | Size | Line height | Tracking |
|---|---|---|---|---|
| `h1`, `h2`, `.big` | serif | `--big` = `clamp(46px,8vw,150px)` | .92 | -.025em |
| Chapter headings, under 900 px | serif | `clamp(44px,12.5vw,80px)` | .92 | -.025em |
| `.what__para` | serif | `clamp(30px,3.6vw,62px)` | 1.08 | -.02em |
| `.svc` (service name) | serif | `clamp(34px,3.6vw,60px)` | 1 | -.02em |
| `.card__title` | serif | `clamp(22px,2vw,32px)` | 1.05 | -.015em |
| `.wordmark` | serif | 22px | inherit | -.01em |
| Body | sans | 16px | 1.45 | 0 |
| `.pill` | sans | 17px | | .005em |
| `.wins li` | sans | 17px | | |
| `.brands span` | sans | 16px | | |
| `.services .sub`, `.footer__grid` | sans | 15px | | |
| `.loader__pct` | sans | 15px | | .2em, tabular figures |
| Nav, chapter note, scroll cue, clock, `.link`, `.wins i`, `.shows`, `.brands__note` | sans | 14px | | |
| `.loader__tag`, `.services b`, footer `h3`, `.footer__bar` | sans | 13px | | |
| "Copied" label | sans | 12px | | |

Accent words: wrap one word or short phrase in `<em>` inside a `.big` heading. CSS sets
`font-style: normal; color: var(--accent)`. One accent phrase per heading.

Numbers that count or tick (loader percentage, clock, award count) use
`font-variant-numeric: tabular-nums` so they do not jitter.

## Components

### `.pill` (primary button)

- Height 58px, padding `0 34px`, radius 999px, 17px at `--label` weight.
- Solid `--ink` background, white text, shadow `0 12px 36px rgba(36,16,47,.35)`.
- Hover: background becomes `--accent`, `translateY(-2px) scale(1.03)`.
- Active: `scale(.97)`.
- Transition: transform .45s `--ease`, background .3s.
- Used for: "Enter with sound", "Start a project", "Inspire me again".

Earlier versions had gradient pills and gradient text. They were removed because they hurt
legibility. Pills are solid. Contrast: white on ink is 17.6:1, white on accent is 5.7:1.

`.link` is the secondary text button ("or without"): 14px, `--ink-2`, `--ink` on hover.
`.sound` is the header toggle: 40px circle, 1px `currentColor` border, four 2px bars that
animate only when `aria-pressed="true"`.

### Header

Fixed, `z-index: 20`, padding `22px var(--pad)`. White over the 3D world, switches to
`--ink` with `.is-ink` when the light page is under it (colour transition .5s). Nav links
sit at 75% opacity and go to 100% on hover. The nav is hidden under 900 px.

### Story chapter text and the scrim

White headlines sit at the bottom left of the 3D scene. The sky is bright, so two things
keep them readable:

1. A dark scrim: `.story__sticky::before` and `.reveal::before` cover the bottom 62% of the
   screen with `linear-gradient(to top, rgba(26,6,40,.62), rgba(26,6,40,.28) 45%, transparent)`.
2. A soft shadow on the headings: `text-shadow: 0 2px 24px rgba(26,6,40,.45)`.

`main.js` splits headlines into `.ch` letter spans so they can blur in and smear out.

### Film cards

`.card__media` is 16:10, radius 20px (40px on hover, .6s), background `#140a1c`. The still
is drawn on a canvas so it can glitch in. On desktop the eight cards sit on a 12-column grid
with fixed positions `.c1` to `.c8`; under 900 px they stack in one column.

![Work](screenshots/09-work.jpg)

### Awards list

Rows are a three-column grid `1fr auto 52px` (title, show, year) with a `--line` rule on
top. The year is `--accent` at `--label` weight. Under 900 px the show column is hidden.

### Brand tile grid

```css
.brands { grid-template-columns: repeat(auto-fill, minmax(min(190px,42vw), 1fr)); gap: 36px 20px; }
.brands img { aspect-ratio: 4/5; object-fit: cover; border-radius: 18px; background: #e9dcea; }
```

Tiles are 4:5 (480 x 600 WebP) and lift 6px on hover. Names sit under them at 16px,
`--label` weight. Keep the note under the grid saying they are illustrations.

![Brands](screenshots/11-brands-top.jpg)

### Footer

Four-column grid (two under 900 px), 15px, headings 13px `--ink-2`. Emails are `.copy`
buttons that copy to the clipboard and flash "Copied" in `--accent`.

## Spacing

| Where | Value |
|---|---|
| Page side padding | `--pad` |
| Section vertical padding (`what`, `work`, `awards`, `clients`, footer) | `clamp(90px,14vh,170px)` |
| Header | `22px var(--pad)`, gap 32px; nav gap 28px |
| Loader stack | gap 28px |
| Chapter text | `bottom: 7vh` (10vh under 900 px); note to heading 22px |
| About grid | `1.25fr 1fr`, gap 6vw |
| Service rows | padding 30px 0, number column 42px, column gap 12px |
| Film cards | 12 columns, column gap 2.4vw, row gap 9vw, top margin 9vw |
| Awards grid | `1fr 1.2fr`, gap 4vw; list top margin 48px; rows 16px padding, 18px gap |
| Brand grid | gap 36px rows, 20px columns; top margin 64px; note top margin 40px |
| Footer | heading bottom margin 44px; grid gap 32px, top margin 12vh; bar top margin 10vh |
| Reveal | `padding-bottom: 12vh` |

There is no spacing scale beyond `--pad`; values mix px, vh and vw. If you add a scale,
use it for new work first rather than rewriting the above.

## Radii

`.pill` 999px; `.card__media` 20px (40px on hover); `.brands img` 18px (28px on hover);
`.sound` 50%. Radii grow on hover, never shrink.

## Motion

One easing curve: `--ease` = `cubic-bezier(.2,.8,.2,1)`.

| What | Duration |
|---|---|
| Loader fade out | 1.2s |
| Loader "enter" buttons in | .8s |
| Pill hover transform / background | .45s / .3s |
| Header colour switch | .5s |
| Chapter letters in | opacity and blur .9s, transform 1.15s, 18 ms stagger per letter |
| Chapter letters out | .5s / .65s / .5s, 6 ms stagger; class cleared after 900 ms |
| Chapter note | .8s with .3s delay |
| About paragraph words | .4s per word |
| Service highlight | .5s |
| Card and tile radius / lift | .6s |
| Loops: loader mark `spin`, sound bars `eq`, scroll cue `drip` | 3.2s, 1s, 2s |

In JS: Lenis 1.1.18 smooth scroll (`lerp: 0.085`, `wheelMultiplier: 0.9`); anchor jumps
2.2s (3s to top), ease-out quartic; award counter to 150 over 2s, ease-out cubic; film cards
lean with scroll speed (`rotateX` up to about 8 degrees) and glitch in once when first seen.

Layering (z-index): `.loader` 100, `.header` 20, `.page` 2, `.reveal` 1; the fixed `.world`
canvas sits behind everything.

## Breakpoints

There is one CSS breakpoint: `@media (max-width:900px)`. Under it:

- Nav hidden (no replacement menu).
- Chapter headings `clamp(44px,12.5vw,80px)`, raised to `bottom: 10vh`.
- Scroll cue hidden.
- About and awards become one column; the about paragraph stops being sticky.
- Film cards stack in one column, 56px apart.
- Trophy max 360px wide, centred.
- Award rows drop the show column.
- Footer grid goes to two columns.

`js/world.js` also switches to a lighter scene at 900 px (fewer grass blades, beads, petals
and fireflies, lower pixel ratio) and widens the camera to 64 degrees when the screen is
taller than wide (aspect under 0.8).

![Mobile at 375 px](screenshots/15-mobile-375.jpg)

## Rules for adding new UI

Do:

- Use the tokens. New colours go into `:root` with a name, not inline.
- Use `--serif` at `--display` weight for headings and `--sans` for everything else.
- Size new headings with `--big`. If a heading needs to be smaller, follow the `.svc` or
  `.card__title` clamps.
- Keep body text at 500 and labels at 650.
- Use one `<em>` accent phrase per heading at most.
- Use solid fills for buttons: `--ink` at rest, `--accent` on hover.
- Put white text over the 3D world only inside an area covered by the scrim, and give it the
  same `text-shadow` as chapter headings.
- Use `--ease` for every transition. Keep UI transitions between .3s and .6s.
- Use `tabular-nums` for any number that changes while visible.
- Check the layout at 375 px and at 900 px exactly.

Don't:

- Don't use gradients on text or buttons. They were removed for legibility.
- Don't add a second accent colour. The crystal palette is for the mark and illustrations,
  not UI.
- Don't use pure black (`#000`). Use `--ink`.
- Don't add new font families or weights below 500.
- Don't put text over the 3D scene outside the scrim.
- Don't remove the brand tile note or the "Unofficial concept redesign" lines.
- Don't use `outline: none` without a replacement focus style.

## Accessibility notes

Contrast (WCAG ratios, computed from the token values):

| Pair | Ratio |
|---|---:|
| `--ink` on `--bg` | 15.9:1 |
| `--ink-2` on `--bg` | 6.8:1 |
| `--accent` on `--bg` | 5.2:1 |
| White on `--ink` (pill) | 17.6:1 |
| White on `--accent` (pill hover) | 5.7:1 |
| `--ink` on tile placeholder `#e9dcea` | 13.4:1 |

- White text over the 3D sky relies on the scrim. Without it, white on the lightest sky
  colour is about 1.4:1. With the scrim at its darkest (.62) it is about 6.8:1; at the
  45% stop (.28) it drops to about 2.6:1. Headlines sit at the bottom where the scrim is
  darkest. Moving text higher up the screen will fail contrast.
- Faded states are below 3:1 on purpose: unlit services (`opacity:.35`, about 2.2:1) and
  unread words in the about paragraph (`opacity:.22`, about 1.6:1). The full text is in the
  DOM and readable by screen readers, but a sighted user who does not scroll sees it faint.
- ARIA present: the decorative SVG sprite, loader mark, world canvas, fallback, trophy canvas
  and scroll cue have `aria-hidden="true"`. The wordmark link has
  `aria-label="Digitally Inspired Media, home"`. The sound toggle has `aria-label="Sound"` and
  `aria-pressed`. The loader percentage has `aria-live="polite"`.
- `aria-live="polite"` on the loader percentage updates every animation frame, which can
  make some screen readers announce a stream of numbers.
- Brand tile images use `alt=""` because the brand name is the text right under each image.
- Focus: no custom focus style is defined. The browser's default outline is not removed, so
  keyboard focus is visible, but it is unstyled.
- Reduced motion is partly handled. CSS `@media (prefers-reduced-motion:reduce)` turns off
  all CSS animations and makes transitions near-instant. `main.js` reads the same query and
  then skips Lenis smooth scroll, the film card lean and the film glitch. Not handled: the
  WebGL scene still orbits the camera, morphs and bursts the sculpture and pulses the lens on
  chapter change; the trophy still spins; the award count-up and loader counter still run.
- There is no mobile menu. Under 900 px the nav is hidden and the only way to reach a section
  is to scroll.
