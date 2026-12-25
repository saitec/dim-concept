# Digitally Inspired Media: go down south

**Unofficial concept.** One idea: brands go south with this agency and their numbers go north. So scrolling down *is* going south, and every stop you pass stacks another storey on a toy-brick gopuram. The latitude falls from Delhi to Kanyakumari. The brick count climbs.

![The tower](docs/screenshots/0-delhi.jpg)

Run it: `python3 -m http.server` here, then open the address it prints. No build step, no other server.

| File | What it is |
|---|---|
| `index.html`, `css/style.css` | The eight stops and their words |
| `js/data.js` | Films, wins, brands, places, the four hellos |
| `js/main.js` | Scroll to "how far south", words, HUD, buttons |
| `js/world.js` | Sky, sun, tank, camera stops (`STOPS`), pots, name rings, brick map |
| `js/tower.js` | The rules that place every piece, and the order they land in |
| `js/kit.js` | The parts box: every piece, built in code with bevelled edges |
| `js/render.js` | The camera and darkroom (see [docs/RENDERING.md](docs/RENDERING.md)) |
| `tools/sky.py` | Makes the two HDRI skies in Blender |

Useful addresses: `?plain` shows the page without 3D. In the console, `dim.at(3)` jumps to stop 3 and holds.

Content, copy rules and hosting: [docs/NOTES.md](docs/NOTES.md). Credits: [CREDITS.md](CREDITS.md).
