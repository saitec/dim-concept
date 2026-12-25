# Digitally Inspired Media: go down south

A [ShopOS](https://shopos.ai) studio. One idea: brands go south with this agency and their numbers go north. So scrolling down *is* going south, and every stop you pass stacks another storey on a toy-brick gopuram. The latitude falls from Delhi to Kanyakumari. The stone count climbs. Every headline is cut into black granite, and the whole page keeps switching between Tamil, Telugu, Kannada, Malayalam and English.

![The tower](docs/screenshots/0-delhi.jpg)

On a phone: [map, brands, awards](docs/screenshots/phone.jpg). Paused photographs from the page, taken in round 9 under the older sky: [wide](docs/screenshots/still-wide.jpg), [medium](docs/screenshots/still-medium.jpg), [close](docs/screenshots/still-close.jpg).

Run it: `python3 -m http.server` here, then open the address it prints. No build step, no other server.

| File | What it is |
|---|---|
| `index.html`, `css/style.css` | The eight stops and their words |
| `js/data.js` | Films, wins, brands, places, the four hellos |
| `js/main.js` | Scroll to "how far south", words, HUD, buttons |
| `js/world.js` | Sky, sun, tank, camera stops (`STOPS`), pots, name rings, brick map |
| `js/tower.js` | The rules that place every piece, and the order they land in |
| `js/kit.js` | The parts box: every piece, built in code with bevelled edges |
| `js/matter.js` | The one surface shader: granite, plaster, brass, carved letters, and how pieces answer a hand |
| `js/slab.js` | Carves the page's own words into granite |
| `js/audio.js` | The sounds and the greetings |
| `js/render.js` | The camera and darkroom (see [docs/RENDERING.md](docs/RENDERING.md)) |
| `js/life.js` | Village, palms, tank lamps, birds, petals, dust, rockets |
| `js/tongues.js` | The one word per headline that arrives in another language |
| `js/debug.js` | The `?debug` panel |
| `tools/cut-fonts.py` | Cuts the headline fonts, same scissors on every script |
| `tools/sky.py` | Turns two Poly Haven sky photographs into the site's skies |

Useful addresses: `?plain` shows the page without 3D. `?debug` opens the rendering panel. In the console, `dim.at(3)` jumps to stop 3 and holds.

**Things to poke.** Point at any stone and it leans away. Tap one and it ripples, rings and throws marigolds. The hello boards say hello. Point at a service and its carving hops. The pots down the right side jump between stops. **Just look** hides the words: drag, zoom, then **Pause** to develop a proper photograph.

Content, copy rules and hosting: [docs/NOTES.md](docs/NOTES.md). Credits: [CREDITS.md](CREDITS.md).
