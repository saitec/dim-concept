# Digitally Inspired Media: concept redesign

> **Unofficial concept.** This is a pitch-style redesign of [digitallyinspiredmedia.com](https://digitallyinspiredmedia.com). Digitally Inspired Media has not made or approved it. The text, awards and client names come from their public site. The brand tiles are illustrations made for this concept, not client work. The page carries `noindex`, so search engines leave it out.

A scroll-driven 3D site in the spirit of [emotion-agency.com](https://emotion-agency.com). It is one voyage: a small wooden boat crosses a dark lake with the agency's crystal as its lantern, and whatever it passes wakes up. A temple tank, a filter-coffee tumbler the size of a house, a lotus, brass horn-flowers, a channel of films, seven gold laurel arches and 54 sky lanterns, until dawn. The lake stays behind every section. Films and brands sit in a warped "liquid glass" carousel. Every sound is a real recording. Press **Dream** to let the boat sail on its own.

**Preview of the version before this one:** https://claude.ai/artifact/G3UEFkaWEQDRAHSyhV1qsp (a Claude artifact; it does not show the lake voyage yet)

This repository is private, for the team. GitHub Pages is off while it's private (the free plan doesn't serve Pages from private repos). To run it yourself, see "Run it" below.

![Chapter one: the boat and its lantern](docs/screenshots/01-boat.jpg)

## Where it stands against the reference

**The reference is [emotion-agency.com](https://emotion-agency.com)**, and the goal is to be crazier than it. The six gaps found on 21 Dec 2026, now:

1. **The world stays.** Done. The lake is behind every section, and each one changes it.
2. **The foreground is alive.** Done: water you can stir, lotus pads, floating lamps, fireflies, reeds.
3. **The sculpture breathes.** The bead sculpture is gone. Its place is taken by things that open, burn, steam and swell.
4. **Type is the second show.** Unchanged.
5. **Small living details.** Partly: click the lake and a lamp floats there. There is no assistant orb.
6. **Awards as a wall.** The seven named wins are laurels on the page and arches on the water. The other awards are still a count.

What's next is in [docs/HANDOFF-ROADMAP.md](docs/HANDOFF-ROADMAP.md).

## Tour

| | |
|---|---|
| ![Temple tank](docs/screenshots/02-temple-tank.jpg) | ![Coffee](docs/screenshots/03-coffee.jpg) |
| **Chapter 2.** "We understand where you stand." | **Chapter 3.** "One part tenacity, one part coffee." |
| ![Lotus](docs/screenshots/04-lotus.jpg) | ![Horns](docs/screenshots/05-horns.jpg) |
| **Chapter 4.** "Every detail, with importance." | **Chapter 5.** "Let's make a whole lot of noise." |
| ![Services](docs/screenshots/06-services.jpg) | ![Films](docs/screenshots/07-films.jpg) |
| **About.** Five services, five lamps in a kolam of light. | **Work.** Eight films in a liquid-glass carousel, on a channel lined with screens. |
| ![Awards](docs/screenshots/08-awards.jpg) | ![ShopOS](docs/screenshots/09-shopos.jpg) |
| **Awards.** Seven named wins, seven gold arches. | **ShopOS.** "Digitally Inspired is a ShopOS studio", with the live presence. |
| ![Brands](docs/screenshots/10-brands.jpg) | ![Contact](docs/screenshots/11-contact.jpg) |
| **Brands.** 54 still lifes in the carousel, 54 lanterns in the sky. | **Contact.** Dawn. |

**Phone (390 px):**

![Dawn, at the end](docs/screenshots/15-home.jpg)

![Phone](docs/screenshots/12-phone.jpg)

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

Everything it needs is in the folder: no CDN, no Google Fonts.

## What is in here

```text
index.html            one page: loader, header, 5 story chapters, about, work, awards, ShopOS, brands, footer, reveal, dream
css/style.css         all styles and design tokens
js/main.js            boot, scroll, sections built from data, sound, carousels, dream mode
js/lake.js            the whole 3D world: sky, water, boat, everything that wakes
js/carousel.js        liquid-glass carousel, ported from the 21st.dev component to plain JS
js/audio.js           Sound class: plays recorded files only, no synthesis
js/data.js            every piece of agency content: services, films, awards, ShopOS, clients
vendor/               Three.js, Lenis and GSAP
blender/              the Python that models and lights the boat, temple, tumbler, horns, arches and shore
assets/lake/          those models, with their baked light
shopos/               the ShopOS presence shader study, shown in the ShopOS section (own fonts, 128 KB)
assets/sfx/           9 recorded sounds (mp3, 1.7 MB)
assets/brands/        54 brand tiles (webp, 2.8 MB) + prompts.json used to make them
assets/films/         8 stills, one real frame from each film (webp, 464 KB)
assets/mark.svg       favicon, and the crystal the header and loader reuse
fonts/                GLF Amara and Hanken Grotesk (OFL). Fabric Grotesk goes here if you hold a licence
docs/                 handoff docs and screenshots
```

Read the code in this order: `data.js`, `main.js`, `lake.js`, `carousel.js`.

## Docs

| Doc | Read it when you want to |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | understand boot, scroll and how the files talk to each other |
| [WebGL world](docs/WEBGL-WORLD.md) | change the lake, a stop on the voyage, the camera or the sky |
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
- **Fabric Grotesk** (everything else) by Fontfabric is a commercial font, so it is **not** in this repo. Without it the page uses **Hanken Grotesk** (OFL, in `fonts/`), which is close in width and weight. If your team holds a Fabric Grotesk web licence, put `Fabric-Grotesk-Variable-VF.ttf` in `fonts/`; the CSS picks it up with no code change. `.gitignore` keeps the file out of commits.

## Status

This is a working concept, not a finished site. It has been checked in headless Chrome with a software WebGL renderer at desktop size and at 390 px, with and without WebGL, and with reduced motion. Nobody has tested it yet on a real GPU, on real iOS or Android devices, or in Safari or Firefox. [Roadmap](docs/HANDOFF-ROADMAP.md) has the list of what is next.
