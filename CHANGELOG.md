# Changelog

All dates are 2026. Each round followed a round of client feedback (quoted in [Decisions](docs/DECISIONS.md)).

## Round 4, 21 Dec: readability, real sounds, meadow, brand tiles

- **Buttons and text.** Gradient pills and gradient words are gone. Buttons are now solid ink and turn accent on hover. One accent colour, `#C8124F`.
- **Readability over 3D.** Added a dark scrim behind the story and reveal headlines, plus a soft text shadow.
- **Sound.** Replaced all sounds with 15 recorded files: 13 from the Wyzowl SFX kit (CC0) and 2 ambient loops from the Oculus Audio Pack (CC BY 4.0). Removed all WebAudio synthesis. Whooshes rotate between three recordings and never repeat back to back. Fast clicking gets quieter.
- **Meadow.** The flat grass became `meadow()`: about 150k instanced blades of grass, reeds and flower stems, flower heads as shaped points, rolling wind and gusts, and backlight from the sun. The meadow is dense near the final camera and thins along the camera path.
- **Clients.** The scrolling name marquee became a grid of 54 bead-sculpture tiles generated in Sloosh with one shared prompt. They are labelled as illustrations.
- **Lens.** Lowered the base chromatic aberration.
- **Fonts on GitHub.** Fabric Grotesk is kept out of the public repo. Hanken Grotesk is the fallback. Added the OFL licence for GLF Amara.
- **Docs.** Added the README, the docs set and 18 screenshots.

## Round 3, 20 Dec: bolder type

- Raised the type weights: display 650, body 500, labels 650. The first draft read faint over the bright sky.
- First hosted preview as a Claude artifact.

## Round 2, 20 Dec: less text, more world

- Cut the intro copy down to one line per chapter, all in the agency's own words.
- Fonts from the shared Drive library: GLF Amara and Fabric Grotesk.
- Bigger WebGL world: the bead sculpture, halo rings, fireflies, reflective lake, rocks, shards, bloom and a lens pass.
- Click sounds taken from joshwcomeau/button-sounds (press and release as separate sounds), with the ambience still made in code. Both were replaced in round 4.

## Round 1, 20 Dec: first build

- Rebuilt digitallyinspiredmedia.com as a single scroll-driven page in the style of emotion-agency.com. It has a loader with a sound choice, a 3D story, services, films, awards, clients and contact.
- Content taken from the agency's public site and YouTube channel.
