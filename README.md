# Digitally Inspired Media: concept redesign

> **Unofficial concept.** This is a pitch-style redesign of [digitallyinspiredmedia.com](https://digitallyinspiredmedia.com). Digitally Inspired Media has not made or approved it. The text, awards and client names come from their public site. The brand tiles are illustrations made for this concept, not client work. The page carries `noindex`, so search engines leave it out.

A scroll-driven 3D site in the spirit of [emotion-agency.com](https://emotion-agency.com). You fly over a dusk lake while a sculpture of 22,000 beads changes shape for each of five chapters. Then it bursts, and the page turns light for services, films, awards and 54 client tiles. The sounds are real recordings. It ends back at the lake, in a meadow.

**Live:** https://saitec.github.io/dim-concept/
**Hosted preview (Claude artifact):** https://claude.ai/artifact/G3UEFkaWEQDRAHSyhV1qsp

![Chapter one: the crystal over the lake](docs/screenshots/02-chapter-1-crystal.jpg)

## Tour

| | |
|---|---|
| ![Loader](docs/screenshots/01-loader.jpg) | ![Cube](docs/screenshots/03-chapter-2-cube.jpg) |
| **Loader.** Choose to enter with or without sound. | **Chapter 2.** "We understand where you stand." |
| ![Heart](docs/screenshots/04-chapter-3-heart.jpg) | ![Sphere](docs/screenshots/05-chapter-4-sphere.jpg) |
| **Chapter 3.** "One part tenacity, one part coffee." | **Chapter 4.** "Every detail, with importance." |
| ![Torus](docs/screenshots/06-chapter-5-torus.jpg) | ![Burst](docs/screenshots/07-burst.jpg) |
| **Chapter 5.** "Let's make a whole lot of noise." | **Burst.** The beads fly apart toward the camera. |
| ![Services](docs/screenshots/08-about-services.jpg) | ![Work](docs/screenshots/09-work.jpg) |
| **About.** Five services; the one you scroll past lights up. | **Work.** Eight case-study films from their YouTube channel. |
| ![Awards](docs/screenshots/10-awards.jpg) | ![Brands](docs/screenshots/11-brands-top.jpg) |
| **Awards.** A live 3D trophy beside the named wins. | **Clients.** 54 bead still lifes, one per brand. |
| ![Contact](docs/screenshots/13-contact.jpg) | ![Meadow](docs/screenshots/14-reveal-meadow.jpg) |
| **Contact.** Copy-to-clipboard email, phone, address. | **Reveal.** Back to the lake, now a meadow of grass, reeds and flowers. |

On a phone (375 px wide; these shots are the no-WebGL fallback):

![Mobile](docs/screenshots/15-mobile-375.jpg)

## Run it

No build step and no install. Any static server works:

```bash
python3 -m http.server 5341
```

Then open http://localhost:5341. Open the folder over `http://`, not `file://`: ES modules and audio files will not load from `file://`.

URL flags:

| Flag | Effect |
|---|---|
| `?skip` | Skips the loader and enters without sound. Use it while working on layout. |
| `?nogl` | Forces the no-WebGL fallback (gradient background, no 3D). |

It needs the network for three.js and Lenis (jsDelivr) and for the Hanken Grotesk fallback font (Google Fonts). See [Fonts](#fonts).

## What is in here

```text
index.html            one page: loader, header, 5 story chapters, about, work, awards, clients, footer, reveal
css/style.css         all styles and design tokens (167 lines)
js/main.js            boot, scroll, sections built from data, sound wiring (286 lines)
js/world.js           the whole WebGL world: sky, lake, rocks, meadow, bead sculpture, post FX (685 lines)
js/audio.js           Sound class: plays recorded files only, no synthesis (84 lines)
js/data.js            every piece of agency content: services, films, awards, clients (43 lines)
assets/sfx/           15 recorded sounds (mp3, 1.8 MB)
assets/brands/        54 brand tiles (webp, 2.8 MB) + prompts.json used to make them
assets/films/         8 film thumbnails from the agency's YouTube channel
assets/mark.svg       favicon
fonts/                GLF Amara (OFL). Fabric Grotesk goes here if you hold a licence
docs/                 handoff docs and screenshots
```

The code is about 1,400 lines in total. Read it in this order: `data.js`, `main.js`, `world.js`.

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
| [Changelog](CHANGELOG.md) | see what changed in each round |
| [Credits](CREDITS.md) | check licences for fonts, sounds and libraries |

## Fonts

- **GLF Amara** (headlines) by Gliftype Foundry, SIL Open Font License 1.1. In `fonts/`, licence in `fonts/OFL.txt`.
- **Fabric Grotesk** (everything else) by Fontfabric is a commercial font, so it is **not** in this repo. Without it the page uses **Hanken Grotesk** (OFL, loaded from Google Fonts), which is close in width and weight. If your team holds a Fabric Grotesk web licence, put `Fabric-Grotesk-Variable-VF.ttf` in `fonts/`; the CSS picks it up with no code change. `.gitignore` keeps the file out of commits.

## Status

This is a working concept, not a finished site. It has been checked in desktop Chrome with WebGL and at 375 px in a browser without WebGL. Nobody has tested it yet on real iOS or Android devices or in Safari or Firefox. [Roadmap](docs/HANDOFF-ROADMAP.md) has the list of what is next.
