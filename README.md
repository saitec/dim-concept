# Digitally Inspired Media: go down south

The website for Digitally Inspired Media, an agency in Chennai. One idea runs the whole thing: brands go south with this agency and their numbers go north. So scrolling down **is** going south. You start at India Gate, walk through it, come out in Mumbai, and keep going until the land runs out at Kanyakumari.

Every place is a stage of paper cut-outs with real footage behind it. The footage plays as you scroll. The sky tears open on the next city.

![The whole trip, twelve moments](docs/screenshots/all.jpg)

- **The address:** https://saitec.github.io/dim-concept/ (it answers once Pages is on, see [Switch it on](#switch-it-on))
- **Every screen:** [the tour](docs/tour.md), laptop and phone
- **For people:** [CONTRIBUTING.md](CONTRIBUTING.md)
- **For agents:** [AGENTS.md](AGENTS.md)

| Delhi | Kerala | Kanyakumari |
|---|---|---|
| ![India Gate in cut paper](docs/screenshots/02-delhi-phone.jpg) | ![Brand flags over the river](docs/screenshots/10-kerala-phone.jpg) | ![Sunrise and the contact details](docs/screenshots/13-kanyakumari-phone.jpg) |

## Start in two commands

You need [Node](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints. That's it. There is no build step: the files in `apps/web` are the website. Change one, refresh, see it.

Two more, for when you've changed something:

```bash
npm run check
```

```bash
npm run shots
```

The first opens the site like a visitor would and tells you what's broken. The second takes every screenshot again. If they complain that a browser is missing, run `npx playwright install chromium` once.

## What's where

```
apps/web/            the website, exactly as it goes live
  index.html         the places and their words
  photos.html        who made the pictures and clips
  css/  js/  fonts/  how it looks, how it moves, the lettering
  assets/sheets/     the paper cut-outs
  assets/clips/      the footage, as flip books
  assets/plain/      one still picture per place, for browsers without 3D
packages/check/      the visitor test, the screenshots, the small server
packages/paper/      photo in, paper cut-out out. Footage in, flip book out
docs/                screenshots, the tour, how it works
.github/workflows/   check, then go live
THIRD-PARTY.md       whose work we use, and on what terms
```

## I want to change X, go to Y

| I want to change | Go to |
|---|---|
| A sentence, an email, a phone number, the address | `apps/web/index.html` |
| A big headline | `apps/web/js/words.js`, and the same words in `apps/web/index.html` |
| Films, services, awards, brand names | `apps/web/js/data.js` |
| Where a cut-out stands, or which ones are in a city | `apps/web/js/places.js` |
| A city's colours | `ink` in `apps/web/js/places.js` |
| Buttons, scrolling, the walk through the arch | `apps/web/js/main.js` |
| How paper, shadows, rain or footage are drawn | `apps/web/js/film.js` |
| The brand flags, the film screen, the lamp corridor | `apps/web/js/stage.js` |
| Sounds | `apps/web/js/audio.js` and `apps/web/assets/sfx` |
| Credits | `apps/web/photos.html` and `THIRD-PARTY.md`, both |

Want to look at one city without scrolling there? Open the browser console and type `dim.at(3)`. It jumps to place 3 (Hyderabad, we count from 0) and holds. Add `?plain` to the address to see the version without 3D.

## How it goes live

1. You open a pull request.
2. GitHub opens the site in a real browser, on a phone size and a computer size, and walks the whole trip.
3. If something is broken, the pull request goes red and says what.
4. You merge. The same test runs again on `main`.
5. If it passes, the site goes live by itself. Then the robot opens the live page to make sure it answers.

A broken site never replaces a working one. If the test fails, yesterday's site stays up.

## Switch it on

This happens once, and only the owner of the repo can do it.

1. This repo is private. GitHub only puts private repos on Pages if you have a paid plan. So either have a paid plan, or make the repo public.
2. Open **Settings**, then **Pages**. Under **Source**, pick **GitHub Actions**.
3. Open **Actions**, then **Site**, then **Run workflow**.

A few minutes later the address at the top works. The website itself is open to everyone either way, even if the repo stays private.

Going public with the repo? Know this first: old versions come along too. The history holds the client logos, stills from the client's films, and the email address on older commits.

**Want your own web address?** Pages settings has a box for it. Or skip GitHub Pages: `apps/web` is plain files, so any normal web host can take the folder as it is.

## Undo

Something bad went live? Open the pull request that did it and press **Revert**. Merge the new pull request. The old site is back in a few minutes. No panic, nothing is lost.

## What the checks protect

- No file over 3 MB.
- Every cut-out and clip named in the code exists, and every plant and bird is credited.
- Headlines in the drawing and headlines in the page say the same thing.
- The whole trip works at 360 pixels wide and on a computer. No errors, no sideways scroll, no dead links.
- Less than 7 MB loads before you leave Delhi. Today it's about 5.5.
- "Take us south" really ends at the email and phone number. That's the one job this site has.
- The Photos link is there. The photo licences ask for it.
- The bad days work too: footage that never arrives, people who asked for less motion, browsers without 3D.

We broke the site on purpose in three ways (no phone number, a missing boat, a typo in the code) and the checks caught all three.

## How agents read this repo

Agents start at [AGENTS.md](AGENTS.md). It's short: the commands, where things are, what never to do, and what "done" means. Claude Code gets there through `CLAUDE.md`, which only points to it. If you teach an agent something new about this repo, put it there, once. If the rule can be a check instead, make it a check.

## How to treat this repo

- **`main` is the live site.** Whatever lands there, people see.
- **One change, one pull request.** Small ones get read. Big ones get nodded at.
- **Look at it on a phone.** Most visitors will.
- **Say it out loud before you write it.** Short, a bit cheeky, no agency words.
- **Less is the house style.** Before adding a thing, try removing one.

## Keep in mind

- **Two places are working temples,** Thanjavur and Rameswaram. No brand name or logo ever goes on them. Brands hang on flags over the river in Kerala.
- **Logos are never drawn from memory.** Use the real file from the brand or the agency.
- **Only true numbers.** The page says "150+ awards" because the agency says so. It says "top brands", with no count. It shows no growth numbers, because none have been published.
- **The page is hidden from Google right now.** One line in `index.html` does that: `<meta name="robots" content="noindex">`. Delete it on launch day.
- **The pictures are other people's work.** Some licences say changed versions must stay under the same licence. Details in [THIRD-PARTY.md](THIRD-PARTY.md).
- **A new headline word in Tamil, Telugu, Kannada or Malayalam** needs its letters added to the fonts. [CONTRIBUTING.md](CONTRIBUTING.md) shows how.
- **The original photos and videos are not in here.** The finished cut-outs are. To make a new one you need your own photo, or the original through its link in THIRD-PARTY.md.

## Once a month

1. Open the live site on your own phone. Scroll all the way down.
2. Tap the email, the phone number and two films.
3. Look at **Actions**. Is the last run green?
4. New award, new film, new client? Update `js/data.js`.
5. Is the address and phone number still right?

Ten minutes, tops.

## What's still not perfect

- **Nobody has tested it on a real phone, in Safari or in Firefox.** The checks use Chrome.
- **No native reader has checked the four languages.**
- **Nobody has sat down and listened to the sounds.**
- **It's heavy.** The whole trip is about 18 MB on a phone and 23 MB on a computer. It loads city by city, but on slow data you'll notice.
- **One clip has no name next to it.** We couldn't find who filmed the birds over Thanjavur. It is no longer on the page, but the link stays in THIRD-PARTY.md.
- **Someone in Chennai should look at the temple scenes** before the big launch.

How it all works inside: [docs/NOTES.md](docs/NOTES.md). What changed and when: [CHANGELOG.md](CHANGELOG.md).

A [ShopOS](https://shopos.ai) studio.
