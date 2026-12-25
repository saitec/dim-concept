# Content

Where every piece of text on the DIM concept site lives, where it came from, and how to
change it without breaking the honesty rules.

## Sources

- Agency copy, services, awards, client list, contact details and founding date:
  digitallyinspiredmedia.com, as read on 21 Dec 2026 (stated at the top of `js/data.js`).
- Film titles: the case-study videos on the DigitallyInspiredTV YouTube channel
  (`https://www.youtube.com/user/DigitallyInspiredTV`). Titles are as shown on YouTube.
- Film stills: real frames from each film (YouTube's own mid-film frames, `maxresN.jpg`), not the thumbnails with their text. See the comment above `FILMS` in
  `js/data.js`.
- ShopOS line and sister studios: the ShopOS voice guide, as read on 21 Dec 2026 (comment
  above `SHOPOS` in `js/data.js`).
- Brand tiles: illustrations generated for this concept. The prompt for each tile is in
  `assets/brands/prompts.json` (54 entries, same order as `CLIENTS`). See also
  `docs/BRAND-TILES.md`.

## Where text lives

Two places: static text in `index.html`, and lists in `js/data.js` that `js/main.js` turns
into HTML at load time.

| Block | Text lives in | Rendered into |
|---|---|---|
| Page title, meta description | `index.html` `<title>`, `<meta name="description">` | |
| Loader tag "Unofficial concept redesign" | `index.html` `.loader__tag` | |
| Loader button "Enter" | `index.html` `#enter` | |
| Loader status for screen readers "Loading" / "Loaded" | `index.html` `#loaderStatus` | "Loaded" set by `main.js` |
| Header wordmark "digitally *inspired*", nav, "Dream" button | `index.html` `.header` | |
| Chapter 1 note "150+ awards · Chennai · Bengaluru · Kochi" | `index.html` `.chapter__note` | |
| Five chapter headlines | `index.html` `.chapter h1` / `h2` | Split into letter spans by `main.js`; the full line goes on `aria-label` |
| About paragraph | `index.html` `.what__para` | Split into word spans by `main.js` |
| Services (5) | `js/data.js` `SERVICES` | `#services` |
| Clock label "In existence for … (India time)" | `index.html` `.what__clock` | Value from `FOUNDED` |
| Work heading "Some of our *stories*" | `index.html` `#work h2` | |
| Carousel hint "Drag, or use the arrow keys. Click the middle film to bring it forward." | `index.html` `.carousel__hint` | |
| Films (8) | `js/data.js` `FILMS` | `#films` carousel (title over the lens, "Watch the film" link) |
| Carousel labels "Films", "Brands we work with", "Watch the film" | `js/main.js` `mountCarousels()` | `aria-label`s and the link text |
| Awards heading "150+ awards, *and counting*" | `index.html` `#awards h2` (the number starts at 0) | `#awardCount` counts up to `AWARDS_TOTAL` |
| Named awards (7) | `js/data.js` `WINS` | `#laurels`, one gold laurel each |
| Other shows (6) | `js/data.js` `SHOWS` | `#shows`, prefixed "Also from" |
| ShopOS heading "Digitally Inspired is a ShopOS studio." and "Meet ShopOS" | `index.html` `#studio` | |
| ShopOS line, sister studios, link | `js/data.js` `SHOPOS` | `#shoposLine`, `#shoposSisters` ("Alongside … and …."), `#shoposLink` |
| Clients heading "We work with the biggest brands *in the world*" | `index.html` `#clients h2` | |
| Client tiles (54) | `js/data.js` `CLIENTS` | `#brands` carousel |
| Brand note "54 brands. Each picture is an illustration made for this concept, not a client campaign." | `index.html` `.brands__note` | The number is `CLIENTS.length`, written into `#brandCount` |
| Footer heading, "Start a project" mailto | `index.html` `.footer` | |
| Emails, phones, address, socials | `index.html` `.footer__grid` | |
| Footer bar (credits and disclaimer) | `index.html` `.footer__bar` | |
| "Inspire me again" | `index.html` `.reveal` | |
| Dream caption "Dream mode. Drift with the camera." and "Wake up" | `index.html` `#dream` | |

![About and services](screenshots/06-services.jpg)

### The five chapters

1. We craft inspiring stories for the digital age (the boat and its lantern)
2. We understand where you stand (temple tank)
3. One part tenacity, one part coffee (tumbler)
4. Every detail, with importance (lotus)
5. Let's make a whole lot of noise (horn-flowers)

What stands in brackets is the place on the lake for that chapter (see
[WEBGL-WORLD.md](WEBGL-WORLD.md)). Adding or removing a chapter means adding a stop there and
changing the story height (`.story` in `css/style.css`), so it is a code change, not a content change.

## Data shapes in `js/data.js`

```js
SERVICES     = [[name, subline], ...]       // 5
FILMS        = [[youtubeId, title], ...]    // 8
WINS         = [[award, show, year], ...]   // 7
SHOWS        = [show, ...]                  // 6
AWARDS_TOTAL = 150                          // the count-up target
SHOPOS       = { line, studios: [...], url } // 6 studios, https://shopos.ai
CLIENTS      = [name, ...]                  // 54
FOUNDED      = new Date('2012-05-08T00:00:00+05:30')
```

Curly apostrophes (`’`) are used in names and titles (`Woodward’s`, `Parry’s`,
`Zee5’il Thee Paravattum`, `It’s in our nature`). Keep them curly.

## Client names to image files

Each client name maps to `assets/brands/<slug>.webp`. The function in `js/main.js`:

```js
const slug = (n) => n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
```

Examples: `Star Sports` -> `star-sports`, `Woodward’s` -> `woodward-s`,
`Veranda K-12` -> `veranda-k-12`, `ZEE5` -> `zee5`, `Parry’s` -> `parry-s`.

All 54 names currently resolve to an existing file and there are no unused files (checked
21 Dec 2026). Renaming a client changes its slug, so rename the image too.

## How to add or remove things

### A client

1. Make a 480 x 600 WebP tile in the same style as the others (see `docs/BRAND-TILES.md`
   and the prompts in `assets/brands/prompts.json`). Keep it under 70 KB; the current tiles
   are 38 to 67 KB.
2. Work out the slug with the function above and save as `assets/brands/<slug>.webp`.
3. Add the name to `CLIENTS` in `js/data.js` where you want it in the carousel.
4. Add a matching entry to `assets/brands/prompts.json` so the record stays complete.
5. The count in the note under the carousel follows `CLIENTS.length` by itself. Update the
   `54` in `index.html` (`#brandCount`) too, since that is what shows before the script runs.
6. Only add clients listed on the agency's own site.

To remove a client, delete the name from `CLIENTS`, delete its `.webp` and its
`prompts.json` entry.

### A film

1. Get the YouTube video ID from the DigitallyInspiredTV channel.
2. Save a 1280 x 720 WebP still as `assets/films/<id>.webp` (the current stills are
   1280 x 720, 29 to 144 KB). Use a real frame from the film, not the thumbnail:
   YouTube's mid-film frames (`https://i.ytimg.com/vi/<id>/maxresN.jpg`) are the usual
   source. Pick one without text burned in.
3. Add `['<id>', 'Title as on YouTube']` to `FILMS`.
4. That is all: the carousel takes any number of films, and the counter ("01/08") follows
   the list.

To remove a film, delete its entry and its WebP.

### An award

1. Add `['Award title', 'Show', year]` to `WINS`. Use the exact title shown on the agency's
   awards wall. Years are numbers, not strings.
2. If the show is listed only as a logo with no named title, add it to `SHOWS` instead.
3. The headline number (150) is not computed from `WINS`. It appears three times:
   `AWARDS_TOTAL` in `js/data.js` (the count-up), the chapter note "150+ awards" in
   `index.html`, and the meta description in `index.html`. Change all three if the
   agency's own figure changes.
4. Each award gets its own laurel; the laurels wrap onto more rows, so any number works.

### A service

1. Add `['Name', 'Comma-separated subline']` to `SERVICES`.
2. Numbering is `String(i + 1).padStart(2, '0')`, so it reads 01 to 99.
3. The about paragraph in `index.html` names the services in prose. Update it if the list
   changes meaningfully.

### ShopOS

Edit `SHOPOS` in `js/data.js`: `line` (one sentence), `studios` (the sister studios; the
page writes "Alongside A, B and C."), and `url` (the "Meet ShopOS" link). The heading
"Digitally Inspired is a ShopOS studio." is in `index.html`. Take lines only from ShopOS's
own material.

### Contact details

Edit the footer in `index.html`. Emails appear twice each: the `data-copy` attribute (what
is copied) and the button text (what is shown). The "Start a project" button has its own
`mailto:` with a subject. Phone numbers appear as both `href="tel:..."` (no spaces) and
display text.

## FOUNDED and the clock

`FOUNDED = new Date('2012-05-08T00:00:00+05:30')`: 8 May 2012, midnight India time.

`clock()` in `main.js` runs every second and writes `Xy MMm DDd HH:MM:SS` into `#clock`,
followed by the label "(India time)":

- Everything is counted on India time (UTC+05:30), wherever the visitor is, so every
  visitor sees the same reading.
- Years, months and days are the calendar difference between today in India and the
  founding date, borrowing days from the previous month when needed.
- `HH:MM:SS` is the time of day in India. Because the founding moment was midnight IST, it
  is also the hours, minutes and seconds elapsed.

To change the date, edit `FOUNDED` only. Keep the `+05:30` offset.

## Honesty rules

This is an unofficial concept, built without the agency's sign-off. These rules keep it
from misleading anyone.

- **Brand tiles are illustrations.** They were made for this concept and are not client
  work. The page says so twice: the note under the brands carousel ("Each picture is an
  illustration made for this concept, not a client campaign.") and the footer bar. Keep both. Never caption a tile as a
  campaign, never add a client logo to a tile, never describe a tile as work the agency did.
- **Never invent results.** No campaign numbers, reach, ROI, percentages or "x% growth"
  unless the agency published them and you can cite where.
- **Never invent testimonials or quotes.** No client quotes, names or job titles.
- **Never invent award titles.** `WINS` contains only titles named on the agency's awards
  wall. Shows shown only as logos go in `SHOWS` with no title. Do not upgrade a logo into a
  named award.
- **Film titles come from YouTube.** Do not rewrite them into marketing lines.
- **Film stills are frames from the films.** The footer bar says so. Do not swap in
  generated or stock pictures.
- **Keep the disclaimers.** `<meta name="robots" content="noindex">` in `index.html`, the
  loader tag "Unofficial concept redesign", and the footer bar starting "Unofficial concept
  redesign. Content from digitallyinspiredmedia.com." stay until the agency itself adopts
  the site. Removing any of them is a decision for the agency, not the build team.
- **Keep the credits** in the footer bar: the sounds (CC BY 4.0 requires it; see
  `docs/AUDIO.md`), the 21st.dev "Liquid Glass Carousel" and the ShopOS presence shader.
- When the agency's site changes, re-read it and update `data.js`, then update the date
  in the comment at the top of the file.

![Contact](screenshots/11-contact.jpg)
