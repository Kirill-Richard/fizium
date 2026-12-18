/* ФИЗИУМ — раздел «Программа»: личный маршрут, уроки, контрольные, тетрадь и итоговая работа */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;
  const GRADES = [7, 8, 9, 10, 11];
  const PACE_LABEL = { step: 'Пошаговый', steady: 'Ровный', fast: 'Ускоренный' };
  const LEVEL_LABEL = { medium: 'Средний', high: 'Высокий', olympiad: 'Олимпиадный' };
  const PACE_DESC = {
    step: 'Спокойный ритм: разбираем каждый шаг и обязательно обсуждаем объяснение.',
    steady: 'Комфортный темп: теория и практика в балансе, без спешки и застоя.',
    fast: 'Короткие проверки и больше самостоятельности — для тех, кто уже в теме.'
  };
  const LEVEL_DESC = {
    medium: 'Базовая программа класса: главное без перегруза, с опорой на жизненный опыт.',
    high: 'Углублённый уровень: больше расчётов и вопросов «почему», подготовка к ОГЭ и ЕГЭ.',
    olympiad: 'Олимпиадные идеи и нестандартные вопросы — для тех, кому мало школьной программы.'
  };
  const QUIZ_MAP = {
    medium: { step: ['i', 'a'], steady: ['i', 'a'], fast: ['a'] },
    high: { step: ['i', 'a', 'o'], steady: ['i', 'o'], fast: ['a', 'o'] },
    olympiad: { step: ['i', 'a', 'o'], steady: ['a', 'i', 'o'], fast: ['o', 'a'] }
  };

  function L() { return FZ.state.learning; }
  function saveL() { FZ.save.learning(); }

  function stepsFor(grade) {
    const tr = D.learning[String(grade)];
    const steps = [];
    tr.sections.forEach((sec) => {
      sec.lessons.forEach((les) => steps.push({ kind: 'lesson', id: les.id, sectionId: sec.id, sectionName: sec.section, sectionTitle: sec.title, title: les.title, lesson: les, sec }));
      steps.push({ kind: 'control', id: 'control-' + sec.id, sectionId: sec.id, sectionName: sec.section, sectionTitle: sec.title, title: 'Контрольная · ' + sec.title, sec });
    });
    return steps;
  }
  FZ.learningSteps = stepsFor;

  function allLessons(grade) {
    return D.learning[String(grade)].sections.flatMap((s) => s.lessons);
  }
  function findStep(grade, id) { return stepsFor(grade).find((s) => s.id === id) || null; }
  function pickQuestions(lesson, pace, level) {
    const [r, i, a, o] = lesson.questions;
    const m = { i, a, o };
    const arr = (QUIZ_MAP[level] || QUIZ_MAP.medium)[pace] || QUIZ_MAP.medium.steady;
    return [r, ...arr.map((k) => m[k])].map((q) => Object.assign({ lessonId: lesson.id, lessonTitle: lesson.title }, q));
  }
  function quizCount(pace, level) {
    const arr = (QUIZ_MAP[level] || QUIZ_MAP.medium)[pace] || QUIZ_MAP.medium.steady;
    return 1 + arr.length;
  }
  function completedCount(grade) {
    const l = L(); return stepsFor(grade).filter((s) => l.completed[s.id]).length;
  }
  /* ================= суточное открытие шагов ================= */
  const UNLOCK_MS = 24 * 60 * 60 * 1000;
  function unlockInfo(grade, stepId) {
    const l = L(); const steps = stepsFor(grade); const i = steps.findIndex((s) => s.id === stepId);
    if (i < 0) return { unlocked: false, done: false, availableAt: 0, index: i };
    const rec = l.completed[stepId];
    if (rec) return { unlocked: true, done: true, rec, availableAt: 0, index: i };
    if (i === 0) return { unlocked: true, done: false, availableAt: 0, index: i };
    const prev = l.completed[steps[i - 1].id];
    if (!prev || !prev.date) return { unlocked: false, done: false, availableAt: 0, prevDone: false, index: i };
    const availableAt = Number(prev.date) + UNLOCK_MS;
    return { unlocked: FZ.now() >= availableAt, done: false, availableAt, prevDone: true, index: i };
  }
  function isStepLocked(grade, stepId) {
    const info = unlockInfo(grade, stepId);
    return !info.done && !info.unlocked;
  }
  function nextUnlock(grade) {
    const l = L(); const steps = stepsFor(grade);
    const i = steps.findIndex((s) => !l.completed[s.id]);
    if (i < 0) return null;
    return Object.assign({ step: steps[i] }, unlockInfo(grade, steps[i].id));
  }
  function timerSpan(at) {
    return `<span class="unlock-timer mono" data-unlock-timer data-at="${Number(at) || 0}">${FZ.fmtCountdown(Number(at) - FZ.now())}</span>`;
  }

  /* ================= мастер настройки ================= */
  const GRADES_DESC = {
    7: 'Механика, давление и простые механизмы',
    8: 'Тепловые явления, электричество и оптика',
    9: 'Движение, колебания и волны',
    10: 'Газы, термодинамика и электростатика',
    11: 'Электродинамика, кванты и ядро'
  };

  function wizardHtml(isEdit) {
    const l = L();
    if (!FZ.ui.wizard) FZ.ui.wizard = { step: 1, grade: l.grade, pace: l.pace, level: l.level };
    const w = FZ.ui.wizard;
    if (!isEdit && w.step === 4) {
      return `<div class="wizard-done">
        <div class="wizard-done-ico">${icon('route', 34)}</div>
        <div class="eyebrow">Маршрут собран</div>
        <h2 class="sec-title mt-1">Твой маршрут готов</h2>
        <div class="row-wrap mt-2" style="justify-content:center"><span class="chip chip-orange">${w.grade} класс</span><span class="chip">${PACE_LABEL[w.pace]} темп</span><span class="chip">${LEVEL_LABEL[w.level]} уровень</span><span class="chip chip-lime">${stepsFor(w.grade).length} шагов</span></div>
        <p class="mt-2">Первый шаг — <b>«${h(D.learning[String(w.grade)].sections[0].lessons[0].title)}»</b>.</p>
        <p class="small muted mt-1">${quizCount(w.pace, w.level)} ${FZ.plural(quizCount(w.pace, w.level), 'вопроса', 'вопроса', 'вопросов')} на проверку после каждого урока, контрольные после модулей и итоговая работа в финале. Новый шаг открывается раз в 24 часа — в любом темпе.</p>
        <div class="wizard-nav center">
          <button type="button" class="btn btn-ghost" data-wiz-back>${icon('arrow-left', 17)}<span>Вернуться</span></button>
          <button type="button" class="btn btn-primary btn-lg" data-wiz-start>${icon('play', 18)}<span>Начать первый урок</span></button>
        </div>
      </div>`;
    }
    const total = 3;
    let content = '';
    if (w.step === 1) {
      content = `<fieldset><legend class="wiz-q">Программа какого класса тебе нужна?</legend>
        <div class="wiz-options grade-opts">${GRADES.map((g) => `<button type="button" class="wiz-opt ${w.grade === g ? 'is-active' : ''}" data-wiz-grade="${g}"><span class="wiz-opt-num mono">${g}</span><span class="wiz-opt-text"><b>${g} класс</b><small>${h(GRADES_DESC[g])}</small></span><span class="wiz-radio"></span></button>`).join('')}</div></fieldset>`;
    } else if (w.step === 2) {
      content = `<fieldset><legend class="wiz-q">В каком темпе тебе удобно учиться?</legend>
        <div class="wiz-options">${['step', 'steady', 'fast'].map((k) => `<button type="button" class="wiz-opt ${w.pace === k ? 'is-active' : ''}" data-wiz-pace="${k}"><span class="wiz-opt-text"><b>${PACE_LABEL[k]}</b><small>${PACE_DESC[k]}</small></span><span class="wiz-radio"></span></button>`).join('')}</div>
        <p class="wiz-note">${icon('info', 15)} Сейчас в уроке будет <b>${quizCount(w.pace, w.level)} ${FZ.plural(quizCount(w.pace, w.level), 'вопрос', 'вопроса', 'вопросов')}</b> на самопроверку. Новый шаг открывается раз в 24 часа при любом темпе; темп и уровень можно поменять в любой момент.</p></fieldset>`;
    } else {
      content = `<fieldset><legend class="wiz-q">Какого уровня хочешь достичь?</legend>
        <div class="wiz-options">${['medium', 'high', 'olympiad'].map((k) => `<button type="button" class="wiz-opt ${w.level === k ? 'is-active' : ''}" data-wiz-level="${k}"><span class="wiz-opt-text"><b>${LEVEL_LABEL[k]}</b><small>${LEVEL_DESC[k]}</small></span><span class="wiz-radio"></span></button>`).join('')}</div>
        <p class="wiz-note">${icon('info', 15)} В одном уроке будет <b>${quizCount(w.pace, w.level)} ${FZ.plural(quizCount(w.pace, w.level), 'вопрос', 'вопроса', 'вопросов')}</b> на самопроверку.</p></fieldset>`;
    }
    return `<div class="wizard">
      <div class="wizard-head"><div><div class="eyebrow">Настройка маршрута · шаг ${w.step} из ${total}</div><div class="wizard-steps">${[1, 2, 3].map((n) => `<span class="wz-dot ${n < w.step ? 'done' : n === w.step ? 'now' : ''}"></span>`).join('')}</div></div><span class="mono small muted">${w.grade} класс · ${PACE_LABEL[w.pace]} · ${LEVEL_LABEL[w.level]}</span></div>
      ${content}
      <div class="wizard-nav">
        ${w.step > 1 ? `<button type="button" class="btn btn-ghost" data-wiz-back>${icon('arrow-left', 17)}<span>Вернуться</span></button>` : ''}
        <button type="button" class="btn btn-primary btn-lg ml-auto" data-wiz-next>${w.step === total ? (isEdit ? 'Сохранить параметры' : 'Собрать маршрут') : 'Продолжить'} ${icon('arrow-right', 18)}</button>
      </div>
    </div>`;
  }

  function wizardView(route) {
    const isEdit = route.edit === '1';
    return `<div class="page-enter">
      ${FZ.backLink(isEdit ? 'К программе' : 'В главное меню', isEdit ? { section: 'learning' } : {})}
      ${FZ.pageHead({
        eyebrow: 'Раздел 04 · Программа',
        title: 'Личная учебная программа',
        sub: 'Собери маршрут под свой класс, темп и цель. Каждый урок — короткая история с вопросом, объяснением и проверкой. В конце модуля — контрольная, в финале — итоговая работа.',
        tone: 'lime',
        aside: `<div class="head-art">${icon('route', 64)}<span class="head-art-chip mono">112 уроков</span></div>`
      })}
      <div class="panel" data-wizard-root>${wizardHtml(isEdit)}</div>
    </div>`;
  }

  /* ================= дашборд ================= */
  function dashboardView() {
    const l = L();
    const grade = l.grade;
    const steps = stepsFor(grade);
    const done = steps.filter((s) => l.completed[s.id]).length;
    const pct = Math.round(done / steps.length * 100);
    const nextInfo = nextUnlock(grade);
    const next = nextInfo ? nextInfo.step : null;
    const tr = D.learning[String(grade)];
    const lessonsTotal = tr.sections.reduce((a, s) => a + s.lessons.length, 0);
    const controlsTotal = tr.sections.length;
    const notesCount = Object.keys(l.notes || {}).filter((k) => (l.notes[k] || '').trim() && l.notebook && l.notebook[k]).length;
    const finalAvailable = done === steps.length;
    let stepCard;
    if (next) {
      const idx = nextInfo.index + 1;
      const locked = !nextInfo.unlocked;
      stepCard = `<div class="eyebrow">Шаг дня · шаг ${idx} из ${steps.length}</div>
        <div class="row-wrap gap-sm mt-1"><span class="chip chip-mono">${next.sectionName}</span><span class="chip">${next.kind === 'control' ? 'Контрольная работа' : 'Урок'}</span>${locked ? `<span class="chip chip-yellow">${icon('lock', 13)} откроется через ${timerSpan(nextInfo.availableAt)}</span>` : `<span class="chip chip-lime">${icon('play', 12)} доступен сейчас</span>`}</div>
        <h2 class="sec-title mt-2">${locked ? icon('lock', 22) + ' ' : ''}${h(next.kind === 'control' ? 'Контрольная · ' + next.sectionTitle : next.title)}</h2>
        <p class="lead mt-2">${next.kind === 'control' ? 'Проверь, что осталось в голове после модуля «' + h(next.sectionTitle) + '». Вопросы из каждого урока модуля, проходной балл — 70%.' : h(next.lesson.problem)}</p>
        ${locked ? `<div class="callout callout-info mt-2 unlock-note">${icon('clock', 19)}<div><b>Новый шаг открывается раз в 24 часа</b> после прохождения предыдущего — при любом темпе. Следующий шаг откроется через ${timerSpan(nextInfo.availableAt)}. А пока можно повторить пройденные уроки или потренироваться в задачнике.</div></div>` : ''}
        <div class="row-wrap mt-3">
          ${locked ? '' : `<button type="button" class="btn btn-primary btn-lg" data-learning-open="${FZ.attr(next.id)}">${icon('play', 18)}<span>${next.kind === 'control' ? 'Пройти контрольную' : 'Открыть шаг'}</span></button>`}
          <a class="btn ${locked ? 'btn-primary' : 'btn-ghost'}" data-link href="?section=learning&tab=route">${icon('route', 17)}<span>Маршрут</span></a>
          <a class="btn btn-ghost" data-link href="?section=learning&tab=notebook">${icon('notebook', 17)}<span>Тетрадь</span></a>
          ${locked ? `<a class="btn btn-ghost" data-link href="?section=practice&tab=tasks">${icon('flask', 17)}<span>Задачник</span></a>` : ''}
        </div>`;
    } else if (!l.final) {
      stepCard = `<div class="eyebrow">Все шаги пройдены</div><h2 class="sec-title mt-2">Осталась итоговая работа</h2><p class="lead mt-2">Ты прошёл все уроки и контрольные ${grade} класса. Финальный тест собран из заданий всего курса — 10 вопросов, проходной балл 70%.</p><div class="row-wrap mt-3"><a class="btn btn-primary btn-lg" data-link href="?section=learning&tab=final">${icon('trophy', 19)}<span>Начать итоговую работу</span></a><a class="btn btn-ghost" data-link href="?section=learning&tab=route">Маршрут</a></div>`;
    } else if (l.final && l.final.done) {
      stepCard = `<div class="eyebrow">Программа завершена</div><h2 class="sec-title mt-2">Поздравляем! Курс ${grade} класса пройден 🎉</h2><p class="lead mt-2">Итоговая работа: <b>${l.final.score} из ${l.final.total}</b> (${Math.round(l.final.score / l.final.total * 100)}%). ${l.rating ? 'Ты оценил программу на <b>' + l.rating + ' из 100</b>.' : 'Оцени программу — это поможет сделать её лучше.'}</p><div class="row-wrap mt-3"><a class="btn btn-primary" data-link href="?section=learning&tab=final">${icon('star', 17)}<span>Оценить программу</span></a>${grade < 11 ? `<button type="button" class="btn btn-ghost" data-learning-next-grade="${grade + 1}"><span>Перейти в ${grade + 1} класс</span>${icon('arrow-right', 17)}</button>` : ''}</div>`;
    } else {
      stepCard = `<div class="eyebrow">Итоговая работа</div><h2 class="sec-title mt-2">Почти получилось</h2><p class="lead mt-2">Последний рывок: итоговая работа ждёт. Нужно набрать не меньше 70%.</p><div class="row-wrap mt-3"><a class="btn btn-primary btn-lg" data-link href="?section=learning&tab=final">${icon('rotate', 17)}<span>Пройти ещё раз</span></a></div>`;
    }
    return `<div class="page-enter">
      ${FZ.backLink('В главное меню', {})}
      ${FZ.pageHead({
        eyebrow: 'Раздел 04 · Программа',
        title: 'Личная учебная программа',
        sub: `Физика · ${grade} класс. ${PACE_LABEL[l.pace]} темп, ${LEVEL_LABEL[l.level].toLowerCase()} уровень. Новый шаг открывается раз в 24 часа. ${FZ.Auth && FZ.Auth.isLoggedIn() ? 'Прогресс синхронизируется с аккаунтом.' : 'Гостевой режим: прогресс хранится в этом браузере.'}`,
        tone: 'lime',
        aside: `<div class="head-grade"><b>${grade}</b><span>класс</span></div>`
      })}
      <div class="learn-grid">
        <section class="panel learn-today">
          ${stepCard}
          <div class="learn-today-foot">
            <div class="row-wrap"><span class="chip">${icon('route', 13)} ${steps.length} шагов</span><span class="chip">${icon('notebook', 13)} ${notesCount} ${FZ.plural(notesCount, 'запись', 'записи', 'записей')}</span><span class="chip">${icon('clock', 13)} идёт с ${h(FZ.dateStr(l.startedAt || FZ.now()))}</span></div>
            <a class="text-link small" data-link href="?section=learning&edit=1">${icon('sliders', 15)} Изменить параметры</a>
          </div>
        </section>
        <aside class="panel learn-progress-card">
          <div class="eyebrow">Твой прогресс</div>
          <div class="learn-ring" style="--p:${pct * 3.6}deg"><div><b>${pct}%</b><span>${done} из ${steps.length}</span></div></div>
          <div class="bar big"><i style="width:${pct}%"></i></div>
          <div class="learn-mini">
            <div><b>${lessonsTotal}</b><span>уроков</span></div>
            <div><b>${controlsTotal}</b><span>контрольных</span></div>
            <div><b>${l.final && l.final.done ? '✓' : '—'}</b><span>итоговая</span></div>
          </div>
          ${finalAvailable && !(l.final && l.final.done) ? `<a class="btn btn-primary btn-block mt-2" data-link href="?section=learning&tab=final">${icon('trophy', 17)}<span>Итоговая работа</span></a>` : ''}
        </aside>
      </div>

      <div class="section-label"><span class="num">Модули</span> ${grade} класс <span class="muted small">(${tr.sections.length})</span></div>
      <div class="module-grid">
        ${tr.sections.map((sec, si) => {
          const sSteps = steps.filter((s) => s.sectionId === sec.id);
          const sDone = sSteps.filter((s) => l.completed[s.id]).length;
          const sp = Math.round(sDone / sSteps.length * 100);
          return `<div class="module-card">
            <div class="between"><span class="chip chip-mono">Модуль ${si + 1}</span><span class="mono small muted">${sDone} / ${sSteps.length}</span></div>
            <div class="eyebrow mt-1">${h(sec.section)}</div>
            <h3>${h(sec.title)}</h3>
            <div class="bar"><i style="width:${sp}%"></i></div>
            <p class="small muted mt-1">${sec.lessons.length} ${FZ.plural(sec.lessons.length, 'урок', 'урока', 'уроков')} + контрольная</p>
            <a class="text-link small mt-1" data-link href="?section=learning&tab=route#sec-${sec.id}">Смотреть шаги ${icon('arrow-right', 14)}</a>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  /* ================= маршрут ================= */
  function routeView() {
    const l = L(); const grade = l.grade; const steps = stepsFor(grade);
    const done = steps.filter((s) => l.completed[s.id]).length;
    const nextInfo = nextUnlock(grade);
    const next = nextInfo ? nextInfo.step : null;
    const pct = Math.round(done / steps.length * 100);
    const tr = D.learning[String(grade)];
    return `<div class="page-enter">
      ${FZ.backLink('К программе', { section: 'learning' })}
      ${FZ.pageHead({
        eyebrow: `Программа · Маршрут · ${grade} класс`,
        title: 'Маршрут обучения',
        sub: `${done} из ${steps.length} шагов · ${PACE_LABEL[l.pace]} темп · ${LEVEL_LABEL[l.level]} уровень. Новый шаг открывается через 24 часа после предыдущего, пройденные шаги можно повторять в любой момент.`,
        aside: `<div class="head-badge"><span class="mono">${pct}%</span><small>маршрута<br>пройдено</small></div>`
      })}
      <div class="panel panel-flat route-progress"><div class="between"><span class="mono small">ПРОГРЕСС МАРШРУТА</span><span class="mono small">${done} / ${steps.length}</span></div><div class="bar big mt-1"><i style="width:${pct}%"></i></div></div>
      ${tr.sections.map((sec, si) => {
        const sSteps = steps.filter((s) => s.sectionId === sec.id);
        return `<section class="route-section" id="sec-${sec.id}">
          <div class="route-sec-head"><span class="route-sec-num mono">${String(si + 1).padStart(2, '0')}</span><div><div class="eyebrow">${h(sec.section)}</div><h2 class="sec-title">${h(sec.title)}</h2></div></div>
          <div class="route-steps">
            ${sSteps.map((s) => {
              const info = unlockInfo(grade, s.id);
              const rec = l.completed[s.id];
              const locked = !info.done && !info.unlocked;
              const isNext = next && next.id === s.id;
              const isControl = s.kind === 'control';
              const idx = steps.findIndex((x) => x.id === s.id) + 1;
              if (locked) {
                return `<div class="route-step is-locked ${isControl ? 'is-control' : ''}">
                  <span class="rs-status">${icon('lock', 15)}</span>
                  <span class="rs-main"><b>${h(isControl ? 'Контрольная · ' + s.sectionTitle : s.title)}</b><small>${info.availableAt ? `Откроется через ${timerSpan(info.availableAt)}` : 'Сначала пройди предыдущий шаг'}</small></span>
                  <span class="chip chip-mono">${icon('clock', 12)} ${info.availableAt ? '24 часа' : 'закрыто'}</span>
                </div>`;
              }
              return `<a class="route-step ${rec ? 'is-done' : ''} ${isNext ? 'is-next' : ''} ${isControl ? 'is-control' : ''}" data-link href="${FZ.attr(FZ.qs({ section: 'learning', tab: 'step', id: s.id }))}">
                <span class="rs-status">${rec ? icon('check', 16) : isNext ? icon('play', 14) : isControl ? icon('target', 15) : `<span class="mono">${String(idx).padStart(2, '0')}</span>`}</span>
                <span class="rs-main"><b>${h(isControl ? 'Контрольная · ' + s.sectionTitle : s.title)}</b><small>${isControl ? 'Проверка по модулю · проходной балл 70%' : 'Урок: вопрос, объяснение и самопроверка'}${rec ? ` · результат ${rec.score}/${rec.total}` : ''}</small></span>
                ${isNext ? `<span class="chip chip-orange">следующий шаг</span>` : rec ? `<span class="chip chip-lime">${rec.score}/${rec.total}</span>` : `<span class="chip">${isControl ? 'контрольная' : 'урок'}</span>`}
                <span class="topic-arrow">${icon('chevron-right', 18)}</span>
              </a>`;
            }).join('')}
          </div>
        </section>`;
      }).join('')}
      <section class="route-final ${done === steps.length ? '' : 'is-locked'}">
        <span class="rs-status">${icon('trophy', 17)}</span>
        <div class="grow"><b>Итоговая работа</b><small>${done === steps.length ? 'Доступна! 10 вопросов по всему курсу, проходной балл 70%.' : `Откроется, когда пройдёшь все шаги маршрута (осталось ${steps.length - done}).`}</small></div>
        ${done === steps.length ? `<a class="btn btn-primary" data-link href="?section=learning&tab=final">${l.final && l.final.done ? 'Открыть' : 'Начать'} ${icon('arrow-right', 16)}</a>` : `<span class="chip chip-mono">${icon('lock', 13)} закрыто</span>`}
      </section>
    </div>`;
  }

  /* ================= тетрадь ================= */
  function notebookView() {
    const l = L();
    const steps = stepsFor(l.grade);
    const entries = steps.filter((s) => s.kind === 'lesson' && l.notebook && l.notebook[s.id] && (l.notes[s.id] || '').trim())
      .sort((a, b) => (l.notebook[b.id] || 0) - (l.notebook[a.id] || 0));
    return `<div class="page-enter">
      ${FZ.backLink('К программе', { section: 'learning' })}
      ${FZ.pageHead({
        eyebrow: `Программа · Учебная тетрадь · ${l.grade} класс`,
        title: 'Учебная тетрадь',
        sub: FZ.Auth && FZ.Auth.isLoggedIn() ? 'Здесь собраны твои идеи и решения из уроков. Записи сохраняются в аккаунте и синхронизируются между устройствами.' : 'Здесь собраны твои идеи и решения из уроков. В гостевом режиме записи сохраняются в этом браузере — войди в аккаунт, чтобы синхронизировать их.',
        aside: `<div class="head-badge"><span class="mono">${entries.length}</span><small>записей<br>в тетради</small></div>`
      })}
      ${entries.length ? `<div class="notebook-list">${entries.map((s) => `<article class="note-card panel panel-flat" data-note-card="${FZ.attr(s.id)}">
        <div class="between"><div class="row-wrap gap-sm"><span class="chip chip-orange">${h(s.sectionTitle)}</span><span class="chip chip-mono">${FZ.dateStr(l.notebook[s.id])}</span></div><div class="row"><a class="btn btn-sm btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'learning', tab: 'step', id: s.id }))}">${icon('edit', 14)}<span>Открыть урок</span></a><button type="button" class="icon-btn sm" data-note-del="${FZ.attr(s.id)}" aria-label="Удалить запись">${icon('trash', 15)}</button></div></div>
        <h3>${h(s.lesson.title)}</h3>
        <p class="small muted">Вопрос урока: ${h(s.lesson.problem)}</p>
        <div class="note-text text-block">${FZ.nl(l.notes[s.id])}</div>
      </article>`).join('')}</div>` : FZ.emptyState('notebook', 'В тетради пока пусто', 'Открой любой урок, запиши свои мысли в поле «Твои мысли» и нажми «В тетрадь» — запись появится здесь.', `<a class="btn btn-primary btn-sm" data-link href="?section=learning&tab=route">${icon('route', 16)}<span>К маршруту</span></a>`)}
    </div>`;
  }

  /* ================= шаг: урок ================= */
  function stepView(route) {
    const l = L(); const step = findStep(l.grade, route.id);
    if (!step) return `<div class="page-enter">${FZ.backLink('К программе', { section: 'learning' }) }${FZ.emptyState('search', 'Шаг не найден', 'Возможно, ссылка устарела или ты сменил класс программы.', `<a class="btn btn-primary" data-link href="?section=learning">К программе</a>`)}</div>`;
    const steps = stepsFor(l.grade); const idx = steps.findIndex((s) => s.id === step.id) + 1;
    const unlock = unlockInfo(l.grade, step.id);
    if (!unlock.done && !unlock.unlocked) {
      const stepTitle = step.kind === 'control' ? 'Контрольная · ' + step.sectionTitle : step.title;
      return `<div class="page-enter">
        ${FZ.backLink('К программе', { section: 'learning' })}
        <section class="panel unlock-locked">
          <div class="unlock-locked-ico">${icon('lock', 34)}</div>
          <div class="eyebrow">${h(step.sectionName)} · шаг ${idx} из ${steps.length}</div>
          <h1 class="page-title mt-1">${h(stepTitle)}</h1>
          <div class="callout callout-info mt-2">${icon('clock', 19)}<div><b>Шаг пока закрыт.</b> ${unlock.availableAt ? `Он откроется через ${timerSpan(unlock.availableAt)} — новый шаг открывается раз в 24 часа после прохождения предыдущего.` : 'Сначала пройди предыдущий шаг маршрута.'}</div></div>
          <div class="row-wrap mt-3">
            <a class="btn btn-primary" data-link href="?section=learning&tab=route">${icon('route', 17)}<span>Открыть маршрут</span></a>
            <a class="btn btn-ghost" data-link href="?section=learning">К программе</a>
          </div>
        </section>
      </div>`;
    }
    const rec = l.completed[step.id];
    const next = steps[idx] || null;
    FZ.ui.learnCurrent = { step, nextId: next ? next.id : null, grade: l.grade };
    if (step.kind === 'lesson') {
      const les = step.lesson;
      const qs = pickQuestions(les, l.pace, l.level);
      FZ.ui.learnQuiz = { questions: qs.map((q) => Object.assign({}, q)), kind: 'lesson', stepId: step.id, total: qs.length };
      const note = (l.notes && l.notes[step.id]) || '';
      const saved = !!(l.notebook && l.notebook[step.id] && note.trim());
      return `<div class="page-enter">
        ${FZ.backLink('К программе', { section: 'learning' })}
        <header class="lesson-head">
          <div class="lesson-head-main">
            <div class="row-wrap gap-sm"><span class="chip chip-orange">${l.grade} класс</span><span class="chip">${h(step.sectionName)}</span><span class="chip chip-mono" data-step-chip>Шаг ${idx} из ${steps.length}</span>${rec ? `<span class="chip chip-lime">${icon('check', 12)} пройден · ${rec.score}/${rec.total}</span>` : ''}</div>
            <h1 class="page-title">${h(les.title)}</h1>
          </div>
          <div class="lesson-head-side"><div class="head-grade small-grade"><b>${String(idx).padStart(2, '0')}</b><span>шаг</span></div></div>
        </header>
        <div class="lesson-layout">
          <section class="panel lesson-think">
            <div class="eyebrow">Вопрос и твоя идея</div>
            <h2 class="lesson-q">${h(les.problem)}</h2>
            <label class="field-label" for="lesson-note">Твои мысли</label>
            <textarea class="textarea lesson-note" id="lesson-note" data-lesson-note placeholder="Как бы ты ответил? Запиши идею, формулу или пример из жизни…">${h(note)}</textarea>
            <div class="between small note-hint"><span class="muted">Идея сохраняется автоматически в учебной тетради.</span><span class="mono" data-note-state>${note.trim() ? 'черновик сохранён' : 'пусто'}</span></div>
            <div class="row-wrap mt-2">
              <button type="button" class="btn btn-primary" data-lesson-save>${icon('notebook', 17)}<span data-save-label>${saved ? 'Обновить в тетради' : 'В тетрадь'}</span></button>
              <button type="button" class="btn btn-ghost" data-lesson-reveal aria-expanded="false">${icon('eye', 17)}<span>Посмотреть объяснение</span></button>
            </div>
            <div class="lesson-explain" data-lesson-explain hidden>
              <div class="callout callout-tip">${icon('lightbulb', 19)}<div><div class="eyebrow">Идея</div><p class="mt-1">${FZ.nl(les.idea)}</p></div></div>
              <div class="theory-box"><div class="eyebrow">Теория</div><p class="text-block mt-1">${FZ.nl(les.theory)}</p></div>
            </div>
          </section>
          <section class="panel lesson-quiz-panel">
            <div class="between"><div><div class="eyebrow">Проверь себя</div><h2 class="panel-title mt-1">Самопроверка урока</h2></div><span class="chip chip-lime mono">${qs.length} ${FZ.plural(qs.length, 'вопрос', 'вопроса', 'вопросов')}</span></div>
            <p class="sec-sub mb-2">Отвечай своими словами или числом. На вопрос даётся две попытки; если не получилось — покажем ответ и объяснение.</p>
            <div data-learn-quiz></div>
          </section>
        </div>
      </div>`;
    }
    // контрольная
    const qs = step.sec.lessons.map((les, i) => Object.assign({}, les.questions[(i + 1) % 4], { lessonId: les.id, lessonTitle: les.title, context: les.title }));
    FZ.ui.learnQuiz = { questions: qs, kind: 'control', stepId: step.id, total: qs.length, pass: 0.7, sectionTitle: step.sectionTitle };
    return `<div class="page-enter">
      ${FZ.backLink('К программе', { section: 'learning' })}
      <header class="lesson-head">
        <div class="lesson-head-main">
          <div class="row-wrap gap-sm"><span class="chip chip-orange">${l.grade} класс</span><span class="chip">${h(step.sectionName)}</span><span class="chip chip-yellow">Контрольная работа</span><span class="chip chip-mono">Шаг ${idx} из ${steps.length}</span></div>
          <h1 class="page-title">Контрольная: ${h(step.sectionTitle)}</h1>
          <p class="page-sub">${qs.length} ${FZ.plural(qs.length, 'вопрос', 'вопроса', 'вопросов')} — по одному из каждого урока модуля. Проходной балл — 70%. Если не получится с первого раза, покажем, какие уроки стоит повторить.</p>
        </div>
        <div class="lesson-head-side"><div class="head-grade small-grade"><b>${icon('target', 30)}</b><span>модуль ${steps.filter((s) => s.kind === 'control').indexOf(step) + 1}</span></div></div>
      </header>
      <section class="panel quiz-sheet">
        <div data-learn-quiz></div>
      </section>
    </div>`;
  }

  /* ================= итоговая работа ================= */
  function finalView() {
    const l = L(); const steps = stepsFor(l.grade);
    const done = steps.filter((s) => l.completed[s.id]).length;
    if (done < steps.length) {
      return `<div class="page-enter">${FZ.backLink('К программе', { section: 'learning' })}${FZ.emptyState('lock', 'Итоговая работа пока закрыта', `Нужно пройти все шаги маршрута: осталось ${steps.length - done}.`, `<a class="btn btn-primary" data-link href="?section=learning&tab=route">Открыть маршрут</a>`)}</div>`;
    }
    const lessons = allLessons(l.grade);
    const step = Math.max(1, Math.floor(lessons.length / 10));
    const picked = [];
    for (let i = 0; i < lessons.length && picked.length < 10; i += step) {
      const les = lessons[i];
      const q = les.questions[(1 + picked.length) % 3];
      picked.push(Object.assign({}, q, { lessonId: les.id, lessonTitle: les.title, context: les.title }));
    }
    FZ.ui.learnCurrent = { final: true, grade: l.grade, nextId: null };
    FZ.ui.learnQuiz = { questions: picked, kind: 'final', stepId: 'final-' + l.grade, total: picked.length, pass: 0.7 };
    const fin = l.final;
    return `<div class="page-enter">
      ${FZ.backLink('К программе', { section: 'learning' })}
      <header class="lesson-head">
        <div class="lesson-head-main">
          <div class="row-wrap gap-sm"><span class="chip chip-orange">${l.grade} класс</span><span class="chip chip-yellow">Итоговая работа</span><span class="chip chip-mono">${picked.length} вопросов · проходной балл 70%</span></div>
          <h1 class="page-title">Итоговая работа по курсу</h1>
          <p class="page-sub">Финальная проверка всего курса ${l.grade} класса: вопросы собраны из разных модулей. Отвечай внимательно — на каждый вопрос две попытки, затем покажем верный ответ и объяснение.</p>
        </div>
        <div class="lesson-head-side"><div class="head-grade small-grade"><b>${icon('trophy', 30)}</b><span>финал</span></div></div>
      </header>
      <div class="row gap-sm mb-2" data-final-rating-wrap></div>
      <section class="panel quiz-sheet">
        <div data-learn-quiz></div>
      </section>
    </div>`;
  }

  /* ================= универсальный квиз ================= */
  function quizShell(q, i, total, extra) {
    return `<div class="quiz-top"><span class="chip chip-mono">Вопрос ${i + 1} из ${total}</span><div class="quiz-dots">${Array.from({ length: total }, (_, k) => `<span class="qdot ${k < i ? 'done' : k === i ? 'now' : ''}"></span>`).join('')}</div></div>
      ${q.context ? `<div class="quiz-context small muted">${icon('bookOpen', 14)} ${h(q.context)}</div>` : ''}
      <h3 class="quiz-q">${h(q.prompt)}</h3>${extra || ''}`;
  }

  function mountQuiz(container, cfg) {
    if (!container || !cfg) return;
    const questions = cfg.questions;
    let idx = 0, score = 0, attempts = 0, details = [], finished = false;
    function finish() {
      finished = true;
      const total = questions.length;
      const passRatio = cfg.pass || 0.7;
      const passed = score / total >= passRatio;
      const weak = Array.from(new Set(details.filter((d) => !d.ok).map((d) => d.q.lessonId)));
      if (cfg.kind === 'lesson') {
        const l = L(); const prev = l.completed[cfg.stepId];
        l.completed[cfg.stepId] = { score: Math.max(Number(prev && prev.score || 0), score), total, date: prev && prev.date ? prev.date : FZ.now() };
        saveL();
        showLessonResult(container, score, total);
      } else if (cfg.kind === 'control') {
        const l = L(); const prev = l.completed[cfg.stepId];
        if (passed) l.completed[cfg.stepId] = { score: Math.max(Number(prev && prev.score || 0), score), total, date: prev && prev.date ? prev.date : FZ.now() };
        saveL();
        showTestResult(container, { kind: 'control', score, total, passed, weak, cfg });
      } else if (cfg.kind === 'final') {
        const l = L();
        l.final = { done: passed, score, total, date: FZ.now() };
        saveL();
        showTestResult(container, { kind: 'final', score, total, passed, weak, cfg });
      }
    }
    function showLessonResult(box, sc, total) {
      const cur = FZ.ui.learnCurrent || {};
      const pct = Math.round(sc / total * 100);
      const msg = sc === total ? 'Блестяще! Все ответы верные.' : sc >= Math.ceil(total * 0.6) ? 'Хорошо! Основа усвоена, можно двигаться дальше.' : 'Шаг пройден. Загляни в объяснение ещё раз — и следующий урок пойдёт легче.';
      const grade = cur.grade || L().grade;
      const nextInfo = cur.nextId ? unlockInfo(grade, cur.nextId) : null;
      const nextLocked = !!(nextInfo && !nextInfo.done && !nextInfo.unlocked);
      box.innerHTML = `<div class="quiz-result pop">
        <div class="quiz-result-ico ${sc === total ? 'gold' : ''}">${sc === total ? '🏆' : '✅'}</div>
        <div class="eyebrow">Шаг пройден</div>
        <h3 class="sec-title mt-1">${sc} из ${total} верно</h3>
        <p class="muted mt-1">${msg} Результат сохранён в маршруте.</p>
        ${nextLocked ? `<div class="callout callout-info mt-2 unlock-note">${icon('clock', 19)}<div><b>Следующий шаг откроется через ${timerSpan(nextInfo.availableAt)}.</b> Новый шаг открывается раз в 24 часа после прохождения предыдущего — при любом темпе.</div></div>` : ''}
        <div class="row-wrap mt-3" style="justify-content:center">
          ${cur.nextId && !nextLocked ? `<button type="button" class="btn btn-primary btn-lg" data-quiz-next-step="${FZ.attr(cur.nextId)}"><span>Следующий шаг</span>${icon('arrow-right', 18)}</button>` : cur.nextId ? `<a class="btn btn-primary btn-lg" data-link href="?section=learning&tab=route">${icon('route', 18)}<span>К маршруту</span></a>` : `<a class="btn btn-primary btn-lg" data-link href="?section=learning&tab=final">${icon('trophy', 18)}<span>К итоговой работе</span></a>`}
          <a class="btn btn-ghost" data-link href="?section=learning&tab=route">${icon('route', 17)}<span>Маршрут</span></a>
          <button type="button" class="btn btn-ghost" data-quiz-restart>${icon('rotate', 16)}<span>Ещё раз</span></button>
        </div>
      </div>`;
      const nextBtn = box.querySelector('[data-quiz-next-step]');
      if (nextBtn) nextBtn.addEventListener('click', () => FZ.go({ section: 'learning', tab: 'step', id: nextBtn.dataset.quizNextStep }));
      const again = box.querySelector('[data-quiz-restart]');
      if (again) again.addEventListener('click', () => { idx = 0; score = 0; attempts = 0; details = []; finished = false; render(); });
    }
    function showTestResult(box, info) {
      const { kind, score: sc, total, passed, weak, cfg: c } = info;
      const weakLessons = weak.map((id) => allLessons(L().grade).find((x) => x.id === id)).filter(Boolean);
      const cur = FZ.ui.learnCurrent || {};
      const curGrade = cur.grade || L().grade;
      const nextInfo = kind === 'control' && cur.nextId ? unlockInfo(curGrade, cur.nextId) : null;
      const nextLocked = !!(nextInfo && !nextInfo.done && !nextInfo.unlocked);
      let html = `<div class="quiz-result pop">
        <div class="quiz-result-ico ${passed ? 'gold' : ''}">${passed ? '🏆' : '📚'}</div>
        <div class="eyebrow">${kind === 'final' ? 'Итоговая работа' : 'Контрольная работа'}</div>
        <h3 class="sec-title mt-1">${passed ? (kind === 'final' ? 'Итоговая пройдена!' : 'Контрольная пройдена!') : 'Пока не хватает баллов'}</h3>
        <p class="quiz-big-score"><b>${sc}</b> из ${total} <span class="muted">· ${Math.round(sc / total * 100)}%</span></p>
        <p class="muted">${passed ? (kind === 'final' ? 'Отличная работа. Курс полностью пройден!' : 'Отличная работа. Модуль засчитан.') : 'Нужно не меньше 70%. Повтори темы ниже и попробуй ещё раз — вопросы те же, так что подготовиться реально.'}</p>`;
      if (kind === 'final' && passed) {
        html += `<div class="final-finish">
          <div><div class="eyebrow">Оцени программу</div><p class="small muted mt-1">Насколько удобной и полезной она тебе показалась? Оценка сохранится в профиле.</p></div>
          <div class="rating-row"><input type="range" min="1" max="100" step="1" value="${L().rating || 85}" data-rating-range class="lab-range" /><output class="lab-value mono" data-rating-out>${L().rating || 85} / 100</output></div>
          <div class="row-wrap"><button type="button" class="btn btn-primary" data-rating-save>${icon('star', 16)}<span>Сохранить оценку</span></button><span class="small muted">Оценку можно изменить в любой момент.</span></div>
        </div>`;
      }
      if (!passed && weakLessons.length) {
        html += `<div class="quiz-repeat"><div class="eyebrow">Что повторить</div><div class="row-wrap mt-1">${weakLessons.map((les) => { const s = stepsFor(L().grade).find((x) => x.id === les.id); return s ? `<a class="pill" data-link href="${FZ.attr(FZ.qs({ section: 'learning', tab: 'step', id: s.id }))}">${icon('bookOpen', 14)} ${h(les.title)}</a>` : ''; }).join('')}</div></div>`;
      }
      if (passed && nextLocked) {
        html += `<div class="callout callout-info mt-2 unlock-note" style="width:100%;text-align:left">${icon('clock', 19)}<div><b>Следующий шаг откроется через ${timerSpan(nextInfo.availableAt)}.</b> Новый шаг открывается раз в 24 часа после прохождения предыдущего.</div></div>`;
      }
      html += `<div class="row-wrap mt-3" style="justify-content:center">
        ${passed ? `<a class="btn btn-primary btn-lg" data-link href="?section=learning">${icon('route', 18)}<span>${kind === 'final' ? 'Завершить программу' : 'К программе'}</span></a>${kind === 'control' && cur.nextId && !nextLocked ? `<button type="button" class="btn btn-ghost" data-quiz-next-step="${FZ.attr(cur.nextId)}"><span>Следующий шаг</span>${icon('arrow-right', 17)}</button>` : ''}` : `<button type="button" class="btn btn-primary btn-lg" data-quiz-retry>${icon('rotate', 17)}<span>Попробовать ещё раз</span></button>`}
        ${kind !== 'final' ? `<a class="btn btn-ghost" data-link href="?section=learning&tab=route">${icon('route', 17)}<span>Маршрут</span></a>` : ''}
      </div></div>`;
      box.innerHTML = html;
      const nextBtn = box.querySelector('[data-quiz-next-step]');
      if (nextBtn) nextBtn.addEventListener('click', () => FZ.go({ section: 'learning', tab: 'step', id: nextBtn.dataset.quizNextStep }));
      const retry = box.querySelector('[data-quiz-retry]');
      if (retry) retry.addEventListener('click', () => {
        idx = 0; score = 0; attempts = 0; details = []; finished = false;
        if (kind === 'control') cfg.questions = FZ.shuffle(cfg.questions);
        if (kind === 'final') cfg.questions = FZ.shuffle(cfg.questions);
        render();
      });
      const range = box.querySelector('[data-rating-range]');
      const out = box.querySelector('[data-rating-out]');
      if (range && out) range.addEventListener('input', () => { out.textContent = range.value + ' / 100'; });
      const saveBtn = box.querySelector('[data-rating-save]');
      if (saveBtn && range) saveBtn.addEventListener('click', () => { const l = L(); l.rating = Number(range.value); saveL(); FZ.toast('Оценка сохранена: ' + l.rating + ' из 100'); });
    }
    function render() {
      if (idx >= questions.length) { finish(); return; }
      const q = questions[idx];
      container.innerHTML = `<div class="quiz-box">${quizShell(q, idx, questions.length)}
        <form class="quiz-form" autocomplete="off" novalidate>
          <div class="answer-row">
            <span class="input-unit-wrap grow"><input class="input quiz-input" type="text" placeholder="${q.unit ? 'Число' : 'Твой ответ…'}" aria-label="Твой ответ" /><span class="unit-suffix mono">${h(q.unit || '')}</span></span>
            <button type="submit" class="btn btn-primary">${icon('check', 17)}<span>Ответить</span></button>
          </div>
          <div class="quiz-feedback" aria-live="polite"></div>
        </form></div>`;
      const form = container.querySelector('.quiz-form');
      const inp = container.querySelector('.quiz-input');
      const fb = container.querySelector('.quiz-feedback');
      inp.focus({ preventScroll: false });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = inp.value.trim();
        if (!val) { FZ.toast('Напиши ответ — хотя бы предположение', 'info'); return; }
        if (FZ.checkText(val, q.answers || [], q.unit || '')) {
          const first = attempts === 0;
          if (first) score++;
          details.push({ q, ok: first });
          fb.innerHTML = `<div class="callout callout-ok mt-2">${icon('checkCircle', 19)}<div><b>${first ? 'Верно!' : 'Верно — но это была вторая попытка.'}</b>${q.explain ? `<div class="text-block mt-1">${FZ.nl(q.explain)}</div>` : ''}</div></div><div class="row mt-2"><button type="button" class="btn btn-primary" data-q-next>${idx + 1 < questions.length ? 'Следующий вопрос' : (cfg.kind === 'lesson' ? 'Показать результат' : 'Подвести итог')} ${icon('arrow-right', 17)}</button></div>`;
          inp.disabled = true; form.querySelector('button[type=submit]').disabled = true;
          fb.querySelector('[data-q-next]').addEventListener('click', () => { idx++; attempts = 0; render(); });
        } else {
          attempts++;
          if (attempts === 1) {
            fb.innerHTML = `<div class="callout callout-bad mt-2">${icon('xCircle', 19)}<div><b>Пока неверно.</b> Проверь формулу, единицы измерения и знак. Осталась ещё одна попытка.</div></div>`;
            inp.select();
          } else {
            details.push({ q, ok: false });
            fb.innerHTML = `<div class="callout callout-info mt-2">${icon('bookOpen', 19)}<div><b>Правильный ответ: ${h((q.answers || [])[0] || '')}${q.unit ? ' ' + h(q.unit) : ''}.</b>${q.explain ? `<div class="text-block mt-1">${FZ.nl(q.explain)}</div>` : ''}</div></div><div class="row mt-2"><button type="button" class="btn btn-primary" data-q-next>${idx + 1 < questions.length ? 'Следующий вопрос' : (cfg.kind === 'lesson' ? 'Показать результат' : 'Подвести итог')} ${icon('arrow-right', 17)}</button></div>`;
            inp.disabled = true; form.querySelector('button[type=submit]').disabled = true;
            fb.querySelector('[data-q-next]').addEventListener('click', () => { idx++; attempts = 0; render(); });
          }
        }
      });
    }
    render();
  }

  /* ================= монтаж раздела ================= */
  FZ.mounts.learning = function (root, route) {
    const l = L();
    // мастер
    const wiz = root.querySelector('[data-wizard-root]');
    if (wiz) {
      const isEdit = route.edit === '1';
      function rebind() {
        const w = FZ.ui.wizard;
        wiz.querySelectorAll('[data-wiz-grade]').forEach((b) => b.addEventListener('click', () => { w.grade = Number(b.dataset.wizGrade); redraw(); }));
        wiz.querySelectorAll('[data-wiz-pace]').forEach((b) => b.addEventListener('click', () => { w.pace = b.dataset.wizPace; redraw(); }));
        wiz.querySelectorAll('[data-wiz-level]').forEach((b) => b.addEventListener('click', () => { w.level = b.dataset.wizLevel; redraw(); }));
        const back = wiz.querySelector('[data-wiz-back]'); if (back) back.addEventListener('click', () => { w.step = Math.max(1, w.step - 1); redraw(); });
        const next = wiz.querySelector('[data-wiz-next]'); if (next) next.addEventListener('click', () => {
          if (w.step < 3) { w.step++; redraw(); return; }
          if (isEdit) { applyWizard(); FZ.go({ section: 'learning' }); } else { w.step = 4; redraw(); }
        });
        const start = wiz.querySelector('[data-wiz-start]'); if (start) start.addEventListener('click', () => {
          applyWizard();
          const first = stepsFor(l.grade)[0];
          FZ.go({ section: 'learning', tab: 'step', id: first.id });
        });
      }
      function applyWizard() {
        const w = FZ.ui.wizard;
        const prevGrade = l.grade;
        l.grade = w.grade; l.pace = w.pace; l.level = w.level;
        if (prevGrade !== w.grade) { l.final = null; l.rating = null; }
        if (!l.onboarded) { l.onboarded = true; l.startedAt = FZ.now(); }
        if (!l.completed) l.completed = {};
        saveL();
        FZ.ui.wizard = null;
      }
      function redraw() { wiz.innerHTML = wizardHtml(isEdit); rebind(); }
      rebind();
    }

    // кнопки открытия шага / смены класса
    root.querySelectorAll('[data-learning-open]').forEach((b) => b.addEventListener('click', () => FZ.go({ section: 'learning', tab: 'step', id: b.dataset.learningOpen })));
    root.querySelectorAll('[data-learning-next-grade]').forEach((b) => b.addEventListener('click', () => {
      const g = Number(b.dataset.learningNextGrade);
      l.grade = g; l.final = null; l.rating = null; saveL(); FZ.go({ section: 'learning' }); FZ.toast('Новый маршрут: ' + g + ' класс');
    }));

    // урок: заметка и объяснение
    const quizBox = root.querySelector('[data-learn-quiz]');
    if (quizBox && FZ.ui.learnQuiz) mountQuiz(quizBox, FZ.ui.learnQuiz);
    const note = root.querySelector('[data-lesson-note]');
    if (note) {
      const stepId = route.id;
      const stateEl = root.querySelector('[data-note-state]');
      const saveLabel = root.querySelector('[data-save-label]');
      const saveBtn = root.querySelector('[data-lesson-save]');
      const timer = FZ.debounce(() => saveL(), 300);
      note.addEventListener('input', () => {
        l.notes[stepId] = note.value;
        if (stateEl) stateEl.textContent = note.value.trim() ? 'черновик сохранён' : 'пусто';
        timer();
      });
      if (saveBtn) saveBtn.addEventListener('click', () => {
        l.notes[stepId] = note.value;
        if (!note.value.trim()) { FZ.toast('Сначала запиши мысли в поле выше', 'info'); return; }
        l.notebook[stepId] = Date.now(); saveL();
        if (saveLabel) saveLabel.textContent = 'Обновить в тетради';
        FZ.toast('Запись сохранена в учебной тетради');
        const rec = l.completed[stepId];
        if (rec && stateEl) stateEl.textContent = 'в тетради ✓';
      });
      const revBtn = root.querySelector('[data-lesson-reveal]');
      const revBox = root.querySelector('[data-lesson-explain]');
      if (revBtn && revBox) revBtn.addEventListener('click', () => {
        const show = revBox.hidden;
        revBox.hidden = !show;
        revBtn.setAttribute('aria-expanded', String(show));
        revBtn.querySelector('span').textContent = show ? 'Скрыть объяснение' : 'Посмотреть объяснение';
        if (show) revBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
    // тетрадь: удаление
    root.querySelectorAll('[data-note-del]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.noteDel;
      FZ.confirm('Удалить запись?', 'Текст заметки и сохранение в тетради будут удалены. Черновик в уроке тоже очистится.', 'Удалить', () => {
        delete l.notes[id]; delete l.notebook[id]; saveL(); FZ.rerender();
      });
    }));
  };

  /* ================= вход в раздел ================= */
  FZ.views.learning = function (route) {
    const l = L();
    if (route.edit === '1') return wizardView(route);
    if (!l.onboarded) return wizardView(route);
    if (route.tab === 'route') return routeView(route);
    if (route.tab === 'notebook') return notebookView(route);
    if (route.tab === 'step') return stepView(route);
    if (route.tab === 'final') return finalView(route);
    return dashboardView(route);
  };
})();
