import {afterEach, describe, test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {formsSource, found, localeProblems, scriptData, t, tHtml, useLanguage} from '../tools/locale.mjs';
import {extractMarks, mdToHtml, plainText, renderNodes} from '../tools/render.mjs';
import {ROOT, build, exists, makeKit, page, read, run, withoutMaths, zhSite} from './helpers.mjs';

const json = name => JSON.parse(read(ROOT, name));
const en = json('locales/en.json');
const zh = json('locales/zh-Hans.json');
const copy = o => JSON.parse(JSON.stringify(o));
const headings = (text, level = 3) => [...renderNodes({title: 't'}, [{kind: 'md', text}], 'w').html.matchAll(new RegExp(`<h${level} [^>]*>`, 'g'))].map(m => m[0]);

afterEach(() => useLanguage('en'));

// ---------- the language files ----------
test('every language file is complete', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'locales'))) assert.deepEqual(localeProblems(json('locales/' + f), en), [], f);
});

test('assets/site.js has the same English texts as locales/en.json', () => {
  const js = read(ROOT, 'assets/site.js');
  const TEXT = new Function(`return ${js.match(/const TEXT = (\{[\s\S]*?\n  \});/)[1]}`)();
  assert.deepEqual(TEXT, {...en.script, ...Object.fromEntries(Object.entries(en.tiers).map(([k, v]) => ['tiers.' + k, v]))});
});

test('assets/site.js and the build ask for no text that does not exist, and no text is left over', () => {
  const sources = ['assets/site.js', 'tools/build.mjs', 'tools/render.mjs'].map(f => read(ROOT, f)).join('\n').replace(/const TEXT = \{[\s\S]*?\n  \};/, '');
  for (const k of Object.keys(en.script)) assert.match(sources, new RegExp(`'${k}'`), k);
  for (const k of Object.keys(en.page)) if (!/^(count|hint|answer|solution)$/.test(k)) assert.match(sources, new RegExp(`'page\\.${k}'`), k);
});

test('what is wrong with a translation is named', () => {
  const problems = change => { const x = copy(zh); change(x); return localeProblems(x, en).join('\n'); };
  assert.match(problems(x => { delete x.page.menu; }), /^page\.menu: missing \(English: "Topics"\)$/);
  assert.match(problems(x => { x.script.start = '  '; }), /^script\.start: missing or empty/);
  assert.match(problems(x => { delete x.recognise; }), /^recognise\.goals: missing/);
  assert.match(problems(x => { x.recognise.marks = ['分']; }), /^recognise\.marks: "分" must contain \{n\}$/);
  assert.match(problems(x => { x.recognise.goals = []; }), /^recognise\.goals: must be a list/);
  assert.match(problems(x => { x.page.updated = '更新'; }), /^page\.updated: \{date\} is missing/);
  assert.match(problems(x => { x.page.updated = '更新于 {day} {date}'; }), /^page\.updated: \{day\} is not something the kit fills in/);
  assert.match(problems(x => { x.page.exercises = {one: '{n} 题'}; }), /page\.exercises: missing/);
  assert.match(problems(x => { x.page.menus = '目录'; }), /^page\.menus: the kit has no text of this name/);
  assert.match(problems(x => { x.meta.htmlLang = 'not a tag'; }), /^meta\.htmlLang: "not a tag" is not a language tag/);
  // A language with more plural forms than English needs all of them
  assert.match(problems(x => { x.meta.htmlLang = 'pl'; x.page.exercises = {one: '{n} zadanie', other: '{n} zadania'}; }), /page\.exercises\.few: missing/);
});

test('plural forms', () => {
  assert.equal(t('page.exercises', {n: 1}), '1 exercise');
  assert.equal(t('page.exercises', {n: 0}), '0 exercises');
  useLanguage('zh-Hans');
  assert.equal(t('page.exercises', {n: 1}), '1 道习题');
  assert.throws(() => useLanguage('xx'), /no language "xx"\. Known languages: en, zh-Hans/);
  assert.throws(() => useLanguage('../package'), /no language/);
  useLanguage('zh-hans'); // capitals do not matter
  assert.equal(tHtml('page.headingLink', {title: '<i>'}), '链接到本节：<i>');
});

// ---------- words that the kit looks for ----------
test('English forms are recognised exactly as before', () => {
  const before = body => {
    const tot = body.match(/\[Total:\s*(\d+)\s*marks?\]/i);
    if (tot) return parseInt(tot[1], 10);
    let sum = 0;
    for (const m of body.matchAll(/\[(\d+)\s*marks?\]/gi)) sum += parseInt(m[1], 10);
    return sum;
  };
  for (const s of ['[3 marks]', '[1 mark] [2marks] [4 MARKS]', '[3 marks] [Total: 10 marks]', '[total:7mark]', '[3 分]', '（3 分）', '[ 3 marks]', '[3 markss]', '3 marks', '[Total 5 marks]', '[Total:\n8 marks]', '[3  marks][4\nmark]']) assert.equal(extractMarks(s), before(s), s);
  const loose = new RegExp(`^(?:${formsSource('week')})`, 'i');
  for (const s of ['Week 2 — x', 'week  12', 'Week2', 'Weeks 2', 'My Week 2', '第 2 周', 'WEEK\t3']) {
    assert.equal(loose.exec(s) && found(loose.exec(s)), /^Week\s+(\d+)/i.exec(s)?.[1] ?? null, s);
  }
  assert.deepEqual(headings('### Warm-up\n\n### STANDARD\n\n### Exam level\n\n### Exam  level\n\n### Self-test\n\n### 热身').map(h => h.match(/data-tier-head="(\w+)"/)?.[1]), ['warmup', 'standard', 'exam', undefined, undefined, undefined]);
  assert.doesNotMatch(headings('## Set A\n\n## A 卷', 2).join(), /data-set/);
  assert.equal(scriptData(), null);
  // What assets/site.js looks for on an English site is written there, so it has to be changed together with en.json
  const js = read(ROOT, 'assets/site.js');
  assert.ok(js.includes(`words ? words.goals : '${en.recognise.goals.join('|')}'`) && js.includes("words ? words.week : '^Week\\\\s+\\\\d+'"));
  assert.deepEqual(en.recognise.week, ['Week {n}']);
});

test('assets/site.js can be read by older browsers', () => {
  assert.doesNotMatch(read(ROOT, 'assets/site.js'), /\(\?<[=!]/); // Safari before 16.4 stops at (?<= and (?<!
});

test('marks in Chinese and in English on a Chinese site', () => {
  useLanguage('zh-Hans');
  for (const [s, n] of [
    ['[3 分]', 3], ['[3分]', 3], ['[3 marks]', 3], ['[3 marks] 和 [2 分]', 5], ['（1）证明。（3 分）\n（2）计算。(4分)', 7], ['【5 分】［2 分］', 7],
    ['[2 分] [2 分] [共 10 分]', 10], ['（本题满分 12 分）\n（1）[5 分]', 12], ['[总分：8 分]', 8], ['[Total: 9 marks] [1 分]', 9],
    ['（本小题满分 12 分）\n（1）[5 分]\n（2）[7 分]', 12], ['（1）（本小题 4 分）（2）（本小题 6 分）', 10], ['（本题共 12 分）', 12], ['（本题 6 分）', 6], ['（总分 10 分）', 10],
    ['【总分: 8 分】', 8], ['[满分:10 分]', 10], ['（满分为 10 分）', 10], ['（每小题 3 分，共 12 分）', 12], ['(共 3 小题, 满分 15 分)', 15], ['（３分）', 3], ['（3 分)', 3], ['（本题满分１２分）', 12],
    ['（三分）', 0], ['（每小题 3 分）', 0], ['用时 3 分钟，得 3 分', 0], ['[3 分钟]', 0], ['（第 3 分册）', 0],
  ]) assert.equal(extractMarks(s), n, s);
});

test('weeks and goals on a Chinese site', () => {
  useLanguage('zh-Hans');
  const week = new RegExp(`^(?:${formsSource('week')})`, 'i'), goals = new RegExp(scriptData().goals, 'i');
  for (const [s, n] of [['第 2 周', '2'], ['第１２周：甲', '12'], ['第二周', '2'], ['第十周', '10'], ['第十二周', '12'], ['第二十周', '20'], ['第二十一周', '21'], ['Week 3', '3'], ['第一二周', '一二'], ['第几周', null], ['本周', null]]) {
    const m = week.exec(s);
    assert.equal(m && found(m), n, s);
    assert.equal(new RegExp(scriptData().week, 'i').exec(s)?.[0] ?? null, m && m[0], s);
  }
  for (const s of ['学完这一页，你应该能够：', '你应该会：', '你应该可以：', '学习目标：', 'You should be able to:']) assert.match(s, goals);
  for (const s of ['系统的响应能力包括：', '我们将能量分成两部分：', '注意：']) assert.doesNotMatch(s, goals);
});

test('tier headings and sets in Chinese and in English on a Chinese site', () => {
  useLanguage('zh-Hans');
  assert.deepEqual(headings('### 基础\n\n### 提高\n\n### 基础题\n\n### 提高题').map(h => h.match(/data-tier-head="(\w+)"/)?.[1]), [undefined, undefined, 'standard', 'challenge']);
  const tiers = headings('### 热身\n\n### 常规题\n\n### 标准\n\n### 考试难度\n\n### 挑战\n\n### Warm-up\n\n### 其他').map(h => h.match(/data-tier-head="(\w+)"/)?.[1]);
  assert.deepEqual(tiers, ['warmup', 'standard', 'standard', 'exam', 'challenge', 'warmup', undefined]);
  const sets = headings('## A 卷\n\n## B组\n\n## 试卷 B\n\n## Set A\n\n## A 卷说明\n\n## C 卷', 2);
  assert.deepEqual(sets.map(h => h.match(/data-set-head="(\w)"/)?.[1]), ['A', 'B', 'B', undefined, undefined, undefined]);
  assert.match(sets[3], /id="set-a"/); // found by its anchor
});

// ---------- Chinese text ----------
test('a line break inside a Chinese sentence is not a space', () => {
  const src = '数列\n极限，\n**定义**\n如下 $x$\n是。\nEnglish\nwords 与\nand “甲”\n“乙”';
  assert.match(mdToHtml(src), /^<p>数列\n极限，\n/);
  assert.equal(plainText('数列\n极限'), '数列 极限');
  useLanguage('zh-Hans');
  const html = mdToHtml(src).replace(/<span class="katex">.*<\/span>/, 'X');
  assert.equal(html, '<p>数列极限，<strong>定义</strong>如下 X\n是。\nEnglish\nwords 与\nand “甲”\n“乙”</p>\n');
  assert.equal(plainText('数列\n极限。\n\n若 $x>0$，则（ $y$ ）'), '数列极限。若 x>0，则（y）');
  assert.equal(mdToHtml('一\\\n二  \n三'), '<p>一<br>\n二<br>\n三</p>\n');
  assert.match(mdToHtml('```\n甲\n乙\n```'), /甲\n乙/);
});

test('bold next to Chinese punctuation', () => {
  const bold = s => (mdToHtml(s).match(/<strong>/g) || []).length;
  assert.equal(bold('**定义：**设'), 0); // Markdown's own rule, kept on an English site
  useLanguage('zh-Hans');
  assert.equal(mdToHtml('**定义：**设 x，称为**“收敛”**的，*重点*。'), '<p><strong>定义：</strong>设 x，称为<strong>“收敛”</strong>的，<em>重点</em>。</p>\n');
  assert.equal(mdToHtml('2 * 3 * 4，a ** b，甲 ** 乙 ** 丙'), '<p>2 * 3 * 4，a ** b，甲 ** 乙 ** 丙</p>\n');
  assert.equal(mdToHtml('snake_case_name 与 _斜体_'), '<p>snake_case_name 与 <em>斜体</em></p>\n');
});

test('question parts （1）, (1) and ① start a new line', () => {
  const src = '设 x。\n（1）证明。\n(2) 计算。\n①甲\n（a）乙';
  assert.equal(mdToHtml(src).match(/<p>/g).length, 1);
  useLanguage('zh-Hans');
  assert.equal(mdToHtml(src), '<p>设 x。</p>\n<p>（1）证明。</p>\n<p>(2) 计算。</p>\n<p>①甲</p>\n<p>（a）乙</p>\n');
  for (const s of ['由\n（1）式得。', '由\n（1）可知，成立。', '由\n（1）和（2）得', '比较\n(1) 与 (2)', '由\n（1）及（2）', '由\n（1）中的结论', '由\n①得', '由\n①和②']) assert.equal(mdToHtml(s).match(/<p>/g).length, 1, s);
  for (const s of ['（1）与 x 轴平行的切线', '（1）知道 f 连续，求 a', '（1）得出 a 的值', '（1）式子化简', '（1）中点的坐标', '①甲']) assert.equal(mdToHtml('设 x。\n' + s).match(/<p>/g).length, 2, s);
  assert.equal(mdToHtml('- 甲\n  （1）乙').match(/<li>/g).length, 1);
});

// ---------- whole sites ----------
describe('building sites in another language', {concurrency: 3}, () => {
  test('a missing translation stops the build and is named', async () => {
    const kit = makeKit({'content/c/a01-a.md': page('a01-a', '甲\n')}, {lang: 'zh-Hans'});
    const x = copy(zh); delete x.script.pause; delete x.blocks.theorem;
    fs.writeFileSync(path.join(kit, 'locales/zh-Hans.json'), JSON.stringify(x));
    const r = await build(kit);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /locales\/zh-Hans\.json has 2 problem\(s\):\n - blocks\.theorem: missing \(English: "Theorem"\)\n - script\.pause: missing/);
    assert.equal(exists(kit, 'dist'), false);
  });

  test('a third language needs one file', async () => {
    const kit = makeKit({'content/c/a01-a.md': page('a01-a', '### Aufwärmen\n\n::: theorem Satz\nx\n:::\n')}, {lang: 'de'});
    const de = copy(en);
    de.meta = {name: 'Deutsch', htmlLang: 'de'}; de.blocks.theorem = 'Satz'; de.page.scrollHint = 'nach "rechts" </style> →'; de.recognise.warmup = ['Aufwärmen'];
    fs.writeFileSync(path.join(kit, 'locales/de.json'), JSON.stringify(de));
    const r = await build(kit, '--strict');
    assert.equal(r.code, 0, r.out);
    const html = read(kit, 'dist/c/a01-a/index.html');
    assert.match(html, /<html lang="de">/);
    assert.match(html, /<span class="bkind">Satz<\/span>/);
    assert.match(html, /data-tier-head="warmup"/);
    assert.equal(html.split('</style>').length, 2);
  });

  test('"lang": "en" is the same as leaving it out, and an unknown language is refused', async () => {
    const files = {'content/c/a01-a.md': page('a01-a', '## Set A\n\n甲\n乙\n')};
    const [none, english, unknown] = [makeKit(files), makeKit(files, {lang: 'en'}), makeKit(files, {lang: 'xx'})];
    const rs = await Promise.all([build(none), build(english), build(unknown)]);
    assert.deepEqual(rs.map(r => r.code), [0, 0, 1]);
    for (const f of ['dist/index.html', 'dist/c/index.html', 'dist/c/a01-a/index.html', 'dist/search.json', 'work/print/c.html']) assert.equal(read(none, f), read(english, f), f);
    assert.doesNotMatch(read(none, 'dist/c/a01-a/index.html'), /site-words|<style>/);
    assert.match(rs[2].out, /there is no language "xx"\. Known languages: en, zh-Hans/);
  });

  test('a Chinese site with every kind of page', async () => {
    const kit = zhSite();
    const r = await build(kit, '--strict');
    assert.equal(r.code, 0, r.out);
    const summary = read(kit, 'dist/c/summary/index.html');
    assert.match(summary, /<html lang="zh-Hans">/);
    // `## 第 1 周 — ...`, `## 第2周：...` and `## Week 3 — ...` link to their pages; `## 第 1 周复习` does not
    assert.deepEqual([...summary.matchAll(/class="h-topic" href="([^"]+)"/g)].map(m => m[1]), ['../a01-a/', '../a02-b/', '../a03-c/']);
    assert.deepEqual([...summary.matchAll(/class="toc-short" aria-hidden="true">([^<]*)/g)].map(m => m[1]), ['第1周', '第2周', '第3周', '第1周', '联系', '易错点', '公式表']);
    assert.match(read(kit, 'dist/c/a01-a/index.html'), /<dt>对应讲义<\/dt><dd>第 1 章<\/dd>/);
    assert.match(read(kit, 'work/print/c.html'), /<h2>目录<\/h2><ol class="ptoc"><li>第 1 周：数列的极限<\/li>/);
    assert.match(read(kit, 'dist/c/mock/index.html'), /data-marks="5"[\s\S]*data-marks="12"/);
  });

  test('the Chinese example builds, in a folder of its own, and has no English left in its files', async () => {
    const kit = makeKit({'content/c/a01-a.md': page('a01-a', 'English\n')});
    fs.cpSync(path.join(ROOT, 'examples/zh/content'), path.join(kit, 'zh/content'), {recursive: true});
    fs.copyFileSync(path.join(ROOT, 'examples/zh/site.json'), path.join(kit, 'zh/site.json'));
    const r = await build(kit, '--strict', '--site=zh');
    assert.equal(r.code, 0, r.out);
    assert.equal(exists(kit, 'dist'), false);
    const out = await build(kit, '--strict', '--site', 'zh', '--out', 'elsewhere');
    assert.equal(out.code, 0, out.out);
    for (const p of ['index.html', 'calculus/index.html', 'calculus/c01-derivative/index.html', 'calculus/mock/index.html', '../work/print/calculus.html']) {
      const html = read(kit, path.join('zh/dist', p));
      assert.equal(read(kit, path.join('elsewhere/dist', p)), html, p);
      const seen = withoutMaths(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<code>[\s\S]*?<\/code>/g, ''));
      const texts = [...seen.matchAll(/ (?:aria-label|title|alt|placeholder|content)="([^"]*)"/g)].map(m => m[1])
        .filter(x => !/^(width=|noindex)/.test(x)).concat(seen.replace(/<[^>]+>/g, ' '));
      const english = texts.join(' ').match(/[A-Za-z]{2,}/g)?.filter(w => !/^(CD|CM|PDF|Markdown)$/.test(w)) ?? [];
      assert.deepEqual(english, [], p);
    }
    const kinds = JSON.parse(read(kit, 'zh/dist/search.json')).map(e => e.k).filter(Boolean);
    assert.ok(kinds.includes('定义') && kinds.includes('热身'));
  });

  test('--out does not empty a folder that the kit did not make', async () => {
    const theirs = {'a/dist/thesis.txt': 'mine', 'b/dist/build-info.json': '{}', 'b/dist/app.js': 'mine', 'c/work/print/thesis.html': 'mine'};
    const kit = makeKit({'content/c/a01-a.md': page('a01-a', '甲\n'), ...theirs});
    for (const r of await Promise.all(['a', 'b', 'c'].map(d => build(kit, '--out=' + d)))) {
      assert.equal(r.code, 1);
      assert.match(r.out, /was not made by this kit/);
    }
    for (const [f, text] of Object.entries(theirs)) assert.equal(read(kit, f), text, f);
    // Both folders are looked at before one is emptied
    assert.equal((await build(kit, '--out=d')).code, 0);
    fs.rmSync(path.join(kit, 'd/work/print'), {recursive: true});
    fs.mkdirSync(path.join(kit, 'd/work/print'));
    fs.writeFileSync(path.join(kit, 'd/work/print/thesis.html'), 'mine');
    assert.equal((await build(kit, '--out=d')).code, 1);
    assert.ok(exists(kit, 'd/dist/index.html'));
    const none = await build(kit, '--site=nowhere');
    assert.match(none.out, /there is no site\.json in nowhere/);
  });

  test('a site in another folder can be built again after a mistake in the notes', async () => {
    const kit = makeKit({'content/c/a01-a.md': page('a01-a', '甲\n')});
    fs.mkdirSync(path.join(kit, 'mine'));
    for (const f of ['content', 'site.json']) fs.renameSync(path.join(kit, f), path.join(kit, 'mine', f));
    const notes = path.join(kit, 'mine/content/c/a01-a.md');
    // Making the PDFs too early says what to do, and leaves nothing in the way of the build
    const early = await run(kit, 'pdf.mjs', '--site=mine');
    assert.notEqual(early.code, 0);
    assert.match(early.out, /missing print version of c: run npm run build first/);
    assert.equal((await build(kit, '--site=mine')).code, 0);
    fs.writeFileSync(notes, page('a01-a', '::: note\n甲\n'));
    const wrong = await build(kit, '--site=mine');
    assert.notEqual(wrong.code, 0);
    assert.match(wrong.out, /unclosed ::: note/);
    fs.writeFileSync(notes, page('a01-a', '::: note\n甲\n:::\n'));
    const r = await build(kit, '--site=mine');
    assert.equal(r.code, 0, r.out);
    assert.ok(exists(kit, 'mine/dist/build-info.json'));
  });
});
