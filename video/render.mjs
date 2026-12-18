// Rendu image par image de index.html (Chromium headless via Playwright).
// Usage :
//   node render.mjs stills 0.5,2.3,...      -> out/stills/t_XXX.jpg
//   node render.mjs frames <from> <to>      -> out/frames/f_00000.jpg (60 fps)
//   node render.mjs audio                   -> out/audio.wav
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const [, , mode, a, b] = process.argv;
const PORT = process.env.PORT || 8765;
const OUT = path.resolve(process.env.OUTDIR || 'out');
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-web-security'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 2000 } });
page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
page.on('pageerror', e => console.error('[pageerror]', e.message));
await page.goto(`http://localhost:${PORT}/${process.env.PAGE || 'index.html'}`);
await page.evaluate(() => window.ready);

const grab = async t => {
  const data = await page.evaluate(async t => { await renderAt(t); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, t);
  return Buffer.from(data.split(',')[1], 'base64');
};

if (mode === 'stills') {
  const dir = path.join(OUT, 'stills'); fs.mkdirSync(dir, { recursive: true });
  for (const t of a.split(',').map(Number)) fs.writeFileSync(path.join(dir, `t_${t.toFixed(2).padStart(6, '0')}.jpg`), await grab(t));
} else if (mode === 'frames') {
  const dir = path.join(OUT, 'frames'); fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  for (let f = +a; f < +b; f++) {
    fs.writeFileSync(path.join(dir, `f_${String(f).padStart(5, '0')}.jpg`), await grab(f / 60));
    if (f % 60 === 0) console.log(`frame ${f} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
} else if (mode === 'audio') {
  const b64 = await page.evaluate(async () => wavBase64(await renderAudio()));
  fs.writeFileSync(path.join(OUT, 'audio.wav'), Buffer.from(b64, 'base64'));
}
await browser.close();
