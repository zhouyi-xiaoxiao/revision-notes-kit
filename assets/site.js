// Revision notes — search, progress, theme, exam timer, flashcards, reveal helpers.
// Zero tracking; all progress stays strictly inside this browser's localStorage.
(function () {
  const root = document.body.dataset.root || './';
  // Prefix for this site's keys in localStorage (set from site.json "storagePrefix")
  const PREFIX = (document.body.dataset.store || 'notes') + ':';
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(PREFIX + k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(PREFIX + k); } catch (e) {} }
  };
  const escH = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const normSearch = s => String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2010-\u2015\u2212\u2043]/g, '-')
    .toLowerCase();

  // ---------- 0. Words ----------
  // The English texts (the same as "script" and "tiers" in locales/en.json). A site in another language has its own
  // in the page, in #site-words, together with the words to look for in the notes; nothing extra is loaded.
  const TEXT = {
    lightMode: 'Switch to light mode',
    darkMode: 'Switch to dark mode',
    examModeFirst: 'Turn off Exam mode to reveal hints, answers or solutions.',
    hideHints: 'Hide all hints',
    hideAnswers: 'Hide all answers',
    hideSolutions: 'Hide all solutions',
    hideRecall: 'Hide all recall answers',
    noExercises: 'No exercises match this filter.',
    showAll: 'Show all',
    all: 'All',
    todo: 'To do',
    flagged: 'Flagged',
    flag: 'Flag',
    flagAdd: 'Flag for retry',
    flagRemove: 'Remove retry flag',
    done: 'Done',
    doneCount: '{n}/{total} done',
    flaggedCount: '⚑ {n} flagged',
    goalsTicked: '{n}/{total} ticked',
    listTicked: '{n}/{total} checked',
    daysDone: '{n}/{total} days done',
    markDay: 'Mark Day {day} done',
    listSeparator: ', ',
    shortMinutes: '{m}m',
    shortHours: '{h}h',
    shortHoursMinutes: '{h}h {m}m',
    longMinutes: '{n} minutes',
    longHours: {one: '{n} hour', other: '{n} hours'},
    longHoursMinutes: '{hours} {minutes}',
    setMarks: 'Set {set}: {n} marks',
    timerNote: 'Timer · about {rate} minutes a mark gives {time}. Enter your own marks in each question header.',
    timerNoteSets: 'Timer · {sets}; about {rate} minutes a mark gives {time}. Enter your own marks in each question header.',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    timerPresets: 'Timer preset',
    examMode: 'Exam mode (hide solutions)',
    examModeOn: 'Exam mode active — hints, answers & solutions hidden.',
    timeUp: 'Time is up! Switch off Exam mode to mark your script.',
    selfMark: 'Self-mark for {id} out of {max}',
    setScore: 'Set {set} score: {sum} / {max} ({pct}% · {n}/{total} marked)',
    setTotal: 'Set {set} · {max} marks total',
    scorecard: 'Set {set} self-marking scorecard',
    scorecardFoot: '{n} of {total} questions marked (saved in this browser)',
    clearSet: 'Clear Set {set} scores',
    recall: 'Recall',
    flashcards: 'Practise flashcards ({n})',
    cardsTitle: 'Quick recall flashcards',
    cardsFilter: 'Filter flashcards by week',
    cardsAllWeeks: 'All weeks ({n})',
    cardsShuffle: 'Shuffle',
    cardsClose: 'Close flashcards',
    cardsFlip: 'Flip flashcard',
    cardsKeys: 'Shortcuts: Space to flip · G = Got it · A = Again · → next · Esc to close',
    cardsTally: '{got} got it · {again} again',
    cardsLeft: '{n} left of {total}',
    cardsDone: 'Done ({n} cards)',
    cardsComplete: 'Session complete',
    cardsAllGood: 'You worked through all {n} recall cards without missing one.',
    cardsSomeAgain: 'You worked through all {n} recall cards ({missed} marked “Again” along the way).',
    cardsReview: 'Review missed',
    cardsRestart: 'Restart shuffled',
    close: 'Close',
    answer: 'Answer',
    cardsPrompt: 'Tap card or press Space to reveal answer',
    cardsAgain: 'Again (re-queue)',
    cardsGot: 'Got it ✓',
    cardsReveal: 'Reveal answer',
    cardsSkip: 'Skip →',
    pageDone: '{n} of {total} done',
    unitDone: '{n} / {total} done ({pct}%)',
    courseDone: '{count} exercises done ({pct}%)',
    exported: {one: 'Exported {n} saved item.', other: 'Exported {n} saved items.'},
    exportedEmpty: 'Exported empty backup.',
    exportFailed: 'Could not export progress.',
    importTooLarge: 'Backup file too large.',
    importInvalid: 'Invalid backup file.',
    importTooMany: 'Backup file has too many keys.',
    imported: {one: 'Imported {n} item — reloading…', other: 'Imported {n} items — reloading…'},
    importUnreadable: 'Could not read JSON backup.',
    noMatches: 'No matches. Try a shorter word, e.g. “kernel”, “coset”, or “LA10-E1”.',
    searchFailed: 'Search index could not be loaded (check connection or try reloading).',
    'tiers.warmup': 'Warm-up',
    'tiers.standard': 'Standard',
    'tiers.exam': 'Exam level',
    'tiers.challenge': 'Challenge',
    'tiers.selftest': 'Self-test'
  };
  let words = null;
  try { words = JSON.parse(document.getElementById('site-words').textContent); } catch (e) { /* an English site */ }
  const plural = new Intl.PluralRules(words ? words.lang : 'en');
  const pick = (key, n) => {
    const v = (words && words.text[key]) || TEXT[key];
    return typeof v === 'string' ? v : v[plural.select(n)] || v.other;
  };
  const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  const t = (key, vars = {}) => fill(pick(key, vars.n), vars);
  // The same for innerHTML; what is put in for {name} must already be HTML
  const tHtml = (key, vars = {}) => fill(escH(pick(key, vars.n)), vars);
  const GOALS = new RegExp(words ? words.goals : 'should be able to', 'i');
  const WEEK = new RegExp(words ? words.week : '^Week\\s+\\d+', 'i');

  // ---------- 1. Sticky header height -> --top-h ----------
  const topbar = document.getElementById('topbar');
  function syncTopH() {
    if (!topbar) return;
    const h = Math.ceil(topbar.getBoundingClientRect().height);
    if (h > 20) document.documentElement.style.setProperty('--top-h', h + 'px');
  }
  syncTopH();
  window.addEventListener('resize', syncTopH, {passive: true});
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTopH);
  if (typeof ResizeObserver !== 'undefined' && topbar) {
    new ResizeObserver(syncTopH).observe(topbar);
  }

  // ---------- 2. Warm dark mode toggle ----------
  const themeBtn = document.getElementById('theme-toggle');
  const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function effectiveTheme() {
    const dt = document.documentElement.dataset.theme;
    if (dt === 'dark' || dt === 'light') return dt;
    return darkMQ && darkMQ.matches ? 'dark' : 'light';
  }
  function syncThemeBtn() {
    if (!themeBtn) return;
    const isDark = effectiveTheme() === 'dark';
    themeBtn.setAttribute('aria-pressed', String(isDark));
    themeBtn.setAttribute('aria-label', isDark ? t('lightMode') : t('darkMode'));
    themeBtn.title = isDark ? t('lightMode') : t('darkMode');
  }
  if (themeBtn) {
    syncThemeBtn();
    themeBtn.addEventListener('click', () => {
      const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(PREFIX + 'theme', next); } catch (e) {}
      syncThemeBtn();
    });
    if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', syncThemeBtn);
  }

  // ---------- 3. Accessible mobile navigation drawer ----------
  const menu = document.getElementById('menu');
  const side = document.getElementById('side');
  const backdrop = document.getElementById('side-backdrop');
  function setDrawer(open, restoreFocus) {
    if (!menu || !side) return;
    syncTopH();
    side.classList.toggle('open', open);
    if (backdrop) backdrop.hidden = !open;
    document.body.classList.toggle('drawer-open', open);
    menu.setAttribute('aria-expanded', String(open));
    if (!open && restoreFocus) menu.focus();
  }
  if (menu && side) {
    menu.addEventListener('click', () => setDrawer(!side.classList.contains('open'), false));
    if (backdrop) backdrop.addEventListener('click', () => setDrawer(false, true));
    side.addEventListener('click', e => { if (e.target.closest('a') && side.classList.contains('open')) setDrawer(false, false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && side.classList.contains('open')) {
        e.preventDefault();
        setDrawer(false, true);
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && side.classList.contains('open')) setDrawer(false, false);
    }, {passive: true});
  }

  // ---------- 4. Scoped, rAF-batched fitMath + scroll affordance ----------
  const scrollBound = new WeakSet();
  function updateScrollEnd(el, host) {
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 6;
    if (atEnd) host.dataset.scrollEnd = '1';
    else delete host.dataset.scrollEnd;
  }
  function fitMath(scope) {
    const base = scope && scope.querySelectorAll ? scope : document;
    const vw = document.documentElement.clientWidth;
    // Inline formulas wider than their enclosing block scroll in-place
    base.querySelectorAll('.content .katex, .reveal-body .katex').forEach(k => {
      if (k.closest('.katex-display') || k.closest('details:not([open])') || k.closest('.is-hidden')) return;
      k.classList.remove('wide');
      const box = k.closest('p,li,td,th,dd,div,blockquote') || k.parentElement;
      if (!box) return;
      const bw = box.clientWidth;
      if (!bw) return;
      const r = k.getBoundingClientRect();
      if (r.width > bw + 1 || r.right > vw + 1) k.classList.add('wide');
    });
    // Tag overflowing display equations with subtle scroll hint
    base.querySelectorAll('.katex-display').forEach(el => {
      if (el.closest('details:not([open])') || el.closest('.is-hidden')) return;
      const host = el.parentElement && el.parentElement.classList.contains('mathblock') ? el.parentElement : el;
      const overflows = el.scrollWidth > el.clientWidth + 2;
      if (overflows) {
        host.dataset.scroll = '1';
        updateScrollEnd(el, host);
        if (!scrollBound.has(el)) {
          scrollBound.add(el);
          el.addEventListener('scroll', () => updateScrollEnd(el, host), {passive: true});
        }
      } else {
        delete host.dataset.scroll;
        delete host.dataset.scrollEnd;
      }
    });
  }
  let fitRaf = 0;
  let pendingRoots = new Set();
  let bulkToggling = false;
  function scheduleFit(target) {
    pendingRoots.add(target || document);
    if (fitRaf) return;
    fitRaf = requestAnimationFrame(() => {
      fitRaf = 0;
      const roots = pendingRoots;
      pendingRoots = new Set();
      if (roots.has(document) || roots.size > 4) fitMath(document);
      else roots.forEach(r => fitMath(r));
    });
  }
  scheduleFit(document);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => scheduleFit(document));
  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => scheduleFit(document), 150); }, {passive: true});
  document.addEventListener('toggle', e => {
    if (!bulkToggling && e.target && e.target.open) scheduleFit(e.target);
  }, true);

  // ---------- 5. Print helpers ----------
  const openAllDetails = () => {
    bulkToggling = true;
    document.querySelectorAll('details').forEach(d => { if (!d.open) { d.dataset.wasClosed = '1'; d.open = true; } });
    bulkToggling = false;
  };
  const restoreDetails = () => {
    bulkToggling = true;
    document.querySelectorAll('details[data-was-closed]').forEach(d => { d.open = false; delete d.dataset.wasClosed; });
    bulkToggling = false;
    scheduleFit(document);
  };
  window.addEventListener('beforeprint', openAllDetails);
  window.addEventListener('afterprint', restoreDetails);
  document.querySelectorAll('[data-print]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); window.print(); }));

  // ---------- 6. Show/hide all hints, answers, solutions (single rAF batch) ----------
  const showLabels = new Map();
  document.querySelectorAll('[data-toggle-all]').forEach(b => {
    const kind = b.dataset.toggleAll;
    const label = b.textContent;
    showLabels.set(b, label);
    const recall = b.parentElement.querySelector('#start-flashcards');
    const hideLabel = t(recall ? 'hideRecall' : {hint: 'hideHints', answer: 'hideAnswers', solution: 'hideSolutions'}[kind]);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      if (document.body.classList.contains('exam-mode')) {
        const notice = document.querySelector('[data-exam-banner]');
        if (notice) { notice.hidden = false; notice.textContent = t('examModeFirst'); }
        return;
      }
      const ds = document.querySelectorAll('details.reveal.' + kind);
      const open = !b.classList.contains('on');
      bulkToggling = true;
      ds.forEach(d => { d.open = open; });
      bulkToggling = false;
      b.classList.toggle('on', open);
      b.setAttribute('aria-pressed', String(open));
      b.textContent = open ? hideLabel : label;
      if (open) scheduleFit(document);
    });
  });

  // ---------- 7. Exercise 3-state progress (validated) + filter chips ----------
  const pageEl = document.querySelector('[data-page]');
  let resetFilterFn = null;

  if (pageEl) {
    const pageKey = pageEl.dataset.page;
    const pageKind = pageEl.dataset.kind || 'topic';
    const courseKey = pageEl.dataset.course || '';
    const exs = [...pageEl.querySelectorAll('.exercise')];

    if (exs.length) {
      const validIds = new Set(exs.map(e => e.id).filter(Boolean));
      const cleanSet = raw => new Set((Array.isArray(raw) ? raw : []).filter(id => validIds.has(id)));
      const doneKey = 'done:' + pageKey;
      const flagKey = 'flag:' + pageKey;
      const done = cleanSet(store.get(doneKey));
      const flagged = cleanSet(store.get(flagKey));
      // Immediately prune any stale IDs from localStorage
      const rawDone = store.get(doneKey);
      if (Array.isArray(rawDone) && rawDone.length !== done.size) store.set(doneKey, [...done]);
      const rawFlag = store.get(flagKey);
      if (Array.isArray(rawFlag) && rawFlag.length !== flagged.size) store.set(flagKey, [...flagged]);

      const prog = pageEl.querySelector('[data-progress]');
      const flagProg = pageEl.querySelector('[data-flag-progress]');
      const filterBar = pageEl.querySelector('[data-ex-filters]');
      const tierHeads = [...pageEl.querySelectorAll('[data-tier-head]')];
      let activeStatus = 'all'; // 'all' | 'todo' | 'flagged'
      let activeTier = 'all';   // 'all' | tier

      let emptyMsg = null;
      const ensureEmptyMsg = () => {
        if (emptyMsg) return emptyMsg;
        emptyMsg = document.createElement('p');
        emptyMsg.className = 'filter-empty';
        emptyMsg.hidden = true;
        emptyMsg.innerHTML = `${tHtml('noExercises')} <button type="button">${tHtml('showAll')}</button>`;
        emptyMsg.querySelector('button').addEventListener('click', () => { if (resetFilterFn) resetFilterFn(); });
        const content = pageEl.querySelector('.content');
        const firstEx = exs[0];
        if (firstEx && firstEx.parentElement) firstEx.parentElement.insertBefore(emptyMsg, firstEx);
        else if (content) content.appendChild(emptyMsg);
        return emptyMsg;
      };

      const applyFilters = () => {
        let visible = 0;
        const visByTier = {};
        exs.forEach(ex => {
          const isD = done.has(ex.id), isF = flagged.has(ex.id);
          const tier = ex.dataset.tier || '';
          const okStatus = activeStatus === 'all' || (activeStatus === 'todo' && !isD) || (activeStatus === 'flagged' && isF);
          const okTier = activeTier === 'all' || tier === activeTier;
          const show = okStatus && okTier;
          ex.classList.toggle('is-hidden', !show);
          if (show) { visible++; visByTier[tier] = (visByTier[tier] || 0) + 1; }
        });
        tierHeads.forEach(h => {
          h.classList.toggle('is-hidden', !visByTier[h.dataset.tierHead]);
        });
        if (activeStatus !== 'all' || activeTier !== 'all') {
          ensureEmptyMsg().hidden = visible > 0;
        } else if (emptyMsg) {
          emptyMsg.hidden = true;
        }
        updateFilterChips();
      };

      resetFilterFn = () => { activeStatus = 'all'; activeTier = 'all'; applyFilters(); };

      const presentTiers = ['warmup', 'standard', 'exam', 'challenge', 'selftest'].filter(t => exs.some(e => e.dataset.tier === t));
      const updateFilterChips = () => {
        if (!filterBar) return;
        const nTodo = exs.length - done.size;
        const statusBtns = [
          ['all', tHtml('all'), exs.length],
          ['todo', tHtml('todo'), nTodo],
          ['flagged', tHtml('flagged'), flagged.size]
        ];
        const parts = statusBtns.map(([k, lbl, cnt]) =>
          `<button type="button" data-fs="${k}" class="${activeStatus === k ? 'on' : ''}" aria-pressed="${activeStatus === k}">${lbl} <span class="fc">${cnt}</span></button>`
        );
        if (presentTiers.length > 1) {
          parts.push('<span class="f-sep" aria-hidden="true"></span>');
          presentTiers.forEach(tier => {
            const cnt = exs.filter(e => e.dataset.tier === tier).length;
            const on = activeTier === tier;
            parts.push(`<button type="button" data-ft="${tier}" class="${on ? 'on' : ''}" aria-pressed="${on}">${tHtml('tiers.' + tier)} <span class="fc">${cnt}</span></button>`);
          });
        }
        filterBar.innerHTML = parts.join('');
        filterBar.hidden = false;
      };
      if (filterBar) {
        filterBar.addEventListener('click', e => {
          const btn = e.target.closest('button');
          if (!btn) return;
          if (btn.dataset.fs) {
            activeStatus = btn.dataset.fs;
            if (activeStatus === 'all') activeTier = 'all';
          } else if (btn.dataset.ft) {
            activeTier = activeTier === btn.dataset.ft ? 'all' : btn.dataset.ft;
          }
          applyFilters();
          scheduleFit(document);
        });
      }

      const updProg = () => {
        if (prog) prog.textContent = done.size ? t('doneCount', {n: done.size, total: exs.length}) : '';
        if (flagProg) flagProg.textContent = flagged.size ? t('flaggedCount', {n: flagged.size}) : '';
        store.set(doneKey, [...done]);
        store.set(flagKey, [...flagged]);
        updateFilterChips();
      };

      exs.forEach(ex => {
        const id = ex.id;
        const h = ex.querySelector('header');
        if (!h) return;
        const actions = document.createElement('div');
        actions.className = 'ex-actions';

        const flagBtn = document.createElement('button');
        flagBtn.type = 'button';
        flagBtn.className = 'flag-btn';
        const syncFlag = () => {
          const on = flagged.has(id);
          flagBtn.setAttribute('aria-pressed', String(on));
          flagBtn.innerHTML = `<span aria-hidden="true">${on ? '⚑' : '⚐'}</span> ${on ? tHtml('flagged') : tHtml('flag')}`;
          flagBtn.title = on ? t('flagRemove') : t('flagAdd');
          ex.classList.toggle('is-flagged', on);
        };
        syncFlag();
        flagBtn.addEventListener('click', () => {
          flagged.has(id) ? flagged.delete(id) : flagged.add(id);
          syncFlag();
          updProg();
          if (activeStatus === 'flagged') applyFilters();
        });

        const lab = document.createElement('label');
        lab.className = 'done';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = done.has(id);
        lab.append(cb, document.createTextNode(' ' + t('done')));
        ex.classList.toggle('is-done', cb.checked);
        cb.addEventListener('change', () => {
          cb.checked ? done.add(id) : done.delete(id);
          ex.classList.toggle('is-done', cb.checked);
          updProg();
          if (activeStatus === 'todo') applyFilters();
        });

        actions.append(flagBtn, lab);
        h.appendChild(actions);
      });
      updProg();

      // If hash targets an exercise currently filtered out, reveal it
      const ensureHashVisible = () => {
        let hash = location.hash.slice(1);
        if (!hash) return;
        try { hash = decodeURIComponent(hash); } catch (e) { /* not an encoded address: use it as it is */ }
        const target = document.getElementById(hash);
        if (target && target.classList.contains('is-hidden') && resetFilterFn) {
          resetFilterFn();
          target.scrollIntoView();
        }
      };
      window.addEventListener('hashchange', ensureHashVisible);
      ensureHashVisible();
    }

    // ---------- 8a. Interactive "I can …" learning goals on topic pages ----------
    if (pageKind === 'topic') {
      const content = pageEl.querySelector('.content');
      if (content) {
        const ps = [...content.querySelectorAll('p')].slice(0, 8);
        const introP = ps.find(p => GOALS.test(p.textContent || ''));
        const goalUl = introP && introP.nextElementSibling && introP.nextElementSibling.tagName === 'UL' ? introP.nextElementSibling : null;
        if (goalUl) {
          const items = [...goalUl.querySelectorAll(':scope > li')];
          const gKey = 'goals:' + pageKey;
          const checked = new Set((store.get(gKey) || []).filter(i => Number.isInteger(i) && i >= 0 && i < items.length));
          const pill = document.createElement('span');
          pill.className = 'goal-prog';
          const syncGoal = () => {
            pill.textContent = checked.size ? t('goalsTicked', {n: checked.size, total: items.length}) : '';
            pill.hidden = !checked.size;
            store.set(gKey, [...checked]);
          };
          introP.appendChild(pill);
          goalUl.classList.add('is-checkable');
          items.forEach((li, i) => {
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 'goal-box';
            cb.id = `goal-${i}`;
            cb.checked = checked.has(i);
            const wrap = document.createElement('label');
            wrap.className = 'chk-txt';
            wrap.setAttribute('for', cb.id);
            while (li.firstChild) wrap.appendChild(li.firstChild);
            li.append(cb, wrap);
            li.classList.toggle('is-checked', cb.checked);
            cb.addEventListener('change', () => {
              cb.checked ? checked.add(i) : checked.delete(i);
              li.classList.toggle('is-checked', cb.checked);
              syncGoal();
            });
          });
          syncGoal();
        }
      }
    }

    // ---------- 8b. Interactive checklists (/checklists/) ----------
    if (pageKind === 'checklists') {
      const lists = [...pageEl.querySelectorAll('.blk-checklist ul')];
      const allLis = [];
      lists.forEach(ul => {
        ul.classList.add('is-checkable');
        ul.querySelectorAll(':scope > li').forEach(li => allLis.push(li));
      });
      const cKey = 'chk:' + courseKey;
      const checked = new Set((store.get(cKey) || []).filter(i => Number.isInteger(i) && i >= 0 && i < allLis.length));
      const cProg = pageEl.querySelector('[data-chk-progress]');
      const syncChk = () => {
        if (cProg) cProg.textContent = checked.size ? t('listTicked', {n: checked.size, total: allLis.length}) : '';
        store.set(cKey, [...checked]);
      };
      const cbs = [];
      allLis.forEach((li, i) => {
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'chk-box';
        cb.id = `chk-${i}`;
        cb.checked = checked.has(i);
        const wrap = document.createElement('label');
        wrap.className = 'chk-txt';
        wrap.setAttribute('for', cb.id);
        while (li.firstChild) wrap.appendChild(li.firstChild);
        li.append(cb, wrap);
        li.classList.toggle('is-checked', cb.checked);
        cb.addEventListener('change', () => {
          cb.checked ? checked.add(i) : checked.delete(i);
          li.classList.toggle('is-checked', cb.checked);
          syncChk();
        });
        cbs.push({cb, li});
      });
      syncChk();
      const resetBtn = pageEl.querySelector('[data-reset-checklist]');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          checked.clear();
          cbs.forEach(({cb, li}) => { cb.checked = false; li.classList.remove('is-checked'); });
          syncChk();
        });
      }
    }

    // ---------- 8c. Interactive 14-day revision plan (/plan/) ----------
    if (pageKind === 'plan') {
      const rows = [...pageEl.querySelectorAll('.content table tbody tr')];
      if (rows.length) {
        const pKey = 'plan:' + courseKey;
        const checked = new Set((store.get(pKey) || []).filter(i => Number.isInteger(i) && i >= 0 && i < rows.length));
        const pProg = pageEl.querySelector('[data-plan-progress]');
        const syncPlan = () => {
          if (pProg) pProg.textContent = checked.size ? t('daysDone', {n: checked.size, total: rows.length}) : '';
          store.set(pKey, [...checked]);
        };
        const items = [];
        rows.forEach((tr, i) => {
          const td = tr.querySelector('td');
          if (!td) return;
          tr.classList.add('plan-row');
          const dayTxt = td.textContent.trim();
          const wrap = document.createElement('label');
          wrap.className = 'plan-cb-wrap';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.className = 'plan-cb';
          cb.checked = checked.has(i);
          cb.setAttribute('aria-label', t('markDay', {day: dayTxt}));
          wrap.append(cb, document.createTextNode(dayTxt));
          td.textContent = '';
          td.appendChild(wrap);
          tr.classList.toggle('is-checked', cb.checked);
          cb.addEventListener('change', () => {
            cb.checked ? checked.add(i) : checked.delete(i);
            tr.classList.toggle('is-checked', cb.checked);
            syncPlan();
          });
          items.push({cb, tr});
        });
        syncPlan();
        const resetBtn = pageEl.querySelector('[data-reset-plan]');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            checked.clear();
            items.forEach(({cb, tr}) => { cb.checked = false; tr.classList.remove('is-checked'); });
            syncPlan();
          });
        }
      }
    }

    // ---------- 9. Timed Mock-Exam Timer + Self-Marking Scorecard (/mock/) ----------
    const examBar = pageEl.querySelector('[data-exam-bar]');
    if (examBar && pageKind === 'mock') {
      const tKey = 'timer:' + courseKey;
      const mKey = 'exammode:' + courseKey;
      const sKey = 'scores:' + courseKey;
      // Time allowed: about MIN_PER_MARK minutes a mark for the larger set, rounded up to 5 minutes.
      // The presets are two-thirds, all, and four-thirds of that time.
      const MIN_PER_MARK = 1.5;
      const setMarks = {A: 0, B: 0};
      exs.forEach(ex => {
        const sm = (ex.dataset.exid || '').match(/-([AB])\d+$/);
        if (sm) setMarks[sm[1]] += parseInt(ex.dataset.marks || '0', 10);
      });
      const round5 = min => Math.max(5, Math.ceil(min / 5) * 5);
      const baseMin = round5(Math.max(setMarks.A, setMarks.B, 1) * MIN_PER_MARK);
      const fmtMin = min => t(min < 60 ? 'shortMinutes' : min % 60 ? 'shortHoursMinutes' : 'shortHours', {h: Math.floor(min / 60), m: min % 60, n: Math.floor(min / 60)});
      const fmtLong = min => {
        const hours = min >= 60 ? t('longHours', {n: Math.floor(min / 60)}) : '';
        const minutes = min % 60 ? t('longMinutes', {n: min % 60}) : '';
        return hours && minutes ? t('longHoursMinutes', {hours, minutes}) : hours || minutes;
      };
      const PRESETS = [...new Set([round5(baseMin * 2 / 3), baseMin, round5(baseMin * 4 / 3)])]
        .map(min => ({label: fmtMin(min), sec: min * 60}));
      const defaultSec = baseMin * 60;
      const setsText = ['A', 'B'].filter(k => setMarks[k]).map(k => t('setMarks', {set: k, n: setMarks[k]})).join(t('listSeparator'));
      let st = store.get(tKey) || {preset: defaultSec, rem: defaultSec, running: false, endAt: null};
      if (!Number.isFinite(st.preset) || st.preset <= 0) st.preset = defaultSec;
      if (!Number.isFinite(st.rem) || st.rem < 0) st.rem = st.preset;
      let examMode = Boolean(store.get(mKey));

      const fmtClock = sec => {
        const s = Math.max(0, Math.ceil(sec));
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
        return [h, m, r].map(n => String(n).padStart(2, '0')).join(':');
      };

      examBar.innerHTML = `
        <div class="exam-bar-top">
          <span class="exam-clock" data-clock aria-live="off">${fmtClock(st.rem)}</span>
          <div class="exam-ctrls">
            <button type="button" class="primary" data-t-start>${tHtml('start')}</button>
            <button type="button" data-t-reset>${tHtml('reset')}</button>
          </div>
          <div class="exam-presets" role="group" aria-label="${tHtml('timerPresets')}">
            ${PRESETS.map(p => `<button type="button" class="preset${st.preset === p.sec ? ' on' : ''}" data-preset="${p.sec}">${escH(p.label)}</button>`).join('')}
          </div>
          <label class="exam-mode-lbl"><input type="checkbox" data-exam-mode ${examMode ? 'checked' : ''}> ${tHtml('examMode')}</label>
        </div>
        <div class="exam-bar-sub">
          <span>${escH(t(setsText ? 'timerNoteSets' : 'timerNote', {sets: setsText, rate: MIN_PER_MARK, time: fmtLong(baseMin)}))}</span>
          <span class="exam-banner" data-exam-banner hidden></span>
        </div>`;

      const clockEl = examBar.querySelector('[data-clock]');
      const startBtn = examBar.querySelector('[data-t-start]');
      const resetBtn = examBar.querySelector('[data-t-reset]');
      const modeCb = examBar.querySelector('[data-exam-mode]');
      const bannerEl = examBar.querySelector('[data-exam-banner]');
      let tickId = 0;

      const saveTimer = () => store.set(tKey, st);
      const getRem = () => st.running && st.endAt ? Math.max(0, (st.endAt - Date.now()) / 1000) : st.rem;
      const renderClock = () => {
        const rem = getRem();
        clockEl.textContent = fmtClock(rem);
        clockEl.classList.toggle('is-done', rem <= 0);
        startBtn.textContent = st.running ? t('pause') : (rem < st.preset && rem > 0 ? t('resume') : t('start'));
        if (st.running && rem <= 0) {
          st.running = false; st.rem = 0; st.endAt = null;
          clearInterval(tickId); tickId = 0;
          saveTimer();
          bannerEl.textContent = t('timeUp');
          bannerEl.hidden = false;
        }
      };
      const startLoop = () => { if (!tickId) tickId = setInterval(renderClock, 500); };
      startBtn.addEventListener('click', () => {
        if (st.running) {
          st.rem = getRem(); st.running = false; st.endAt = null;
          clearInterval(tickId); tickId = 0;
        } else {
          if (st.rem <= 0) st.rem = st.preset;
          st.running = true; st.endAt = Date.now() + st.rem * 1000;
          bannerEl.hidden = !examMode;
          startLoop();
        }
        saveTimer(); renderClock();
      });
      resetBtn.addEventListener('click', () => {
        st.running = false; st.rem = st.preset; st.endAt = null;
        clearInterval(tickId); tickId = 0;
        saveTimer();
        if (!examMode) bannerEl.hidden = true;
        renderClock();
      });
      examBar.querySelectorAll('[data-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const sec = parseInt(btn.dataset.preset, 10);
          st.preset = sec; st.rem = sec; st.running = false; st.endAt = null;
          clearInterval(tickId); tickId = 0;
          examBar.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('on', b === btn));
          saveTimer(); renderClock();
        });
      });

      const applyExamMode = on => {
        examMode = on;
        document.body.classList.toggle('exam-mode', on);
        store.set(mKey, on);
        if (on) {
          bulkToggling = true;
          pageEl.querySelectorAll('.exercise details.reveal').forEach(d => { d.open = false; });
          bulkToggling = false;
          document.querySelectorAll('[data-toggle-all]').forEach(b => {
            b.classList.remove('on');
            b.setAttribute('aria-pressed', 'false');
            b.textContent = showLabels.get(b);
          });
          bannerEl.textContent = t('examModeOn');
          bannerEl.hidden = false;
        } else if (getRem() > 0) {
          bannerEl.hidden = true;
        }
      };
      modeCb.addEventListener('change', () => applyExamMode(modeCb.checked));
      applyExamMode(examMode);
      if (st.running) startLoop();
      renderClock();

      // Self-marking inputs & per-set scorecards
      const scores = store.get(sKey) || {};
      const sets = {A: [], B: []};
      exs.forEach(ex => {
        const exid = ex.dataset.exid || '';
        const maxM = parseInt(ex.dataset.marks || '0', 10);
        if (!maxM) return;
        const setMatch = exid.match(/-([AB])\d+$/);
        if (!setMatch) return;
        const setName = setMatch[1];
        const actions = ex.querySelector('.ex-actions');
        const wrap = document.createElement('label');
        wrap.className = 'ex-score';
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '0';
        inp.max = String(maxM);
        inp.step = '0.5';
        inp.placeholder = '–';
        inp.setAttribute('aria-label', t('selfMark', {id: exid, max: maxM}));
        if (scores[exid] !== undefined && scores[exid] !== null && scores[exid] !== '') inp.value = String(scores[exid]);
        wrap.append(inp, document.createTextNode(`/${maxM}`));
        if (actions) actions.prepend(wrap);
        sets[setName].push({exid, anchor: ex.id, max: maxM, inp, el: ex});
      });

      const renderScorecard = (setName, items, pillEl, cardEl) => {
        const maxTot = items.reduce((a, x) => a + x.max, 0);
        let sum = 0, entered = 0;
        items.forEach(x => {
          const v = scores[x.exid];
          if (typeof v === 'number' && Number.isFinite(v)) { sum += v; entered++; }
        });
        const fmt = n => Number.isInteger(n) ? String(n) : n.toFixed(1);
        const pct = maxTot ? Math.round((sum / maxTot) * 100) : 0;
        if (pillEl) {
          pillEl.textContent = entered ? t('setScore', {set: setName, sum: fmt(sum), max: maxTot, pct, n: entered, total: items.length}) : t('setTotal', {set: setName, max: maxTot});
        }
        if (cardEl) {
          cardEl.innerHTML = `
            <div class="scorecard-head">
              <span class="scorecard-title">${tHtml('scorecard', {set: setName})}</span>
              <span class="scorecard-total">${entered ? `${fmt(sum)} / ${maxTot} (${pct}%)` : `— / ${maxTot}`}</span>
            </div>
            <div class="scorecard-grid">
              ${items.map(x => {
                const v = scores[x.exid];
                const txt = typeof v === 'number' && Number.isFinite(v) ? `${fmt(v)} / ${x.max}` : `– / ${x.max}`;
                return `<a class="sc-item" href="#${x.anchor}"><span class="sc-id">${escH(x.exid)}</span><span class="sc-val">${txt}</span></a>`;
              }).join('')}
            </div>
            <div class="scorecard-foot">
              <span>${tHtml('scorecardFoot', {n: entered, total: items.length})}</span>
              ${entered ? `<button type="button" data-clear-set="${setName}">${tHtml('clearSet', {set: setName})}</button>` : ''}
            </div>`;
          const clr = cardEl.querySelector('[data-clear-set]');
          if (clr) clr.addEventListener('click', () => {
            items.forEach(x => { delete scores[x.exid]; x.inp.value = ''; });
            store.set(sKey, scores);
            renderScorecard(setName, items, pillEl, cardEl);
          });
        }
      };

      ['A', 'B'].forEach(setName => {
        const items = sets[setName];
        if (!items.length) return;
        const h2 = document.getElementById('set-' + setName.toLowerCase()) || pageEl.querySelector(`[data-set-head="${setName}"]`);
        let pillEl = null;
        if (h2) {
          pillEl = document.createElement('div');
          pillEl.className = 'set-score-pill';
          h2.insertAdjacentElement('afterend', pillEl);
        }
        const cardEl = document.createElement('div');
        cardEl.className = 'scorecard';
        cardEl.dataset.scorecard = setName;
        items[items.length - 1].el.insertAdjacentElement('afterend', cardEl);
        items.forEach(x => {
          x.inp.addEventListener('input', () => {
            const raw = x.inp.value.trim();
            if (raw === '') { delete scores[x.exid]; }
            else {
              let v = parseFloat(raw);
              if (Number.isFinite(v)) {
                v = Math.max(0, Math.min(x.max, v));
                scores[x.exid] = v;
              }
            }
            store.set(sKey, scores);
            renderScorecard(setName, items, pillEl, cardEl);
          });
          x.inp.addEventListener('blur', () => {
            if (typeof scores[x.exid] === 'number') x.inp.value = String(scores[x.exid]);
          });
        });
        renderScorecard(setName, items, pillEl, cardEl);
      });
    }

    // ---------- 10. Recall Flashcard Drill (/summary/) ----------
    const fcBtn = document.getElementById('start-flashcards');
    if (fcBtn && pageKind === 'summary') {
      const cards = [];
      const weeks = [];
      pageEl.querySelectorAll('.blk-recall').forEach(blk => {
        let prev = blk.previousElementSibling;
        while (prev && prev.tagName !== 'H2') prev = prev.previousElementSibling;
        const wkTitle = prev ? (prev.querySelector('.h-topic-txt')?.textContent || prev.textContent || '').replace(/^#\s*/, '').trim() : t('recall');
        const wkShort = (wkTitle.match(WEEK) || [wkTitle])[0];
        if (!weeks.includes(wkShort)) weeks.push(wkShort);
        const qs = [...blk.querySelectorAll('.bbody > ol > li')];
        const as = [...blk.querySelectorAll('.reveal.answer .reveal-body > ol > li')];
        const n = Math.min(qs.length, as.length);
        for (let i = 0; i < n; i++) {
          cards.push({wk: wkShort, wkTitle, q: qs[i].innerHTML, a: as[i].innerHTML});
        }
      });

      if (!cards.length) {
        fcBtn.hidden = true;
      } else {
        fcBtn.textContent = t('flashcards', {n: cards.length});
        const overlay = document.createElement('div');
        overlay.className = 'fc-overlay';
        overlay.hidden = true;
        overlay.innerHTML = `
          <div class="fc-dialog" role="dialog" aria-modal="true" aria-labelledby="fc-heading">
            <div class="fc-top">
              <span class="fc-title" id="fc-heading">${tHtml('cardsTitle')}</span>
              <select data-fc-week aria-label="${tHtml('cardsFilter')}">
                <option value="all">${tHtml('cardsAllWeeks', {n: cards.length})}</option>
                ${weeks.map(w => `<option value="${escH(w)}">${escH(w)} (${cards.filter(c => c.wk === w).length})</option>`).join('')}
              </select>
              <button type="button" data-fc-shuffle>${tHtml('cardsShuffle')}</button>
              <button type="button" class="fc-close" data-fc-close aria-label="${tHtml('cardsClose')}">✕</button>
            </div>
            <div class="fc-meta"><span data-fc-pos></span><span data-fc-tally></span></div>
            <div class="fc-bar"><span data-fc-bar></span></div>
            <div class="fc-card" data-fc-card tabindex="0" role="button" aria-label="${tHtml('cardsFlip')}"></div>
            <div class="fc-actions" data-fc-actions></div>
            <div class="fc-keys">${tHtml('cardsKeys')}</div>
          </div>`;
        document.body.appendChild(overlay);

        const selWk = overlay.querySelector('[data-fc-week]');
        const shufBtn = overlay.querySelector('[data-fc-shuffle]');
        const closeBtn = overlay.querySelector('[data-fc-close]');
        const posEl = overlay.querySelector('[data-fc-pos]');
        const tallyEl = overlay.querySelector('[data-fc-tally]');
        const barEl = overlay.querySelector('[data-fc-bar]');
        const cardEl = overlay.querySelector('[data-fc-card]');
        const actEl = overlay.querySelector('[data-fc-actions]');

        let deck = [], missed = [], totalStart = 0, gotCount = 0, againCount = 0, flipped = false;
        const shuffleArr = arr => {
          const a = arr.slice();
          for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
          }
          return a;
        };
        const startDeck = (pool, doShuffle) => {
          deck = doShuffle ? shuffleArr(pool) : pool.slice();
          missed = [];
          totalStart = deck.length;
          gotCount = 0;
          againCount = 0;
          flipped = false;
          renderCard();
        };
        const currentPool = () => selWk.value === 'all' ? cards : cards.filter(c => c.wk === selWk.value);
        const renderCard = () => {
          const pct = totalStart ? Math.min(100, Math.round((gotCount / totalStart) * 100)) : 0;
          barEl.style.width = pct + '%';
          tallyEl.textContent = t('cardsTally', {got: gotCount, again: againCount});
          if (!deck.length) {
            posEl.textContent = t('cardsDone', {n: totalStart});
            cardEl.innerHTML = `<div class="fc-wk">${tHtml('cardsComplete')}</div><p class="fc-q">${tHtml(missed.length ? 'cardsSomeAgain' : 'cardsAllGood', {n: totalStart, missed: missed.length})}</p>`;
            actEl.innerHTML = `${missed.length ? `<button type="button" class="fc-again" data-fc-review>${tHtml('cardsReview')}</button>` : ''}<button type="button" class="fc-flip" data-fc-restart>${tHtml('cardsRestart')}</button><button type="button" data-fc-done>${tHtml('close')}</button>`;
            return;
          }
          const cur = deck[0];
          posEl.textContent = t('cardsLeft', {n: deck.length, total: totalStart});
          cardEl.innerHTML = `
            <div class="fc-wk">${escH(cur.wkTitle)}</div>
            <div class="fc-q">${cur.q}</div>
            ${flipped ? `<div class="fc-a"><div class="fc-a-lbl">${tHtml('answer')}</div>${cur.a}</div>` : `<div class="fc-prompt">${tHtml('cardsPrompt')}</div>`}`;
          actEl.innerHTML = flipped
            ? `<button type="button" class="fc-again" data-fc-again>${tHtml('cardsAgain')}</button><button type="button" class="fc-got" data-fc-got>${tHtml('cardsGot')}</button>`
            : `<button type="button" class="fc-flip" data-fc-flip>${tHtml('cardsReveal')}</button><button type="button" data-fc-skip>${tHtml('cardsSkip')}</button>`;
        };
        const markGot = () => { if (!deck.length) return; deck.shift(); gotCount++; flipped = false; renderCard(); };
        const markAgain = () => {
          if (!deck.length) return;
          const cur = deck.shift();
          againCount++;
          if (!missed.includes(cur)) missed.push(cur);
          deck.splice(Math.min(3, deck.length), 0, cur);
          flipped = false;
          renderCard();
        };
        const skipCard = () => { if (deck.length > 1) { deck.push(deck.shift()); flipped = false; renderCard(); } };
        const closeFc = () => {
          overlay.hidden = true;
          document.body.classList.remove('modal-open');
          fcBtn.focus();
        };
        fcBtn.addEventListener('click', () => {
          overlay.hidden = false;
          document.body.classList.add('modal-open');
          startDeck(currentPool(), true);
          cardEl.focus();
        });
        closeBtn.addEventListener('click', closeFc);
        overlay.addEventListener('click', e => { if (e.target === overlay) closeFc(); });
        selWk.addEventListener('change', () => startDeck(currentPool(), true));
        shufBtn.addEventListener('click', () => startDeck(currentPool(), true));
        cardEl.addEventListener('click', () => { if (deck.length) { flipped = !flipped; renderCard(); } });
        actEl.addEventListener('click', e => {
          const b = e.target.closest('button');
          if (!b) return;
          if ('fcFlip' in b.dataset) { flipped = true; renderCard(); }
          else if ('fcGot' in b.dataset) markGot();
          else if ('fcAgain' in b.dataset) markAgain();
          else if ('fcSkip' in b.dataset) skipCard();
          else if ('fcReview' in b.dataset) startDeck(missed, true);
          else if ('fcRestart' in b.dataset) startDeck(currentPool(), true);
          else if ('fcDone' in b.dataset) closeFc();
        });
        document.addEventListener('keydown', e => {
          if (overlay.hidden) return;
          if (e.key === 'Escape') { e.preventDefault(); closeFc(); }
          else if (e.key === ' ' && document.activeElement !== selWk) { e.preventDefault(); if (deck.length) { flipped = !flipped; renderCard(); } }
          else if ((e.key === 'g' || e.key === 'G') && flipped) { e.preventDefault(); markGot(); }
          else if ((e.key === 'a' || e.key === 'A') && flipped) { e.preventDefault(); markAgain(); }
          else if (e.key === 'ArrowRight' && document.activeElement !== selWk) { e.preventDefault(); flipped ? markGot() : skipCard(); }
        });
      }
    }
  }

  // ---------- 11. Validated card & course progress bars (/ and /<course>/) ----------
  document.querySelectorAll('[data-progress-for]').forEach(el => {
    const key = el.dataset.progressFor;
    const total = parseInt(el.dataset.total || '0', 10);
    const valid = el.dataset.ids ? new Set(el.dataset.ids.split(',').filter(Boolean)) : null;
    const rawD = store.get('done:' + key) || [];
    const rawF = store.get('flag:' + key) || [];
    const d = (Array.isArray(rawD) ? (valid ? rawD.filter(id => valid.has(id)) : rawD) : []).length;
    const f = (Array.isArray(rawF) ? (valid ? rawF.filter(id => valid.has(id)) : rawF) : []).length;
    if (d || f) {
      const parts = [];
      parts.push(t('pageDone', {n: d, total}));
      if (f) parts.push(t('flaggedCount', {n: f}));
      el.textContent = parts.join(' · ');
    }
    const bar = el.parentElement && el.parentElement.querySelector('.card-bar > span');
    if (bar && total > 0 && d > 0) {
      bar.style.width = Math.min(100, Math.round((d / total) * 100)) + '%';
    }
  });

  const metaEl = document.getElementById('course-meta');
  if (metaEl) {
    let meta = null;
    try { meta = JSON.parse(metaEl.textContent || 'null'); } catch (e) {}
    if (meta) {
      document.querySelectorAll('[data-course-progress]').forEach(el => {
        const cKey = el.dataset.courseProgress;
        const pages = meta[cKey] || [];
        let total = 0, doneCount = 0, flagCount = 0;
        pages.forEach(p => {
          const valid = new Set(p.ids || []);
          total += valid.size;
          const rawD = store.get('done:' + p.k);
          const rawF = store.get('flag:' + p.k);
          if (Array.isArray(rawD)) doneCount += rawD.filter(id => valid.has(id)).length;
          if (Array.isArray(rawF)) flagCount += rawF.filter(id => valid.has(id)).length;
        });
        if (!total) return;
        const pct = Math.min(100, Math.round((doneCount / total) * 100));
        if (el.classList.contains('unit-prog')) {
          if (doneCount || flagCount) {
            el.innerHTML = `<span>${tHtml('unitDone', {n: doneCount, total, pct})}${flagCount ? ` · ${tHtml('flaggedCount', {n: flagCount})}` : ''}</span><span class="unit-prog-bar"><span style="width:${pct}%"></span></span>`;
          }
        } else {
          el.innerHTML = `<div class="course-prog-row"><span>${tHtml('courseDone', {count: `<strong>${doneCount} / ${total}</strong>`, pct})}${flagCount ? ` · ${tHtml('flaggedCount', {n: flagCount})}` : ''}</span></div><div class="course-prog-bar"><span style="width:${pct}%"></span></div>`;
        }
      });
    }
  }

  // ---------- 12. Export / Import local progress JSON ----------
  const expBtn = document.querySelector('[data-export-progress]');
  const impBtn = document.querySelector('[data-import-progress]');
  const impFile = document.querySelector('[data-import-file]');
  const statusEl = document.querySelector('[data-backup-status]');
  const sayStatus = msg => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    clearTimeout(sayStatus.t);
    sayStatus.t = setTimeout(() => { statusEl.textContent = ''; }, 5000);
  };
  if (expBtn) {
    expBtn.addEventListener('click', () => {
      try {
        const keys = {};
        let n = 0;
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(PREFIX)) { keys[k] = localStorage.getItem(k); n++; }
        }
        const payload = JSON.stringify({version: 1, exportedAt: new Date().toISOString(), keys}, null, 2);
        const blob = new Blob([payload], {type: 'application/json'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${PREFIX.slice(0, -1)}-progress-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        sayStatus(n ? t('exported', {n}) : t('exportedEmpty'));
      } catch (e) {
        sayStatus(t('exportFailed'));
      }
    });
  }
  if (impBtn && impFile) {
    impBtn.addEventListener('click', () => { impFile.value = ''; impFile.click(); });
    impFile.addEventListener('change', () => {
      const f = impFile.files && impFile.files[0];
      if (!f) return;
      if (f.size > 1024 * 1024) { sayStatus(t('importTooLarge')); return; }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || ''));
          if (!data || typeof data !== 'object' || typeof data.keys !== 'object' || Array.isArray(data.keys)) {
            sayStatus(t('importInvalid')); return;
          }
          const entries = Object.entries(data.keys).filter(([k, v]) => typeof k === 'string' && k.startsWith(PREFIX) && typeof v === 'string');
          if (entries.length > 300) { sayStatus(t('importTooMany')); return; }
          entries.forEach(([k, v]) => localStorage.setItem(k, v));
          sayStatus(t('imported', {n: entries.length}));
          setTimeout(() => location.reload(), 600);
        } catch (e) {
          sayStatus(t('importUnreadable'));
        }
      };
      reader.readAsText(f);
    });
  }

  // ---------- 13. Floating Back-to-top button ----------
  const toTop = document.getElementById('to-top');
  if (toTop) {
    const syncTopBtn = () => { toTop.hidden = window.scrollY < 600; };
    syncTopBtn();
    window.addEventListener('scroll', syncTopBtn, {passive: true});
    toTop.addEventListener('click', () => {
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({top: 0, behavior: reduced ? 'auto' : 'smooth'});
    });
  }

  // ---------- 14. Client-side search (NFD + dash normalisation, safe single-pass highlighting) ----------
  const q = document.getElementById('q');
  const box = document.getElementById('results');
  if (!q || !box) return;
  let idx = null, loading = null, sel = -1;
  const load = () => {
    if (idx) return Promise.resolve(idx);
    if (!loading) {
      loading = fetch(root + 'search.json')
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(j => {
          idx = j.map(e => ({
            ...e,
            nl: normSearch((e.id || '') + ' ' + e.p + ' ' + e.t + ' ' + (e.k || '') + ' ' + e.x),
            tl: normSearch((e.id || '') + ' ' + e.p + ' ' + e.t),
            idl: e.id ? normSearch(e.id) : ''
          }));
          return idx;
        })
        .catch(err => { loading = null; throw err; });
    }
    return loading;
  };
  let names = {};
  try { names = JSON.parse(document.body.dataset.courseNames || '{}'); } catch (e) {}

  // Map normalised string positions back to original UTF-16 indices so diacritics/dashes highlight cleanly without breaking HTML
  function buildNormMap(raw) {
    let norm = '';
    const map = [];
    for (let i = 0; i < raw.length; i++) {
      const n = raw[i]
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[\u2010-\u2015\u2212\u2043]/g, '-')
        .toLowerCase();
      for (let j = 0; j < n.length; j++) { norm += n[j]; map.push(i); }
    }
    return {norm, map};
  }
  function highlightPlain(raw, terms) {
    const active = [...new Set(terms.filter(t => t.length > 0))].sort((a, b) => b.length - a.length);
    if (!active.length || !raw) return escH(raw || '');
    const {norm, map} = buildNormMap(raw);
    if (!norm) return escH(raw);
    const re = new RegExp(active.map(escRe).join('|'), 'g');
    const spans = [];
    let m;
    while ((m = re.exec(norm)) !== null) {
      if (!m[0].length) { re.lastIndex++; continue; }
      const s = map[m.index];
      const e = map[m.index + m[0].length - 1] + 1;
      if (spans.length && s <= spans[spans.length - 1][1]) {
        spans[spans.length - 1][1] = Math.max(spans[spans.length - 1][1], e);
      } else {
        spans.push([s, e]);
      }
    }
    if (!spans.length) return escH(raw);
    let out = '', pos = 0;
    for (const [s, e] of spans) {
      if (s > pos) out += escH(raw.slice(pos, s));
      out += '<mark>' + escH(raw.slice(s, e)) + '</mark>';
      pos = e;
    }
    if (pos < raw.length) out += escH(raw.slice(pos));
    return out;
  }
  function snippet(raw, terms) {
    const {norm, map} = buildNormMap(raw);
    let first = -1;
    for (const t of terms) {
      const p = norm.indexOf(t);
      if (p >= 0 && (first < 0 || p < first)) first = p;
    }
    const rawHit = first >= 0 ? map[first] : 0;
    const start = Math.max(0, rawHit - 55);
    const end = Math.min(raw.length, start + 175);
    const slice = raw.slice(start, end);
    return (start > 0 ? '…' : '') + highlightPlain(slice, terms) + (end < raw.length ? '…' : '');
  }
  function setOpen(open) {
    box.hidden = !open;
    q.setAttribute('aria-expanded', String(open));
    if (!open) { sel = -1; q.removeAttribute('aria-activedescendant'); }
  }
  function updateSel(as) {
    as.forEach((a, i) => {
      const on = i === sel;
      a.classList.toggle('sel', on);
      a.setAttribute('aria-selected', String(on));
    });
    if (sel >= 0 && as[sel]) {
      q.setAttribute('aria-activedescendant', as[sel].id);
      as[sel].scrollIntoView({block: 'nearest'});
    } else {
      q.removeAttribute('aria-activedescendant');
    }
  }
  // Chinese and Japanese have no spaces between words. On a site in another language than English, one such character
  // is enough to search; a query is also cut where the script changes ("第2周" finds "第 2 周"); and a longer word is
  // found by its pairs of characters if at least half of them occur ("极限定义" finds "极限的定义").
  const HAN = '\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}';
  const hasHan = new RegExp(`[${HAN}]`, 'u');
  // (written without looking behind, which Safari before 16.4 cannot read)
  const hanEnds = new RegExp(`([${HAN}])(?=[^\\s${HAN}])`, 'gu'), hanStarts = new RegExp(`([^\\s${HAN}])(?=[${HAN}])`, 'gu');
  const splitTerms = v => (words ? v.replace(hanEnds, '$1 ').replace(hanStarts, '$1 ') : v).split(/\s+/).filter(Boolean);
  // Where a term is found in a text: {parts, of}, or null if it is not there. The parts are what gets highlighted.
  const findTerm = (text, term) => {
    if (text.includes(term)) return {parts: [term], of: 1};
    if (!words || term.length < 3 || !hasHan.test(term)) return null;
    const pairs = Array.from({length: term.length - 1}, (_, i) => term.slice(i, i + 2));
    const parts = pairs.filter(p => text.includes(p));
    return parts.length * 2 >= pairs.length ? {parts, of: pairs.length} : null;
  };
  let seq = 0;
  let composing = false; // typing with an input method: the letters typed so far are not the word yet
  function run() {
    const v = normSearch(q.value).trim();
    if (v.length < (words && hasHan.test(v) ? 1 : 2)) { setOpen(false); return; }
    const mySeq = ++seq;
    load().then(ix => {
      if (mySeq !== seq) return;
      const terms = splitTerms(v);
      const compact = v.replace(/\s+/g, '');
      const hits = [];
      for (const e of ix) {
        const places = terms.map(term => findTerm(e.nl, term));
        if (places.includes(null)) continue;
        let s = 0;
        if (e.idl && e.idl === compact) s += 120;
        else if (e.idl && e.idl.startsWith(compact)) s += 60;
        if (e.tl.includes(v)) s += 18;
        for (const {parts, of} of places) for (const part of parts) {
          if (e.tl.includes(part)) s += 6 / of;
          s += Math.min(5, e.nl.split(part).length - 1) / of;
        }
        if (!e.id && e.k) s += 2; // slight boost to named definitions/theorems for concept queries
        if (places.some(p => p.of > 1)) s -= 1000; // only pieces of a word: after everything that has the whole word
        hits.push([s, e, places.flatMap(p => p.parts)]);
      }
      hits.sort((a, b) => b[0] - a[0]);
      const top = hits.slice(0, 14);
      if (!top.length && words && composing) { setOpen(false); return; }
      box.innerHTML = top.length
        ? top.map(([, e, parts], i) => `<a id="sr-${i}" role="option" aria-selected="false" href="${root}${escH(e.u)}"><span class="r-where"><span>${escH(names[e.c] || '')} · ${escH(e.p)}</span>${e.k ? `<span class="r-kind">${escH(e.k)}</span>` : ''}</span><span class="r-t">${highlightPlain(e.t, parts)}</span><span class="r-x">${snippet(e.x, parts)}</span></a>`).join('')
        : `<div class="none" role="status">${tHtml('noMatches')}</div>`;
      sel = -1;
      setOpen(true);
    }).catch(() => {
      if (mySeq !== seq) return;
      box.innerHTML = `<div class="none" role="status">${tHtml('searchFailed')}</div>`;
      setOpen(true);
    });
  }
  q.addEventListener('input', run);
  q.addEventListener('focus', () => { load().catch(() => {}); if (q.value.trim().length > (words ? 0 : 1)) run(); });
  q.addEventListener('compositionstart', () => { composing = true; });
  q.addEventListener('compositionend', () => { composing = false; if (words) run(); });
  q.addEventListener('keydown', e => {
    if (words && (e.isComposing || e.keyCode === 229)) return; // Enter and the arrows choose a word in the input method
    const as = [...box.querySelectorAll('a[role="option"]')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!as.length) return;
      e.preventDefault();
      if (sel < 0) sel = e.key === 'ArrowDown' ? 0 : as.length - 1;
      else sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length;
      updateSel(as);
    } else if (e.key === 'Enter' && !box.hidden && as.length) {
      e.preventDefault();
      as[sel >= 0 ? sel : 0].click();
    } else if (e.key === 'Escape') {
      setOpen(false);
      q.blur();
    }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) setOpen(false); });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== q && !/input|textarea|select/i.test(document.activeElement?.tagName || '') && !document.body.classList.contains('modal-open')) {
      e.preventDefault();
      q.focus();
    }
  });
})();
