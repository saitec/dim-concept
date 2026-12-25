# Digitally Inspired Media: go down south

A [ShopOS](https://shopos.ai) studio. One idea: brands go south with this agency and their numbers go north. So scrolling down *is* going south, from noon in Delhi to after sunset in Kanyakumari, and every stop stacks another storey on a toy-brick gopuram.

![The tower](docs/screenshots/0-delhi.jpg)

All eight stops: [computer](docs/screenshots/all.jpg), [phone](docs/screenshots/phone.jpg).

Run it: `python3 -m http.server` here, then open the address it prints. No build step, no other server.

| File | What it is |
|---|---|
| `index.html`, `css/style.css` | The eight stops and their words |
| `js/main.js` | Scroll to "how far south", words, buttons |
| `js/world.js` | Sky, sun, sea, camera stops (`STOPS`), brand wall, brick map |
| `js/tower.js`, `js/kit.js` | Where every piece goes, and every piece, built in code |
| `js/matter.js` | The surface shader: stone, plaster, brass, and how pieces answer a hand |
| `js/render.js` | The camera and darkroom (see [docs/RENDERING.md](docs/RENDERING.md)) |
| `js/life.js` | Village, palms, lamps, birds, petals, rockets |
| `js/kolam.js` | The loader |
| `js/words.js`, `js/tongues.js`, `js/atlas.js` | The gold headlines and the word that arrives in another language |
| `js/data.js`, `js/audio.js` | Films, wins, brands, places. The sounds |
| `tools/` | Cut the fonts, gild the headlines, prepare the skies |

`?plain` shows the page without 3D. In the console, `dim.at(3)` jumps to stop 3 and holds.

**Things to poke.** Point at any stone and it leans away. Tap one and it ripples, rings and throws marigolds. The hello boards say hello. Point at a service and its carving hops. The pots down the right side jump between stops. **Just look** hides the words: drag, zoom, then hold still and it develops into a proper photograph.

What good looks like, section by section: [docs/GOAL.md](docs/GOAL.md). Content, copy rules and hosting: [docs/NOTES.md](docs/NOTES.md). Credits: [CREDITS.md](CREDITS.md).
