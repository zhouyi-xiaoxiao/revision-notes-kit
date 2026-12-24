import test from 'node:test';
import assert from 'node:assert/strict';
import {mdToHtml, plainText, slugify, mathErrors, mathHints, renderNodes} from '../tools/render.mjs';

const count = (html, re) => (html.match(re) || []).length;
const maths = html => count(html, /class="katex"/g);
const displays = html => count(html, /class="katex-display"/g);
// What a reader sees: tags dropped, entities decoded
const seen = html => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\u200b/g, '');
const noErrors = fn => { const n = mathErrors.length; const r = fn(); assert.deepEqual(mathErrors.slice(n), []); return r; };

// ---------- 1. code is not maths ----------
test('dollars in inline code stay as they are', () => {
  assert.equal(mdToHtml('Run `echo $HOME and $PATH` now.'), '<p>Run <code>echo $HOME and $PATH</code> now.</p>\n');
  assert.equal(mdToHtml('``a ` $x$ $$y$$``'), '<p><code>a ` $x$ $$y$$</code></p>\n');
});

test('dollars in code blocks stay as they are', () => {
  assert.equal(mdToHtml('```sh\necho $A $C\necho $$\n```'), '<pre><code class="language-sh">echo $A $C\necho $$\n</code></pre>\n');
  assert.equal(mdToHtml('~~~\n$$\nx\n$$\n~~~'), '<pre><code>$$\nx\n$$\n</code></pre>\n');
  assert.equal(mdToHtml('Text.\n\n    echo $A $C\n'), '<p>Text.</p>\n<pre><code>echo $A $C\n</code></pre>\n');
  assert.equal(mdToHtml('- item\n\n  ```sh\n  echo $A $C\n  ```'), '<ul>\n<li>\n<p>item</p>\n<pre><code class="language-sh">echo $A $C\n</code></pre>\n</li>\n</ul>\n');
});

test('a code block is copied exactly, question parts and backslashes included', () => {
  assert.equal(mdToHtml('```\nfoo\n(a) bar \\$x\n```'), '<pre><code>foo\n(a) bar \\$x\n</code></pre>\n');
});

test('a lone dollar before code does not reach into the code', () => {
  const html = mdToHtml('It costs $5, so run `echo $HOME` and see $x$.');
  assert.match(html, /<code>echo \$HOME<\/code>/);
  assert.match(html, /costs \$5, so/);
  assert.equal(maths(html), 1);
  const html2 = mdToHtml('An open $$ here.\n\n```sh\necho $$\n```');
  assert.match(html2, /<pre><code class="language-sh">echo \$\$\n<\/code><\/pre>/);
});

test('maths next to code still works', () => {
  const html = noErrors(() => mdToHtml('Let $x = 1$, then `x=1` and $y$.'));
  assert.equal(maths(html), 2);
  assert.match(html, /<code>x=1<\/code>/);
  assert.equal(maths(noErrors(() => mdToHtml("$\\text{`a'}$ and `code`"))), 1);
});

// ---------- 2. display maths in lists ----------
test('display maths in a numbered list keeps one list', () => {
  const html = noErrors(() => mdToHtml('1. First\n   $$\n   x = 1\n   $$\n   so there.\n2. Second'));
  assert.equal(count(html, /<ol/g), 1);
  assert.equal(count(html, /<li>/g), 2);
  assert.match(html, /<li>First\s*<div class="mathblock">[\s\S]*<\/div>\s*so there\.\s*<\/li>\s*<li>Second<\/li>/);
});

test('display maths in a bullet list, after a blank line and on one line', () => {
  for (const src of ['- one\n\n  $$\n  x\n  $$\n\n- two', '- one\n  $$x$$\n- two', '- one $$x$$\n- two']) {
    const html = noErrors(() => mdToHtml(src));
    assert.equal(count(html, /<ul>/g), 1, src);
    assert.equal(count(html, /<li>/g), 2, src);
    assert.match(html, /<li>[\s\S]*one[\s\S]*<div class="mathblock">[\s\S]*<\/li>\s*<li>[\s\S]*two/, src);
  }
});

test('display maths in a nested list and in a quotation', () => {
  const html = noErrors(() => mdToHtml('- a\n  - b\n    $$\n    x\n    - y\n    $$\n  - c\n- d'));
  assert.equal(count(html, /<ul>/g), 2);
  assert.equal(count(html, /<li>/g), 4);
  assert.equal(displays(html), 1);
  const q = noErrors(() => mdToHtml('> Note\n> $$\n> x\n> $$\n> end'));
  assert.equal(count(q, /<blockquote>/g), 1);
  assert.doesNotMatch(seen(q), />/);
});

test('display maths that is not indented ends the list, as before', () => {
  const html = mdToHtml('1. First\n$$\nx\n$$\n2. Second');
  assert.match(html, /<\/ol>\s*<div class="mathblock">[\s\S]*<\/div>\s*<ol start="2">/);
});

// ---------- display maths elsewhere ----------
test('display maths splits a paragraph', () => {
  for (const src of ['Before\n$$\nx\n$$\nafter', 'Before $$x$$ after', 'Before $$\nx\n$$ after', 'Before\n\n$$x$$\n\nafter', 'Before\n$$\n\nx\n\n$$\nafter']) {
    assert.match(noErrors(() => mdToHtml(src)), /^<p>Before<\/p>\n<div class="mathblock"><span class="katex-display"[\s\S]*<\/div>\n<p>after<\/p>\n$/, src);
  }
});

test('lines of display maths are not read as Markdown', () => {
  for (const line of ['- y', '= y', '=', '+ y', '> 0', '1. y', '\\# y', '| y', '(a) + y', '* y']) {
    const html = noErrors(() => mdToHtml(`So $$\nx\n${line}\n$$\nend`));
    assert.match(html, /^<p>So<\/p>\n<div class="mathblock">[\s\S]*<\/div>\n<p>end<\/p>\n$/, line);
    assert.doesNotMatch(html, /<(ul|ol|h1|h2|blockquote|table)/, line);
  }
});

test('an underlined heading above display maths is still a heading', () => {
  assert.match(mdToHtml('Title\n===\nSo $$x$$ and'), /^<h1>Title<\/h1>\n<p>So<\/p>\n<div class="mathblock">/);
});

test('two displays in a row, and text on the closing line', () => {
  assert.equal(displays(noErrors(() => mdToHtml('$$a$$ $$b$$'))), 2);
  assert.match(noErrors(() => mdToHtml('$$\na\n$$ where $a$ is\nsmall.')), /<\/div>\n<p>where [\s\S]* is\nsmall\.<\/p>\n$/);
});

test('a paragraph that is only one formula is set as a block', () => {
  assert.match(mdToHtml('$x$'), /^<div class="mathblock"><span class="katex">/);
  assert.equal(count(mdToHtml('$$x$$ $y$'), /<div class="mathblock">/g), 2);
});

// ---------- tables ----------
test('maths in a table, with vertical bars in it', () => {
  const html = noErrors(() => mdToHtml('| A | B |\n|---|---|\n| $|x|$ | $\\|v\\| \\ge 0$ |\n| $a$ and $b$ | `|` no |'));
  assert.equal(count(html, /<tr>/g), 3);
  assert.equal(count(html, /<td>/g), 4);
  assert.equal(maths(html), 4);
  assert.match(html, /<td>[^|]*<span class="katex">[\s\S]*?∣[\s\S]*?<\/td>\n<td>[\s\S]*?∥/);
});

test('bars in the header of a table, and display maths in a cell', () => {
  const html = noErrors(() => mdToHtml('| $|x|$ | n |\n|---|---|\n| $$y$$ | 2 |'));
  assert.equal(count(html, /<th>/g), 2);
  assert.equal(count(html, /<td>/g), 2);
  assert.equal(maths(html), 2);
});

test('display maths over several lines right under a table', () => {
  const html = noErrors(() => mdToHtml('| a | b |\n|---|---|\n| 1 | 2 |\nSo $$\nx\n$$ and'));
  assert.match(html, /<\/table>\n<p>So<\/p>\n<div class="mathblock">[\s\S]*<\/div>\n<p>and<\/p>\n$/);
});

// ---------- writing dollars, special characters, several formulas ----------
test('\\$ is a dollar sign', () => {
  assert.equal(mdToHtml('It costs \\$5 and \\$10.'), '<p>It costs $5 and $10.</p>\n');
  const html = noErrors(() => mdToHtml('Pay \\$5 for $n$ and $\\$7$.'));
  assert.equal(maths(html), 2);
  assert.doesNotMatch(html, /@@|DOLLAR/);
  assert.match(seen(html), /Pay \$5 for n and \$7\./);
});

test('< and & in maths', () => {
  const html = noErrors(() => mdToHtml('If $a<b$ and $b>c$ then\n$$\n\\begin{aligned} a &< b \\\\ c &> d \\end{aligned}\n$$'));
  assert.equal(maths(html), 3);
  assert.match(html, /&lt;/);
  assert.doesNotMatch(html, /&amp;/);
});

test('several formulas on one line, touching or not', () => {
  assert.equal(maths(noErrors(() => mdToHtml('$a$, $b$ and $c$; $d$$e$.'))), 5);
  assert.equal(displays(noErrors(() => mdToHtml('Costs \\$5: $a$ $$b$$ and $c$'))), 1);
});

test('a lone dollar before display maths is only a dollar', () => {
  const html = noErrors(() => mdToHtml('It costs $5: $$x$$'));
  assert.match(html, /^<p>It costs \$5:<\/p>\n<div class="mathblock">/);
});

test('underscores, stars and brackets in maths are not Markdown', () => {
  const html = noErrors(() => mdToHtml('$a_1 * b_1$ and $c_1 * d_1$, [on $[0,1]$](x/) and **bold $x$**'));
  assert.doesNotMatch(html, /<em>/);
  assert.match(html, /<a href="x\/">on <span class="katex">/);
  assert.match(html, /<strong>bold <span class="katex">/);
});

test('quotation marks around maths come out as they did', () => {
  assert.match(mdToHtml('the "$x$" and $x$\'s'), /“<span class="katex">[\s\S]*<\/span>” and <span[\s\S]*<\/span>'s/);
});

test('question parts on their own lines stay apart, but not inside maths', () => {
  assert.equal(mdToHtml('Let x.\n(a) One\n(b) Two\n(ii) Three'), '<p>Let x.</p>\n<p>(a) One</p>\n<p>(b) Two</p>\n<p>(ii) Three</p>\n');
  assert.equal(displays(noErrors(() => mdToHtml('$$\nx\n(a) y\n$$'))), 1);
});

test('inline mode, used for titles', () => {
  const html = noErrors(() => mdToHtml('Fields $\\F_p$ and `$x`', '', true));
  assert.match(html, /^Fields <span class="katex">[\s\S]*<\/span> and <code>\$x<\/code>$/);
});

// ---------- hints ----------
test('prices that turn into a formula give a hint and still render as before', () => {
  mathHints.length = 0;
  assert.equal(maths(mdToHtml('票价 $5 和 $10', 'w', false, {file: 'content/c/a.md', line: 7})), 1);
  assert.equal(mathHints.length, 1);
  assert.equal(mathHints[0].at, 'content/c/a.md:7');
  mdToHtml('one\ntwo $5 or $6', 'w', false, {file: 'f.md', line: 1});
  assert.equal(mathHints[1].at, 'f.md:2');
  mathHints.length = 0;
  mdToHtml('$5$ and $10$, $2n$, $x$ and \\$5 or \\$6; $3 < 4$. `$5 and $6`');
  assert.deepEqual(mathHints, []);
});

// ---------- 4. anchors ----------
test('Chinese headings get their own anchors', () => {
  assert.equal(slugify('极限的定义'), '极限的定义');
  assert.equal(slugify('夹逼定理：证明'), '夹逼定理-证明');
  const ids = src => [...renderNodes({title: 't'}, [{kind: 'md', text: src}], 'w').html.matchAll(/<h[23] id="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids('## 极限\n\n## 级数\n\n### 极限'), ['极限', '级数', '极限-2']);
  assert.deepEqual(ids('## 前言\n\n## 极限\n\n## 级数'), ['前言', '极限', '级数']);
  assert.equal(slugify('Пределы'), 'пределы');
});

test('anchors of headings with Latin letters or digits are what they were', () => {
  for (const [title, id] of [
    ['Week 1 — Sequences and their limits', 'week-1-sequences-and-their-limits'], ['Café “naïve”', 'cafe-naive'],
    ['Fourier 级数', 'fourier'], ['第 1 节', '1'], ['Letting $N$ depend on $n$', 'letting-depend-on'],
    ['`code` & <b>', 'code'], ['$x^2$', 'section'], ['!!!', 'section'], ['Section', 'section'],
    ['A very long heading that goes on and on, far past the limit of sixty letters', 'a-very-long-heading-that-goes-on-and-on-far-past-the-limit-o'],
  ]) assert.equal(slugify(title), id, title);
});

test('numbers at the end of anchors are given out as in 1.0.0', () => {
  const ids = nodes => [...renderNodes({title: 't'}, nodes, 'w').html.matchAll(/<(?:h[23]|div class="blk[^"]*") id="([^"]+)"/g)].map(m => m[1]);
  const md = text => ids([{kind: 'md', text}]);
  assert.deepEqual(md('## 极限\n\n## 级数\n\n## Section 2'), ['极限', '级数', 'section-2-2']);
  assert.deepEqual(md('## 极限\n\n## Section\n\n## $x$'), ['极限', 'section-2', 'section-3']);
  assert.deepEqual(md('## Install\n\n```sh\n## Setup\n```\n\n## Setup'), ['install', 'setup-2']);
  assert.deepEqual(ids(['夹逼', '比较', 'Section 2'].map(arg => ({kind: 'block', type: 'theorem', arg, parts: {body: 'x'}}))), ['theorem-夹逼', 'theorem-比较', 'theorem-section-2-2']);
});

test('unusual line separators in a heading do not stop the build', () => {
  for (const s of ['## Title\u2028', '## Title\u2028more', '## Title\u2029', '## Title\r']) {
    assert.match(renderNodes({title: 't'}, [{kind: 'md', text: `${s}\n\nText`}], 'w').html, /<h2 id="title">/, JSON.stringify(s));
  }
});

// ---------- headings and code ----------
test('a line starting with ## inside a code block is not a heading', () => {
  const r = renderNodes({title: 't'}, [{kind: 'md', text: '## Real\n\n```py\n## comment\nx = 1\n```\n\n## Next'}], 'w');
  assert.deepEqual(r.toc.map(t => t.id), ['real', 'next']);
  assert.match(r.html, /<pre><code class="language-py">## comment\nx = 1\n<\/code><\/pre>/);
});

// ---------- search text ----------
test('search text keeps code as it is and formulas readable', () => {
  assert.equal(plainText('Run `echo $HOME and $PATH` now.'), 'Run echo $HOME and $PATH now.');
  assert.equal(plainText('Do\n\n```sh\necho $A > $C # x\n```\n\nthen $x \\ge 1$.'), 'Do echo $A > $C # x then x ≥ 1.');
  assert.equal(plainText('Costs \\$5 and \\$10, $\\varepsilon > 0$.'), 'Costs $5 and $10, ε > 0.');
  assert.doesNotMatch(plainText('a ``b\n\n    <x>\n\nc`` $d$'), /[\uE000\uE001]/);
  assert.equal(plainText('See ![the graph](a.png) and [this](b/).'), 'See the graph and this.');
  assert.equal(plainText('| $|x|$ | b |\n|---|---|\n| c | $\\|v\\|$ |'), '|x| · b c · \\|v\\|');
});

// ---------- safety ----------
test('notes cannot put HTML or scripts into a page', () => {
  for (const src of [
    '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '$<img src=x onerror=alert(1)>$', '$$<script>alert(1)</script>$$',
    '$\\href{javascript:alert(1)}{x}$', '$\\htmlData{a=b}{x}$', '$\\includegraphics{javascript:alert(1)}$', '$\\unknown<script>$', '$\\text{"><script>alert(1)</script>}$',
    '![$"><script>alert(1)</script>$](a.png)', '![x" onerror="alert(1)](a.png)', '![x](<a" onerror="alert(1).png>)', '![x](a" onerror=alert(1) b.png)',
    '![x](javascript:alert(1))', '![x](javascript:alert(1) .png)', '![x](data:text/html,<script>alert(1)</script>)', '[$x$](javascript:alert(1))', '[a](x "$"><script>alert(1)</script>$")',
    '| $|<script>|$ |\n|---|\n| $"><script>$ |', '`$<script>$`', '```\n$<script>$\n```', '```"><script>\nx\n```', '@@M0@@ $x$ [y](@@M0@@)', '\uE000 $a$ \uE001 | \uE0000\uE001',
  ]) for (const inline of [false, true]) {
    const html = mdToHtml(src, 'w', inline);
    assert.doesNotMatch(html, /<(script|iframe|object)/i, src);
    // Every tag, with its attributes parsed: no event handlers, no script addresses
    for (const [tag] of html.matchAll(/<[a-z][^\s>]*(?:\s+[^\s=>]+(?:="[^"]*")?)*\s*>/gi)) {
      for (const [, name, value = ''] of tag.matchAll(/\s([^\s=>"]+)(?:="([^"]*)")?/g)) {
        assert.doesNotMatch(name, /^on/i, src);
        if (/^(href|src)$/i.test(name)) assert.doesNotMatch(value, /^\s*(javascript|data):/i, src);
      }
    }
  }
  assert.doesNotMatch(slugify('极限"><script>'), /["<>]/);
  assert.doesNotMatch(slugify('极限"><《》&'), /["<>&]/);
});

test('long runs of dollars, backticks or bars do not hang', () => {
  const t0 = Date.now();
  for (const s of ['$', '$$', '$ ', '`$', '|$', '\\$', '$$\n', '- $$\n', '![', '![a](b ']) mdToHtml(s.repeat(1000));
  assert.ok(Date.now() - t0 < 20000, `${Date.now() - t0} ms`);
});
