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

// Empty a folder that a build made. In a folder given with --site or --out, stop if there is something else in it.
export function emptyFolder(dir, isOurs) {
  if ((site || out) && fs.existsSync(dir) && fs.readdirSync(dir).length && !isOurs(dir)) {
    console.error(`${path.relative(process.cwd(), dir)} was not made by this kit, so it is left alone. Move it away, or choose another folder with --out.`);
    process.exit(1);
  }
  fs.rmSync(dir, {recursive: true, force: true});
  fs.mkdirSync(dir, {recursive: true});
}
