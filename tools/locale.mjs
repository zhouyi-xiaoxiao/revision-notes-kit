// The language of the site: reads locales/<lang>.json, checks that nothing is missing, and gives the other tools the
// words to print and the words to look for in the notes. English is used until useLanguage() is called.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const FOLDER = fileURLToPath(new URL('../locales/', import.meta.url));

export function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

const isGroup = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isPlural = v => isGroup(v) && 'other' in v;

// {"page": {"count": {"exam": "..."}}} -> {"page.count.exam": "..."}; plural forms stay together as one text
function flatten(group, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(group)) {
    if (isGroup(v) && !isPlural(v)) flatten(v, `${prefix}${k}.`, out);
    else out[prefix + k] = v;
  }
  return out;
}

const places = s => [...new Set(String(s).match(/\{\w+\}/g) || [])].sort();
// The plural forms that whole numbers need in a language: one and other in English, only other in Chinese
const pluralForms = tag => { const rules = new Intl.PluralRules(tag); return [...new Set(Array.from({length: 201}, (_, n) => rules.select(n)))]; };

// What is wrong with a translation, compared with the English file: a list of sentences, empty if all is well
export function localeProblems(translation, english) {
  const problems = [];
  if (!isGroup(translation)) return ['it is not a JSON object {...}'];
  const ours = flatten(translation), theirs = flatten(english);
  let forms = ['other'];
  const tag = ours['meta.htmlLang'];
  try { if (tag) forms = pluralForms(tag); } catch { problems.push(`meta.htmlLang: "${tag}" is not a language tag such as "fr" or "zh-Hans"`); }
  const isText = v => typeof v === 'string' && v.trim() !== '';
  for (const [key, english] of Object.entries(theirs)) {
    const value = ours[key];
    if (value === undefined) { problems.push(`${key}: missing (English: ${JSON.stringify(english)})`); continue; }
    if (Array.isArray(english)) {
      if (!Array.isArray(value) || !value.length || !value.every(isText)) { problems.push(`${key}: must be a list of texts, such as ${JSON.stringify(english)}`); continue; }
      const need = places(english[0]).join(' ');
      for (const v of value) if (places(v).join(' ') !== need) problems.push(`${key}: "${v}" ${need ? `must contain ${need}` : 'cannot contain anything in { }'}`);
      continue;
    }
    const need = places(isPlural(english) ? english.other : english);
    const check = (text, name, mayLeaveOut) => {
      if (!isText(text)) { problems.push(`${name}: missing or empty (English: ${JSON.stringify(english)})`); return; }
      const has = places(text);
      for (const p of has) if (!need.includes(p)) problems.push(`${name}: ${p} is not something the kit fills in here${need.length ? ` (it knows ${need.join(', ')})` : ''}`);
      if (!mayLeaveOut) for (const p of need) if (!has.includes(p)) problems.push(`${name}: ${p} is missing from "${text}"`);
    };
    if (isPlural(value)) {
      if (!need.includes('{n}')) problems.push(`${key}: plural forms only work in texts with {n}`);
      for (const f of forms) check(value[f], `${key}.${f}`, f !== 'other');
    } else check(value, key);
  }
  for (const key of Object.keys(ours)) if (!(key in theirs)) problems.push(`${key}: the kit has no text of this name (is it a typing mistake?)`);
  return problems;
}

function readLocale(name) {
  const file = path.join(FOLDER, name + '.json');
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`cannot read locales/${name}.json: ${e.message}`); }
}

const ENGLISH = readLocale('en');

// ---------- the language in use ----------
let words, own, english, htmlTag, plural;

export function useLanguage(lang = 'en') {
  const known = fs.readdirSync(FOLDER).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();
  const name = known.find(k => k === lang) ?? known.find(k => k.toLowerCase() === String(lang).toLowerCase());
  if (!name) throw new Error(`site.json: there is no language "${lang}". Known languages: ${known.join(', ')}. To add one, copy locales/en.json to locales/${/^[\w-]+$/.test(lang) ? lang : '<language>'}.json and translate it.`);
  const data = name === 'en' ? ENGLISH : readLocale(name);
  const problems = localeProblems(data, ENGLISH);
  if (problems.length) throw new Error(`locales/${name}.json has ${problems.length} problem(s):\n - ${problems.join('\n - ')}`);
  english = name === 'en';
  own = data.recognise;
  words = flatten(data);
  htmlTag = data.meta.htmlLang;
  plural = new Intl.PluralRules(htmlTag);
}

export const isEnglish = () => english;
export const htmlLang = () => htmlTag;

const pick = (key, n) => {
  const v = words[key];
  if (v === undefined) throw new Error(`no text called ${key} in locales/en.json`);
  return typeof v === 'string' ? v : v[plural.select(n)] ?? v.other;
};
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
// A text as it is, for example for search.json
export const t = (key, vars = {}) => fill(pick(key, vars.n), vars);
// The same for use in HTML. What is put in for {name} must already be HTML.
export const tHtml = (key, vars = {}) => fill(esc(pick(key, vars.n)), vars);

// ---------- words to look for in the notes ----------
// Every site understands the English ones; a site in another language also understands its own.
export const ownForms = key => (english ? [] : own[key]);
export const allForms = key => [...ENGLISH.recognise[key], ...ownForms(key)];

// A form such as "[{n} marks]" as a regular expression with one group. A space matches any number of spaces, or none
// unless it comes after a letter ("Week 2", but "第 2 周" and "第2周").
// In the forms of another language, brackets, colons, commas and digits also match their other shapes: "[{n} 分]" finds
// （3 分）, 【3 分】 and [３分], and "第 {n} 周" also finds 第二周.
const ALIKE = ['[［(（【', ']］)）】', ':：', ',，'];
const formSource = (form, key, own) => form.replace(/\{(\w+)\}|( +)|./gsu, (c, name, space, at) => {
  if (name === 'set') return own ? '([ABＡＢ])' : '([AB])';
  if (name) return !own ? '(\\d+)' : key === 'week' ? '([\\d０-９]+|[一二三四五六七八九十]+)' : '([\\d０-９]+)';
  if (space) return /(?!\p{Script=Han})\p{L}$/u.test(form.slice(0, at)) ? '\\s+' : '\\s*';
  const shapes = own && ALIKE.find(s => s.includes(c));
  return shapes ? `[${shapes.replace(/[[\]]/g, '\\$&')}]${/[:,]/.test(shapes) ? '\\s*' : ''}` : c.replace(/[.*+?^${}()|[\]\\]/, '\\$&');
});
export const ownFormsSource = key => ownForms(key).map(f => formSource(f, key, true)).join('|');
export const formsSource = key => [...ENGLISH.recognise[key].map(f => formSource(f, key, false)), ...ownForms(key).map(f => formSource(f, key, true))].join('|');
// The number or letter found by such an expression, in plain digits or letters
export function found(m) {
  const s = m.slice(1).find(x => x !== undefined).normalize('NFKC');
  const digit = c => ' 一二三四五六七八九'.indexOf(c || ' ');
  if (digit(s) > 0 && s.length === 1) return String(digit(s));
  const han = s.match(/^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/);
  return han ? String((digit(han[1]) || 1) * 10 + digit(han[2])) : s;
}

// What assets/site.js needs in another language: its texts, and the words it looks for. Nothing for English.
export function scriptData() {
  if (english) return null;
  const text = {};
  for (const [k, v] of Object.entries(words)) if (k.startsWith('script.')) text[k.slice(7)] = v; else if (k.startsWith('tiers.')) text[k] = v;
  return {
    lang: htmlTag, text,
    goals: allForms('goals').map(f => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
    week: `^(?:${formsSource('week')})`,
  };
}

useLanguage();
