// Content rendering: front matter, block syntax (::: type ... :::), Markdown, KaTeX.
import fs from 'node:fs';
import nodePath from 'node:path';
import * as yaml from 'js-yaml';
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import markdownMath, {linesBefore, scan} from './markdown-math.mjs';
import markdownHan, {joinHan, tidyHan} from './markdown-han.mjs';
import {allForms, esc, formsSource, found, isEnglish, ownForms, t, tHtml} from './locale.mjs';

export const MACROS = {
  '\\R': '\\mathbb{R}', '\\Z': '\\mathbb{Z}', '\\Q': '\\mathbb{Q}', '\\C': '\\mathbb{C}', '\\N': '\\mathbb{N}',
  '\\F': '\\mathbb{F}', '\\tr': '\\operatorname{tr}', '\\lcm': '\\operatorname{lcm}', '\\im': '\\operatorname{im}',
  '\\rank': '\\operatorname{rank}', '\\nullity': '\\operatorname{nullity}', '\\Span': '\\operatorname{span}',
  '\\cE': '\\mathcal{E}', '\\cB': '\\mathcal{B}', '\\cA': '\\mathcal{A}', '\\cC': '\\mathcal{C}', '\\cP': '\\mathcal{P}',
};

const md = new MarkdownIt({html: false, linkify: false, typographer: true});
md.disable('replacements'); // keeps (c) as (c), not ©
md.use(markdownMath);
md.use(markdownHan);

export const mathErrors = [];
// Formulas that look like two prices, such as "$5 and $10": {at, tex}
export const mathHints = [];

function renderMath(tex, display, where, at) {
  try {
    const html = katex.renderToString(tex, {displayMode: display, throwOnError: true, macros: {...MACROS}, strict: 'ignore', trust: false, output: 'html'});
    return display ? html.replace('class="katex-display"', 'class="katex-display" tabindex="0" role="region" aria-label="' + tHtml('page.mathsLabel') + '"') : html;
  } catch (e) {
    mathErrors.push({where, at, tex: tex.slice(0, 120), err: String(e.message).slice(0, 160)});
    const html = katex.renderToString(tex, {displayMode: display, throwOnError: false, macros: {...MACROS}, strict: 'ignore', output: 'html'});
    return display ? html.replace('class="katex-display"', 'class="katex-display" tabindex="0" role="region" aria-label="' + tHtml('page.mathsLabel') + '"') : html;
  }
}

// "file:line" of something found while rendering; line counts from the start of the text being rendered
const place = (env, line = 0) => (env.ctx.file ? `${env.ctx.file}:${(env.ctx.line || 1) + line}` : env.where);

md.renderer.rules.math_inline = md.renderer.rules.math_display = (tokens, idx, options, env) => {
  const {type, meta} = tokens[idx];
  const at = place(env, meta.line);
  // Not how formulas are usually written: "$5 and $10" (a space before the closing dollar, or a digit after it)
  if (type === 'math_inline' && /^\d/.test(meta.tex) && (/\s$/.test(meta.tex) || /\d/.test(meta.next)) && !mathHints.some(h => h.at === at && h.tex === meta.tex)) mathHints.push({at, tex: meta.tex});
  return renderMath(meta.tex.trim(), type === 'math_display', env.where, at);
};
md.renderer.rules.math_block = (tokens, idx, options, env, self) => {
  const t = tokens[idx];
  const html = self.rules.math_inline([{...t, type: t.meta.display ? 'math_display' : 'math_inline'}], 0, options, env, self);
  return `${tokens[idx - 1]?.hidden ? '\n' : ''}<div class="mathblock">${html}</div>\n`;
};
// The alt text of a picture is plain text, so formulas in it are written out
const altText = tokens => tokens.map(t => (t.type.startsWith('math_') ? cleanLatex(t.meta.tex) : t.children ? altText(t.children) : /break$/.test(t.type) ? '\n' : t.content)).join('');
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const t = tokens[idx];
  t.attrSet('alt', altText(t.children));
  if (env.ctx.image) t.attrSet('src', env.ctx.image(t.attrGet('src'), place(env, t.meta?.line)));
  return self.renderToken(tokens, idx, options);
};
// ![label](my picture.png): Markdown wants < > around an address with spaces; for pictures, accept it without
md.inline.ruler.after('image', 'image_with_spaces', (state, silent) => {
  if (!state.src.startsWith('![', state.pos)) return false;
  const end = md.helpers.parseLinkLabel(state, state.pos + 1, false);
  if (end < 0) return false;
  const m = /^\(\s*([^\s()<>"](?:[^()<>"\n]|\([^()<>"\n]*\))*\.(?:png|jpe?g|gif|svg|webp|avif))\s*\)/i.exec(state.src.slice(end + 1, Math.min(state.posMax, end + 1000)));
  const src = m && md.normalizeLink(m[1]);
  if (!m || !md.validateLink(src)) return false;
  if (!silent) {
    const t = state.push('image', 'img', 0);
    t.attrs = [['src', src], ['alt', '']];
    t.meta = {line: linesBefore(state)};
    t.content = state.src.slice(state.pos + 2, end);
    t.children = [];
    md.inline.parse(t.content, md, state.env, t.children);
  }
  state.pos = end + 1 + m[0].length;
  return true;
});

// Markdown with maths to HTML. `where` names the page in error messages. ctx (optional) says where the text comes
// from: {file, line} is the place of its first line, and image(src, at) returns the address to use for a picture.
export function mdToHtml(src, where = '', inline = false, ctx = {}) {
  const env = {where, ctx};
  return inline ? md.renderInline(src, env) : md.render(src, env);
}

// The code blocks in a text, as {from, to, text, closed} with line numbers counted from 0
function codeBlocks(src) {
  const lines = src.split('\n');
  return md.parse(src, {where: '', ctx: {}}).filter(t => t.type === 'fence' || t.type === 'code_block').map(t => ({
    from: t.map[0], to: t.map[1], text: t.content,
    closed: t.type === 'fence' && t.map[1] - 1 > t.map[0] && lines[t.map[1] - 1].replace(/^[\s>]*/, '').startsWith(t.markup),
  }));
}

// Anchor of a heading or titled block. Titles with Latin letters or digits give the same anchor in every version of
// the kit, so that saved links keep working; a title in another script gives an anchor in that script.
export function slugify(t) {
  const bare = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/\$[^$]*\$/g, '').replace(/<[^>]+>/g, '');
  const cut = (s, other) => s.replace(other, '-').replace(/^-|-$/g, '');
  return cut(bare, /[^a-z0-9]+/g).slice(0, 60)
    || [...cut(bare.normalize('NFC'), /[^\p{L}\p{M}\p{N}]+/gu)].slice(0, 60).join('') || 'section';
}

export function normSearch(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2010-\u2015\u2212\u2043]/g, '-')
    .toLowerCase();
}

const SYM_MAP = {
  to: '→', rightarrow: '→', leftarrow: '←', mapsto: '↦', leftrightarrow: '↔',
  Rightarrow: '⇒', implies: '⇒', Leftarrow: '⇐', iff: '⇔', Leftrightarrow: '⇔',
  in: '∈', notin: '∉', subseteq: '⊆', subsetneq: '⊂', subset: '⊂', supseteq: '⊇', setminus: '\\',
  neq: '≠', ne: '≠', le: '≤', leq: '≤', ge: '≥', geq: '≥', equiv: '≡', approx: '≈', sim: '∼',
  times: '×', cdot: '·', pm: '±', mp: '∓', circ: '∘', oplus: '⊕', otimes: '⊗',
  cup: '∪', cap: '∩', bigcup: '⋃', bigcap: '⋂', sum: '∑', prod: '∏',
  infty: '∞', emptyset: '∅', varnothing: '∅', forall: '∀', exists: '∃', neg: '¬', land: '∧', wedge: '∧', lor: '∨', vee: '∨',
  mid: '|', lvert: '|', rvert: '|', lVert: '‖', rVert: '‖', langle: '⟨', rangle: '⟩',
  ldots: '…', dots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱',
  lambda: 'λ', theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ',
  varepsilon: 'ε', epsilon: 'ε', sigma: 'σ', tau: 'τ', omega: 'ω', pi: 'π', varphi: 'φ', phi: 'φ', mu: 'μ', rho: 'ρ',
  det: 'det', gcd: 'gcd', lcm: 'lcm', ker: 'ker', im: 'im', dim: 'dim', rank: 'rank', nullity: 'nullity',
  Span: 'span', span: 'span', tr: 'tr', sup: 'sup', inf: 'inf', max: 'max', min: 'min',
  mod: 'mod', bmod: 'mod', pmod: 'mod', sin: 'sin', cos: 'cos', tan: 'tan', arg: 'arg', deg: 'deg', sgn: 'sgn',
  Re: 'Re', Im: 'Im', id: 'id', Hom: 'Hom', GL: 'GL', SL: 'SL',
  R: 'R', Z: 'Z', Q: 'Q', C: 'C', N: 'N', F: 'F',
  cE: 'E', cB: 'B', cA: 'A', cC: 'C', cP: 'P',
  quad: ' ', qquad: ' ', left: '', right: '', big: '', Big: '', bigg: '', Bigg: '',
  displaystyle: '', textstyle: '', not: 'not ',
};

export function cleanLatex(tex) {
  let s = String(tex || '');
  // Drop LaTeX environments and optional array column specs
  s = s.replace(/\\begin\{(?:array|pmatrix|bmatrix|vmatrix|Bmatrix|Vmatrix|matrix|smallmatrix)\}(?:\[[^\]]*\])?(?:\{[^}]*\})?/g, ' [');
  s = s.replace(/\\end\{(?:array|pmatrix|bmatrix|vmatrix|Bmatrix|Vmatrix|matrix|smallmatrix)\}/g, '] ');
  s = s.replace(/\\begin\{[a-zA-Z*]+\}(?:\[[^\]]*\])?/g, ' ');
  s = s.replace(/\\end\{[a-zA-Z*]+\}/g, ' ');
  // Blackboard bold, calligraphic, text wrappers
  s = s.replace(/\\(?:mathbb|mathcal|mathfrak|mathscr)\{([A-Za-z0-9]+)\}/g, '$1');
  s = s.replace(/\\(?:mathbb|mathcal)\s+([A-Za-z])/g, '$1');
  for (let i = 0; i < 2; i++) {
    s = s.replace(/\\(?:text|operatorname|mathrm|mathbf|textbf|textit|mathit|overline|bar|hat|tilde|vec|underline)\{([^{}]*)\}/g, '$1');
    s = s.replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, a, b) => {
      const sa = a.trim(), sb = b.trim();
      const wrap = x => /[\s+\-]/.test(x) ? `(${x})` : x;
      return `${wrap(sa)}/${wrap(sb)}`;
    });
    s = s.replace(/\\(?:d|t)?frac([0-9a-zA-Z])([0-9a-zA-Z])/g, '$1/$2');
    s = s.replace(/\\sqrt(?:\[([^\]]+)\])?\{([^{}]*)\}/g, (_, n, x) => (n ? `${n}-root(${x})` : `√(${x})`));
  }
  // Row/column separators inside matrices & aligned blocks
  s = s.replace(/\\\\(?:\[[^\]]*\])?/g, '; ');
  s = s.replace(/&/g, ' ');
  // Escaped spacing and literal punctuation
  s = s.replace(/\\[,;:! ]|~/g, ' ');
  s = s.replace(/\\([{}%$#_])/g, '$1');
  // Named commands
  s = s.replace(/\\([a-zA-Z]+)/g, (_, cmd) => (cmd in SYM_MAP ? (SYM_MAP[cmd] ? ` ${SYM_MAP[cmd]} ` : '') : ' '));
  // Keep compact subscripts/superscripts like F_p, R^n, Z_>=1
  s = s.replace(/([_^])\{([^{}]+)\}/g, (_, op, inner) => op + inner.replace(/\s+/g, ''));
  s = s.replace(/[{}]/g, '');
  // Tidy spacing around punctuation
  s = s.replace(/\s+/g, ' ')
    .replace(/\s+([,.;:)\]])/g, '$1')
    .replace(/([(\[])\s+/g, '$1')
    .replace(/([A-Za-z0-9])\s*([_^])\s*/g, '$1$2')
    .replace(/;\s*\]/g, ']')
    .replace(/\[\s*;/g, '[')
    .trim();
  return s;
}

// Markdown to plain text, for the search index and page titles. Code and formulas are put aside first, so that only
// the Markdown around them is cleaned up.
export function plainText(src) {
  const kept = [];
  const keep = t => { kept.push(t); return `\uE000${kept.length - 1}\uE001`; };
  const lines = String(src || '').replace(/[\uE000\uE001]/g, '').split('\n');
  for (const b of codeBlocks(lines.join('\n'))) lines.fill('', b.from, b.to)[b.from] = keep(b.text);
  const text = lines.join('\n');
  let s = '', last = 0;
  const put = (from, to, t) => { s += text.slice(last, from).replace(/\\\$/g, () => keep('$')) + keep(t); last = to; };
  scan(text, text.length, {
    onCode: (from, to, ticks) => put(from, to, text.slice(from + ticks, to - ticks)),
    onMath: (m, pos) => {
      const c = cleanLatex(m.tex);
      put(pos, m.end, ` ${m.display && c.length > 140 ? c.slice(0, 140) + '…' : c} `);
    },
  });
  s += text.slice(last).replace(/\\\$/g, () => keep('$'));
  // Pictures ![label](url) and links [label](url) -> label
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  // Markdown table dividers & row pipes (only on table lines starting with |)
  s = s.replace(/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*$/gm, ' ');
  s = s.replace(/^\s*\|(.+)\|\s*$/gm, (_, row) => ' ' + row.replace(/\s*\|\s*/g, ' · ') + ' ');
  s = s.replace(/[*#>`~]/g, '');
  // (a code span can contain the mark of a code block, so what comes back is looked at again)
  const restore = t => t.replace(/\uE000(\d+)\uE001/g, (_, i) => restore(kept[+i]));
  s = restore(s).replace(/[\uE000\uE001]/g, '');
  if (!isEnglish()) s = joinHan(s);
  s = s.replace(/\s+/g, ' ').replace(/\s+([,.;:)\]])/g, '$1').trim();
  return isEnglish() ? s : tidyHan(s);
}

// The marks of a question: the total if it is given ("[Total: 10 marks]"), or the sum of all "[3 marks]"
export function extractMarks(body) {
  const s = String(body || '');
  const tot = s.match(new RegExp(formsSource(allForms('totalMarks')), 'i'));
  if (tot) return parseInt(found(tot), 10);
  let sum = 0;
  for (const m of s.matchAll(new RegExp(formsSource(allForms('marks')), 'gi'))) sum += parseInt(found(m), 10);
  return sum;
}

export const TIERS = ['warmup', 'standard', 'exam', 'challenge', 'selftest'];
const BLOCKS = ['definition', 'theorem', 'intuition', 'note', 'example', 'mistake', 'warning', 'recall', 'checklist', 'aside'];

// Parse file into front matter + a list of nodes: {kind:'md', text, line} | {kind:'block', type, arg, line, parts:{body, hint, solution, answer,...}, lines}
// (line and lines give the line of the file on which the text, the block and each of its parts start)
export function parseFile(path) {
  const raw = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error(`no front matter in ${path}: every .md file must start with a line ---, a few lines of settings such as "title: ...", and another line ---`);
  const fm = yaml.load(m[1]);
  const lines = raw.slice(m[0].length).split('\n');
  const nodes = []; let buf = []; let block = null; let part = 'body';
  const flush = next => { if (buf.length) { nodes.push({kind: 'md', text: buf.join('\n'), line: next - buf.length}); buf = []; } };
  const startLine = raw.slice(0, m[0].length).split('\n').length;
  const shown = nodePath.relative(process.cwd(), path) || path;
  for (const [i, line] of lines.entries()) {
    if (!block) {
      const o = line.match(/^:::\s*([a-z]+)(?:\s+(.*))?$/);
      if (o) { flush(startLine + i); block = {kind: 'block', type: o[1], arg: (o[2] || '').trim(), line: startLine + i, parts: {body: []}, lines: {body: startLine + i + 1}}; part = 'body'; continue; }
      if (/^:::\s*$/.test(line)) console.warn(`warning: ${shown}:${startLine + i}: a closing ::: with no block open, so it shows as plain text`);
      else if (/^:::/.test(line)) console.warn(`warning: ${shown}:${startLine + i}: "${line.trim()}" is not a block (the word after ::: must be lowercase letters only), so it shows as plain text`);
      buf.push(line);
    } else {
      if (/^:::\s*$/.test(line)) {
        for (const k in block.parts) {
          const text = block.parts[k].join('\n');
          block.lines[k] += text.slice(0, text.length - text.trimStart().length).split('\n').length - 1;
          block.parts[k] = text.trim();
        }
        nodes.push(block); block = null; continue;
      }
      const p = line.match(/^---\s*(hint|solution|answer|hints)\s*$/);
      if (p) { part = p[1] === 'hints' ? 'hint' : p[1]; if (!block.parts[part]) { block.parts[part] = []; block.lines[part] = startLine + i + 1; } continue; }
      block.parts[part].push(line);
    }
  }
  if (block) throw new Error(`unclosed ::: ${block.type} ${block.arg} in ${path}`);
  flush(startLine + lines.length);
  return {fm, nodes, shown: shown.split(nodePath.sep).join('/')};
}

export {esc};

// Headings that are recognised by their words: "### Warm-up" gives the tier, and "## A 卷" (another language's
// "## Set A", which is found by its anchor) the set of a practice paper
const tierOf = title => TIERS.find(k => k !== 'selftest' && allForms(k).some(f => f.toLowerCase() === title.toLowerCase()));
const setOf = title => { const m = ownForms('set').length && title.match(new RegExp(`^(?:${formsSource(ownForms('set'))})$`)); return m ? found(m) : null; };

const INDEXED_BLOCK_TYPES = new Set(['definition', 'theorem', 'example', 'mistake', 'warning', 'checklist']);

// Cut a text at its ## and ### headings: [{text, line}, {heading, line}, {text, line}, ...], line counted from 0.
// A line that looks like a heading inside a code block is only {inCode}: its text stays with the code.
function splitHeadings(text) {
  const code = codeBlocks(text).filter(b => b.closed);
  const lineAt = pos => text.slice(0, pos).split('\n').length - 1;
  const out = []; let last = 0;
  for (const m of text.matchAll(/^#{2,3} .*$/gm)) {
    const line = lineAt(m.index);
    if (code.some(b => line >= b.from && line < b.to)) { out.push({inCode: m[0]}); continue; }
    out.push({text: text.slice(last, m.index), line: lineAt(last)}, {heading: m[0], line});
    last = m.index + m[0].length;
  }
  out.push({text: text.slice(last), line: lineAt(last)});
  return out;
}

// Render nodes to HTML; collect toc (h2), exercises, titled blocks, search sections. ctx is as for mdToHtml, without
// the line.
export function renderNodes(fm, nodes, where, ctx = {}) {
  const toc = []; const exercises = []; const blocks = []; const sections = []; const out = [];
  let hasHint = false, hasAnswer = false, hasSolution = false;
  let cur = {title: fm.title, id: '', text: []};
  const used = new Set();
  const uniq = id => { let k = id, n = 2; while (used.has(k)) k = id + '-' + n++; used.add(k); return k; };
  // Version 1.0.0 called every title without Latin letters or digits "section", and counted lines starting with ## in
  // code as headings. Those names stay taken, so that the numbers in all other anchors (setup-2) are what they were.
  const anchor = (title, prefix = '') => {
    const slug = slugify(title);
    if (/[^\x00-\x7f]/.test(slug)) uniq(prefix + 'section');
    return uniq(prefix + slug);
  };
  for (const nd of nodes) {
    if (nd.kind === 'md') {
      // split by headings to add ids
      for (const {heading, inCode, text: seg, line} of splitHeadings(nd.text)) {
        if (inCode) { anchor(inCode.replace(/^#+/, '').trim()); continue; }
        const here = {...ctx, line: (nd.line || 1) + line};
        const h = heading?.match(/^(#{2,3}) (.*)$/);
        if (h) {
          const level = h[1].length; const title = h[2].trim();
          const id = anchor(title);
          if (level === 2) { toc.push({id, title}); sections.push(cur); cur = {title, id, text: []}; }
          const tier = level === 3 ? tierOf(title) : null;
          const set = level === 2 ? setOf(title) : null;
          out.push(`<h${level} id="${id}"${tier ? ` class="tierhead tier-${tier}" data-tier-head="${tier}"` : ''}${set ? ` data-set-head="${set}"` : ''}><a class="anchor" href="#${id}" aria-label="${tHtml('page.headingLink', {title: esc(title)})}">#</a>${mdToHtml(title, where, true, here)}</h${level}>`);
        } else if (seg.trim()) { out.push(mdToHtml(seg, where, false, here)); cur.text.push(plainText(seg)); }
      }
    } else {
      const {type, arg} = nd; const P = nd.parts;
      const part = (k, w) => mdToHtml(P[k], w, false, {...ctx, line: nd.lines?.[k]});
      const heading = t => mdToHtml(t, where, true, {...ctx, line: nd.line});
      if (type === 'exercise') {
        const am = arg.match(/^(\w+)\s+([A-Z]{2}[0-9]{2}-[A-Z][0-9]+|[A-Z0-9-]+)\s*(.*)$/);
        if (!am) throw new Error(`bad exercise header "${arg}" in ${where}`);
        const [, tier, id, title] = am;
        if (!TIERS.includes(tier)) throw new Error(`bad tier ${tier} in ${where}`);
        const eid = uniq('ex-' + id.toLowerCase());
        const marks = extractMarks(P.body);
        const bodyPlain = plainText(P.body);
        exercises.push({id, tier, anchor: eid, title: title ? plainText(title) : '', text: bodyPlain, marks});
        const parts = [];
        // Reveal order: Hint -> Answer only -> Full solution
        if (P.hint) { hasHint = true; parts.push(`<details class="reveal hint"><summary>${tHtml('page.hint')}</summary><div class="reveal-body">${part('hint', where + ' ' + id)}</div></details>`); }
        if (P.answer) { hasAnswer = true; parts.push(`<details class="reveal answer"><summary>${tHtml('page.answerOnly')}</summary><div class="reveal-body">${part('answer', where + ' ' + id)}</div></details>`); }
        if (P.solution) { hasSolution = true; parts.push(`<details class="reveal solution"><summary>${tHtml('page.fullSolution')}</summary><div class="reveal-body">${part('solution', where + ' ' + id)}</div></details>`); }
        const markAttr = marks ? ` data-marks="${marks}"` : '';
        out.push(`<section class="exercise tier-${tier}" id="${eid}" data-exid="${esc(id)}" data-tier="${tier}"${markAttr}><header><span class="tier">${tHtml(`tiers.${tier}`)}</span><span class="exid">${esc(id)}</span>${title ? `<span class="extitle">${heading(title)}</span>` : ''}</header><div class="exbody">${part('body', where + ' ' + id)}</div>${parts.join('')}</section>`);
      } else {
        const label = BLOCKS.includes(type) ? t(`blocks.${type}`) : type;
        const body = part('body', where);
        const extraKeys = ['hint', 'answer', 'solution'].filter(k => P[k]);
        for (const k of extraKeys) {
          if (k === 'hint') hasHint = true;
          if (k === 'answer') hasAnswer = true;
          if (k === 'solution') hasSolution = true;
        }
        const extra = extraKeys.map(k => `<details class="reveal ${k}"><summary>${tHtml(`page.${k}`)}</summary><div class="reveal-body">${part(k, where)}</div></details>`).join('');
        const title = arg ? `<span class="btitle">${heading(arg)}</span>` : '';
        const bid = arg ? anchor(arg, type + '-') : '';
        const idAttr = bid ? ` id="${bid}"` : '';
        out.push(`<div class="blk blk-${type}"${idAttr}><div class="blabel"><span class="bkind">${esc(label)}</span>${title}</div><div class="bbody">${body}${extra}</div></div>`);
        const bPlain = plainText(P.body);
        if (bid && INDEXED_BLOCK_TYPES.has(type)) {
          blocks.push({type, label, id: bid, title: plainText(arg), text: bPlain});
        } else {
          cur.text.push(label + (arg ? ' ' + plainText(arg) : '') + ' ' + bPlain);
        }
      }
    }
  }
  sections.push(cur);
  return {html: out.join('\n'), toc, exercises, blocks, sections: sections.filter(s => s.text.length), hasHint, hasAnswer, hasSolution};
}
