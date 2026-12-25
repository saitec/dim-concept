# Rendering

Look we chase: a macro photo of toy bricks at a real South Indian temple. Target: an ordinary laptop graphics chip, and a lighter version on phones.

It is all in `js/render.js` (moving scenery is in `js/life.js`). Each frame, in order:

1. **Sun shadows.** One map, fitted to what the camera sees and snapped to a grid so edges don't crawl. Soft near edges get softer with distance (PCSS).
2. **Tank mirror.** The scene drawn again from below the water, only when water can be in view.
3. **The scene**, drawn once into colour, motion, and surface direction + roughness. Clear-coated plastic, gold, sand. Wear, dust and slight colour differences per brick. Lit by an HDRI sky and a sun.
4. **Light passes** at half size, then cleaned and put back edge-aware: ambient occlusion and bounced colour, screen-space reflections, contact shadows, sun shafts and haze. Occlusion only darkens indirect light.
5. **Temporal anti-aliasing**, using exact per-pixel motion.
6. **Light particles** (dust, fireflies, rockets) go on after step 5, or it erases them.
7. **Lens focus**, following the stop.
8. **Motion blur, bloom, auto exposure, ACES tone curve, colour grade**, in that order.
9. **Finish:** faint colour fringe, sharpen, vignette, grain, dither. The words are plain HTML on top and are never touched.

A piece's position is a formula, run twice in the vertex shader with this frame's numbers and last frame's. That gives exact motion with nothing animated on the CPU.

## Quality levels

`main.js` draws a few frames at load, times them, and picks one. If frames then run slow it lowers the inner resolution (never below .55).

| Level | Turned off | Sun map | Max pixel ratio |
|---|---|---|---|
| low | bounce, contact, reflections, shafts, focus, streak, fringe | 1024 | 1 |
| medium | reflections, shafts, streak | 1536 | 1.25 |
| high | nothing | 3072 | 1.5 |
| ultra | nothing, more samples | 4096 | 2 |

`?tier=high` forces one. `?debug` opens a panel: switch every effect, look at every buffer, change level, read frame time. Reduced motion turns off motion blur, sway, rockets and the changing languages.

## Measured

640×360, software rendering on 4 CPU cores, no graphics card, stop 0: **291 ms before this round, about 460 to 490 ms after**. So the new picture costs roughly 1.7 times the old one here. The gap between levels, and the cost of single effects, was smaller than the noise. Use `?debug` on a real machine for those.

**Not tested:** a real graphics card, a real phone, Safari, Firefox. Frame rate there is unknown.

## Left out, and why
- **WebGPU.** WebGL 2 runs almost everywhere and could be checked here. WebGPU could not.
- **Shadow cascades.** One fitted map covers a scene this size.
- **Compressed textures.** The surface textures are made in code at load.
- **Screen shake and hit effects.** There is no game here.
- **Known limit:** screen-space reflections only see what is on screen; the rest falls back to the sky.
