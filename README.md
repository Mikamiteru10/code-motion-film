# code-motion-film

> 用代码做动画短片：一页 HTML/SVG + GSAP 时间轴，无头 Chrome 逐帧拍摄，FFmpeg 合成 MP4。不需要 Canva 或 After Effects。

A Claude skill (and a small toolkit you can use by hand) for making product-launch films, demo shorts and animated explainers **from code**. You write one web page that can draw any moment `t`; a renderer steps through time, screenshots every frame and joins them into an MP4. Text stays crisp, timing is frame-exact, and any shot can be changed by editing code and re-rendering only that segment.

```
story + storyboard → index.html (HTML/SVG + paused GSAP timeline, window.setT)
                   → stills.js       look at the busiest frames first
                   → render.js       parallel segments → concat → MP4
                   → check_video.sh  sample the finished file
```

## Contents

| Path | What it is |
|---|---|
| `SKILL.md` | Instructions Claude follows: story first, page contract, reproducibility rules, GSAP traps, render and check steps |
| `references/storytelling.md` | Launch-film structure, copy rules, the "slideshow or film?" checklist |
| `references/gsap-patterns.md` | Camera moves, kinetic type, typing, motion paths, radar sweep, redaction scanner, phone tap, idle loops |
| `assets/template.html` | A 14-second starter film that already follows the renderer contract |
| `scripts/render.js` | Renders the page to MP4 in parallel segments |
| `scripts/stills.js` | Screenshots chosen moments and makes 2×2 contact sheets |
| `scripts/check_video.sh` | Probes a finished MP4 and makes a 4×4 contact sheet from it |

## Requirements

- Node.js 18+
- FFmpeg (with libx264)
- Chrome/Chromium (Playwright's own, or any installed Chrome via `CHROME_PATH`)
- In your project folder: `npm i gsap playwright` (then `npx playwright install chromium` if you have no Chrome)
- Fonts installed locally (the page must not use the network while rendering)

## Quick start (by hand)

```bash
mkdir my-film && cd my-film
npm init -y && npm i gsap playwright
cp /path/to/code-motion-film/assets/template.html index.html

# look at a few moments first
node /path/to/code-motion-film/scripts/stills.js index.html stills 1 3 6.5 9.8 12.5

# render (cuts = seconds where the film goes through black)
node /path/to/code-motion-film/scripts/render.js index.html "demo film.mp4" --workers 2 --cuts 5.4,8

# check the result
bash /path/to/code-motion-film/scripts/check_video.sh "demo film.mp4"
```

Re-render one changed segment and re-join:

```bash
node scripts/render.js index.html "demo film.mp4" --cuts 5.4,8 --only 2
node scripts/render.js index.html "demo film.mp4" --cuts 5.4,8 --concat-only
```

`render.js` options: `--workers N`, `--cuts s1,s2,…`, `--fps 30`, `--size 1920x1080`, `--quality 92` (JPEG frames), `--crf 18`, `--preset veryfast`, `--only i,j`, `--concat-only`, `--segdir DIR`.

## The page contract

Your HTML must define:

```js
window.TOTAL = 97;                        // length in seconds
window.setT = t => { tl.time(t, true) };  // draw moment t; must return nothing
```

Every frame must depend only on `t`: no `Date`, no unseeded `Math.random()`, no CSS animations, no infinite `repeat`, no network. See `SKILL.md` for the full list and the GSAP traps.

## Using it as a Claude skill

- **Claude Code**: copy this folder to `~/.claude/skills/code-motion-film/` (or your project's `.claude/skills/`).
- **Claude apps**: upload the packaged `code-motion-film.skill` (a zip of this folder) where you manage skills, if your plan and organisation allow custom skills.

Then ask something like "make a 90-second launch film for our product from this proposal".

## Credits

The method follows the "code video" approach described in 宝玉 (@dotey)'s article *Claude Opus 5.5 是怎么做出视频的* (x.com/dotey/article/2105181393638531536), which explains the plan → draw → animate → sound → capture-and-compose pipeline and tools such as HeyGen's HyperFrames and Remotion. This skill is an independent, minimal implementation of that idea. GSAP and Playwright are installed from npm under their own licences.
