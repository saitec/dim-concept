# For agents

The Digitally Inspired Media site. Plain HTML, CSS and JavaScript with its own small WebGL 2 drawing code. No build, no framework. `apps/web` is served as it is.

## Commands
- `npm run dev`: serves the site at `http://localhost:4400/dim-concept/`, the same sub-path as the live one
- `npm run check`: the visitor test, about half a minute. Must pass before you push
- `npm run shots`: takes `docs/screenshots` again, about a minute

## Where things are
`js/places.js` lists each place as sheets, back to front; its first lines explain every number. `js/film.js` draws. `js/stage.js` places the sheets and holds flags, cinema and corridor. `js/main.js` turns scroll into "where am I". `js/words.js` has headlines, `js/data.js` the facts. More in `docs/NOTES.md`.

## Never
- Put a brand on Thanjavur or Rameswaram. They are working temples.
- Draw a logo from memory, make up a number, a client or an award, or state how many brands there are.
- Add pictures, video or sound made by an AI generator. Find real ones with a licence that allows changes. The greetings and music that are already here stay.
- Remove the Photos link or a credit.
- Remove `noindex`, change who can see the repo, or push straight to `main` without being asked.
- Add small label text above headlines, em dashes, gradients or agency words.

## Tricky parts
- A headline lives twice: drawn (`words.js`) and in the page for screen readers (`index.html`). Change both.
- New letters in a southern language: run `packages/paper/fonts.py`, or they show in the wrong font.
- `gate` in `places.js` is the real opening in the monument, as a point on its sheet. Swap the sheet and it must be measured again.
- Clips are `.bin` files with a phone version ending in `-tall`. Both must exist.
- Clips load near you and are dropped behind you. A file that fails is marked `lost` and the trip goes on with a flat sky.
- `dim.at(place, stay, walk, opening)` in the console freezes any moment. Each number after the first runs 0 to 1. Use it to look at your change.
- Test machines draw without a graphics card, so they are slow. Compare before and after, never trust one number alone.

## Done means
1. `npm run check` passes.
2. You looked at your change at 390 by 844 and 1440 by 810, with your own eyes, not only the test.
3. If it changed how something looks, `npm run shots` ran and the new pictures are in the commit.
4. New material is credited in `apps/web/photos.html` and `THIRD-PARTY.md`.
5. The pull request says what you did not check.
