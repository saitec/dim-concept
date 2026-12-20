# Audio

How sound works on the DIM concept site, which file plays when, and how to change it.

Code: `js/audio.js` (the `Sound` class, 75 lines) and the sound wiring in `js/main.js`.
Files: `assets/sfx/` (9 MP3s, 1,793,246 bytes, about 1.8 MB).

## The one hard rule

Every sound is a recorded file. There is no WebAudio synthesis anywhere: no oscillators,
no generated noise, no procedural pads. The client asked for this explicitly ("don't use
Claude to generate sounds"). Keep it that way. If you need a new sound, find a recorded
file with a clear licence and add it to `assets/sfx/` (see "How to swap or add a sound").

There are also no whooshes or shimmers. Earlier builds played them on chapter changes and
after the burst; they were removed, files and code. Chapter changes are now silent (the
lens still pulses). Do not add them back.

WebAudio is used only to decode, route, mix and play the files. If any document ever
disagrees with this, `js/audio.js` is the source of truth.

## Sources and licences

| Group | Files | Source | Licence |
|---|---|---|---|
| One-shots (7) | `press`, `release`, `toggle-on`, `toggle-off`, `enter`, `film`, `burst` | Wyzowl SFX kit | CC0 |
| Wind bed | `bed-wind` | Oculus Audio Pack, OAP-501 | CC BY 4.0 |
| Chimes bed | `bed-chimes` | Oculus Audio Pack, OAP-279 | CC BY 4.0 |

The original 13 one-shots came from Wyzowl clips WSFX-227, 228, 133, 134, 005, 270, 017,
301, 300, 298, 234, 265 and 262; six of them (the whooshes and shimmers) have since been
deleted. Which number became which file was not recorded, so do not add a mapping unless
you re-derive it from the original kit.

CC BY 4.0 needs attribution. It is in the footer bar in `index.html`: "Sounds: Wyzowl SFX
kit (CC0) and Oculus Audio Pack (CC BY 4.0)." Do not remove that line while either OAP file is in use. If you add another CC BY file,
add its credit there too. CC0 files need no credit, but keep the Wyzowl mention for clarity.

## File inventory

Measured with `ffprobe` (duration, channels, stream bitrate) and `ffmpeg -af volumedetect`
(sample peak). All files are MP3, 44.1 kHz, stereo.

| File | Duration (s) | Ch | Bitrate | Size (bytes) | Peak (dBFS) |
|---|---:|---:|---:|---:|---:|
| `bed-chimes.mp3` | 31.61 | 2 | 128 kbps | 506,192 | -9.2 |
| `bed-wind.mp3` | 73.98 | 2 | 128 kbps | 1,184,122 | -5.6 |
| `burst.mp3` | 2.95 | 2 | 160 kbps | 59,708 | -3.5 |
| `enter.mp3` | 1.25 | 2 | 160 kbps | 25,753 | -3.1 |
| `film.mp3` | 0.34 | 2 | 160 kbps | 7,466 | -3.5 |
| `press.mp3` | 0.10 | 2 | 160 kbps | 2,760 | -3.4 |
| `release.mp3` | 0.10 | 2 | 160 kbps | 2,761 | -3.4 |
| `toggle-off.mp3` | 0.08 | 2 | 160 kbps | 2,243 | -3.4 |
| `toggle-on.mp3` | 0.08 | 2 | 160 kbps | 2,241 | -3.5 |

The two beds are 1.69 MB of the 1.79 MB total. The 7 one-shots together are about 103 KB.

The comment in `audio.js` says the one-shots are peak-normalised to -3 dB. The measured
peaks sit between -3.1 and -3.5 dBFS, which matches (MP3 encoding moves peaks slightly).

## The `Sound` class

One instance is created in `main.js` (`const sound = new Sound()`). It is a plain ES class
with no dependencies. With `?debug` in the URL it is also on `window.sound`.

| Member | What it does |
|---|---|
| `on` | `true` while sound is enabled. `play()` does nothing when `false`. |
| `buffers` | Decoded `AudioBuffer`s keyed by file name (without `.mp3`). |
| `loaded` | Promise that resolves when all 9 fetches have settled. Created in `build()`. |
| `start()` | Sets `on = true`, builds the graph on first call, resumes the context, fades master to 1 (time constant 0.4 s). |
| `stop()` | Sets `on = false`, fades master to 0 (time constant 0.15 s). Does not suspend the context. |
| `build()` | Creates the `AudioContext`, the gain graph, fetches and decodes all files, then starts both beds. |
| `loop(name, dest)` | Starts a looping buffer source into `dest`, at a random offset. |
| `play(name, volume = 0.5, delay = 0)` | Plays a one-shot with small random pitch and level drift. |
| `press()` | Button-down click, quieter when clicks come fast. |
| `update(m, v, dream = 0)` | Called every frame. Sets the bed levels from scene visibility, scroll speed and dream mode. |

### The gain graph

```
one-shot source -> per-play gain (volume x drift) -> fx (0.55) --\
bed-wind source  -> windGain (driven by update) -----------------+-> out (master, 0..1) -> destination
bed-chimes source -> chimeGain (driven by update) ---------------/
```

- `out` is the master. It starts at 0 and is the only thing `start()` and `stop()` touch.
- `fx` is a fixed 0.55 bus for all one-shots: `play(name, 0.5)` reaches the master at about
  0.275 before drift. The beds bypass `fx`.

### Loading

`build()` fetches every file in `FILES` from `assets/sfx/${name}.mp3`, decodes it with
`decodeAudioData`, and stores it in `buffers`. A missing or broken file logs a console
warning, for example `[sound] could not load assets/sfx/burst.mp3: 404`. The rest still
load, and `play()` simply returns for the missing name. When everything has settled, both
beds start looping, each at a random offset so the 74 s wind and 32 s chimes never line up
the same way twice.

### Unlock on click (autoplay policy)

Browsers block audio until the user interacts with the page, so the `AudioContext` is
created inside a click:

1. The loader shows one button, "Enter" (`#enter`), once loading reaches 100%.
2. Clicking it calls `enter()`, which always calls `sound.start()` inside the click
   handler. That creates the context and calls `ctx.resume()` during a user gesture, which
   satisfies Chrome, Safari and Firefox.
3. Once `loaded` resolves, `enter` plays at volume 0.6.

There is no "enter without sound". Visitors who want quiet use the header toggle.

`?skip` calls `enter()` with no click. The context is created but the browser keeps it
suspended. Every `pointerdown` on the page calls `sound.ctx?.resume()`, so the first click
or tap unlocks it, and the beds (and the queued `enter`) start then.

### `play(name, vol, delay)`

```js
s.playbackRate.value = rand(0.95, 1.05);   // +/- 5% pitch and speed
g.gain.value = volume * rand(0.88, 1.04);  // -12% to +4% level
s.start(c.currentTime + delay);            // delay in seconds
```

The drift is there so repeated clicks never sound copied. Keep it small: beyond about
+/-8% pitch, short clicks start to sound like different sounds.

### `press()` streak softening

```js
this.streak = now - this.lastPress < 180 ? this.streak + 1 : 0;
this.play('press', 0.45 * 0.75 ** Math.min(this.streak, 4));
```

Presses less than 180 ms apart count as a streak. Each step multiplies by 0.75, capped at
4 steps: 0.450, 0.338, 0.253, 0.190, then 0.142 for every further fast press.

### Beds: `update(m, v, dream)`

`main.js` calls `sound.update(inStory || inReveal ? 1 : 0, Math.abs(vel) / 50)` every frame,
and `sound.update(1, 0, 1)` every frame while dream mode is on. `m` is 1 while the 3D world
is on screen, 0 on the light page. `v` is scroll speed, clamped to 1 inside. `dream` is 0 or 1.

```js
wind  = (0.12 + 0.3 * v) * (0.35 + 0.65 * m) * (1 - 0.5 * dream)   // time constant 0.3 s
chime = 0.16 * m + 0.22 * dream                                    // time constant 0.8 s
```

| State | Wind | Chimes |
|---|---:|---:|
| 3D world, not scrolling | 0.12 | 0.16 |
| 3D world, scrolling fast | 0.42 | 0.16 |
| Light page, not scrolling | 0.042 | 0 |
| Light page, scrolling fast | 0.147 | 0 |
| Dream mode | 0.06 | 0.38 |

So on the light page the wind drops to about a third and the chimes fade out. In dream mode
the chimes come up and the wind halves. The wind never goes fully silent while sound is on.

## Event table

All volumes are the `volume` argument before the 0.55 fx bus and before drift.

| Event | Trigger (where) | File | Volume | Notes |
|---|---|---|---:|---|
| Enter | `enter()` in `main.js` (the "Enter" click or `?skip`) | `enter` | 0.6 | Plays after `loaded` resolves. |
| Button or link down | `pointerdown` on any `a` or `button` | `press` | 0.45 (streak-softened) | Not for `#soundToggle` or anything inside `.loader`. |
| Button or link up | next `pointerup` anywhere | `release` | 0.4 | Always pairs with the press, even if the pointer moved off. |
| Keyboard activation | `keydown` Enter or Space on a focused `a` or `button` (not repeats) | `press`, then `release` | 0.45 / 0.4 | Release 90 ms after the press. Same exceptions as the pointer. |
| Carousel moves on | the middle picture of the films or brands carousel changes | `release` | 0.16 | A soft tick per picture. |
| Carousel picture forward | a picture is brought forward | `film` | 0.45 | |
| Carousel picture back | a forward picture is put back | `release` | 0.3 | |
| Sound toggle on | `#soundToggle` click | `toggle-on` | 0.5 | Plays after `loaded` resolves. |
| Sound toggle off | `#soundToggle` click | `toggle-off` | 0.5 | `stop()` runs 200 ms later so the click is heard. |
| Sculpture burst | story progress `p > 4.5` | `burst` | 0.7 | Once per pass; re-arms when `p < 4.3`. Skipped under reduced motion. |
| Ambient wind | always while on | `bed-wind` | 0.042 to 0.42 | See `update()`. Loops. |
| Ambient chimes | always while on | `bed-chimes` | 0 to 0.38 | See `update()`. Loops. |

Chapter changes, dream mode on and off, and the ShopOS section play no one-shot.

## Mute toggle and persistence

- The header button `#soundToggle` has `aria-pressed` set to `"true"` or `"false"`, and the
  four bars animate only when it is `"true"` (CSS `.sound[aria-pressed="true"] i`).
  `enter()` sets it to `"true"`.
- Clicking it flips `sound.on`. Turning on calls `start()`; turning off plays `toggle-off`
  and calls `stop()` 200 ms later.
- The choice is **not persisted**. There is no `localStorage` or `sessionStorage` in the
  site's own `js/`. Every visit enters with sound on.
- `stop()` only fades the master to 0. The context keeps running and the beds keep looping
  silently. That costs a little CPU but means turning sound back on is instant.

If you add persistence for "off", have `enter()` skip `start()` when the stored choice is
off. Turning sound on later still needs a click, which the toggle provides.

## How to swap or add a sound

### Swap a file

1. Pick a recorded file with a licence that allows web use (CC0 or CC BY preferred). Add
   any required credit to the footer bar in `index.html`.
2. Trim silence from the start. Clicks must start within 5 ms of the file start or they
   feel late.
3. Normalise (below), encode to MP3, save over the old name, and test it in the mix on
   laptop speakers and headphones.

### Normalise

One-shots are peak-normalised to -3 dBFS. Integrated loudness (LUFS) is not reliable for
files under 0.4 s (`ebur128` reports -70 LUFS for `press`, `release`, `film` and the
toggles), so use peak for one-shots.

Measure the peak:

```sh
ffmpeg -hide_banner -i in.wav -af volumedetect -f null - 2>&1 | grep max_volume
# max_volume: -7.8 dB   -> gain needed = -3 - (-7.8) = 4.8 dB
```

Apply it and encode:

```sh
ffmpeg -i in.wav -af "volume=4.8dB" -ar 44100 -c:a libmp3lame -b:a 160k assets/sfx/new.mp3
```

For a bed (anything long and continuous), loudness-normalise instead:

```sh
ffmpeg -i in.wav -af loudnorm=I=-22:TP=-3:LRA=11 -ar 44100 -c:a libmp3lame -b:a 128k assets/sfx/bed-new.mp3
```

-22 LUFS matches the current `bed-wind` (-22.0 LUFS measured). `bed-chimes` measures
-26.2 LUFS. The beds are then set much lower again by `windGain` and `chimeGain`.

### Mono or stereo

- All 9 current files are stereo. Clicks, presses and toggles gain nothing from it: mono
  (`-ac 1`) halves their size and plays through both speakers. Use mono for new UI clicks.
- Keep stereo for the burst and both beds, where width is the point.
- Beds must loop without a click at the seam. Check the last and first 50 ms are near zero
  or cross-fade the ends before export.

### Add a new sound

1. Add the file to `assets/sfx/`.
2. Add its name (without `.mp3`) to the `FILES` array at the top of `js/audio.js`.
   If you skip this, it will never be fetched.
3. Call `sound.play('name', volume)` where it should fire. For a new looping bed, create a
   gain node in `build()`, call `this.loop('name', gainNode)` after `loaded`, and drive the
   gain in `update()`.

### File size budget

- Current total: 1.79 MB. All 9 files are fetched when the visitor enters, not on page load.
- One-shots: keep each under 60 KB (the largest now is `burst` at 59.7 KB). Short clicks
  should be under 10 KB.
- Beds: keep each under 1.2 MB (`bed-wind` is 1.18 MB). A new bed should replace an old
  one, not add to them, unless the team agrees to raise the budget.
- Keep the whole `assets/sfx/` folder under 2 MB.

## Mixing rules

- One-shots go through `fx` (0.55). Do not connect a one-shot straight to `out`; it will be
  almost twice as loud as everything else.
- Keep `volume` arguments between 0.16 (the carousel tick, the quietest) and 0.7 (`burst`,
  the one big moment and the loudest). UI clicks stay at 0.4 to 0.5: felt more than heard.
- Keep the random drift on every one-shot (`play()` does this). Do not add a second
  `AudioBufferSourceNode` path without drift.
- One event, one one-shot. Press and release are a pair split across the click; nothing
  else stacks.
- Beds must stay under the one-shots. If a bed is audible over a button click on laptop
  speakers, it is too loud.
- Do not add sounds to hover, scroll or chapter changes. Sound happens on press, release,
  enter, the toggle, carousel moves and the burst only.

## Known gaps

- Not yet reviewed on phone speakers. The mix was set on laptop speakers and headphones.
  Small phone speakers lose the low end of `bed-wind` and `burst`; the clicks may come out
  louder than intended relative to the beds.
- Mute state is not persisted between visits (see above).
- iOS: the silent/ring switch mutes WebAudio on many iOS versions. Users with the switch on
  silent will hear nothing even after "Enter". There is no on-screen hint.
- If the `AudioContext` is suspended again later (for example when an iOS tab goes to the
  background and comes back), the next pointer press or key press resumes it.
- `prefers-reduced-motion` only skips the burst. Everything else plays.
