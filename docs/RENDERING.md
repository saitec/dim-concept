# Rendering

Each frame, in order. It is all in `js/render.js`.

1. **Sun shadows**: one shadow map, redrawn only when a piece or the sun moves.
2. **Tank mirror**: the scene drawn again from below the water line, only when water can be in view.
3. **The scene**: physically based plastic and gold (Three's standard GGX material) with a normal and roughness tile made at load (orange peel, hairline scratches, finger grease). Lit by an **HDRI sky** and a sun. Writes colour, depth and per-pixel motion in one go. Haze is in the material: thicker with distance, thinner with height, warmer toward the sun.
4. **Contact shade** at half size: ambient occlusion plus a short march toward the sun.
5. **Temporal anti-aliasing**: jittered camera, history followed by motion, clipped to the neighbourhood.
6. **Bloom**, five sizes, bright things only.
7. **Film**: motion blur along each pixel's motion (180 degree shutter), ACES tone curve, slight vignette and grain.

**Why motion is exact.** A piece's position is a formula of its landing order and one number, `uB`. The vertex shader runs the formula twice, with this frame's number and last frame's. Nothing is animated on the CPU.

**Cost.** About 2,400 pieces, 50 draw calls, 0.49 million triangles in the scene pass (2,188 pieces on phones). `main.js` watches frame time and lowers the internal resolution (never below .55) when frames run slow.

**Not done:** screen-space reflections (gold and plastic reflect the sky, not each other) and depth of field.

**Not tested:** a real graphics card, a real phone, Safari, Firefox. All checks ran in Chromium with software rendering, so frame rate is unknown.
