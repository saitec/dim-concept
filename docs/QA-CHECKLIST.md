# QA checklist

Run this before every release of the DIM concept site. Copy it into the PR or release
issue and tick as you go.

Serve the folder over HTTP (not `file://`), for example:

```sh
python3 -m http.server 5341 --directory .
```

URL flags (from `js/main.js`, they combine, for example `?skip&nogl`):

- `?skip` enters by itself when loading reaches 100%. Sound is switched on, but the browser
  holds it until the first click or tap.
- `?nogl` skips `js/world.js` and forces the no-WebGL fallback: `body.no-webgl`, flat
  gradient background, dream button hidden, both carousels as plain sideways scrollers.
- `?dream` starts dream mode just after entering.
- `?debug` puts `world` and `sound` on `window` for the console.

## 1. Browser and device matrix

Test the full pass (sections 3 to 10) on at least the first four rows. Note the version you
tested.

| | Browser | Device | WebGL | Sound |
|---|---|---|---|---|
| - [ ] | Chrome (latest) | macOS or Windows laptop | on | on |
| - [ ] | Safari (latest) | macOS laptop | on | on |
| - [ ] | Safari | iPhone, 375 to 393 px wide | on | on, ring switch on |
| - [ ] | Chrome | Android mid-range phone | on | on |
| - [ ] | Firefox (latest) | macOS or Windows | on | on |
| - [ ] | Edge (latest) | Windows | on | toggled off |
| - [ ] | Safari | iPad, portrait and landscape | on | on |
| - [ ] | Any | Any, with `?nogl` | off | on |

## 2. Load and entry

- [ ] Loader shows the crystal mark, "Unofficial concept redesign" and a counter from 000.
- [ ] Counter reaches 100 and the bottom bar fills.
- [ ] One "Enter" button appears after 100 and has keyboard focus. There is no "or without".
- [ ] "Enter": the enter sound plays, the loader fades out, sound bars in the header
      animate, `aria-pressed="true"` on `#soundToggle`.
- [ ] Screen reader: the counter is not read out; the status line reads "Loading", then
      "Loaded".
- [ ] `?skip` enters without clicking; sound starts on the first click or tap.
- [ ] Nothing behind the loader can be scrolled while it is up (`body.is-loading`).

## 3. Sound

- [ ] Header toggle off: short click, then silence within about half a second.
- [ ] Header toggle on: click, then wind and chimes fade back in.
- [ ] Buttons and links make a press sound on pointer down and a release on pointer up.
- [ ] Enter or Space on a focused link or button makes the same press and release.
- [ ] Rapid clicking gets quieter, not louder.
- [ ] Chapter changes make no sound (the lens still pulses).
- [ ] No whoosh or shimmer anywhere. The Network panel shows no request for a `whoosh-*` or
      `shimmer*` file.
- [ ] End of chapter 5: one burst, once per pass.
- [ ] Carousels: a soft tick each time the middle picture changes; the film sound when a
      picture comes forward; a release when it goes back.
- [ ] Wind rises with fast scrolling over the 3D scene; on the light page wind drops and
      chimes fade out.
- [ ] Dream mode: chimes come up, wind drops.
- [ ] Phone speakers: nothing clips or crackles, clicks are not harsh. (Not yet reviewed,
      see `docs/AUDIO.md`.)
- [ ] Mute is not remembered across reloads; every visit enters with sound on. This is
      expected behaviour today, not a bug.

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

- [ ] Section order: About, Films ("Some of our stories"), Awards, ShopOS, Brands, Contact.
- [ ] About paragraph darkens word by word as it scrolls.
- [ ] The service nearest the screen centre lights up; numbers 01 to 05 in accent.
- [ ] Clock ticks every second, shows years, months, days and time, and is labelled
      "(India time)". Change the computer's time zone and reload: the reading does not
      change (it counts on India time everywhere).
- [ ] Header is white over the films and ShopOS sections and ink over the rest of the
      light page.
- [ ] Footer bar contains "Unofficial concept redesign", the film stills note, the
      21st.dev carousel credit, the ShopOS shader credit and the sound credits.

## 6. Carousels

![Films carousel](screenshots/09-films-carousel.jpg)

Check both: films (`#films`, dark) and brands (`#brands`, light).

- [ ] First time each comes into view: thin slivers rise from below and grow into pictures,
      then the title and counter fade in.
- [ ] The lens sits in the middle: picture bent at its rim, colour split, a glowing ring
      (pink on films, crimson on brands) that shimmers.
- [ ] Drag left and right with the mouse; flick and it coasts, then snaps to a picture.
- [ ] Trackpad sideways swipe moves the row; vertical wheel over the carousel scrolls the
      page, not the row.
- [ ] Phone: sideways swipe moves the row, vertical swipe scrolls the page.
- [ ] Pictures shrink a little while the row moves fast and recover when it stops.
- [ ] The title changes with the middle picture; the counter reads "01/08" for films and
      "01/54" for brands, and loops past the end.
- [ ] Mouse over a picture shows the small "View" label following the pointer.
- [ ] Click the middle picture: it grows, the others drop away, the lens effects fade, a
      Close button appears. Click anywhere or Close: everything comes back.
- [ ] Click a side picture: it slides to the middle, then comes forward.
- [ ] Films only: a forward film shows "Watch the film", which opens the right YouTube video
      in a new tab.

      ![A film brought forward](screenshots/10-film-forward.jpg)

- [ ] Film stills are frames from each film (no YouTube thumbnail text), sharp at 1280 x 720.
- [ ] Brands: the note under the carousel reads "54 brands. Each picture is an illustration
      made for this concept, not a client campaign."

![Brands carousel](screenshots/13-brands-carousel.jpg)

## 7. Awards

![Awards](screenshots/11-awards-laurels.jpg)

- [ ] Heading counts up to "150+ awards, and counting" once, when the laurels come into view.
- [ ] Seven gold laurels rise in one after another, and their leaves grow in from the base.
- [ ] Each laurel shows the show (small caps), the award title and the year, matching
      `WINS` in `js/data.js`.
- [ ] Laurels wrap onto more rows on narrow screens without overlapping.
- [ ] "Also from IMA South · Foxglove · ABBY · Pepper · Big Bang · LOA" under them.

## 8. ShopOS section

![ShopOS](screenshots/12-shopos-studio.jpg)

- [ ] Dark section with the ShopOS wordmark, "Digitally Inspired is a ShopOS studio.", the
      ShopOS line and "Alongside Herd Unherd, Content Factory, Crafeed, 4Lunches, KTLG and
      Sloosh."
- [ ] The glowing white ShopOS mark fades in: on the right with a soft left edge on desktop,
      full width at the top with a soft bottom edge on phones. It shows no controls.
- [ ] Network: `shopos/index.html?embed#embed` loads only as the section gets near, not on page load.
- [ ] In the hosted artifact too, the frame shows only the glowing mark (no ShopOS header or dock). The artifact host drops `?embed`, so this proves `#embed` works.
- [ ] Arriving at the section makes the glow surge; it keeps drifting between states.
- [ ] Scrolled well away, the frame stops drawing (check CPU or the frame's Performance
      track) and starts again on return.
- [ ] The frame cannot be clicked, and Tab does not stop on anything inside it (the frame is `inert`, and embed mode hides the shader's surge button).
- [ ] "Meet ShopOS" opens https://shopos.ai in a new tab.

## 9. Dream mode

![Dream mode](screenshots/16-dream-mode.jpg)

- [ ] Header "Dream" button (moon) starts it from anywhere on the page.
- [ ] The page jumps to the top, the header, headlines and scroll cue fade out, and the
      caption "Dream mode. Drift with the camera." shows with a "Wake up" button, which has
      focus. The caption fades after a few seconds.
- [ ] The camera drifts on its own from the crystal through every shape to the ring and back
      (about 90 s a loop), slowly orbiting; the world moves at about half speed with a soft
      rose and lilac wash. No burst, no fade to white.
- [ ] Wheel and touch do not scroll the page while dreaming.
- [ ] "Wake up" and Escape both end it and return to the exact scroll position you left.
- [ ] `?dream` starts it by itself just after entering.
- [ ] Without WebGL (`?nogl`) the Dream button is not shown.

## 10. Mobile menu

- [ ] Under 900 px the nav is replaced by a round menu button; the Dream button shows the
      moon only.
- [ ] The menu button opens a full-screen sheet with About, Work, Awards, ShopOS, Contact in
      large serif type; its two bars turn into a cross; the header turns ink.
- [ ] `aria-expanded` on `#menuBtn` follows the sheet.
- [ ] A link closes the sheet and scrolls to its section. Escape also closes it.
- [ ] At 901 px and wider the menu button is gone and the nav is inline.

## 11. Images

- [ ] All 54 brand tiles and 8 film stills exist. Paste in the console (top-level `await`
      works in Chrome and Firefox):

```js
const {CLIENTS,FILMS}=await import(new URL('js/data.js',location.href));const slug=n=>n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const urls=[...CLIENTS.map(n=>`assets/brands/${slug(n)}.webp`),...FILMS.map(([id])=>`assets/films/${id}.webp`)];Promise.all(urls.map(u=>fetch(u,{method:'HEAD'}).then(r=>r.ok,()=>false))).then(a=>console.log(a.length+' images, '+a.filter(x=>!x).length+' broken'))
```

Expected: `62 images, 0 broken`.

- [ ] After scrolling to the bottom, no `<img>` on the page is broken (with `?nogl` this
      covers the flat carousels too):

```js
[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)
```

Expected: `[]`.

## 12. Layout at 375 px

![Mobile](screenshots/18-mobile.jpg)

- [ ] DevTools device mode, 375 x 812. Scroll the whole page.
- [ ] No horizontal overflow. `body` has `overflow-x:hidden`, which can hide the problem,
      so check elements directly:

```js
[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1}).map(e=>e.tagName+'.'+e.className)
```

Expected: `[]`. Run it while the light page is on screen. If a match is a headline letter
(`SPAN.ch`) mid-animation inside `.story__sticky`, that parent has `overflow:hidden` and it
is not real overflow; anything else is.

- [ ] Headlines fit; menu, Dream and sound buttons are tappable.
- [ ] Carousels fit the screen width; pictures are not cropped by the edges at rest.
- [ ] Laurels wrap; their text stays inside the wreath.
- [ ] ShopOS: the mark sits at the top, the copy below it, nothing overlaps.
- [ ] Long email addresses in the footer break rather than overflow.
- [ ] Check again at exactly 900 px and 901 px (the breakpoint).

## 13. WebGL on and off

- [ ] WebGL on: no `[world] no WebGL` or `[carousel]` warning in the console.
- [ ] `?nogl`: flat violet gradient behind the story, chapter text still readable, Dream
      button hidden, no console errors other than the expected warning
      `[world] no WebGL, using the flat background: forced fallback`.
- [ ] `?nogl`: both carousels are plain sideways scrollers of pictures with captions; film
      pictures open YouTube.
- [ ] Real no-WebGL (Chrome with hardware acceleration off): same result as `?nogl`.
- [ ] Context loss: with `?debug`, run
      `world.renderer.getContext().getExtension('WEBGL_lose_context').loseContext()`. The
      page switches to the flat gradient and leaves dream mode if it was on.
- [ ] Phone frame rate: scroll the story on the Android test phone; it should not stall
      for more than a moment at chapter changes.

## 14. Console and network

- [ ] No errors in the console on load, through the story, on the light page and at reveal.
- [ ] Expected and acceptable: one 404 for `fonts/Fabric-Grotesk-Variable-VF.ttf` in the
      public repo (the commercial font is not committed; Hanken Grotesk takes over).
- [ ] three.js 0.170.0, Lenis 1.1.18 and GSAP 3.12.5 load from cdn.jsdelivr.net; Hanken
      Grotesk from fonts.googleapis.com.
- [ ] All 9 files in `assets/sfx/` return 200 after "Enter". A missing one logs
      `[sound] could not load assets/sfx/NAME.mp3`.
- [ ] All 8 `assets/films/*.webp` return 200.
- [ ] `shopos/index.html?embed`, `shopos/shaders.js`, `shopos/app.js` and the Geist fonts
      return 200 once the ShopOS section is near.

## 15. Lighthouse

Run Lighthouse in Chrome, mobile preset, on the deployed URL, in an incognito window.
These are targets, not measured results. Record the real numbers in the release notes.

- [ ] Performance 60 or higher (heavy WebGL scene; do not trade the scene for score).
- [ ] Accessibility 90 or higher. Best practices 90 or higher.
- SEO is not tracked: the page is `noindex` on purpose.

- [ ] Largest Contentful Paint under 4 s on mobile.
- [ ] Cumulative Layout Shift under 0.1 (carousels have a fixed height; check the font swap).

## 16. Asset weight budget

Measured with `du -k` (folders) and `wc -c` (single files) on 21 Dec 2026:

| Folder or file | Now | Budget |
|---|---:|---:|
| `assets/brands/` (54 WebP, 480 x 600, 38 to 67 KB each) | 2,868 KB | 3,000 KB |
| `assets/films/` (8 WebP, 1280 x 720, 29 to 144 KB each) | 464 KB | 1,300 KB |
| `assets/sfx/` (9 MP3) | 1,768 KB | 2,000 KB |
| `fonts/GLF-Amara-VF.ttf` | 60 KB | 80 KB |
| `fonts/Fabric-Grotesk-Variable-VF.ttf` (local only, not in repo) | 248 KB | |
| `js/` (5 files) | 96 KB | 80 KB (over) |
| `css/style.css` | 17 KB | 20 KB |
| `index.html` | 8 KB | 10 KB |
| `shopos/` (study, fonts, wordmark; loaded near the ShopOS section) | 128 KB | |

Not counted above: three.js, its add-ons, Lenis and GSAP from jsDelivr, and Hanken Grotesk
from Google. `docs/screenshots/` (about 2.0 MB) is not loaded by the page.

- [ ] Re-measure with `du -k assets/* fonts js css shopos`; no `sfx` requests before "Enter".
- [ ] `js/` is over its 80 KB budget since `carousel.js` was added: raise the budget or trim.

## 17. Reduced motion

Turn on "Reduce motion" in the OS (macOS: Accessibility > Display; iOS: Accessibility >
Motion) or emulate it in DevTools (Rendering > prefers-reduced-motion: reduce).

- [ ] CSS animations stop (loader mark, sound bars, scroll cue); transitions are instant.
- [ ] Lenis smooth scroll is off (native scrolling).
- [ ] The camera jumps between chapter views instead of gliding; the sculpture changes
      shape at once, does not spin or bob, and does not burst; no lens pulse or colour
      split. The end of the story still fades to the page colour.
- [ ] No burst sound.
- [ ] Carousels: no rise-and-grow entry, titles show at once, the ring does not shimmer.
- [ ] Award count shows 150 at once; laurels appear without growing.
- [ ] The ShopOS glow moves at about a third of its speed.
- [ ] Known and not handled: grass, petals, fireflies, water and clouds still move; the
      pointer still nudges the camera; dream mode can still be started. Log any complaint
      against this list.

## 18. Keyboard

- [ ] Focus ring (2 px crimson outline) is visible on every stop; a focused carousel shows
      an inset crimson ring.
- [ ] Tab order: loader "Enter"; then wordmark, nav links (desktop) or menu button (phones),
      Dream, sound toggle; films carousel (plus "Watch the film" and Close while a film is
      forward); "Meet ShopOS"; brands carousel; "Start a project", footer buttons and links;
      "Inspire me again".
- [ ] Enter and Space activate the loader button, the toggles and the menu button.
- [ ] Nav links jump to About, Work, Awards, ShopOS, Contact.
- [ ] Arrow keys, Page Down and Space scroll the story and chapters change.
- [ ] Focused carousel: Left and Right step one picture (several quick presses move several
      pictures); Enter or Space brings the middle one forward or puts it back; Escape puts
      it back. A screen reader announces "Title, n of N" on each move.
- [ ] Dream: "Wake up" has focus while dreaming; Escape ends dream mode.
- [ ] Escape closes the mobile menu.
- [ ] Screen reader reads each chapter headline as one line, not letter by letter.

## 19. Links

- [ ] "Start a project" opens a mail draft to getinspired@digitallyinspiredmedia.com with
      the subject "Let’s create stuff".
- [ ] Each email button copies its address and shows "Copied" for about 1.4 s.
- [ ] Where the clipboard is not allowed (for example over plain `http://` on a LAN address),
      the button does not say "Copied"; it selects the address instead.
- [ ] `tel:+919840811180` and `tel:+919677037070` offer to call on a phone.
- [ ] Instagram, LinkedIn and YouTube open the right DIM profiles in a new tab.
- [ ] Every external link has `target="_blank"` with `rel="noopener"`.
- [ ] All eight films open `https://www.youtube.com/watch?v=<id>` ("Watch the film") and the
      videos exist.
- [ ] Wordmark and nav anchors scroll smoothly and do not add `#hash` to the URL.

## 20. Honesty checks

- [ ] `<meta name="robots" content="noindex">` is in `index.html`.
- [ ] "Unofficial concept redesign" in the loader and in the footer bar.
- [ ] Brand illustration note under the brands carousel.
- [ ] No new numbers, quotes or award titles that are not on the agency's own site
      (see `docs/CONTENT.md`).

## Known issues

- Mute choice is not saved between visits; every visit enters with sound on.
- iOS silent switch mutes all sound with no on-screen hint.
- With `?skip`, sound stays silent until the first click or tap.
- Each carousel plays one soft tick the first time it comes on screen, before anything
  moves (it reports its first picture twice).
- If a carousel's own WebGL context is lost, it freezes on its last frame instead of turning
  into the flat scroller.
- Under reduced motion the meadow, petals, fireflies, water and clouds still move, and dream
  mode is still offered.
- Unlit services (50% opacity, about 3.3:1) are just above, and unread about-paragraph
  words (42% opacity, about 2.7:1) are below, 3:1 contrast until scrolled into place.
- `js/` is over its weight budget (96 KB against 80 KB).
- The public repo logs one 404 for the commercial Fabric Grotesk font.
- Sounds not yet reviewed on phone speakers.
