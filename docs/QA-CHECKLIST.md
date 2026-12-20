# QA checklist

Run this before every release of the DIM concept site. Copy it into the PR or release
issue and tick as you go.

Serve the folder over HTTP (not `file://`), for example:

```sh
python3 -m http.server 5341 --directory .
```

URL flags (from `js/main.js`, they combine as `?skip&nogl`):

- `?skip` skips the audio gate and enters without sound when loading reaches 100%.
- `?nogl` skips `js/world.js` and forces the no-WebGL fallback: `body.no-webgl`, flat
  gradient background, trophy hidden, awards in one column.

## 1. Browser and device matrix

Test the full pass (sections 3 to 6) on at least the first four rows. Note the version you
tested.

| | Browser | Device | WebGL | Sound |
|---|---|---|---|---|
| - [ ] | Chrome (latest) | macOS or Windows laptop | on | on |
| - [ ] | Safari (latest) | macOS laptop | on | on |
| - [ ] | Safari | iPhone, 375 to 393 px wide | on | on, ring switch on |
| - [ ] | Chrome | Android mid-range phone | on | on |
| - [ ] | Firefox (latest) | macOS or Windows | on | on |
| - [ ] | Edge (latest) | Windows | on | off |
| - [ ] | Safari | iPad, portrait and landscape | on | on |
| - [ ] | Any | Any, with `?nogl` | off | off |

## 2. Load and audio gate

- [ ] Loader shows the crystal mark, "Unofficial concept redesign" and a counter from 000.
- [ ] Counter reaches 100 and the bottom bar fills.
- [ ] "Enter with sound" and "or without" appear after 100.
- [ ] "Enter with sound": the enter sound plays, the loader fades out, sound bars in the
      header animate, `aria-pressed="true"` on `#soundToggle`.
- [ ] Reload, "or without": no sound, bars still, `aria-pressed="false"`.
- [ ] `?skip` enters without clicking and without sound.
- [ ] Nothing behind the loader can be scrolled while it is up (`body.is-loading`).

![Loader](screenshots/01-loader.jpg)

## 3. Sound

- [ ] Header toggle off: short click, then silence within about half a second.
- [ ] Header toggle on: click, then wind and chimes fade back in.
- [ ] Buttons and links make a press sound on pointer down and a release on pointer up.
- [ ] Film cards make the film sound on release instead of the normal release.
- [ ] Rapid clicking gets quieter, not louder.
- [ ] Forward chapter change: whoosh plus shimmer. Back: a single `whoosh-back`.
- [ ] End of chapter 5: burst plus long shimmer, once per pass.
- [ ] Wind rises with fast scrolling over the 3D scene; on the light page wind drops and
      chimes fade out.
- [ ] No sound at all after "or without" until the toggle is turned on.
- [ ] Phone speakers: nothing clips or crackles, clicks are not harsh. (Not yet reviewed,
      see `docs/AUDIO.md`.)
- [ ] Mute is not remembered across reloads. This is expected behaviour today, not a bug.

## 4. Scroll through the story

- [ ] Five chapters in order, each with its shape: crystal, cube, heart, sphere, ring
      (headlines are listed in `docs/CONTENT.md`).
- [ ] Headline letters blur in on arrival and smear out on leaving; no two headlines fully
      visible at once.
- [ ] "Scroll" cue at bottom right fades after the first scroll (desktop only).
- [ ] Burst: sculpture flies apart and glows, then the screen fades to the page colour.
- [ ] No seam between the 3D fade and the light page; header turns from white to ink.
- [ ] Scroll back up into the story: chapters run in reverse and the sculpture morphs back.
- [ ] Reveal at the very bottom: meadow view, white "Inspire me again" pill readable over
      the scrim, header white again.
- [ ] "Inspire me again" scrolls back to the top over about 3 s.
- [ ] Headlines readable on the brightest part of the sky (bottom scrim present).

## 5. Light page

- [ ] About paragraph darkens word by word as it scrolls.
- [ ] The service nearest the screen centre lights up; numbers 01 to 05 in accent.
- [ ] Clock ticks every second and shows years, months, days and time.
- [ ] Eight film cards glitch in once when first visible and briefly on hover.
- [ ] Each card opens the right YouTube video in a new tab.
- [ ] Award count runs up to 150 once.
- [ ] Trophy spins and can be dragged left and right (WebGL on).
- [ ] Seven named awards and the "Also ..." line of six shows.
- [ ] Heading reads "54 brands, one story each" and the tile note is present.
- [ ] Footer bar contains "Unofficial concept redesign" and the sound credits.

## 6. Brand images

- [ ] All 54 tiles load. Paste in the console (checks every tile URL, including lazy ones
      not yet scrolled to):

```js
Promise.all([...document.querySelectorAll('#brands img')].map(i=>fetch(i.src,{method:'HEAD'}).then(r=>r.ok,()=>false))).then(a=>console.log(a.length+' tiles, '+a.filter(x=>!x).length+' broken'))
```

Expected: `54 tiles, 0 broken`.

- [ ] After scrolling to the bottom, no image on the page is broken:

```js
[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)
```

Expected: `[]`.

![Brands](screenshots/11-brands-top.jpg)

## 7. Layout at 375 px

- [ ] DevTools device mode, 375 x 812. Scroll the whole page.
- [ ] No horizontal overflow. `body` has `overflow-x:hidden`, which can hide the problem,
      so check elements directly:

```js
[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1}).map(e=>e.tagName+'.'+e.className)
```

Expected: `[]`. Run it while the light page is on screen. If a match is a headline letter
(`SPAN.ch`) mid-animation inside `.story__sticky`, that parent has `overflow:hidden` and it
is not real overflow; anything else is.

- [ ] Headlines fit; nav hidden; sound toggle tappable.
- [ ] Film cards stack in one column; award rows show title and year only.
- [ ] Brand grid is two columns; names do not wrap into the next tile.
- [ ] Long email addresses in the footer break rather than overflow.
- [ ] Check again at exactly 900 px and 901 px (the breakpoint).

![Mobile at 375 px](screenshots/15-mobile-375.jpg)

## 8. WebGL on and off

- [ ] WebGL on: no `[world] no WebGL` warning in the console.
- [ ] `?nogl`: flat violet gradient behind the story, chapter text still readable, trophy
      hidden, awards in one column, no console errors other than the expected warning
      `[world] no WebGL, using the flat background: forced fallback`.
- [ ] Real no-WebGL (Chrome with hardware acceleration off): same result as `?nogl`.
- [ ] Phone frame rate: scroll the story on the Android test phone; it should not stall
      for more than a moment at chapter changes.

## 9. Console and network

- [ ] No errors in the console on load, through the story, on the light page and at reveal.
- [ ] Expected and acceptable: one 404 for `fonts/Fabric-Grotesk-Variable-VF.ttf` in the
      public repo (the commercial font is not committed; Hanken Grotesk takes over).
- [ ] three.js 0.170.0 and Lenis 1.1.18 load from cdn.jsdelivr.net; Hanken Grotesk from
      fonts.googleapis.com.
- [ ] All 15 files in `assets/sfx/` return 200 after "Enter with sound". A missing sound
      fails silently, so check the Network panel, not the console.
- [ ] All 8 `assets/films/*.jpg` return 200.

## 10. Lighthouse

Run Lighthouse in Chrome, mobile preset, on the deployed URL, in an incognito window.
These are targets, not measured results. Record the real numbers in the release notes.

- [ ] Performance 60 or higher (heavy WebGL scene; do not trade the scene for score).
- [ ] Accessibility 90 or higher. Best practices 90 or higher.
- SEO is not tracked: the page is `noindex` on purpose.

- [ ] Largest Contentful Paint under 4 s on mobile.
- [ ] Cumulative Layout Shift under 0.1 (brand images have `width`/`height`; check the
      film cards and the font swap).

## 11. Asset weight budget

Measured with `du -k` and `wc -c` on 21 Dec 2026:

| Folder or file | Now | Budget |
|---|---:|---:|
| `assets/brands/` (54 WebP, 480 x 600, 38 to 67 KB each) | 2,868 KB | 3,000 KB |
| `assets/films/` (8 JPG, 1280 x 720, 118 to 169 KB each) | 1,156 KB | 1,300 KB |
| `assets/sfx/` (15 MP3) | 1,856 KB | 2,000 KB |
| `fonts/GLF-Amara-VF.ttf` | 60 KB | 80 KB |
| `fonts/Fabric-Grotesk-Variable-VF.ttf` (local only, not in repo) | 248 KB | |
| `js/` (4 files) | 59 KB | 80 KB |
| `css/style.css` | 11 KB | 20 KB |
| `index.html` | 7 KB | 10 KB |

Not counted above: three.js, its add-ons and Lenis from jsDelivr, and Hanken Grotesk from
Google. `docs/screenshots/` (2.2 MB) is not loaded by the page.

- [ ] Re-measure with `du -k assets/* fonts js css`; no `sfx` requests before "Enter with sound".

## 12. Reduced motion

Turn on "Reduce motion" in the OS (macOS: Accessibility > Display; iOS: Accessibility >
Motion) or emulate it in DevTools (Rendering > prefers-reduced-motion: reduce).

- [ ] CSS animations stop (loader mark, sound bars, scroll cue); transitions are instant.
- [ ] Lenis smooth scroll is off (native scrolling).
- [ ] Film cards do not lean with scroll and do not glitch.
- [ ] Known and not handled: the 3D camera still orbits, the sculpture still morphs and
      bursts, the lens still pulses on chapter change, the trophy still spins, the award
      counter still counts. Log any complaint against this list.

## 13. Keyboard

- [ ] Tab order: loader "Enter with sound", "or without"; then wordmark, nav links, sound
      toggle, film cards, footer buttons and links, "Inspire me again".
- [ ] Focus is visible on every stop (browser default outline; no custom style exists).
- [ ] Enter and Space activate the loader buttons and the sound toggle.
- [ ] Nav links jump to About, Work, Awards, Contact.
- [ ] Arrow keys, Page Down and Space scroll the story and chapters change.
- [ ] The trophy can be skipped (it is a canvas with `aria-hidden`, not focusable).

## 14. Links

- [ ] "Start a project" opens a mail draft to getinspired@digitallyinspiredmedia.com with
      the subject "Let’s create stuff".
- [ ] Each email button copies its address and shows "Copied" for about 1.4 s.
- [ ] `tel:+919840811180` and `tel:+919677037070` offer to call on a phone.
- [ ] Instagram, LinkedIn and YouTube open the right DIM profiles in a new tab.
- [ ] Every external link has `target="_blank"` with `rel="noopener"`.
- [ ] All eight film cards open `https://www.youtube.com/watch?v=<id>` and the videos exist.
- [ ] Wordmark and nav anchors scroll smoothly and do not add `#hash` to the URL.

## 15. Honesty checks

- [ ] `<meta name="robots" content="noindex">` is in `index.html`.
- [ ] "Unofficial concept redesign" in the loader and in the footer bar.
- [ ] Brand tile note under the grid.
- [ ] No new numbers, quotes or award titles that are not on the agency's own site
      (see `docs/CONTENT.md`).

## Known issues

- No mobile menu: under 900 px the nav is hidden and there is no replacement.
- Mute choice is not saved between visits; the audio gate shows on every load.
- iOS silent switch mutes all sound with no on-screen hint.
- Scrolling back up from the light page into chapter 5 plays a forward whoosh instead of
  `whoosh-back` (`setChapter` treats -1 to 4 as forward).
- Four one-shots fire within about half a second at the end of the story (burst,
  shimmer-long, plus a forward whoosh and shimmer when the chapter goes to -1).
- The 3D scene ignores `prefers-reduced-motion`.
- The loader counter is in an `aria-live` region and updates every frame, which some
  screen readers will read out as a stream of numbers.
- Unlit services (35% opacity) and unread about-paragraph words (22% opacity) are below
  3:1 contrast until scrolled into place.
- The clock's day count is one higher for visitors west of India time, and its
  `HH:MM:SS` is the visitor's local time of day.
- `css` treats 900 px as mobile (`max-width:900px`) while `world.js` switches to the light
  scene on resize only below 900 px (`w < 900`). At exactly 900 px the two disagree after a
  resize.
- A ninth film has no grid position on desktop (`.c1` to `.c8` only).
- The public repo logs one 404 for the commercial Fabric Grotesk font.
- Sounds not yet reviewed on phone speakers. Missing sound files fail silently.
