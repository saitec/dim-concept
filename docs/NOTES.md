# Notes

## How a place works
A place is a pile of paper sheets standing one behind the other, and a camera that walks through them. Near sheets move more than far ones, so you see real depth. The furthest sheet is real footage: a flip book of 30 to 60 pictures that turns as you scroll, forward or back. To leave, you walk through the monument's own arch while the sky tears open on the next place, which is already standing there.

The opening is the first place seen from the side. Each sheet drops in when it has loaded, so it is an honest loader, then the camera swings round and the pile becomes one picture.

**Adding or changing a sheet**
1. Find a photo or plate with a licence that allows changes. Credit it in `apps/web/photos.html` and `THIRD-PARTY.md`.
2. `packages/paper/matte.py` cuts the subject out, `packages/paper/sheets.py` engraves it and gives it a paper edge. `packages/paper/paint.py` cuts skies, hills and jungle out of old paintings. `packages/paper/surround.py` redraws the wall round the Charminar's arch and the stones of India Gate for the close-ups, where the photographs run out of detail. `packages/paper/puffs.py` works out where every puff of every cloud sits and writes `js/clouds.js`; `film.js` draws them once, when a sky is printed. `packages/paper/houseboat.py` draws the Kerala houseboat. `packages/paper/viaduct.py` draws the railway viaduct and `packages/paper/bridge.py` the Pamban Bridge, stone by stone and beam by beam. `packages/paper/clips.py` packs footage. They work in a folder of their own with the originals in it. The originals are not in this repo.
3. Add it to the place in `apps/web/js/places.js`. The top of that file says what each number does.

## Colour
Every place has its own three inks: teal Delhi, storm blue Mumbai, rose Hyderabad, yellow Hampi, orange and purple Thanjavur, river green Kerala, dark plum Rameswaram, sunrise Kanyakumari. Flat ink and ruled lines, no gradients.

## Speed
Measured 25 Dec 2026 on a computer with no graphics card, scrolling top to bottom in 15 seconds. Real devices will be far faster. The comparison is what counts.

| | Round 12 | Round 13 |
|---|---|---|
| Middle frame, computer | about 1,000 ms | 67 ms |
| Middle frame, phone size | 267 ms | 17 ms |
| Ready to look at | 0.3 to 0.5 s | 0.3 s |

It got faster because there are no meshes: 7 to 90 flat sheets a frame. Only the places near you stay in memory, and footage keeps about 15 frames open. If a machine still struggles, the picture gets a bit softer by itself. Reduced motion shows each place standing still. No WebGL gives the plain page.

## Content
Services, films, wins, shows, brands and contact details come from digitallyinspiredmedia.com and the DigitallyInspiredTV channel, read 21 Dec 2026. They live in `apps/web/js/data.js` and `apps/web/index.html`.
- Latitudes are the places' real ones, and the order only ever goes down.
- 150 lamps, because the agency says 150+ awards. Seven are named (`WINS`), checked against the awards picture on their site.
- The copy says top brands, never a count. `CLIENTS` and the sheet `apps/web/assets/clients.webp` (7 across) share one order. **Never draw a logo from memory.**
- No growth figures anywhere: the agency has not published any we can cite.

## Copy
Say it out loud first. One thought a stop. Short, a bit cheeky, no agency words, no dashes. Puns on south, down, up and north are the running joke, so use one per stop at most.

## Languages
The page is English. One word per headline arrives in Tamil, Telugu, Kannada or Malayalam, then turns to English. Words live in `apps/web/js/words.js`; after changing one, run `packages/paper/fonts.py`. Screen readers and reduced motion get plain English. **No native reader has checked them yet.**

## Respect
Two places are working temples, Thanjavur and Rameswaram. No brand name goes on either: the logos hang on paper flags over the river in Kerala. Worth a look from someone in Chennai before this goes public.

## Sounds
Nothing is made by Claude. The greetings are Fish Audio voices. The bell and the two background tracks are Seed Audio. Both through Sloosh. Nobody has listened to the final mix yet.

Going live, and switching it on: [README](../README.md#how-it-goes-live).

## The press
The stage is drawn into a texture first (`film.clear` starts it), then `film.press` pulls the print: a little sharpening, the darks pulled to one ink, a key line on hard edges, and the tooth of the paper. To compare with and without, set `dim.film.press` aside in the console. It is one full screen pass, so it costs the same everywhere.
