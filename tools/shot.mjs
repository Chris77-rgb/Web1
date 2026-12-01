// Captura de pantalla de la intro (depuración).
// Uso: node tools/shot.mjs "<query>" salida.png [tiempo1,tiempo2,...]
//   query: por ejemplo "showcase=jack&yaw=0.3"  o  "capture=1"
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { startServer } from './server.mjs';

const [query = 'showcase=jack', out = 'shot.png', times = ''] = process.argv.slice(2);
const { port, close } = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(`http://127.0.0.1:${port}/intro/index.html?${query}`);
try {
  await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 120000 });
} catch (e) { logs.push('timeout esperando __ready'); }
const err = await page.evaluate(() => window.__error);
if (err) logs.push('[error] ' + err);
if (times) {
  const list = times.split(',').map(Number);
  for (const [idx, t] of list.entries()) {
    const t0 = Date.now();
    await page.evaluate((tt) => window.__intro.renderAt(tt), t);
    const name = out.replace(/\.png$/, `_${String(idx).padStart(3, '0')}.png`);
    await page.screenshot({ path: name });
    console.log('frame', t, '->', name, (Date.now() - t0) + 'ms');
  }
} else {
  await page.screenshot({ path: out });
  console.log('->', out);
}
if (logs.length) console.log(logs.slice(0, 40).join('\n'));
await browser.close();
close();
