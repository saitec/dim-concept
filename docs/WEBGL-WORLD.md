# The lake

Everything in 3D is in `js/lake.js` (Three.js) and `blender/lake.py` (the models). One idea holds it together: **one lamp on a dark lake.** A small wooden boat carries the agency's crystal as its lantern. Whatever it passes wakes up. By the time it reaches the last shore it is dawn.

## One number

`main.js` turns the scroll position into `v`, how far the voyage has got. Each whole number is a stop, 46 m apart.

| v | What is there | What the page says |
|---|---|---|
| 0 | The boat | "We craft inspiring stories for the digital age" |
| 1 | A temple tank with a pillared hall; its clay lamps light row by row | "We understand where you stand" |
| 2 | A brass tumbler and davara the size of a house, steaming, with coffee beans adrift | "One part tenacity, one part coffee" |
| 3 | A lotus that opens as you arrive, a dewdrop, and a kolam drawn in light on the water | "Every detail, with importance" |
| 4 | Seven brass horn-flowers that swell and send rings over the water | "Let's make a whole lot of noise" |
| 5 | A larger kolam with five lamps; the one for the service you are reading burns brighter | About and services |
| 6 | A channel between eight screens showing the films | Films |
| 7 | Seven arches of gold laurel, one for each named win | Awards |
| 8 | The boat alone, under the ShopOS mark | ShopOS |
| 9 | 54 sky lanterns, one for each brand, rising together | Brands |
| 10 | Dawn, and a gopuram among palms on the far shore | Contact |
| 11 | The boat reaches it | "Inspire me again" |

`chart()` in `main.js` measures the page and builds the list of (scroll position, v) pairs, so a longer section simply makes that part of the voyage slower.

## In `js/lake.js`

| Name | What it sets |
|---|---|
| `PLACES` | where each big model stands: stop, metres to the side, metres ahead, turn, scale |
| `SHOTS` | the camera at each stop: side, height, distance behind the boat, and where it looks |
| `SKIES` | four colours of sky (top, middle, horizon, glow) at points along the voyage |
| `place(v)` | boat, sky and camera for a point of the voyage |
| `render(dt, v)` | everything that wakes, floats, burns or opens |
| `draw()` | the mirror, the picture, the bloom and the final grade |

**Light.** Each Blender model comes with one image holding two light maps: red is what the night sky gives it, green is what its own lamps give it. The shader multiplies the red one by the sky's colour and the green one by `uWake`, 0 to 1. That is how a dark place lights up with correct soft shadows at almost no cost. The boat's lantern is a real point light on top of that. Metal also reflects the sky.

**Water.** The scene is drawn once more from below the surface at half size, then bent by moving waves, by the boat's wake, and by up to ten rings (the pointer, the horns, dropped lamps).

**Made in code:** the crystal (cut from the eight facets of `assets/mark.svg`, in the same colours), the lotus and its pads, clay lamps and flames, sky lanterns, fireflies, steam, stars, moon, clouds, hills, the kolam.

**Click the lake** and a small lamp floats there for the rest of the visit.

**Room for words.** During the story, ShopOS and contact, the whole picture slides to the right (up on a phone), so the boat isn't behind the headline.

## Quality on slow machines

The canvas starts at a pixel ratio of up to 1.75 (1.5 on phones). If frames take longer than 26 ms for a while, the resolution drops in steps, down to a bit over half. Phones also get fewer fireflies, a smaller kolam image and less antialiasing.

With reduced motion there is no lens pulse and no smooth scrolling. The boat still moves with the scroll.

## Rebuilding the models

Install `bpy`, `numpy`, `scipy` and `pillow`, then:

```bash
python blender/lake.py tumbler draft
```

Names: `boat, steps, tumbler, horns, arch, islet, rocks, gopuram`, or `all`. Modes: `look` (a preview only), `draft` (1024 px light), `final` (2048 px light). The result goes to `assets/lake/` as a GLB, a WebP with the light, and a JSON with the points where flames and steam go. `blender/kit.py` has the shared shapes, materials, bake and export. Vertex alpha marks the material: 0 is stone, wood or cloth, 0.5 is metal, 1 is a lamp.

## For tests

`dim.at(v)` in the console settles the lake at a stop and draws it, without waiting for real time. `dim.world` is the lake itself.
