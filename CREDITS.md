# Credits and licences

## Code

The site code in this repo (`index.html`, `css/`, `js/`) was written for this concept. The 3D models were made for it in Python with Blender (`blender/`); none were bought or downloaded. Libraries are in `vendor/`:

| Library | Version | Licence |
|---|---|---|
| [three.js](https://threejs.org) (with `GLTFLoader` and the Meshopt decoder) | 0.187.0 | MIT |
| [Lenis](https://github.com/darkroomengineering/lenis) smooth scroll | 1.1.18 | MIT |
| [GSAP](https://gsap.com) (carousel focus and entry) | 3.12.5 | GSAP standard licence (free, including commercial use) |

`js/carousel.js` is a plain-JS port of the [Liquid Glass Carousel](https://21st.dev/@harshjadhavconnect/components/liquid-glass-carousel) on 21st.dev by harshjadhavconnect, a React + three.js component. The lens shader and timings follow the original. Scroll, keyboard, touch, colour and fallback handling were changed for this page.

`shopos/` is the ShopOS presence shader study (the "Lumen" orb with the ShopOS mark), made by ShopOS and used here to present Digitally Inspired as a ShopOS studio. It is shown in embed mode with its controls hidden. Its fonts are Geist and Geist Mono (SIL OFL 1.1).

## Fonts

| Font | Use | Licence | In repo |
|---|---|---|---|
| GLF Amara, Gliftype Foundry (Sidiq Kamal Nurmawan) | Headlines | SIL Open Font License 1.1 (`fonts/OFL.txt`) | Yes |
| Fabric Grotesk, Fontfabric | Body and UI | Commercial EULA (fontfabric.com) | **No**. Add it locally if you hold a licence |
| Hanken Grotesk | Fallback for Fabric Grotesk | SIL Open Font License 1.1 | Yes (`fonts/OFL-hanken-grotesk.txt`) |

## Sounds

| Files | Source | Licence |
|---|---|---|
| 7 one-shots in `assets/sfx/` (press, release, toggle-on, toggle-off, enter, film, burst) | Wyzowl SFX kit | CC0 1.0. No attribution needed; credited anyway |
| `bed-wind.mp3` | Oculus Audio Pack, OAP-501 | CC BY 4.0. **Attribution required**, given in the site footer |
| `bed-chimes.mp3` | Oculus Audio Pack, OAP-279 | CC BY 4.0. **Attribution required**, given in the site footer |

If you swap the Oculus loops out, you can drop their credit line. If you add any CC BY sound, add its credit to the footer and here.

## Images

| Files | Source |
|---|---|
| `assets/brands/*.webp` (54) | Generated for this concept with Sloosh (`gemini-nano-banana-3`). Prompts are in `assets/brands/prompts.json` and [docs/BRAND-TILES.md](docs/BRAND-TILES.md). They show no logos and are labelled on the page as illustrations, not client work |
| `assets/films/*.webp` (8) | One frame from inside each of the agency's own case-study films on their YouTube channel (DigitallyInspiredTV), taken from YouTube's preview frames. © Digitally Inspired Media and their clients. Used here only to point to those films |
| `assets/mark.svg` (the crystal in the header and loader comes from it) | Redrawn after the agency's crystal mark. © Digitally Inspired Media |
| Award laurels | Drawn in code (`laurel()` in `js/main.js`), after the laurel style of the agency's own awards artwork. Titles and years are the agency's |
| `shopos/wordmark.svg` | The ShopOS wordmark, white, as ShopOS's own rules ask (white or black only) |

## Content

All agency text (services, chapter lines, awards, client names, address and contact details) is from [digitallyinspiredmedia.com](https://digitallyinspiredmedia.com) as of 21 Dec 2026. Client names are trademarks of their owners and appear only as the agency's own client list.

## Inspiration

The structure and feel follow [emotion-agency.com](https://emotion-agency.com). No code or assets were copied from it.
