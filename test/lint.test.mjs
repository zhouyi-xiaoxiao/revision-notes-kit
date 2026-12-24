import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT, makeKit} from './helpers.mjs';

const python = process.platform === 'win32' ? 'python' : 'python3';
const have = spawnSync(python, ['--version']).status === 0;

test('the LaTeX lint skips code and still finds a lost backslash', {skip: !have && 'Python is not installed'}, () => {
  const dir = makeKit({});
  const lint = text => {
    const f = path.join(dir, 'x.md');
    fs.writeFileSync(f, text);
    const r = spawnSync(python, [path.join(ROOT, 'tools/latex_lint.py'), f], {encoding: 'utf8'});
    return {code: r.status, out: r.stdout};
  };
  assert.equal(lint('Run `echo $begin and $alpha`.\n\n```sh\necho $begin $alpha\n```\n\nPay \\$5 for alpha and \\$6.\n').code, 0);
  const bad = lint('```\n$x\n```\n\nLet $xinmathbb R$.\n');
  assert.equal(bad.code, 1);
  assert.match(bad.out, /x\.md:5:/);
});
