# Brand tiles

The "We work with the biggest brands in the world" carousel shows one still life per client. All 54 share one visual recipe, so the carousel reads as a single set and no client's real artwork or logo is used.

![Brand carousel](screenshots/13-brands-carousel.jpg)

**These tiles are illustrations made for this concept, not client campaigns.** The page says so under the carousel (`.brands__note` in `index.html`) and again in the footer. Keep both notes for as long as the tiles stay on the site.

## The recipe

Each tile is a familiar object linked to the brand, made out of thousands of small glossy beads in the brand's colours. It sits on a rough stone plinth in front of a violet lime-plaster wall, in soft window light.

The beads tie the tiles to the 3D sculpture at the top of the page, which is also made of beads (22k instanced points in `js/world.js`). The violet wall picks up the dusk sky. The stone plinth keeps every tile grounded at the same height.

The prompt template, with `{object}` and `{colours}` filled from `assets/brands/prompts.json`:

```text
Editorial studio still life. {object}, sculpted entirely from thousands of tiny glossy
round beads in {colours}, with a few white beads as highlights. The bead sculpture stands
on a rough hand-plastered stone plinth in front of a rough, textured lime-plaster wall in
dusky violet and soft pink. Soft natural late-afternoon window light from the left, gentle
shadows, shallow depth of field, 85mm lens, rich tactile texture. No glow, no sparkles,
no text, no letters, no logos.
```

Rules the recipe follows on purpose:

| Rule | Why |
|---|---|
| An object, never a logo or wordmark | A logo would turn it into fake brand work. An object only hints at the brand. |
| "No text, no letters, no logos" in every prompt | Image models like to add lettering. That line removes most of it. Check each result anyway. |
| Brand colours only in the beads | The background stays the same violet plaster, so 54 colours do not clash. |
| Same plinth, light direction and lens on every tile | Without them the set stops looking like one series. |
| No glow or sparkle | It reads as cheap and AI-made, and it fights the real bloom in the 3D scene. |
| 4:5 portrait | The carousel draws each panel at 4:5 (`aspect: 4/5` in `main.js`), so nothing gets cropped. |

## How they were made

| Step | Setting |
|---|---|
| Generator | Sloosh, model `gemini-nano-banana-3` |
| Aspect | 4:5 |
| Output | 1817 x 2272 JPEG per tile |
| Cost | about 0.76 credits per image, about 41 credits for all 54 |
| Review | Every tile was checked on two contact sheets (below). All 54 from the first run were kept. |
| Web export | 480 x 600 WebP, quality 80, 2.8 MB in total (about 52 KB per tile) |

Export command (ffmpeg with libwebp), run per file:

```bash
ffmpeg -i raw/netflix.jpg -vf "scale=480:600:flags=lanczos" -c:v libwebp -quality 80 assets/brands/netflix.webp
```

The 1817 x 2272 originals are not in the repo. If you need print sizes, regenerate the tile in Sloosh from the same prompt.

## File names

`js/main.js` builds each tile's `src` from the client's name in `js/data.js`:

```js
const slug = (n) => n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
```

So `Woodward’s` becomes `woodward-s.webp` and `Veranda K-12` becomes `veranda-k-12.webp`. If you rename a client in `data.js`, rename its file to match, or the carousel shows a blank panel for it.

## Adding a brand

1. Add the name to `CLIENTS` in `js/data.js`. Order there is order on the page.
2. Add a row `["Name", "object", "colours"]` to `assets/brands/prompts.json`. Pick an object a viewer would link to the brand without seeing its logo.
3. Generate one 4:5 image with the template above. Make three or four and keep the best.
4. Check it at 100%: no letters, no logo shapes, no glow, the plinth and wall match the others.
5. Export to `assets/brands/<slug>.webp` with the command above.
6. Nothing else to change: the count under the carousel comes from `CLIENTS.length`, and the carousel picks up the new tile from its slug.

## Contact sheets

![Contact sheet 1](screenshots/19-brand-tiles-sheet-1.jpg)

![Contact sheet 2](screenshots/20-brand-tiles-sheet-2.jpg)

## All 54 prompts

| # | Brand | File | Object | Colours |
|---|---|---|---|---|
| 1 | Netflix | `netflix.webp` | a vintage cinema popcorn bucket overflowing with popcorn, next to a film clapperboard | deep cinema red and black |
| 2 | Spotify | `spotify.webp` | a pair of over-ear headphones resting on a vinyl record | bright green and black |
| 3 | Pepsi | `pepsi.webp` | a classic soda can with condensation drops beside a tall glass of cola with ice | royal blue, red and white |
| 4 | Tinder | `tinder.webp` | a flickering candle flame rising out of two interlocking hearts | coral pink and warm orange |
| 5 | Flipkart | `flipkart.webp` | a shopping bag with a parcel box and a bow, ready for delivery | bright blue and sunshine yellow |
| 6 | PhonePe | `phonepe.webp` | a smartphone standing upright with a payment tick on its screen, beside a few coins | deep purple and white |
| 7 | Rapido | `rapido.webp` | a city scooter with a passenger helmet hanging from the handlebar | bold yellow and black |
| 8 | JioHotstar | `jiohotstar.webp` | a vintage television showing a play button, with a cricket ball beside it | midnight blue, violet and gold |
| 9 | ZEE5 | `zee5.webp` | a film reel unspooling into a smartphone | violet and magenta |
| 10 | Star Sports | `star-sports.webp` | a cricket bat, a red leather ball and three stumps with bails | deep blue, gold and red |
| 11 | Horlicks | `horlicks.webp` | a tall glass of warm malted milk next to a round glass jar of malt powder | warm brown, cream and white |
| 12 | Saint-Gobain | `saint-gobain.webp` | a stack of glass panes and a small modern building facade | cobalt blue, clear and silver |
| 13 | OM System | `om-system.webp` | a compact mirrorless camera with a lens | matte black and silver |
| 14 | Nua | `nua.webp` | a soft folded cotton pad, a small gift box and a hot-water bottle | soft blush pink and peach |
| 15 | Woodward’s | `woodward-s.webp` | a small glass baby-medicine bottle with a dropper and a baby rattle | white, red and soft sky blue |
| 16 | Shopsy | `shopsy.webp` | a pile of small colourful shopping bags and a smartphone | magenta, yellow and blue |
| 17 | Sun TV | `sun-tv.webp` | a retro television with a radiant sun rising behind it | sunset orange and golden yellow |
| 18 | Zee Tamil | `zee-tamil.webp` | a retro television sitting on a traditional kolam floor pattern | violet and saffron orange |
| 19 | Colors | `colors.webp` | a retro television with a rainbow fan of colour swatches bursting out of it | every colour of the rainbow |
| 20 | Gemini TV | `gemini-tv.webp` | a retro television with two stars above it | crimson red and orange |
| 21 | HDFC Life | `hdfc-life.webp` | an umbrella sheltering a small house and a family of three figures | red, navy blue and white |
| 22 | PVR Cinemas | `pvr-cinemas.webp` | a plush cinema seat with a popcorn tub and 3D glasses on it | yellow and black |
| 23 | SPI Cinemas | `spi-cinemas.webp` | a vintage film projector throwing a beam | crimson red and black |
| 24 | Radisson Blu | `radisson-blu.webp` | a neatly made hotel bed corner with a room key card and a bell | deep blue and white |
| 25 | Phoenix Marketcity | `phoenix-marketcity.webp` | a shopping mall facade with a rising phoenix bird above it | red and gold |
| 26 | Netmeds | `netmeds.webp` | pills, capsules and a medicine bottle spilling from a delivery box | teal green and white |
| 27 | CashKaro | `cashkaro.webp` | a piggy bank with coins pouring back into it | orange and blue |
| 28 | CavinKare | `cavinkare.webp` | small shampoo sachets and a bottle of shampoo | every bright colour |
| 29 | Chettinad | `chettinad.webp` | a stack of cement bags beside a concrete pillar | concrete grey and red |
| 30 | Chola | `chola.webp` | a car key and a small family car on a stack of coins | red-orange and gold |
| 31 | GRT Jewellers | `grt-jewellers.webp` | a temple-style gold necklace with matching earrings on a bust | gold and ruby red |
| 32 | TAFE | `tafe.webp` | a farm tractor in a field of crops | tractor red and wheat gold |
| 33 | Naturals | `naturals.webp` | a salon chair with scissors, a comb and a hair dryer | warm orange and white |
| 34 | Green Trends | `green-trends.webp` | a salon mirror with scissors and a comb | fresh green and white |
| 35 | Limelite | `limelite.webp` | salon scissors, a round brush and a hair dryer | lime green and black |
| 36 | Vurve | `vurve.webp` | a luxury salon chair with a hand mirror | black and gold |
| 37 | Medall | `medall.webp` | a rack of laboratory test tubes and a stethoscope | medical blue and green |
| 38 | Billroth Hospitals | `billroth-hospitals.webp` | a stethoscope curled around a small hospital building | hospital blue and white |
| 39 | Kaleesuwari | `kaleesuwari.webp` | cooking-oil bottles beside a heap of sunflower seeds | golden yellow and green |
| 40 | Parry’s | `parry-s.webp` | a heap of sugar cubes and wrapped toffees | orange and white |
| 41 | Gold Winner | `gold-winner.webp` | a bottle of sunflower oil standing among sunflowers | sunflower gold and yellow |
| 42 | Nyle Naturals | `nyle-naturals.webp` | a shampoo bottle surrounded by hibiscus flowers and leaves | leaf green and hibiscus pink |
| 43 | Hot Breads | `hot-breads.webp` | a crusty bread loaf, a croissant and a cream pastry | warm crust brown and cherry red |
| 44 | Torino | `torino.webp` | a glass soda bottle with fizz and a slice of lemon | red and white |
| 45 | Fedora | `fedora.webp` | a fedora hat on a stack of vinyl records | charcoal and gold |
| 46 | Indica | `indica.webp` | a hair-colour bottle with a tinting brush and a lock of hair | burgundy and black |
| 47 | Endemol India | `endemol-india.webp` | a television studio camera and stage lights | magenta and black |
| 48 | The Indian Express | `the-indian-express.webp` | a folded morning newspaper with reading glasses and a cup of tea | black, white and red |
| 49 | Dinamani | `dinamani.webp` | a stack of folded newspapers tied with string | black, white and blue |
| 50 | Asan Memorial | `asan-memorial.webp` | a graduation cap resting on a stack of books | navy blue and gold |
| 51 | Veranda K-12 | `veranda-k-12.webp` | a globe, a stack of books and colouring pencils | orange and teal |
| 52 | Shree Niketan | `shree-niketan.webp` | a school bag with books and a pencil box | maroon and cream |
| 53 | Knockout | `knockout.webp` | a pair of boxing gloves hanging from a hook | red and black |
| 54 | Ad Club Madras | `ad-club-madras.webp` | a megaphone and an award trophy | red and gold |
