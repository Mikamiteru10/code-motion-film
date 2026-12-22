---
name: code-motion-film
description: Make animated MP4 videos from code — product-launch films, pitch/demo shorts, animated explainers, workshop or conference teasers — by writing one HTML/SVG page with a GSAP timeline and filming it frame by frame in headless Chrome, then joining with FFmpeg. Use this whenever someone wants a video, promo, launch film, animated demo or "a short film for our product/project/talk" and there is no video editor (no Canva, After Effects, Premiere), or when text and diagrams must stay crisp and exactly timed. Also use it to turn slides, a proposal or an architecture page into a story-led film instead of an auto-playing slideshow.
---

# Code motion film

A video is a list of still frames. This skill writes a web page that can draw **any moment `t`** on demand, then a renderer steps `t` from 0 to the end, screenshots each frame and pipes the JPEGs into FFmpeg. Text stays sharp, timing is exact to the frame, and any shot can be changed by editing code and re-rendering only that segment.

```
story + storyboard  →  index.html (HTML/SVG + one paused GSAP timeline, window.setT)
                    →  stills.js   (look at the busiest frames first)
                    →  render.js   (parallel segments → concat → MP4)
                    →  check_video.sh (sample the finished file)
```

## Requirements

Node 18+, FFmpeg, Chrome or Chromium, and in the project folder `npm i gsap playwright` (or point `NODE_PATH` at a global Playwright). If Playwright's own browser is not installed, set `CHROME_PATH=/path/to/chrome`. Fonts must be local (system fonts or `@font-face` with local files): the page must not need the network while rendering.

## 1. Story before pixels

The most common failure is a film that is really **an auto-playing slideshow**: headline, table, next headline. People asked for a video because they want to *feel* something happen. Before drawing anything, write `STORYBOARD.md` with beats, times and the few words on screen. Read `references/storytelling.md` for the launch-film structure, copy rules and the slideshow-vs-film checklist. In short:

- one character, one place, one concrete moment (a developer at 17:40 on a Friday, not "organisations face risks")
- show cause and effect on screen (a packet flies out the window; a ring appears on the map)
- features are **actions in the world**, not rows in a table
- 3–8 words on screen at a time, set as large kinetic type; numbers only if the audience needs them
- a reveal (product name), then 3–4 capability beats, then a calm close and an end card
- invented data (IDs, domains, times) is fine for a demo, but say so to the user; don't invent statistics

Default length: 60–100 s for a launch film, 2–3 min for an explainer. 1920×1080, 30 fps. Ask about length or tone only if the request is truly open; otherwise pick and say what you picked.

## 2. Build the page

Start from `assets/template.html` (copy it into the project folder next to `node_modules/`). It already has the contract the renderer relies on:

- `window.TOTAL` — length in seconds
- `window.setT(t)` — draw the moment `t`. **Wrap the body in braces so it returns nothing** (`t => { tl.time(t, true) }`). If it returns the GSAP timeline, Playwright tries to serialise that huge object and the render hangs forever with no error.
- one `gsap.timeline({paused:true})` holding every tween at an absolute time
- layers (`.layer` divs) for each set (world map, close-up, phone, ledger…), switched by opacity; a `#black` overlay for cuts; a vignette on top
- helpers: `words()` kinetic type, `pop()`, `show()/hide()`, `cam()` camera with edge clamping, typing effect, motion paths

Patterns for cameras, typing, radar sweeps, line drawing, phone taps, redaction and idle loops are in `references/gsap-patterns.md`. Read it when you need one of them.

### Rules that keep every frame reproducible

A frame must depend only on `t`:
- no `Date`, `performance.now()`, `Math.random()` (use a fixed list or a seeded PRNG), no CSS animations or transitions, no video/audio elements playing, no network
- idle motion (steam, blinking LEDs, a robot arm) = tweens with **finite** `repeat` placed on the timeline. `repeat:-1` makes the timeline infinite
- if a tween uses `stagger:{repeat, yoyo}`, do not also put `repeat` on the tween itself, or each child repeats twice over
- callbacks (`onUpdate`, `call`) are not reliable when seeking; animate properties instead (e.g. typing = width in `ch` with `ease: steps(n)`)

### GSAP traps found the hard way

- `fromTo` renders its *from* state immediately at build time. A later `fromTo` on the same property of the same element overwrites the earlier one's start state, so things show up too early. Use `to` for later changes.
- An SVG `<g transform="translate(x,y)">` tweened with `y` loses its translate. For SVG groups, fade with opacity, or put the motion on an inner group.
- Measure layout with `getBoundingClientRect()` **before** creating tweens that move those elements (their from-states are applied at build time).
- MotionPathPlugin: use `tl.to(el, {motionPath:{path:'#p'}})`; tween scale or opacity in a separate tween.
- CSS class names are global; a scene class like `.g4` can silently restyle another scene's element. Prefix per scene.
- The camera layer scaled below 1, or panned past its edge, shows empty background; clamp it (the template's `cam()` does).

## 3. Look before rendering

Run stills at the 6–20 moments with the most on screen (mid-transition, densest labels, every scene's last state):

```bash
node scripts/stills.js index.html stills 3 7.5 13.5 24 49 61 72 95
```

It writes JPEGs plus 2×2 contact sheets (`stills/sheet_01.jpg` …). Open the sheets and fix overlaps, clipped labels, empty halves of the frame and text over busy art (add a scrim) before the full render. Re-run stills after edits. This is the cheapest place to catch problems: a full render costs minutes.

## 4. Render

```bash
node scripts/render.js index.html "My film.mp4" --workers 2 --cuts 20.3,36,44.65,54.7
```

- `--cuts` are seconds where the film has a hard cut or black frame; each segment becomes its own MP4 (same codec settings) and they are joined with `-c copy`. Without `--cuts` it splits into ~12 s chunks.
- `--workers` = number of headless browsers in parallel; use about the number of CPU cores.
- Defaults: 1920×1080, 30 fps, JPEG quality 92, x264 `-preset veryfast -crf 18`, yuv420p, faststart.
- A segment is written as `*.tmp.mp4` and renamed only when FFmpeg exits 0, so a stopped render never leaves a short file that looks finished.
- Changing one shot later: re-render only the segments it touches with `--only 2,3`, then `--concat-only`.

If anything hangs, check for stray Chrome processes from an earlier run (`pkill -f chrome`) and for a `setT` that returns a value.

## 5. Check and deliver

```bash
bash scripts/check_video.sh "My film.mp4"
```

Prints duration and frame count and writes a 4×4 contact sheet of evenly spaced frames from the **finished file**. Look at it, then deliver the MP4. Tell the user what is illustrative (invented names, IDs, logos), and that sound is a separate step.

## Sound (later)

Music or a voice-over goes on without re-rendering pictures: `ffmpeg -i film.mp4 -i music.mp3 -map 0:v -map 1:a -c:v copy -c:a aac -shortest out.mp4`. For narration, generate speech first and set the beat times in the timeline to the speech timestamps, so pictures land on the words.
