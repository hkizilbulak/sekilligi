import http from 'http'; import fs from 'fs'; import path from 'path';
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const root = process.cwd(); const types = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(8899);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
page.on('console', (m) => console.log('PAGE', m.text())); page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto('http://localhost:8899/brand.html'); await page.waitForFunction('window.ready === true', null, { timeout: 60000 });
const r = await page.evaluate(() => window.renderBrand());
fs.mkdirSync('brand', { recursive: true });
for (const k in r) fs.writeFileSync(`brand/${k}.png`, Buffer.from(r[k].split(',')[1], 'base64'));
await browser.close(); server.close(); console.log('ok');
