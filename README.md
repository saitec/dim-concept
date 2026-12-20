# Digitally Inspired Media: concept redesign

> **Unofficial concept.** This is a pitch-style redesign of [digitallyinspiredmedia.com](https://digitallyinspiredmedia.com). Digitally Inspired Media has not made or approved it. The text, awards and client names come from their public site. The brand tiles are illustrations made for this concept, not client work. The page carries `noindex`, so search engines leave it out.

A scroll-driven 3D site in the spirit of [emotion-agency.com](https://emotion-agency.com). You fly over a dusk lake while a sculpture of 22,000 beads changes shape for each of five chapters. Then it bursts, and the page opens into the agency's films, its awards, its place as a ShopOS studio and the brands it works with. Films and brands sit in a warped "liquid glass" carousel. Every sound is a real recording. It ends back at the lake, in a meadow. Press **Dream** to let the camera drift through the story on its own.

**Preview:** https://claude.ai/artifact/G3UEFkaWEQDRAHSyhV1qsp (a Claude artifact; anyone with the link can open it)

This repository is private, for the team. GitHub Pages is off while it's private (the free plan doesn't serve Pages from private repos), so the artifact is the link to share. To run it yourself, see "Run it" below.

![Chapter one: the crystal over the lake](docs/screenshots/02-chapter-1-crystal.jpg)

## Status: halfway there

This is a working draft, not the finished site. Everything below runs, but it doesn't yet feel the way the reference does.

**The reference is [emotion-agency.com](https://emotion-agency.com).** Open it with sound on and scroll slowly. The job is to make this site even crazier than that and bring the whole thing to life. The gaps, from a side-by-side look on 21 Dec 2026:

1. **The world stays.** On Emotion the lake, rocks, grass and particle sculpture sit behind the words for screen after screen; the words ride over the world. Here the world gives way to flat dark sections after the burst (about, films, awards, ShopOS, brands). The next big step is to keep the world behind every section and let each one change it.
2. **The foreground is alive.** Emotion has dense grass right up against the camera, rocks, drifting petals and clouds, so the scene has depth from the first frame. Ours is emptier until the meadow at the end.
3. **The sculpture breathes.** Their particles shed loose bits into the air and catch the light unevenly. Ours changes shape cleanly but reads more like a solid.
4. **Type is the second show.** Huge condensed serif capitals with one italic word ("*Where*", "*We*"), an indented arrow, a small monospace line under each. Ours is bolder but flatter.
5. **Small living details.** A sound meter in the header, a light/dark switch, an assistant orb in the corner that talks to you. The ShopOS presence could be that orb here (see [docs/SHOPOS-SHADER.md](docs/SHOPOS-SHADER.md)).
6. **Awards as a wall.** Emotion lists 82 awards by platform with counts. Ours draws 7 laurels.

What's next, in order, is in [docs/HANDOFF-ROADMAP.md](docs/HANDOFF-ROADMAP.md). How the ShopOS shader should be built, compared with what this site runs, is in [docs/SHOPOS-SHADER.md](docs/SHOPOS-SHADER.md).

## Tour

| | |
|---|---|
| ![Loader](docs/screenshots/01-loader.jpg) | ![Cube](docs/screenshots/03-chapter-2-cube.jpg) |
| **Loader.** One button. You always enter with sound. | **Chapter 2.** "We understand where you stand." |
| ![Heart](docs/screenshots/04-chapter-3-heart.jpg) | ![Sphere](docs/screenshots/05-chapter-4-sphere.jpg) |
| **Chapter 3.** "One part tenacity, one part coffee." | **Chapter 4.** "Every detail, with importance." |
| ![Torus](docs/screenshots/06-chapter-5-torus.jpg) | ![Burst](docs/screenshots/07-burst.jpg) |
| **Chapter 5.** "Let's make a whole lot of noise." | **Burst.** The beads fly apart toward the camera. |
| ![Services](docs/screenshots/08-about-services.jpg) | ![Films](docs/screenshots/09-films-carousel.jpg) |
| **About.** Five services; the one you scroll past lights up. | **Work.** Eight films in a liquid-glass carousel. The stills are real frames from each film. |
| ![Film forward](docs/screenshots/10-film-forward.jpg) | ![Awards](docs/screenshots/11-awards-laurels.jpg) |
| **Bring one forward.** Click the middle film, then "Watch the film". | **Awards.** Seven named wins, each drawn as a gold laurel. |
| ![ShopOS](docs/screenshots/12-shopos-studio.jpg) | ![Brands](docs/screenshots/13-brands-carousel.jpg) |
| **ShopOS.** "Digitally Inspired is a ShopOS studio", with the live ShopOS presence shader. | **Brands.** "We work with the biggest brands in the world": 54 bead still lifes in the same carousel. |
| ![Contact](docs/screenshots/14-contact.jpg) | ![Meadow](docs/screenshots/15-reveal-meadow.jpg) |
| **Contact.** Copy-to-clipboard email, phone, address. | **Reveal.** Back to the lake, now a meadow of grass, reeds and flowers. |
| ![Dream](docs/screenshots/16-dream-mode.jpg) | ![Mobile](docs/screenshots/18-mobile.jpg) |
| **Dream mode.** The camera orbits and drifts from the crystal to the ring and back. Esc wakes you. | **Phone (375 px).** Hero, films, laurels and the ShopOS section. |

## Run it

No build step and no install. Any static server works:

```bash
python3 -m http.server 5341
```

Then open http://localhost:5341. Open the folder over `http://`, not `file://`: ES modules and audio files will not load from `file://`.

URL flags:

| Flag | Effect |
|---|---|
| `?skip` | Skips the loader. The browser may still hold sound until the first click. |
| `?dream` | Starts in dream mode. |
| `?nogl` | Forces the no-WebGL fallback (gradient background, flat carousels, no 3D). |
| `?debug` | Puts `world` and `sound` on `window` for poking at from the console. |

It needs the network for three.js, Lenis and GSAP (jsDelivr) and for the Hanken Grotesk fallback font (Google Fonts). See [Fonts](#fonts).

## What is in here

```text
index.html            one page: loader, header, 5 story chapters, about, work, awards, ShopOS, brands, footer, reveal, dream
css/style.css         all styles and design tokens (231 lines)
js/main.js            boot, scroll, sections built from data, sound, carousels, dream mode (314 lines)
js/world.js           the whole WebGL world: sky, lake, rocks, meadow, bead sculpture, post FX, dream (709 lines)
js/carousel.js        liquid-glass carousel, ported from the 21st.dev component to plain JS (466 lines)
js/audio.js           Sound class: plays recorded files only, no synthesis (75 lines)
js/data.js            every piece of agency content: services, films, awards, ShopOS, clients (53 lines)
shopos/               the ShopOS presence shader study, shown in the ShopOS section (own fonts, 128 KB)
assets/sfx/           9 recorded sounds (mp3, 1.7 MB)
assets/brands/        54 brand tiles (webp, 2.8 MB) + prompts.json used to make them
assets/films/         8 stills, one real frame from each film (webp, 464 KB)
assets/mark.svg       favicon, and the crystal the header and loader reuse
fonts/                GLF Amara (OFL). Fabric Grotesk goes here if you hold a licence
docs/                 handoff docs and screenshots
```

The site's own code is about 2,000 lines. Read it in this order: `data.js`, `main.js`, `carousel.js`, `world.js`.

## Docs

| Doc | Read it when you want to |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | understand boot, scroll and how the files talk to each other |
| [WebGL world](docs/WEBGL-WORLD.md) | change the 3D scene, the sculpture shapes, the meadow or the camera path |
| [Audio](docs/AUDIO.md) | swap a sound, change the mix, add a sound to a new interaction |
| [Design system](docs/DESIGN-SYSTEM.md) | add UI that looks like it belongs |
| [Content](docs/CONTENT.md) | edit text, add a client, film or award |
| [Brand tiles](docs/BRAND-TILES.md) | make a new tile that matches the other 54 |
| [QA checklist](docs/QA-CHECKLIST.md) | ship a change without breaking phones or sound |
| [Deploy](docs/DEPLOY.md) | publish to GitHub Pages or the artifact |
| [Decisions](docs/DECISIONS.md) | know why things are the way they are before changing them |
| [Roadmap](docs/HANDOFF-ROADMAP.md) | pick up the next piece of work |
| [ShopOS shader](docs/SHOPOS-SHADER.md) | understand or fix the ShopOS presence in the ShopOS section |
| [Changelog](CHANGELOG.md) | see what changed in each round |
| [Credits](CREDITS.md) | check licences for fonts, sounds and libraries |

## Fonts

- **GLF Amara** (headlines) by Gliftype Foundry, SIL Open Font License 1.1. In `fonts/`, licence in `fonts/OFL.txt`.
- **Fabric Grotesk** (everything else) by Fontfabric is a commercial font, so it is **not** in this repo. Without it the page uses **Hanken Grotesk** (OFL, loaded from Google Fonts), which is close in width and weight. If your team holds a Fabric Grotesk web licence, put `Fabric-Grotesk-Variable-VF.ttf` in `fonts/`; the CSS picks it up with no code change. `.gitignore` keeps the file out of commits.

## Status

This is a working concept, not a finished site. It has been checked in desktop Chrome with WebGL, at 375 px with WebGL (in Chrome) and at 375 px without WebGL. Nobody has tested it yet on real iOS or Android devices or in Safari or Firefox. [Roadmap](docs/HANDOFF-ROADMAP.md) has the list of what is next.
