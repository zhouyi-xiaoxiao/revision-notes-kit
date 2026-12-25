// Shared by the tests: a throw-away copy of the kit with its own content, so that the real content/ and dist/ are
// never touched.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

const made = [];
process.on('exit', () => { for (const d of made) fs.rmSync(d, {recursive: true, force: true}); });

// files: {'content/c/a.md': text or Buffer, ...}; site: keys to add to site.json
export function makeKit(files, site = {}) {
  const dir = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'notes-kit-'));
  made.push(dir);
  for (const d of ['tools', 'assets', 'locales']) fs.cpSync(path.join(ROOT, d), path.join(dir, d), {recursive: true});
  fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(dir, 'package.json'));
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
  const course = {key: 'c', name: 'Course', navName: 'Course', unit: 'Unit', lede: 'Lede.', pdf: 'c.pdf', extras: []};
  fs.writeFileSync(path.join(dir, 'site.json'), JSON.stringify({title: 'T', tagline: 't', disclaimer: 'd', courses: [course], ...site}));
  for (const [name, data] of Object.entries(files)) {
    const p = path.join(dir, name);
    fs.mkdirSync(path.dirname(p), {recursive: true});
    fs.writeFileSync(p, data);
  }
  return dir;
}

export const build = (dir, ...args) => run(dir, 'build.mjs', '--date=2026-01-01', ...args);
export function run(dir, tool, ...args) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(dir, 'tools', tool), ...args], {cwd: dir});
    let out = '';
    for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', d => { out += d; });
    p.on('error', reject).on('close', code => resolve({code, out}));
  });
}

// The text of a page; its body starts on line 8 of the file
export const page = (slug, body, extra = '') => `---\ntitle: Page ${slug}\nshort: ${slug}\nslug: ${slug}\nweek: 1\nverified: true\n${extra}---\n${body}`;
export const read = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8');
export const exists = (dir, name) => fs.existsSync(path.join(dir, name));

// HTML without its formulas (KaTeX nests <span> in <span>)
export function withoutMaths(html) {
  let out = '', pos = 0;
  for (let from; (from = html.indexOf('<span class="katex', pos)) >= 0;) {
    out += html.slice(pos, from) + ' ';
    const tag = /<(\/?)span\b[^>]*>/g;
    tag.lastIndex = from;
    let depth = 0;
    do depth += tag.exec(html)[1] ? -1 : 1; while (depth);
    pos = tag.lastIndex;
  }
  return out + html.slice(pos);
}

// A Chinese site with every kind of page
export function zhSite() {
  const topic = (slug, week, title, body, extra = '') => `---\ntitle: ${title}\nshort: ${title}\nslug: ${slug}\nweek: ${week}\nverified: true\nlecture: "讲义：第 ${week} 章"\n${extra}---\n${body}`;
  const extra = (slug, title, body) => `---\ntitle: ${title}\nshort: ${title}\nslug: ${slug}\nkind: extra\nsummary: 说明。\n---\n${body}`;
  const ex = (tier, id, body, title = '') => `::: exercise ${tier} ${id} ${title}\n${body}\n--- hint\n先化简。\n--- answer\n答案是 $1$。\n--- solution\n由定义得 $1$。\n:::\n\n`;
  return makeKit({
    'content/home.md': '---\ntitle: 首页\n---\n欢迎。\n',
    'content/c/a01-a.md': topic('a01-a', 1, '数列的极限', `## 概述\n\n学完这一页，你应该能够：\n\n- 说出极限的定义。\n- 证明一个极限。\n\n## 核心概念\n\n::: definition 极限的定义\n若对任意 $\\varepsilon > 0$ 都有 $N$，则收敛。\n:::\n\n::: theorem 夹逼定理\n夹在中间的数\n列也收敛。\n:::\n\n## 习题\n\n### 热身\n\n${ex('warmup', 'SL01-W1', '写出前三项。', '前三项')}### 常规\n\n${ex('standard', 'SL01-S1', '求极限。')}### 考试难度\n\n${ex('exam', 'SL01-E1', '证明。[3 分]')}### 挑战\n\n${ex('challenge', 'SL01-C1', '证明唯一性。')}`),
    'content/c/a02-b.md': topic('a02-b', 2, '无穷级数', '## 概述\n\n部分和的极限。\n', 'prereqs: [a01-a]\nstatus: self-study+supplement\n').replace('verified: true', 'verified: false'),
    'content/c/a03-c.md': topic('a03-c', 3, '幂级数', '## 概述\n\n收敛半径。\n', 'status: revision\n'),
    'content/c/summary.md': extra('summary', '全课总结', '## 第 1 周 — 数列的极限\n\n::: recall 不看笔记回答\n1. 什么是极限？\n2. 什么是有界？\n--- answer\n1. 见定义。\n2. 见说明。\n:::\n\n## 第二周，无穷级数\n\n::: recall\n1. 什么是部分和？\n--- answer\n1. 前几项的和。\n:::\n\n## Week 3 — 幂级数\n\n甲。\n\n## 第 1 周复习\n\n乙。\n\n## 各部分的联系\n\n丙。\n\n## 易错点\n\n丁。\n\n## 公式表\n\n戊。\n'),
    'content/c/checklists.md': extra('checklists', '检查清单', '::: checklist 动笔之前\n- 化简了吗？\n- 写明 $N$ 了吗？\n:::\n'),
    'content/c/mock.md': extra('mock', '综合练习', `## A 卷\n\n${ex('exam', 'MX-A1', '（1）证明。[3 分]\n（2）计算。[2 marks]')}## B 组\n\n${ex('exam', 'MX-B1', '求和。（本题满分 12 分）')}`),
    'content/c/plan.md': extra('plan', '复习计划', '| 天 | 任务 |\n|---|---|\n| 1 | 看定义 |\n| 第 2 天 | 做题 |\n'),
  }, {
    lang: 'zh-Hans', title: '笔记', tagline: '说明。', disclaimer: '仅供参考。', url: 'https://example.org/',
    courses: [{key: 'c', name: '分析', navName: '分析', unit: '课程', lede: '数列与级数。', pdf: 'c.pdf', extras: ['summary', 'checklists', 'mock', 'plan']}],
  });
}
