# Rendering

Look we chase: a photograph of a handmade miniature of a South Indian temple. Target: an ordinary laptop graphics chip, and a lighter version on phones.

It is all in `js/render.js` (moving scenery is in `js/life.js`). Each frame, in order:

1. **Sun shadows.** One map, fitted to what the camera sees and snapped to a grid so edges don't crawl. Soft near edges get softer with distance (PCSS).
2. **Tank mirror.** The scene drawn again from below the water, only when water can be in view.
3. **The scene**, drawn once into colour, motion, and surface direction + roughness. Granite, painted plaster, polished black stone, brass, sand. Chips, dust, worn edges and slight colour differences per piece. Lit by an HDRI sky and a sun.
4. **Light passes** at half size, then cleaned and put back edge-aware: ambient occlusion and bounced colour, screen-space reflections, contact shadows, sun shafts and haze. Occlusion only darkens indirect light.
5. **Temporal anti-aliasing**, using exact per-pixel motion.
6. **Light particles** (dust, fireflies, rockets) go on after step 5, or it erases them.
7. **Lens focus**, following the stop.
8. **Motion blur, bloom, auto exposure, AgX tone curve, colour grade**, in that order.
9. **Finish:** faint colour fringe, sharpen, vignette, grain, dither. The visible words are carved granite slabs (`js/slab.js`) standing in front of the camera. The HTML stays underneath for clicking, selecting and screen readers.

A piece's position is a formula, run twice in the vertex shader with this frame's numbers and last frame's. That gives exact motion with nothing animated on the CPU.

## Carved words

`slab.js` draws the page's text into a small picture: where to cut, and how deep. `matter.js` turns that into real relief, with gold leaf in the cut, and the pointer works as a lamp held low across it. A word that changes cross-cuts from one picture to the next.

On phones and slower machines the panel is a photograph of the same slab (`assets/slab.webp`) with ordinary text on it. Text stays sharp, and nothing is cut or uploaded while you scroll.

## A hand on the stones

The pointer is one point and a strength. Four taps are four points and four times. The vertex shader leans and ripples the pieces from those alone, for this frame and the last, so motion and shadows stay right. Finding the stone under the pointer walks about 1,070 pieces: 0.01 to 0.05 ms here.

## The photograph (Just look, then Pause)

When paused, the page stops animating and adds up many renders of the same instant. Each uses a different point on the sun, the soft light and the lens, so shadows, blur and light are averaged from real geometry and not faked. It stops drawing when it reaches the sample count. Settings: samples, aperture, light size, exposure. It is **not a path tracer**: bounced light is still an estimate from the sky and the screen.

Below about 40 samples you can see double edges in the blur. 256 is the default.

## Quality levels

`main.js` draws a few frames at load, times them, and picks one. If frames then run slow it draws fewer pixels. If that does not help, it puts them back and stops trying, so it never flickers between the two.

| Level | Turned off | Sun map | Max pixel ratio |
|---|---|---|---|
| pocket (phones) | everything above but bloom; 4x edge smoothing, one pass, sun map every third frame | 1024 | 1.5 |
| low | bounce, contact, reflections, shafts, focus, streak, fringe | 1024 | 1 |
| medium | reflections, shafts, streak | 1536 | 1.25 |
| high | nothing | 3072 | 1.5 |
| ultra | nothing, more samples | 4096 | 2 |

`?tier=high` forces one. `?debug` opens a panel: switch every effect, look at every buffer, change level, read frame time. Reduced motion turns off motion blur, sway, rockets and the changing words.

## Measured

About 1.07 million triangles in the tower on a computer.

Phone build, 390×844, 19 steps down the page, software rendering on 4 CPU cores, no graphics card, same pixel count, before and after this round: **2,425 ms to 1,629 ms a frame** (median), 211 to 117 draw calls, 2.21 to 1.06 million triangles including shadows, 11 to 3 ms of script. Word pictures uploaded on the way: 9 to 0. A real phone is far faster than that at drawing, so read these as a ratio, not as a frame rate.

**Not tested:** a real graphics card, a real phone, Safari, Firefox. Frame rate there is unknown.

## Left out, and why
- **WebGPU.** WebGL 2 runs almost everywhere and could be checked here. WebGPU could not.
- **Shadow cascades.** One fitted map covers a scene this size.
- **Compressed textures.** The surface textures are made in code at load.
- **Screen shake and hit effects.** There is no game here.
- **Known limit:** screen-space reflections only see what is on screen; the rest falls back to the sky.
