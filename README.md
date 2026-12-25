# revision-notes-kit

A small set of tools that turns revision notes written in Markdown, with maths in LaTeX, into

- a **static website** (plain HTML, CSS and JavaScript in `dist/`, no server program needed) with search, light and
  dark themes, hidden hints and solutions, tick boxes for your progress, flashcards and a timed practice paper, and
- one **printable A4 PDF per course**, with every solution shown.

The buttons, labels and PDF covers are in English or Simplified Chinese (中文), and [other languages](#other-languages)
can be added with one file.

The site [tutorials.zhouyixiaoxiao.com](https://tutorials.zhouyixiaoxiao.com) was built with these tools.

This repository holds the tools and a short example (two courses, three topic pages) that you can copy and replace
with your own notes. Words that may be new to you are explained at the end, under [Words used here](#words-used-here).

## Get the files

On the repository's page on GitHub, press **Code → Download ZIP** and unzip the file, or, if you use git:

```sh
git clone https://github.com/zhouyi-xiaoxiao/revision-notes-kit.git
```

Then open a terminal (Terminal on macOS, PowerShell on Windows) and move into the folder, for example:

```sh
cd revision-notes-kit
```

Every command below is typed in that folder.

## What you need

- **Node.js 22.12 or newer.** Install the LTS version from [nodejs.org](https://nodejs.org/); it comes with npm, the
  tool that installs the other pieces. Check with `node --version`, which should print `v22.12.0` or a higher number.
  (Tested with Node.js 26.5.0 and npm 11.17.0.)
- **Python 3**, only for the LaTeX lint check (tested with 3.15). Check with `python3 --version`.
- **Google Chrome or Chromium**, only for the PDFs and the browser checks. The site itself builds without it.
- **Any text editor** for the `.md` files.

The commands were tested on macOS. They are written so that they should also work on Linux and Windows; on Windows,
if `python3` is not found, run the lint as `python tools/latex_lint.py` (or `py tools/latex_lint.py`) instead of
`npm run lint`.

## Install and build

```sh
npm ci
npm run build
```

`npm ci` installs the exact versions listed in `package-lock.json` into `node_modules/`. `npm run build` reads
`site.json` and everything under `content/`, and writes the website to `dist/` (and print versions of each course to
`work/print/`, which the PDF step uses). It prints a line such as `built 10 pages; search entries 68 (25 exercises)`.

**Each build empties `dist/` first, PDFs included.** Run `npm run pdf` again after every build if you want the PDFs.

To stop the build when any formula fails to render, use the strict build:

```sh
npm run build:strict
```

The date shown in the footer is today's date unless you set it:

```sh
npm run build -- --date=2026-12-13
```

## Look at the site on your own computer

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Then open <http://localhost:8000/> in a browser, and press Ctrl+C in the terminal when you have finished. Only your
own computer can reach the site this way. If port 8000 is already in use, put another number such as 8001 in the
command and open that port instead. (Opening `dist/index.html` straight from the file system mostly works too, but
search needs a server.)

## How the files fit together

```
site.json              title, wording and the list of courses
content/home.md        text under the course cards on the home page
content/<course>/      one folder per course, named after the course "key"
  index.md             text on the course's own home page (optional)
  a01-sequences.md     topic pages
  angle.svg            pictures used by the pages, in this folder or in folders inside it
  summary.md, checklists.md, mock.md, plan.md   optional special pages ("extras")
assets/                stylesheet, script and icons, copied into dist/assets/
locales/               the words of the buttons, labels and PDFs, one file per language
examples/zh/           a small example in Chinese, with its own site.json and content/
tools/                 the build, PDF and check scripts
test/                  tests of the tools (npm test)
```

### site.json

| Key | What it does |
|---|---|
| `lang` | Language of the buttons, labels and PDFs: `en` (also if you leave it out) or `zh-Hans`. See [Other languages](#other-languages). |
| `title`, `tagline` | Heading and sub-heading of the home page. |
| `disclaimer` | Shown after "Unofficial." in every footer and on each PDF cover. |
| `eyebrow` | Small line above the home page heading and on PDF covers (optional). |
| `shortTitle` | Ends each page title in the browser tab (falls back to `title`). |
| `brandMark`, `brandText` | The small badge and the words at the top left of every page. |
| `footerMeta` | Text before "updated (date)" in the footer (optional). |
| `pdfFooter` | Text at the bottom of every PDF page, after the course name. |
| `coverLede` | One sentence under the course name on the PDF cover (optional). |
| `storagePrefix` | Name under which ticks and progress are kept in the reader's browser. Give each site its own. |
| `url` | Address of the online site (optional). It is printed on the PDF covers, and links between pages in the PDFs point there. |
| `cname` | A custom domain: if set, the build writes `dist/CNAME` for GitHub Pages (optional). |
| `courses` | A list of courses, each with the keys below. |

Each course has `key` (also the folder name under `content/` and the address `/key/`), `name`, `navName` (shorter,
for the top bar), `unit` (small line on the home page card and above the course heading), `lede` (one or two
sentences), `theme` (`teal` or `rust`; anything else gives the default navy), `pdf` (file name of the PDF) and
`extras` (which special pages to list, in order, from `summary`, `checklists`, `mock`, `plan`).

## Add a page

1. Save a new file `content/<course key>/<slug>.md`, for example `content/vectors/v02-lines.md`, starting with front
   matter as shown below. Copying an example page and changing it is the quickest way.
2. Run `npm run build`. A new topic page is picked up on its own: it appears in the menu, on the course page and map,
   in the previous and next links, in search and in the PDF.

A **special page** (`summary`, `checklists`, `mock` or `plan`) also needs its slug in the course's `extras` list in
`site.json`. A **new course** needs an entry in `courses` in `site.json` and a folder of the same name under
`content/`.

## Writing a page

Each page is a Markdown file that starts with front matter between two `---` lines:

```yaml
---
title: Sequences and their limits
short: Sequences
slug: a01-sequences
week: 1
status: tutorial
lecture: "Lecture notes: Chapter 1"
prereqs: []
summary: What it means for a sequence to converge, and how to prove it.
verified: true
---
```

Every `.md` file needs front matter, `home.md` and `index.md` included; for those two, three lines are enough:
`---`, `title: Home` (or the course name) and `---`. The folder a page is in decides its course.

| Key | Meaning |
|---|---|
| `title` | Page heading. May contain inline maths. |
| `short` | Shorter name for menus, links and the course map. |
| `slug` | The page's address: `/<course key>/<slug>/`. For topic pages use lowercase letters, two digits and words, such as `a01-sequences`. |
| `week` | Order of topic pages, shown as "Week 1" and used by the course map and the summary. |
| `status` | Badge on topic pages. Leave it out or use `tutorial` for "From the tutorial"; `self-study` gives "From the self-study pack"; adding `+supplement` (`tutorial+supplement`, `self-study+supplement`) adds a second badge, "+ revision supplement"; any other value, such as `revision`, shows "Written for revision". The wording is in `locales/en.json`. |
| `lecture` | Shown as "In the lectures" (the words "Lecture notes:" are dropped). |
| `prereqs` | Slugs of the topics this one builds on. They are listed as "Builds on" and drawn as arrows on the course map. |
| `summary` | One-sentence description under the heading and on the course page. |
| `verified` | Leave out or set to `false` to show a note that the solutions are still being checked. |
| `kind` | `extra` for the special pages below; topic pages leave it out. |
| `draft` | `true` leaves the page out of the build. |

The rest of the file is ordinary Markdown: `##` headings make the "On this page" list, `###` headings make
sub-sections, and lists, **bold**, *italics*, tables and code work as usual. Look at the files under `content/` for
complete examples.

Every `##` and `###` heading has an address made from its words, such as `#worked-examples`, that you can link to. If a
heading has Latin letters or digits, only those are used; a heading written entirely in another script, such as
`## 极限`, keeps its own characters (`#极限`).

### Blocks

A block starts with a line `::: type Optional title` and ends with a line containing only `:::`. The type is one
lowercase word, letters only. Inside a block you can add hidden parts that the reader opens: a line `--- hint` (or
`--- hints`), `--- answer` or `--- solution` starts a new part. Blocks cannot be put inside other blocks.

| Block | Label shown | How it looks |
|---|---|---|
| `::: definition Title` | Definition | Card with a bar in the course colour down the left. |
| `::: theorem Title` | Theorem | Tinted card with a bar in the course colour down the left. |
| `::: intuition` | Intuition | Dashed box tucked under the block above it, grey label. |
| `::: note` | Note | Plain card, grey label. |
| `::: aside Title` | Aside | Plain card, grey label (for extra reading). |
| `::: example Title` | Worked example | Card with a bar in the course colour along the top. |
| `::: mistake Title` | Common mistake | Card with a red bar down the left, red label. |
| `::: warning Title` | Watch out | Plain card, red label. |
| `::: recall Title` | Recall | Purple label. Put a numbered list of questions in the block and a numbered list of answers under `--- answer`; on the summary page they become flashcards. |
| `::: checklist Title` | Checklist | Card with a green bar down the left. On the checklists page every bullet gets a tick box. |
| `::: exercise tier ID Title` | the tier | Question card with the tier, the ID and the title, and **Flag** and **Done** buttons. Parts appear as "Hint", "Answer only" and "Full solution". |

Any other lowercase word after `:::` gives a plain card labelled with that word. A line that starts with `:::` but is
not a block (for example `::: Remark` or `::: key-fact`) shows as plain text, and the build prints a warning with the
file and line. Definitions, theorems, worked examples, mistakes, warnings and checklists that have a title can be
found by the search box. In blocks other than exercises a hidden part is labelled "Hint", "Answer" or "Solution".

### Exercises and tiers

```
::: exercise standard SQ01-S1 A limit from the definition
Prove from the definition that $\dfrac{2n + 1}{n} \to 2$.
--- hint
Simplify the distance to 2 first.
--- answer
$|a_n - 2| = 1/n$.
--- solution
The full argument.
:::
```

The tier is one of `warmup` (Warm-up), `standard` (Standard), `exam` (Exam level), `challenge` (Challenge) and
`selftest` (Self-test). Each tier has its own colour, and readers can filter the questions on a page by tier, by
"To do" and by "Flagged". Headings `### Warm-up`, `### Standard`, `### Exam level` and `### Challenge` are coloured to
match and hide when their questions are filtered out. The ID is written in capital letters, digits and hyphens, and
should be different for every question on the page.

Marks written as `[3 marks]` in a question are added up; `[Total: 10 marks]` overrides the sum.

### Maths

Write inline maths between single dollars, `$a_n \to L$`, and display maths between double dollars:

```
$$
\sum_{n=0}^{\infty} r^n = \frac{1}{1 - r}.
$$
```

The maths is rendered by KaTeX when the site is built, so pages need no script to show it. Inline maths has to start
and end on the same line. A `|` inside a formula is fine in a table.

To put display maths inside a list item, indent it as far as the text of the item; without the indent it ends the
list:

```
1. Complete the square:
   $$
   x^2 + 2x = (x + 1)^2 - 1.
   $$
2. Solve for $x$.
```

Write `\$` for a dollar sign: "$5 and $10" would be read as a formula, and `npm run build:strict` prints a hint where
that seems to have happened. In code, write dollars as they are, without a backslash: nothing between backticks or in a
code block is read as maths.

These shortcuts are defined: `\R`, `\Z`, `\Q`, `\C`, `\N`, `\F` (blackboard bold), `\tr`, `\lcm`, `\im`,
`\rank`, `\nullity`, `\Span` (operator names) and `\cA`, `\cB`, `\cC`, `\cE`, `\cP` (calligraphic letters). Question
parts written on their own lines as `(a)`, `(b)`, `(i)`, `(ii)` stay on separate lines.

### Code

Put `` `code` `` between backticks, and longer pieces between two lines of three backticks. One limit: a line that
starts with `:::`, and inside a block a line such as `--- hint`, keeps its special meaning even in a code block. Put a
space in front of it to show it as it is.

### Pictures

Save the picture next to the page, in `content/<course key>/` or a folder inside it, and give its address starting from
the `.md` file:

```
![A right-angled triangle](triangle.png)
![A right-angled triangle](figures/triangle one.png)
```

The words in square brackets describe the picture for readers who cannot see it. The build copies every picture that a
page uses into `dist/`, and it appears on the website and in the PDF. Files may be png, jpg, gif, svg, webp or avif, and
their names may contain spaces, accents and Chinese characters. (If you add a title,
write an address with spaces between `<` and `>`.) On `home.md`, start the address with the course key:
`![...](vectors/angle.svg)`. Pictures on the web can be used by their full address, but the PDF then needs a connection
when it is made. If a picture is not there, the build names the file and the line; `npm run build:strict` stops with an
error. An svg file can contain scripts, which run if somebody opens its address directly, so look at svg files that
other people send you.

### Links between pages

- An ordinary Markdown link with a relative address: `[the series page](../a02-series/)` within a course, or
  `[vectors](../../vectors/v01-vectors/)` to another course.
- A topic slug in backticks, such as `` `a02-series` ``, becomes a link to that page labelled with its short title.
- On the summary page, a heading `## Week 2 — Infinite series` links to the week 2 topic page.

In the PDFs, links to other pages point to the online site if `url` (or `cname`) is set in `site.json`; otherwise
they become plain text.

### Other things the pages do

- Near the top of a topic page, a paragraph containing "should be able to" followed by a bullet list turns the
  list into tick boxes.
- Each course page draws a map of its topics from the `prereqs` keys.
- Special pages, listed in `extras` in `site.json`, each with `kind: extra` and the slug below:
  - `summary`: "Show all recall answers" and a flashcard drill built from the `recall` blocks.
  - `checklists`: tick boxes on every checklist bullet.
  - `mock`: a timer with an exam mode that hides hints and solutions, and a scorecard. Give questions IDs ending
    in `-A1`, `-A2`, … or `-B1`, … with marks, under headings `## Set A` and `## Set B`. The timer adds up the marks
    of each set and allows about 1.5 minutes a mark for the larger set, rounded up to 5 minutes; it also offers
    two-thirds and four-thirds of that time. The rate is `MIN_PER_MARK` in section 9 of `assets/site.js`.
  - `plan`: every row of the table gets a tick box. The course page has a button to the plan only if this page
    exists.
- All ticks and progress stay in the reader's browser; the footer has buttons to export and import them as a file.
- Every page asks search engines not to index it (a `robots` meta tag and `robots.txt`). Change this in
  `tools/build.mjs` if you want your notes to be found by search engines.

## Other languages

### A site in Chinese

Put `"lang": "zh-Hans"` in `site.json`, write the notes in Chinese and build as usual. A small example is in
`examples/zh/`; this builds it, and writes the result to `examples/zh/dist/`:

```sh
npm run build -- --site=examples/zh
npm run pdf -- --site=examples/zh
npm run qa -- --site=examples/zh
```

`--site=FOLDER` works for any folder with a `site.json` and a `content/` folder in it, so several sites can share one copy
of the kit. `--out=FOLDER` puts `dist/` and `work/` somewhere else. In such folders the build leaves a small file,
`.revision-notes-kit`, in `dist/` and `work/print/`; if it finds files there without it, it stops and leaves them alone.

The kit recognises a few things by their words. On a Chinese site these work in Chinese, and the English words still
work too:

| English | 中文 |
|---|---|
| `### Warm-up`, `### Standard`, `### Exam level`, `### Challenge` | `### 热身`, `### 常规` (or `标准`, `基础题`), `### 考试难度`, `### 挑战` (or `提高题`) |
| `[3 marks]` | `[3 分]`, `（3 分）`, `【3 分】` |
| `[Total: 10 marks]` | `[共 10 分]`, `（满分 10 分）`, `（本小题满分 10 分）`, `（总分：10 分）`, `（每小题 5 分，共 10 分）` |
| `## Set A`, `## Set B` | `## A 卷`, `## B 卷` (or `A 组`, `A 套`, `试卷 A`) |
| `## Week 2 — Infinite series` | `## 第 2 周 — 无穷级数`, `## 第二周：无穷级数` |
| a paragraph with "should be able to" above a list | a paragraph with 应该能, 应该会, 应该可以, 能够： or 学习目标： above a list |
| `lecture: "Lecture notes: Chapter 1"` | `lecture: "讲义：第 1 章"` |

The words after `:::` (`::: definition`, `::: exercise warmup`), `--- hint` and the keys of the front matter
stay in English. Question numbers are still written in Latin letters and digits, such as `CD01-W1`.

A site that is not in English also treats Chinese text as Chinese: a line break inside a sentence does not leave a gap,
`**定义：**设` is bold, question parts can be written `（1）`, `(1)` or `①`, one character is enough to search, and 极限定义
finds 极限的定义. (To mark an equation with a star, write `（\*）`: two stars in one paragraph make the text between them
italic.) The pages and PDFs use the Chinese fonts of the computer that shows or prints them; on Linux, install
one first (for example the package `fonts-noto-cjk`), or the PDFs will show empty boxes.

### Add a language

1. Copy `locales/en.json` to a new file named after the language, such as `locales/fr.json`.
2. Translate the texts on the right of each colon. Keep the parts in braces, such as `{n}`: the kit fills them in.
   - `meta`: the name of the language, and the tag that goes into the pages (`fr`).
   - `recognise`: what the kit looks for in the notes, as in the table above. Each entry is a list, so you can give several
     ways of writing the same thing. Round, square and full-width brackets count as the same, so one of them is enough.
   - Texts with a number can have several forms: `{"one": "{n} exercice", "other": "{n} exercices"}`. The names of the
     forms are those of [Unicode](https://cldr.unicode.org/index/cldr-spec/plural-rules); Chinese only needs `other`.
3. Put `"lang": "fr"` in `site.json` and build. If a text is missing, or a part in braces is lost, the build stops and
   names it.

Languages written from right to left are not catered for.

## PDFs

```sh
npm run pdf
```

Run the build first: `tools/pdf.mjs` prints `work/print/<course key>.html` to `dist/pdf/<pdf name from site.json>`
on A4 with page numbers, and prints one line per PDF, such as
`dist/pdf/vectors.pdf: 281636 bytes; all equations fit; recall answers shown 0/0` (add `-- --verbose` for more
detail). It needs Chrome or Chromium. It looks in the usual places on macOS, Linux and Windows; if your browser is
somewhere else, give its path. On macOS or Linux:

```sh
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run pdf
```

In Windows PowerShell:

```powershell
$env:CHROME_PATH = "C:\path\to\chrome.exe"; npm run pdf
```

Wide equations and tables are scaled down to fit the page. The step fails if a display equation is still too wide or
if a recall answer would be missing from the print.

## Checks

Run them in this order, because each build empties `dist/`:

```sh
npm run build:strict
npm run lint
npm run pdf
npm run qa
```

| Command | What it checks |
|---|---|
| `npm run build:strict` | Builds the site, but stops with an error if any formula fails to render or a picture is missing, and gives a hint where a price such as "$5 and $10" was read as a formula. |
| `npm run lint` | Looks for maths where a command seems to have lost its backslash, such as `xinmathbb R`, in every `.md` file under `content/`. Code is left out. |
| `npm run pdf` | Makes the PDFs (see above), and fails if an equation is still too wide, a recall answer is hidden or a picture did not load. |
| `npm run qa` | Opens every page of `dist/` at phone width (390 px) and desktop width (1280 px) and reports pages that fail to load, script errors, formulas that failed, pages wider than the screen and broken internal links. The full report is written to `work/qa/qa-report.json`. Run it after `npm run pdf`, otherwise the PDF links count as broken. |
| `npm run overflow -- analysis/a01-sequences` | Lists anything on the given pages that sticks out of a phone-width screen, or prints "nothing sticks out". A page name is the course key and the slug, as in the address; `/` is the home page. The `--` passes the page names on to the script. |

`npm test` checks the tools themselves; run it if you change anything in `tools/`, `assets/` or `locales/`. Part of it opens a
Chinese site in Chrome or Chromium, and is skipped if there is none. On GitHub, the workflow in
`.github/workflows/ci.yml` runs the tests, the strict build and the lint on Linux, macOS and Windows for every push to
`main` and every pull request.

Each check prints what it found and ends with an error (a non-zero exit code) if it found anything, so you can use them
in scripts.

`npm run qa` can also save screenshots, or check a site that is already being served:

```sh
node tools/qa.mjs --shots "/,analysis/a01-sequences"
node tools/qa.mjs --base http://localhost:8000/
```

Screenshots go to `work/qa/`.

## Putting the site online with GitHub Pages

Everything in `dist/` is static, so any web host will do. On GitHub, one simple way, with your copy of this
repository on GitHub:

1. Build the site and the PDFs (`npm run build`, then `npm run pdf`).
2. Copy the contents of `dist/` into a folder called `docs/` at the top of the repository, replacing what was there.
   On macOS or Linux:

   ```sh
   rm -rf docs && cp -R dist docs
   ```

   On Windows, delete the old `docs` folder and copy `dist` as `docs` in File Explorer.
3. Commit and push `docs/`.
4. On GitHub, open the repository's **Settings → Pages**, choose "Deploy from a branch", then the branch `main` and
   the folder `/docs`, and save.

After a minute or two the site is at `https://<your user name>.github.io/<repository name>/`. All links in the site
are relative, so they work at that address. GitHub's own guide is at
<https://docs.github.com/en/pages/quickstart>. The build writes the `.nojekyll` file that GitHub Pages needs to serve
every file as it is. If you use your own domain, put it in `cname` in `site.json` so that the build writes the `CNAME`
file; put the full address in `url` if you want it printed on the PDF covers and used for links in the PDFs.

## Words used here

| Word | Meaning |
|---|---|
| Markdown | Plain text with a few marks for layout: `#` starts a heading, `**bold**` is bold, `-` starts a list item. A short guide: <https://commonmark.org/help/>. |
| LaTeX, KaTeX | LaTeX is the usual way to type maths, such as `\frac{1}{n}`; KaTeX is the program that turns it into maths on a web page. |
| Front matter | The few lines of settings between `---` lines at the top of a page. They are written in YAML, a simple `key: value` format. |
| Slug | The part of a page's address that names it, such as `a01-sequences`. |
| Static website | A set of files that a browser shows as they are; no program has to run on the server. |
| Lint | An automatic check for likely mistakes. |
| Repository | A project folder kept on GitHub, with its history. A branch is one line of that history; `main` is the usual one. |
| Custom domain, CNAME | Your own web address in place of `github.io`; the `CNAME` file tells GitHub Pages which address to use. |
| `.nojekyll` | An empty file that tells GitHub Pages to publish the files as they are, without processing them. |

## Licence

MIT; see [LICENSE](LICENSE). The example pages under `content/` and `examples/`, and the example `site.json` files, are covered by the same
licence. The packages installed by `npm ci` (KaTeX, markdown-it, js-yaml and Playwright) come with their own
licences; the KaTeX stylesheet and fonts copied into `dist/` are under KaTeX's MIT licence.

## Author

Xiaoxiao Zhouyi · [zhouyixiaoxiao.com](https://zhouyixiaoxiao.com/) ([中文](https://zhouyixiaoxiao.com/zh/)) · [LinkedIn](https://www.linkedin.com/in/zhouyixiaoxiao/) · [GitHub](https://github.com/zhouyi-xiaoxiao) · [X (@xiaoxiaozhouyi)](https://x.com/xiaoxiaozhouyi) · [Live revision site](https://tutorials.zhouyixiaoxiao.com/)



## Frequently asked questions

### What does the kit build?
It converts Markdown notes with LaTeX maths into a static website in `dist/` and one printable A4 PDF per course.

### What content does the example include?
The repository includes a short bundled example with two courses and three topic pages; [tutorials.zhouyixiaoxiao.com](https://tutorials.zhouyixiaoxiao.com/) is a live site built with these tools.

### Which commands are the supported build path?
Run `npm ci` followed by `npm run build`; use `npm run build:strict` to stop on formulas that fail and pictures that are missing, and `npm run lint` for the LaTeX lint check.

### Where do authors add material?
Add Markdown pages under `content/<course key>/`, update `site.json` for new courses or special pages, and rebuild with `npm run build`.

## Related repositories & author

- [Tutorials website](https://github.com/zhouyi-xiaoxiao/tutorials.zhouyixiaoxiao.com), a live site built with these tools
- [Tutorials live site](https://tutorials.zhouyixiaoxiao.com/)
- [Weekly session materials](https://github.com/zhouyi-xiaoxiao/tutorial-week5-20261023)
- [PDF to Markdown](https://github.com/zhouyi-xiaoxiao/pdf-to-markdown), a related notes workflow
- [Zhouyi Xiaoxiao](https://zhouyixiaoxiao.com/)
