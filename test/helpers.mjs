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
  for (const d of ['tools', 'assets']) fs.cpSync(path.join(ROOT, d), path.join(dir, d), {recursive: true});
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

export function build(dir, ...args) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(dir, 'tools/build.mjs'), '--date=2026-01-01', ...args], {cwd: dir});
    let out = '';
    for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', d => { out += d; });
    p.on('error', reject).on('close', code => resolve({code, out}));
  });
}

// The text of a page; its body starts on line 8 of the file
export const page = (slug, body, extra = '') => `---\ntitle: Page ${slug}\nshort: ${slug}\nslug: ${slug}\nweek: 1\nverified: true\n${extra}---\n${body}`;
export const read = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8');
export const exists = (dir, name) => fs.existsSync(path.join(dir, name));
