# Rendering

The look: a photograph of a handmade miniature of a South Indian temple. One renderer for everyone. Slower machines draw fewer pixels, not a different picture.

Each frame, in `js/render.js`:

1. **Sun shadows.** One fixed map over the whole scene, so edges can't crawl. Redrawn only when stones or the sun move.
2. **Tank mirror.** Only when water is in view.
3. **Depth, then colour.** Every stone's depth goes down first, so a pixel is only painted once. `main.js` times it both ways at the start and keeps the faster.
4. **Glow, AgX tone curve, colour grade.** Tone-mapped once, at the end. No haze, beams or effects laid over the picture.

**Baked before the doors open:** surface textures, shade in the corners of every stone, the gold lettering, and five skylights. The eight skylights in between are baked one at a time while nobody is scrolling.

**Words** are HTML. The gold headlines are cut from one sheet, `assets/words.webp`.

**The horizon** (trees, huts) uses a much simpler surface than the temple.

**Just look:** stop moving and the page adds up many renders of the same instant, each with a slightly different lens and lamp. That gives real soft shadows and focus. It is not a path tracer.

**The camera** is one crane move, driven by scroll distance. `STOPS` in `js/world.js` holds every stop's position and hour.

## Measured

Software rendering on 4 CPU cores, no graphics card. Same frames, same pixel count, each build alone. Read these as ratios, not frame rates.

| | Round 10 | Round 11 |
|---|---|---|
| Computer, 1440×810, one frame | 5,866 ms | 2,673 ms |
| Phone, 390×844, one frame | 1,475 ms | 833 ms |
| Computer, page ready | 20.9 s | 13.2 s |
| Phone, page ready | 10.9 s | 10.2 s |
| Times the camera changes turning direction | 5 | 0 |
| Brown share of the eight pictures | 69% | 12% |

The download is about the same size as before.

**Not tested:** a real graphics card, a real phone, Safari, Firefox.
