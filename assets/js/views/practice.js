/* ФИЗИУМ — раздел «Практика»: задачник, прогресс; помощник подключается из tutor.js */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;
  const GRADES = [7, 8, 9, 10, 11];

  function gradeCounts() {
    const out = {};
    GRADES.forEach((g) => { out[g] = D.practiceTopics.filter((t) => t.grade === g).reduce((a, t) => a + t.count, 0); });
    return out;
  }
  function solvedByTopic() {
    const out = {};
    const solved = FZ.state.progress.solved || {};
    Object.keys(solved).forEach((id) => {
      const t = id.split('-source-')[0];
      if (t) out[t] = (out[t] || 0) + 1;
    });
    return out;
  }
  const gradeText = (g) => g + ' класс';

  FZ.snapshotTask = function (task, topicId) {
    if (!task) return;
    FZ.state.snapshots[task.id] = {
      id: task.id, topicId: task.topicId || topicId, title: task.title, condition: (task.condition || '').slice(0, 260),
      type: task.type, difficulty: task.difficulty, grade: (FZ.findPracticeTopic(task.topicId || topicId) || {}).grade || 7
    };
    FZ.save.snapshots();
  };

  /* ================= меню практики ================= */
  function practiceMenu() {
    const gc = gradeCounts();
    const total = Object.values(gc).reduce((a, b) => a + b, 0);
    const solved = Object.keys(FZ.state.progress.solved || {}).length;
    const pct = total ? Math.round(solved / total * 100) : 0;
    const cards = [
      { id: 'tasks', tone: 'orange', ico: 'flask', title: 'Задачник', desc: '25 наборов по 5 классам. Качественные и расчётные задачи с мгновенной проверкой, подсказками и полными решениями.', meta: `${total.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} задач · решено ${solved}`, cta: 'Открыть задачник' },
      { id: 'tutor', tone: 'lime', ico: 'sparkles', title: 'Помощник', desc: 'Разберёт тему, формулу, задачу или опыт из лаборатории. Отвечает офлайн по справочнику: коротко, с формулами и ссылками.', meta: 'офлайн-справочник · без нейросети', cta: 'Спросить помощника' },
      { id: 'stats', tone: 'blue', ico: 'chart', title: 'Прогресс', desc: 'Сколько задач решено, где ты застрял и какие темы уже освоены. Видно сильные места и зоны роста.', meta: `выполнено ${pct}% задач`, cta: 'Смотреть прогресс' },
    ];
    return `<div class="page-enter">
      ${FZ.backLink('В главное меню', {})}
      ${FZ.pageHead({
        eyebrow: 'Раздел 02 · Практика',
        title: 'Практикум по физике',
        sub: 'Знание проверяется действием. Решай задачи с автоматической проверкой, проси разбор у помощника и следи, как растёт прогресс.',
        tone: 'orange',
        aside: `<div class="head-art">${icon('target', 66)}<span class="head-art-chip mono">${pct}% решено</span></div>`
      })}
      <div class="hub-grid hub-grid-3">
        ${cards.map((c, i) => `<a class="hub-card tone-${c.tone}" data-link href="?section=practice&tab=${c.id}">
          <div class="hub-top"><span class="hub-ico">${icon(c.ico, 26)}</span><span class="hub-num mono">0${i + 1}</span></div>
          <h3 class="hub-title">${h(c.title)}</h3>
          <p class="hub-desc">${h(c.desc)}</p>
          <div class="hub-foot"><span class="mono">${h(c.meta)}</span><span class="hub-arrow">${icon('arrow-right', 18)}</span></div>
        </a>`).join('')}
      </div>
      <div class="quick-strip panel panel-flat">
        <div><div class="eyebrow">Быстрый старт</div><h3 class="quick-title">Задачник класса</h3></div>
        <div class="pill-row">${GRADES.map((g) => `<a class="pill" data-link href="?section=practice&tab=tasks&grade=${g}">${g} класс · ${gc[g]} ${icon('chevron-right', 14)}</a>`).join('')}</div>
      </div>
    </div>`;
  }

  /* ================= выбор темы задачника ================= */
  function topicChooser(route) {
    const grade = GRADES.includes(Number(route.grade)) ? Number(route.grade) : 7;
    const gc = gradeCounts();
    const allTopics = D.practiceTopics;
    const sb = solvedByTopic();
    const list = allTopics.filter((t) => t.grade === grade);
    const gradeSolved = list.reduce((a, t) => a + Math.min(sb[t.id] || 0, t.count), 0);
    const gradeTotal = gc[grade];
    return `<div class="page-enter">
      ${FZ.backLink('К разделам практики', { section: 'practice' })}
      ${FZ.pageHead({
        eyebrow: 'Практика · Задачник',
        title: 'Задачник',
        sub: 'Выбери класс и тему. В каждом наборе — задачи на понимание и расчёт: ответ проверяется сразу, а разбор всегда под рукой.',
        aside: `<div class="head-grade"><b>${grade}</b><span>класс</span></div>`
      })}
      <div class="pill-row grade-tabs">${GRADES.map((g) => `<a class="pill ${g === grade ? 'is-active' : ''}" data-link href="?section=practice&tab=tasks&grade=${g}">${g} класс <span class="count">${gc[g]}</span></a>`).join('')}</div>
      <div class="between mb-2 mt-2">
        <div><div class="eyebrow">${grade} класс</div><h2 class="sec-title mt-1">Темы задачника</h2></div>
        <div class="grade-progress"><span class="mono">${gradeSolved} / ${gradeTotal}</span><div class="bar"><i style="width:${gradeTotal ? Math.round(gradeSolved / gradeTotal * 100) : 0}%"></i></div></div>
      </div>
      <div class="topic-pick-grid">
        ${list.map((t, i) => {
          const s = Math.min(sb[t.id] || 0, t.count);
          const pct = t.count ? Math.round(s / t.count * 100) : 0;
          const extra = t.id.startsWith('literature-');
          return `<a class="pick-card ${extra ? 'is-extra' : ''}" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tasks', grade, topic: t.id }))}">
            <div class="pick-top">
              <span class="chip ${extra ? '' : 'chip-orange'}">${extra ? 'Дополнительно' : gradeText(grade)}</span>
              <span class="mono small muted">${String(i + 1).padStart(2, '0')}</span>
            </div>
            <h3>${h(extra ? 'Дополнительная практика' : t.title)}</h3>
            <p class="clamp2">${h(t.description)}</p>
            <pre class="pick-formula mono">${h(t.formula)}</pre>
            <div class="pick-foot">
              <div class="pick-bar"><div class="bar"><i style="width:${pct}%"></i></div><span class="mono small">${s} / ${t.count}</span></div>
              <span class="topic-arrow">${icon('arrow-right', 19)}</span>
            </div>
          </a>`;
        }).join('')}
      </div>
    </div>`;
  }

  /* ================= список задач темы ================= */
  function taskHref(params) { return FZ.qs(Object.assign({ section: 'practice', tab: 'tasks' }, params)); }
  function taskList(route, meta, bank) {
    const grade = meta.grade;
    const base = { grade, topic: meta.id };
    const q = (route.q || '').trim().toLowerCase().replace(/ё/g, 'е');
    const type = ['qualitative', 'quantitative'].includes(route.type) ? route.type : 'all';
    const diff = ['easy', 'medium', 'hard', 'olympiad'].includes(route.diff) ? route.diff : 'all';
    const status = ['untouched', 'wrong', 'solved', 'fav'].includes(route.status) ? route.status : 'all';
    const shown = Math.max(10, Number(route.shown) || 10);
    const P = FZ.state.progress, favs = FZ.state.favorites.tasks;
    const filtered = bank.filter((t) => {
      if (type !== 'all' && t.type !== type) return false;
      if (diff !== 'all' && t.difficulty !== diff) return false;
      if (status !== 'all') {
        const st = FZ.taskStatus(t.id);
        if (status === 'solved' && !(st === 'solved_clean' || st === 'solved_hint')) return false;
        if (status === 'untouched' && st !== 'untouched') return false;
        if (status === 'wrong' && st !== 'wrong') return false;
        if (status === 'fav' && !favs.includes(t.id)) return false;
      }
      if (q) {
        if (!(t.title + ' ' + t.condition + ' ' + t.id).toLowerCase().replace(/ё/g, 'е').includes(q)) return false;
      }
      return true;
    });
    const visible = filtered.slice(0, shown);
    const solvedCount = bank.filter((t) => P.solved[t.id]).length;
    const mk = (patch) => taskHref(Object.assign({}, base, { q: route.q || '', type, diff, status, shown: shown > 10 ? shown : '' }, patch));
    const pill = (key, val, label, cur) => `<a class="pill ${cur === val ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ [key]: val === 'all' ? '' : val, shown: '' }))}">${h(label)}</a>`;
    const counts = {
      typeAll: bank.length, q: bank.filter((t) => t.type === 'qualitative').length, quant: bank.filter((t) => t.type === 'quantitative').length,
    };
    return `<div class="page-enter">
      ${FZ.backLink('К темам задачника', { section: 'practice', tab: 'tasks', grade })}
      <header class="bank-hero">
        <div class="bank-hero-main">
          <div class="row-wrap gap-sm"><span class="chip chip-orange">${grade} класс</span><span class="chip chip-mono">${bank.length} ${FZ.plural(bank.length, 'задача', 'задачи', 'задач')}</span>${meta.id.startsWith('literature-') ? `<span class="chip">Дополнительно</span>` : ''}</div>
          <h1 class="page-title">${h(meta.title)}</h1>
          <p class="page-sub">${h(meta.description)}</p>
          <pre class="bank-formula mono">${h(meta.formula)}</pre>
        </div>
        <div class="bank-hero-stats">
          <div class="ring" style="--p:${bank.length ? Math.round(solvedCount / bank.length * 360) : 0}deg"><div><b>${solvedCount}</b><span>из ${bank.length}</span></div></div>
          <div class="small muted">решено задач</div>
        </div>
      </header>

      <div class="filter-panel panel panel-flat task-filters">
        <div class="between">
          <div class="search-box">${icon('search', 18)}<input class="input" type="search" data-search-input data-autofocus placeholder="Поиск по условию и названию…" value="${FZ.attr(route.q || '')}" aria-label="Поиск по задачам" /></div>
          <button type="button" class="btn btn-sm btn-lime" data-action="random-task"><span>${icon('sparkles', 16)}</span><span>Случайная задача</span></button>
        </div>
        <div class="filter-row"><span class="filter-label mono">Тип:</span><div class="pill-row">
          <a class="pill ${type === 'all' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ type: '', shown: '' }))}">Все <span class="count">${bank.length}</span></a>
          <a class="pill ${type === 'qualitative' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ type: 'qualitative', shown: '' }))}">Качественные <span class="count">${bank.filter((t) => t.type === 'qualitative').length}</span></a>
          <a class="pill ${type === 'quantitative' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ type: 'quantitative', shown: '' }))}">Расчётные <span class="count">${bank.filter((t) => t.type === 'quantitative').length}</span></a>
        </div></div>
        <div class="filter-row"><span class="filter-label mono">Сложность:</span><div class="pill-row">
          <a class="pill ${diff === 'all' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ diff: '', shown: '' }))}">Любая</a>
          ${['easy', 'medium', 'hard', 'olympiad'].map((d) => `<a class="pill ${diff === d ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ diff: d, shown: '' }))}">${FZ.diffLabel(d)}</a>`).join('')}
        </div></div>
        <div class="filter-row"><span class="filter-label mono">Статус:</span><div class="pill-row">
          <a class="pill ${status === 'all' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ status: '', shown: '' }))}">Все</a>
          <a class="pill ${status === 'untouched' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ status: 'untouched', shown: '' }))}">Без попыток</a>
          <a class="pill ${status === 'wrong' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ status: 'wrong', shown: '' }))}">В работе</a>
          <a class="pill ${status === 'solved' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ status: 'solved', shown: '' }))}">Решённые</a>
          <a class="pill ${status === 'fav' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ status: 'fav', shown: '' }))}">★ Избранные</a>
        </div></div>
      </div>

      <div class="between mt-2 mb-1">
        <p class="small muted">Найдено <b>${filtered.length}</b> ${FZ.plural(filtered.length, 'задача', 'задачи', 'задач')}${filtered.length > visible.length ? ` · показано ${visible.length}` : ''}</p>
        ${(q || type !== 'all' || diff !== 'all' || status !== 'all') ? `<a class="text-link small" data-link href="${FZ.attr(taskHref(Object.assign({}, base)))}">Сбросить фильтры</a>` : ''}
      </div>

      ${visible.length ? `<div class="task-list">
        ${visible.map((t, i) => {
          const st = FZ.taskStatus(t.id);
          return `<article class="task-row st-${st}">
            <span class="status-dot ${st}" title="${FZ.attr(FZ.STATUS_LABEL[st])}"></span>
            <div class="task-row-main">
              <div class="row-wrap gap-sm"><span class="chip chip-mono">${String(i + 1).padStart(2, '0')}</span><span class="chip">${FZ.typeLabel(t.type)}</span><span class="chip">${FZ.diffLabel(t.difficulty)}</span>${st === 'solved_clean' || st === 'solved_hint' ? `<span class="chip chip-lime">${icon('check', 12)} решено</span>` : ''}</div>
              <h3>${h(t.title)}</h3>
              <p class="clamp2 small muted">${h(t.condition)}</p>
            </div>
            <div class="task-row-actions">
              ${FZ.starBtn('tasks', t.id, 'Задача в избранном')}
              <a class="btn btn-sm btn-primary" data-link href="${FZ.attr(taskHref(Object.assign({}, base, { task: t.id })))}">${st === 'solved_clean' || st === 'solved_hint' ? 'Открыть' : 'Решить'} ${icon('arrow-right', 15)}</a>
            </div>
          </article>`;
        }).join('')}
      </div>
      ${filtered.length > visible.length ? `<div class="center mt-3"><a class="btn btn-ghost" data-link href="${FZ.attr(mk({ shown: shown + 10 }))}">Показать ещё 10 задач ${icon('chevron-down', 16)}</a></div>` : ''}`
      : FZ.emptyState('search', 'Под фильтр не попало ни одной задачи', 'Попробуй изменить запрос или сбросить фильтры — в наборе точно есть что решить.', `<a class="btn btn-sm btn-primary" data-link href="${FZ.attr(taskHref(Object.assign({}, base)))}">Сбросить фильтры</a>`)}
    </div>`;
  }

  /* ================= карточка задачи ================= */
  function taskDetail(route, meta, bank) {
    const task = bank.find((t) => t.id === route.task);
    const base = { grade: meta.grade, topic: meta.id };
    if (!task) {
      return `<div class="page-enter">${FZ.backLink('К списку задач', taskHref(base))}${FZ.emptyState('search', 'Задача не найдена', 'Возможно, ссылка устарела. Вернись к списку задач темы.', `<a class="btn btn-primary" data-link href="${FZ.attr(taskHref(base))}">К задачам темы</a>`)}</div>`;
    }
    const parts = FZ.partsForTask(task);
    const drafts = (FZ.state.progress.drafts || {})[task.id];
    const values = Array.isArray(drafts) ? drafts : parts.map(() => '');
    const st = FZ.taskStatus(task.id);
    const numericLike = parts.some((p) => !p.choices && (p.answers || []).some((a) => /^[-+]?\d/.test(a)));
    const fields = parts.map((p, i) => {
      const label = p.label === 'Выберите утверждение' ? 'Выберите верное утверждение' : p.label;
      if (Array.isArray(p.choices) && p.choices.length) {
        return `<div class="answer-field" data-part-field="${i}">
          <div class="field-label">${h(label)}</div>
          <div class="choice-row" role="group" aria-label="${FZ.attr(label)}">${p.choices.map((c) => `<button type="button" class="choice-btn ${values[i] === c ? 'is-active' : ''}" data-choice="${i}" data-value="${FZ.attr(c)}" aria-pressed="${values[i] === c}">${h(c)}</button>`).join('')}</div>
        </div>`;
      }
      return `<label class="answer-field" data-part-field="${i}">
        <span class="field-label">${h(label)}${p.unit ? ` <span class="unit">· ${h(p.unit)}</span>` : ''}</span>
        <span class="input-unit-wrap"><input class="input task-answer-input" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-part="${i}" placeholder="Введи ответ${p.unit ? ' (' + FZ.attr(p.unit) + ')' : ''}…" value="${FZ.attr(values[i] || '')}" /><span class="unit-suffix mono">${h(p.unit || '')}</span></span>
      </label>`;
    }).join('');
    const refLine = task.ref ? `<p class="task-ref small muted">${icon('bookOpen', 14)} Источник: ${h(task.ref)}</p>` : '';
    const figs = (task.figures || []).map((f) => `<figure class="task-figure"><img src="${FZ.attr(f.src)}" alt="${FZ.attr(f.alt || 'Рисунок к задаче')}" loading="lazy" />${f.alt ? `<figcaption>${h(f.alt)}</figcaption>` : ''}</figure>`).join('');
    return `<div class="page-enter">
      ${FZ.backLink('К списку задач', taskHref(base))}
      <article class="task-detail panel" data-task-detail data-task-id="${FZ.attr(task.id)}" data-topic-id="${FZ.attr(meta.id)}">
        <div class="task-detail-top">
          <div class="row-wrap gap-sm"><span class="chip chip-orange">${meta.grade} класс</span><span class="chip">${FZ.typeLabel(task.type)}</span><span class="chip">${FZ.diffLabel(task.difficulty)}</span><span class="chip chip-mono" data-status-chip>${FZ.STATUS_LABEL[st]}</span></div>
          <div class="row">${FZ.starBtn('tasks', task.id, 'Задача в избранном')}</div>
        </div>
        <h1 class="task-title">${h(task.title)}</h1>
        <p class="task-topic small muted">${h(meta.title)} · ${h(meta.formula)}</p>
        <div class="task-condition text-block">${FZ.nl(task.condition)}</div>
        ${figs}
        <hr class="divider" />
        <form class="task-form" data-task-form autocomplete="off" novalidate>
          <div class="answer-fields">${fields}</div>
          <div class="task-form-actions">
            <button type="submit" class="btn btn-primary btn-lg" data-task-submit>${icon('check', 19)}<span>Проверить ответ</span></button>
            ${task.hint ? `<button type="button" class="btn btn-ghost" data-task-hint>${icon('lightbulb', 17)}<span>Подсказка</span></button>` : ''}
            <button type="button" class="btn btn-ghost" data-task-solution>${icon('eye', 17)}<span>Показать решение</span></button>
            <a class="btn btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tutor', askTask: task.id, askTopic: meta.id }))}">${icon('sparkles', 17)}<span>Разобрать с помощником</span></a>
          </div>
          <div data-task-feedback aria-live="polite"></div>
        </form>
        ${task.hint ? `<div class="callout callout-tip task-hint" data-hint-box hidden>${icon('lightbulb', 19)}<div><b>Подсказка.</b> ${FZ.nl(task.hint)}</div></div>` : ''}
        <div class="task-solution" data-solution-box hidden>
          <div class="solution-head"><span class="eyebrow">Полное решение</span>${(task.acceptableAnswers || []).length ? `<span class="chip chip-lime mono">Ответ: ${h(task.acceptableAnswers[0])}</span>` : ''}</div>
          <p class="text-block">${FZ.nl(task.solution || '')}</p>
        </div>
        ${refLine}
      </article>
      <div class="row-wrap mt-2">
        <a class="btn btn-ghost btn-sm" data-link href="${FZ.attr(taskHref(base))}">${icon('arrow-left', 15)}<span>Все задачи темы</span></a>
        <a class="btn btn-ghost btn-sm" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tasks', grade: meta.grade }))}">${icon('grid', 15)}<span>Другие темы ${meta.grade} класса</span></a>
      </div>
    </div>`;
  }

  /* ================= монтаж карточки задачи ================= */
  function mountTaskDetail(root, route, meta, bank) {
    const card = root.querySelector('[data-task-detail]');
    if (!card) return;
    const taskId = card.dataset.taskId;
    const task = bank.find((t) => t.id === taskId);
    if (!task) return;
    const parts = FZ.partsForTask(task);
    const P = FZ.state.progress;
    const uid = task.id;
    const form = card.querySelector('[data-task-form]');
    const feedback = card.querySelector('[data-task-feedback]');
    const submitBtn = card.querySelector('[data-task-submit]');
    const hintBox = card.querySelector('[data-hint-box]');
    const solBox = card.querySelector('[data-solution-box]');
    const hintBtn = card.querySelector('[data-task-hint]');
    const solBtn = card.querySelector('[data-task-solution]');
    let values = (Array.isArray(P.drafts[uid]) ? P.drafts[uid].slice() : parts.map(() => ''));
    while (values.length < parts.length) values.push('');
    const already = P.solved[uid];
    let solvedNow = !!already;

    function saveDraft() { P.drafts[uid] = values.slice(); FZ.save.progress(); }
    function syncChoiceActive() {
      card.querySelectorAll('.choice-btn').forEach((b) => {
        const on = values[Number(b.dataset.choice)] === b.dataset.value;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    card.querySelectorAll('.task-answer-input').forEach((inp) => {
      inp.addEventListener('input', () => { values[Number(inp.dataset.part)] = inp.value; inp.classList.remove('field-bad'); saveDraft(); });
    });
    card.querySelectorAll('.choice-btn').forEach((b) => {
      b.addEventListener('click', () => {
        if (solvedNow) return;
        values[Number(b.dataset.choice)] = b.dataset.value;
        syncChoiceActive(); saveDraft();
      });
    });
    if (already) {
      card.querySelectorAll('input, .choice-btn').forEach((el) => { el.disabled = true; });
      feedback.innerHTML = `<div class="callout callout-ok mt-2">${icon('checkCircle', 19)}<div><b>Эта задача уже решена.</b> Можно посмотреть решение ниже или перейти к следующей.</div></div>`;
    }
    if (hintBtn && hintBox) {
      if (P.hints[uid]) { hintBox.hidden = false; hintBtn.classList.add('is-used'); }
      hintBtn.addEventListener('click', () => {
        const show = hintBox.hidden;
        hintBox.hidden = !show;
        if (show) { P.hints[uid] = true; FZ.save.progress(); hintBtn.classList.add('is-used'); }
      });
    }
    if (solBtn && solBox) {
      if (P.viewed[uid]) { solBox.hidden = false; solBtn.innerHTML = icon('eye', 17) + '<span>Скрыть решение</span>'; }
      solBtn.addEventListener('click', () => {
        const show = solBox.hidden;
        solBox.hidden = !show;
        solBtn.innerHTML = icon('eye', 17) + `<span>${show ? 'Скрыть решение' : 'Показать решение'}</span>`;
        if (show) { P.viewed[uid] = true; FZ.save.progress(); }
      });
    }
    function nextHref(similar) {
      const base = { grade: meta.grade, topic: meta.id };
      const unsolved = bank.filter((t) => !P.solved[t.id] && t.id !== uid);
      let next = null;
      if (similar) {
        const same = unsolved.filter((t) => t.type === task.type && t.difficulty === task.difficulty);
        const pool = same.length ? same : unsolved.filter((t) => t.type === task.type);
        if (pool.length) next = pool[Math.floor(Math.random() * pool.length)];
      } else {
        const idx = bank.findIndex((t) => t.id === uid);
        for (let i = 1; i <= bank.length; i++) { const c = bank[(idx + i) % bank.length]; if (!P.solved[c.id]) { next = c; break; } }
      }
      return next ? taskHref(Object.assign({}, base, { task: next.id })) : null;
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (solvedNow) return;
      const clean = values.map((v) => String(v || '').trim());
      if (clean.some((v) => !v)) {
        FZ.toast('Заполни все поля ответа', 'info');
        card.querySelectorAll('.task-answer-input').forEach((inp) => { if (!inp.value.trim()) inp.classList.add('field-bad'); });
        card.querySelectorAll('.choice-row').forEach((row, idx) => { if (!clean[idx]) row.classList.add('field-bad'); });
        return;
      }
      const tries = (P.attempts[uid] || 0) + 1;
      P.attempts[uid] = tries;
      const oks = parts.map((p, i) => FZ.checkValue(clean[i], p));
      const ok = oks.every(Boolean);
      card.querySelectorAll('.field-bad').forEach((el) => el.classList.remove('field-bad'));
      if (ok) {
        solvedNow = true;
        if (!P.solved[uid]) P.solved[uid] = { tries, usedHint: !!P.hints[uid], ts: Date.now() };
        FZ.save.progress();
        card.querySelectorAll('input, .choice-btn').forEach((el) => { el.disabled = true; });
        card.querySelector('[data-status-chip]').textContent = P.solved[uid].usedHint || tries >= 3 ? FZ.STATUS_LABEL.solved_hint : FZ.STATUS_LABEL.solved_clean;
        card.classList.add('is-solved');
        card.classList.remove('celebrate'); void card.offsetWidth; card.classList.add('celebrate');
        if (solBox) solBox.hidden = false;
        if (solBtn) solBtn.innerHTML = icon('eye', 17) + '<span>Скрыть решение</span>';
        const next = nextHref(false), sim = nextHref(true);
        feedback.innerHTML = `<div class="callout callout-ok task-success mt-2">${icon('checkCircle', 22)}<div class="grow">
          <b>Верно! Задача решена${tries === 1 ? ' с первой попытки' : ' за ' + tries + ' ' + FZ.plural(tries, 'попытку', 'попытки', 'попыток')}.</b>
          <div class="row-wrap mt-2">
            ${next ? `<a class="btn btn-sm btn-primary" data-link href="${FZ.attr(next)}">Следующая задача ${icon('arrow-right', 15)}</a>` : ''}
            ${sim ? `<button type="button" class="btn btn-sm btn-ghost" data-go="${FZ.attr(sim)}">${icon('sparkles', 15)}<span>Похожая задача</span></button>` : ''}
            <a class="btn btn-sm btn-ghost" data-link href="${FZ.attr(taskHref({ grade: meta.grade, topic: meta.id }))}">К списку задач</a>
          </div></div></div>`;
        const go = feedback.querySelector('[data-go]');
        if (go) go.addEventListener('click', () => { history.pushState({}, '', go.dataset.go); FZ.onRoute({ scroll: true }); });
        FZ.toast('Верно! +1 решённая задача');
      } else {
        oks.forEach((good, i) => {
          if (good) return;
          const field = card.querySelector(`[data-part-field="${i}"]`);
          if (!field) return;
          const inp = field.querySelector('.task-answer-input');
          const row = field.querySelector('.choice-row');
          if (inp) inp.classList.add('field-bad');
          if (row) row.classList.add('field-bad');
        });
        FZ.save.progress();
        const hintNote = tries >= 2 && task.hint && hintBox && hintBox.hidden ? ' Можешь открыть подсказку.' : '';
        feedback.innerHTML = `<div class="callout callout-bad mt-2">${icon('xCircle', 19)}<div><b>Пока неверно.</b> Проверь единицы измерения, знак и округление. Попытка №${tries}.${hintNote} ${task.hint ? '' : 'Можно открыть решение и разобрать ход.'}</div></div>`;
        card.querySelectorAll('input:not([disabled])').forEach((inp) => { if (inp.classList.contains('field-bad')) inp.focus(); });
      }
    });
  }

  /* ================= прогресс ================= */
  function statsView() {
    const P = FZ.state.progress;
    const topics = D.practiceTopics;
    const totalAll = topics.reduce((a, t) => a + t.count, 0);
    const solvedMap = P.solved || {};
    const perTopic = {};
    topics.forEach((t) => { perTopic[t.id] = { clean: 0, hint: 0, total: t.count, attempts: 0 }; });
    Object.keys(P.attempts || {}).forEach((id) => {
      const tid = id.split('-source-')[0];
      if (perTopic[tid]) perTopic[tid].attempts += P.attempts[id];
    });
    Object.keys(solvedMap).forEach((id) => {
      const tid = id.split('-source-')[0];
      if (!perTopic[tid]) return;
      const s = solvedMap[id];
      if (s.usedHint || s.tries >= 3) perTopic[tid].hint++; else perTopic[tid].clean++;
    });
    let solvedTotal = 0, cleanTotal = 0, hintTotal = 0;
    topics.forEach((t) => { const x = perTopic[t.id]; solvedTotal += x.clean + x.hint; cleanTotal += x.clean; hintTotal += x.hint; });
    const pct = totalAll ? solvedTotal / totalAll * 100 : 0;
    const inProgress = topics.filter((t) => { const x = perTopic[t.id]; return x.clean + x.hint > 0 && x.clean + x.hint < x.total; });
    const mastered = topics.filter((t) => { const x = perTopic[t.id]; return x.clean + x.hint >= x.total && x.total > 0; });
    const notStarted = topics.filter((t) => { const x = perTopic[t.id]; return x.clean + x.hint === 0; });
    const totalAttempts = Object.values(P.attempts || {}).reduce((a, b) => a + b, 0);
    const legend = [
      ['untouched', 'Без попыток'],
      ['wrong', 'Есть попытка, задача не решена'],
      ['solved_hint', 'Решено с подсказкой или с 3-й попытки и позже'],
      ['solved_clean', 'Верно за 1–2 попытки без подсказки'],
    ];
    const topicMini = (t, withPct) => {
      const x = perTopic[t.id]; const s = x.clean + x.hint; const p = x.total ? Math.round(s / x.total * 100) : 0;
      return `<a class="progress-topic" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tasks', grade: t.grade, topic: t.id }))}">
        <div class="between"><div><span class="chip chip-mono">${t.grade} класс</span><h3>${h(t.id.startsWith('literature-') ? 'Дополнительная практика' : t.title)}</h3></div><span class="topic-arrow">${icon('arrow-right', 18)}</span></div>
        ${withPct ? `<div class="pick-bar mt-1"><div class="bar"><i style="width:${p}%"></i></div><span class="mono small">${s} / ${x.total} · ${p}%</span></div><p class="small muted mt-1">Без подсказки: ${x.clean} · с подсказкой или с 3-й попытки: ${x.hint} · осталось: ${x.total - s}</p>` : `<p class="small muted mt-1">${x.total} ${FZ.plural(x.total, 'задача', 'задачи', 'задач')} · пока не начато</p>`}
      </a>`;
    };
    return `<div class="page-enter">
      ${FZ.backLink('К разделам практики', { section: 'practice' })}
      <section class="progress-hero panel">
        <div class="progress-hero-main">
          <div class="eyebrow">Прогресс · общая статистика</div>
          <h1 class="page-title mt-1">Твой прогресс в физике</h1>
          <p class="page-sub">Считаются только задачи с автоматической проверкой. Цветные метки показывают, как именно задача была решена — честно и без поблажек.</p>
          <div class="legend-row">${legend.map(([k, txt]) => `<span class="legend-item"><span class="status-dot ${k}"></span>${h(txt)}</span>`).join('')}</div>
        </div>
        <div class="progress-score">
          <div class="mono small muted">РЕШЕНО В ЗАДАЧНИКЕ</div>
          <div class="score-big"><b>${solvedTotal}</b><span>/ ${totalAll.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')}</span></div>
          <div class="bar big"><i style="width:${pct.toFixed(1)}%"></i></div>
          <div class="between small"><span>Выполнено ${pct.toFixed(1)}%</span><span>Попыток: ${totalAttempts}</span></div>
          <div class="score-mini"><span>Без подсказок <b>${cleanTotal}</b></span><span>С подсказкой <b>${hintTotal}</b></span></div>
        </div>
      </section>

      <div class="stat-cards">
        <div class="stat-card"><span class="stat-ico tone-lime">${icon('checkCircle', 20)}</span><div><b>${solvedTotal}</b><span>решено задач</span></div></div>
        <div class="stat-card"><span class="stat-ico tone-orange">${icon('target', 20)}</span><div><b>${inProgress.length}</b><span>тем в процессе</span></div></div>
        <div class="stat-card"><span class="stat-ico tone-blue">${icon('trophy', 20)}</span><div><b>${mastered.length}</b><span>освоено наборов</span></div></div>
        <div class="stat-card"><span class="stat-ico tone-pink">${icon('zap', 20)}</span><div><b>${notStarted.length}</b><span>тем впереди</span></div></div>
      </div>

      <div class="section-label"><span class="num">01</span> В процессе выполнения <span class="muted small">(${inProgress.length})</span></div>
      ${inProgress.length ? `<div class="progress-list">${inProgress.map((t) => topicMini(t, true)).join('')}</div>` : FZ.emptyState('flask', 'Пока нет тем в работе', 'Открой задачник и реши первую задачу — здесь появится твой прогресс.', `<a class="btn btn-primary btn-sm" data-link href="?section=practice&tab=tasks">Открыть задачник</a>`)}

      ${mastered.length ? `<div class="section-label"><span class="num">02</span> Освоенные наборы <span class="muted small">(${mastered.length})</span></div><div class="progress-list">${mastered.map((t) => topicMini(t, true)).join('')}</div>` : ''}

      <div class="section-label"><span class="num">${mastered.length ? '03' : '02'}</span> Ещё не начатые темы <span class="muted small">(${notStarted.length})</span></div>
      ${notStarted.length ? `<div class="progress-list">${notStarted.map((t) => topicMini(t, false)).join('')}</div>` : `<div class="callout callout-ok">${icon('trophy', 19)}<div>Ты открыл все темы задачника. Невероятно!</div></div>`}

      <div class="between mt-4">
        <p class="small muted">${FZ.Auth && FZ.Auth.isLoggedIn() ? 'Прогресс сохраняется в аккаунте и синхронизируется между устройствами.' : 'В гостевом режиме прогресс хранится только в этом браузере — войди в аккаунт, чтобы синхронизировать его.'}</p>
        <button type="button" class="btn btn-sm btn-ghost" data-action="reset-progress">${icon('trash', 15)}<span>Сбросить прогресс задачника</span></button>
      </div>
    </div>`;
  }

  /* ================= вход в раздел ================= */
  FZ.views.practice = function (route) {
    const tab = route.tab;
    if (!tab) return practiceMenu();
    if (tab === 'tutor') return FZ.views.tutor ? FZ.views.tutor(route) : practiceMenu();
    if (tab === 'stats') return statsView();
    if (tab === 'tasks') {
      if (!route.topic) return topicChooser(route);
      const meta = FZ.findPracticeTopic(route.topic);
      if (!meta) return `<div class="page-enter">${FZ.backLink('К темам задачника', { section: 'practice', tab: 'tasks' })}${FZ.emptyState('search', 'Набор не найден', 'Такой темы нет в задачнике. Выбери другую.', `<a class="btn btn-primary" data-link href="?section=practice&tab=tasks">К темам</a>`)}</div>`;
      if (FZ.ui.bankError && FZ.ui.bankError.topicId === meta.id) {
        const err = FZ.ui.bankError.msg; FZ.ui.bankError = null;
        return `<div class="page-enter">${FZ.backLink('К темам задачника', { section: 'practice', tab: 'tasks', grade: meta.grade })}${FZ.emptyState('alert', 'Банк задач не загрузился', err + '. Проверь, что файлы папки bank доступны, и попробуй ещё раз.', `<button type="button" class="btn btn-primary" data-action="retry-bank">Повторить</button>`)}</div>`;
      }
      const bank = FZ.bank(meta.id);
      if (!bank) {
        FZ.loadBank(meta.id).then(() => { if (FZ.current && FZ.current.section === 'practice' && FZ.current.topic === meta.id) FZ.rerender(); }).catch((e) => { FZ.ui.bankError = { topicId: meta.id, msg: e.message || 'Ошибка загрузки' }; FZ.rerender(); });
        return `<div class="page-enter">${FZ.backLink('К темам задачника', { section: 'practice', tab: 'tasks', grade: meta.grade })}<div class="panel"><div class="loading-row"><span class="spinner"></span><span>Загружаем банк задач «${h(meta.title)}»…</span></div></div></div>`;
      }
      if (route.task) return taskDetail(route, meta, bank);
      return taskList(route, meta, bank);
    }
    return practiceMenu();
  };

  FZ.mounts.practice = function (root, route) {
    if (route.tab === 'tutor' && FZ.mounts.tutor) { FZ.mounts.tutor(root, route); return; }
    if (route.tab === 'tasks' && route.topic) {
      const meta = FZ.findPracticeTopic(route.topic);
      const bank = FZ.bank(route.topic);
      if (meta && bank && route.task) mountTaskDetail(root, route, meta, bank);
      const rand = root.querySelector('[data-action="random-task"]');
      if (rand && bank && meta) rand.addEventListener('click', () => {
        const pool = bank.filter((t) => !FZ.state.progress.solved[t.id]);
        const arr = pool.length ? pool : bank;
        const pick = arr[Math.floor(Math.random() * arr.length)];
        const params = Object.assign({}, FZ.parseQuery(), { task: pick.id });
        FZ.go(params);
      });
    }
  };
})();
