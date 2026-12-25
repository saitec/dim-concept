# Architecture

One page, one stylesheet, a few ES modules, no build step.

| File | What it does |
|---|---|
| `index.html` | All markup: loader, header, five story chapters, about, films, awards, ShopOS, brands, footer, reveal, dream overlay |
| `css/style.css` | All styles and tokens. One breakpoint, 900 px |
| `js/main.js` | Owns the page: boot, scroll, sections built from data, sound hooks, carousels, dream mode |
| `js/lake.js` | The 3D world. Knows nothing about the page: it is given a time step and a point on the voyage. See [WEBGL-WORLD.md](WEBGL-WORLD.md) |
| `js/carousel.js` | The liquid-glass carousel, used for films and brands |
| `js/audio.js` | Plays the recorded sounds |
| `js/data.js` | Every piece of agency content |
| `vendor/`, `fonts/` | Three.js, Lenis, GSAP and the typefaces. Nothing loads from another server |

## Boot

1. The loader counts up while the fonts and the first three models load (boat, temple steps, tumbler). The other five models load behind it.
2. If WebGL is missing or a model fails, `body.no-webgl` is set: a gradient stands in for the lake and the carousels become plain sideways scrollers. `?nogl` forces this.
3. "Enter" lifts the loader and starts the sound. It is the only way in, because browsers need a click before they play sound.
4. The two carousels mount.

## Every frame

`frame()` in `main.js`:

1. moves the smooth scroll (Lenis);
2. lowers the canvas resolution if the machine is falling behind;
3. asks `voyage(scrollY)` for the point on the route and calls `world.render(dt, v)`;
4. sets the chapter (0 to 4) in the story, and plays the burst once at the fifth;
5. on the rest of the page, brightens the paragraph word by word and picks the service nearest the middle of the screen, which also lights its lamp on the water.

`chart()` measures where the sections are and rebuilds the route when the page changes size.

## The page over the lake

The canvas is fixed behind everything and never goes away. The sections are see-through, with a soft dark wash where there is a lot to read. The carousels draw on a transparent ground, so the lake shows between the pictures and through the lens. The ShopOS frame is blended with `screen`, so only its light lands on the scene; for that to work, `.page` and `.studio` must not get a `z-index`.

The header gets a dark fade (`.is-over`) once you leave the story, because headings pass under it.

## Dream mode

`setDream(on)` hides the page and lets the clock sail the boat to the far shore and back, about 170 seconds a loop, with the camera circling slowly. Esc, "Wake up" or the button brings you back to where you were.

## URL flags

| Flag | Effect |
|---|---|
| `?skip` | Skips the loader. The browser may hold sound until the first click |
| `?dream` | Starts in dream mode |
| `?nogl` | Forces the no-WebGL fallback |
| `?debug` | Puts `world` and `sound` on `window` |

`window.dim` is always there for tests: `dim.at(v)`, `dim.voyage(y)`, `dim.route`, `dim.world`.
