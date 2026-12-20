# Content

Where every piece of text on the DIM concept site lives, where it came from, and how to
change it without breaking the honesty rules.

## Sources

- Agency copy, services, awards, client list, contact details and founding date:
  digitallyinspiredmedia.com, as read on 21 Dec 2026 (stated at the top of `js/data.js`).
- Film titles: the case-study videos on the DigitallyInspiredTV YouTube channel
  (`https://www.youtube.com/user/DigitallyInspiredTV`). Titles are as shown on YouTube.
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
| Loader buttons "Enter with sound" / "or without" | `index.html` `#enterAudio`, `#enterSilent` | |
| Header wordmark "digitally *inspired*" and nav | `index.html` `.header` | |
| Chapter 1 note "150+ awards · Chennai · Bengaluru · Kochi" | `index.html` `.chapter__note` | |
| Five chapter headlines | `index.html` `.chapter h1` / `h2` | Split into letter spans by `main.js` |
| About paragraph | `index.html` `.what__para` | Split into word spans by `main.js` |
| Services (5) | `js/data.js` `SERVICES` | `#services` |
| Clock label "In existence for" | `index.html` `.what__clock` | Value from `FOUNDED` |
| Work heading "Some of our *stories*" | `index.html` `#work h2` | |
| Films (8) | `js/data.js` `FILMS` | `#cards` |
| Awards heading "150+ *awards*" | `index.html` `#awards h2`; the number counts up to `150` in `main.js` | `#awardCount` |
| Named awards (7) | `js/data.js` `WINS` | `#wins` |
| Other shows (6) | `js/data.js` `SHOWS` | `#shows`, prefixed "Also" |
| Clients heading "54 brands, *one story* each" | `index.html` `#clients h2` | |
| Client tiles (54) | `js/data.js` `CLIENTS` | `#brands` |
| Tile note "Illustrations made for this concept, not client campaigns." | `index.html` `.brands__note` | |
| Footer heading, "Start a project" mailto | `index.html` `.footer` | |
| Emails, phones, address, socials | `index.html` `.footer__grid` | |
| Footer bar (credits and disclaimer) | `index.html` `.footer__bar` | |
| "Inspire me again" | `index.html` `.reveal` | |

![About and services](screenshots/08-about-services.jpg)

### The five chapters

1. We craft inspiring stories for the digital age (crystal)
2. We understand where you stand (cube)
3. One part tenacity, one part coffee (heart)
4. Every detail, with importance (sphere)
5. Let's make a whole lot of noise (ring)

The shape in brackets is what the bead sculpture in `js/world.js` turns into for that
chapter. The number of chapters is tied to the 3D camera stops (`KEYS`) and the story
height (`.story{height:600vh}`). Adding or removing a chapter is a code change, not a
content change.

## Data shapes in `js/data.js`

```js
SERVICES = [[name, subline], ...]           // 5
FILMS    = [[youtubeId, title], ...]        // 8
WINS     = [[award, show, year], ...]       // 7
SHOWS    = [show, ...]                      // 6
CLIENTS  = [name, ...]                      // 54
FOUNDED  = new Date('2012-05-08T00:00:00+05:30')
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
3. Add the name to `CLIENTS` in `js/data.js` where you want it in the grid.
4. Add a matching entry to `assets/brands/prompts.json` so the record stays complete.
5. Update the count in the heading in `index.html` ("54 brands, ..."). It is hard-coded.
6. Only add clients listed on the agency's own site.

To remove a client, delete the name from `CLIENTS`, delete its `.webp` and its
`prompts.json` entry, and update the heading count.

### A film

1. Get the YouTube video ID from the DigitallyInspiredTV channel.
2. Save a 1280 x 720 JPG still as `assets/films/<id>.jpg` (the current stills are
   1280 x 720, 118 to 169 KB). The YouTube thumbnail at
   `https://i.ytimg.com/vi/<id>/maxresdefault.jpg` is the usual source.
3. Add `['<id>', 'Title as on YouTube']` to `FILMS`.
4. Layout: the desktop grid has fixed positions for `.c1` to `.c8` only (`css/style.css`).
   A ninth film gets class `c9`, which has no rule, so it will fall into the next free grid
   cell. Add a `.c9` rule (and so on) when you add a film. Under 900 px all cards stack and
   it does not matter.

To remove a film, delete its entry and its JPG. The remaining cards shift up one position
each, so check the desktop layout.

### An award

1. Add `['Award title', 'Show', year]` to `WINS`. Use the exact title shown on the agency's
   awards wall. Years are numbers, not strings.
2. If the show is listed only as a logo with no named title, add it to `SHOWS` instead.
3. The headline number (150) is not computed from `WINS`. It appears three times: the
   chapter note in `index.html`, the `150` in the count-up in `js/main.js`
   (`Math.round(150 * ...)`), and the meta description in `index.html`. Change all three
   if the agency's own figure changes.

### A service

1. Add `['Name', 'Comma-separated subline']` to `SERVICES`.
2. Numbering is `0${i + 1}`, so it reads 01 to 09. A tenth service would show "010". Change
   the template in `main.js` if you go past nine.
3. The about paragraph in `index.html` names the services in prose. Update it if the list
   changes meaningfully.

### Contact details

Edit the footer in `index.html`. Emails appear twice each: the `data-copy` attribute (what
is copied) and the button text (what is shown). The "Start a project" button has its own
`mailto:` with a subject. Phone numbers appear as both `href="tel:..."` (no spaces) and
display text.

## FOUNDED and the clock

`FOUNDED = new Date('2012-05-08T00:00:00+05:30')`: 8 May 2012, midnight India time.

`clock()` in `main.js` runs every second and writes `Xy MMm DDd HH:MM:SS` into `#clock`:

- Years, months and days are the calendar difference between today and the founding date,
  borrowing days from the previous month when needed.
- `HH:MM:SS` is the visitor's current local time of day. Because the founding moment was
  midnight, this reads as elapsed hours only for visitors in India time.
- The date parts use the visitor's local time zone. West of UTC+05:30 the founding date
  falls on 7 May locally, so the day count is one higher than in India.

To change the date, edit `FOUNDED` only. Keep the `+05:30` offset.

## Honesty rules

This is an unofficial concept, built without the agency's sign-off. These rules keep it
from misleading anyone.

- **Brand tiles are illustrations.** They were made for this concept and are not client
  work. The page says so twice: the note under the grid ("Illustrations made for this
  concept, not client campaigns.") and the footer bar. Keep both. Never caption a tile as a
  campaign, never add a client logo to a tile, never describe a tile as work the agency did.
- **Never invent results.** No campaign numbers, reach, ROI, percentages or "x% growth"
  unless the agency published them and you can cite where.
- **Never invent testimonials or quotes.** No client quotes, names or job titles.
- **Never invent award titles.** `WINS` contains only titles named on the agency's awards
  wall. Shows shown only as logos go in `SHOWS` with no title. Do not upgrade a logo into a
  named award.
- **Film titles come from YouTube.** Do not rewrite them into marketing lines.
- **Keep the disclaimers.** `<meta name="robots" content="noindex">` in `index.html`, the
  loader tag "Unofficial concept redesign", and the footer bar starting "Unofficial concept
  redesign. Content from digitallyinspiredmedia.com." stay until the agency itself adopts
  the site. Removing any of them is a decision for the agency, not the build team.
- **Keep the sound credits** in the footer bar (CC BY 4.0 requires it; see `docs/AUDIO.md`).
- When the agency's site changes, re-read it and update `data.js`, then update the date
  in the comment at the top of the file.

![Contact](screenshots/13-contact.jpg)
