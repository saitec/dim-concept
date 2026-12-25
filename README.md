# Digitally Inspired Media: go down south

A [ShopOS](https://shopos.ai) studio. One idea: brands go south with this agency and their numbers go north. So scrolling down *is* going south. You start at India Gate, walk through it, and come out in Mumbai. Every place is a stage of paper cut-outs with real footage behind it, and the sky tears open on the next one, until the land runs out at Kanyakumari.

![The trip](docs/screenshots/all.jpg)

On a [phone](docs/screenshots/phone.jpg).

Run it: `python3 -m http.server` here, then open the address it prints. No build step, no other server.

| File | What it is |
|---|---|
| `index.html`, `css/style.css` | The eight places and their words |
| `js/main.js` | Scroll to "where am I", the walk through each gate, buttons |
| `js/places.js` | Each place as a list of paper sheets, back to front |
| `js/stage.js` | Puts one place on the stage and moves its sheets. Also the brand flags, the film screen and the lamp corridor |
| `js/film.js` | The drawing: sheets, shadows, printed footage, torn paper, waves, rain. Plain WebGL 2 |
| `js/words.js` | Headlines, and the word that arrives in another language |
| `js/data.js`, `js/audio.js` | Films, wins, brands. The sounds |
| `photos.html` | Who made the pictures and clips. The licences need this page |
| `tools/matte.py`, `print.py`, `plate.py`, `sheets.py` | Photo or old plate in, engraved paper sheet out |
| `tools/clips.py` | Footage in, flip book out (`assets/clips/*.bin`) |
| `tools/fonts.py` | Cuts the font down to what is used |

`?plain` shows the page without 3D. In the console, `dim.at(3)` jumps to place 3 and holds.

How it works, copy rules and hosting: [docs/NOTES.md](docs/NOTES.md). Credits: [CREDITS.md](CREDITS.md).
