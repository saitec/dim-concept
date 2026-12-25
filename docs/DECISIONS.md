# Decisions

Why the site is the way it is. Read the entry before you undo one of these. Each entry gives the decision, the reason, and what would make it worth changing.

The brief, in the client's words, across four rounds:

1. "Completely redo it into a website that is a lot more like the emotion one… with the audio, the WebGL, the effects, everything. Keep some subtle colors and language. All the awards."
2. "Remove a lot of the intro text, the unnecessary slop… Make this even bolder, crazier, better… simple, easy to understand, but so immersive."
3. "The font… seems to be very faint. Make the font twice or even thrice the boldness."
4. "The gradients in the button, the text is also not easy for me to read… Change the audio… Don't use Claude to generate sounds at all… The bottom portion, the grass… can become way more comprehensive… Generate newer images… for all of the brands… one sort of visual aesthetic."
5. "Go to 21st Dev. Understand how a warped, beautiful carousel can be put together… Add a dream mode… none of the swoosh sounds… should exist… We work with the biggest brands in the world… their awards have not been showcased… this is a ShopOS studio… Always enter with sound."

---

## The lake voyage (25 Dec 2026)

These replace decisions 3 (beads), 10 (meadow) and parts of 1 and 18 below.

**One idea for the whole page.** A lamp crosses a dark lake and everything it passes wakes. The lamp is the agency's own crystal. *Why:* the 3D was found not good enough, and round 5 had already asked for the world to stay behind every section. One story does both.

**Real objects with a home, not abstract shapes.** Temple tank, filter coffee, lotus, kolam, horn-flowers, gopuram. *Why:* each is the agency's own line taken literally, in the place it comes from (Chennai).

**Light is baked in two layers.** Night sky and own lamps are separate, so a place can go from dark to lit with correct shadows. *Why:* it looks path traced and costs one texture read.

**The film and brand rows are see-through.** *Why:* a solid dark panel would cut the lake in two.

**Everything ships in the folder.** *Why:* the 3D used to vanish when jsDelivr was blocked.

**No new sounds.** Dropping a lamp plays the recorded release sound that was already there. *Why:* recorded sounds only, no swooshes.

## 1. Static files, no framework, no build

**Decision.** One `index.html`, one CSS file and four ES modules. three.js and Lenis load through an import map from jsDelivr.

**Why.** The whole site is one page about 1,400 lines long. A framework would add a toolchain and gain little. Anyone can open it with `python3 -m http.server`, and Pages hosts it with no CI.

**Revisit when** the site grows past one page (case-study pages, a CMS) or the team needs TypeScript. Vite with vanilla TS is the smallest step up. The modules port over as they are.

## 2. One WebGL canvas for the whole story

**Decision.** A single fixed `<canvas>` renders the sky, lake, meadow and sculpture. Scroll position drives the camera and the sculpture's shape. The content page scrolls over it on a light background.

**Why.** It is the emotion-agency pattern: one continuous world, not a stack of separate scenes. One renderer is cheaper than several, and one camera path keeps the motion continuous.

**Revisit when** a section needs its own 3D and you are tempted to add a second full renderer. The two carousels each have a small canvas that stops drawing when off screen, and the ShopOS shader runs in a frame that is paused off screen. Keep extra canvases that small and that lazy.

## 3. The sculpture is beads, not a mesh

**Decision.** 22k instanced spheres move between point sets for crystal → cube → heart → sphere → torus, then burst.

**Why.** Beads can morph between any two shapes, with no matching topology needed. The same beads at a new size are the site's visual signature, and the brand tiles use the same idea (decision 9).

**Revisit when** a target device can't hold the frame rate. Lower the bead count first (see [WebGL world](WEBGL-WORLD.md)). Keep the beads.

## 4. Five chapters, one line each

**Decision.** Each chapter is one headline. The only extra line is a small one in chapter 1 ("150+ awards · Chennai · Bengaluru · Kochi").

**Why.** Round 2 asked to cut the intro text. Every line is the agency's own phrase from their current site. "One part tenacity, one part coffee" and "Let's make a whole lot of noise" carry their voice better than any paragraph.

**Revisit when** the agency gives new lines. Keep one per chapter.

## 5. Solid buttons, one accent colour

**Decision.** Buttons are solid ink (`#24102F`) and turn accent (`#C8124F`) on hover. No gradient buttons, no gradient text.

**Why.** Round 4: the gradient pills and gradient words were hard to read. Over the 3D scene the colour behind them keeps changing, so only a solid fill stays readable everywhere.

**Revisit** never for text. A gradient can live in the 3D world, which is full of them.

## 6. Heavy type weights

**Decision.** Display 650, body 500, labels 650 (`--display`, `--text`, `--label` in `css/style.css`).

**Why.** Round 3: the first draft used light weights, and they read faint over the bright sky. Both fonts are variable, so the weights cost no extra files.

**Revisit when** a designer wants contrast between weights. Change the three variables, not single rules.

## 7. A dark scrim under story headlines

**Decision.** `.story__sticky::before` and `.reveal::before` fade from about 62% dark violet at the bottom to clear. Headlines also get a soft text shadow.

**Why.** The sky behind the headlines is pale pink, and white type on it failed contrast. The scrim is a gradient on the background, not on the text, so it doesn't clash with decision 5.

**Revisit when** the sky palette changes. Check contrast again on the brightest frame (the sun sits behind chapter 1).

## 8. Recorded sounds only, never synthesised

**Decision.** Every sound is a recorded file in `assets/sfx/`. `js/audio.js` only decodes and plays buffers. There are no oscillators and no generated noise.

**Why.** Round 4: "Don't use Claude to generate sounds at all." The earlier drafts made the ambience and several UI sounds in code, and they sounded thin. The files now come from the Wyzowl SFX kit (CC0) and the Oculus Audio Pack (CC BY 4.0). Round 5 removed the whooshes and shimmers too ("none of the swoosh sounds… should exist"), so chapter changes are silent.

**Revisit** only with recorded replacements. Never put WebAudio synthesis back. If a sound needs variety, use rate and gain drift on a recording; `play()` already does this.

## 9. One look for all 54 brand tiles

**Decision.** Every client gets a bead sculpture of an object linked to the brand, on the same stone plinth and violet wall. No logos.

**Why.** Round 4 asked for "one sort of visual aesthetic" across all brands. Real logos or campaign images would look like we claim the work, and we have no rights to them. The beads echo the 3D sculpture. See [Brand tiles](BRAND-TILES.md).

**Revisit when** the agency adopts the site and gives real case images. Keep the note under the grid as long as illustrations remain.

## 10. A meadow at the end, not flat grass

**Decision.** The final reveal sits in a meadow of about 150k instanced blades in three kinds: grass, reeds and flower stems. Flower heads, wind and gusts are all done on the GPU.

**Why.** Round 4: the closing grass looked flat and too close to the camera. The meadow has depth: dense near the camera, reeds on the shore, flower patches in the distance.

**Revisit when** a phone drops frames at the reveal. The blade count is scaled by the quality tier `q`. Lower the base count before cutting the variety.

## 11. Honesty markers stay on

**Decision.** "Unofficial concept redesign" shows in the loader and footer. The tiles are labelled as illustrations, and the page is `noindex`.

**Why.** It is a concept made without the agency. Nobody should mistake it for their site, and search engines should not index a second copy of their content.

**Revisit when** the agency formally adopts it. Then remove all three markers in one commit.

## 12. Fabric Grotesk stays out of the public repo

**Decision.** The licensed font file is in `.gitignore`. The CSS falls back to Hanken Grotesk (OFL).

**Why.** A public repo hands the file to anyone who clones it, which a commercial font EULA doesn't allow. GLF Amara is OFL, so it ships with its licence.

**Revisit when** the team buys a web licence that allows self-hosting. Then drop the file in `fonts/`. Even then, keep it out of a public repo.

## 13. Always enter with sound

**Decision.** The loader has one "Enter" button, and it always starts the sound. The header toggle still mutes.

**Why.** Round 5: "Always enter with sound… you don't need to actually give it an option." Browsers only allow audio after a click, so the click on Enter is what unlocks it.

**Revisit when** analytics show many people muting straight away. Then remember the mute in `localStorage` (B15 in the roadmap).

## 14. One carousel for films and brands

**Decision.** Films and brands both use `js/carousel.js`, a plain-JS port of the 21st.dev "Liquid Glass Carousel". It has a dark ring for films and a light one for brands. Without WebGL, both turn into plain sideways scrollers.

**Why.** Round 5 asked for "a warped, beautiful carousel" for the work and the 54 brands. One component means one set of controls to learn, and one thing to fix. The original React component was ported, not imported. React is not needed for the rest of the page, and the port could fix what the page needed: vertical scrolling passes through, keyboard works, and colours stay true.

**Revisit when** you need more than about 60 items in one carousel. It loads every texture up front.

## 15. Real frames for film stills

**Decision.** Each film still is a frame from inside the film (YouTube serves three mid-film frames per video), picked by eye. They are not channel thumbnails.

**Why.** The thumbnails were busy title cards, and two films had none. Frames from the film itself look like the work, and they are the agency's own footage.

**Revisit when** the agency supplies its own key art.

## 16. Laurels, not a trophy

**Decision.** The seven named wins are drawn as gold laurels in SVG (`laurel()` in `main.js`). The 3D trophy is gone.

**Why.** Round 5: "their awards have not been showcased." A spinning trophy showed no award names. The agency's own awards artwork uses laurels with the show, title and year, so the page uses that look. Only wins named on the agency's site appear. "150+" is their own count.

**Revisit when** the agency gives a full, dated awards list. Show more laurels then, but never ones that were not won.

## 17. ShopOS in its own section, in ShopOS's words

**Decision.** A dark section says "Digitally Inspired is a ShopOS studio." It shows the ShopOS presence shader, ShopOS's one-line description and the sister studios. The ShopOS wordmark is white, and the section has no eyebrow text.

**Why.** Round 5: "this is a ShopOS studio, so how should you feature that." The words and rules come from the ShopOS Warehouse: "ShopOS acquires creative studios and accelerates them with context and the best of AI"; the logo is white or black only; colour appears only as light. So the shader is the only colour in the section.

**Revisit when** ShopOS updates its brand rules or studio list. Both live in `SHOPOS` in `data.js`.

## 18. Dream mode drifts through the story

**Decision.** Dream mode hides the page, and the camera orbits and moves from the crystal to the ring and back over 90 seconds. Time slows, the lens adds a pastel wash, and the chimes come up. There is no burst. Esc, "Wake up" or the button leaves dream mode and returns you to where you were.

**Why.** Round 5 asked for "a dream mode… make sure that we are able to use that." The world is the best thing on the page, so dream mode simply shows it, with nothing to read and nothing to press.

**Revisit when** people want it on the content page too. It would need its own camera keys over the light page.

