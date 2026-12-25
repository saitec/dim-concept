# Notes

## Content
Services, films, wins, shows, brands and contact details come from digitallyinspiredmedia.com and the DigitallyInspiredTV channel, read 21 Dec 2026. They live in `js/data.js` and `index.html`.

- Seven named wins, so seven kalasams. Gopurams traditionally carry an odd number. **Adding an eighth win** needs a new idea or a "biggest seven" rule.
- Latitudes are the cities' real ones, and the order only ever goes down.
- The brick map is a rough mosaic, not a survey. The height of its southern bricks shows no data.
- No growth figures anywhere: the agency has not published any we can cite.

## Copy
Say it out loud first. One thought a stop. Short, a bit cheeky, no agency words, no dashes. Puns on south, down, up and north are the running joke, so use one per stop at most.

## Languages
The page is English. One word per headline arrives in Tamil, Telugu, Kannada or Malayalam, then turns to English and stays. The next visit takes the next language. Words live in `js/words.js`. After changing one, run `tools/gild.py` to redraw the gold sheet (`assets/words.webp`, `js/atlas.js`). Screen readers and reduced motion get plain English. **No native reader has checked them yet.**

## Type
The client's reference is Third Mode (Mega Type), whose free download is for personal use only. So the headlines use our own cut of open fonts. A bought web licence drops in by adding `@font-face{font-family:"Third Mode";...}`; the CSS already asks for it first.

## Respect
The tower borrows a temple's shape, so there are **no gods on it**: only musicians, dancers, elephants, peacocks and yalis, after Golu dolls. Brand names stand on their own wall of plaques and never sit on the tower. Worth a look from someone in Chennai before this goes public.

## Brands
The copy says top brands, never a count. 63 clients from digitallyinspiredmedia.com stand here, each with its real logo in cream on a coloured plaque. Phones load a half-size sheet, `assets/clients-small.webp`. `CLIENTS` in `js/data.js` and the sheet `assets/clients.webp` (7 across, 512 x 294 each) share one order. **Never draw a logo from memory.**

## Awards
The halo holds 150 pots because the agency says 150+ awards. Seven are named (`WINS`), checked against the awards picture on their site.

## Sounds
Nothing is made by Claude. The greetings are Fish Audio voices. The stone, bell, chisel and the two background tracks are Seed Audio. Both through Sloosh. Nobody has listened to the final mix yet.

## Bricks
The bricks are our own generic toy bricks. Do not use the LEGO name, logo or minifigure.

## Hosting
Plain files with relative paths, so any static host works.
- **GitHub Pages:** Settings, Pages, Deploy from a branch, `main`, `/ (root)`. On a free plan the repo must be public first.
- `noindex` in `index.html` keeps it out of Google. Delete that line at launch.
