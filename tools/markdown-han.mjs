// markdown-it plugin for sites in a language other than English: Chinese (and Japanese) text has no spaces between
// words, which Markdown's rules do not expect. On an English site every rule here stands aside.
import {isEnglish} from './locale.mjs';

const HAN = '\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\u3000-\\u303f\\uff01-\\uff65';
const MARKS = '“”‘’…—'; // punctuation that Chinese shares with Latin scripts
const han = new RegExp(`[${HAN}]`, 'u');
const hanOrMark = new RegExp(`[${HAN}${MARKS}]`, 'u');
const last = s => [...s.slice(-2)].at(-1) || '';
const first = s => [...s.slice(0, 2)][0] || '';
const joins = (a, b) => hanOrMark.test(a) && hanOrMark.test(b) && (han.test(a) || han.test(b));

// A line break in the middle of a Chinese sentence is not a space
const BREAK = new RegExp(`([${HAN}${MARKS}])[ \\t]*\\n[ \\t]*(?=([${HAN}${MARKS}]))`, 'gu');
export const joinHan = s => s.replace(BREAK, (m, a, b) => (joins(a, b) ? a : m));
// No space next to full-width punctuation, as formulas would leave in the search text: "若 x ，则" -> "若 x，则"
export const tidyHan = s => s.replace(/ +(?=[，。、；：？！）】》」』])/g, '').replace(/([，。、；：？！（【《「『]) +/g, '$1');

export default function markdownHan(md) {
  const softbreak = md.renderer.rules.softbreak;
  md.renderer.rules.softbreak = (tokens, idx, options, env, self) => {
    // The text on both sides, looking past the marks of bold, italics and links
    const text = step => { let i = idx + step; while (tokens[i] && (tokens[i].nesting || (tokens[i].type === 'text' && !tokens[i].content))) i += step; return tokens[i]?.type === 'text' ? tokens[i].content : ''; };
    if (!isEnglish() && joins(last(text(-1).trimEnd()), first(text(1).trimStart()))) return '';
    return softbreak(tokens, idx, options, env, self);
  };

  // **定义：**设 and 称为**“收敛”**的: Markdown only sees bold here if there is a space outside the stars
  md.inline.State = class extends md.inline.State {
    scanDelims(start, canSplitWord) {
      const r = super.scanDelims(start, canSplitWord);
      if (isEnglish() || !canSplitWord) return r;
      const before = last(this.src.slice(0, start)), after = first(this.src.slice(start + r.length, this.posMax));
      if (han.test(before) && /\S/.test(after)) r.can_open = true;
      if (han.test(after) && /\S/.test(before)) r.can_close = true;
      return r;
    }
  };

  // Question parts written as （1）, (1), （a） or ① on their own lines start a new paragraph, as (a) does everywhere.
  // "（1）式", "（1）可知" or "（1）和（2）" at the start of a line refers to an equation.
  md.block.ruler.before('lheading', 'question_part_han', (state, line, _, silent) => {
    if (isEnglish() || !silent) return false;
    const at = state.bMarks[line] + state.tShift[line];
    return (at === 0 || state.src[at - 1] === '\n')
      && /^(?:[（(](?:[a-h]|i|ii|iii|iv|v|vi|vii|viii|\d{1,2})[）)]|[①-⑳])(?!\s*(?:式(?!子)|可知|可得|可见|知(?!道)|得(?![出到分])|中?的|(?:和|与|及|、)\s*[（(①-⑳]))/.test(state.src.slice(at, state.eMarks[line]));
  }, {alt: ['paragraph', 'reference', 'blockquote', 'list']});
}
