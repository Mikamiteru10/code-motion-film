#!/usr/bin/env node
// Render a seekable HTML film (window.TOTAL + window.setT) to MP4.
// Usage:
//   node render.js index.html out.mp4 [--workers 2] [--cuts 20.3,36,44.65] [--fps 30]
//        [--size 1920x1080] [--quality 92] [--crf 18] [--preset veryfast]
//        [--only 2,3] [--concat-only] [--segdir DIR]
// Each segment (between cuts) is filmed frame by frame in headless Chrome, encoded to its own
// MP4 with identical settings, then all segments are joined with the concat demuxer (-c copy).
const path = require('path'), fs = require('fs'), { spawn, spawnSync } = require('child_process');

function loadPlaywright() {
  for (const m of ['playwright', 'playwright-core']) { try { return require(m); } catch (e) {} }
  console.error('Playwright not found. Run `npm i playwright` in the project, or set NODE_PATH to a global install.');
  process.exit(1);
}
function parseArgs(argv) {
  const o = { workers: 2, fps: 30, size: '1920x1080', quality: 92, crf: 18, preset: 'veryfast', cuts: null, only: null, concatOnly: false, segdir: null, _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = () => argv[++i];
    if (a === '--workers') o.workers = +v(); else if (a === '--fps') o.fps = +v();
    else if (a === '--size') o.size = v(); else if (a === '--quality') o.quality = +v();
    else if (a === '--crf') o.crf = +v(); else if (a === '--preset') o.preset = v();
    else if (a === '--cuts') o.cuts = v().split(',').filter(Boolean).map(Number);
    else if (a === '--only') o.only = v().split(',').map(Number);
    else if (a === '--concat-only') o.concatOnly = true; else if (a === '--segdir') o.segdir = v();
    else o._.push(a);
  }
  return o;
}
const opt = parseArgs(process.argv.slice(2));
if (opt._.length < 2) { console.error('usage: node render.js index.html out.mp4 [options]'); process.exit(1); }
const html = path.resolve(opt._[0]), out = path.resolve(opt._[1]);
const [W, H] = opt.size.split('x').map(Number);
const segdir = path.resolve(opt.segdir || out.replace(/\.mp4$/i, '') + '_segments');
fs.mkdirSync(segdir, { recursive: true });
const segName = i => path.join(segdir, `seg_${String(i + 1).padStart(3, '0')}.mp4`);

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + html);
  await page.evaluate(async () => { await document.fonts.ready; });
  const ok = await page.evaluate(() => typeof window.setT === 'function' && typeof window.TOTAL === 'number');
  if (!ok) throw new Error('page must define window.TOTAL (seconds) and window.setT(t)');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  return page;
}
function launch(pw) {
  const o = { args: ['--disable-gpu', '--hide-scrollbars'] };
  if (process.env.CHROME_PATH) o.executablePath = process.env.CHROME_PATH;
  return pw.chromium.launch(o);
}
async function renderSegment(page, i, a, z) {
  const final = segName(i), tmp = final.replace(/\.mp4$/, '.tmp.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(opt.fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', opt.preset, '-crf', String(opt.crf), '-pix_fmt', 'yuv420p', '-r', String(opt.fps), tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise(r => ff.on('close', r));
  const t0 = Date.now();
  for (let f = a; f < z; f++) {
    // Braces matter: returning the GSAP timeline from setT would make Playwright hang serialising it.
    await page.evaluate(t => { window.setT(t); }, f / opt.fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: opt.quality });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  const code = await done;
  if (code !== 0) throw new Error(`ffmpeg failed on segment ${i + 1}`);
  fs.renameSync(tmp, final);
  console.log(`segment ${i + 1}: frames ${a}-${z - 1} (${((z - a) / opt.fps).toFixed(2)} s) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
function concat(n) {
  const list = path.join(segdir, 'list.txt');
  const files = [...Array(n).keys()].map(segName);
  const missing = files.filter(f => !fs.existsSync(f));
  if (missing.length) { console.error('missing segments:', missing.join(', ')); process.exit(1); }
  fs.writeFileSync(list, files.map(f => `file '${f.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status || 1);
  console.log('wrote', out);
}

(async () => {
  const pw = loadPlaywright();
  const probe = await launch(pw);
  const total = await (await openPage(probe)).evaluate(() => window.TOTAL);
  await probe.close();
  const N = Math.round(total * opt.fps);
  let cuts = opt.cuts;
  if (!cuts) { const k = Math.max(1, Math.round(total / 12)); cuts = [...Array(k - 1).keys()].map(j => (j + 1) * total / k); }
  const bounds = [0, ...cuts.map(c => Math.round(c * opt.fps)).filter(f => f > 0 && f < N), N];
  const segs = bounds.slice(0, -1).map((a, i) => [i, a, bounds[i + 1]]);
  if (opt.concatOnly) return concat(segs.length);
  const todo = opt.only ? segs.filter(([i]) => opt.only.includes(i + 1)) : segs;
  console.log(`${total} s, ${N} frames, ${segs.length} segments, rendering ${todo.length} with ${opt.workers} workers`);
  const queue = [...todo].sort((x, y) => (y[2] - y[1]) - (x[2] - x[1])); // longest first
  await Promise.all([...Array(Math.min(opt.workers, queue.length)).keys()].map(async () => {
    const b = await launch(pw); const page = await openPage(b);
    while (queue.length) { const [i, a, z] = queue.shift(); await renderSegment(page, i, a, z); }
    await b.close();
  }));
  concat(segs.length);
})().catch(e => { console.error(e.message || e); process.exit(1); });
