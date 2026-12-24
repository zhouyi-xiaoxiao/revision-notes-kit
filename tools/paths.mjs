// Which site the tools work on. Without options it is the one in this folder: site.json and content/ are read, and
// dist/ and work/ are written. --site=FOLDER reads another folder with a site.json and content/ in it; --out=FOLDER
// puts dist/ and work/ somewhere else (by default they go into the folder of the site).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

const args = process.argv.slice(2);
function folder(name) {
  const i = args.findIndex(a => a === name || a.startsWith(name + '='));
  if (i < 0) return null;
  const [arg, next] = args.splice(i, args[i] === name && args[i + 1] && !args[i + 1].startsWith('--') ? 2 : 1);
  const value = arg === name ? next : arg.slice(name.length + 1);
  if (!value) { console.error(`${name} needs a folder, such as ${name}=examples/zh`); process.exit(1); }
  return path.resolve(value);
}
const site = folder('--site'), out = folder('--out');

export const SITE_DIR = site ?? ROOT;
export const OUT_DIR = out ?? SITE_DIR;
export const DIST = path.join(OUT_DIR, 'dist');
export const WORK = path.join(OUT_DIR, 'work');
// The arguments that are not --site or --out
export const otherArgs = args;

export function readSite() {
  const file = path.join(SITE_DIR, 'site.json');
  if (!fs.existsSync(file)) { console.error(`there is no site.json in ${path.relative(process.cwd(), SITE_DIR) || 'this folder'}`); process.exit(1); }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// Empty the folders that a build writes. dist/ and work/print/ in the kit's own folder are always emptied. Anywhere else
// a folder that has something in it must have the mark that a build leaves there; all are checked before any is emptied.
const MARK = '.revision-notes-kit';
export function emptyFolders(...dirs) {
  const elsewhere = path.relative(ROOT, OUT_DIR) !== '';
  const taken = elsewhere ? dirs.filter(d => fs.existsSync(d) && fs.readdirSync(d).length && !fs.existsSync(path.join(d, MARK))) : [];
  if (taken.length) {
    for (const d of taken) console.error(`${path.relative(process.cwd(), d)} was not made by this kit, so it is left alone. Move it away, or choose another folder with --out.`);
    process.exit(1);
  }
  for (const d of dirs) {
    fs.rmSync(d, {recursive: true, force: true});
    fs.mkdirSync(d, {recursive: true});
    if (elsewhere) fs.writeFileSync(path.join(d, MARK), 'Made by revision-notes-kit. Every build empties this folder first.\n');
  }
}
