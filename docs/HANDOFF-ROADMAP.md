# Handoff and roadmap

What exists, what is unproven, and what to build next, in order. Each item says what "done" looks like, so it can become an issue as it stands.

## Where it stands (21 Dec 2026)

| Area | State | Proven how |
|---|---|---|
| 3D story (5 chapters, burst, reveal) | Working | Desktop Chrome with WebGL. Screenshots in `docs/screenshots/` |
| Content page (about, work, awards, clients, contact) | Working | Desktop Chrome, and 375 px with no WebGL |
| Sound (15 recorded files) | Wired and decoding | All 15 fetched with status 200 and decoded in Chrome. **Not yet judged by ear on phone speakers** |
| Brand tiles (54) | Done | 0 broken images; checked by eye on two contact sheets |
| No-WebGL fallback | Working | `?nogl`, and a browser with no WebGL |
| Safari, Firefox, iOS, Android | **Untested** | n/a |
| Performance on mid-range phones | **Unmeasured** | n/a |
| Accessibility | Partly done | Reduced motion turns off Lenis smoothing and card wobble. No full audit yet |

## Now: before showing it to the agency

### 1. Real-device pass
Test on an iPhone (Safari) and a mid-range Android (Chrome), on Wi-Fi and on 4G.
**Done when:** the story scrolls at a steady frame rate, there's sound on both phones after tapping "Enter with sound", and there are no layout breaks. Record frame rate with the Performance panel or `chrome://tracing` on Android, and note the results in [QA checklist](QA-CHECKLIST.md).

### 2. Sound review by ear
Have one person listen to every sound on laptop speakers, headphones and a phone speaker. The burst and the whooshes are the likeliest to be too loud.
**Done when:** each sound has a volume in the table in [Audio](AUDIO.md), agreed by someone who did not pick the sounds.

### 3. Performance tiers
`js/world.js` scales bead and blade counts by a quality factor `q`. Check what `q` is on a real phone, and whether it drops when the frame rate drops.
**Done when:** a mid-range Android holds 50+ fps through chapter 5 and the reveal. If it can't, lower the meadow count first, then bloom resolution, then bead count.

### 4. Swap TTF for WOFF2
Convert `fonts/*.ttf` to subsetted `woff2` (Latin plus the punctuation in use: ’ · —).
**Done when:** the fonts are under 40 KB each and `@font-face` points at `woff2` with `ttf` as fallback.

### 5. Film thumbnails to WebP
`assets/films/*.jpg` adds up to 1.1 MB for 8 images.
**Done when:** they are webp at the size the cards draw them, about 120 KB in total.

## Next: if the agency is interested

### 6. Case-study pages
The eight film cards link out to YouTube now. Give each one a page: the film embedded, the brief, what was made, and the result **as the agency states it**. Never write results we do not have.
**Done when:** `/work/<slug>/` pages exist, each card links to its page, and the 3D world shows behind the case header (one scene, a different camera key).

### 7. Real client imagery
Replace bead tiles with real campaign stills, but only the ones the agency has rights to show. Keep the bead look for clients with no imagery, so the grid still reads as one set.
**Done when:** each tile is either a real image the agency supplied or a bead tile labelled as an illustration.

### 8. Content in a CMS
All content is in `js/data.js` (43 lines). Before you reach for a CMS, check whether the agency would rather edit a JSON file in GitHub's web editor. For most agencies that is enough.
**Done when:** someone at the agency can add a client or award without a developer.

### 9. Contact form
The footer has mailto and tel links now. A form would need a backend (Formspree, Netlify Forms, or their own).
**Done when:** a sent form reaches their inbox, shows a clear success state, and plays the `release` sound on submit.

### 10. Remove the concept markers
Only once the agency approves: remove `noindex`, the "Unofficial concept redesign" lines and the illustration notes, in one commit.
**Done when:** that commit is reviewed by someone from the agency.

## Later: polish

11. **An Open Graph image.** Use the chapter 1 frame at 1200×630, so links shared in Slack and WhatsApp show the lake.
12. **Favicon set.** Add apple-touch-icon and 32/192/512 PNGs from `assets/mark.svg`.
13. **Self-host three.js.** Pin it in `vendor/`, so a CDN outage or block doesn't kill the 3D.
14. **Preload the first chapter.** Measure time to first 3D frame and start the sky shader compile during the loader.
15. **Keyboard scroll between chapters.** Arrow keys or Page Down move one chapter at a time while inside the story.
16. **A full accessibility audit.** WCAG 2.1 AA, with focus styles on cards and a skip link past the 3D story.
17. **Analytics.** Count how far people scroll (chapter reached, reveal reached) and how many enter with sound. Use privacy-friendly analytics with no cookie banner.

## Known rough edges

- On GitHub Pages the console shows one 404 for `fonts/Fabric-Grotesk-Variable-VF.ttf`, because the licensed file is kept out of the repo. That is expected.
- The trophy canvas hides when WebGL is unavailable. The awards list still shows.
- The hosted artifact preview and GitHub Pages are updated separately (see [Deploy](DEPLOY.md)).

## Bug list (found while writing these docs, not fixed yet)

Each one is small and self-contained, so it is a good first ticket.

| # | Where | Problem | Fix |
|---|---|---|---|
| B1 | `js/main.js` `setChapter` | Any move to or from chapter -1 counts as forward. Scrolling back up from the light page into chapter 5 plays a forward whoosh, not `whoosh-back`. | Treat `-1` as "after the last chapter" when the user leaves at the bottom, and "before the first" at the top. |
| B2 | `js/main.js` burst + chapter exit | Leaving chapter 5 fires a whoosh and a shimmer right after the burst and the long shimmer: four one-shots in about half a second. | Skip the chapter-exit whoosh within about 800 ms of the burst. |
| B3 | `js/main.js` clock | `FOUNDED` is midnight India time, but the day count uses the visitor's local date, so it reads one day high west of India. HH:MM:SS shows the visitor's time of day, not elapsed time. | Compute elapsed time as `Date.now() - FOUNDED` and split it into days, hours, minutes and seconds. |
| B4 | `index.html` loader | The percentage sits in `aria-live="polite"` and updates every frame, which floods screen readers. | Drop `aria-live` from the number; announce "Loaded" once. |
| B5 | CSS vs `js/world.js` | CSS switches layout at `max-width:900px`, but `world.js` uses `w < 900`. At exactly 900 px they disagree. | Use the same test in both (`w <= 900`). |
| B6 | `js/main.js`, `index.html` | "150" awards appears in three places, and "54 brands" is typed into the heading. Neither comes from `data.js`. | Put `AWARDS_TOTAL` in `data.js`, and build the brand count from `CLIENTS.length`. |
| B7 | `css/style.css` | Only 8 film card positions (`.c1`–`.c8`). A 10th service would be numbered "010". | Lay out cards with a pattern that repeats. Pad numbers with `String(i).padStart(2,'0')`. |
| B8 | header | Under 900 px the nav is hidden, and nothing replaces it. | Add a small menu sheet with the four links. |
| B9 | CSS | No focus style is defined, so you see the browser's default outline. | Add a `:focus-visible` ring in `--accent`. |
| B10 | `.services`, `.what__para` | Unlit services are about 2.2:1 contrast, and the not-yet-read words in the about paragraph about 1.6:1. That is a deliberate effect, but it fails WCAG. | Raise the unlit opacity to about 0.45, or use real text colour plus a highlight for the active item. |
| B11 | `js/audio.js` | A missing sound file is swallowed by an empty `.catch`, so the console shows nothing. | `console.warn` the file name. |
| B12 | `js/main.js` brand `<img>` | The tags say 400×500, but the files are 480×600 (same ratio, so it is harmless). | Change the attributes to 480×600. |
| B13 | `assets/mark.svg` | It duplicates the crystal shape in `index.html`'s `<symbol>`, so a logo change must be made twice. | Generate one from the other, or note it in the PR template. |
| B14 | reduced motion | CSS animations and smooth scroll stop, but the 3D camera, morphs, burst, lens pulse, trophy spin and award counter still move. | When `REDUCED`, jump the camera between chapter keys and skip the burst. |
| B15 | sound toggle | Mute is not saved. The loader asks every visit. | Save the choice in `localStorage` and skip the gate on return visits. |
| B16 | `js/world.js` flowers | The comment says flower centres are "bright enough to bloom", but colour `(1.25, .95, .45)` has a luminance of about 0.98, below the 1.0 bloom threshold. | Push the centre colour above 1.0, or drop the claim. |
| B17 | `js/world.js` easing | `mouseS.lerp(0.05)`, the burst ease `.15` and `setGust`'s `.1` run per frame, so they move faster on 120 Hz screens. | Scale by delta time: `1 - Math.pow(1 - k, dt * 60)`. |
| B18 | `js/world.js` `render()` | Creates a `Raycaster`, a `Plane` and three `Vector3`s every frame. | Create them once and reuse them. |
| B19 | `js/main.js` boot | If `makeTrophy()` throws after the world started, the page drops to the no-WebGL fallback and leaves the world renderer running in the background. | Put the trophy in its own try/catch and hide only the trophy on failure. |
| B20 | footer copy buttons | "Copied" shows even when the clipboard write failed (for example on plain `http://`). | Show it only when the promise resolves; otherwise select the text. |
| B21 | WebGL | No `webglcontextlost` handling and no `dispose()`. A lost GPU context leaves a frozen frame. | Listen for context loss and fall back to the gradient. |
| B22 | keyboard | Press and release sounds fire on pointer events only, so keyboard activation is silent. | Also play them on `keydown` Enter/Space on buttons and links. |
| B23 | story headlines | Headlines are split into one span per letter with no `aria-label`, so some screen readers spell them out. | Put the full line in `aria-label` on the heading and `aria-hidden` on the spans. |

## How to work on it

- Small PRs, one area at a time (3D, sound, content, layout).
- Run the [QA checklist](QA-CHECKLIST.md) before asking for review. Attach a before/after screenshot for anything visual.
- Read [Decisions](DECISIONS.md) before undoing anything. Most choices came from direct client feedback.
- Keep the honesty rules in [Content](CONTENT.md): no invented results, testimonials or awards.
