/* ФИЗИУМ — раздел «Теория»: темы, законы, формулы, термины, лаборатории, разборы ОГЭ/ЕГЭ */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;
  FZ.mounts = FZ.mounts || {};

  const GRADES = [7, 8, 9, 10, 11];
  const CAT_LABEL = {};
  (D.formulaCategories || []).forEach((c) => { CAT_LABEL[c.id] = c.label; });

  function gradePills(active, makeHref, counts) {
    return GRADES.map((g) => {
      const on = String(active) === String(g);
      const c = counts ? `<span class="count">${counts[g] || 0}</span>` : '';
      return `<a class="pill ${on ? 'is-active' : ''}" data-link href="${FZ.attr(makeHref(g))}">${g} класс${c}</a>`;
    }).join('');
  }

  /* ================= меню теории ================= */
  function theoryMenu() {
    const st = FZ.stats || {};
    const tiles = [
      { id: 'topics', tone: 'orange', ico: 'bookOpen', title: 'Темы', desc: 'Коротко о главном, законы, примеры из жизни, термины и тренажёр.', meta: `${st.totalTopics || 50} тем · 7–11 классы` },
      { id: 'formulas', tone: 'paper', ico: 'scale', title: 'Формулы', desc: '79 карточек: формула, смысл величин, условия применимости и вывод.', meta: `${st.totalFormulas || 79} формул` },
      { id: 'glossary', tone: 'lime', ico: 'layers', title: 'Термины', desc: 'Словарь понятий с полным объяснением и примером из жизни.', meta: `${st.totalTerms || 62} термина` },
      { id: 'labs', tone: 'soft', ico: 'flask', title: 'Лаборатории', desc: '11 виртуальных опытов: меняй параметры и смотри, что происходит.', meta: `${st.totalLabs || 11} опытов` },
      { id: 'exams', tone: 'blue', ico: 'target', title: 'ОГЭ и ЕГЭ', desc: 'Разборы реальных форматов: дано, обоснование, решение по шагам, критерии.', meta: `${(D.exams || []).length} разборов` },
    ];
    return `<div class="page-enter">
      ${FZ.backLink('В главное меню', {})}
      ${FZ.pageHead({
        eyebrow: 'Раздел 01 · Теория',
        title: 'Теория физики',
        sub: 'Сначала — суть, потом — формулы. Каждая тема разложена по полочкам: главное, законы, живые примеры, термины, тренировка и экзамен.',
        tone: 'lime',
        aside: `<div class="head-art">${icon('book', 66)}<span class="head-art-chip mono">F = ma</span></div>`
      })}
      <div class="hub-grid">
        ${tiles.map((t, i) => `<a class="hub-card tone-${t.tone}" data-link href="?section=theory&tab=${t.id}">
          <div class="hub-top"><span class="hub-ico">${icon(t.ico, 26)}</span><span class="hub-num mono">0${i + 1}</span></div>
          <h3 class="hub-title">${h(t.title)}</h3>
          <p class="hub-desc">${h(t.desc)}</p>
          <div class="hub-foot"><span class="mono">${h(t.meta)}</span><span class="hub-arrow">${icon('arrow-right', 18)}</span></div>
        </a>`).join('')}
      </div>
      <div class="quick-strip panel panel-flat">
        <div><div class="eyebrow">Быстрый старт</div><h3 class="quick-title">Открыть темы класса</h3></div>
        <div class="pill-row">${GRADES.map((g) => `<a class="pill" data-link href="?section=theory&tab=topics&grade=${g}">${g} класс ${icon('chevron-right', 14)}</a>`).join('')}</div>
      </div>
    </div>`;
  }

  /* ================= список тем ================= */
  function topicsView(route) {
    const grade = GRADES.includes(Number(route.grade)) ? Number(route.grade) : 7;
    const q = (route.q || '').trim().toLowerCase().replace(/ё/g, 'е');
    const all = D.curriculum[String(grade)] || [];
    const counts = {};
    GRADES.forEach((g) => { counts[g] = (D.curriculum[String(g)] || []).length; });
    const list = all.filter((t) => {
      if (!q) return true;
      const hay = [t.name, t.summary, t.keyFormula, t.detailedTheory, ...(t.laws || []).flatMap((l) => [l.name, l.statement, l.realWorldExample])].join(' ').toLowerCase().replace(/ё/g, 'е');
      return hay.includes(q);
    });
    return `<div class="page-enter">
      ${FZ.backLink('К разделам теории', { section: 'theory' })}
      ${FZ.pageHead({
        eyebrow: 'Теория · Темы',
        title: 'Темы курса',
        sub: 'Выбери класс и тему. Внутри — главное, законы с формулами, живые примеры, термины, тренировка и разбор ОГЭ/ЕГЭ.',
        aside: `<div class="head-grade"><b>${grade}</b><span>класс</span></div>`
      })}
      <div class="filter-panel panel panel-flat">
        <div class="pill-row">${gradePills(grade, (g) => `?section=theory&tab=topics&grade=${g}`, counts)}</div>
        <div class="search-box">
          ${icon('search', 18)}
          <input class="input" type="search" data-search-input data-autofocus placeholder="Поиск по темам и законам…" value="${FZ.attr(route.q || '')}" aria-label="Поиск по темам" />
        </div>
      </div>
      ${q ? `<p class="small muted mt-2">По запросу «${h(route.q)}» найдено: <b>${list.length}</b></p>` : ''}
      ${list.length ? `<div class="topic-grid mt-2">
        ${list.map((t, i) => {
          const inter = FZ.interactiveForCurriculum(t);
          const hasTrain = (inter && (D.interactiveTraining[inter.id] || []).length) || (D.curriculumTraining[t.id] || []).length;
          return `<a class="topic-card" data-link href="?section=theory&grade=${grade}&topic=${t.id}&part=overview">
            <span class="topic-num mono">${String(i + 1).padStart(2, '0')}</span>
            <div class="topic-main">
              <div class="row-wrap gap-sm">
                <span class="chip chip-orange">${grade} класс</span>
                ${t.labId ? `<span class="chip">${icon('flask', 13)} лаборатория</span>` : ''}
                ${hasTrain ? `<span class="chip">${icon('checkCircle', 13)} тренажёр</span>` : ''}
              </div>
              <h3>${h(t.name)}</h3>
              <p class="clamp2">${h(t.summary)}</p>
              <div class="topic-formula mono">${h(t.keyFormula || '')}</div>
            </div>
            <span class="topic-arrow">${icon('arrow-right', 20)}</span>
          </a>`;
        }).join('')}
      </div>` : FZ.emptyState('search', 'Ничего не нашлось', 'Попробуй другое слово или сбрось поиск — например, «давление», «ток» или «линзы».', `<a class="btn btn-sm btn-primary" data-link href="?section=theory&tab=topics&grade=${grade}">Сбросить поиск</a>`)}
    </div>`;
  }

  /* ================= карточка темы ================= */
  function availableParts(cur, inter) {
    const terms = FZ.termsForTopic(cur || inter);
    const tasks = (inter && (D.interactiveTraining[inter.id] || []).length ? D.interactiveTraining[inter.id] : null) || (cur ? D.curriculumTraining[cur.id] || [] : []);
    const exam = inter ? D.exams.find((e) => e.id === inter.id) : null;
    const labId = (inter && inter.labId) || (cur && cur.labId) || null;
    return {
      terms, tasks, exam, labId,
      parts: [
        { id: 'overview', label: 'Главное', ico: 'bookOpen' },
        { id: 'laws', label: 'Законы', ico: 'scale' },
        { id: 'examples', label: 'Примеры', ico: 'lightbulb' },
        terms.length ? { id: 'terms', label: 'Термины', ico: 'layers' } : null,
        tasks.length ? { id: 'tasks', label: 'Тренировка', ico: 'target' } : null,
        exam ? { id: 'exam', label: 'Разбор ' + exam.examType, ico: 'medal' } : null,
        labId ? { id: 'lab', label: 'Лаборатория', ico: 'flask' } : null
      ].filter(Boolean)
    };
  }

  function topicDetail(route) {
    const gradeParam = GRADES.includes(Number(route.grade)) ? Number(route.grade) : null;
    let cur = FZ.findCurriculum(route.topic);
    let inter = cur ? FZ.interactiveForCurriculum(cur) : FZ.findInteractive(route.topic);
    if (!cur && inter) cur = (D.curriculum[String(inter.grade)] || []).find((t) => t.interactiveTopicId === inter.id) || null;
    if (!cur && !inter) {
      return `<div class="page-enter">${FZ.backLink('К темам', { section: 'theory', tab: 'topics', grade: gradeParam || 7 })}${FZ.emptyState('search', 'Тема не найдена', 'Возможно, ссылка устарела. Выбери тему из списка.', `<a class="btn btn-primary" data-link href="?section=theory&tab=topics&grade=${gradeParam || 7}">К списку тем</a>`)}</div>`;
    }
    const grade = cur ? cur.grade : inter.grade;
    const title = cur ? cur.name : inter.title;
    const favKind = 'topics';
    const favId = cur ? cur.id : inter.id;
    const { parts, terms, tasks, exam, labId } = availableParts(cur, inter);
    let part = route.part || route.tab || (route.lab === '1' ? 'lab' : 'overview');
    if (part === 'lab' && !labId) part = 'overview';
    if (!parts.some((p) => p.id === part)) part = 'overview';
    const base = { section: 'theory', grade, topic: cur ? cur.id : inter.id };
    const partHref = (p) => FZ.qs(Object.assign({}, base, { part: p }));
    const topicHref = (p) => FZ.qs(Object.assign({}, base, { part: p }));

    let body = '';

    if (part === 'overview') {
      const summary = cur ? cur.summary : inter.description;
      const formula = cur ? cur.keyFormula : inter.formula;
      const detail = cur ? cur.detailedTheory : '';
      const pTopic = FZ.practiceTopicForCurriculum(cur);
      body = `<section class="panel">
        <div class="panel-head"><h2 class="panel-title">Главное</h2><span class="chip chip-lime mono">суть темы</span></div>
        <p class="lead">${FZ.nl(summary)}</p>
        ${formula ? `<div class="mt-3">${FZ.formulaBlock(formula, 'lime')}</div>` : ''}
        ${detail ? `<details class="fold mt-3"><summary>${icon('bookOpen', 17)} Подробнее о теме</summary><div class="fold-body text-block">${FZ.nl(detail)}</div></details>` : ''}
        ${inter && inter.siUnits ? `<div class="mt-3"><h3 class="mini-title">Величины и единицы</h3><dl class="kv">${inter.siUnits.map((u) => `<dt>${h(u.symbol)}</dt><dd>${h(u.name)} · ${h(u.unit)}</dd>`).join('')}</dl></div>` : ''}
        <div class="row-wrap mt-3">
          <a class="btn btn-primary" data-link href="${FZ.attr(partHref('laws'))}">${icon('scale', 17)}<span>Разобрать законы</span></a>
          ${parts.some((p) => p.id === 'lab') ? `<a class="btn btn-ghost" data-link href="${FZ.attr(partHref('lab'))}">${icon('flask', 17)}<span>Открыть лабораторию</span></a>` : ''}
          ${pTopic ? `<a class="btn btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tasks', grade, topic: pTopic.id }))}">${icon('flask', 17)}<span>Решать задачи</span></a>` : ''}
        </div>
      </section>`;
    }

    if (part === 'laws') {
      const laws = (cur && cur.laws) || [];
      if (laws.length) {
        const activeIdx = FZ.clamp(Number(route.law) || 0, 0, laws.length - 1);
        const law = laws[activeIdx];
        body = `<section class="panel">
          <div class="panel-head"><h2 class="panel-title">Законы темы</h2><span class="chip mono">${laws.length} ${FZ.plural(laws.length, 'закон', 'закона', 'законов')}</span></div>
          <div class="pill-row mb-2">${laws.map((l, i) => `<a class="pill ${i === activeIdx ? 'is-active' : ''}" data-link href="${FZ.attr(FZ.qs(Object.assign({}, base, { part: 'laws', law: i })))}">${h(l.name)}</a>`).join('')}</div>
          <article class="law-article">
            <h3 class="law-name">${h(law.name)}</h3>
            <p class="text-block"><b>Формулировка.</b> ${FZ.nl(law.statement)}</p>
            ${law.formula ? FZ.formulaBlock(law.formula, 'blue') : ''}
            <p class="text-block"><b>Физический смысл.</b> ${FZ.nl(law.physicalMeaning)}</p>
            ${law.variablesExplanation ? `<details class="fold mt-2"><summary>Величины и единицы</summary><div class="fold-body text-block">${FZ.nl(law.variablesExplanation)}</div></details>` : ''}
            ${law.realWorldExample ? `<div class="callout callout-tip mt-2">${icon('lightbulb', 19)}<div><b>Где это применяется.</b> ${FZ.nl(law.realWorldExample)}</div></div>` : ''}
          </article>
          ${cur && cur.detailedTheory ? `<details class="fold mt-3"><summary>Подробнее о теме</summary><div class="fold-body text-block">${FZ.nl(cur.detailedTheory)}</div></details>` : ''}
        </section>`;
      } else if (inter) {
        body = `<section class="panel">
          <div class="panel-head"><h2 class="panel-title">Как работает</h2><span class="chip mono">${grade} класс</span></div>
          <p class="lead">${FZ.nl(inter.description)}</p>
          ${FZ.formulaBlock(inter.formula, 'blue')}
          <h3 class="mini-title mt-3">Величины и единицы</h3>
          <dl class="kv">${inter.siUnits.map((u) => `<dt>${h(u.symbol)}</dt><dd>${h(u.name)} · ${h(u.unit)}</dd>`).join('')}</dl>
        </section>`;
      } else {
        body = FZ.emptyState('scale', 'Законов пока нет', 'Загляни в раздел «Главное» — там собрана основная информация по теме.');
      }
    }

    if (part === 'examples') {
      const sits = (inter && inter.problemSituations) || [];
      const activeSit = FZ.clamp(Number(route.sit) || 0, 0, Math.max(0, sits.length - 1));
      const sit = sits[activeSit];
      const devices = (D.catalog || []).filter((d) => (d.topics || []).includes(cur ? cur.id : ''));
      const hasAnything = (cur && cur.lifehack) || sits.length || devices.length;
      body = hasAnything ? `<div class="stack">
        ${cur && cur.lifehack ? `<section class="callout callout-tip big-tip">${icon('lightbulb', 22)}<div><div class="eyebrow">Лайфхак</div><p class="mt-1">${FZ.nl(cur.lifehack)}</p></div></section>` : ''}
        ${devices.length ? `<section class="panel">
          <div class="panel-head"><h2 class="panel-title">Применение в технике</h2><span class="chip mono">${devices.length} ${FZ.plural(devices.length, 'устройство', 'устройства', 'устройств')}</span></div>
          <div class="link-cards">${devices.map((d, i) => `<a class="link-card" data-link href="${FZ.attr(FZ.qs({ section: 'catalog', topic: d.id, part: 'about' }))}">
            <span class="lc-num mono">${String(i + 1).padStart(2, '0')}</span><span class="lc-title">${h(d.title)}</span><span class="lc-arrow">${icon('arrow-up-right', 18)}</span>
          </a>`).join('')}</div>
        </section>` : ''}
        ${sits.length ? `<section class="panel">
          <div class="panel-head"><h2 class="panel-title">Ситуации из жизни</h2><span class="chip mono">${sits.length} ${FZ.plural(sits.length, 'вопрос', 'вопроса', 'вопросов')}</span></div>
          <div class="pill-row mb-2">${sits.map((s, i) => `<a class="pill ${i === activeSit ? 'is-active' : ''}" data-link href="${FZ.attr(FZ.qs(Object.assign({}, base, { part: 'examples', sit: i })))}">${h(s.title)}</a>`).join('')}</div>
          ${sit ? `<article class="situation">
            <div class="eyebrow">${h(sit.angleLabel || 'Ситуация')}</div>
            <h3 class="law-name mt-1">${h(sit.title)}</h3>
            <p class="text-block">${FZ.nl(sit.situation)}</p>
            <div class="callout callout-question">${icon('target', 19)}<div><b>Вопрос.</b> ${FZ.nl(sit.question)}</div></div>
            <details class="fold mt-2"><summary>Показать объяснение</summary><div class="fold-body">
              <p class="text-block">${FZ.nl(sit.explanation)}</p>
              ${sit.lifehack ? `<div class="callout callout-tip mt-2">${icon('lightbulb', 18)}<div><b>Лайфхак.</b> ${FZ.nl(sit.lifehack)}</div></div>` : ''}
            </div></details>
          </article>` : ''}
        </section>` : ''}
      </div>` : FZ.emptyState('lightbulb', 'Примеров пока нет', 'Открой тренировку или лабораторию этой темы.');
    }

    if (part === 'terms') {
      body = `<section class="panel">
        <div class="panel-head"><h2 class="panel-title">Термины темы</h2><span class="chip mono">${terms.length} ${FZ.plural(terms.length, 'понятие', 'понятия', 'понятий')}</span></div>
        <div class="term-list">${terms.map((t) => `<article class="term-row">
          <div class="between"><h3>${h(t.term)}</h3>${FZ.starBtn('terms', t.id, 'Сохранить определение «' + t.term + '»')}</div>
          <p class="text-block">${FZ.nl(t.shortDefinition)}</p>
          ${t.formula ? `<div class="mt-1">${FZ.formulaBlock(t.formula, 'lime')}</div>` : ''}
          ${t.unit ? `<p class="small muted mt-1">Единица измерения — ${h(t.unit)}</p>` : ''}
          <details class="fold mt-2"><summary>Полное объяснение и пример</summary><div class="fold-body">
            <p class="text-block">${FZ.nl(t.fullExplanation)}</p>
            ${t.realWorldExample ? `<div class="callout callout-tip mt-2">${icon('lightbulb', 18)}<div>${FZ.nl(t.realWorldExample)}</div></div>` : ''}
          </div></details>
        </article>`).join('')}</div>
      </section>`;
    }

    if (part === 'tasks') {
      FZ.ui.trainer = { tasks, title, topicId: cur ? cur.id : null, practiceTopicId: (FZ.practiceTopicForCurriculum(cur) || {}).id || null, grade };
      body = `<section class="panel">
        <div class="panel-head"><h2 class="panel-title">Тренировка</h2><span class="chip chip-lime mono">${tasks.length} ${FZ.plural(tasks.length, 'задача', 'задачи', 'задач')}</span></div>
        <p class="sec-sub mb-2">Решай по одной. Ответ проверяется сразу, а разбор можно открыть в любой момент.</p>
        <div data-trainer></div>
      </section>`;
    }

    if (part === 'exam' && exam) {
      body = renderExam(exam);
    }

    if (part === 'lab' && labId) {
      const labMeta = FZ.labsList().find((x) => x.labId === labId);
      const labTitle = labMeta ? labMeta.title : title;
      FZ.ui.labId = labId;
      body = `<section class="panel lab-panel">
        <div class="panel-head">
          <div><div class="eyebrow">Виртуальная лаборатория</div><h2 class="panel-title mt-1">${h(labTitle)}</h2><p class="sec-sub">${h(labMeta ? labMeta.desc : '')}</p></div>
          <a class="btn btn-sm btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tutor', askLab: labId }))}">${icon('sparkles', 16)}<span>Спросить помощника об опыте</span></a>
        </div>
        <div data-lab-root data-lab="${FZ.attr(labId)}">${FZ.Labs ? FZ.Labs.shell(labId) : ''}</div>
      </section>`;
    }

    return `<div class="page-enter">
      ${FZ.backLink('К темам ' + grade + ' класса', { section: 'theory', tab: 'topics', grade })}
      <header class="topic-hero">
        <div class="topic-hero-main">
          <div class="row-wrap gap-sm">
            <span class="chip chip-orange">${grade} класс</span>
            ${inter ? `<span class="chip">${icon('sparkles', 13)} интерактивная тема</span>` : ''}
            ${labId ? `<span class="chip">${icon('flask', 13)} есть лаборатория</span>` : ''}
          </div>
          <h1 class="page-title">${h(title)}</h1>
          ${cur && cur.keyFormula ? `<pre class="topic-hero-formula mono">${h(cur.keyFormula)}</pre>` : ''}
        </div>
        <div class="topic-hero-side">${FZ.starBtn(favKind, favId, 'Тема в избранном')}</div>
      </header>
      <nav class="tabs" aria-label="Разделы темы">
        ${parts.map((p) => `<a class="tab ${p.id === part ? 'is-active' : ''}" data-link href="${FZ.attr(partHref(p.id))}">${icon(p.ico, 16)}<span>${h(p.label)}</span></a>`).join('')}
      </nav>
      <div class="topic-body">${body}</div>
    </div>`;
  }

  /* ================= тренажёр (теория) ================= */
  function initTrainer(root, cfg) {
    const tasks = cfg.tasks || [];
    if (!tasks.length) return;
    let index = 0, solved = 0, state = 'answering', attempts = 0;
    let answer = '';
    function render() {
      if (index >= tasks.length) {
        const all = solved === tasks.length;
        const msg = all ? 'Идеально! Все задачи решены верно.' : solved >= Math.ceil(tasks.length * 0.6) ? 'Хороший результат. Ещё немного практики — и будет отлично.' : 'Есть над чем поработать. Перечитай разборы и попробуй ещё раз.';
        root.innerHTML = `<div class="trainer-result">
          <div class="tr-emoji">${all ? '🏆' : solved > 0 ? '💪' : '📘'}</div>
          <h3 class="panel-title">Тренировка завершена</h3>
          <p class="tr-score"><b>${solved}</b> из ${tasks.length} верно</p>
          <p class="muted">${msg}</p>
          <div class="row-wrap mt-2" style="justify-content:center">
            <button type="button" class="btn btn-primary" data-tr="restart">${icon('rotate', 17)}<span>Пройти ещё раз</span></button>
            ${cfg.practiceTopicId ? `<a class="btn btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tasks', grade: cfg.grade, topic: cfg.practiceTopicId }))}">${icon('flask', 17)}<span>Больше задач по теме</span></a>` : ''}
          </div>
        </div>`;
        root.querySelectorAll('[data-tr]').forEach((b) => b.addEventListener('click', () => { index = 0; solved = 0; state = 'answering'; attempts = 0; answer = ''; render(); }));
        return;
      }
      const t = tasks[index];
      root.innerHTML = `<div class="trainer">
        <div class="trainer-top">
          <div class="row"><span class="chip chip-mono">Задача ${index + 1} / ${tasks.length}</span><span class="chip">${FZ.typeLabel(t.type)}</span></div>
          <div class="trainer-dots">${tasks.map((_, i) => `<span class="tr-dot ${i < index ? 'done' : i === index ? 'now' : ''}"></span>`).join('')}</div>
        </div>
        <h3 class="trainer-title">${h(t.title || 'Задача')}</h3>
        <p class="trainer-q text-block">${FZ.nl(t.question)}</p>
        <form class="trainer-form" autocomplete="off">
          <div class="answer-row">
            <input class="input trainer-input" type="text" name="answer" placeholder="${t.type === 'qualitative' ? 'Короткий ответ: например, увеличится…' : 'Введите ответ…'}" value="${FZ.attr(answer)}" ${state === 'correct' ? 'disabled' : ''} aria-label="Ответ" />
            ${state !== 'correct' && state !== 'shown' ? `<button type="submit" class="btn btn-primary">${icon('check', 17)}<span>Проверить</span></button>` : ''}
          </div>
          ${state === 'wrong' ? `<div class="callout callout-bad mt-2">${icon('xCircle', 18)}<div><b>Пока неверно.</b> Попробуй ещё раз или открой разбор — попытка №${attempts + 1}.</div></div>` : ''}
          ${state === 'correct' ? `<div class="callout callout-ok mt-2">${icon('checkCircle', 18)}<div><b>Верно!</b><div class="text-block mt-1">${FZ.nl(t.stepByStepSolution || '')}</div></div></div>` : ''}
          ${state === 'shown' ? `<div class="callout callout-info mt-2">${icon('bookOpen', 18)}<div><b>Разбор.</b><div class="text-block mt-1">${FZ.nl(t.stepByStepSolution || '')}</div>${(t.acceptableAnswers || []).length ? `<div class="small mt-1">Ответ: <b>${h(t.acceptableAnswers[0])}</b></div>` : ''}</div></div>` : ''}
          <div class="trainer-actions">
            ${state === 'correct' || state === 'shown' ? `<button type="button" class="btn btn-primary" data-tr="next">${index + 1 < tasks.length ? 'Следующая задача' : 'Показать результат'} ${icon('arrow-right', 17)}</button>` : `<button type="button" class="btn btn-ghost btn-sm" data-tr="show">${icon('eye', 16)}<span>Показать разбор</span></button>`}
            ${state !== 'correct' && state !== 'shown' ? `<span class="small muted">Ответ проверяется автоматически, с учётом синонимов</span>` : ''}
          </div>
        </form>
      </div>`;
      const form = root.querySelector('.trainer-form');
      const input = root.querySelector('.trainer-input');
      if (input && state !== 'correct') {
        input.addEventListener('input', () => { answer = input.value; });
        input.focus({ preventScroll: true });
      }
      if (form) form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (state === 'correct' || state === 'shown') return;
        const val = input ? input.value : answer;
        if (!val.trim()) { FZ.toast('Сначала впиши ответ', 'info'); return; }
        answer = val;
        attempts++;
        if (FZ.checkText(val, t.acceptableAnswers || [])) { state = 'correct'; solved++; }
        else state = 'wrong';
        render();
      });
      root.querySelectorAll('[data-tr]').forEach((b) => b.addEventListener('click', () => {
        const act = b.dataset.tr;
        if (act === 'next') { index++; state = 'answering'; attempts = 0; answer = ''; render(); }
        if (act === 'show') { state = 'shown'; render(); }
      }));
    }
    render();
  }
  FZ.initTrainer = initTrainer;
  FZ.mounts.theory = function (root, route) {
    if (FZ.ui.trainer) {
      const el = root.querySelector('[data-trainer]');
      if (el) initTrainer(el, FZ.ui.trainer);
      FZ.ui.trainer = null;
    }
    const labEl = root.querySelector('[data-lab-root]');
    if (labEl && labEl.dataset.lab && FZ.Labs) FZ.Labs.mount(labEl.dataset.lab, labEl);
  };

  /* ================= формулы ================= */
  function renderDerivation(deriv) {
    return `<div class="derivation">${(deriv || []).map((step, i) => `<div class="deriv-step">
      <span class="deriv-num mono">${i + 1}</span>
      <div class="deriv-lines">${(step || []).map((line) => (/[=≈→]/.test(line) && line.length < 110 ? `<pre class="deriv-code mono">${h(line)}</pre>` : `<p>${h(line)}</p>`)).join('')}</div>
    </div>`).join('')}</div>`;
  }
  function formulaCard(f) {
    const cat = CAT_LABEL[f.category] || f.category || '';
    return `<article class="formula-card">
      <div class="fc-top">
        <div class="row-wrap gap-sm"><span class="chip chip-orange">${f.grade} класс</span><span class="chip">${h(f.topic || cat)}</span></div>
        <div class="row">
          ${FZ.starBtn('formulas', f.id, 'Формула в избранном')}
          <a class="btn btn-sm btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tutor', askFormula: f.id }))}">${icon('sparkles', 15)}<span>Разобрать</span></a>
        </div>
      </div>
      <h3>${h(f.name)}</h3>
      <pre class="formula-block">${h(f.formula)}</pre>
      <div class="fc-folds">
        <details class="fold">
          <summary>Величины и применение</summary>
          <div class="fold-body">
            ${(f.variables || []).length ? `<table class="vars-table"><thead><tr><th>Символ</th><th>Величина</th><th>Единицы</th></tr></thead><tbody>${f.variables.map((v) => `<tr><td>${h(v.symbol)}</td><td>${h(v.name)}</td><td>${h(v.unit || '')}</td></tr>`).join('')}</tbody></table>` : ''}
            ${f.conditions ? `<p class="small muted mt-1"><b>Условия:</b> ${h(f.conditions)}</p>` : ''}
            ${f.realWorldAngle ? `<div class="callout callout-info mt-2">${icon('compass', 18)}<div>${FZ.nl(f.realWorldAngle)}</div></div>` : ''}
            ${f.lifehack ? `<div class="callout callout-tip mt-2">${icon('lightbulb', 18)}<div><b>Лайфхак.</b> ${FZ.nl(f.lifehack)}</div></div>` : ''}
          </div>
        </details>
        ${f.derivation ? `<details class="fold"><summary>Вывод формулы</summary><div class="fold-body">${renderDerivation(f.derivation)}</div></details>` : ''}
      </div>
    </article>`;
  }
  function formulasView(route) {
    const grade = route.grade === 'all' || !route.grade ? 'all' : (GRADES.includes(Number(route.grade)) ? String(route.grade) : 'all');
    const cat = route.cat || 'all';
    const q = (route.q || '').trim().toLowerCase().replace(/ё/g, 'е');
    const byGrade = D.formulas.filter((f) => grade === 'all' || String(f.grade) === grade);
    const catsPresent = new Set(byGrade.map((f) => f.category));
    const cats = [{ id: 'all', label: 'Все разделы' }].concat((D.formulaCategories || []).filter((c) => c.id !== 'all' && catsPresent.has(c.id)));
    const activeCat = cats.some((c) => c.id === cat) ? cat : 'all';
    const list = byGrade.filter((f) => {
      if (activeCat !== 'all' && f.category !== activeCat) return false;
      if (!q) return true;
      const hay = [f.name, f.formula, f.topic, f.conditions, f.realWorldAngle, f.lifehack, ...(f.variables || []).flatMap((v) => [v.symbol, v.name])].join(' ').toLowerCase().replace(/ё/g, 'е');
      return hay.includes(q);
    });
    const gradeCounts = {}; gradeCounts.all = D.formulas.length;
    GRADES.forEach((g) => { gradeCounts[g] = D.formulas.filter((f) => f.grade === g).length; });
    const mk = (patch) => FZ.qs(Object.assign({ section: 'theory', tab: 'formulas', grade, cat: activeCat, q: route.q || '' }, patch));
    return `<div class="page-enter">
      ${FZ.backLink('К разделам теории', { section: 'theory' })}
      ${FZ.pageHead({
        eyebrow: 'Теория · Справочник',
        title: 'Формулы',
        sub: 'Карточки для быстрого поиска: сама формула, смысл каждой величины, условия применимости и вывод — где он есть.',
        aside: `<div class="head-badge"><span class="mono">${D.formulas.length}</span><small>формул<br>в справочнике</small></div>`
      })}
      <div class="filter-panel panel panel-flat formula-filters">
        <div class="between">
          <div class="pill-row">
            <span class="filter-label mono">Класс:</span>
            <a class="pill ${grade === 'all' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ grade: 'all', cat: 'all' }))}">Все <span class="count">${gradeCounts.all}</span></a>
            ${GRADES.map((g) => `<a class="pill ${grade === String(g) ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ grade: g, cat: 'all' }))}">${g} класс <span class="count">${gradeCounts[g]}</span></a>`).join('')}
          </div>
          <div class="search-box formula-search">${icon('search', 18)}<input class="input" type="search" data-search-input data-autofocus placeholder="Поиск по формулам…" value="${FZ.attr(route.q || '')}" aria-label="Поиск по формулам" /></div>
        </div>
        <div class="pill-row mt-2">
          <span class="filter-label mono">Раздел:</span>
          ${cats.map((c) => `<a class="pill ${activeCat === c.id ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ cat: c.id }))}">${h(c.label)}</a>`).join('')}
        </div>
      </div>
      ${q || activeCat !== 'all' || grade !== 'all' ? `<p class="small muted mt-2">Показано <b>${list.length}</b> ${FZ.plural(list.length, 'формула', 'формулы', 'формул')}${grade !== 'all' ? ` · ${grade} класс` : ''}${activeCat !== 'all' ? ' · ' + h(CAT_LABEL[activeCat] || '') : ''}${q ? ` · запрос «${h(route.q)}»` : ''}</p>` : ''}
      ${list.length ? `<div class="formula-list mt-2">${list.map(formulaCard).join('')}</div>` : FZ.emptyState('search', 'Формулы не найдены', 'Попробуй изменить запрос или выбрать другой раздел.', `<a class="btn btn-sm btn-primary" data-link href="?section=theory&tab=formulas">Сбросить фильтры</a>`)}
    </div>`;
  }

  /* ================= термины ================= */
  function glossaryView(route) {
    const grade = route.grade && GRADES.includes(Number(route.grade)) ? String(route.grade) : 'all';
    const cat = route.cat || 'all';
    const q = (route.q || '').trim().toLowerCase().replace(/ё/g, 'е');
    const byGrade = D.glossary.filter((t) => grade === 'all' || String(t.grade) === grade);
    const cats = Array.from(new Set(byGrade.map((t) => t.category))).sort((a, b) => a.localeCompare(b, 'ru'));
    const activeCat = cats.includes(cat) ? cat : 'all';
    const list = byGrade.filter((t) => {
      if (activeCat !== 'all' && t.category !== activeCat) return false;
      if (!q) return true;
      return [t.term, t.shortDefinition, t.fullExplanation, t.realWorldExample].join(' ').toLowerCase().replace(/ё/g, 'е').includes(q);
    }).sort((a, b) => a.term.localeCompare(b.term, 'ru'));
    const mk = (patch) => FZ.qs(Object.assign({ section: 'theory', tab: 'glossary', grade, cat: activeCat, q: route.q || '' }, patch));
    const gradeCounts = {}; gradeCounts.all = D.glossary.length;
    GRADES.forEach((g) => { gradeCounts[g] = D.glossary.filter((t) => t.grade === g).length; });
    return `<div class="page-enter">
      ${FZ.backLink('К разделам теории', { section: 'theory' })}
      ${FZ.pageHead({
        eyebrow: 'Теория · Словарь',
        title: 'Термины',
        sub: 'Понятия простым языком: короткое определение, полное объяснение и пример из жизни. Можно искать по слову и фильтровать по классам.',
        tone: 'lime',
        aside: `<div class="head-badge"><span class="mono">${D.glossary.length}</span><small>терминов<br>в словаре</small></div>`
      })}
      <div class="filter-panel panel panel-flat">
        <div class="between">
          <div class="pill-row">
            <span class="filter-label mono">Класс:</span>
            <a class="pill ${grade === 'all' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ grade: 'all', cat: 'all' }))}">Все <span class="count">${gradeCounts.all}</span></a>
            ${GRADES.map((g) => `<a class="pill ${grade === String(g) ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ grade: g, cat: 'all' }))}">${g} класс <span class="count">${gradeCounts[g]}</span></a>`).join('')}
          </div>
          <div class="search-box formula-search">${icon('search', 18)}<input class="input" type="search" data-search-input data-autofocus placeholder="Поиск по терминам…" value="${FZ.attr(route.q || '')}" aria-label="Поиск по терминам" /></div>
        </div>
        <div class="pill-row mt-2">
          <span class="filter-label mono">Раздел:</span>
          <a class="pill ${activeCat === 'all' ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ cat: 'all' }))}">Все</a>
          ${cats.map((c) => `<a class="pill ${activeCat === c ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ cat: c }))}">${h(c)}</a>`).join('')}
        </div>
      </div>
      ${list.length ? `<p class="small muted mt-2">Найдено <b>${list.length}</b> ${FZ.plural(list.length, 'термин', 'термина', 'терминов')}</p>
      <div class="term-grid mt-2">${list.map((t) => {
        let related = null;
        if (t.relatedInteractiveId) {
          related = D.exams.find((e) => e.id === t.relatedInteractiveId) ? t.relatedInteractiveId : t.relatedInteractiveId;
        }
        let cur = null;
        if (t.relatedInteractiveId) {
          for (const g of GRADES) { cur = (D.curriculum[String(g)] || []).find((c) => c.interactiveTopicId === t.relatedInteractiveId); if (cur) break; }
        }
        return `<article class="term-card">
          <div class="between"><div class="row-wrap gap-sm"><span class="chip">${h(t.category)}</span><span class="chip chip-mono">${t.grade} класс</span></div>${FZ.starBtn('terms', t.id, 'Термин в избранном')}</div>
          <h3>${h(t.term)}</h3>
          <p>${FZ.nl(t.shortDefinition)}</p>
          <details class="fold mt-1"><summary>Полное объяснение</summary><div class="fold-body">
            <p class="text-block">${FZ.nl(t.fullExplanation)}</p>
            ${t.realWorldExample ? `<div class="callout callout-tip mt-2">${icon('lightbulb', 17)}<div>${FZ.nl(t.realWorldExample)}</div></div>` : ''}
            ${cur ? `<a class="text-link small mt-2" data-link href="${FZ.attr(FZ.qs({ section: 'theory', grade: cur.grade, topic: cur.id, part: cur.labId ? 'lab' : 'overview' }))}">Открыть тему «${h(cur.name)}» ${icon('arrow-right', 14)}</a>` : ''}
          </div></details>
        </article>`;
      }).join('')}</div>` : FZ.emptyState('search', 'Термины не найдены', 'Попробуй другой запрос или сбрось фильтры.', `<a class="btn btn-sm btn-primary" data-link href="?section=theory&tab=glossary">Сбросить фильтры</a>`)}
    </div>`;
  }

  /* ================= лаборатории ================= */
  function labsView() {
    const labs = FZ.labsList();
    const tones = ['orange', 'blue', 'lime', 'paper', 'pink', 'yellow'];
    return `<div class="page-enter">
      ${FZ.backLink('К разделам теории', { section: 'theory' })}
      ${FZ.pageHead({
        eyebrow: 'Теория · Опыты',
        title: 'Виртуальные лаборатории',
        sub: '11 интерактивных опытов. Меняй ползунки, следи за стрелками и графиками — и увидишь, как формулы оживают.',
        aside: `<div class="head-art">${icon('flask', 64)}<span class="head-art-chip mono">опыт → вывод</span></div>`
      })}
      <div class="lab-grid">
        ${labs.map((l, i) => `<a class="lab-card tone-${tones[i % tones.length]}" data-link href="${FZ.attr(FZ.qs({ section: 'theory', grade: l.grade, topic: l.cur ? l.cur.id : l.inter.id, part: 'lab' }))}">
          <div class="hub-top"><span class="hub-ico">${icon('flask', 24)}</span><span class="hub-num mono">${String(i + 1).padStart(2, '0')}</span></div>
          <div class="row-wrap gap-sm"><span class="chip chip-mono">${l.grade} класс</span></div>
          <h3 class="lab-card-title">${h(l.cur ? l.cur.name : l.title)}</h3>
          <p class="lab-card-desc">${h(l.desc)}</p>
          <div class="lab-card-foot"><span class="mono">${h(l.inter.formula)}</span><span class="hub-arrow">${icon('play', 16)}</span></div>
        </a>`).join('')}
      </div>
    </div>`;
  }

  /* ================= ОГЭ и ЕГЭ ================= */
  function examsListView(route) {
    const type = route.exam === 'ЕГЭ' ? 'ЕГЭ' : 'ОГЭ';
    const list = D.exams.filter((e) => e.examType === type);
    return `<div class="page-enter">
      ${FZ.backLink('К разделам теории', { section: 'theory' })}
      ${FZ.pageHead({
        eyebrow: 'Теория · Экзамены',
        title: 'Разборы ОГЭ и ЕГЭ',
        sub: 'Эталонные решения в формате экзамена: что дано, как обосновать законы, пошаговое решение, расчёт и критерии оценивания.',
        aside: `<div class="head-badge"><span class="mono">${D.exams.length}</span><small>разборов<br>с критериями</small></div>`
      })}
      <div class="pill-row mb-2">
        <a class="pill ${type === 'ОГЭ' ? 'is-active' : ''}" data-link href="?section=theory&tab=exams&exam=ОГЭ">ОГЭ <span class="count">${D.exams.filter((e) => e.examType === 'ОГЭ').length}</span></a>
        <a class="pill ${type === 'ЕГЭ' ? 'is-active' : ''}" data-link href="?section=theory&tab=exams&exam=ЕГЭ">ЕГЭ <span class="count">${D.exams.filter((e) => e.examType === 'ЕГЭ').length}</span></a>
      </div>
      <div class="exam-list">
        ${list.map((e, i) => `<a class="exam-card" data-link href="${FZ.attr(FZ.qs({ section: 'theory', tab: 'exams', exam: type, examId: e.id }))}">
          <div class="exam-card-num mono">${String(i + 1).padStart(2, '0')}</div>
          <div class="exam-card-main">
            <div class="row-wrap gap-sm"><span class="chip chip-orange">${h(e.examType)}</span><span class="chip">${e.grade} класс</span><span class="chip chip-mono">${h(e.difficulty)}</span></div>
            <h3>${h(e.title)}</h3>
            <p class="small muted">${h(e.taskNumber)}</p>
            <p class="clamp2 mt-1">${h(e.condition)}</p>
          </div>
          <span class="topic-arrow">${icon('arrow-right', 20)}</span>
        </a>`).join('')}
      </div>
    </div>`;
  }

  /* --- простые схемы к экзаменационным задачам --- */
  function examDiagram(type) {
    const stroke = 'currentColor';
    const wrap = (inner) => `<svg class="exam-diagram-svg" viewBox="0 0 360 170" role="img" aria-label="Схема к задаче">${inner}</svg>`;
    const arrow = (x1, y1, x2, y2, color = '#ff5a2a') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.6" stroke-linecap="round" marker-end="url(#arr)"/>`;
    const defs = `<defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6z" fill="#ff5a2a"/></marker><marker id="arrb" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6z" fill="#2d4bff"/></marker></defs>`;
    switch (type) {
      case 'archimedes':
        return wrap(`${defs}<rect x="95" y="42" width="170" height="108" rx="8" fill="#dfe4ff" stroke="${stroke}" stroke-width="2.4"/><rect x="102" y="72" width="156" height="71" fill="#8fb0ff" opacity=".55"/><line x1="95" y1="72" x2="265" y2="72" stroke="#2d4bff" stroke-width="2.4"/><rect x="160" y="80" width="40" height="44" rx="4" fill="#ff5a2a" stroke="${stroke}" stroke-width="2.4"/><line x1="180" y1="70" x2="180" y2="24" stroke="${stroke}" stroke-width="2.2"/><circle cx="180" cy="80" r="3" fill="${stroke}"/>${arrow(180, 128, 180, 92)}<text x="190" y="112" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#ff5a2a">F_A</text><text x="188" y="42" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">P₁, P₂</text><text x="272" y="85" font-family="JetBrains Mono, monospace" font-size="12" fill="${stroke}">ρ_ж</text>`);
      case 'lever':
        return wrap(`${defs}<line x1="50" y1="100" x2="310" y2="100" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/><polygon points="180,100 164,136 196,136" fill="#ff5a2a" stroke="${stroke}" stroke-width="2.4"/><line x1="35" y1="70" x2="325" y2="70" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="4 5"/><line x1="80" y1="100" x2="80" y2="140" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="3 4"/><line x1="280" y1="100" x2="280" y2="140" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="3 4"/><rect x="60" y="128" width="40" height="26" rx="4" fill="#ff5a2a" stroke="${stroke}" stroke-width="2.2"/><rect x="258" y="118" width="44" height="36" rx="4" fill="#d8f24f" stroke="${stroke}" stroke-width="2.2"/><text x="66" y="118" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">F₁</text><text x="262" y="110" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">F₂</text><text x="122" y="86" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#2d4bff">l₁</text><text x="222" y="86" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#2d4bff">l₂</text>`);
      case 'ohm_circuit':
        return wrap(`${defs}<rect x="70" y="38" width="220" height="96" rx="6" fill="none" stroke="${stroke}" stroke-width="2.6"/><line x1="140" y1="38" x2="140" y2="60" stroke="${stroke}" stroke-width="2.6"/><line x1="140" y1="60" x2="172" y2="60" stroke="${stroke}" stroke-width="2.6"/><line x1="172" y1="60" x2="172" y2="38" stroke="${stroke}" stroke-width="2.6"/><text x="118" y="30" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#ff5a2a">R₁</text><line x1="70" y1="134" x2="70" y2="100" stroke="${stroke}" stroke-width="2.6"/><line x1="54" y1="100" x2="54" y2="72" stroke="${stroke}" stroke-width="2.6"/><line x1="86" y1="100" x2="86" y2="80" stroke="${stroke}" stroke-width="2.6"/><line x1="46" y1="80" x2="94" y2="80" stroke="${stroke}" stroke-width="2.6"/><line x1="58" y1="72" x2="82" y2="72" stroke="${stroke}" stroke-width="2.6"/><text x="98" y="92" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">U</text><circle cx="250" cy="86" r="14" fill="none" stroke="${stroke}" stroke-width="2.4"/><text x="244" y="91" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">A</text>`);
      case 'optics_lens':
        return wrap(`${defs}<line x1="30" y1="86" x2="330" y2="86" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="5 5"/><ellipse cx="180" cy="86" rx="14" ry="52" fill="#dfe4ff" stroke="${stroke}" stroke-width="2.4"/><line x1="40" y1="48" x2="180" y2="48" stroke="#ff5a2a" stroke-width="2.4"/><line x1="180" y1="48" x2="300" y2="118" stroke="#ff5a2a" stroke-width="2.4"/><line x1="40" y1="118" x2="180" y2="86" stroke="#2d4bff" stroke-width="2.4"/><line x1="180" y1="86" x2="310" y2="86" stroke="#2d4bff" stroke-width="2.4"/><circle cx="88" cy="86" r="3" fill="${stroke}"/><line x1="88" y1="48" x2="88" y2="86" stroke="${stroke}" stroke-width="2"/><text x="78" y="108" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">F</text><line x1="228" y1="70" x2="228" y2="102" stroke="${stroke}" stroke-width="2"/><text x="234" y="80" font-family="JetBrains Mono, monospace" font-size="12" fill="${stroke}">f</text>`);
      case 'newton_inclined':
        return wrap(`${defs}<polygon points="50,140 310,140 310,54" fill="#f7f2e6" stroke="${stroke}" stroke-width="2.6"/><g transform="translate(196 72) rotate(23)"><rect x="-26" y="-22" width="52" height="36" rx="4" fill="#ff5a2a" stroke="${stroke}" stroke-width="2.4"/></g>${arrow(176, 112, 130, 92)}${arrow(216, 86, 264, 106, '#2d4bff')}<text x="112" y="128" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">α</text><text x="86" y="92" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#ff5a2a">Fтр</text>`);
      case 'pendulum_energy':
        return wrap(`${defs}<line x1="40" y1="34" x2="320" y2="34" stroke="${stroke}" stroke-width="2.6"/><line x1="160" y1="34" x2="122" y2="118" stroke="${stroke}" stroke-width="2.4"/><line x1="160" y1="34" x2="160" y2="136" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="4 5"/><circle cx="122" cy="118" r="14" fill="#ff5a2a" stroke="${stroke}" stroke-width="2.4"/><circle cx="160" cy="136" r="14" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-dasharray="4 4"/><path d="M112 70 Q 90 112 100 128" fill="none" stroke="#2d4bff" stroke-width="2.2" stroke-dasharray="5 5"/><text x="86" y="112" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#2d4bff">v</text><text x="176" y="142" font-family="JetBrains Mono, monospace" font-size="12" fill="${stroke}">h = 0</text>`);
      case 'radioactive_decay':
        return wrap(`${defs}<line x1="50" y1="140" x2="320" y2="140" stroke="${stroke}" stroke-width="2.4"/><line x1="50" y1="140" x2="50" y2="30" stroke="${stroke}" stroke-width="2.4"/><path d="M50 54 Q 140 64 200 104 T 300 132" fill="none" stroke="#ff5a2a" stroke-width="3" stroke-linecap="round"/><g fill="${stroke}"><circle cx="70" cy="48" r="5"/><circle cx="94" cy="72" r="5"/><circle cx="118" cy="60" r="5"/><circle cx="146" cy="80" r="5"/><circle cx="74" cy="96" r="5"/><circle cx="110" cy="104" r="5"/></g><text x="270" y="40" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">N = N₀·2^(−t/T)</text><text x="272" y="156" font-family="JetBrains Mono, monospace" font-size="11" fill="${stroke}">t</text><text x="26" y="38" font-family="JetBrains Mono, monospace" font-size="11" fill="${stroke}">N</text>`);
      case 'ballistics':
        return wrap(`${defs}<line x1="40" y1="140" x2="330" y2="140" stroke="${stroke}" stroke-width="2.4"/><line x1="40" y1="140" x2="40" y2="30" stroke="${stroke}" stroke-width="2.4"/><path d="M50 138 Q 170 -28 300 138" fill="none" stroke="#ff5a2a" stroke-width="2.8" stroke-dasharray="8 6" stroke-linecap="round"/><line x1="50" y1="138" x2="112" y2="74" stroke="#2d4bff" stroke-width="2.4"/>${arrow(112, 74, 128, 60, '#2d4bff')}<path d="M88 138 A 38 38 0 0 0 80 122" fill="none" stroke="${stroke}" stroke-width="2"/><text x="96" y="130" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">α</text><text x="120" y="108" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#2d4bff">v₀</text><text x="176" y="52" font-family="JetBrains Mono, monospace" font-size="12" fill="${stroke}">H</text><text x="250" y="158" font-family="JetBrains Mono, monospace" font-size="11" fill="${stroke}">L</text>`);
      case 'gaslaws_piston':
        return wrap(`${defs}<rect x="110" y="34" width="140" height="112" rx="6" fill="none" stroke="${stroke}" stroke-width="2.6"/><rect x="114" y="74" width="132" height="68" fill="#dfe4ff" opacity=".8"/><rect x="114" y="60" width="132" height="14" rx="3" fill="${stroke}"/><line x1="180" y1="60" x2="180" y2="22" stroke="${stroke}" stroke-width="4"/><g fill="#2d4bff"><circle cx="140" cy="100" r="4"/><circle cx="166" cy="118" r="4"/><circle cx="198" cy="96" r="4"/><circle cx="220" cy="120" r="4"/><circle cx="180" cy="86" r="4"/><circle cx="150" cy="128" r="4"/></g><text x="268" y="100" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="${stroke}">p, V, T</text><text x="72" y="52" font-family="JetBrains Mono, monospace" font-size="12" fill="#ff5a2a">p</text>`);
      case 'coulomb_threads':
        return wrap(`${defs}<line x1="44" y1="34" x2="316" y2="34" stroke="${stroke}" stroke-width="2.6"/><line x1="150" y1="34" x2="118" y2="112" stroke="${stroke}" stroke-width="2.2"/><line x1="210" y1="34" x2="242" y2="112" stroke="${stroke}" stroke-width="2.2"/><circle cx="118" cy="122" r="16" fill="#ff5a2a" stroke="${stroke}" stroke-width="2.4"/><circle cx="242" cy="122" r="16" fill="#2d4bff" stroke="${stroke}" stroke-width="2.4"/><text x="112" y="127" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="#17181c">+q</text><text x="232" y="127" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="#fff">−q</text>${arrow(138, 122, 162, 122)}${arrow(222, 122, 198, 122, '#2d4bff')}<line x1="180" y1="34" x2="180" y2="122" stroke="${stroke}" stroke-width="1.4" stroke-dasharray="4 4"/><text x="186" y="96" font-family="JetBrains Mono, monospace" font-size="12" fill="${stroke}">r</text><text x="134" y="70" font-family="JetBrains Mono, monospace" font-size="12" fill="${stroke}">α</text>`);
      case 'faraday_rod':
        return wrap(`${defs}<line x1="70" y1="54" x2="290" y2="54" stroke="${stroke}" stroke-width="2.4"/><line x1="70" y1="122" x2="290" y2="122" stroke="${stroke}" stroke-width="2.4"/><rect x="66" y="68" width="12" height="40" rx="2" fill="#ff5a2a" stroke="${stroke}" stroke-width="2"/><line x1="214" y1="50" x2="214" y2="126" stroke="#ff5a2a" stroke-width="5" stroke-linecap="round"/>${arrow(214, 88, 262, 88)}<text x="240" y="76" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#ff5a2a">v</text><g fill="#2d4bff"><circle cx="110" cy="74" r="3.4"/><circle cx="150" cy="102" r="3.4"/><circle cx="190" cy="74" r="3.4"/><circle cx="250" cy="74" r="3.4"/><circle cx="270" cy="102" r="3.4"/><circle cx="110" cy="102" r="3.4"/></g><text x="300" y="92" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="#2d4bff">B</text><text x="80" y="48" font-family="JetBrains Mono, monospace" font-size="11" fill="${stroke}">R</text>`);
      case 'diffraction_grating':
        return wrap(`${defs}<line x1="60" y1="30" x2="60" y2="140" stroke="${stroke}" stroke-width="4"/><g stroke="${stroke}" stroke-width="4"><line x1="60" y1="46" x2="60" y2="56"/><line x1="60" y1="70" x2="60" y2="80"/><line x1="60" y1="94" x2="60" y2="104"/><line x1="60" y1="118" x2="60" y2="128"/></g><line x1="30" y1="86" x2="58" y2="86" stroke="#ff5a2a" stroke-width="2.6"/>${arrow(58, 86, 76, 86)}<line x1="60" y1="86" x2="300" y2="86" stroke="${stroke}" stroke-width="1.8" stroke-dasharray="4 5"/><line x1="60" y1="86" x2="280" y2="42" stroke="#2d4bff" stroke-width="2.4"/><line x1="60" y1="86" x2="280" y2="130" stroke="#2d4bff" stroke-width="2.4"/><line x1="150" y1="86" x2="150" y2="140" stroke="${stroke}" stroke-width="2"/><text x="286" y="150" font-family="JetBrains Mono, monospace" font-size="12" fill="${stroke}">экран</text><text x="190" y="60" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#2d4bff">d·sin φ = kλ</text>`);
      default:
        return wrap(`${defs}<rect x="50" y="40" width="260" height="90" rx="10" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-dasharray="6 5"/><text x="180" y="90" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="${stroke}">схема к задаче</text>`);
    }
  }

  function renderExam(e) {
    const criteria = e.fipiCriteria || {};
    return `<article class="exam-sheet panel">
      <header class="exam-head">
        <div class="row-wrap gap-sm"><span class="chip chip-orange">${h(e.examType)}</span><span class="chip">${e.grade} класс</span><span class="chip chip-mono">${h(e.difficulty)}</span></div>
        <h2 class="sec-title mt-1">${h(e.title)}</h2>
        <p class="small muted mt-1">${h(e.taskNumber)}</p>
      </header>

      <section class="exam-section">
        <h3 class="exam-h">${icon('bookOpen', 18)} Условие</h3>
        <p class="text-block">${FZ.nl(e.condition)}</p>
        <div class="exam-diagram">
          ${examDiagram(e.diagramType)}
          <p class="small muted">${h(e.diagramCaption || '')}</p>
        </div>
      </section>

      <div class="exam-given-grid">
        <section class="exam-given">
          <h3 class="exam-h">${icon('edit', 18)} Дано</h3>
          <table class="vars-table"><tbody>${(e.given || []).map((g) => `<tr><td>${h(g.param)}</td><td>${h(g.value)}</td></tr>`).join('')}</tbody></table>
        </section>
        <section class="exam-find">
          <h3 class="exam-h">${icon('target', 18)} Найти</h3>
          <table class="vars-table"><tbody>${(e.toFind || []).map((g) => `<tr><td>${h(g.param)}</td><td>${h(g.description || '')}</td></tr>`).join('')}</tbody></table>
        </section>
      </div>

      <section class="exam-section">
        <h3 class="exam-h">${icon('scale', 18)} Обоснование</h3>
        <ol class="exam-laws">${(e.lawsJustification || []).map((s) => `<li>${FZ.nl(s)}</li>`).join('')}</ol>
      </section>

      <section class="exam-section">
        <h3 class="exam-h">${icon('route', 18)} Решение по шагам</h3>
        <div class="exam-steps">
          ${(e.solutionSteps || []).map((st) => `<div class="exam-step">
            <span class="exam-step-num mono">${st.stepNumber}</span>
            <div class="exam-step-body">
              <h4>${h(st.title)}</h4>
              <p class="text-block">${FZ.nl(st.explanation)}</p>
              ${st.formula ? `<pre class="formula-block">${h(st.formula)}</pre>` : ''}
            </div>
          </div>`).join('')}
        </div>
      </section>

      <section class="exam-section">
        <h3 class="exam-h">${icon('chart', 18)} Расчёт и ответ</h3>
        ${e.calculation ? `<pre class="formula-block blue">${h(e.calculation)}</pre>` : ''}
        <div class="exam-answer"><span class="mono">Ответ</span><b>${h(e.answer)}</b></div>
      </section>

      ${criteria.maxScore ? `<details class="fold mt-2"><summary>Критерии оценивания ФИПИ · до ${criteria.maxScore} ${FZ.plural(criteria.maxScore, 'балла', 'баллов', 'баллов')}</summary><div class="fold-body">
        <ul class="crit-list">${(criteria.criteriaNotes || []).map((n) => `<li>${FZ.nl(n)}</li>`).join('')}</ul>
        ${(criteria.commonMistakes || []).length ? `<div class="callout callout-warn mt-2">${icon('alert', 18)}<div><b>Типичные ошибки.</b><ul class="crit-list">${criteria.commonMistakes.map((n) => `<li>${FZ.nl(n)}</li>`).join('')}</ul></div></div>` : ''}
      </div></details>` : ''}

      <div class="row-wrap mt-3">
        <a class="btn btn-primary" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tutor', askExam: e.id }))}">${icon('sparkles', 17)}<span>Разобрать с помощником</span></a>
        <a class="btn btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'theory', tab: 'topics', grade: e.grade }))}">${icon('bookOpen', 17)}<span>К темам ${e.grade} класса</span></a>
      </div>
    </article>`;
  }

  function examDetailView(route) {
    const e = FZ.findExam(route.examId);
    if (!e) return `<div class="page-enter">${FZ.backLink('К разборам', { section: 'theory', tab: 'exams' })}${FZ.emptyState('search', 'Разбор не найден', 'Выбери задачу из списка.', `<a class="btn btn-primary" data-link href="?section=theory&tab=exams">К списку разборов</a>`)}</div>`;
    return `<div class="page-enter">
      ${FZ.backLink('К разборам ' + e.examType, { section: 'theory', tab: 'exams', exam: e.examType })}
      <h1 class="sr-only">Разбор ${FZ.h(e.examType)}: ${FZ.h(e.title)}</h1>
      ${renderExam(e)}
    </div>`;
  }

  /* ================= вход в раздел ================= */
  FZ.views.theory = function (route) {
    if (route.topic) return topicDetail(route);
    const tab = route.tab;
    if (tab === 'formulas') return formulasView(route);
    if (tab === 'glossary') return glossaryView(route);
    if (tab === 'labs') return labsView(route);
    if (tab === 'exams') return route.examId ? examDetailView(route) : examsListView(route);
    if (tab === 'topics' || route.grade) return topicsView(route);
    return theoryMenu(route);
  };
})();
