#!/usr/bin/env node
// Screenshot chosen moments of a seekable HTML film and build 2x2 contact sheets.
// Usage: node stills.js index.html outdir 3 7.5 13.5 24 [--size 1920x1080]
// Writes outdir/still_01.jpg ... (in time order) and outdir/sheet_01.jpg ... (four stills each, half size).
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
let pw; for (const m of ['playwright', 'playwright-core']) { try { pw = require(m); break; } catch (e) {} }
if (!pw) { console.error('Playwright not found (npm i playwright, or set NODE_PATH).'); process.exit(1); }
const args = process.argv.slice(2); let size = '1920x1080';
const si = args.indexOf('--size'); if (si >= 0) { size = args[si + 1]; args.splice(si, 2); }
const [htmlArg, outArg, ...ts] = args;
if (!htmlArg || !outArg || !ts.length) { console.error('usage: node stills.js index.html outdir t1 t2 ...'); process.exit(1); }
const [W, H] = size.split('x').map(Number), out = path.resolve(outArg);
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^(still|sheet)_\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(out, f));
(async () => {
  const o = { args: ['--disable-gpu', '--hide-scrollbars'] }; if (process.env.CHROME_PATH) o.executablePath = process.env.CHROME_PATH;
  const b = await pw.chromium.launch(o);
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.resolve(htmlArg));
  await p.evaluate(async () => { await document.fonts.ready; });
  const times = ts.map(Number).sort((a, b) => a - b);
  for (const [k, t] of times.entries()) {
    await p.evaluate(t => { window.setT(t); }, t);
    await p.screenshot({ path: path.join(out, `still_${String(k + 1).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 85 });
    console.log(`still_${String(k + 1).padStart(2, '0')}.jpg  t=${t}`);
  }
  await b.close();
  if (errors.length) console.log('PAGE ERRORS:', errors.join(' | '));
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(out, 'still_%02d.jpg'),
    '-vf', `scale=${W / 2}:${H / 2},tile=2x2:color=white`, '-q:v', '3', path.join(out, 'sheet_%02d.jpg')], { stdio: 'inherit' });
  if (r.status === 0) console.log('contact sheets in', out);
})().catch(e => { console.error(e.message || e); process.exit(1); });
