import {before, describe, test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, makeKit, build, page, read, exists} from './helpers.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const srcs = html => [...html.matchAll(/<img src="([^"]*)"/g)].map(m => m[1]);

// The builds are independent, so they run at the same time
describe('building sites', {concurrency: 3}, () => {
  test('the example site builds in strict mode and keeps every anchor of version 1.0.0', async () => {
    const files = {};
    for (const f of fs.readdirSync(path.join(ROOT, 'content'), {recursive: true})) {
      const p = path.join(ROOT, 'content', f);
      if (fs.statSync(p).isFile()) files[path.join('content', f)] = fs.readFileSync(p);
    }
    const kit = makeKit(files, JSON.parse(read(ROOT, 'site.json')));
    const r = await build(kit, '--strict');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /built 10 pages/);
    assert.doesNotMatch(r.out, /hint|not found/);
    const old = JSON.parse(read(ROOT, 'test/anchors-1.0.0.json'));
    for (const [p, ids] of Object.entries(old)) {
      const html = read(kit, path.join('dist', p, 'index.html'));
      for (const id of ids) assert.ok(html.includes(` id="${id}"`), `${p}#${id}`);
    }
  });

  describe('a site with pictures, a price and Chinese headings', () => {
    let kit, r, html;
    before(async () => {
      kit = makeKit({
        'content/home.md': '---\ntitle: Home\n---\n![home](c/top.png)\n',
        'content/c/index.md': '---\ntitle: C\n---\n![intro](top.png)\n',
        'content/c/a01-a.md': page('a01-a', [
          '## Pictures', '', '![one](top.png)', '![in a folder](img/deep.png "A title")', '![空格](<我的 图.png>)', '![空格](我的 图.png)', '![coded](my%20pic.png)', '![brackets](photo (1).png)', '![hash](a#1.png)', '',
          '- in a list ![two](./top.png)', '', '::: note Title', '![in a block](img/deep.png)', '--- solution', '![in a solution](top.png)', ':::', '',
          '![from assets](../../assets/icon.svg) ![web](https://example.org/x.png)', ''].join('\n')),
        'content/c/a02-b.md': page('a02-b', '![hidden](draft.png)\n', 'draft: true\n'),
        'content/c/a03-c.md': page('a03-c', 'Tickets cost $5 and $10.\n').replace('short: a03-c', 'short: "When $a<b$"'),
        'content/c/a04-d.md': page('a04-d', '## 极限\n\n甲\n\n## 级数\n\n乙\n\n## 习题\n\n丙\n\n::: theorem 夹逼定理\n丁\n:::\n'),
        'content/c/top.png': PNG, 'content/c/img/deep.png': PNG, 'content/c/我的 图.png': PNG, 'content/c/my pic.png': PNG, 'content/c/photo (1).png': PNG, 'content/c/a#1.png': PNG, 'content/c/draft.png': PNG,
      });
      r = await build(kit, '--strict');
      html = exists(kit, 'dist/c/a01-a/index.html') ? read(kit, 'dist/c/a01-a/index.html') : '';
    });

    test('pictures next to the notes are copied and found from the page', () => {
      assert.equal(r.code, 0, r.out);
      const list = srcs(html);
      assert.equal(list.length, 12);
      for (const s of list.filter(s => !s.startsWith('https:'))) {
        assert.doesNotMatch(s, /\s/);
        assert.ok(exists(kit, path.join('dist/c/a01-a', decodeURIComponent(s))), s);
      }
      assert.equal(list[0], '../top.png');
      assert.equal(list.at(-1), 'https://example.org/x.png');
    });

    test('pictures on the course page and the home page', () => {
      assert.deepEqual(srcs(read(kit, 'dist/c/index.html')), ['top.png']);
      assert.deepEqual(srcs(read(kit, 'dist/index.html')), ['c/top.png']);
    });

    test('pictures of draft pages are not published', () => {
      assert.equal(exists(kit, 'dist/c/draft.png'), false);
    });

    test('the print version finds the same pictures', () => {
      const list = srcs(read(kit, 'work/print/c.html'));
      assert.equal(list.length, 12);
      for (const s of list.filter(s => !s.startsWith('https:'))) assert.ok(exists(kit, path.join('work/print', decodeURIComponent(s))), s);
    });

    test('a strict build gives a hint about prices but does not fail', () => {
      assert.equal(r.code, 0, r.out);
      assert.match(r.out, /hint: content\/c\/a03-c\.md:8: "\$5 and \$" .*\\\$/);
      assert.equal(r.out.split('hint:').length, 2, r.out);
    });

    test('maths with < in a short title works in the menu', () => {
      assert.match(html, /class="side-list"/);
      assert.doesNotMatch(html, /katex-error/);
    });

    test('Chinese headings: links from the search index and the page list lead to them', () => {
      const out = read(kit, 'dist/c/a04-d/index.html');
      const hashes = JSON.parse(read(kit, 'dist/search.json')).filter(e => e.u.startsWith('c/a04-d/#')).map(e => e.u.split('#')[1]);
      assert.deepEqual(hashes, ['极限', '级数', '习题', 'theorem-夹逼定理']);
      for (const h of hashes) assert.ok(out.includes(` id="${h}"`), h);
      assert.match(out, /<a href="#级数">/);
    });
  });

  test('missing pictures and bad formulas are reported with file and line, and stop a strict build', async () => {
    const files = {
      'content/c/a01-a.md': page('a01-a', 'Text $5 and $6.\n\nMore ![x](gone.png)\n\n::: exercise exam AA01-E1 T\nBody\n\n![y](no/图.png)\n--- solution\n\nOne\ntwo ![z](../../secret.png)\n:::\n\n![t](notes.txt)\n\nSome `code\nover` two lines ![m](lost.png)\n'),
      'content/c/notes.txt': 'x', 'secret.png': PNG,
    };
    const sum = {'content/c/a01-a.md': page('a01-a', 'One\n\nBad $\\frac{1}$ here.\n')};
    const kit = makeKit(files);
    const [loose, strict, formula] = await Promise.all([build(kit), build(makeKit(files), '--strict'), build(makeKit(sum), '--strict')]);
    assert.equal(loose.code, 0, loose.out);
    assert.equal(strict.code, 2, strict.out);
    for (const at of ['10: picture not found: gone.png', '15: picture not found: no/图.png', '19: picture not found: ../../secret.png', '22: not a picture', '25: picture not found: lost.png']) {
      for (const r of [loose, strict]) assert.ok(r.out.includes('content/c/a01-a.md:' + at), at + '\n' + r.out);
    }
    assert.doesNotMatch(loose.out, /hint/);
    assert.equal(exists(kit, 'dist/secret.png'), false);
    assert.equal(exists(kit, 'dist/c/notes.txt'), false);
    assert.equal(formula.code, 2);
    assert.match(formula.out, /content\/c\/a01-a\.md:10 /);
  });

  test('a link in content/ to a file outside it is not published', async t => {
    const kit = makeKit({'content/c/a01-a.md': page('a01-a', '![x](link.png)\n'), 'secret.txt': 'SECRET'});
    try { fs.symlinkSync(path.join(kit, 'secret.txt'), path.join(kit, 'content/c/link.png')); } catch { return t.skip('symbolic links are not allowed here'); }
    const r = await build(kit, '--strict');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /a01-a\.md:8: link\.png is a link to a file outside content\//);
    assert.equal(exists(kit, 'dist/c/link.png'), false);
  });
});
