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
Five headlines, the logo and the city names keep switching: Tamil, Telugu, Hindi, Malayalam, Kannada, then English for longest. All in `js/tongues.js`. Real words with the same meaning, never random letters. **Written without a native reader. Get one person per language to check them before launch.**
The Indian-script font files hold only the letters in use. After changing words, run `tools/cut-fonts.py` again and subset, or missing letters fall back to a system font.

## Type
The client's reference is Third Mode (Mega Type), whose free download is for personal use only. So the headlines use our own cut of open fonts. A bought web licence drops in by adding `@font-face{font-family:"Third Mode";...}`; the CSS already asks for it first.

## Respect
The tower borrows a temple's shape, so there are **no gods on it**: only musicians, dancers, elephants, peacocks and yalis, after Golu dolls. Brand names circle the tower and never sit on it. Worth a look from someone in Chennai before this goes public.

## Bricks
The bricks are our own generic toy bricks. Do not use the LEGO name, logo or minifigure.

## Hosting
Plain files with relative paths, so any static host works.
- **GitHub Pages:** Settings, Pages, Deploy from a branch, `main`, `/ (root)`. On a free plan the repo must be public first.
- `noindex` in `index.html` keeps it out of Google. Delete that line at launch.
