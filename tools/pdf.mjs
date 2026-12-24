// Render work/print/<course>.html to dist/pdf/<file>.pdf (A4, page numbers).
// usage: node tools/pdf.mjs [--verbose] [--site=FOLDER] [--out=FOLDER]   (--verbose also prints the scaling counts as JSON)
// Scales down any overflowing display equations / tables / svgs against A4 printable width (180mm ≈ 680px at 96dpi).
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {chromePath} from './chrome.mjs';
import {htmlLang, isEnglish, useLanguage} from './locale.mjs';
import {DIST, WORK, otherArgs, readSite} from './paths.mjs';

const VERBOSE = otherArgs.includes('--verbose');
const SITE = readSite();
try { useLanguage(SITE.lang); } catch (e) { console.error(e.message); process.exit(1); }
// The footer is drawn outside the page: in another language it needs to know which, to choose the right characters
const FOOTER_LANG = isEnglish() ? '' : ` lang="${htmlLang()}"`;
const printVersion = c => path.join(WORK, 'print', c.key + '.html');
// Looked at before anything is written: a dist/ with only a pdf/ folder in it would stop the next build
for (const c of SITE.courses) if (!fs.existsSync(printVersion(c))) throw new Error(`missing print version of ${c.key}: run npm run build first`);
fs.mkdirSync(path.join(DIST, 'pdf'), {recursive: true});

const A4_CONTENT_PX = 678; // (210mm - 30mm margins) / 25.4 * 96 ≈ 680.3px (tiny 2px safety margin)
const MIN_SCALE = 0.58;

const browser = await chromium.launch({
  executablePath: chromePath(),
  headless: true
});
const page = await browser.newPage({viewport: {width: A4_CONTENT_PX, height: 1000}});
const errs = [];
page.on('pageerror', e => errs.push(String(e)));

for (const c of SITE.courses) {
  const src = printVersion(c);
  await page.goto(pathToFileURL(src).href, {waitUntil: 'networkidle'});
  await page.emulateMedia({media: 'print'});
  await page.evaluate(() => document.fonts.ready);
  const blank = await page.evaluate(() => [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.getAttribute('src')));
  if (blank.length) {
    console.error(`PICTURES MISSING in ${c.key}:`, blank);
    process.exitCode = 1;
  }

  // Deterministic two-pass scaling pass against exact A4 printable width
  const stats = await page.evaluate((minScale) => {
    let scaledMath = 0, transformedMath = 0, scaledTables = 0, scaledInline = 0;

    // 0. A link to a local file would not work in the PDF and would record the folder it was built in: drop it
    for (const a of document.querySelectorAll('a[href]')) {
      if (/^file:/i.test(a.href) && !a.getAttribute('href').startsWith('#')) a.removeAttribute('href');
    }

    // 1. Scale display equations natively via font-size so layout width & height shrink cleanly with zero overlap
    const kds = [...document.querySelectorAll('.katex-display')];
    for (const el of kds) {
      const box = el.closest('.mathblock') || el.parentElement;
      const cw = Math.min(el.clientWidth || Infinity, box ? box.clientWidth : Infinity);
      if (!cw || !isFinite(cw)) continue;
      if (el.scrollWidth > cw + 1) {
        const inner = el.querySelector('.katex') || el;
        let ratio = (cw - 2) / el.scrollWidth;
        const clamped = Math.max(minScale, ratio * 0.97);
        inner.style.fontSize = (clamped * 100).toFixed(2) + '%';
        scaledMath++;
        // Refine once if KaTeX struts/delimiters scaled slightly sub-linearly
        if (el.scrollWidth > cw + 1) {
          const ratio2 = ((cw - 2) / el.scrollWidth) * clamped * 0.98;
          const clamped2 = Math.max(minScale, ratio2);
          inner.style.fontSize = (clamped2 * 100).toFixed(2) + '%';
        }
        // Final fallback via transform: scale if still exceeding (with height adjustment so zero vertical overlap)
        if (el.scrollWidth > cw + 1) {
          const rem = Math.max(minScale, (cw - 2) / el.scrollWidth);
          const beforeH = inner.getBoundingClientRect().height;
          inner.style.display = 'inline-block';
          inner.style.transformOrigin = 'left center';
          inner.style.transform = `scale(${rem.toFixed(4)})`;
          el.style.textAlign = 'left';
          el.style.height = Math.ceil(beforeH * rem + 4) + 'px';
          el.style.overflow = 'visible';
          transformedMath++;
        }
      }
    }

    // 2. Scale wide tables cleanly
    for (const tbl of document.querySelectorAll('table')) {
      const par = tbl.parentElement;
      const cw = par ? par.clientWidth : tbl.clientWidth;
      if (cw && tbl.scrollWidth > cw + 1) {
        const r = Math.max(0.7, ((cw - 2) / tbl.scrollWidth) * 0.97);
        tbl.style.fontSize = (r * 100).toFixed(1) + '%';
        scaledTables++;
      }
    }

    // 3. Constrain any wide SVGs (not those KaTeX draws root signs and wide accents with: they would vanish)
    for (const svg of document.querySelectorAll('svg')) {
      if (svg.closest('.katex')) continue;
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
    }

    // 4. Gently shrink any standalone inline .katex wider than its enclosing block container
    for (const k of document.querySelectorAll('.content .katex')) {
      if (k.closest('.katex-display')) continue;
      const blk = k.closest('p, li, td, th, dd, div.bbody, div.exbody, div.reveal-body');
      if (!blk) continue;
      const style = getComputedStyle(blk);
      const avail = blk.clientWidth - parseFloat(style.paddingLeft || 0) - parseFloat(style.paddingRight || 0);
      const kw = k.getBoundingClientRect().width;
      if (avail > 80 && kw > avail + 2) {
        const r = Math.max(0.68, ((avail - 2) / kw) * 0.97);
        k.style.fontSize = (r * 100).toFixed(1) + '%';
        scaledInline++;
      }
    }

    // Verify remaining overflow across display equations & recall answer visibility
    const remainingKD = kds.filter(el => {
      const inner = el.querySelector('.katex') || el;
      const cw = el.clientWidth;
      if (inner.style.transform) return inner.getBoundingClientRect().width > cw + 2;
      return el.scrollWidth > cw + 2;
    }).map(el => ({sw: Math.round(el.scrollWidth), cw: Math.round(el.clientWidth), txt: (el.textContent || '').slice(0, 50)}));

    const recallBlocks = [...document.querySelectorAll('.blk-recall .reveal.answer')];
    const recallVisible = recallBlocks.filter(el => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 4).length;

    return {
      totalKD: kds.length,
      scaledMath,
      transformedMath,
      scaledTables,
      scaledInline,
      remainingClipped: remainingKD.length,
      remainingSample: remainingKD.slice(0, 5),
      recallTotal: recallBlocks.length,
      recallVisible
    };
  }, MIN_SCALE);

  const out = path.join(DIST, 'pdf', c.pdf);
  await page.pdf({
    path: out,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    margin: {top: '16mm', bottom: '18mm', left: '15mm', right: '15mm'},
    headerTemplate: '<span></span>',
    footerTemplate: `<div${FOOTER_LANG} style="font-size:7.5px;width:100%;padding:0 15mm;display:flex;justify-content:space-between;color:#59606e;font-family:Arial,sans-serif"><span>${c.name} · ${SITE.pdfFooter || SITE.title}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`
  });

  const relOut = path.relative(process.cwd(), out).split(path.sep).join('/');
  const fit = stats.remainingClipped ? `${stats.remainingClipped} equations still too wide` : 'all equations fit';
  console.log(`${relOut}: ${fs.statSync(out).size} bytes; ${fit}; recall answers shown ${stats.recallVisible}/${stats.recallTotal}`);
  if (VERBOSE) console.log('  ', JSON.stringify(stats));
  if (stats.remainingClipped > 0) {
    console.error(`CLIPPED DISPLAY EQUATIONS in ${c.key}:`, stats.remainingSample);
    process.exitCode = 1;
  }
  if (stats.recallVisible !== stats.recallTotal) {
    console.error(`HIDDEN RECALL ANSWERS in ${c.key}: ${stats.recallVisible}/${stats.recallTotal}`);
    process.exitCode = 1;
  }
}

if (errs.length) {
  console.error('page errors:', errs);
  process.exitCode = 1;
}
await browser.close();
