# Digitally Inspired Media: go down south

A [ShopOS](https://shopos.ai) studio. One idea: brands go south with this agency and their numbers go north. So scrolling down *is* going south. You start at India Gate, walk through it, and come out in Mumbai. Every gate opens on the next real place, until the land runs out at Kanyakumari.

![The trip](docs/screenshots/all.jpg)

On a [phone](docs/screenshots/phone.jpg).

Run it: `python3 -m http.server` here, then open the address it prints. No build step, no other server.

| File | What it is |
|---|---|
| `index.html`, `css/style.css` | The eight places and their words |
| `js/main.js` | Scroll to "where am I", the walk through each gate, buttons |
| `js/places.js` | Each place: where the gate is, where the headline stands, plus the film screen, the logos on the water and the lamps |
| `js/film.js` | Turns a photo and its depth map into somewhere you can walk. Plain WebGL 2 |
| `js/words.js` | Headlines, and the word that arrives in another language |
| `js/data.js`, `js/audio.js` | Films, wins, brands. The sounds |
| `photos.html` | Who took the photographs. The licences need this page |
| `tools/place.py`, `tools/places.json` | Photo in, layers and depth out |
| `tools/fonts.py` | Cuts the font down to what is used |

`?plain` shows the page without 3D. In the console, `dim.at(3)` jumps to place 3 and holds.

How it works, copy rules and hosting: [docs/NOTES.md](docs/NOTES.md). Credits: [CREDITS.md](CREDITS.md).
