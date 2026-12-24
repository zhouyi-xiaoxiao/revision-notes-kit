// List anything on the given pages that sticks out to the right of a phone-width (390 px) screen.
// (KaTeX draws square roots with a very wide picture that it clips itself; those parts are skipped.)
// usage: node tools/overflow.mjs analysis/a01-sequences [vectors/v01-vectors ...]   ("/" means the home page)
// Exits with code 1 if something sticks out or a page is missing.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {chromePath} from './chrome.mjs';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const names = process.argv.slice(2);
if (!names.length) { console.error('Give one or more page names, such as: npm run overflow -- analysis/a01-sequences'); process.exit(1); }
const b = await chromium.launch({executablePath: chromePath()});
const p = await b.newPage({viewport: {width: 390, height: 800}});
let bad = 0;
for (const pg of names) {
  const name = pg.replace(/^\/+|\/+$/g, '');
  const file = path.join(ROOT, 'dist', name, 'index.html');
  if (!fs.existsSync(file)) { console.log(`${pg || '/'}: no such page in dist/ (check the name, and run npm run build first)`); bad++; continue; }
  await p.goto(pathToFileURL(file).href);
  const r = await p.evaluate(() => { const W = document.documentElement.clientWidth; const out = [];
    for (const el of document.querySelectorAll('main *')) { const rc = el.getBoundingClientRect(); if (rc.right > W + 1 && !el.closest('.katex-display,.mathblock,table,pre,.map,.katex.wide,details:not([open]),.katex .hide-tail,.katex svg')) { const k = el.closest('.katex') || el; out.push([k.tagName, k.className.slice?.(0,30), Math.round(rc.right - W), (k.textContent||'').slice(0, 80)]); } }
    const seen = new Set(); return out.filter(o => { const s = o[3]; if (seen.has(s)) return false; seen.add(s); return true; }).slice(0, 12); });
  if (!r.length) { console.log(`${name || '/'}: nothing sticks out`); continue; }
  bad++;
  console.log(`${name || '/'}: ${r.length} thing(s) stick out (tag, class, pixels past the edge, text):`);
  for (const x of r) console.log('  ', JSON.stringify(x));
}
await b.close();
process.exitCode = bad ? 1 : 0;
