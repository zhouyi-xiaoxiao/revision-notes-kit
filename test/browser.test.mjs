// The pages in a real browser (without a window). Skipped if there is no Chrome or Chromium.
import {after, before, describe, test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {chromePath} from '../tools/chrome.mjs';
import {ROOT, build, zhSite} from './helpers.mjs';
import {serve, tour} from './page-tour.mjs';

let chrome;
try { chrome = chromePath(); } catch { /* skipped */ }

describe('a Chinese site in the browser', {skip: chrome ? false : 'no Chrome or Chromium here'}, () => {
  let browser, site, lines, errors;
  // What the pages said at one step, for example said('mock', 'time up')
  const said = (page, step) => lines.filter(l => l.startsWith(`c/${page}/ | ${step} | `)).map(l => l.split(' | ').slice(2).join(' | '));
  before(async () => {
    const kit = zhSite();
    const r = await build(kit, '--strict');
    assert.equal(r.code, 0, r.out);
    site = await serve(path.join(kit, 'dist'));
    browser = await chromium.launch({executablePath: chrome, headless: true});
    const groups = [['c/a01-a/', 'c/', ''], ['c/summary/', 'c/a02-b/', 'c/a03-c/'], ['c/mock/', 'c/checklists/', 'c/plan/']];
    const parts = await Promise.all(groups.map(pages => tour(browser, site.base, pages, ['极限', '极', '极限定义', '夹逼定理的证明', '数列也收敛', '第1章', '3分', 'SL01-E1', '不存在的词', 'x'])));
    lines = parts.flatMap(p => p.lines); errors = parts.flatMap(p => p.errors);
  });
  after(async () => { await browser?.close(); site?.close(); });

  test('no script errors, and no English in anything the pages say', () => {
    assert.deepEqual(errors, []);
    // Left out: what page-tour.mjs adds itself, saved data, question numbers, and the English that this site's notes contain
    const english = new Set();
    for (const l of lines) {
      const [page, step, ...rest] = l.split(' | ');
      const text = rest.join(' | ').replace(/^\[(aria-label|title|placeholder|alt)\] /, '');
      if (/^\d+ (open|boxes|ticked|parts visible)$|^\(closed\)$|^\{"|^notes-progress-/.test(text)) continue;
      const left = (step === 'filter' || step === 'all again' ? text.split(':')[0] : text)
        .replace(/\b(SL01-\w+|MX-\w+|LA10-E1|PDF|JSON|Esc|Week 3)\b|\[2 marks\]/g, '');
      if (/[A-Za-z]{2,}/.test(left) && !/^warmup SL01/.test(text) && !/^exam MX/.test(text)) english.add(`${page} | ${step} | ${text.slice(0, 160)}`);
    }
    assert.deepEqual([...english], []);
  });

  test('hints, answers and solutions', () => {
    assert.deepEqual(said('a01-a', 'open all').filter(x => /^收起|open$/.test(x)), ['收起全部提示', '4 open', '收起全部答案', '4 open', '收起全部解答', '4 open']);
    assert.deepEqual(said('a01-a', 'close all').filter(x => /^显示|open$/.test(x)), ['显示全部提示', '0 open', '显示全部答案', '0 open', '显示全部解答', '0 open']);
    assert.ok(said('a01-a', 'open all').includes('先化简。'));
  });

  test('filters and marks for exercises', () => {
    assert.deepEqual(said('a01-a', 'filter'), [
      '全部 4: warmup SL01-W1 standard SL01-S1 exam SL01-E1 challenge SL01-C1', '未完成 3: standard SL01-S1 exam SL01-E1 challenge SL01-C1', '已标记 1: warmup SL01-W1',
      '热身 1: warmup SL01-W1', '常规 1:', '考试难度 1:', '挑战 1:',
    ]);
    assert.deepEqual(said('a01-a', 'nothing left'), ['没有符合条件的习题。 显示全部']);
    for (const x of ['已完成 1/4', '⚑ 已标记 1 题']) assert.ok(said('a01-a', 'done and flagged').includes(x), x);
  });

  test('tick boxes for goals, checklists and the plan', () => {
    assert.deepEqual(said('a01-a', '.goal-box'), ['2 boxes', '已勾选 1/2']);
    assert.deepEqual(said('checklists', '.chk-box'), ['2 boxes', '已勾选 1/2']);
    assert.deepEqual(said('plan', '.plan-cb'), ['2 boxes', '已完成 1/2 天']);
    assert.ok(said('plan', 'start').includes('[aria-label] 把“第 2 天”这一天记为已完成'));
  });

  test('timer, exam mode and scorecards', () => {
    assert.match(said('mock', 'running')[0], /^00:19:50 暂停 重新计时 15 分钟 20 分钟 30 分钟 考试模式（隐藏解答） 计时器 · A 卷 5 分，B 卷 12 分；每分大约留 1\.5 分钟，共 20 分钟。/);
    assert.match(said('mock', 'paused')[0], /^00:19:50 继续/);
    assert.match(said('mock', 'exam mode')[0], /请先关闭考试模式，再查看提示、答案或解答。$/);
    assert.equal(said('mock', 'exam mode')[1], '0 parts visible');
    assert.match(said('mock', 'time up')[0], /^00:00:00 .*时间到！关闭考试模式后，对照解答给自己评分。$/);
    assert.deepEqual(said('mock', 'preset'), ['00:15:00', '00:20:00', '00:30:00']);
    // Both sets find their headings, "## A 卷" and "## B 组"
    assert.deepEqual(said('mock', 'set').map(x => x.replace('# ', '').replace('#', '')), ['A 卷 > A 卷得分：1.5 / 5（30%，已评 1/1 题）', 'B 组 > B 卷得分：1.5 / 12（13%，已评 1/1 题）']);
  });

  test('flashcards by week', () => {
    assert.deepEqual(said('summary', 'week'), ['全部（3 张）', '还剩 3 张，共 3 张', '第 1 周 (2)', '还剩 2 张，共 2 张', '第二周 (1)', '还剩 1 张，共 1 张']);
    assert.ok(said('summary', 'cards done').includes('3 张卡片全部过了一遍，其中 1 张选过“再来一次”。'));
    assert.ok(said('summary', 'cards done').includes('3 张卡片全部过了一遍，一次都没有答错。'));
  });

  test('search by word, by one character and by words run together', () => {
    const hits = q => said('a01-a', `search ${q}`);
    assert.match(hits('极限')[0], /极限/);
    assert.ok(hits('极限').some(x => x.includes('极限的定义')));
    assert.ok(hits('极').length >= hits('极限').length);
    assert.match(hits('极限定义')[0], /极限的定义.*<.*极限.*定义/);
    assert.match(hits('夹逼定理的证明')[0], /夹逼定理/);
    assert.match(hits('数列也收敛')[0], /夹逼定理.*<数列也收敛>$/); // written over two lines in the notes
    assert.match(hits('SL01-E1')[0], /考试难度 SL01-E1/);
    assert.ok(hits('3分').some(x => x.includes('SL01-E1')));
    assert.match(hits('不存在的词')[0], /^没有找到。/);
    assert.deepEqual(hits('x'), ['(closed)']);
  });

  test('saving and loading progress', () => {
    assert.match(said('a01-a', 'exported')[0], /^已导出 \d+ 条记录。$/);
    assert.match(said('a01-a', 'imported')[0], /^已导入 \d+ 条记录，正在刷新页面…$/);
    assert.equal(said('a01-a', 'imported')[1], said('a01-a', 'exported')[2]);
    assert.deepEqual(['not JSON', 'not a file of progress', 'too large', 'too many'].flatMap(s => said('a01-a', s)), ['文件读不出来，请检查是不是导出的 JSON 文件。', '这不是有效的进度文件。', '文件太大，无法导入。', '文件里的记录太多，无法导入。']);
    assert.ok(said('a01-a', 'again').includes('已完成 1/4'));
    assert.ok(lines.includes('c/ | again | 已完成 1/4 · ⚑ 已标记 1 题'));
  });
});
