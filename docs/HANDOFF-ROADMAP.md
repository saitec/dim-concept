# Handoff and roadmap

What exists, what is unproven, and what to build next, in order. Each item says what "done" looks like, so it can become an issue as it stands.

## Where it stands (21 Dec 2026, round 5)

| Area | State | Proven how |
|---|---|---|
| 3D story (5 chapters, burst, reveal) | Working | Desktop Chrome with WebGL. Screenshots in `docs/screenshots/` |
| Films and brands carousels | Working | Desktop Chrome: drag, arrow keys, click to bring forward, "Watch the film". 375 px with WebGL. Flat fallback with no WebGL |
| Awards laurels, ShopOS section | Working | Desktop Chrome and 375 px. The ShopOS frame hides its own WebGL notice when there's no WebGL |
| Dream mode | Working | Desktop Chrome: button, `?dream`, Esc and "Wake up" |
| Sound (9 recorded files) | Wired and decoding | No console warnings in Chrome. **Not yet judged by ear on phone speakers** |
| No-WebGL fallback | Working | `?nogl`, and a browser with no WebGL |
| Safari, Firefox, iOS, Android | **Untested** | n/a |
| Performance on mid-range phones | **Unmeasured** | Three WebGL contexts can be live at once (world, a carousel, the ShopOS frame); off-screen ones stop drawing |
| Accessibility | Better, not audited | Focus ring, keyboard sounds, reduced motion in the 3D, heading labels. No full WCAG audit yet |

**Overall: halfway there.** The parts work; the feeling isn't there yet. The bar is [emotion-agency.com](https://emotion-agency.com), and the goal is to go further than it. The README's "Status" section lists the six gaps found side by side on 21 Dec 2026. The biggest is that the world should stay behind every section instead of giving way to flat pages after the burst.

## First: the ShopOS presence

The ShopOS section runs the heat-mark form of the shader at about 150 px, with the study's "dawn" colours, a state change every 5.2 s and a fake voice level. The ShopOS guide in the Warehouse asks for the glass orb at that size, lilac, no looping and no fake voice. [SHOPOS-SHADER.md](SHOPOS-SHADER.md) explains how the real one is built and gives three ways to fix it. Option A (the glass orb from `saitec/shopos-presence`) is recommended.

## Now: before showing it to the agency

### 1. Real-device pass
Test on an iPhone (Safari) and a mid-range Android (Chrome), on Wi-Fi and on 4G.
**Done when:** the story scrolls at a steady frame rate, there's sound on both phones after tapping "Enter", and there are no layout breaks. Record frame rate with the Performance panel or `chrome://tracing` on Android, and note the results in [QA checklist](QA-CHECKLIST.md).

### 2. Sound review by ear
Have one person listen to every sound on laptop speakers, headphones and a phone speaker. The burst and the carousel tick are the likeliest to be too loud or too often.
**Done when:** each sound has a volume in the table in [Audio](AUDIO.md), agreed by someone who did not pick the sounds.

### 3. Performance tiers
`js/world.js` scales bead and blade counts by a quality factor `q`. Check what `q` is on a real phone, and whether it drops when the frame rate drops.
**Done when:** a mid-range Android holds 50+ fps through chapter 5 and the reveal. If it can't, lower the meadow count first, then bloom resolution, then bead count.

### 4. Swap TTF for WOFF2
Convert `fonts/*.ttf` to subsetted `woff2` (Latin plus the punctuation in use: ’ · —).
**Done when:** the fonts are under 40 KB each and `@font-face` points at `woff2` with `ttf` as fallback.

### 5. Carousel load
Each carousel loads all its textures when it mounts: 54 brand tiles at 480×600.
**Done when:** the brand carousel loads the five nearest tiles first and the rest while idle, and its first frame shows in under a second on 4G.

## Next: if the agency is interested

### 6. Case-study pages
The eight films link out to YouTube now. Give each one a page: the film embedded, the brief, what was made, and the result **as the agency states it**. Never write results we do not have.
**Done when:** `/work/<slug>/` pages exist, "Watch the film" goes to its page, and the 3D world shows behind the case header (one scene, a different camera key).

### 7. Real client imagery
Replace bead tiles with real campaign stills, but only the ones the agency has rights to show. Keep the bead look for clients with no imagery, so the carousel still reads as one set.
**Done when:** each tile is either a real image the agency supplied or a bead tile labelled as an illustration.

### 8. Content in a CMS
All content is in `js/data.js` (53 lines). Before you reach for a CMS, check whether the agency would rather edit a JSON file in GitHub's web editor. For most agencies that is enough.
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
16. **A full accessibility audit.** WCAG 2.1 AA, with a skip link past the 3D story and a screen-reader pass over both carousels.
17. **Analytics.** Count how far people scroll (chapter reached, reveal reached) and how many enter with sound. Use privacy-friendly analytics with no cookie banner.

## Known rough edges

- On GitHub Pages the console shows one 404 for `fonts/Fabric-Grotesk-Variable-VF.ttf`, because the licensed file is kept out of the repo. That is expected.
- Without WebGL the carousels are plain sideways scrollers, and the ShopOS section shows only text and the mark's glow is gone.
- `?skip` enters without a click, so the browser holds sound until the first click on the page.
- The hosted artifact preview and GitHub Pages are updated separately (see [Deploy](DEPLOY.md)).

## Bug list, round 4

Logged in round 4 while writing these docs. Fixed in round 5 unless the status says otherwise.

| # | Problem | Status |
|---|---|---|
| B1 | Scrolling back up into chapter 5 played a forward whoosh. | Gone: there are no chapter sounds now. |
| B2 | Leaving chapter 5 stacked four sounds in half a second. | Gone: only the burst plays. |
| B3 | The "since 2015" clock used the visitor's local date and time. | Fixed: it counts on India time wherever you are, and says "(India time)". |
| B4 | The loader % was `aria-live`, which floods screen readers. | Fixed: the % is hidden from screen readers; a status line says "Loaded" once. |
| B5 | CSS used `max-width:900px`, `world.js` used `w < 900`. | Fixed: both use `<= 900`. |
| B6 | "150" and "54 brands" were typed in by hand. | Fixed: `AWARDS_TOTAL` and `CLIENTS.length` from `data.js`. |
| B7 | Only 8 card positions, and service numbers weren't padded. | Fixed: cards are replaced by the carousel; numbers use `padStart`. |
| B8 | No navigation under 900 px. | Fixed: a menu button opens a full-screen sheet; Esc closes it. |
| B9 | No focus style. | Fixed: `:focus-visible` ring in the accent colour. |
| B10 | Unlit services and unread words failed contrast. | Fixed: raised to 0.5 and 0.42 opacity. |
| B11 | A missing sound file failed silently. | Fixed: `console.warn` with the file name. |
| B12 | Brand `<img>` sizes didn't match the files. | Gone: brands are textures in the carousel; the fallback uses 480×600. |
| B13 | The crystal shape was duplicated in `index.html` and `mark.svg`. | Fixed: the page uses `<use href="assets/mark.svg#crystal">`. |
| B14 | Reduced motion didn't reach the 3D. | Fixed: camera jumps between chapters, no burst, no spin, no colour split, instant counter. |
| B15 | Mute was not saved. | Won't do for now: round 5 asked to always enter with sound. |
| B16 | Flower centres didn't reach the bloom threshold. | Fixed: centre colour (1.45, 1.1, .52). |
| B17 | Per-frame easings ran faster on 120 Hz screens. | Fixed: scaled by frame time. |
| B18 | `render()` made new objects every frame. | Fixed: made once and reused. |
| B19 | A trophy failure dropped the whole page to the fallback. | Gone: the trophy is removed. |
| B20 | "Copied" showed even when copying failed. | Fixed: shown only on success; otherwise the text is selected. |
| B21 | A lost GPU context left a frozen frame. | Fixed: falls back to the gradient. The carousels also handle it. |
| B22 | Keyboard clicks were silent. | Fixed: Enter and Space on links and buttons play press and release. |
| B23 | Headlines split into letters were spelled out by screen readers. | Fixed: full line in `aria-label`, letters `aria-hidden`. |

Found and fixed during round 5 testing:

- Arrow keys pressed quickly in a carousel moved only one step.
- The ShopOS frame showed a seam at its left edge, and a "needs WebGL 2" notice when there was no WebGL.
- Dream mode started too close to the sculpture.
- After waking from dream mode, the story camera stayed turned by however far the dream orbit had gone.
- Each carousel played a stray tick the first time it came on screen.
- A carousel that lost its GPU context froze instead of turning into the plain scroller.
- The ShopOS frame had a button you could tab into, and it missed its first pause message.
- With `?skip`, a key press didn't start the sound.

## How to work on it

- Small PRs, one area at a time (3D, sound, content, layout).
- Run the [QA checklist](QA-CHECKLIST.md) before asking for review. Attach a before/after screenshot for anything visual.
- Read [Decisions](DECISIONS.md) before undoing anything. Most choices came from direct client feedback.
- Keep the honesty rules in [Content](CONTENT.md): no invented results, testimonials or awards.
