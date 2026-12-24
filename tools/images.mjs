// Pictures in the notes: find the file next to the .md file, copy it into dist/ and give the page its address.
import fs from 'node:fs';
import path from 'node:path';

const TYPES = /\.(png|jpe?g|gif|svg|webp|avif)$/i;

// The file at `rel` (parts joined by /) under dir, with its name as written on the disk, or null. Accented and Chinese
// names match however the system stores them, and capitals need not match, so a page works the same on every system.
const listings = new Map();
function find(dir, rel) {
  const names = [];
  for (const part of rel.split('/')) {
    const here = path.join(dir, ...names);
    if (!listings.has(here)) listings.set(here, fs.existsSync(here) && fs.statSync(here).isDirectory() ? fs.readdirSync(here) : []);
    const nfc = s => s.normalize('NFC');
    const all = listings.get(here);
    const name = all.find(n => n === part) ?? all.find(n => nfc(n) === nfc(part)) ?? all.find(n => nfc(n).toLowerCase() === nfc(part).toLowerCase());
    if (name === undefined) return null;
    names.push(name);
  }
  return fs.statSync(path.join(dir, ...names)).isFile() ? names.join('/') : null;
}

export function pictures(content, dist) {
  const problems = [];
  const copied = new Map();
  const problem = (at, text) => { const p = `${at}: ${text}`; if (!problems.includes(p)) problems.push(p); };
  // For the page dist/<page> made from a file in content/<folder>: a function (src, at) -> address to put in the page
  const forPage = (page, folder) => (src, at) => {
    if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(src)) return src; // a web address, or an address from the top of the site
    const decode = s => { try { return decodeURIComponent(s); } catch { return s; } }; // a stray % sign: take it as it is
    const inContent = name => { const t = path.posix.join(folder, name); return name && !t.startsWith('..') ? find(content, t) : null; };
    // A # or ? may be part of the file name, or start a tail such as drawing.svg#layer1
    let [, name, tail] = src.match(/^([^?#]*)(.*)$/s);
    name = decode(name);
    let file = inContent(decode(src));
    if (file) tail = ''; else file = inContent(name);
    if (!file) {
      // An address that already works from the finished page, such as ../../assets/icon.svg
      const there = path.posix.join(path.posix.dirname(page), name);
      if (name && !there.startsWith('..') && find(dist, there)) return src;
      problem(at, `picture not found: ${name + decode(tail) || '(no file name)'} (looked in content/${folder ? folder + '/' : ''})`);
      return src;
    }
    if (!TYPES.test(file)) { problem(at, `not a picture (png, jpg, gif, svg, webp or avif): ${name}`); return src; }
    const real = path.relative(fs.realpathSync(content), fs.realpathSync(path.join(content, file)));
    if (real.startsWith('..') || path.isAbsolute(real)) { problem(at, `${name} is a link to a file outside content/: copy the file there`); return src; }
    const out = file.normalize('NFC');
    const to = path.join(dist, ...out.split('/'));
    if (copied.get(out) !== file) {
      if (fs.existsSync(to)) { problem(at, `${name} would replace a file of the site with the same name: rename the picture`); return src; }
      fs.mkdirSync(path.dirname(to), {recursive: true});
      fs.copyFileSync(path.join(content, ...file.split('/')), to);
      copied.set(out, file);
    }
    return path.posix.relative(path.posix.dirname(page), out).split('/').map(encodeURIComponent).join('/') + tail;
  };
  return {problems, forPage};
}
