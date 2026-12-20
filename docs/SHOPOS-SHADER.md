# The ShopOS shader: how the real one is built, and how this site differs

The ShopOS section on this site ("Digitally Inspired is a ShopOS studio") shows the ShopOS presence: the white ShopOS mark with light moving around it. This doc compares what the site runs with how ShopOS itself says the shader should be built and used, so the team can pick a fix.

**Source of truth:** the **Presence shaders** guide in the Warehouse, folder *ShopOS Design System 2027 / Guides* (version 2, 21 Dec 2026). A mirror of an earlier version is `docs/USAGE.md` in [saitec/shopos-presence](https://github.com/saitec/shopos-presence). If this doc and the Warehouse disagree, the Warehouse wins.

**Short version:** the site runs the right shader code, but the wrong *form* of it, at the wrong size, and it animates in two ways the guide forbids. The fix is small: swap in the glass orb and stop the auto-play. See "What to do" at the bottom.

---

## 1. How the real one is put together

The presence is three layers. All three came from Lumen (os.lumenridge.studio), with the ShopOS mark put in where Lumen's orb was.

| Layer | What it is | Code |
|---|---|---|
| **Ambient field** | One full-screen WebGL 1 pass: the night ground, a pool of light under the presence, a soft light that follows the cursor, a vignette and grain. It has two optional branches: **silk** (domain-warped noise) and **liquid glass** (fresnel, iridescence, a specular highlight). | `ambientFrag` in `shaders.js` |
| **Heatmap** | Paper Shaders' Heatmap, WebGL 2 (Apache-2.0). An image is blurred three ways into red, green and blue (the shape, a wide glow, a contour). The shader sweeps three shadow shapes through it and maps the heat onto a five-stop palette built from two colours. Feed it a circle and you get Lumen's orb. Feed it the mark and the light wraps the logo. | `heatmapFrag`, `paperVert` in `shaders.js`. Image prep is in `app.js` |
| **Edge glow** | The same Heatmap, fed a full-screen rectangle: light running round the edge of the screen. A tap sends one surge through it. | Same shaders, a second canvas |

On top of that, `app.js` holds the tables: `MOODS` (colour pairs), `HEAT` and `FIELD` (numbers for each state), and, in the newer build, `MODES` (how each form is drawn). Values move through springs, so a change of state settles over about a second.

### The two forms that ship

| Form | What you see | Where it's used |
|---|---|---|
| **Glass orb** | A clear glass bead holding the white mark, with a thin film of iris light turning on its rim. It is the ambient field's glass branch, made clear (`uClear = 1`), round (`uShape = 0`), with the rim film made from the two iris colours only. | **Hero and large sizes.** "Any place the orb is the subject." |
| **Heat mark** | The white mark alone, with the Heatmap shaped by the mark as light breathing around it. | **Small placements, 16 to 60 px tall**: a nav pill, a seam between sections, a sign-off. |

Everything else is a study, kept only to show how the shaders work: **heat orb** (Lumen's original), **glass mark** (the logo turned to glass) and **colour on mark** (colour inside the logo, never allowed outside the study).

### The rules that matter here

- **Colour comes from the iris pairs, never green.** Lilac (`#B9A3FF` `#6F8CFF`) is the default and reads best on night. Peach, rose, blue, sky, cream and amber are the others. The study's own moods (pearl, moonstone, champagne, dawn…) are only there for comparison.
- **One presence per screen.** With the edge glow on, there's no other form of light on that screen.
- **Silk stays off** for ShopOS work.
- **Pick the state from what ShopOS is doing, not for decoration.** Still, musing, listening, thinking, answer. "Don't loop surges or states to make the page look busy."
- **Energy comes from real input or stays at zero.** "Don't fake a voice on a page."
- **A surge confirms one action.** Never on a loop.
- **Edge glow as built breaks the speed rule:** a full-screen layer, blurred and blended while it moves. Use `so-edge` from tokens.css instead, or leave it off.
- **Stop drawing when off screen.** Reduced motion: the orb stands still; the heat mark slows to 0.3×.
- The mark itself is always solid white. Light sits around it or on the bead, never on the logo.

### Where each version of the code lives

| Version | Has the glass orb? | Where |
|---|---|---|
| **shopos-presence** (the newest study) | **Yes**: `uShape`, `uClear`, the iris rim film, the `MODES` table, iris `MOODS` with lilac as default | [github.com/saitec/shopos-presence](https://github.com/saitec/shopos-presence), `demo/`. Live: saitec.github.io/shopos-presence/demo/ |
| **The 21 Dec study zip** ("ShopOS presence shaders.zip") | No. Heat mark is the default; Lumen's moods | Warehouse, *Tokens and code*. **This is what this site copied** |
| **shopos-presence.js** + **shopos-shaders.js** | No. A 190-line drop-in heat mark: one small WebGL 2 canvas per presence, a CSS glow without WebGL 2, no iframe | Warehouse, *Tokens and code*. In use on the MAD about digital site (`saitec/mad-about-digital`) |

---

## 2. What this site runs

`shopos/` is the 21 Dec study zip, plus a few embed changes (`shopos/app.js` around lines 4–7 and 409–432, `shopos/index.html` at the bottom):

- `js/main.js` (around line 224) loads `shopos/index.html?embed#embed` in an iframe when the section gets near. It pauses the frame off screen and sends one surge as the section scrolls in.
- `css/style.css` (`.studio__presence`) puts the frame over the right 62% of the section, with a mask fading it in from the left. On a phone it's full width and 66% of the screen tall.
- Embed defaults: `mark: 'heat'`, `mood: 'dawn'`, `state: 'musing'`, edge glow off, silk off.
- In embed mode the state changes on a timer every 5.2 s: musing, thinking, answer, musing, listening.
- In the answer state, a stand-in "voice" wobbles the energy (`app.js`, around line 459).
- At desktop width the mark draws about 150 px tall.

## 3. Where it differs

| | What the Warehouse says | What this site does | Verdict |
|---|---|---|---|
| Form | Glass orb for hero sizes; heat mark only at 16–60 px | Heat mark at about 150 px | **Wrong form for the size** |
| Colour | Iris pairs, lilac default | `dawn` (`#FFC9A8` `#F2B8D6`), one of the study's comparison moods | **Off-palette** (close to peach, but not the pair) |
| States | Follow what ShopOS is doing; never loop | Cycles five states every 5.2 s | **Breaks the rule** |
| Energy | Real input or zero | A fake voice level in "answer" | **Breaks the rule** |
| Surge | One surge confirms one action | One surge when the section scrolls into view | Borderline. Fine to keep once, or drop |
| Edge glow | Off unless needed; as built it's too slow | Off | OK |
| Silk | Off | Off | OK |
| One presence per screen | Yes | Yes | OK |
| Off screen | Stop drawing | Paused by `postMessage` | OK |
| Reduced motion | Orb stands still; heat mark at 0.3× | 0.3× | OK for the heat mark |
| How it's delivered | Embed the study with `?embed&bare&mark=bead-glass`, or use the drop-in module | An iframe of the whole study page (about 1,100 lines of JS, plus fonts) | Heavier than needed, but isolated |

There's also a cost to keep in mind: the page can already have the 3D world and a carousel live at once. The iframe adds the field's WebGL 1 context and the Heatmap's WebGL 2 context on top. Off-screen ones stop drawing, but on a mid-range phone this is the first place to measure.

## 4. What to do (pick one tomorrow)

**A. Glass orb in the same frame (recommended).** It's the form the guide asks for at this size, and the change is small.
1. Copy `demo/index.html`, `demo/app.js` and `demo/shaders.js` from `saitec/shopos-presence` over `shopos/`.
2. Re-apply this site's embed changes: `#embed` as well as `?embed`, hide the header, dock, hint, dialog, no-WebGL note and `#hit`, and the `paused`/`surge` messages.
3. Set the embed defaults to `mark: 'bead-glass'`, `mood: 'lilac'`, `state: 'still'` or `'musing'`, and edge glow off.
4. Delete the 5.2 s state timer and the stand-in voice in embed mode.
5. Check it in Chrome at 1440 and 390 wide, and in the hosted artifact (which drops the query string, hence `#embed`).

**B. Drop the iframe and use the drop-in heat mark small.** Put `shopos-presence.js` next to the ShopOS wordmark or in the footer's sign-off, at 16–60 px, lilac on night. Lighter, but the section loses its big moment.

**C. Keep it as it is, but obey the rules.** Switch the mood to lilac, delete the state timer and the fake voice. The quickest option, but it's still the heat mark at a size the guide doesn't use it.

Whichever you pick, change nothing in the shader maths: the code is shared with ShopOS, and the Warehouse guide changes first.

## 5. Not checked yet

- None of these forms has been checked on a real GPU, in Safari or on a phone. The Warehouse says the same about its own build.
- There's no light-ground orb yet, so the presence stays on night.
