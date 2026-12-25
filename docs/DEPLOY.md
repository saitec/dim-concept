# Deploy

The site is plain static files. Anything that serves a folder over HTTPS can host it. Two hosts have been used.

| Where | URL | Updated by |
|---|---|---|
| GitHub Pages | https://saitec.github.io/dim-concept/ (**off since 21 Dec 2026**: the repo went private, and the free plan has no Pages for private repos) | pushing to `main`, once Pages is back |
| Claude artifact | https://claude.ai/artifact/G3UEFkaWEQDRAHSyhV1qsp | the repo owner, from Claude (it is not tied to the repo) |

While the repo is private, the artifact is the only public preview. To bring Pages back, either make the repo public again or move it to a paid plan, then turn Pages on as below. `main` is the source of truth; note in the PR when the artifact needs a refresh.

## GitHub Pages

Settings → Pages:

- Source: **Deploy from a branch**
- Branch: **main**, folder **/ (root)**

A push to `main` usually goes live in about a minute. The Actions tab shows the "pages build and deployment" run.

`.nojekyll` sits at the root, so Pages serves files as they are and skips Jekyll. Keep it: without it, Jekyll can hide or rewrite files and you lose time working out why.

### Paths

Every path in the site is relative (`css/style.css`, `assets/sfx/press.mp3`, `../fonts/...` from CSS). That is why the same files work at `/dim-concept/` on Pages, at `/` on a custom domain and on localhost. Do not add root-relative paths like `/assets/...`. They break on Pages project sites.

### Custom domain

1. Add the domain under Settings → Pages → Custom domain. GitHub writes a `CNAME` file to the repo.
2. At the DNS provider, add a `CNAME` record from `www` to `saitec.github.io`. For an apex domain, add `A` records to GitHub's Pages IPs, as listed in GitHub's docs.
3. Tick **Enforce HTTPS** once the certificate is issued.
4. If the agency adopts the site, remove `<meta name="robots" content="noindex">` from `index.html` and the "Unofficial concept" lines. Do that only once they have approved it.

### Caching

Pages sends files with a short cache lifetime (about 10 minutes). After a deploy, a hard reload shows the change right away. There is no file hashing. If you ever put a CDN in front with long cache times, add a `?v=` query to the CSS and JS links in `index.html`, or add a build step that hashes file names.

## Before you push

Run the [QA checklist](QA-CHECKLIST.md). At minimum:

1. `python3 -m http.server 5341` and open http://localhost:5341
2. Scroll the whole page with sound on. Check the console shows no errors except the known Fabric Grotesk 404 (see [Fonts in the README](../README.md#fonts)).
3. Open http://localhost:5341/?nogl at a 375 px width and check nothing overflows.
4. In a WebGL browser, check both carousels move and the ShopOS shader shows. Press Dream, then Esc.

## Size budget

| Folder | Size now | Budget |
|---|---|---|
| `assets/brands/` | 2.8 MB (54 webp) | 3.5 MB. Tiles load lazily, so this does not block first paint. |
| `assets/sfx/` | 1.7 MB (9 mp3) | 2.5 MB. Loaded after the click on "Enter". |
| `assets/films/` | 464 KB (8 webp, 1280×720) | 600 KB. |
| `shopos/` | 128 KB (shader study + 2 woff2) | Loaded only when the ShopOS section comes near. |
| `fonts/` | 60 KB Amara (+ 248 KB Fabric if licensed) | Convert to woff2 and subset. |
| `assets/lake/` | about 7 MB (8 models with baked light) | 8 MB. The first three load before the page opens, the rest behind it. |
| `vendor/` | about 0.9 MB (Three.js, Lenis, GSAP, minified) | Loaded once. |

GitHub blocks files over 100 MB and warns from 50 MB. A Pages site has a 1 GB limit. This repo is under 30 MB.

## Rolling back

Every deploy is a commit. To roll back, revert the bad commit on `main` and push:

```bash
git revert <sha>
git push origin main
```

Do not force-push to `main`. Teammates and the Pages history depend on it.
