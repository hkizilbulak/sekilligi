import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }

const root = process.cwd();
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  let p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(d);
  });
}).listen(Number(process.env.PORT || 8765));

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('console', (m) => console.log('PAGE', m.text()));
page.on('pageerror', (e) => console.log('ERR', e.message));
const DAY = process.env.DAY || '1'; const WEEK = process.env.WEEK || '1'; const TAG = WEEK === "1" ? `d${DAY}` : `w${WEEK}d${DAY}`;
await page.goto('http://localhost:' + (process.env.PORT || 8765) + '/index.html?day=' + DAY + '&week=' + (process.env.WEEK || '1'));
await page.waitForFunction('window.ready === true', null, { timeout: 60000 });

const mode = process.argv[2];
fs.writeFileSync(`out/sfx_${TAG}.json`, JSON.stringify(await page.evaluate(() => window.SFX)));
const grab = async (t) => Buffer.from((await page.evaluate((t) => window.renderAt(t), t)).split(',')[1], 'base64');
if (mode === 'endseg') {
  const fps = 30, dur = await page.evaluate(() => window.DURATION), f0 = Math.floor((dur - 2.45) * fps), n = Math.round(fps * dur);
  fs.writeFileSync(`out/${TAG}_endseg.txt`, String(f0 / fps));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', `out/${TAG}_endseg.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = f0; f < n; f++) { const buf = await grab(f / fps); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
} else if (mode === 'stills') {
  for (const t of process.argv.slice(3).map(Number)) fs.writeFileSync(`out/${TAG}_${t}.jpg`, await grab(t));
} else {
  const fps = 30, n = Math.round(fps * (await page.evaluate(() => window.DURATION)));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', `out/${TAG}_tmp.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < n; f++) {
    const buf = await grab(f / fps);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log('frame', f, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  if (code === 0) fs.renameSync(`out/${TAG}_tmp.mp4`, `out/${TAG}_silent.mp4`);
  console.log('ffmpeg exit', code);
}
await browser.close();
server.close();
