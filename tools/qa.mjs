// QA: serve dist/ locally (or check a live base URL), load every page at 390 and 1280 px,
// record console errors, KaTeX errors, horizontal overflow, broken internal links; optional screenshots.
// Exits with code 1 if it finds any problem.
// usage: node tools/qa.mjs [--base https://host/] [--shots page1,page2]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {chromePath} from './chrome.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = path.join(ROOT, 'dist');
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('dist/ has no site in it: run npm run build first'); process.exit(1); }
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : null; };
const QA = path.join(ROOT, 'work/qa'); fs.mkdirSync(QA, {recursive: true});
const types = {'.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif'};

let base = opt('--base'); let server;
if (!base) {
  // A small server for dist/ only, reachable from this computer only
  server = http.createServer((req, res) => {
    let p; try { p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); } catch { res.writeHead(400); return res.end('400'); }
    let f = path.resolve(DIST, '.' + p);
    if (f !== DIST && !f.startsWith(DIST + path.sep)) { res.writeHead(404); return res.end('404'); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(res);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}/`;
}
const pages = [];
const walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f === 'index.html') pages.push(path.relative(DIST, path.dirname(p)).replace(/\\/g, '/')); } };
walk(DIST);
const browser = await chromium.launch({executablePath: chromePath(), headless: true});
const report = {base, pages: [], problems: []};
const shots = (opt('--shots') || '').toString().split(',').filter(Boolean);
for (const width of [390, 1280]) {
  const ctx = await browser.newContext({viewport: {width, height: 900}, deviceScaleFactor: width === 390 ? 2 : 1});
  const page = await ctx.newPage();
  let errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const p of pages) {
    errs = [];
    const url = base + (p ? p + '/' : '');
    const resp = await page.goto(url, {waitUntil: 'networkidle'});
    const r = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      katexErr: document.querySelectorAll('.katex-error').length,
      katex: document.querySelectorAll('.katex').length,
      links: [...document.querySelectorAll('a[href]')].map(a => new URL(a.getAttribute('href'), location.href).href).filter(h => h.startsWith(location.origin)),
      fontsOk: document.fonts.status,
    }));
    const rec = {page: p || '/', width, status: resp.status(), ...r, errors: errs.slice()}; delete rec.links;
    report.pages.push(rec);
    if (resp.status() !== 200 || r.overflow > 1 || r.katexErr || errs.length) report.problems.push(rec);
    if (width === 1280) for (const l of new Set(r.links)) { const u = l.split('#')[0]; if (!report._seen) report._seen = new Set(); if (report._seen.has(u)) continue; report._seen.add(u);
      const res = await page.request.get(u); if (res.status() !== 200) report.problems.push({brokenLink: u, from: p, status: res.status()}); }
    if (shots.includes(p || '/')) await page.screenshot({path: `${QA}/${(p || 'home').replace(/\//g, '_')}-${width}.png`, fullPage: false});
  }
  await ctx.close();
}
delete report._seen;
fs.writeFileSync(`${QA}/qa-report.json`, JSON.stringify(report, null, 1));
console.log(`checked ${pages.length} pages x 2 widths at ${base}; problems: ${report.problems.length}`);
for (const pr of report.problems.slice(0, 30)) console.log(' -', JSON.stringify(pr).slice(0, 300));
await browser.close(); if (server) server.close();
process.exitCode = report.problems.length ? 1 : 0;
