/* ФИЗИУМ — раздел «Избранное»: темы, формулы, термины, устройства и задачи */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;

  const TABS = [
    { id: 'all', label: 'Всё', ico: 'star' },
    { id: 'topics', label: 'Темы', ico: 'bookOpen' },
    { id: 'formulas', label: 'Формулы', ico: 'scale' },
    { id: 'terms', label: 'Термины', ico: 'layers' },
    { id: 'devices', label: 'Изобретения', ico: 'atom' },
    { id: 'tasks', label: 'Задачи', ico: 'flask' },
  ];
  const EMPTY = {
    topics: ['bookOpen', 'Темы пока не сохранены', 'Открой теорию и нажми на звёздочку в карточке темы — она появится здесь.', { section: 'theory', tab: 'topics', grade: 7 }, 'К темам теории'],
    formulas: ['scale', 'Формул пока нет', 'Листай справочник формул и сохраняй те, что чаще всего нужны на задачах.', { section: 'theory', tab: 'formulas' }, 'К формулам'],
    terms: ['layers', 'Терминов пока нет', 'В словаре 62 понятия. Сохраняй определения, которые хочешь запомнить.', { section: 'theory', tab: 'glossary' }, 'К терминам'],
    devices: ['atom', 'Устройств пока нет', 'В каталоге 50 инженерных моделей. Жми на звёздочку в карточке устройства.', { section: 'catalog', tab: 'all' }, 'В каталог'],
    tasks: ['flask', 'Задач пока нет', 'Решай задачи в практикуме и сохраняй интересные или сложные — вернёшься к ним позже.', { section: 'practice', tab: 'tasks' }, 'К задачам'],
  };

  function absentState(kind) {
    const e = EMPTY[kind];
    return FZ.emptyState(e[0], e[1], e[2], `<a class="btn btn-primary btn-sm" data-link href="${FZ.qs(e[3])}">${e[4]} ${icon('arrow-right', 15)}</a>`);
  }

  function topicCard(id) {
    let cur = FZ.findCurriculum(id) || null;
    const inter = cur ? FZ.interactiveForCurriculum(cur) : FZ.findInteractive(id);
    if (!cur && inter) cur = (D.curriculum[String(inter.grade)] || []).find((t) => t.interactiveTopicId === inter.id) || null;
    if (!cur && !inter) return '';
    const grade = cur ? cur.grade : inter.grade;
    const title = cur ? cur.name : inter.title;
    const summary = cur ? cur.summary : inter.description;
    const topicId = cur ? cur.id : inter.id;
    return `<article class="fav-row">
      <div class="fav-row-main">
        <div class="row-wrap gap-sm"><span class="chip chip-orange">${grade} класс</span>${cur && cur.labId ? `<span class="chip">${icon('flask', 13)} лаборатория</span>` : ''}</div>
        <h3><a class="row-title-link" data-link href="${FZ.attr(FZ.qs({ section: 'theory', grade, topic: topicId, part: 'overview' }))}">${h(title)}</a></h3>
        <p class="small muted clamp2">${h(summary)}</p>
      </div>
      <div class="row">${FZ.starBtn('topics', id, 'Убрать тему из избранного')}<a class="btn btn-sm btn-primary" data-link href="${FZ.attr(FZ.qs({ section: 'theory', grade, topic: topicId, part: 'overview' }))}">Открыть ${icon('arrow-right', 14)}</a></div>
    </article>`;
  }

  function formulaCard(f) {
    return `<article class="fav-formula">
      <div class="between"><div class="row-wrap gap-sm"><span class="chip chip-orange">${f.grade} класс</span><span class="chip">${h(f.topic || '')}</span></div>${FZ.starBtn('formulas', f.id, 'Убрать формулу из избранного')}</div>
      <h3>${h(f.name)}</h3>
      <pre class="formula-block">${h(f.formula)}</pre>
      ${f.conditions ? `<p class="small muted mt-1">${h(f.conditions)}</p>` : ''}
      <div class="row-wrap mt-1"><a class="text-link small" data-link href="${FZ.attr(FZ.qs({ section: 'theory', tab: 'formulas', grade: f.grade, q: f.name.split(' ')[0] }))}">В справочнике формул ${icon('arrow-right', 14)}</a><a class="text-link small" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tutor', askFormula: f.id }))}">${icon('sparkles', 14)} Разобрать с помощником</a></div>
    </article>`;
  }

  function termCard(t) {
    return `<article class="fav-row">
      <div class="fav-row-main">
        <div class="row-wrap gap-sm"><span class="chip chip-mono">${t.grade} класс</span><span class="chip">${h(t.category)}</span></div>
        <h3>${h(t.term)}</h3>
        <p class="small">${FZ.nl(t.shortDefinition)}</p>
        <details class="fold mt-1"><summary>Полное объяснение</summary><div class="fold-body"><p class="text-block">${FZ.nl(t.fullExplanation)}</p>${t.realWorldExample ? `<div class="callout callout-tip mt-2">${icon('lightbulb', 17)}<div>${FZ.nl(t.realWorldExample)}</div></div>` : ''}</div></details>
      </div>
      <div class="row">${FZ.starBtn('terms', t.id, 'Убрать термин из избранного')}<a class="btn btn-sm btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'theory', tab: 'glossary', grade: t.grade, q: t.term }))}">В словаре</a></div>
    </article>`;
  }

  function deviceCard(dev) {
    const laws = (dev.gradeLaws || []).map((l) => l.name);
    return `<article class="fav-row fav-device">
      <div class="fav-row-main">
        <div class="row-wrap gap-sm"><span class="chip chip-orange">${dev.grade} класс</span><span class="chip">${h(dev.profession)}</span></div>
        <h3><a class="row-title-link" data-link href="${FZ.attr(FZ.qs({ section: 'catalog', topic: dev.id, part: 'about' }))}">${h(dev.title)}</a></h3>
        <p class="small muted clamp2">${h(dev.essence)}</p>
        <div class="row-wrap gap-sm mt-1">${laws.slice(0, 3).map((n) => `<span class="chip">${h(n)}</span>`).join('')}</div>
      </div>
      <div class="row">${FZ.starBtn('devices', dev.id, 'Убрать устройство из избранного')}<a class="btn btn-sm btn-primary" data-link href="${FZ.attr(FZ.qs({ section: 'catalog', topic: dev.id, part: 'model' }))}">${icon('sliders', 15)}<span>Модель</span></a></div>
    </article>`;
  }

  function taskCard(snap) {
    return `<article class="fav-row">
      <div class="fav-row-main">
        <div class="row-wrap gap-sm"><span class="chip chip-orange">${snap.grade || 7} класс</span><span class="chip">${FZ.typeLabel(snap.type)}</span><span class="chip">${FZ.diffLabel(snap.difficulty)}</span></div>
        <h3>${h(snap.title)}</h3>
        <p class="small muted clamp2">${h(snap.condition || '')}</p>
      </div>
      <div class="row">${FZ.starBtn('tasks', snap.id, 'Убрать задачу из избранного')}<a class="btn btn-sm btn-primary" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tasks', grade: snap.grade || 7, topic: snap.topicId, task: snap.id }))}">Решить ${icon('arrow-right', 14)}</a></div>
    </article>`;
  }

  function buildData() {
    const f = FZ.state.favorites;
    const topics = f.topics.map((id) => ({ id, html: topicCard(id) })).filter((x) => x.html);
    const formulas = f.formulas.map((id) => FZ.findFormula(id)).filter(Boolean);
    const terms = f.terms.map((id) => FZ.findTerm(id)).filter(Boolean);
    const devices = f.devices.map((id) => FZ.findDevice(id)).filter(Boolean);
    const tasks = f.tasks.map((id) => FZ.state.snapshots[id]).filter(Boolean);
    return { topics, formulas, terms, devices, tasks };
  }

  FZ.views.favorites = function (route) {
    const tab = TABS.some((t) => t.id === route.tab) ? route.tab : 'all';
    const data = buildData();
    const counts = { all: data.topics.length + data.formulas.length + data.terms.length + data.devices.length + data.tasks.length, topics: data.topics.length, formulas: data.formulas.length, terms: data.terms.length, devices: data.devices.length, tasks: data.tasks.length };
    let body = '';
    if (!counts.all) {
      body = FZ.emptyState('star', 'В избранном пока пусто', 'Сохраняй темы, формулы, термины, устройства и задачи нажатием на звёздочку — всё полезное соберётся здесь.', `<div class="row-wrap" style="justify-content:center"><a class="btn btn-primary btn-sm" data-link href="?section=theory">${icon('book', 16)}<span>Открыть теорию</span></a><a class="btn btn-ghost btn-sm" data-link href="?section=catalog">${icon('atom', 16)}<span>Открыть каталог</span></a></div>`);
    } else if (tab === 'all') {
      const groups = [
        ['topics', 'Темы', data.topics.slice(0, 3).map((x) => x.html)],
        ['formulas', 'Формулы', data.formulas.slice(0, 3).map(formulaCard)],
        ['terms', 'Термины', data.terms.slice(0, 3).map(termCard)],
        ['devices', 'Изобретения и устройства', data.devices.slice(0, 3).map(deviceCard)],
        ['tasks', 'Задачи', data.tasks.slice(0, 3).map(taskCard)],
      ].filter((g) => g[2].length);
      body = groups.map((g) => `<section class="fav-group">
        <div class="between mb-1"><div class="section-label"><span class="num">${counts[g[0]]}</span> ${g[1]}</div>${counts[g[0]] > 3 ? `<a class="text-link small" data-link href="?section=favorites&tab=${g[0]}">Показать все ${counts[g[0]]} ${icon('arrow-right', 14)}</a>` : ''}</div>
        <div class="stack-sm">${g[2].join('')}</div>
      </section>`).join('');
    } else if (tab === 'topics') body = data.topics.length ? `<div class="stack-sm">${data.topics.map((x) => x.html).join('')}</div>` : absentState('topics');
    else if (tab === 'formulas') body = data.formulas.length ? `<div class="grid g2">${data.formulas.map(formulaCard).join('')}</div>` : absentState('formulas');
    else if (tab === 'terms') body = data.terms.length ? `<div class="stack-sm">${data.terms.map(termCard).join('')}</div>` : absentState('terms');
    else if (tab === 'devices') body = data.devices.length ? `<div class="stack-sm">${data.devices.map(deviceCard).join('')}</div>` : absentState('devices');
    else if (tab === 'tasks') body = data.tasks.length ? `<div class="stack-sm">${data.tasks.map(taskCard).join('')}</div>` : absentState('tasks');
    return `<div class="page-enter">
      ${FZ.backLink('В главное меню', {})}
      ${FZ.pageHead({
        eyebrow: 'Раздел 06 · Избранное',
        title: 'Избранное',
        sub: 'Личная коллекция: темы для повторения, формулы под рукой, важные определения, любимые устройства и задачи, к которым хочется вернуться.',
        tone: 'yellow',
        aside: `<div class="head-badge"><span class="mono">${counts.all}</span><small>сохранено<br>объектов</small></div>`
      })}
      <div class="pill-row fav-tabs">${TABS.map((t) => `<a class="pill ${tab === t.id ? 'is-active' : ''}" data-link href="?section=favorites&tab=${t.id}">${icon(t.ico, 14)} ${t.label} <span class="count">${counts[t.id]}</span></a>`).join('')}</div>
      ${counts.all ? `<div class="between mb-2"><span class="small muted">Показано: ${tab === 'all' ? 'все разделы' : TABS.find((t) => t.id === tab).label.toLowerCase()}</span><button type="button" class="btn btn-sm btn-ghost" data-fav-clear>${icon('trash', 14)}<span>Очистить избранное</span></button></div>` : ''}
      <div class="fav-body">${body}</div>
    </div>`;
  };

  FZ.mounts.favorites = function (root, route) {
    const clear = root.querySelector('[data-fav-clear]');
    if (clear) clear.addEventListener('click', () => {
      FZ.confirm('Очистить избранное?', 'Все сохранённые темы, формулы, термины, устройства и задачи будут удалены из коллекции. Сами материалы и прогресс решений останутся на месте.', 'Очистить', () => {
        FZ.state.favorites = { topics: [], formulas: [], terms: [], devices: [], tasks: [] };
        FZ.save.favorites(); FZ.rerender(); FZ.toast('Избранное очищено', 'info');
      });
    });
  };
})();
