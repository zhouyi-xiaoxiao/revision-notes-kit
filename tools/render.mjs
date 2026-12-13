// Content rendering: front matter, block syntax (::: type ... :::), Markdown, KaTeX.
import fs from 'node:fs';
import nodePath from 'node:path';
import * as yaml from 'js-yaml';
import MarkdownIt from 'markdown-it';
import katex from 'katex';

export const MACROS = {
  '\\R': '\\mathbb{R}', '\\Z': '\\mathbb{Z}', '\\Q': '\\mathbb{Q}', '\\C': '\\mathbb{C}', '\\N': '\\mathbb{N}',
  '\\F': '\\mathbb{F}', '\\tr': '\\operatorname{tr}', '\\lcm': '\\operatorname{lcm}', '\\im': '\\operatorname{im}',
  '\\rank': '\\operatorname{rank}', '\\nullity': '\\operatorname{nullity}', '\\Span': '\\operatorname{span}',
  '\\cE': '\\mathcal{E}', '\\cB': '\\mathcal{B}', '\\cA': '\\mathcal{A}', '\\cC': '\\mathcal{C}', '\\cP': '\\mathcal{P}',
};

const md = new MarkdownIt({html: false, linkify: false, typographer: true});
md.disable('replacements'); // keeps (c) as (c), not ©

export const mathErrors = [];

function renderMath(tex, display, where) {
  try {
    const html = katex.renderToString(tex, {displayMode: display, throwOnError: true, macros: {...MACROS}, strict: 'ignore', trust: false, output: 'html'});
    return display ? html.replace('class="katex-display"', 'class="katex-display" tabindex="0" role="region" aria-label="Mathematical display"') : html;
  } catch (e) {
    mathErrors.push({where, tex: tex.slice(0, 120), err: String(e.message).slice(0, 160)});
    const html = katex.renderToString(tex, {displayMode: display, throwOnError: false, macros: {...MACROS}, strict: 'ignore', output: 'html'});
    return display ? html.replace('class="katex-display"', 'class="katex-display" tabindex="0" role="region" aria-label="Mathematical display"') : html;
  }
}

// Markdown with maths: protect $$..$$ and $..$ before markdown-it, restore after.
export function mdToHtml(src, where = '', inline = false) {
  const store = [];
  let s = src.replace(/\\\$/g, '@@DOLLAR@@');
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => { store.push(renderMath(t.trim(), true, where)); return `\n\n@@M${store.length - 1}@@\n\n`; });
  s = s.replace(/\$([^\$\n]+?)\$/g, (_, t) => { store.push(renderMath(t.trim(), false, where)); return `@@M${store.length - 1}@@`; });
  // question parts (a), (b), (i), (ii) written on their own lines stay on their own lines
  s = s.replace(/([^\n])\n(\((?:[a-h]|i|ii|iii|iv|v|vi|vii|viii)\)\s)/g, '$1\n\n$2');
  let html = inline ? md.renderInline(s) : md.render(s);
  html = html.replace(/<p>\s*@@M(\d+)@@\s*<\/p>/g, (_, i) => `<div class="mathblock">${store[+i]}</div>`);
  html = html.replace(/@@M(\d+)@@/g, (_, i) => store[+i]).replace(/@@DOLLAR@@/g, '$');
  return html;
}

export function slugify(t) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/\$[^$]*\$/g, '').replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';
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
  s = s.replace(/\\[,;:! ]/g, ' ');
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

export function plainText(src) {
  let s = String(src || '');
  s = s.replace(/\\\$/g, '$');
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => {
    const c = cleanLatex(t);
    return c ? ' ' + c.slice(0, 140) + (c.length > 140 ? '…' : '') + ' ' : ' ';
  });
  s = s.replace(/\$([^$\n]+?)\$/g, (_, t) => ' ' + cleanLatex(t) + ' ');
  // Markdown links [label](url) -> label
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  // Markdown table dividers & row pipes (only on table lines starting with |, never math |x|)
  s = s.replace(/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*$/gm, ' ');
  s = s.replace(/^\s*\|(.+)\|\s*$/gm, (_, row) => ' ' + row.replace(/\s*\|\s*/g, ' · ') + ' ');
  s = s.replace(/[*#>`~]/g, '');
  return s.replace(/\s+/g, ' ').replace(/\s+([,.;:)\]])/g, '$1').trim();
}

export function extractMarks(body) {
  const s = String(body || '');
  const tot = s.match(/\[Total:\s*(\d+)\s*marks?\]/i);
  if (tot) return parseInt(tot[1], 10);
  let sum = 0;
  for (const m of s.matchAll(/\[(\d+)\s*marks?\]/gi)) sum += parseInt(m[1], 10);
  return sum;
}

const TIERS = {warmup: 'Warm-up', standard: 'Standard', exam: 'Exam level', challenge: 'Challenge', selftest: 'Self-test'};
export {TIERS};

// Parse file into front matter + a list of nodes: {kind:'md', text} | {kind:'block', type, arg, parts:{body, hint, solution, answer,...}}
export function parseFile(path) {
  const raw = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error(`no front matter in ${path}: every .md file must start with a line ---, a few lines of settings such as "title: ...", and another line ---`);
  const fm = yaml.load(m[1]);
  const lines = raw.slice(m[0].length).split('\n');
  const nodes = []; let buf = []; let block = null; let part = 'body';
  const flush = () => { if (buf.length) { nodes.push({kind: 'md', text: buf.join('\n')}); buf = []; } };
  const startLine = raw.slice(0, m[0].length).split('\n').length;
  const shown = nodePath.relative(process.cwd(), path) || path;
  for (const [i, line] of lines.entries()) {
    if (!block) {
      const o = line.match(/^:::\s*([a-z]+)(?:\s+(.*))?$/);
      if (o) { flush(); block = {kind: 'block', type: o[1], arg: (o[2] || '').trim(), parts: {body: []}}; part = 'body'; continue; }
      if (/^:::\s*$/.test(line)) console.warn(`warning: ${shown}:${startLine + i}: a closing ::: with no block open, so it shows as plain text`);
      else if (/^:::/.test(line)) console.warn(`warning: ${shown}:${startLine + i}: "${line.trim()}" is not a block (the word after ::: must be lowercase letters only), so it shows as plain text`);
      buf.push(line);
    } else {
      if (/^:::\s*$/.test(line)) { for (const k in block.parts) block.parts[k] = block.parts[k].join('\n').trim(); nodes.push(block); block = null; continue; }
      const p = line.match(/^---\s*(hint|solution|answer|hints)\s*$/);
      if (p) { part = p[1] === 'hints' ? 'hint' : p[1]; block.parts[part] = block.parts[part] || []; continue; }
      block.parts[part].push(line);
    }
  }
  if (block) throw new Error(`unclosed ::: ${block.type} ${block.arg} in ${path}`);
  flush();
  return {fm, nodes};
}

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
export {esc};

const INDEXED_BLOCK_TYPES = new Set(['definition', 'theorem', 'example', 'mistake', 'warning', 'checklist']);

// Render nodes to HTML; collect toc (h2), exercises, titled blocks, search sections.
export function renderNodes(fm, nodes, where) {
  const toc = []; const exercises = []; const blocks = []; const sections = []; const out = [];
  let hasHint = false, hasAnswer = false, hasSolution = false;
  let cur = {title: fm.title, id: '', text: []};
  const used = new Set();
  const uniq = id => { let k = id, n = 2; while (used.has(k)) k = id + '-' + n++; used.add(k); return k; };
  for (const nd of nodes) {
    if (nd.kind === 'md') {
      // split by headings to add ids
      const parts = nd.text.split(/^(#{2,3} .*)$/m);
      for (const seg of parts) {
        const h = seg.match(/^(#{2,3}) (.*)$/);
        if (h) {
          const level = h[1].length; const title = h[2].trim();
          const id = uniq(slugify(title));
          if (level === 2) { toc.push({id, title}); sections.push(cur); cur = {title, id, text: []}; }
          const tier = level === 3 ? ({'warm-up': 'warmup', 'standard': 'standard', 'exam level': 'exam', 'challenge': 'challenge'})[title.toLowerCase()] : null;
          out.push(`<h${level} id="${id}"${tier ? ` class="tierhead tier-${tier}" data-tier-head="${tier}"` : ''}><a class="anchor" href="#${id}" aria-label="Link to section: ${esc(title)}">#</a>${mdToHtml(title, where, true)}</h${level}>`);
        } else if (seg.trim()) { out.push(mdToHtml(seg, where)); cur.text.push(plainText(seg)); }
      }
    } else {
      const {type, arg} = nd; const P = nd.parts;
      if (type === 'exercise') {
        const am = arg.match(/^(\w+)\s+([A-Z]{2}[0-9]{2}-[A-Z][0-9]+|[A-Z0-9-]+)\s*(.*)$/);
        if (!am) throw new Error(`bad exercise header "${arg}" in ${where}`);
        const [, tier, id, title] = am;
        if (!TIERS[tier]) throw new Error(`bad tier ${tier} in ${where}`);
        const eid = uniq('ex-' + id.toLowerCase());
        const marks = extractMarks(P.body);
        const bodyPlain = plainText(P.body);
        exercises.push({id, tier, anchor: eid, title: title ? plainText(title) : '', text: bodyPlain, marks});
        const parts = [];
        // Reveal order: Hint -> Answer only -> Full solution
        if (P.hint) { hasHint = true; parts.push(`<details class="reveal hint"><summary>Hint</summary><div class="reveal-body">${mdToHtml(P.hint, where + ' ' + id)}</div></details>`); }
        if (P.answer) { hasAnswer = true; parts.push(`<details class="reveal answer"><summary>Answer only</summary><div class="reveal-body">${mdToHtml(P.answer, where + ' ' + id)}</div></details>`); }
        if (P.solution) { hasSolution = true; parts.push(`<details class="reveal solution"><summary>Full solution</summary><div class="reveal-body">${mdToHtml(P.solution, where + ' ' + id)}</div></details>`); }
        const markAttr = marks ? ` data-marks="${marks}"` : '';
        out.push(`<section class="exercise tier-${tier}" id="${eid}" data-exid="${esc(id)}" data-tier="${tier}"${markAttr}><header><span class="tier">${TIERS[tier]}</span><span class="exid">${esc(id)}</span>${title ? `<span class="extitle">${mdToHtml(title, where, true)}</span>` : ''}</header><div class="exbody">${mdToHtml(P.body, where + ' ' + id)}</div>${parts.join('')}</section>`);
      } else {
        const label = {definition: 'Definition', theorem: 'Theorem', intuition: 'Intuition', note: 'Note', example: 'Worked example', mistake: 'Common mistake', warning: 'Watch out', recall: 'Recall', checklist: 'Checklist', aside: 'Aside'}[type] || type;
        const body = mdToHtml(P.body, where);
        const extraKeys = ['hint', 'answer', 'solution'].filter(k => P[k]);
        for (const k of extraKeys) {
          if (k === 'hint') hasHint = true;
          if (k === 'answer') hasAnswer = true;
          if (k === 'solution') hasSolution = true;
        }
        const extra = extraKeys.map(k => `<details class="reveal ${k}"><summary>${k === 'solution' ? 'Solution' : k[0].toUpperCase() + k.slice(1)}</summary><div class="reveal-body">${mdToHtml(P[k], where)}</div></details>`).join('');
        const title = arg ? `<span class="btitle">${mdToHtml(arg, where, true)}</span>` : '';
        const bid = arg ? uniq(type + '-' + slugify(arg)) : '';
        const idAttr = bid ? ` id="${bid}"` : '';
        out.push(`<div class="blk blk-${type}"${idAttr}><div class="blabel"><span class="bkind">${label}</span>${title}</div><div class="bbody">${body}${extra}</div></div>`);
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
