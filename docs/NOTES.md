# Notes

## How a place works
Each place is one real photograph, cut into three layers: what is behind, the wall with a gate in it, and what stands in front. A depth map says how far away every part is, so the browser can bend the layers into 3D and walk you through the gate. The next place is drawn first, only inside the gate, and the current one goes on top.

**Adding or changing a place**
1. Pick a photo with an opening in the middle and a licence that allows changes. Put the credit in `photos.html` and `CREDITS.md`.
2. Add it to `tools/places.json` and run `python tools/place.py <photo folder> <depth model.onnx> <id>`. It writes four files to `assets/places/` and a check picture next to the photo.
3. Add it to `js/places.js`. `legs` is how much of the walk is walking and how much is zoom: use a low number when people stand close, or they stretch.

## Colour
The photographs do all of it. The page itself is black on white paper. No gradients, no tints, no house colour.

## Speed
Measured 25 Dec 2026 on a computer with no graphics card, scrolling top to bottom in 15 seconds. Real devices will be far faster. The comparison is what counts.

| | Round 11 | Round 12 |
|---|---|---|
| Ready to look at, computer | 14.9 s | 0.5 s |
| Ready to look at, phone size | 11.6 s | 0.3 s |
| Middle frame, computer | 1,150 ms | about 1,000 ms (runs vary, 800 to 1,020) |
| Middle frame, phone size | 500 ms | 267 ms |

Phones get a coarser mesh and fewer pixels. Only the places near you stay in memory. If a machine still struggles, the picture gets a bit softer by itself. Reduced motion swaps the walk for a cross-fade. No WebGL gives the plain page.

## Content
Services, films, wins, shows, brands and contact details come from digitallyinspiredmedia.com and the DigitallyInspiredTV channel, read 21 Dec 2026. They live in `js/data.js` and `index.html`.
- Latitudes are the places' real ones, and the order only ever goes down.
- 150 lamps, because the agency says 150+ awards. Seven are named (`WINS`), checked against the awards picture on their site.
- The copy says top brands, never a count. `CLIENTS` and the sheet `assets/clients.webp` (7 across) share one order. **Never draw a logo from memory.**
- No growth figures anywhere: the agency has not published any we can cite.

## Copy
Say it out loud first. One thought a stop. Short, a bit cheeky, no agency words, no dashes. Puns on south, down, up and north are the running joke, so use one per stop at most.

## Languages
The page is English. One word per headline arrives in Tamil, Telugu, Kannada or Malayalam, then turns to English. Words live in `js/words.js`; after changing one, run `tools/fonts.py`. Screen readers and reduced motion get plain English. **No native reader has checked them yet.**

## Respect
Two photographs are of working temples, Thanjavur and Rameswaram. No brand name goes on either: the logos float on the water in Kerala. Worth a look from someone in Chennai before this goes public.

## Sounds
Nothing is made by Claude. The greetings are Fish Audio voices. The bell and the two background tracks are Seed Audio. Both through Sloosh. Nobody has listened to the final mix yet.

## Hosting
Plain files with relative paths, so any static host works.
- **GitHub Pages:** Settings, Pages, Deploy from a branch, `main`, `/ (root)`. On a free plan the repo must be public first.
- `noindex` in `index.html` keeps it out of Google. Delete that line at launch.
