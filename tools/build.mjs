// Build the static revision site into dist/ (and intermediate print bundles into work/print/).
// usage: node tools/build.mjs [--strict] [--date=YYYY-MM-DD] [--site=FOLDER] [--out=FOLDER]   (see paths.mjs)
import fs from 'node:fs';
import path from 'node:path';
import {parseFile, renderNodes, mathErrors, mathHints, mdToHtml, plainText, esc, TIERS} from './render.mjs';
import {pictures} from './images.mjs';
import {allForms, formsSource, found, htmlLang, ownForms, scriptData, t, tHtml, useLanguage} from './locale.mjs';
import {DIST, ROOT, SITE_DIR, WORK, emptyFolder, readSite} from './paths.mjs';

const WORK_PRINT = path.join(WORK, 'print');
const SITE = readSite();
// Language of the site: a file in locales/, English if "lang" is not set
try { useLanguage(SITE.lang); } catch (e) { console.error(e.message); process.exit(1); }
// Date shown in the footer: --date=YYYY-MM-DD, or the BUILD_DATE environment variable, or today
const dateArg = process.argv.find(a => a.startsWith('--date='));
const BUILD_DATE = (dateArg && dateArg.slice(7)) || process.env.BUILD_DATE || new Date().toISOString().slice(0, 10);
// Strict mode (--strict, or STRICT=1): stop with an error if any formula fails to render or a picture is missing
const STRICT = process.argv.includes('--strict') || Boolean(process.env.STRICT);
// Short label used in page titles, e.g. "Sequences · Calculus · <shortTitle>"
const SHORT = SITE.shortTitle || SITE.title;
// Prefix for everything the pages keep in the reader's browser (theme, ticks, progress)
const STORE = SITE.storagePrefix || 'notes';
// Colour theme of a course: a class name defined in assets/site.css (falls back to the course key)
const theme = c => c.theme || c.key;

emptyFolder(DIST, dir => fs.existsSync(path.join(dir, 'build-info.json')));
emptyFolder(WORK_PRINT, dir => fs.readdirSync(dir).every(f => f.endsWith('.html')));
const write = (rel, s) => { const p = path.join(DIST, rel); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, s); };

// ---------- assets ----------
const kat = path.join(ROOT, 'node_modules/katex/dist');
fs.mkdirSync(path.join(DIST, 'assets/katex/fonts'), {recursive: true});
fs.copyFileSync(path.join(kat, 'katex.min.css'), path.join(DIST, 'assets/katex/katex.min.css'));
for (const f of fs.readdirSync(path.join(kat, 'fonts'))) if (f.endsWith('.woff2')) fs.copyFileSync(path.join(kat, 'fonts', f), path.join(DIST, 'assets/katex/fonts', f));
for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) {
  const src = path.join(ROOT, 'assets', f);
  fs.copyFileSync(src, path.join(DIST, 'assets', f));
  if (f === 'favicon.ico' || f === 'apple-touch-icon.png') fs.copyFileSync(src, path.join(DIST, f));
}
write('robots.txt', 'User-agent: *\nDisallow: /\n');
write('.nojekyll', '');
if (SITE.cname) write('CNAME', SITE.cname + '\n');
// Address of the online version, printed on the PDF cover (optional)
const ONLINE = SITE.url ? SITE.url.replace(/\/?$/, '/') : (SITE.cname ? `https://${SITE.cname}/` : '');

// ---------- load content ----------
const PICS = pictures(path.join(SITE_DIR, 'content'), DIST);
const courses = SITE.courses.map(c => {
  const dir = path.join(SITE_DIR, 'content', c.key);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort() : [];
  const pages = [];
  let intro = null;
  for (const f of files) {
    const {fm, nodes, shown} = parseFile(path.join(dir, f));
    if (f === 'index.md') { intro = {fm, nodes, shown}; continue; }
    if (fm.draft) continue;
    pages.push({fm, nodes, shown, slug: fm.slug, kind: fm.kind || 'topic'});
  }
  const topics = pages.filter(p => p.kind === 'topic').sort((a, b) => a.fm.week - b.fm.week);
  const extras = (c.extras || []).map(k => pages.find(p => p.slug === k)).filter(Boolean);
  return {...c, intro, topics, extras, all: [...topics, ...extras]};
});

const searchIndex = [];
const pageList = [];

// ---------- templates ----------
const rel = (from, to) => { let r = path.posix.relative(path.posix.dirname('/' + from), '/' + to); if ((to === '' || to.endsWith('/')) && r) r += '/'; return r || './'; };

const THEME_INIT = `<script>(function(){try{var t=localStorage.getItem(${JSON.stringify(STORE + ':theme')});if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;}catch(e){}})();</script>`;
// In another language: the words that assets/site.js and assets/site.css need (they have the English ones themselves)
const inScript = data => JSON.stringify(data).replace(/</g, '\\u003c');
const WORDS = scriptData();
const cssText = s => `"${s.replace(/["\\<\n]/g, c => `\\${c.codePointAt(0).toString(16)} `)}"`;
const WORDS_STYLE = WORDS ? `<style>:root{--scroll-hint:${cssText(t('page.scrollHint'))}}</style>\n` : '';
const WORDS_SCRIPT = WORDS ? `<script type="application/json" id="site-words">${inScript(WORDS)}</script>\n` : '';
const THEME_ICON = `<svg class="ico-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><svg class="ico-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;

function shell({file, title, desc, course, body, active, printable = true, extraJson = ''}) {
  const up = rel(file, '');
  const courseNav = course ? `<div class="side-backdrop" id="side-backdrop" hidden></div><nav class="side" id="side" aria-label="${tHtml('page.coursePages', {course: esc(course.name)})}">
    <a class="side-course" href="${rel(file, course.key + '/')}">${esc(course.name)}</a>
    <div class="side-label">${tHtml('page.topicsInOrder')}</div>
    <ol class="side-list">${course.topics.map(p => `<li${active === p.slug ? ' class="on"' : ''}><a href="${rel(file, course.key + '/' + p.slug + '/')}"><span class="wk">${p.fm.week}</span>${mdToHtml(p.fm.short || p.fm.title, file, true)}</a></li>`).join('')}</ol>
    ${course.extras.length ? `<div class="side-label">${tHtml('page.together')}</div>` : ''}
    <ul class="side-list extras">${course.extras.map(p => `<li${active === p.slug ? ' class="on"' : ''}><a href="${rel(file, course.key + '/' + p.slug + '/')}">${esc(p.fm.short || p.fm.title)}</a></li>`).join('')}
    <li><a href="${rel(file, 'pdf/' + course.pdf)}">${tHtml('page.downloadPdf')}</a></li></ul>
  </nav>` : '';
  return `<!doctype html>
<html lang="${htmlLang()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc || SITE.tagline)}">
${THEME_INIT}
<link rel="stylesheet" href="${up}assets/katex/katex.min.css">
<link rel="stylesheet" href="${up}assets/site.css">
${WORDS_STYLE}<link rel="icon" href="${up}favicon.ico" sizes="any">
<link rel="icon" href="${up}assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}apple-touch-icon.png">
<script defer src="${up}assets/site.js"></script>
</head>
<body class="${course ? 'c-' + theme(course) : 'c-home'}" data-root="${up}" data-store="${esc(STORE)}" data-course-names="${esc(JSON.stringify(Object.fromEntries(SITE.courses.map(c => [c.key, c.navName]))))}">
<a class="skip" href="#main">${tHtml('page.skip')}</a>
<header class="top" id="topbar">
  <div class="top-in">
    <a class="brand" href="${up}"><span class="brand-mark" aria-hidden="true">${esc(SITE.brandMark || '')}</span><span class="brand-txt">${esc(SITE.brandText || t('page.brandText'))}</span></a>
    <nav class="top-courses" aria-label="${tHtml('page.courses')}">${SITE.courses.map(c => `<a class="tc-${theme(c)}${course && course.key === c.key ? ' on' : ''}" href="${rel(file, c.key + '/')}">${esc(c.navName)}</a>`).join('')}</nav>
    <div class="search" role="search"><input id="q" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="results" placeholder="${tHtml('page.searchPlaceholder')}" autocomplete="off" aria-label="${tHtml('page.searchLabel')}"><div id="results" class="results" role="listbox" aria-label="${tHtml('page.searchResults')}" hidden></div></div>
    <button type="button" class="theme-btn" id="theme-toggle" aria-label="${tHtml('page.toggleDark')}" title="${tHtml('page.toggleDark')}">${THEME_ICON}</button>
    ${course ? `<button type="button" class="menu" id="menu" aria-controls="side" aria-expanded="false">${tHtml('page.menu')}</button>` : ''}
  </div>
</header>
<div class="layout${course ? '' : ' wide'}">
${courseNav}
<main id="main">
${body}
<footer class="foot">
  <p><strong>${tHtml('page.unofficial')}</strong> ${esc(SITE.disclaimer)}</p>
  <p class="foot-meta">${SITE.footerMeta ? esc(SITE.footerMeta) + ' · ' : ''}${tHtml('page.updated', {date: BUILD_DATE})}${printable ? ` · <a href="#" data-print>${tHtml('page.print')}</a>` : ''} · <button type="button" class="foot-link" data-export-progress>${tHtml('page.exportProgress')}</button> · <button type="button" class="foot-link" data-import-progress>${tHtml('page.importProgress')}</button><input type="file" accept="application/json,.json" data-import-file hidden><span class="foot-status" data-backup-status aria-live="polite"></span></p>
</footer>
</main>
</div>
<button type="button" class="to-top" id="to-top" aria-label="${tHtml('page.toTopLabel')}" hidden>${tHtml('page.toTop')}</button>
${WORDS_SCRIPT}${extraJson}
</body>
</html>`;
}

function statusBadge(st) {
  const badge = (cls, key) => `<span class="badge ${cls}">${tHtml(key)}</span>`;
  const more = badge('b-sup', 'page.statusSupplement');
  if (!st || st === 'tutorial') return badge('b-tut', 'page.statusTutorial');
  if (st === 'tutorial+supplement') return badge('b-tut', 'page.statusTutorial') + more;
  if (st === 'self-study') return badge('b-tut', 'page.statusSelfStudy');
  if (st === 'self-study+supplement') return badge('b-tut', 'page.statusSelfStudy') + more;
  return badge('b-sup', 'page.statusRevision');
}

// `a01-sequences` (any topic slug in backticks) in a page becomes a link to that page
function linkSlugs(html, file) {
  return html.replace(/<code>([a-z]+\d\d-[a-z0-9-]+)(#(?:[a-z0-9-]|[^\x00-\x7f])+)?<\/code>/g, (m, slug, hash) => {
    for (const c of courses) { const t = c.topics.find(x => x.slug === slug); if (t) return `<a href="${rel(file, c.key + '/' + slug + '/')}${hash || ''}">${mdToHtml(t.fm.short || t.fm.title, file, true)}</a>`; }
    return m;
  });
}

// Link `## Week k — ...` headings on summary pages back to the corresponding topic page (valid HTML, no nested <a>)
// In other languages the heading is, for example, `## 第 2 周 — ...` or `## 第 2 周：...`
const WEEK_START = `Week (\\d+)\\s*[—–-]\\s*${ownForms('week').length ? `|(?:${formsSource(ownForms('week'))})(?:\\s*[—–:：-]+\\s*|\\s+|(?=<))` : ''}`;
const WEEK_HEADING = new RegExp(`(<h2 id="([^"]+)">)(<a class="anchor"[^>]*>#<\\/a>)((?:${WEEK_START})[\\s\\S]*?)(<\\/h2>)`, 'g');
function linkSummaryWeeks(html, course, file) {
  const byWeek = Object.fromEntries(course.topics.map(t => [String(t.fm.week), t]));
  return html.replace(WEEK_HEADING, (m, open, id, anchor, inner, ...rest) => {
    const t = byWeek[found([m, ...rest])];
    if (!t) return m;
    const href = rel(file, course.key + '/' + t.slug + '/');
    return `<h2 id="${id}" class="wk-head">${anchor}<a class="h-topic" href="${href}"><span class="h-topic-txt">${inner}</span><span class="wk-go" aria-hidden="true">${tHtml('page.fullTopic')}</span></a></h2>`;
  });
}

// ---------- course map (SVG) ----------
function courseMap(course, file) {
  const T = course.topics; const by = Object.fromEntries(T.map(p => [p.slug, p]));
  const depth = {};
  const d = s => depth[s] ?? (depth[s] = Math.max(0, ...((by[s].fm.prereqs || []).filter(x => by[x]).map(x => d(x) + 1))));
  T.forEach(p => d(p.slug));
  const layers = [];
  T.forEach(p => (layers[depth[p.slug]] ||= []).push(p));
  const W = 282, H = 64, GX = 24, GY = 44;
  const maxN = Math.max(...layers.map(l => l.length));
  const width = maxN * W + (maxN - 1) * GX + 20, height = layers.length * H + (layers.length - 1) * GY + 20;
  const pos = {};
  layers.forEach((l, i) => { const tw = l.length * W + (l.length - 1) * GX; l.forEach((p, j) => pos[p.slug] = {x: (width - tw) / 2 + j * (W + GX), y: 10 + i * (H + GY)}); });
  const edges = []; T.forEach(p => (p.fm.prereqs || []).filter(x => pos[x]).forEach(x => {
    const a = pos[x], b = pos[p.slug]; const x1 = a.x + W / 2, y1 = a.y + H, x2 = b.x + W / 2, y2 = b.y; const my = (y1 + y2) / 2;
    edges.push(`<path d="M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2 - 6}" class="edge" marker-end="url(#arr-${course.key})"/>`);
  }));
  const nodes = T.map(p => {
    const {x, y} = pos[p.slug];
    const t = (p.fm.short || p.fm.title).replace(/\$\\mathbb\{F\}_p\$/g, 'Fₚ').replace(/\$/g, '');
    return `<a href="${rel(file, course.key + '/' + p.slug + '/')}"><g class="node"><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="10"/><text x="${x + 14}" y="${y + 24}" class="nwk">${tHtml('page.mapWeek', {week: p.fm.week})}</text><text x="${x + 14}" y="${y + 46}" class="nt">${esc(t)}</text></g></a>`;
  });
  return `<figure class="map"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${tHtml('page.mapLabel', {course: esc(course.name)})}"><defs><marker id="arr-${course.key}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrow"/></marker></defs>${edges.join('')}${nodes.join('')}</svg><figcaption>${tHtml('page.mapCaption')}</figcaption></figure>`;
}

function renderToc(toc, file, isSummary) {
  if (toc.length <= 2) return '';
  if (isSummary && toc.length > 6) {
    const items = toc.map(({id, title}) => {
      const wm = title.match(new RegExp(`^(?:${formsSource(allForms('week'))})`, 'i'));
      const connections = allForms('connections').some(f => title.toLowerCase().includes(f.toLowerCase()));
      const short = wm ? t('page.weekTab', {week: found(wm)}) : (connections ? t('page.connectionsTab') : title.slice(0, 8));
      const fullPlain = plainText(title);
      return `<a href="#${id}" title="${esc(fullPlain)}" aria-label="${esc(fullPlain)}"><span class="toc-short" aria-hidden="true">${esc(short)}</span><span class="toc-full">${mdToHtml(title, file, true)}</span></a>`;
    }).join('');
    return `<nav class="toc toc-weeks" aria-label="${tHtml('page.onThisPage')}"><span class="toc-lbl">${tHtml('page.jumpTo')}</span>${items}</nav>`;
  }
  return `<nav class="toc" aria-label="${tHtml('page.onThisPage')}"><span class="toc-lbl">${tHtml('page.onThisPage')}</span>${toc.map(t => `<a href="#${t.id}">${mdToHtml(t.title, file, true)}</a>`).join('')}</nav>`;
}

// Links in the print bundle: a link to another page can't work inside a PDF, so it points to the online
// version when `url` or `cname` is set in site.json, and otherwise becomes plain text. Links within the page
// (#...) and full web addresses are kept.
function printLinks(html, pageDir) {
  return html.replace(/<a\b([^>]*?)\shref="([^"]*)"([^>]*)>/g, (m, pre, href, post) => {
    if (href.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(href)) return m;
    const target = path.posix.normalize(path.posix.join('/' + pageDir + '/', href)).replace(/^\/+/, '');
    return ONLINE ? `<a${pre} href="${esc(ONLINE)}${target}"${post}>` : `<a${pre}${post}>`;
  });
}

// Pictures in the print bundle, which is outside dist/: point to the same files in dist/
function printPictures(html, pageDir) {
  return html.replace(/<img src="([^"]*)"/g, (m, src) => (/^([a-z][a-z0-9+.-]*:|\/)/i.test(src) ? m : `<img src="${path.posix.join('../../dist', pageDir, src)}"`));
}

// ---------- pages ----------
const week = p => tHtml('page.week', {week: p.fm.week});
// "Lecture notes: Chapter 1" -> "Chapter 1"
const withoutPrefix = s => {
  const prefix = allForms('lecturePrefix').find(f => s.toLowerCase().startsWith(f.toLowerCase()));
  return prefix ? s.slice(prefix.length).trimStart() : s;
};
const printParts = {};
const courseMeta = {};

for (const course of courses) {
  printParts[course.key] = [];
  courseMeta[course.key] = [];
  // topic + extra pages
  course.all.forEach((p, i) => {
    const file = `${course.key}/${p.slug}/index.html`;
    const r = renderNodes(p.fm, p.nodes, `${course.key}/${p.slug}`, {file: p.shown, image: PICS.forPage(file, course.key)});
    r.html = linkSlugs(r.html, file);
    const screenHtml = p.slug === 'summary' ? linkSummaryWeeks(r.html, course, file) : r.html;
    p.rendered = r;
    const prev = course.all[i - 1], next = course.all[i + 1];
    const counts = Object.fromEntries(TIERS.map(k => [k, r.exercises.filter(e => e.tier === k).length]));
    const nEx = r.exercises.length;
    if (nEx) courseMeta[course.key].push({k: `${course.key}/${p.slug}`, ids: r.exercises.map(e => e.anchor)});
    const prereq = (p.fm.prereqs || []).map(s => course.topics.find(t => t.slug === s)).filter(Boolean);

    // tools row
    let toolsHtml = '';
    if (nEx) {
      const btns = [];
      if (r.hasHint) btns.push(`<button type="button" data-toggle-all="hint">${tHtml('page.showHints')}</button>`);
      if (r.hasAnswer) btns.push(`<button type="button" data-toggle-all="answer">${tHtml('page.showAnswers')}</button>`);
      if (r.hasSolution) btns.push(`<button type="button" data-toggle-all="solution">${tHtml('page.showSolutions')}</button>`);
      toolsHtml = `<div class="tools">${btns.join('')}</div><div class="ex-filters" data-ex-filters hidden role="toolbar" aria-label="${tHtml('page.filterExercises')}"></div>`;
    } else if (p.slug === 'summary') {
      toolsHtml = `<div class="tools">${r.hasAnswer ? `<button type="button" data-toggle-all="answer">${tHtml('page.showRecall')}</button>` : ''}<button type="button" class="btn-accent" id="start-flashcards">${tHtml('page.flashcards')}</button></div>`;
    } else if (p.slug === 'checklists') {
      toolsHtml = `<div class="tools"><button type="button" data-reset-checklist>${tHtml('page.resetTicks')}</button><span class="progress" data-chk-progress></span></div>`;
    } else if (p.slug === 'plan') {
      toolsHtml = `<div class="tools"><button type="button" data-reset-plan>${tHtml('page.resetDays')}</button><span class="progress" data-plan-progress></span></div>`;
    }

    const head = `<article class="page" data-page="${course.key}/${p.slug}" data-kind="${esc(p.slug === 'summary' || p.slug === 'mock' || p.slug === 'plan' || p.slug === 'checklists' ? p.slug : p.kind)}" data-course="${course.key}">
<header class="phead">
  <div class="eyebrow">${esc(course.name)}${p.kind === 'topic' ? ` · ${week(p)}` : ''} ${p.kind === 'topic' ? statusBadge(p.fm.status) : ''}</div>
  <h1>${mdToHtml(p.fm.title, file, true)}</h1>
  ${p.fm.summary ? `<p class="lede">${mdToHtml(p.fm.summary, file, true)}</p>` : ''}
  <dl class="pmeta">
    ${p.fm.lecture ? `<div><dt>${tHtml('page.inLectures')}</dt><dd>${mdToHtml(withoutPrefix(String(p.fm.lecture)), file, true)}</dd></div>` : ''}
    ${prereq.length ? `<div><dt>${tHtml('page.buildsOn')}</dt><dd>${prereq.map(t => `<a href="${rel(file, course.key + '/' + t.slug + '/')}">${mdToHtml(t.fm.short || t.fm.title, file, true)}</a>`).join(tHtml('page.listSeparator'))}</dd></div>` : ''}
    ${nEx ? `<div><dt>${tHtml('page.practice')}</dt><dd>${TIERS.filter(k => counts[k]).map(k => tHtml(`page.count.${k}`, {n: counts[k]})).join(' · ')} <span class="progress" data-progress></span><span class="progress progress-flag" data-flag-progress></span></dd></div>` : ''}
  </dl>
  ${(p.kind === 'topic' || ['summary', 'mock'].includes(p.slug)) && !p.fm.verified ? `<p class="pending">${tHtml(p.slug === 'summary' ? 'page.pendingSummary' : 'page.pendingSolutions')}</p>` : ''}
  ${renderToc(r.toc, file, p.slug === 'summary')}
  ${toolsHtml}
  ${p.slug === 'mock' ? `<div class="exam-bar" data-exam-bar data-course="${course.key}"></div>` : ''}
</header>`;
    const pn = `<nav class="pn">${prev ? `<a class="prev" href="${rel(file, course.key + '/' + prev.slug + '/')}"><span>${tHtml('page.previous')}</span>${mdToHtml(prev.fm.short || prev.fm.title, file, true)}</a>` : '<span></span>'}${next ? `<a class="next" href="${rel(file, course.key + '/' + next.slug + '/')}"><span>${tHtml('page.next')}</span>${mdToHtml(next.fm.short || next.fm.title, file, true)}</a>` : ''}</nav>`;
    write(file, shell({file, title: `${plainText(p.fm.title)} · ${course.navName} · ${SHORT}`, desc: p.fm.summary, course, active: p.slug, body: head + `<div class="content">${screenHtml}</div></article>` + pn}));

    // Clean search index entries: sections + titled blocks + EVERY individual exercise
    const pageLabel = plainText(p.fm.short || p.fm.title);
    for (const s of r.sections) {
      const txt = s.text.join(' ').trim();
      if (!txt) continue;
      searchIndex.push({
        c: course.key,
        p: pageLabel,
        t: plainText(s.title),
        u: `${course.key}/${p.slug}/${s.id ? '#' + s.id : ''}`,
        x: txt.slice(0, 900)
      });
    }
    for (const b of r.blocks) {
      searchIndex.push({
        c: course.key,
        p: pageLabel,
        t: b.title || b.label,
        u: `${course.key}/${p.slug}/#${b.id}`,
        x: b.text.slice(0, 320),
        k: b.label
      });
    }
    for (const ex of r.exercises) {
      searchIndex.push({
        c: course.key,
        p: pageLabel,
        t: `${ex.id}${ex.title ? ' — ' + ex.title : ''}`,
        u: `${course.key}/${p.slug}/#${ex.anchor}`,
        x: ex.text.slice(0, 260),
        k: t(`tiers.${ex.tier}`),
        id: ex.id
      });
    }

    pageList.push(file);
    printParts[course.key].push(`<section class="print-page"><div class="eyebrow">${esc(course.name)}${p.kind === 'topic' ? ` · ${week(p)}` : ''}</div><h1>${mdToHtml(p.fm.title, file, true)}</h1>${p.fm.summary ? `<p class="lede">${mdToHtml(p.fm.summary, file, true)}</p>` : ''}<div class="content">${printPictures(printLinks(r.html, `${course.key}/${p.slug}`), `${course.key}/${p.slug}`).replace(/<details /g, '<details open ')}</div></section>`);
  });

  // course home
  const file = `${course.key}/index.html`;
  const introHtml = course.intro ? renderNodes(course.intro.fm, course.intro.nodes, file, {file: course.intro.shown, image: PICS.forPage(file, course.key)}).html : '';
  const list = course.topics.map(p => {
    const ids = p.rendered.exercises.map(e => e.anchor).join(',');
    const n = p.rendered.exercises.length;
    return `<li><a href="${rel(file, course.key + '/' + p.slug + '/')}"><span class="wk">${week(p)}</span><strong>${mdToHtml(p.fm.title, file, true)}</strong><span class="sum">${mdToHtml(p.fm.summary || '', file, true)}</span><span class="ex" data-progress-for="${course.key}/${p.slug}" data-total="${n}" data-ids="${esc(ids)}">${tHtml('page.exercises', {n})}</span><span class="card-bar" aria-hidden="true"><span></span></span></a></li>`;
  }).join('');
  const extras = course.extras.map(p => {
    const n = p.rendered.exercises.length;
    const ids = n ? p.rendered.exercises.map(e => e.anchor).join(',') : '';
    const prog = n ? `<span class="ex" data-progress-for="${course.key}/${p.slug}" data-total="${n}" data-ids="${esc(ids)}">${tHtml('page.examQuestions', {n})}</span><span class="card-bar" aria-hidden="true"><span></span></span>` : '';
    return `<li><a href="${rel(file, course.key + '/' + p.slug + '/')}"><strong>${esc(p.fm.title)}</strong><span class="sum">${mdToHtml(p.fm.summary || '', file, true)}</span>${prog}</a></li>`;
  }).join('');
  const totalEx = course.all.reduce((n, p) => n + p.rendered.exercises.length, 0);
  const body = `<article class="page course-home"><header class="phead"><div class="eyebrow">${esc(course.unit)}</div><h1>${esc(course.name)}</h1><p class="lede">${esc(course.lede)}</p>
  <div class="course-prog" data-course-progress="${course.key}" data-total="${totalEx}"></div>
  <div class="cta"><a class="btn" href="${rel(file, course.key + '/' + course.topics[0]?.slug + '/')}">${tHtml('page.startAtWeek', {week: course.topics[0]?.fm.week ?? 1})}</a>${course.extras.some(p => p.slug === 'plan') ? `<a class="btn ghost" href="${rel(file, course.key + '/plan/')}">${tHtml('page.plan')}</a>` : ''}<a class="btn ghost" href="${rel(file, 'pdf/' + course.pdf)}">${tHtml('page.pdfWhole')}</a></div></header>
  <section><h2 id="map">${tHtml('page.howItFits')}</h2>${courseMap(course, file)}${introHtml}</section>
  <section><h2 id="topics">${tHtml('page.topics')}</h2><ol class="topic-cards">${list}</ol></section>
  ${extras ? `<section><h2 id="together">${tHtml('page.together')}</h2><ul class="topic-cards extras">${extras}</ul></section>` : ''}</article>`;
  const metaScript = `<script type="application/json" id="course-meta">${JSON.stringify({[course.key]: courseMeta[course.key]})}</script>`;
  write(file, shell({file, title: `${course.name} · ${SHORT}`, desc: course.lede, course, active: null, body, extraJson: metaScript}));
  pageList.push(file);
  searchIndex.push({c: course.key, p: course.name, t: t('page.courseMap'), u: `${course.key}/`, x: course.lede});
}

// ---------- home ----------
{
  const file = 'index.html';
  const homeFile = path.join(SITE_DIR, 'content/home.md');
  const home = fs.existsSync(homeFile) ? parseFile(homeFile) : null;
  const homeHtml = home ? renderNodes(home.fm, home.nodes, 'home', {file: home.shown, image: PICS.forPage(file, '')}).html : '';
  const cards = courses.map(c => {
    const total = c.all.reduce((n, p) => n + p.rendered.exercises.length, 0);
    return `<a class="unit unit-${theme(c)}" href="${c.key}/"><span class="unit-code">${esc(c.unit)}</span><span class="unit-name">${esc(c.name)}</span><span class="unit-lede">${esc(c.lede)}</span><span class="unit-meta">${tHtml('page.topicPages', {n: c.topics.length})} · ${tHtml('page.exercisesSolved', {n: total})}</span><span class="unit-prog" data-course-progress="${c.key}" data-total="${total}"></span></a>`;
  }).join('');
  const body = `<article class="page home"><header class="hero">${SITE.eyebrow ? `<p class="eyebrow">${esc(SITE.eyebrow)}</p>` : ''}<h1>${esc(SITE.title)}</h1><p class="lede">${esc(SITE.tagline)}</p></header><div class="units">${cards}</div><div class="content">${homeHtml}</div></article>`;
  const metaScript = `<script type="application/json" id="course-meta">${JSON.stringify(courseMeta)}</script>`;
  write(file, shell({file, title: SITE.title, course: null, body, extraJson: metaScript}));
  pageList.push(file);
}

// ---------- intermediate print bundles (kept outside dist/ in work/print/) ----------
const contentsEntry = (p, title) => (p.kind === 'topic' ? tHtml('page.weekTitle', {week: p.fm.week, title}) : title);
for (const course of courses) {
  const toc = course.all.map(p => `<li>${contentsEntry(p, mdToHtml(p.fm.title, `print/${course.key}`, true))}</li>`).join('');
  const html = `<!doctype html><html lang="${htmlLang()}"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow, noarchive"><title>${tHtml('page.pdfTitle', {course: esc(course.name)})}</title>
<link rel="stylesheet" href="../../dist/assets/katex/katex.min.css"><link rel="stylesheet" href="../../dist/assets/site.css"></head>
<body class="printdoc c-${theme(course)}"><section class="cover">${SITE.eyebrow ? `<p class="eyebrow">${esc(SITE.eyebrow)}</p>` : ''}<h1>${esc(course.name)}</h1>${SITE.coverLede ? `<p class="lede">${esc(SITE.coverLede)}</p>` : ''}
<p class="cover-note"><strong>${tHtml('page.unofficial')}</strong> ${esc(SITE.disclaimer)}</p><p class="cover-note">${ONLINE ? `${tHtml('page.online', {address: esc(ONLINE + course.key + '/')})} · ` : ''}${tHtml('page.built', {date: BUILD_DATE})}</p><h2>${tHtml('page.contents')}</h2><ol class="ptoc">${toc}</ol></section>
${printParts[course.key].join('\n')}</body></html>`;
  fs.writeFileSync(path.join(WORK_PRINT, `${course.key}.html`), html);
}

write('search.json', JSON.stringify(searchIndex));
write('build-info.json', JSON.stringify({built: BUILD_DATE, pages: pageList.length, courses: courses.map(c => ({key: c.key, topics: c.topics.length, extras: c.extras.length, exercises: c.all.reduce((n, p) => n + p.rendered.exercises.length, 0)}))}, null, 1));

if (STRICT) for (const h of mathHints) console.warn(`hint: ${h.at}: "$${h.tex}$" was read as a formula; for a dollar sign, write \\$`);
if (PICS.problems.length) {
  console.error(`picture problems: ${PICS.problems.length}`);
  for (const p of PICS.problems) console.error(' -', p);
  if (STRICT) process.exitCode = 2;
}
if (mathErrors.length) {
  console.error(`KaTeX errors: ${mathErrors.length}`);
  for (const e of mathErrors.slice(0, 60)) console.error(' -', e.at === e.where ? e.where : `${e.at} (${e.where})`, '|', e.tex, '|', e.err);
  fs.writeFileSync(path.join(WORK, 'katex-errors.json'), JSON.stringify(mathErrors, null, 1));
  if (STRICT) process.exitCode = 2;
}
if (process.exitCode) process.exit();
const exIndexed = searchIndex.filter(e => e.id).length;
console.log(`built ${pageList.length} pages; search entries ${searchIndex.length} (${exIndexed} exercises); search.json ${fs.statSync(path.join(DIST, 'search.json')).size} bytes`);
console.log('dist/ was rebuilt from scratch, so any PDFs in it are gone: run npm run pdf to make them again.');
