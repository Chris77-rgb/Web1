// Genera el vídeo de la intro fotograma a fotograma con un navegador sin ventana.
// Uso:
//   node tools/render-video.mjs [--fps 30] [--chunk 10] [--workers 2] [--only 3,7] [--dir build/frames]
// Cada tramo de --chunk segundos se codifica en su propio .mp4 (así se puede
// repetir solo una parte). Al final se unen y se añade la banda sonora.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const FPS = Number(args.fps || 30);
const CHUNK = Number(args.chunk || 10);
const WORKERS = Number(args.workers || 2);
const DIR = path.resolve(ROOT, args.dir || 'build/chunks');
const OUT = path.resolve(ROOT, args.out || 'intro/video/journey-to-the-underworld-intro.mp4');
const AUDIO = path.resolve(ROOT, args.audio || 'build/soundtrack.wav');
fs.mkdirSync(DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const { port, close } = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/intro/index.html?capture=1`);
  await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 120000 });
  const err = await page.evaluate(() => window.__error);
  if (err) throw new Error(err);
  return page;
}

const first = await openPage();
const DURATION = await first.evaluate(() => window.__intro.duration);
const nChunks = Math.ceil(DURATION / CHUNK);
let todo = [...Array(nChunks).keys()];
if (args.only) todo = String(args.only).split(',').map(Number);
console.log(`Duración ${DURATION}s · ${FPS} fps · ${nChunks} tramos · tramos a renderizar: ${todo.join(',')}`);

const chunkFile = (i) => path.join(DIR, `chunk_${String(i).padStart(3, '0')}.mp4`);

async function renderChunk(page, i) {
  const f0 = Math.round(i * CHUNK * FPS);
  const f1 = Math.min(Math.round((i + 1) * CHUNK * FPS), Math.round(DURATION * FPS));
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), chunkFile(i)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  const cdp = await page.context().newCDPSession(page);
  for (let f = f0; f < f1; f++) {
    await page.evaluate((t) => window.__intro.renderAt(t), f / FPS);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true });
    const buf = Buffer.from(shot.data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  const s = (Date.now() - t0) / 1000;
  console.log(`tramo ${i} listo (${f1 - f0} fotogramas, ${s.toFixed(0)} s, ${((f1 - f0) / s).toFixed(2)} fps)`);
}

const queue = todo.slice();
const pages = [first];
for (let w = 1; w < WORKERS; w++) pages.push(await openPage());
await Promise.all(pages.map(async (page) => {
  while (queue.length) {
    const i = queue.shift();
    await renderChunk(page, i);
  }
}));
await browser.close();
close();

// unir tramos
const missing = [...Array(nChunks).keys()].filter((i) => !fs.existsSync(chunkFile(i)));
if (missing.length) {
  console.log('Faltan tramos, no se une el vídeo todavía:', missing.join(','));
  process.exit(0);
}
const list = path.join(DIR, 'list.txt');
fs.writeFileSync(list, [...Array(nChunks).keys()].map((i) => `file '${chunkFile(i)}'`).join('\n'));
const silent = path.join(DIR, 'video_silent.mp4');
const run = (cmd, a) => new Promise((res, rej) => {
  const p = spawn(cmd, a, { stdio: 'inherit' });
  p.on('close', (c) => (c === 0 ? res() : rej(new Error(cmd + ' ' + c))));
});
await run('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent]);
// codificación final (más comprimida que los tramos intermedios)
const venc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', String(args.crf || 22), '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
if (fs.existsSync(AUDIO)) {
  await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', silent, '-i', AUDIO, ...venc, '-c:a', 'aac', '-b:a', '192k', '-shortest', OUT]);
  console.log('Vídeo final:', OUT);
} else {
  await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', silent, ...venc, OUT]);
  console.log('Vídeo sin sonido (no se encontró la banda sonora):', OUT);
}
