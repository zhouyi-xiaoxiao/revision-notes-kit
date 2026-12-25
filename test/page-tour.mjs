// Use every page of a built site in a browser without a window, as a reader would, and write down what the pages say:
// a list of lines "page | step | text". Used by browser.test.mjs.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png'};

// Serve a folder to this computer only
export async function serve(dist) {
  const server = http.createServer((req, res) => {
    let f = path.join(dist, path.posix.normalize('/' + decodeURIComponent(req.url.split('?')[0])));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'});
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return {base: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); }};
}

// Runs in the page before anything else: a clock that only moves when it is told to, the same shuffle every time, and
// the file of saved progress is kept instead of being downloaded.
function setUp() {
  const later = window.setTimeout.bind(window), makeUrl = URL.createObjectURL, press = HTMLAnchorElement.prototype.click;
  const kit = window.kit = {wait: ms => new Promise(ok => later(ok, ms)), file: {}};
  let now = Date.parse('2026-01-01T10:00:00Z'), seed = 1, id = 1;
  const intervals = new Map();
  Date.now = () => now;
  window.setInterval = fn => { intervals.set(++id, fn); return id; };
  window.clearInterval = i => intervals.delete(i);
  window.setTimeout = (fn, ms) => (ms >= 500 ? 0 : later(fn, ms)); // messages stay, and the page is not loaded again
  kit.advance = ms => { now += ms; for (const fn of [...intervals.values()]) fn(); };
  Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  URL.createObjectURL = blob => { kit.file.text = blob.text(); return makeUrl.call(URL, blob); };
  HTMLAnchorElement.prototype.click = function () { if (this.download) kit.file.name = this.download; else press.call(this); };
}

// Runs in the page: does everything a reader can do there, and returns what the page said
async function usePage(queries) {
  const lines = [];
  const $ = sel => document.querySelector(sel), $$ = sel => [...document.querySelectorAll(sel)];
  const say = (step, ...texts) => { for (const x of texts) lines.push(`${step} | ${String(x).replace(/\s+/g, ' ').trim()}`); };
  const visible = el => Boolean(el) && el.checkVisibility();
  // What a reader can see or hear, without formulas and code
  const words = (top = document.body, out = []) => {
    if (!visible(top) || top.matches('script,style,.katex,code')) return out;
    for (const a of ['aria-label', 'title', 'placeholder', 'alt']) if (top.hasAttribute(a)) out.push(`[${a}] ${top.getAttribute(a)}`);
    let own = '';
    for (const n of top.childNodes) if (n.nodeType === 3) own += n.data; else if (n.nodeType === 1) words(n, out);
    if (own.trim()) out.push(own);
    return out;
  };
  const text = sel => $$(sel).filter(visible).map(e => e.innerText);
  const click = el => { const e = typeof el === 'string' ? $(el) : el; if (!visible(e)) throw new Error(`cannot see ${el}`); e.click(); };
  const shown = () => $$('.exercise,.tierhead').filter(visible).map(e => e.dataset.exid || e.dataset.tierHead).join(' ');
  const until = async fn => { for (let i = 0; i < 500 && !fn(); i++) await window.kit.wait(10); return fn(); };

  say('start', document.title, $('meta[name=description]').content, ...words());
  click('#theme-toggle'); say('theme', $('#theme-toggle').title);

  // hints, answers and solutions
  for (const b of $$('[data-toggle-all]')) for (const step of ['open all', 'close all']) {
    click(b); say(step, b.innerText, $$('details[open]').length + ' open', ...words($('.content')));
  }

  // exercises: done, flag, filters
  if ($('.exercise')) {
    click('.exercise .done input'); click('.exercise .flag-btn');
    say('done and flagged', ...words($('.phead')), ...words($('.exercise header')));
    const filters = () => $$('[data-ex-filters] button');
    for (const i of filters().keys()) { click(filters()[i]); say('filter', `${filters()[i].innerText}: ${shown()}`); }
    click('[data-fs=all]');
    click('.exercise .flag-btn'); click('[data-fs=flagged]'); say('nothing left', ...text('.filter-empty'));
    click('.filter-empty button'); say('all again', shown());
    click('.exercise .flag-btn');
  }

  // tick boxes
  for (const box of ['.goal-box', '.chk-box', '.plan-cb']) if ($(box)) {
    click(box); say(box, `${$$(box).length} boxes`, ...text('.goal-prog, [data-chk-progress], [data-plan-progress]'));
  }
  for (const reset of ['[data-reset-checklist]', '[data-reset-plan]']) if ($(reset)) { click(reset); say(reset, `${$$('.content :checked').length} ticked`); }

  // timed paper
  if ($('.exam-bar button')) {
    const bar = step => say(step, ...text('.exam-bar'));
    const examMode = on => { if ($('[data-exam-mode]').checked !== on) click('[data-exam-mode]'); };
    click('[data-t-start]'); window.kit.advance(10000); bar('running');
    click('[data-t-start]'); bar('paused');
    examMode(true); click('[data-toggle-all]'); bar('exam mode');
    say('exam mode', `${$$('.exercise .reveal').filter(visible).length} parts visible`);
    click('[data-t-start]'); window.kit.advance(3 * 3600 * 1000); bar('time up');
    examMode(false); click('[data-t-reset]'); bar('reset');
    for (const p of $$('[data-preset]')) { click(p); say('preset', ...text('.exam-clock')); }
    for (const i of $$('.ex-score input')) {
      i.value = '1.5'; i.dispatchEvent(new Event('input'));
      say('mark', i.getAttribute('aria-label'), ...text('.set-score-pill, .scorecard'));
    }
    for (const p of $$('.set-score-pill')) say('set', `${p.previousElementSibling.innerText} > ${p.innerText}`);
    click('[data-clear-set]'); say('cleared', ...text('.set-score-pill, .scorecard'));
  }

  // flashcards
  if ($('#start-flashcards')) {
    click('#start-flashcards'); say('cards', ...words($('.fc-overlay')));
    const finish = () => {
      for (let i = 0; i < 50 && $('[data-fc-flip]'); i++) { click('[data-fc-flip]'); click('[data-fc-got]'); }
      say('cards done', ...words($('.fc-dialog')));
    };
    click('[data-fc-skip]'); click('[data-fc-flip]'); say('card', ...words($('.fc-dialog'))); click('[data-fc-again]'); finish();
    click('[data-fc-restart]'); finish();
    for (const o of $$('[data-fc-week] option')) {
      $('[data-fc-week]').value = o.value; $('[data-fc-week]').dispatchEvent(new Event('change'));
      say('week', o.innerText, ...text('[data-fc-pos]'));
    }
    click('[data-fc-close]');
  }

  // search (the index is loaded once; after that the answer comes at once)
  const box = $('#results'), q = $('#q');
  const search = v => { q.value = v; q.dispatchEvent(new Event('input')); };
  search('zz'); await until(() => !box.hidden);
  for (const v of queries) {
    search(v); await window.kit.wait(0); await window.kit.wait(0);
    const found = [...box.querySelectorAll('a, .none')].map(a => `${a.innerText} <${[...a.querySelectorAll('mark')].map(m => m.innerText).join(',')}>`);
    say(`search ${v}`, ...(box.hidden ? ['(closed)'] : found));
  }

  // save and load progress
  const status = $('[data-backup-status]');
  const said = () => until(() => status.textContent);
  click('[data-export-progress]'); say('exported', await said(), window.kit.file.name);
  const saved = JSON.parse(await window.kit.file.text); say('exported', JSON.stringify(saved.keys));
  const load = async (step, data) => {
    status.textContent = '';
    const files = new DataTransfer(); files.items.add(new File([data], 'x.json'));
    $('[data-import-file]').files = files.files; $('[data-import-file]').dispatchEvent(new Event('change'));
    say(step, await said());
  };
  await load('not a file of progress', '{"keys": []}');
  await load('not JSON', '{');
  await load('too large', ' '.repeat(1100000));
  await load('too many', JSON.stringify({keys: Object.fromEntries(Array.from({length: 301}, (_, i) => [`${document.body.dataset.store}:${i}`, 'x']))}));
  localStorage.clear();
  await load('imported', JSON.stringify(saved));
  say('imported', JSON.stringify(Object.fromEntries(Object.keys(saved.keys).map(k => [k, localStorage.getItem(k)]))));
  return lines;
}

export async function tour(browser, base, pages, queries) {
  const context = await browser.newContext({viewport: {width: 1280, height: 900}, locale: 'en-GB'});
  await context.addInitScript(setUp);
  const lines = [], errors = [];
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(`${page.url()}: ${e}`));
  for (const name of pages) {
    await page.goto(base + name);
    lines.push(...(await page.evaluate(usePage, queries)).map(l => `${name} | ${l}`));
  }
  // Once more, for the progress that the home page and the course pages show
  for (const name of pages) {
    await page.goto(base + name);
    const progress = await page.evaluate(() => [...document.querySelectorAll('[data-progress-for],[data-course-progress],.phead .progress')].map(e => e.innerText.replace(/\s+/g, ' ')));
    lines.push(...progress.map(l => `${name} | again | ${l}`));
  }
  await context.close();
  return {lines, errors};
}
