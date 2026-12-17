/* ФИЗИУМ — раздел «Соревнования»: соло на время, тренировочная дуэль с ботом и локальный рейтинг */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;
  const GRADES = [7, 8, 9, 10, 11];
  const MODES = { solo: 'Соло', duel: 'Дуэль', rating: 'Рейтинг' };
  const BOT = {
    calm: { name: '@спокойный_ум', accuracy: 0.55, rating: 900, label: 'Спокойный', desc: 'решает верно примерно 55% задач' },
    steady: { name: '@ровный_темп', accuracy: 0.72, rating: 1050, label: 'Ровный', desc: 'решает верно примерно 72% задач' },
    strong: { name: '@олимпиадник', accuracy: 0.88, rating: 1200, label: 'Сильный', desc: 'решает верно примерно 88% задач' }
  };
  const RATING_BOTS = [
    { name: 'квант', rating: 1284, games: 34 },
    { name: 'ньютон_1643', rating: 1211, games: 29 },
    { name: 'ом_профи', rating: 1147, games: 41 },
    { name: 'импульс', rating: 1093, games: 22 },
    { name: 'маятник', rating: 1042, games: 18 },
    { name: 'фотон', rating: 987, games: 25 },
    { name: 'вектор', rating: 931, games: 12 },
    { name: 'сила_тока', rating: 854, games: 16 }
  ];
  const STOP_WORDS = new Set(['и', 'в', 'на', 'с', 'по', 'к', 'из', 'от', 'до', 'для', 'что', 'как', 'или', 'не', 'а', 'но', 'же', 'ли', 'то', 'при', 'над', 'под', 'без', 'через', 'это', 'его', 'она', 'они', 'равно', 'если', 'чем', 'тем', 'где', 'так', 'все', 'всё', 'уже', 'еще', 'ещё', 'был', 'была', 'быть', 'есть', 'могут', 'можно', 'нужно', 'этом', 'этот', 'эта', 'эти', 'того', 'чему', 'который', 'которая', 'которое', 'которые', 'только', 'после', 'перед', 'между', 'также', 'более', 'менее', 'очень', 'будет', 'будут', 'свой', 'своя', 'своё', 'свои', 'один', 'одна', 'одно']);

  function settings() { return FZ.state.contest; }
  function fill(n, len) { return String(n).padStart(len, ' ').replace(/ /g, '0'); }
  function timerText(ms) {
    const t = Math.max(0, Math.ceil(ms / 1000));
    return fill(Math.floor(t / 60), 2) + ':' + fill(t % 60, 2);
  }
  function stopTimer() { if (FZ.ui.contestTimer) { clearInterval(FZ.ui.contestTimer); FZ.ui.contestTimer = null; } }
  FZ.stopContestTimer = stopTimer;

  /* ---------- подбор задач ---------- */
  async function pickRoundTasks(st) {
    const topics = D.practiceTopics.filter((t) => t.grade === Number(st.grade) && !t.id.startsWith('literature-'));
    const banks = await Promise.all(topics.map((t) => FZ.loadBank(t.id)));
    let pool = banks.flat();
    pool = pool.filter((t) => {
      if (st.type !== 'all' && t.type !== st.type) return false;
      if (st.level !== 'all') {
        if (st.level === 'hard') { if (!(t.difficulty === 'hard' || t.difficulty === 'olympiad')) return false; }
        else if (t.difficulty !== st.level) return false;
      }
      return FZ.partsForTask(t).length > 0;
    });
    // уникальность по условию
    const seen = new Set(); const uniq = [];
    pool.forEach((t) => { const k = t.condition.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 140); if (!seen.has(k)) { seen.add(k); uniq.push(t); } });
    const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const s = shuffle(uniq);
    const base = { easy: 45, medium: 70, hard: 100, olympiad: 135 };
    const secs = (t) => Math.round(base[t.difficulty] || 70);
    const budget = st.minutes * 60 * 0.82;
    const picked = []; let used = 0;
    for (const t of s) {
      if (picked.length >= 12) break;
      if (used + secs(t) > budget && picked.length >= 1) continue;
      picked.push(t); used += secs(t);
    }
    if (!picked.length && s.length) picked.push(s[0]);
    return picked;
  }

  function startRound() {
    const st = settings();
    const mode = FZ.ui.contestMode === 'duel' ? 'duel' : 'solo';
    FZ.ui.contestLoading = true; FZ.ui.contestError = ''; FZ.ui.round = null;
    FZ.rerender();
    pickRoundTasks(st).then((tasks) => {
      FZ.ui.contestLoading = false;
      if (!tasks.length) { FZ.ui.contestError = 'Нет задач для выбранных настроек. Увеличь время или измени сложность / тип задач.'; FZ.rerender(); return; }
      const now = Date.now();
      const bot = mode === 'duel' ? BOT[st.bot] || BOT.steady : null;
      FZ.ui.round = {
        kind: mode, settings: Object.assign({}, st), tasks, idx: 0, score: 0, resolved: 0,
        details: [], startedAt: now, until: now + st.minutes * 60 * 1000, finished: false, wasFinished: false,
        bot: bot ? { cfg: bot, score: 0, correct: 0, last: null, plan: tasks.map(() => Math.random() < bot.accuracy) } : null,
        values: [], modeState: null
      };
      FZ.rerender();
    }).catch(() => {
      FZ.ui.contestLoading = false; FZ.ui.contestError = 'Не удалось загрузить банк задач. Проверь, что папка bank доступна, и попробуй ещё раз.'; FZ.rerender();
    });
  }

  function partValue(parts, values) { return values.map((v) => String(v || '').trim()); }

  function finishRound(reason) {
    const r = FZ.ui.round;
    if (!r || r.finished) return;
    stopTimer();
    r.finished = true; r.finishReason = reason; r.finishedAt = Date.now();
    r.spentMs = Math.min(r.until, r.finishedAt) - r.startedAt;
    if (r.kind === 'duel' && r.bot) {
      const st = FZ.state.duel;
      const userR = st.rating, botR = r.bot.cfg.rating;
      const exp = 1 / (1 + Math.pow(10, (botR - userR) / 400));
      let actual = 0.5;
      if (r.score > r.bot.score) actual = 1; else if (r.score < r.bot.score) actual = 0;
      const delta = Math.round(24 * (actual - exp));
      st.rating = Math.max(100, userR + delta);
      st.games = (st.games || 0) + 1;
      if (actual === 1) st.wins = (st.wins || 0) + 1; else if (actual === 0) st.losses = (st.losses || 0) + 1; else st.draws = (st.draws || 0) + 1;
      st.history = [{ ts: Date.now(), user: r.score, bot: r.bot.score, delta, mode: r.bot.cfg.label }].concat(st.history || []).slice(0, 20);
      r.ratingChange = { delta, before: userR, after: st.rating };
      r.result = actual === 1 ? 'win' : actual === 0 ? 'lose' : 'draw';
      FZ.save.duel();
    }
    FZ.rerender();
  }

  /* ================= разметка ================= */
  function tabsHtml(mode) {
    return [`solo`, `duel`, `rating`].map((m) => `<a class="contest-tab ${mode === m ? 'is-active' : ''}" data-link href="?section=contest&mode=${m}">${icon(m === 'solo' ? 'zap' : m === 'duel' ? 'duel' : 'crown', 18)}<span>${MODES[m]}</span></a>`).join('');
  }
  function settingsForm(mode) {
    const st = settings();
    const pill = (key, val, label) => `<button type="button" class="pill ${String(st[key]) === String(val) ? 'is-active' : ''}" data-c-setting="${key}" data-c-value="${val}">${h(label)}</button>`;
    return `<div class="contest-form-grid">
      <div class="contest-field"><div class="field-label">Класс</div><div class="pill-row">${GRADES.map((g) => pill('grade', g, g + ' класс')).join('')}</div></div>
      <div class="contest-field"><div class="field-label">Тип задач</div><div class="pill-row">${pill('type', 'all', 'Смешанный')}${pill('type', 'qualitative', 'На понимание')}${pill('type', 'quantitative', 'Расчётные')}</div></div>
      <div class="contest-field"><div class="field-label">Сложность</div><div class="pill-row">${pill('level', 'all', 'Любая')}${pill('level', 'easy', 'Лёгкая')}${pill('level', 'medium', 'Средняя')}${pill('level', 'hard', 'Сложная')}</div></div>
      <div class="contest-field"><div class="field-label">Контроль времени</div><div class="pill-row">${[5, 10, 20, 30].map((m) => pill('minutes', m, m + ' мин')).join('')}</div></div>
      ${mode === 'duel' ? `<div class="contest-field"><div class="field-label">Соперник-бот</div><div class="pill-row">${Object.keys(BOT).map((k) => pill('bot', k, BOT[k].label + ' · ' + BOT[k].desc)).join('')}</div></div>` : ''}
    </div>`;
  }

  function partsFields(task, values) {
    const parts = FZ.partsForTask(task);
    return parts.map((p, i) => {
      const label = p.label === 'Выберите утверждение' ? 'Выберите верное утверждение' : p.label;
      if (Array.isArray(p.choices) && p.choices.length) {
        return `<div class="answer-field"><div class="field-label">${h(label)}</div><div class="choice-row" role="group" aria-label="${FZ.attr(label)}">${p.choices.map((c) => `<button type="button" class="choice-btn ${values[i] === c ? 'is-active' : ''}" data-c-choice="${i}" data-c-val="${FZ.attr(c)}">${h(c)}</button>`).join('')}</div></div>`;
      }
      return `<label class="answer-field"><span class="field-label">${h(label)}${p.unit ? ` <span class="unit">· ${h(p.unit)}</span>` : ''}</span><span class="input-unit-wrap"><input class="input contest-input" type="text" autocomplete="off" spellcheck="false" data-c-input="${i}" placeholder="Введи ответ…" value="${FZ.attr(values[i] || '')}" /><span class="unit-suffix mono">${h(p.unit || '')}</span></span></label>`;
    }).join('');
  }

  function resultHtml(r) {
    const total = r.tasks.length;
    const pct = total ? Math.round(r.score / total * 100) : 0;
    const spent = Math.max(0, Math.round((r.spentMs || 0) / 1000));
    const mm = Math.floor(spent / 60), ss = spent % 60;
    let title, sub, ico;
    if (r.kind === 'duel') {
      const win = r.result === 'win', draw = r.result === 'draw';
      ico = win ? '🏆' : draw ? '🤝' : '💪';
      title = win ? 'Победа в дуэли!' : draw ? 'Ничья' : 'Соперник оказался быстрее';
      sub = `Ты: ${r.score} · ${r.bot.cfg.name}: ${r.bot.score} · ${r.bot.cfg.label} бот`;
    } else {
      ico = pct >= 80 ? '🏆' : pct >= 50 ? '🔥' : '📚';
      title = pct >= 80 ? 'Отличный раунд!' : pct >= 50 ? 'Хороший результат' : 'Есть куда расти';
      sub = `Верных ответов: ${r.score} из ${total} · ${pct}%`;
    }
    return `<section class="panel contest-result pop">
      <div class="result-head"><div class="result-ico">${ico}</div><div><div class="eyebrow">${r.kind === 'duel' ? 'Дуэль завершена' : 'Раунд завершён'}${r.finishReason === 'time' ? ' · время вышло' : ''}</div><h2 class="sec-title mt-1">${title}</h2><p class="lead mt-1">${sub}</p></div></div>
      <div class="result-stats">
        <div><b>${r.score}</b><span>верных</span></div>
        <div><b>${r.resolved - r.score}</b><span>ошибок и пропусков</span></div>
        <div><b>${mm}:${fill(ss, 2)}</b><span>время раунда</span></div>
        ${r.kind === 'duel' && r.ratingChange ? `<div><b>${r.ratingChange.after} <small class="${r.ratingChange.delta >= 0 ? 'up' : 'down'}">${r.ratingChange.delta >= 0 ? '+' : ''}${r.ratingChange.delta}</small></b><span>рейтинг</span></div>` : `<div><b>${pct}%</b><span>точность</span></div>`}
      </div>
      <div class="result-list">
        ${r.tasks.map((t, i) => {
          const d = r.details.find((x) => x.idx === i);
          const ok = d && d.ok;
          return `<div class="result-row ${ok ? 'ok' : 'bad'}">
            <span class="rs-status">${ok ? icon('check', 15) : icon('x', 15)}</span>
            <div class="grow"><b>${h(t.title)}</b><small>${FZ.typeLabel(t.type)} · ${FZ.diffLabel(t.difficulty)}${d ? (d.skipped ? ' · пропущено' : ok ? ' · верно' : ' · неверно') : ' · не успел(а)'}</small></div>
          </div>`;
        }).join('')}
      </div>
      <div class="row-wrap mt-3">
        <button type="button" class="btn btn-primary btn-lg" data-contest-again>${icon('rotate', 18)}<span>Новый раунд</span></button>
        <a class="btn btn-ghost" data-link href="?section=contest&mode=${r.kind === 'duel' ? 'duel' : 'solo'}">${icon('arrow-left', 17)}<span>К режимам</span></a>
        <a class="btn btn-ghost" data-link href="?section=contest&mode=rating">${icon('crown', 17)}<span>Рейтинг</span></a>
      </div>
    </section>`;
  }

  function roundHtml(r) {
    const total = r.tasks.length;
    const t = r.tasks[r.idx];
    const left = r.until - Date.now();
    const head = `<div class="round-head">
      <div class="row-wrap gap-sm"><span class="chip chip-orange">${r.kind === 'duel' ? 'Дуэль с ботом' : 'Соло на время'}</span><span class="chip chip-mono">${r.settings.grade} класс · ${r.settings.minutes} мин</span>${r.bot ? `<span class="chip">${h(r.bot.cfg.label)} бот · ${r.bot.cfg.name}</span>` : ''}</div>
      <div class="round-timer" data-round-timer>${icon('clock', 20)}<span class="mono" data-timer>${timerText(left)}</span></div>
    </div>`;
    if (r.finished) return '';
    const progress = `<div class="round-progress"><div class="between small"><span>Задача ${Math.min(r.idx + 1, total)} из ${total}</span><span>Счёт: <b>${r.score}</b>${r.bot ? ` · бот: <b>${r.bot.score}</b>` : ''}</span></div><div class="bar big"><i style="width:${Math.round(r.idx / total * 100)}%"></i></div></div>`;
    const body = `<div data-round-body></div>`;
    return `<section class="panel contest-stage" data-round-stage>${head}${progress}${body}</section>`;
  }

  function renderRoundBody() {
    const r = FZ.ui.round;
    const box = document.querySelector('[data-round-body]');
    if (!r || !box) return;
    if (r.finished) return;
    const total = r.tasks.length;
    const task = r.tasks[r.idx];
    r.values = FZ.partsForTask(task).map(() => '');
    r.modeState = 'ask';
    box.innerHTML = `<div class="round-q">
      <div class="row-wrap gap-sm mb-1"><span class="chip">${FZ.typeLabel(task.type)}</span><span class="chip">${FZ.diffLabel(task.difficulty)}</span>${task.ref ? `<span class="chip chip-mono">${h(task.ref.slice(0, 46))}${task.ref.length > 46 ? '…' : ''}</span>` : ''}</div>
      <h2 class="round-title">${h(task.title)}</h2>
      <p class="round-condition text-block">${FZ.nl(task.condition)}</p>
      ${(task.figures || []).map((f) => `<figure class="task-figure"><img src="${FZ.attr(f.src)}" alt="${FZ.attr(f.alt || 'Рисунок')}" /></figure>`).join('')}
      <form class="round-form" novalidate autocomplete="off">
        <div class="answer-fields">${partsFields(task, r.values)}</div>
        <div class="row-wrap mt-2"><button type="submit" class="btn btn-primary btn-lg">${icon('check', 18)}<span>Ответить</span></button><button type="button" class="btn btn-ghost" data-c-skip>Пропустить</button><span class="small muted">Ответ проверяется сразу, время идёт</span></div>
      </form>
      <div data-round-feedback></div>
    </div>`;
    const form = box.querySelector('.round-form');
    box.querySelectorAll('[data-c-input]').forEach((inp) => inp.addEventListener('input', () => { r.values[Number(inp.dataset.cInput)] = inp.value; }));
    box.querySelectorAll('[data-c-choice]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.cChoice); r.values[i] = b.dataset.cVal;
      box.querySelectorAll(`[data-c-choice="${i}"]`).forEach((x) => x.classList.toggle('is-active', x === b));
    }));
    function resolve(skipped) {
      if (r.modeState !== 'ask') return;
      r.modeState = 'feedback';
      let ok = false;
      if (!skipped) ok = FZ.checkTask(task, r.values);
      r.resolved++;
      if (ok) r.score++;
      let botOk = null;
      if (r.bot) { botOk = r.bot.plan[r.idx]; if (botOk) { r.bot.score++; r.bot.correct++; } r.bot.last = botOk; }
      r.details.push({ idx: r.idx, ok, skipped: !!skipped, botOk });
      const isLast = r.idx + 1 >= total;
      const fb = box.querySelector('[data-round-feedback]');
      box.querySelectorAll('.contest-input, .choice-btn').forEach((el) => { el.disabled = true; });
      const submitBtn = box.querySelector('.round-form button[type=submit]'); if (submitBtn) submitBtn.disabled = true;
      const skipBtn = box.querySelector('[data-c-skip]'); if (skipBtn) skipBtn.disabled = true;
      let tone = ok ? 'ok' : 'bad';
      let headline = ok ? 'Верно!' : (skipped ? 'Неверно или пропущено' : 'Неверно');
      let extra = '';
      if (!ok) {
        const parts = FZ.partsForTask(task);
        const right = parts.map((p) => (p.answers || [])[0]).filter(Boolean);
        if (right.length) extra = ` Правильный ответ: <b>${h(right.join('; '))}</b>${parts[0] && parts[0].unit && right.length === 1 ? ' ' + h(parts[0].unit) : ''}.`;
      }
      if (r.bot) extra += ` Бот ответил ${botOk ? 'верно' : 'неверно'}.`;
      fb.innerHTML = `<div class="callout callout-${tone} mt-2">${icon(ok ? 'checkCircle' : 'xCircle', 19)}<div><b>${headline}.</b>${extra}</div></div><div class="row mt-2"><button type="button" class="btn btn-primary" data-c-next>${isLast ? 'Показать результат' : 'Следующая задача'} ${icon('arrow-right', 17)}</button></div>`;
      fb.querySelector('[data-c-next]').addEventListener('click', () => {
        if (isLast) { finishRound('done'); return; }
        r.idx++; renderRoundBody(); updateProgress();
      });
      updateProgress();
    }
    function updateProgress() {
      const root = document.querySelector('[data-round-stage]');
      if (!root) return;
      const labels = root.querySelectorAll('.round-progress .between span');
      if (labels[1]) labels[1].innerHTML = `Счёт: <b>${r.score}</b>${r.bot ? ` · бот: <b>${r.bot.score}</b>` : ''}`;
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const parts = FZ.partsForTask(task);
      if (r.values.some((v) => !String(v || '').trim())) { FZ.toast('Заполни все поля ответа', 'info'); return; }
      resolve(false);
    });
    const skip = box.querySelector('[data-c-skip]'); if (skip) skip.addEventListener('click', () => resolve(true));
  }

  /* ================= рейтинг ================= */
  function ratingView() {
    const me = FZ.state.duel;
    const rows = RATING_BOTS.map((b) => ({ name: b.name, rating: b.rating, games: b.games, me: false }));
    rows.push({ name: (FZ.state.profile.name || 'ты').replace(/^@/, ''), rating: me.rating, games: me.games || 0, me: true });
    rows.sort((a, b) => b.rating - a.rating);
    const myPlace = rows.findIndex((x) => x.me) + 1;
    return `<section class="panel rating-panel">
      <div class="panel-head"><div><div class="eyebrow">Локальный рейтинг</div><h2 class="panel-title mt-1">Рейтинг дуэлей</h2><p class="sec-sub">Стартовый рейтинг — 1000. Очки начисляются за исход тренировочной дуэли с ботом (шахматная система Эло, K = 24).</p></div><div class="rating-my"><span class="mono small muted">ТВОЁ МЕСТО</span><b>#${myPlace}</b><span class="mono">${me.rating}</span></div></div>
      <div class="rating-table-wrap"><table class="rating-table">
        <thead><tr><th>Место</th><th>Игрок</th><th class="num">Рейтинг</th><th class="num">Дуэли</th></tr></thead>
        <tbody>${rows.map((r, i) => `<tr class="${r.me ? 'is-me' : ''}"><td class="mono">${i + 1}</td><td><span class="rating-ava ${r.me ? 'me' : ''}">${h(r.name.slice(0, 1).toUpperCase())}</span><b>@${h(r.name)}</b>${r.me ? '<span class="chip chip-orange">это ты</span>' : ''}</td><td class="num mono"><b>${r.rating}</b></td><td class="num mono">${r.games}</td></tr>`).join('')}</tbody>
      </table></div>
      <div class="callout callout-info mt-2">${icon('info', 18)}<div>Рейтинг хранится в этом браузере: онлайн-сервера у офлайн-версии нет. Сыграй тренировочную дуэль, чтобы изменить свою позицию.</div></div>
      <div class="row-wrap mt-2"><a class="btn btn-primary" data-link href="?section=contest&mode=duel">${icon('duel', 17)}<span>Сыграть дуэль с ботом</span></a>${me.games ? `<button type="button" class="btn btn-ghost btn-sm" data-contest-reset-rating>${icon('rotate', 15)}<span>Сбросить рейтинг</span></button>` : ''}</div>
    </section>`;
  }

  function modePanel(mode) {
    if (mode === 'rating') return ratingView();
    const r = FZ.ui.round;
    if (r && r.finished && !r.dismissed) return resultHtml(r);
    if (FZ.ui.contestLoading) return `<section class="panel"><div class="loading-row"><span class="spinner"></span><span>Подбираем задачи и загружаем банк…</span></div></section>`;
    const isDuel = mode === 'duel';
    return `<section class="contest-card panel">
      <div class="contest-card-head"><div class="contest-ico">${icon(isDuel ? 'duel' : 'zap', 28)}</div><div><div class="eyebrow">${isDuel ? 'Дуэль' : 'Соло'}</div><h2 class="panel-title mt-1">${isDuel ? 'Тренировочная дуэль с ботом' : 'Соло на время'}</h2><p class="sec-sub">${isDuel ? 'Онлайн-комнаты требуют сервера, поэтому здесь — честная офлайн-дуэль: вы решаете одинаковые задачи, бот отвечает с заданной вероятностью. Побеждает тот, у кого больше верных ответов.' : 'Количество и объём задач зависят от времени раунда. Отвечай быстро, но внимательно: за ошибку балл не снимается, но время уходит.'}</p></div></div>
      ${FZ.ui.contestError ? `<div class="callout callout-bad mb-2">${icon('alert', 18)}<div>${h(FZ.ui.contestError)}</div></div>` : ''}
      ${settingsForm(mode)}
      <div class="row-wrap mt-3"><button type="button" class="btn btn-primary btn-lg" data-contest-start>${icon('play', 18)}<span>${isDuel ? 'Начать дуэль' : 'Начать раунд'}</span></button><span class="small muted">${isDuel ? 'Рейтинг изменится по итогам дуэли' : 'Результат не влияет на рейтинг'}</span></div>
    </section>`;
  }

  /* ================= представление ================= */
  FZ.views.contest = function (route) {
    stopTimer();
    const mode = ['solo', 'duel', 'rating'].includes(route.mode) ? route.mode : 'solo';
    if (FZ.ui.contestMode !== mode) {
      FZ.ui.contestMode = mode;
      if (FZ.ui.round && FZ.ui.round.finished) FZ.ui.round = null;
      FZ.ui.contestError = '';
    }
    const r = FZ.ui.round;
    const activeRound = r && !r.finished;
    let panel;
    if (activeRound) panel = roundHtml(r);
    else panel = modePanel(mode);
    return `<div class="page-enter contest-view">
      ${FZ.backLink('В главное меню', {})}
      ${FZ.pageHead({
        eyebrow: 'Раздел 05 · Соревнования',
        title: 'Соревнования',
        sub: 'Проверь себя на скорость: соло-раунд на время, тренировочная дуэль с ботом и рейтинг. Класс, тип задач, сложность и время — на твой выбор.',
        tone: 'pink',
        aside: `<div class="head-art">${icon('trophy', 66)}<span class="head-art-chip mono">${activeRound ? 'раунд идёт' : '3 режима'}</span></div>`
      })}
      ${activeRound ? `<div class="pill-row mb-2"><button type="button" class="btn btn-sm btn-ghost" data-contest-abort>${icon('arrow-left', 15)}<span>Прервать раунд</span></button></div>` : `<nav class="contest-tabs" aria-label="Режим соревнований">${tabsHtml(mode)}</nav>`}
      ${panel}
    </div>`;
  };

  FZ.mounts.contest = function (root, route) {
    const mode = FZ.ui.contestMode || 'solo';
    // настройки
    root.querySelectorAll('[data-c-setting]').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.cSetting, raw = b.dataset.cValue;
      const val = ['grade', 'minutes'].includes(key) ? Number(raw) : raw;
      FZ.state.contest[key] = val; FZ.save.contest();
      FZ.ui.contestError = '';
      FZ.rerender();
    }));
    const startBtn = root.querySelector('[data-contest-start]');
    if (startBtn) startBtn.addEventListener('click', startRound);
    const again = root.querySelector('[data-contest-again]');
    if (again) again.addEventListener('click', () => { FZ.ui.round = null; startRound(); });
    const abort = root.querySelector('[data-contest-abort]');
    if (abort) abort.addEventListener('click', () => {
      const r = FZ.ui.round;
      FZ.confirm('Прервать раунд?', 'Текущий результат не сохранится, а время раунда сгорит.', 'Прервать', () => { stopTimer(); FZ.ui.round = null; FZ.rerender(); });
    });
    const resetR = root.querySelector('[data-contest-reset-rating]');
    if (resetR) resetR.addEventListener('click', () => FZ.confirm('Сбросить рейтинг?', 'Рейтинг вернётся к стартовым 1000, статистика дуэлей обнулится.', 'Сбросить', () => {
      FZ.state.duel = { rating: 1000, games: 0, wins: 0, losses: 0, draws: 0, history: [] }; FZ.save.duel(); FZ.rerender();
    }));

    const r = FZ.ui.round;
    if (!r || r.finished) return;
    renderRoundBody();
    const tick = () => {
      if (!document.body.contains(root)) { stopTimer(); return; }
      const left = r.until - Date.now();
      const el = root.querySelector('[data-timer]');
      if (el) el.textContent = timerText(left);
      const timerBox = root.querySelector('[data-round-timer]');
      if (timerBox && left < 30000) timerBox.classList.add('low');
      if (left <= 0) finishRound('time');
    };
    tick();
    FZ.ui.contestTimer = setInterval(tick, 250);
  };
})();
