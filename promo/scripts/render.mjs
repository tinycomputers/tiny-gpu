// Usage: node scripts/render.mjs [still <frame> | video]
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, renderStill, selectComposition} from '@remotion/renderer';

const root = path.resolve(import.meta.dirname, '..');
const pw = path.join(os.homedir(), '.cache/ms-playwright');
const shellDir = fs.readdirSync(pw).find((d) => d.startsWith('chromium_headless_shell'));
const sub = fs.readdirSync(path.join(pw, shellDir)).find((d) => d.startsWith('chrome-headless-shell'));
const browserExecutable = path.join(pw, shellDir, sub, 'chrome-headless-shell');

const [mode = 'video', ...rest] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), onProgress: (p) => p % 25 === 0 && console.log('bundle', p)});
const browser = await openBrowser('chrome', {browserExecutable, chromeMode: 'headless-shell', chromiumOptions: {gl: 'swangle'}, viewport: null, logLevel: 'warn'});
const comp = await selectComposition({serveUrl, id: 'Promo', puppeteerInstance: browser});
fs.mkdirSync(path.join(root, 'out/check'), {recursive: true});
if (mode === 'still') {
  for (const f of rest.map(Number)) {
    await renderStill({composition: comp, serveUrl, frame: f, output: path.join(root, `out/check/f_${String(f).padStart(4, '0')}.png`), puppeteerInstance: browser, overwrite: true});
    console.log('still', f);
  }
} else {
  let last = -1;
  await renderMedia({
    composition: comp, serveUrl, codec: 'h264', crf: 16, outputLocation: path.join(root, 'out/tinygpu-promo.mp4'), puppeteerInstance: browser,
    concurrency: Number(process.env.CONC || 3), overwrite: true, audioBitrate: '256k',
    onProgress: ({progress}) => { const p = Math.floor(progress * 100); if (p !== last && p % 5 === 0) { last = p; console.log('render', p + '%'); } },
  });
  console.log('DONE');
}
await browser.close({silent: false});
process.exit(0);
