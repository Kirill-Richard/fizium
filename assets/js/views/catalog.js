/* ФИЗИУМ — раздел «Каталог»: инженерные устройства, законы, рабочие модели и задачи */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;
  const GRADES = [7, 8, 9, 10, 11];

  function devicesByGrade(g) { return D.catalog.filter((d) => d.grade === Number(g)); }

  function deviceCard(d, idx) {
    const laws = (d.gradeLaws || []).map((l) => l.name);
    return `<a class="device-card" data-link href="${FZ.attr(FZ.qs({ section: 'catalog', topic: d.id, part: 'about' }))}">
      <div class="device-top">
        <span class="device-num mono">${String(idx + 1).padStart(2, '0')}</span>
        <div class="row-wrap gap-sm"><span class="chip chip-orange">${d.grade} класс</span><span class="chip chip-mono">${h(({ fluid: 'жидкость · газ', circuit: 'электричество', optics: 'оптика', thermal: 'тепло', mech: 'механика', waves: 'волны', orbit: 'орбита' })[FZ.Visuals.archetype(d.model.kind)] || 'модель')}</span></div>
      </div>
      <h3>${h(d.title)}</h3>
      <p class="clamp2">${h(d.essence)}</p>
      <div class="device-tags">${laws.slice(0, 2).map((n) => `<span class="chip">${h(n)}</span>`).join('')}${laws.length > 2 ? `<span class="chip chip-mono">+${laws.length - 2}</span>` : ''}</div>
      <div class="device-foot">
        <span class="small muted">${icon('wrench', 14)} ${h(d.profession)}</span>
        <span class="topic-arrow">${icon('arrow-right', 19)}</span>
      </div>
    </a>`;
  }

  /* ================= меню каталога ================= */
  function catalogMenu() {
    const tones = ['orange', 'lime', 'paper', 'pink', 'blue'];
    return `<div class="page-enter">
      ${FZ.backLink('В главное меню', {})}
      ${FZ.pageHead({
        eyebrow: 'Раздел 03 · Каталог',
        title: 'Инженерный каталог',
        sub: '50 реальных устройств и технологий. Разбери, как они устроены, какие законы физики работают внутри, покрути ползунки рабочей модели и реши инженерную задачу.',
        tone: 'blue',
        aside: `<div class="head-art">${icon('atom', 68)}<span class="head-art-chip mono">50 моделей</span></div>`
      })}
      <div class="grade-grid">
        ${GRADES.map((g, i) => {
          const list = devicesByGrade(g);
          return `<a class="grade-card tone-${tones[i]}" data-link href="?section=catalog&grade=${g}">
            <div class="grade-card-top"><span class="grade-big">${g}</span><span class="mono">${list.length} устройств</span></div>
            <div class="grade-card-body">
              <div class="eyebrow">Класс · ${g}</div>
              <h3>${h(D.catalogThemes[String(g)])}</h3>
              <p class="grade-samples">${list.slice(0, 3).map((d) => h(d.title)).join(' · ')}</p>
            </div>
            <div class="hub-foot"><span class="mono">Открыть список</span><span class="hub-arrow">${icon('arrow-right', 18)}</span></div>
          </a>`;
        }).join('')}
      </div>
      <a class="all-search-card" data-link href="?section=catalog&tab=all">
        <span class="all-search-ico">${icon('search', 30)}</span>
        <div class="grow">
          <div class="eyebrow">Все устройства и поиск</div>
          <h3>Найти устройство по названию, профессии или закону</h3>
          <p class="small muted">50 карточек в одном списке с фильтром по классу.</p>
        </div>
        <span class="btn btn-primary">${icon('grid', 17)}<span>Открыть список</span></span>
      </a>
    </div>`;
  }

  /* ================= список по классу ================= */
  function gradeView(route) {
    const grade = GRADES.includes(Number(route.grade)) ? Number(route.grade) : 7;
    const list = devicesByGrade(grade);
    return `<div class="page-enter">
      ${FZ.backLink('К разделам каталога', { section: 'catalog' })}
      ${FZ.pageHead({
        eyebrow: `Инженерный каталог · ${grade} класс`,
        title: D.catalogThemes[String(grade)],
        sub: `Десять устройств, в которых физика ${grade} класса работает по-настоящему: от подводных аппаратов до умных часов.`,
        aside: `<div class="head-grade"><b>${grade}</b><span>класс · ${list.length} устройств</span></div>`
      })}
      <div class="pill-row mb-2">${GRADES.map((g) => `<a class="pill ${g === grade ? 'is-active' : ''}" data-link href="?section=catalog&grade=${g}">${g} класс <span class="count">${devicesByGrade(g).length}</span></a>`).join('')} <a class="pill" data-link href="?section=catalog&tab=all">${icon('search', 14)} Все и поиск</a></div>
      <div class="device-grid">${list.map((d, i) => deviceCard(d, i)).join('')}</div>
    </div>`;
  }

  /* ================= все устройства ================= */
  function allView(route) {
    const grade = GRADES.includes(Number(route.grade)) ? Number(route.grade) : null;
    const q = (route.q || '').trim().toLowerCase().replace(/ё/g, 'е');
    const list = D.catalog.filter((d) => {
      if (grade && d.grade !== grade) return false;
      if (!q) return true;
      const hay = [d.title, d.essence, d.profession, d.connections, d.challenge, ...(d.gradeLaws || []).flatMap((l) => [l.name, l.connection])].join(' ').toLowerCase().replace(/ё/g, 'е');
      return hay.includes(q);
    });
    const mk = (patch) => FZ.qs(Object.assign({ section: 'catalog', tab: 'all', grade: grade || '', q: route.q || '' }, patch));
    return `<div class="page-enter">
      ${FZ.backLink('К разделам каталога', { section: 'catalog' })}
      ${FZ.pageHead({
        eyebrow: 'Инженерный каталог · Все устройства',
        title: 'Все устройства',
        sub: 'Ищи по названию, профессии или закону. Фильтруй по классу, чтобы увидеть устройства своей программы.',
        aside: `<div class="head-badge"><span class="mono">${D.catalog.length}</span><small>устройств<br>в каталоге</small></div>`
      })}
      <div class="filter-panel panel panel-flat">
        <div class="search-box">${icon('search', 18)}<input class="input" type="search" data-search-input data-autofocus placeholder="Например: «ток», «давление», «инженер»…" value="${FZ.attr(route.q || '')}" aria-label="Поиск по каталогу" /></div>
        <div class="pill-row mt-2">
          <span class="filter-label mono">Класс:</span>
          <a class="pill ${!grade ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ grade: '' }))}">Все <span class="count">${D.catalog.length}</span></a>
          ${GRADES.map((g) => `<a class="pill ${grade === g ? 'is-active' : ''}" data-link href="${FZ.attr(mk({ grade: g }))}">${g} класс <span class="count">${devicesByGrade(g).length}</span></a>`).join('')}
        </div>
      </div>
      <p class="small muted mt-2 mb-1">Найдено <b>${list.length}</b> ${FZ.plural(list.length, 'устройство', 'устройства', 'устройств')}${q ? ` по запросу «${h(route.q)}»` : ''}</p>
      ${list.length ? `<div class="device-grid">${list.map((d, i) => deviceCard(d, i)).join('')}</div>` : FZ.emptyState('search', 'Устройства не найдены', 'Попробуй другой запрос — например, «оптика», «тепло» или «инженер».', `<a class="btn btn-sm btn-primary" data-link href="?section=catalog&tab=all">Сбросить поиск</a>`)}
    </div>`;
  }

  /* ================= карточка устройства ================= */
  function deviceDetail(route) {
    const dev = FZ.findDevice(route.topic);
    if (!dev) return `<div class="page-enter">${FZ.backLink('К каталогу', { section: 'catalog' })}${FZ.emptyState('search', 'Устройство не найдено', 'Такой карточки нет в каталоге. Выбери устройство из списка.', `<a class="btn btn-primary" data-link href="?section=catalog&tab=all">Все устройства</a>`)}</div>`;
    let part = ['about', 'laws', 'model', 'task'].includes(route.part) ? route.part : 'about';
    const tabs = [
      { id: 'about', label: 'Как устроено', ico: 'wrench' },
      { id: 'laws', label: 'Законы', ico: 'scale' },
      { id: 'model', label: 'Модель', ico: 'sliders' },
      { id: 'task', label: 'Задача', ico: 'target' },
    ];
    const tabHref = (p) => FZ.qs({ section: 'catalog', topic: dev.id, part: p });
    let body = '';

    if (part === 'about') {
      body = `<div class="stack">
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Как устроено</h2><span class="chip chip-mono">${icon('wrench', 14)} ${h(dev.profession)}</span></div>
          <p class="lead">${FZ.nl(dev.essence)}</p>
          ${dev.parts && dev.parts.length ? `<h3 class="mini-title mt-3">Из чего состоит</h3><div class="parts-grid">${dev.parts.map((p, i) => `<div class="part-card"><span class="part-num mono">${String(i + 1).padStart(2, '0')}</span><div><h4>${h(p.name)}</h4><p>${FZ.nl(p.description)}</p></div></div>`).join('')}</div>` : ''}
          <div class="callout callout-info mt-3">${icon('compass', 19)}<div><b>Связь с курсом.</b> ${FZ.nl(dev.connections)}</div></div>
        </section>
        <section class="panel panel-flat source-panel">
          <div class="row-wrap between">
            <div class="small muted">${icon('info', 15)} Упрощённый учебный опыт иллюстрирует физику устройства. Настройки модели не являются инструкцией к реальному оборудованию.</div>
            ${dev.source && dev.source.url ? `<a class="text-link small" target="_blank" rel="noopener noreferrer" href="${FZ.attr(dev.source.url)}">${icon('external', 15)} ${h(dev.source.title || 'Источник')}</a>` : ''}
          </div>
        </section>
      </div>`;
    }

    if (part === 'laws') {
      const relTopics = (dev.topics || []).map((id) => FZ.findCurriculum(id)).filter(Boolean);
      body = `<div class="stack">
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Какие законы работают</h2><span class="chip chip-lime mono">${(dev.gradeLaws || []).length} ${FZ.plural((dev.gradeLaws || []).length, 'закон', 'закона', 'законов')}</span></div>
          <div class="law-cards">${(dev.gradeLaws || []).map((l, i) => `<div class="law-card"><span class="part-num mono">${String(i + 1).padStart(2, '0')}</span><div><h4>${h(l.name)}</h4><p>${FZ.nl(l.connection)}</p></div></div>`).join('')}</div>
          <div class="callout callout-tip mt-3">${icon('lightbulb', 19)}<div><b>Как связаны темы.</b> ${FZ.nl(dev.connections)}</div></div>
        </section>
        ${relTopics.length ? `<section class="panel panel-flat">
          <div class="eyebrow">Темы теории, которые помогают понять устройство</div>
          <div class="link-cards mt-2">${relTopics.map((t, i) => `<a class="link-card" data-link href="${FZ.attr(FZ.qs({ section: 'theory', grade: t.grade, topic: t.id, part: t.labId ? 'lab' : 'overview' }))}">
            <span class="lc-num mono">${String(i + 1).padStart(2, '0')}</span><span class="lc-title">${h(t.name)} <span class="small muted">· ${t.grade} класс</span></span><span class="lc-arrow">${icon('arrow-up-right', 18)}</span>
          </a>`).join('')}</div>
        </section>` : ''}
      </div>`;
    }

    if (part === 'model') {
      const m = dev.model;
      const vals = m.parameters.map((p) => p.value);
      const res = FZModel.calc(m, vals);
      FZ.ui.model = { devId: dev.id, vals: vals.slice() };
      body = `<div class="model-layout" data-model-root data-device-id="${FZ.attr(dev.id)}">
        <div class="model-stage-col">
          <div class="model-stage panel panel-flat" data-model-stage>${FZ.Visuals.svg(dev, vals, res)}</div>
          <div class="model-readouts" data-model-readouts>${res.readings.map((r) => `<div class="model-readout"><span>${h(r.label)}</span><b>${h(FZModel.fmt(r.value))} <small>${h(r.unit || '')}</small></b></div>`).join('')}</div>
          <div class="callout callout-info model-explain" data-model-explain>${icon('lightbulb', 18)}<div>${FZ.h(res.explanation || '')}</div></div>
        </div>
        <div class="model-side panel panel-flat">
          <div class="between"><div class="eyebrow">Ползунки опыта</div><span class="model-status ${res.meets ? 'ok' : 'wait'}" data-model-status>${res.meets ? '✓ условие выполнено' : '○ условие не выполнено'}</span></div>
          <div class="model-controls">${m.parameters.map((p, i) => `<label class="model-control">
            <div class="between"><span class="model-control-label">${h(p.label)}</span><output class="lab-value mono" data-model-out="${i}">${h(FZ.fmtNum(p.value, 3))} ${h(p.unit || '')}</output></div>
            <input class="lab-range" type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}" data-model-param="${i}" />
            <div class="between small muted mono"><span>${h(FZ.fmtNum(p.min, 3))}</span><span>${h(FZ.fmtNum(p.max, 3))} ${h(p.unit || '')}</span></div>
          </label>`).join('')}</div>
          <pre class="formula-block model-formula" data-model-formula>${h(res.formula || '')}</pre>
          <div class="callout callout-question model-cond">${icon('target', 18)}<div><b>Цель опыта.</b> ${FZ.nl(m.condition || '')}</div></div>
          <p class="small muted mt-1">${FZ.nl(m.note || '')}</p>
          <div class="row-wrap mt-2">
            <button type="button" class="btn btn-sm btn-ghost" data-model-reset>${icon('rotate', 15)}<span>Исходные настройки</span></button>
            <a class="btn btn-sm btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'practice', tab: 'tutor', askDevice: dev.id, askDeviceValues: vals.join(',') }))}">${icon('sparkles', 15)}<span>Спросить помощника</span></a>
          </div>
        </div>
      </div>`;
    }

    if (part === 'task') {
      const fields = dev.challengeFields || [];
      body = `<div class="stack">
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Инженерная задача</h2><span class="chip chip-orange mono">${h(dev.profession)}</span></div>
          <p class="text-block lead">${FZ.nl(dev.challenge)}</p>
          <div class="mt-2"><button type="button" class="btn btn-sm btn-ghost" data-ch-hints-toggle>${icon('lightbulb', 16)}<span>Показать подсказки</span></button></div>
          <div class="callout callout-tip mt-2" data-ch-hints hidden>${icon('lightbulb', 19)}<div><b>Подсказки.</b><ol class="crit-list">${(dev.hints || []).map((x) => `<li class="mono">${h(x)}</li>`).join('')}</ol></div></div>
          <hr class="divider" />
          <form data-challenge-form novalidate autocomplete="off">
            <div class="ch-fields">${fields.map((f, i) => {
              if (f.kind === 'choice') {
                return `<label class="ch-field" data-ch-field="${i}"><span class="field-label">${h(f.label)}</span>
                  <select class="select" data-ch-index="${i}"><option value="">Выбери ответ…</option>${(f.options || []).map((o) => `<option value="${FZ.attr(o.value)}">${h(o.label)}</option>`).join('')}</select>
                  <small class="ch-feedback"></small></label>`;
              }
              return `<label class="ch-field" data-ch-field="${i}"><span class="field-label">${h(f.label)}${f.unit ? ` <span class="unit">· ${h(f.unit)}</span>` : ''}</span>
                <span class="input-unit-wrap"><input class="input" type="text" inputmode="decimal" data-ch-index="${i}" placeholder="Введи значение" /><span class="unit-suffix mono">${h(f.unit || '')}</span></span>
                <small class="ch-feedback"></small></label>`;
            }).join('')}</div>
            <div class="row-wrap mt-2">
              <button type="submit" class="btn btn-primary">${icon('check', 18)}<span>Проверить решение</span></button>
              <span class="small muted">Числа проверяются с допуском 1% — округление не помешает.</span>
            </div>
            <div data-ch-result aria-live="polite"></div>
          </form>
        </section>
        <section class="panel panel-flat source-panel">
          <div class="row-wrap between">
            <div class="small muted">${icon('info', 15)} Задача — учебная модель. Реальные инженерные расчёты требуют запаса прочности и проверки по нормам.</div>
            <a class="btn btn-sm btn-ghost" data-link href="${FZ.attr(FZ.qs({ section: 'catalog', topic: dev.id, part: 'model' }))}">${icon('sliders', 15)}<span>Проверить в модели</span></a>
          </div>
        </section>
      </div>`;
    }

    return `<div class="page-enter">
      ${FZ.backLink('К устройствам каталога', dev.grade ? { section: 'catalog', grade: dev.grade } : { section: 'catalog' })}
      <header class="device-hero">
        <div class="device-hero-main">
          <div class="row-wrap gap-sm"><span class="chip chip-orange">${dev.grade} класс</span><span class="chip">${h(dev.theme)}</span></div>
          <h1 class="page-title">${h(dev.title)}</h1>
          <div class="device-hero-meta"><span class="chip chip-mono">${icon('wrench', 13)} ${h(dev.profession)}</span><span class="chip chip-mono">${icon('atom', 13)} ${h(dev.id.toUpperCase())}</span></div>
        </div>
        <div class="device-hero-side">${FZ.starBtn('devices', dev.id, 'Устройство в избранном')}</div>
      </header>
      <nav class="tabs" aria-label="Разделы устройства">
        ${tabs.map((t) => `<a class="tab ${t.id === part ? 'is-active' : ''}" data-link href="${FZ.attr(tabHref(t.id))}">${icon(t.ico, 16)}<span>${h(t.label)}</span></a>`).join('')}
      </nav>
      <div class="device-body">${body}</div>
    </div>`;
  }

  /* ================= монтаж модели и задачи ================= */
  FZ.mounts.catalog = function (root, route) {
    const dev = route.topic ? FZ.findDevice(route.topic) : null;
    if (!dev) return;
    const modelRoot = root.querySelector('[data-model-root]');
    if (modelRoot) {
      const m = dev.model;
      const vals = m.parameters.map((p) => p.value);
      const stage = modelRoot.querySelector('[data-model-stage]');
      const readouts = modelRoot.querySelector('[data-model-readouts]');
      const explain = modelRoot.querySelector('[data-model-explain] div');
      const status = modelRoot.querySelector('[data-model-status]');
      const formula = modelRoot.querySelector('[data-model-formula]');
      function update() {
        const res = FZModel.calc(m, vals);
        stage.innerHTML = FZ.Visuals.svg(dev, vals, res);
        readouts.innerHTML = res.readings.map((r) => `<div class="model-readout"><span>${h(r.label)}</span><b>${h(FZModel.fmt(r.value))} <small>${h(r.unit || '')}</small></b></div>`).join('');
        explain.textContent = res.explanation || '';
        status.textContent = res.meets ? '✓ условие выполнено' : '○ условие не выполнено';
        status.className = 'model-status ' + (res.meets ? 'ok' : 'wait');
        formula.textContent = res.formula || '';
      }
      modelRoot.querySelectorAll('[data-model-param]').forEach((inp) => {
        const i = Number(inp.dataset.modelParam);
        const p = m.parameters[i];
        const out = modelRoot.querySelector(`[data-model-out="${i}"]`);
        const handler = () => { vals[i] = Number(inp.value); if (out) out.textContent = FZ.fmtNum(vals[i], 3) + ' ' + (p.unit || ''); update(); };
        inp.addEventListener('input', handler);
        inp.addEventListener('change', handler);
      });
      const reset = modelRoot.querySelector('[data-model-reset]');
      if (reset) reset.addEventListener('click', () => { m.parameters.forEach((p, i) => { vals[i] = p.value; const inp = modelRoot.querySelector(`[data-model-param="${i}"]`); if (inp) inp.value = p.value; const out = modelRoot.querySelector(`[data-model-out="${i}"]`); if (out) out.textContent = FZ.fmtNum(p.value, 3) + ' ' + (p.unit || ''); }); update(); });
      const ask = modelRoot.querySelector('a[href*="askDeviceValues"]');
      if (ask) ask.addEventListener('click', (e) => { e.preventDefault(); const res = FZModel.calc(m, vals); const q = FZ.qs({ section: 'practice', tab: 'tutor', askDevice: dev.id, askDeviceValues: vals.join(',') }); try { history.pushState({}, '', q); } catch (err) { location.search = q; return; } if (FZ.onRoute) FZ.onRoute({ scroll: true }); });
    }
    const chForm = root.querySelector('[data-challenge-form]');
    if (chForm) {
      const fields = dev.challengeFields || [];
      const hintBtn = root.querySelector('[data-ch-hints-toggle]');
      const hints = root.querySelector('[data-ch-hints]');
      if (hintBtn && hints) hintBtn.addEventListener('click', () => { hints.hidden = !hints.hidden; hintBtn.querySelector('span').textContent = hints.hidden ? 'Показать подсказки' : 'Скрыть подсказки'; });
      chForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const resultBox = chForm.querySelector('[data-ch-result]');
        let correct = 0, answered = 0;
        fields.forEach((f, i) => {
          const wrap = chForm.querySelector(`[data-ch-field="${i}"]`);
          const el = chForm.querySelector(`[data-ch-index="${i}"]`);
          const fb = wrap.querySelector('.ch-feedback');
          const raw = (el.value || '').trim();
          let ok = false, empty = !raw;
          if (!empty) {
            answered++;
            if (f.kind === 'choice') ok = raw === String(f.value);
            else {
              const num = Number(raw.replace(/\s+/g, '').replace(',', '.'));
              const exp = Number(f.value);
              const tol = Math.abs(exp) * (f.relativeTolerance || 0.01) + 1e-9;
              ok = Number.isFinite(num) && Math.abs(num - exp) <= tol;
            }
          }
          if (ok) correct++;
          wrap.classList.toggle('is-good', ok);
          wrap.classList.toggle('is-bad', !empty && !ok);
          fb.textContent = empty ? 'Заполни это поле' : ok ? '✓ Верно' : '✗ Пока неверно — проверь единицы и формулу';
        });
        if (!answered) { resultBox.innerHTML = ''; FZ.toast('Сначала заполни поля ответа', 'info'); return; }
        if (correct === fields.length) {
          resultBox.innerHTML = `<div class="callout callout-ok mt-2">${icon('checkCircle', 20)}<div><b>Верно! Все ${fields.length} ${FZ.plural(fields.length, 'поле', 'поля', 'полей')} с ответом сошлись.</b> Ты разобрался в устройстве. Можно проверить себя на модели или открыть следующее устройство.</div></div>`;
          FZ.toast('Задача решена!');
        } else {
          resultBox.innerHTML = `<div class="callout callout-bad mt-2">${icon('xCircle', 20)}<div><b>Верно ${correct} из ${fields.length}.</b> Исправь остальные ответы и проверь ещё раз. Если совсем не сходится — открой подсказки: там формулы и ход мысли.</div></div>`;
        }
      });
    }
  };

  /* ================= вход в раздел ================= */
  FZ.views.catalog = function (route) {
    if (route.topic) return deviceDetail(route);
    if (route.tab === 'all') return allView(route);
    if (route.grade) return gradeView(route);
    return catalogMenu();
  };
})();
