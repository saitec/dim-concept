# How to change things here

## The easy way: in your browser

Good for a sentence, a phone number, an award.

1. Find the file in the [README table](README.md#i-want-to-change-x-go-to-y). Open it on GitHub.
2. Press the pencil.
3. Change the words. Leave the `<`, `>`, `'` and `,` around them alone.
4. Press **Commit changes** and pick **Create a new branch**.
5. Open the pull request and wait for the tick. It takes a few minutes.
6. Green? Merge. It's live a few minutes later.

## The proper way: on your computer

```bash
npm install
```

```bash
npm run dev
```

Make a branch, change something, refresh the browser. Before you push:

```bash
npm run check
```

If it looks different now, take the pictures again and commit them too:

```bash
npm run shots
```

## Common jobs

**Add an award.** `apps/web/js/data.js`, the `WINS` list. Copy a line, change it. Only real ones.

**Add a film.** Same file, `FILMS`. You need the bit after `v=` in the YouTube link, and a still from the film saved as `apps/web/assets/films/<that bit>.webp`.

**Change a headline.** Twice: in `apps/web/js/words.js` and in `apps/web/index.html`. The word in `{curly brackets}` is the one that shows up in Tamil, Telugu, Kannada or Malayalam first. Its translations are in the `SAY` list just below. Ask someone who speaks the language.

**New southern letters?** The fonts only carry the letters we use. Get the Anek fonts, name them `latin.ttf`, `tamil.ttf`, `telugu.ttf`, `kannada.ttf` and `malayalam.ttf`, put them in a folder and run:

```bash
pip install fonttools brotli
```

```bash
python packages/paper/fonts.py path/to/that/folder
```

**Move a cut-out.** `apps/web/js/places.js`. `x` and `y` are where it stands, `z` is how far away, `h` is how tall. `tall` holds the phone numbers. Then look at both sizes.

**Add a cut-out.** Pick a photo whose licence allows changes. The scripts in `packages/paper` cut it out, engrave it and give it a paper edge; the top of each file says how. Save it in `apps/web/assets/sheets`, add it in `places.js`, and credit it in `apps/web/photos.html` and `THIRD-PARTY.md`.

**Add a brand.** This one's fiddly. All the logos sit on one picture, `apps/web/assets/clients.webp`, seven across, in the same order as `CLIENTS` in `data.js`. Get the real logo file from the brand.

## Reviewing somebody's change

1. Is the tick green?
2. Read the words out loud. Would you say that?
3. Look at it on a phone.
4. New picture? Is there a credit?
5. Nothing on the temples?

## You see this, do that

| You see | Do |
|---|---|
| "no sheet called boat" | A name in `places.js` has no picture. Check the spelling, or add the file |
| "has no credit" | Add it to `THIRD-PARTY.md` and `photos.html` |
| "headline ... is not in index.html" | You changed the headline in one place. Change the other |
| "loads 8.2 MB before you leave Delhi" | Something new is too big. Make it smaller |
| "scrolls sideways" | Something is wider than a phone |
| Boxes instead of southern letters | Run `fonts.py`, see above |
| Only pictures and words, nothing moves | That browser has no 3D, or `?plain` is in the address |
| Merged, but the site is old | Look at **Actions**. Red means the old site was kept on purpose |
| "Get Pages site failed" or "Not Found" in the live step | Pages is off. See [Switch it on](README.md#switch-it-on) |
