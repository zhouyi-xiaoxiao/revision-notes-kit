// markdown-it plugin: finds $..$ and $$..$$ while the Markdown is being read, so that dollars in code are left alone
// and display maths stays inside the list item or quotation it is written in. It only finds the formulas (tokens
// math_inline, math_display and math_block, with the LaTeX in token.meta.tex); render.mjs draws them.

// Is the character at pos escaped by a backslash?
function escaped(src, pos) {
  let n = 0;
  while (src[pos - 1 - n] === '\\') n++;
  return n % 2 === 1;
}

// The run of backticks at pos: its end, and the end of the code span it opens (0 if it opens none)
function codeSpan(src, pos, max) {
  let end = pos;
  while (end < max && src[end] === '`') end++;
  for (const m of src.slice(end, max).matchAll(/`+/g)) if (m[0].length === end - pos) return {end, close: end + m.index + m[0].length};
  return {end, close: 0};
}

// Display maths starting at pos: the position just after the closing $$, or 0
function displayEnd(src, pos, max) {
  if (!src.startsWith('$$', pos)) return 0;
  for (let i = src.indexOf('$$', pos + 3); i >= 0 && i + 2 <= max; i = src.indexOf('$$', i + 1)) if (!escaped(src, i)) return i + 2;
  return 0;
}

// The formula starting with the dollar at pos, as {display, end, tex}, or null if that dollar is only a dollar.
// Inline maths stays on one line; display maths may contain line breaks and empty lines.
export function matchMath(src, pos, max = src.length) {
  const d = displayEnd(src, pos, max);
  if (d) return {display: true, end: d, tex: src.slice(pos + 2, d - 2)};
  if (src[pos + 1] === '$') return null;
  let i = pos + 1;
  while (i < max && src[i] !== '\n' && !(src[i] === '$' && !escaped(src, i))) i++;
  if (i >= max || src[i] !== '$') return null;
  const tex = src.slice(pos + 1, i);
  // "costs $5: $$x$$": the second dollar opens display maths, so the first one is only a dollar
  if (src[i + 1] === '$') {
    const e = displayEnd(src, i, max);
    if (e && !/(^|[^\\])\$/.test(src.slice(i + 2, e - 2))) return null;
  }
  // "costs $5, run `echo $HOME`": the second dollar is inside code. (A backtick is also a quotation mark in LaTeX,
  // so this only counts when the second dollar does not look like the end of a formula.)
  if (tex.includes('`') && (/\s$/.test(tex) || /[\w{(]/.test(src[i + 1] || ''))) {
    for (let k = src.indexOf('`', pos); k >= 0 && k < i;) {
      const c = codeSpan(src, k, max);
      if (c.close > i) return null;
      k = src.indexOf('`', c.close || c.end);
    }
  }
  return {display: false, end: i + 1, tex};
}

// Walk through text, calling onMath(match, pos) for every formula and onCode(from, to) for every code span
export function scan(src, max, {onMath, onCode} = {}) {
  for (let pos = 0; pos < max;) {
    const ch = src[pos];
    if (ch === '\\') pos += 2;
    else if (ch === '`') {
      const c = codeSpan(src, pos, max);
      if (c.close && onCode) onCode(pos, c.close, c.end - pos);
      pos = c.close || c.end;
    } else if (ch === '$') {
      const m = matchMath(src, pos);
      if (m && onMath && onMath(m, pos) === false) return;
      pos = m ? m.end : pos + 1;
    } else pos++;
  }
}

// Line breaks between the start of the paragraph and the place that is being read
export const linesBefore = state => state.src.slice(0, state.pos).split('\n').length - 1;

export default function markdownMath(md) {
  // ---------- inside a paragraph, heading or table cell ----------
  md.inline.ruler.before('escape', 'math', (state, silent) => {
    if (state.src[state.pos] !== '$') return false;
    const m = matchMath(state.src, state.pos, state.posMax);
    if (!m) return false;
    if (!silent) {
      const t = state.push(m.display ? 'math_display' : 'math_inline', 'math', 0);
      t.content = state.src.slice(state.pos, m.end);
      t.meta = {tex: m.tex, next: state.src[m.end] || '', line: linesBefore(state)};
    }
    state.pos = m.end;
    return true;
  });
  const image = md.inline.ruler.getRules('').find(rule => rule.name === 'image');
  md.inline.ruler.at('image', (state, silent) => {
    const line = silent ? 0 : linesBefore(state);
    if (!image(state, silent)) return false;
    if (!silent) state.tokens.at(-1).meta = {...state.tokens.at(-1).meta, line};
    return true;
  });

  // ---------- blocks ----------
  const lineText = (state, line) => state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
  // Lines from `line` on in which display maths may end: up to the end of the container or the next code fence
  const reach = (state, line) => {
    let end = line + 1;
    while (end < state.lineMax && !/^(`{3}|~{3})/.test(lineText(state, end))) end++;
    return state.getLines(line, end, state.blkIndent, false);
  };
  // The line after the paragraph that `line` belongs to, by markdown-it's own rules
  const paragraphEnd = (state, line, endLine) => {
    const rules = md.block.ruler.getRules('paragraph');
    const parent = state.parentType;
    state.parentType = 'paragraph';
    for (; line < endLine && !state.isEmpty(line); line++) {
      if (state.sCount[line] - state.blkIndent > 3 || state.sCount[line] < 0) continue;
      if (rules.some(rule => rule(state, line, endLine, true))) break;
    }
    state.parentType = parent;
    return line;
  };

  // A paragraph with display maths in it. The lines between the dollars are LaTeX, so a line such as "- y" there does
  // not start a list. The paragraph is cut into text and formulas later, in split_display.
  const paragraph = (state, startLine, endLine) => {
    let end = paragraphEnd(state, startLine + 1, endLine);
    if (!state.getLines(startLine, end, state.blkIndent, false).includes('$$')) return false;
    const src = reach(state, startLine);
    const starts = [0];
    for (let i = src.indexOf('\n'); i >= 0; i = src.indexOf('\n', i + 1)) starts.push(i + 1);
    const offset = line => starts[line - startLine] ?? src.length;
    let found = false;
    let pos = 0;
    while (pos < offset(end)) {
      let hit = null;
      let from = 0;
      scan(src.slice(pos), offset(end) - pos, {onMath: (m, at) => { if (m.display) { hit = m; from = pos + at; } return !m.display; }});
      if (!hit) break;
      // A line of === or --- above the formula makes the text over it a heading, which markdown-it reads first
      if (!found && src.slice(offset(startLine + 1), from).split('\n').slice(0, -1).some(l => /^ {0,3}(=+|-+)\s*$/.test(l))) return false;
      found = true;
      pos += hit.end;
      const line = startLine + starts.findLastIndex(s => s < pos);
      if (!src.slice(pos, offset(line + 1)).trim()) { end = line + 1; break; }
      if (line >= end) end = paragraphEnd(state, line + 1, endLine);
    }
    if (!found) return false;
    const map = [startLine, end];
    state.push('paragraph_open', 'p', 1).map = map;
    const t = state.push('inline', '', 0);
    t.content = state.getLines(startLine, end, state.blkIndent, false).trim();
    t.map = map;
    t.children = [];
    state.push('paragraph_close', 'p', -1);
    state.line = end;
    return true;
  };

  // Display maths at the start of a line, which may interrupt a paragraph, list or quotation
  const everywhere = {alt: ['paragraph', 'reference', 'blockquote', 'list']};
  md.block.ruler.before('table', 'math_block', (state, startLine, endLine, silent) => {
    const text = lineText(state, startLine);
    if (silent && state.parentType === 'table' && text.includes('$$')) {
      // Text under a table in which display maths starts and goes on over the next lines: the table ends above it
      let runsOn = false;
      scan(reach(state, startLine).trimStart(), text.length, {onMath: m => { runsOn ||= m.display && m.tex.includes('\n'); }});
      if (runsOn) return true;
    }
    if (!text.startsWith('$$')) return false;
    const src = reach(state, startLine).trimStart();
    const end = displayEnd(src, 0, src.length);
    if (!end) return false;
    // Indented like a code block: only maths if the formula is all there is
    if (state.sCount[startLine] - state.blkIndent > 3 && /^[^\n]*\S/.test(src.slice(end))) return false;
    return silent || paragraph(state, startLine, endLine);
  }, everywhere);
  md.block.ruler.before('lheading', 'math_paragraph', (state, startLine, endLine, silent) => !silent && paragraph(state, startLine, endLine));

  // Question parts (a), (b), (i), (ii) written on their own lines start a new paragraph
  md.block.ruler.before('lheading', 'question_part', (state, line, _, silent) => {
    const at = state.bMarks[line] + state.tShift[line];
    return silent && (at === 0 || state.src[at - 1] === '\n') && /^\((?:[a-h]|i|ii|iii|iv|v|vi|vii|viii)\)(?:\s|$)/.test(lineText(state, line));
  }, everywhere);

  // ---------- tables: a | inside a formula does not end the cell ----------
  // markdown-it cuts rows at every |, so while it reads a table the bars in formulas are swapped for a character
  // that the notes do not use
  const table = md.block.ruler.getRules('').find(rule => rule.name === 'table');
  md.block.ruler.at('table', (state, startLine, endLine, silent) => {
    const {src} = state;
    if (startLine + 2 > endLine || !/^[|:-][\s|:-]*$/.test(lineText(state, startLine + 1))) return table(state, startLine, endLine, silent);
    let code = 0xE000;
    while (src.includes(String.fromCharCode(code))) code++;
    const bar = String.fromCharCode(code);
    let end = startLine;
    while (end < endLine && !state.isEmpty(end)) end++;
    const from = state.bMarks[startLine], to = state.eMarks[end - 1];
    const masked = src.slice(from, to).split('\n').map(line => {
      let out = '', last = 0;
      scan(line, line.length, {onMath: (m, pos) => { out += line.slice(last, pos) + line.slice(pos, m.end).replaceAll('|', bar); last = m.end; }});
      return out + line.slice(last);
    }).join('\n');
    const first = state.tokens.length;
    state.src = src.slice(0, from) + masked + src.slice(to);
    const ok = table(state, startLine, endLine, silent);
    state.src = src;
    for (const t of state.tokens.slice(first)) if (t.type === 'inline') t.content = t.content.replaceAll(bar, '|');
    return ok;
  }, {alt: ['paragraph', 'reference']});

  // ---------- after parsing ----------
  // Formulas and pictures know their line in the paragraph; make that the line in the whole text
  md.core.ruler.after('inline', 'source_lines', state => {
    let line = 0;
    for (const t of state.tokens) {
      if (t.map) line = t.map[0];
      if (t.type !== 'inline') continue;
      for (const c of t.children) if (/^math_|^image$/.test(c.type)) c.meta.line += line;
    }
  });

  // Take display maths out of the paragraph it is written in: text, formula, text
  md.core.ruler.after('source_lines', 'split_display', state => {
    const out = [];
    for (let i = 0; i < state.tokens.length; i++) {
      const [open, inline, close] = state.tokens.slice(i, i + 3);
      if (open.type !== 'paragraph_open') { out.push(open); continue; }
      i += 2;
      const parts = [[]];
      let depth = 0;
      for (const c of inline.children) {
        depth += c.nesting;
        if (c.type === 'math_display' && depth === 0) parts.push(c, []);
        else parts.at(-1).push(c);
      }
      for (const part of parts) {
        const children = Array.isArray(part) ? (parts.length > 1 ? trimEnds(part) : part) : [part];
        if (!children.length && parts.length > 1) continue;
        // An inline formula that is a paragraph of its own is set as a block too
        const [c] = children;
        if (children.length === 1 && (c.type === 'math_display' ? c === part : c.type === 'math_inline' && !open.hidden)) {
          const t = new state.Token('math_block', 'div', 0);
          out.push(Object.assign(t, {block: true, level: open.level, map: open.map, content: c.content, meta: {...c.meta, display: c === part}}));
          continue;
        }
        out.push(Object.assign(new state.Token('paragraph_open', 'p', 1), open));
        out.push(Object.assign(new state.Token('inline', '', 0), inline, {children}));
        out.push(Object.assign(new state.Token('paragraph_close', 'p', -1), close));
      }
    }
    state.tokens = out;
  });
}

// Drop line breaks and spaces at both ends of a piece of a paragraph
function trimEnds(tokens) {
  const blank = t => t.type === 'softbreak' || t.type === 'hardbreak' || (t.type === 'text' && !t.content.trim());
  let from = 0, to = tokens.length;
  while (from < to && blank(tokens[from])) from++;
  while (to > from && blank(tokens[to - 1])) to--;
  const kept = tokens.slice(from, to);
  if (kept[0]?.type === 'text') kept[0].content = kept[0].content.trimStart();
  if (kept.at(-1)?.type === 'text') kept.at(-1).content = kept.at(-1).content.trimEnd();
  return kept;
}
