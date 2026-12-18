/* ФИЗИУМ — раздел «Соревнования»: соло на время, онлайн-дуэли, серверный рейтинг и тренировка с ботом */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;
  const GRADES = [7, 8, 9, 10, 11];
  const BOT = {
    calm: { name: '@спокойный_ум', accuracy: 0.55, label: 'Спокойный', desc: 'решает верно примерно 55% задач' },
    steady: { name: '@ровный_темп', accuracy: 0.72, label: 'Ровный', desc: 'решает верно примерно 72% задач' },
    strong: { name: '@олимпиадник', accuracy: 0.88, label: 'Олимпиадник', desc: 'решает верно примерно 88% задач' }
  };

  function settings() { return FZ.state.contest; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function timerText(ms) {
    const t = Math.max(0, Math.ceil(ms / 1000));
    return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60);
  }
  function stopTimer() { if (FZ.ui.contestTimer) { clearInterval(FZ.ui.contestTimer); FZ.ui.contestTimer = null; } }
  FZ.stopContestTimer = stopTimer;

  /* ================= соло и бот ================= */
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
    const seen = new Set(); const uniq = [];
    pool.forEach((t) => { const k = t.condition.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 140); if (!seen.has(k)) { seen.add(k); uniq.push(t); } });
    const s = FZ.shuffle(uniq);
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
    const mode = FZ.ui.contestMode === 'bot' ? 'bot' : 'solo';
    FZ.ui.contestLoading = true; FZ.ui.contestError = ''; FZ.ui.round = null;
    FZ.rerender();
    pickRoundTasks(st).then((tasks) => {
      FZ.ui.contestLoading = false;
      if (!tasks.length) { FZ.ui.contestError = 'Нет задач для выбранных настроек. Увеличь время или измени сложность / тип задач.'; FZ.rerender(); return; }
      const now = Date.now();
      const bot = mode === 'bot' ? BOT[st.bot] || BOT.steady : null;
      FZ.ui.round = {
        kind: mode, settings: Object.assign({}, st), tasks, idx: 0, score: 0, resolved: 0,
        details: [], startedAt: now, until: now + st.minutes * 60 * 1000, finished: false,
        bot: bot ? { cfg: bot, score: 0, last: null, plan: tasks.map(() => Math.random() < bot.accuracy) } : null,
        values: [], modeState: null
      };
      FZ.rerender();
    }).catch(() => {
      FZ.ui.contestLoading = false; FZ.ui.contestError = 'Не удалось загрузить банк задач. Проверь соединение и попробуй ещё раз.'; FZ.rerender();
    });
  }

  function finishRound(reason) {
    const r = FZ.ui.round;
    if (!r || r.finished) return;
    stopTimer();
    r.finished = true; r.finishReason = reason; r.finishedAt = Date.now();
    r.spentMs = Math.min(r.until, r.finishedAt) - r.startedAt;
    if (r.kind === 'bot' && r.bot) {
      r.result = r.score > r.bot.score ? 'win' : r.score < r.bot.score ? 'lose' : 'draw';
    }
    FZ.rerender();
  }

  /* ================= разметка соло/бота ================= */
  function tabsHtml(mode) {
    const active = mode === 'bot' ? '' : mode;
    return `<a class="contest-tab ${active === 'solo' ? 'is-active' : ''}" data-link href="?section=contest&mode=solo">${icon('zap', 18)}<span>Соло</span></a>
      <a class="contest-tab ${active === 'duel' ? 'is-active' : ''}" data-link href="?section=contest&mode=duel">${icon('duel', 18)}<span>Дуэль</span></a>
      <a class="contest-tab ${active === 'rating' ? 'is-active' : ''}" data-link href="?section=contest&mode=rating">${icon('crown', 18)}<span>Рейтинг</span></a>`;
  }

  function settingsForm(mode) {
    const st = settings();
    const pill = (key, val, label) => `<button type="button" class="pill ${String(st[key]) === String(val) ? 'is-active' : ''}" data-c-setting="${key}" data-c-value="${val}">${h(label)}</button>`;
    return `<div class="contest-form-grid">
      <div class="contest-field"><div class="field-label">Класс</div><div class="pill-row">${GRADES.map((g) => pill('grade', g, g + ' класс')).join('')}</div></div>
      <div class="contest-field"><div class="field-label">Тип задач</div><div class="pill-row">${pill('type', 'all', 'Смешанный')}${pill('type', 'qualitative', 'На понимание')}${pill('type', 'quantitative', 'Расчётные')}</div></div>
      <div class="contest-field"><div class="field-label">Сложность</div><div class="pill-row">${pill('level', 'all', 'Любая')}${pill('level', 'easy', 'Лёгкая')}${pill('level', 'medium', 'Средняя')}${pill('level', 'hard', 'Сложная')}</div></div>
      <div class="contest-field"><div class="field-label">Контроль времени</div><div class="pill-row">${[5, 10, 20, 30].map((m) => pill('minutes', m, m + ' мин')).join('')}</div></div>
      ${mode === 'bot' ? `<div class="contest-field"><div class="field-label">Соперник-бот</div><div class="pill-row">${Object.keys(BOT).map((k) => pill('bot', k, BOT[k].label + ' · ' + BOT[k].desc)).join('')}</div></div>` : ''}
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
    let title, sub, ico, eyebrow;
    if (r.kind === 'bot') {
      const win = r.result === 'win', draw = r.result === 'draw';
      ico = win ? '🏆' : draw ? '🤝' : '💪';
      title = win ? 'Победа над ботом!' : draw ? 'Ничья с ботом' : 'Бот оказался быстрее';
      sub = `Ты: ${r.score} · ${r.bot.cfg.name}: ${r.bot.score} · ${r.bot.cfg.label} бот`;
      eyebrow = 'Тренировка с ботом';
    } else {
      ico = pct >= 80 ? '🏆' : pct >= 50 ? '🔥' : '📚';
      title = pct >= 80 ? 'Отличный раунд!' : pct >= 50 ? 'Хороший результат' : 'Есть куда расти';
      sub = `Верных ответов: ${r.score} из ${total} · ${pct}%`;
      eyebrow = 'Раунд завершён';
    }
    return `<section class="panel contest-result pop">
      <div class="result-head"><div class="result-ico">${ico}</div><div><div class="eyebrow">${eyebrow}${r.finishReason === 'time' ? ' · время вышло' : ''}</div><h2 class="sec-title mt-1">${title}</h2><p class="lead mt-1">${sub}</p></div></div>
      <div class="result-stats">
        <div><b>${r.score}</b><span>верных</span></div>
        <div><b>${r.resolved - r.score}</b><span>ошибок и пропусков</span></div>
        <div><b>${Math.floor(spent / 60)}:${pad2(spent % 60)}</b><span>время раунда</span></div>
        <div><b>${pct}%</b><span>точность</span></div>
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
        <a class="btn btn-ghost" data-link href="?section=contest&mode=${r.kind === 'bot' ? 'bot' : 'solo'}">${icon('arrow-left', 17)}<span>К настройкам</span></a>
        <a class="btn btn-ghost" data-link href="?section=contest&mode=duel">${icon('duel', 17)}<span>Онлайн-дуэль</span></a>
      </div>
    </section>`;
  }

  function roundHtml(r) {
    const total = r.tasks.length;
    const left = r.until - Date.now();
    const head = `<div class="round-head">
      <div class="row-wrap gap-sm"><span class="chip chip-orange">${r.kind === 'bot' ? 'Тренировка с ботом' : 'Соло на время'}</span><span class="chip chip-mono">${r.settings.grade} класс · ${r.settings.minutes} мин</span>${r.bot ? `<span class="chip">${h(r.bot.cfg.label)} бот · ${r.bot.cfg.name}</span>` : ''}</div>
      <div class="round-timer" data-round-timer>${icon('clock', 20)}<span class="mono" data-timer>${timerText(left)}</span></div>
    </div>`;
    const progress = `<div class="round-progress"><div class="between small"><span>Задача ${Math.min(r.idx + 1, total)} из ${total}</span><span>Счёт: <b>${r.score}</b>${r.bot ? ` · бот: <b>${r.bot.score}</b>` : ''}</span></div><div class="bar big"><i style="width:${Math.round(r.idx / total * 100)}%"></i></div></div>`;
    return `<section class="panel contest-stage" data-round-stage>${head}${progress}<div data-round-body></div></section>`;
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
        <div class="row-wrap mt-2"><button type="submit" class="btn btn-primary btn-lg">${icon('check', 18)}<span>Ответить</span></button><button type="button" class="btn btn-ghost" data-c-skip>Пропустить</button><span class="small muted">Ответ проверяется сразу, время идёт. На серверный рейтинг влияет только онлайн-дуэль.</span></div>
      </form>
      <div data-round-feedback></div>
    </div>`;
    const form = box.querySelector('.round-form');
    box.querySelectorAll('[data-c-input]').forEach((inp) => inp.addEventListener('input', () => { r.values[Number(inp.dataset.cInput)] = inp.value; }));
    box.querySelectorAll('[data-c-choice]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.cChoice); r.values[i] = b.dataset.cVal;
      box.querySelectorAll(`[data-c-choice="${i}"]`).forEach((x) => x.classList.toggle('is-active', x === b));
    }));
    function updateProgress() {
      const rootEl = document.querySelector('[data-round-stage]');
      if (!rootEl) return;
      const labels = rootEl.querySelectorAll('.round-progress .between span');
      if (labels[1]) labels[1].innerHTML = `Счёт: <b>${r.score}</b>${r.bot ? ` · бот: <b>${r.bot.score}</b>` : ''}`;
    }
    function resolve(skipped) {
      if (r.modeState !== 'ask') return;
      r.modeState = 'feedback';
      let ok = false;
      if (!skipped) ok = FZ.checkTask(task, r.values);
      r.resolved++;
      if (ok) r.score++;
      let botOk = null;
      if (r.bot) { botOk = r.bot.plan[r.idx]; if (botOk) r.bot.score++; r.bot.last = botOk; }
      r.details.push({ idx: r.idx, ok, skipped: !!skipped, botOk });
      const isLast = r.idx + 1 >= total;
      const fb = box.querySelector('[data-round-feedback]');
      box.querySelectorAll('.contest-input, .choice-btn').forEach((el) => { el.disabled = true; });
      const submitBtn = box.querySelector('.round-form button[type=submit]'); if (submitBtn) submitBtn.disabled = true;
      const skipBtn = box.querySelector('[data-c-skip]'); if (skipBtn) skipBtn.disabled = true;
      let extra = '';
      if (!ok) {
        const parts = FZ.partsForTask(task);
        const right = parts.map((p) => (p.answers || [])[0]).filter(Boolean);
        if (right.length) extra = ` Правильный ответ: <b>${h(right.join('; '))}</b>${parts[0] && parts[0].unit && right.length === 1 ? ' ' + h(parts[0].unit) : ''}.`;
      }
      if (r.bot) extra += ` Бот ответил ${botOk ? 'верно' : 'неверно'}.`;
      fb.innerHTML = `<div class="callout callout-${ok ? 'ok' : 'bad'} mt-2">${icon(ok ? 'checkCircle' : 'xCircle', 19)}<div><b>${ok ? 'Верно!' : (skipped ? 'Неверно или пропущено' : 'Неверно')}</b>${extra}</div></div><div class="row mt-2"><button type="button" class="btn btn-primary" data-c-next>${isLast ? 'Показать результат' : 'Следующая задача'} ${icon('arrow-right', 17)}</button></div>`;
      fb.querySelector('[data-c-next]').addEventListener('click', () => {
        if (isLast) { finishRound('done'); return; }
        r.idx++; renderRoundBody(); updateProgress();
      });
      updateProgress();
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (r.values.some((v) => !String(v || '').trim())) { FZ.toast('Заполни все поля ответа', 'info'); return; }
      resolve(false);
    });
    const skip = box.querySelector('[data-c-skip]'); if (skip) skip.addEventListener('click', () => resolve(true));
  }

  /* ================= онлайн-дуэли ================= */
  function onlineState() {
    if (!FZ.ui.online) FZ.ui.online = { room: null, code: null, loading: false, loadingCode: null, error: '', feedback: null, pollTimer: null, pollInFlight: false, pollError: '' };
    return FZ.ui.online;
  }
  FZ.stopOnlinePoll = function () { const o = FZ.ui.online; if (o && o.pollTimer) { clearInterval(o.pollTimer); o.pollTimer = null; } };
  const ACTIVE_ROOM_KEY = 'fizium_online_room';
  function isLiveStatus(s) { return ['waiting', 'countdown', 'active'].includes(s); }
  function saveActiveRoom(room) {
    try {
      if (room && isLiveStatus(room.status)) sessionStorage.setItem(ACTIVE_ROOM_KEY, room.code);
      else sessionStorage.removeItem(ACTIVE_ROOM_KEY);
    } catch (e) {}
  }
  function clearActiveRoom() { try { sessionStorage.removeItem(ACTIVE_ROOM_KEY); } catch (e) {} }
  function savedActiveRoom() { try { return sessionStorage.getItem(ACTIVE_ROOM_KEY) || ''; } catch (e) { return ''; } }
  FZ.resetOnlineRoom = function () {
    FZ.stopOnlinePoll(); clearActiveRoom();
    const o = onlineState();
    o.room = null; o.code = null; o.feedback = null; o.error = ''; o.loading = false; o.pollError = ''; o.busy = false;
  };

  async function loadOrJoinRoom(code) {
    const o = onlineState();
    code = String(code || '').toUpperCase().trim();
    o.loading = true; o.error = ''; o.code = code; o.busy = false;
    try {
      let res;
      try {
        res = await FZ.api('/api/duel', { method: 'POST', body: { action: 'join', code } });
      } catch (e) {
        if (e.status === 409) {
          // например, создатель открыл ссылку на собственную комнату — join для него запрещён, но GET доступен
          try { res = await FZ.api('/api/duel?room=' + encodeURIComponent(code)); } catch (e2) { throw e; }
        } else throw e;
      }
      o.room = res.room; o.code = res.room.code; o.feedback = null;
      saveActiveRoom(o.room);
    } catch (e) {
      o.room = null; o.error = e.message || 'Не удалось подключиться к комнате'; clearActiveRoom();
    } finally {
      o.loading = false;
      FZ.rerender();
    }
  }

  async function createOnlineRoom() {
    const o = onlineState();
    if (o.loading) return;
    o.loading = true; o.error = ''; o.room = null; o.feedback = null;
    FZ.rerender();
    try {
      const st = settings();
      const res = await FZ.api('/api/duel', { method: 'POST', body: { action: 'create', settings: { grade: st.grade, type: st.type, level: st.level, minutes: st.minutes } } });
      o.room = res.room; o.code = res.room.code;
      saveActiveRoom(o.room);
      try { history.replaceState({}, '', '?section=contest&mode=duel&room=' + o.code); } catch (e) {}
    } catch (e) {
      o.error = e.message || 'Не удалось создать комнату';
    } finally {
      o.loading = false;
      FZ.rerender();
    }
  }

  async function joinOnlineRoom(code) {
    const o = onlineState();
    code = String(code || '').toUpperCase().trim();
    if (!code) { FZ.toast('Введи код комнаты', 'info'); return; }
    if (!/^[0-9A-F]{6,12}$/.test(code)) { FZ.toast('Код комнаты — 10 символов из цифр и букв A–F', 'info'); return; }
    o.loading = true; o.error = ''; o.feedback = null; o.room = null;
    FZ.rerender();
    try {
      const res = await FZ.api('/api/duel', { method: 'POST', body: { action: 'join', code } });
      o.room = res.room; o.code = res.room.code;
      saveActiveRoom(o.room);
      try { history.replaceState({}, '', '?section=contest&mode=duel&room=' + o.code); } catch (e) {}
    } catch (e) {
      o.error = e.message || 'Не удалось войти в комнату';
    } finally {
      o.loading = false;
      FZ.rerender();
    }
  }

  function clearOnline(goLobby) {
    const o = onlineState();
    FZ.stopOnlinePoll(); clearActiveRoom();
    o.room = null; o.code = null; o.feedback = null; o.error = ''; o.loading = false; o.pollError = ''; o.busy = false;
    if (goLobby) { try { history.replaceState({}, '', '?section=contest&mode=duel'); } catch (e) {} }
  }

  function onlineLoginPrompt() {
    return `<section class="contest-card panel online-login-panel">
      <div class="contest-card-head"><div class="contest-ico">${icon('duel', 28)}</div><div><div class="eyebrow">Онлайн-дуэль</div><h2 class="panel-title mt-1">Сразись с реальным соперником</h2><p class="sec-sub">Создай комнату или войди по коду друга. Вам достанутся одинаковые задачи и общее время; ответы проверяет сервер, а рейтинг Эло хранится в аккаунте и виден в общем рейтинге.</p></div></div>
      <div class="callout callout-info">${icon('info', 19)}<div>Для онлайн-дуэлей нужен аккаунт — он бесплатный, регистрация занимает меньше минуты. Без подтверждения почты, письма не отправляются.</div></div>
      <div class="row-wrap mt-2">
        <button type="button" class="btn btn-primary btn-lg" data-action="auth-login">${icon('arrow-right', 18)}<span>Войти</span></button>
        <button type="button" class="btn btn-ghost btn-lg" data-action="auth-register">${icon('user', 18)}<span>Зарегистрироваться</span></button>
        <a class="btn btn-ghost" data-link href="?section=contest&mode=bot">${icon('duel', 17)}<span>Потренироваться с ботом</span></a>
      </div>
    </section>`;
  }

  function onlineLobby(o) {
    const u = FZ.Auth.user || {};
    return `<div class="online-grid">
      <section class="contest-card panel">
        <div class="contest-card-head"><div class="contest-ico">${icon('duel', 28)}</div><div><div class="eyebrow">Онлайн-дуэль · @${h(u.username || '')}</div><h2 class="panel-title mt-1">Создать комнату</h2><p class="sec-sub">Выбери класс, тип, сложность и время. Сервер подберёт одинаковые задачи для тебя и соперника. Побеждает тот, у кого больше верных ответов; при равенстве — кто раньше ответил верно на последнюю задачу.</p></div></div>
        ${o.error ? `<div class="callout callout-bad mb-2">${icon('alert', 18)}<div>${h(o.error)}</div></div>` : ''}
        ${settingsForm('duel')}
        <div class="row-wrap mt-3"><button type="button" class="btn btn-primary btn-lg" data-online-create>${icon('plus', 18)}<span>Создать комнату</span></button><span class="small muted">Ссылка и код появятся сразу после создания</span></div>
      </section>
      <div class="stack">
        <section class="panel panel-flat">
          <div class="eyebrow">Войти по коду</div>
          <h3 class="panel-title mt-1">Комната друга</h3>
          <p class="small muted mt-1">Введи 10-символьный код комнаты или открой ссылку-приглашение.</p>
          <form class="online-join" data-online-join novalidate autocomplete="off">
            <input class="input mono online-code-input" name="code" maxlength="10" placeholder="НАПРИМЕР, 8E4C4E8B5A" aria-label="Код комнаты" />
            <button type="submit" class="btn btn-primary">${icon('arrow-right', 17)}<span>Войти</span></button>
          </form>
        </section>
        <section class="panel panel-flat online-bot-card">
          <div class="eyebrow">Тренировка</div>
          <h3 class="panel-title mt-1">Дуэль с ботом</h3>
          <p class="small muted mt-1">Нет соперника под рукой? Сыграй тренировочный раунд с ботом — он не влияет на серверный рейтинг.</p>
          <a class="btn btn-sm btn-ghost mt-2" data-link href="?section=contest&mode=bot">${icon('duel', 15)}<span>Играть с ботом</span></a>
        </section>
      </div>
    </div>`;
  }

  function onlineRoomView(r, o) {
    const isHost = r.isHost;
    const p = r.player || {}, op = r.opponent || null;
    const code = r.code;
    const statusLabel = { waiting: 'ждём соперника', countdown: 'отсчёт', active: 'дуэль идёт', finished: 'завершена', expired: 'закрыта' }[r.status] || r.status;
    function timerValue() {
      if (r.status === 'countdown' && r.startsAt) return Math.max(0, Math.ceil((r.startsAt - FZ.now()) / 1000)) + ' с';
      if (r.status === 'active' && r.endsAt) return timerText(r.endsAt - FZ.now());
      return '—';
    }
    const head = `<div class="online-room-head">
      <div class="row-wrap gap-sm">
        <span class="chip chip-orange">${icon('duel', 13)} Онлайн-дуэль</span>
        <button type="button" class="chip chip-mono online-code-chip" data-online-copy-code title="Скопировать код комнаты">Код: ${h(code)} ${icon('copy', 12)}</button>
        <span class="chip chip-mono">${r.settings.grade} класс · ${r.settings.minutes} мин</span>
        <span class="chip" data-online-status>${h(statusLabel)}</span>
      </div>
      <div class="round-timer ${r.status === 'active' && r.endsAt && (r.endsAt - FZ.now() < 30000) ? 'low' : ''}" data-online-timer-box>${icon('clock', 20)}<span class="mono" data-online-timer>${timerValue()}</span></div>
    </div>
    <div class="duel-scoreboard">
      <div class="duel-player is-me">
        <div class="duel-ava">${h((p.name || p.username || 'Я').trim().slice(0, 1).toUpperCase())}</div>
        <div class="grow"><div class="duel-name">${h(p.name || p.username)} <span class="chip chip-orange">ты</span></div><div class="small muted">@${h(p.username)} · рейтинг ${p.rating}</div></div>
        <div class="duel-score mono" data-online-score="player">${p.score}</div>
      </div>
      <div class="duel-vs mono">VS</div>
      <div class="duel-player ${op ? '' : 'is-empty'}">
        <div class="duel-ava">${op ? h((op.name || op.username || '?').trim().slice(0, 1).toUpperCase()) : '?'}</div>
        <div class="grow"><div class="duel-name">${op ? h(op.name || op.username) : 'Соперник ещё не зашёл'}</div><div class="small muted">${op ? '@' + h(op.username) + ' · рейтинг ' + op.rating : 'Отправь ему код или ссылку'}</div></div>
        <div class="duel-score mono" data-online-score="opponent">${op ? op.score : 0}</div>
      </div>
    </div>
    ${o.pollError ? `<p class="small muted online-reconnect">${icon('info', 13)} ${h(o.pollError)}</p>` : ''}`;

    let body = '';
    if (r.status === 'waiting') {
      body = `<div class="duel-wait">
        <div class="eyebrow">Комната создана</div>
        <h2 class="sec-title mt-1">Ждём второго игрока</h2>
        <p class="lead mt-1">Отправь другу ссылку или код комнаты. Как только он войдёт, начнётся короткий отсчёт и дуэль стартует.</p>
        <div class="room-code-box"><span class="mono small muted">КОД КОМНАТЫ</span><b class="mono">${h(code)}</b></div>
        <div class="row-wrap mt-2">
          <button type="button" class="btn btn-primary btn-lg" data-online-copy>${icon('copy', 18)}<span>Скопировать ссылку</span></button>
          <button type="button" class="btn btn-ghost" data-online-cancel>${icon('x', 17)}<span>Закрыть комнату</span></button>
        </div>
        <p class="small muted mt-2">Комната ждёт соперника 15 минут. Если передумаешь — закрой её, и она исчезнет.</p>
      </div>`;
    } else if (r.status === 'countdown') {
      body = `<div class="duel-wait duel-countdown">
        <div class="eyebrow">Соперник на месте!</div>
        <h2 class="sec-title mt-1">Дуэль начнётся через</h2>
        <div class="duel-countdown-num mono" data-online-countdown>${Math.max(0, Math.ceil(((r.startsAt || FZ.now()) - FZ.now()) / 1000))}</div>
        <p class="lead">Приготовься: задачи одинаковые для двоих, время общее.</p>
      </div>`;
    } else if (r.status === 'active') {
      const q = r.question;
      if (q) {
        const fb = o.feedback;
        body = `<div class="online-question">
          ${fb ? `<div class="callout callout-${fb.correct ? 'ok' : 'bad'} mb-2">${icon(fb.correct ? 'checkCircle' : 'xCircle', 18)}<div><b>${fb.correct ? 'Верно!' : 'Неверно.'}</b> Ответ на задачу ${fb.index + 1} принят.${fb.correct ? '' : ' На серверном рейтинге это отразится в конце дуэли.'}</div></div>` : ''}
          <div class="row-wrap gap-sm mb-1"><span class="chip chip-mono">Задача ${q.number} из ${q.total}</span><span class="chip">${FZ.typeLabel(q.type)}</span><span class="chip">${FZ.diffLabel(q.difficulty)}</span></div>
          <h2 class="round-title">${h(q.title)}</h2>
          <p class="round-condition text-block">${FZ.nl(q.condition)}</p>
          <form class="round-form online-form" data-online-form novalidate autocomplete="off">
            <div class="answer-fields">${q.fields.map((f, i) => {
              const label = f.label === 'Выберите утверждение' ? 'Выберите верное утверждение' : f.label;
              if (Array.isArray(f.choices) && f.choices.length) {
                return `<div class="answer-field"><div class="field-label">${h(label)}</div><div class="choice-row" role="group" aria-label="${FZ.attr(label)}">${f.choices.map((c) => `<button type="button" class="choice-btn" data-online-choice="${i}" data-val="${FZ.attr(c)}">${h(c)}</button>`).join('')}</div></div>`;
              }
              return `<label class="answer-field"><span class="field-label">${h(label)}${f.unit ? ` <span class="unit">· ${h(f.unit)}</span>` : ''}</span><span class="input-unit-wrap"><input class="input online-input" type="text" autocomplete="off" spellcheck="false" data-online-input="${i}" placeholder="Введи ответ…" /><span class="unit-suffix mono">${h(f.unit || '')}</span></span></label>`;
            }).join('')}</div>
            <div class="row-wrap mt-2"><button type="submit" class="btn btn-primary btn-lg" data-online-submit>${icon('check', 18)}<span>Ответить</span></button><button type="button" class="btn btn-ghost" data-online-skip>Пропустить</button><span class="small muted">Соперник отвечает параллельно; ответ проверяет сервер</span></div>
          </form>
        </div>`;
      } else {
        body = `<div class="duel-wait"><div class="duel-wait-ico">${icon('clock', 34)}</div><h2 class="sec-title mt-1">Ты ответил на все задачи</h2><p class="lead mt-1">Ждём, пока соперник закончит, или пока выйдет время раунда. Результат появится здесь автоматически.</p></div>`;
      }
    } else if (r.status === 'finished') {
      const res = r.result;
      const title = res === 1 ? 'Победа!' : res === -1 ? 'Соперник победил' : 'Ничья';
      const ico = res === 1 ? '🏆' : res === -1 ? '💪' : '🤝';
      const rc = r.rating || { before: 0, after: 0, change: 0 };
      body = `<div class="duel-result">
        <div class="result-ico">${ico}</div>
        <div class="eyebrow">Дуэль завершена${r.reason === 'time' ? ' · время вышло' : ''}</div>
        <h2 class="sec-title mt-1">${title}</h2>
        <p class="lead mt-1">Ты <b>${p.score}</b> : <b>${op ? op.score : 0}</b> ${op ? h(op.name || op.username) : 'соперник'}</p>
        <div class="result-stats">
          <div><b>${p.score}</b><span>твоих верных</span></div>
          <div><b>${op ? op.score : 0}</b><span>верных у соперника</span></div>
          <div><b>${rc.after} <small class="${rc.change >= 0 ? 'up' : 'down'}">${rc.change >= 0 ? '+' : ''}${rc.change}</small></b><span>рейтинг Эло</span></div>
          <div><b>${r.count}</b><span>задач в дуэли</span></div>
        </div>
        <div class="row-wrap mt-3" style="justify-content:center">
          <button type="button" class="btn btn-primary btn-lg" data-online-reset>${icon('duel', 18)}<span>Новая дуэль</span></button>
          <a class="btn btn-ghost" data-link href="?section=contest&mode=rating">${icon('crown', 17)}<span>Рейтинг</span></a>
        </div>
      </div>`;
    } else if (r.status === 'expired') {
      body = `<div class="duel-wait"><div class="duel-wait-ico">${icon('clock', 34)}</div><h2 class="sec-title mt-1">Комната закрыта</h2><p class="lead mt-1">Соперник не зашёл, и время ожидания истекло. Создай новую комнату — попробуем ещё раз.</p><button type="button" class="btn btn-primary mt-2" data-online-reset>${icon('rotate', 17)}<span>Создать новую</span></button></div>`;
    }
    return `<section class="panel online-room" data-online-root data-room-code="${FZ.attr(code)}" data-room-status="${FZ.attr(r.status)}">${head}${body}</section>`;
  }

  function onlineDuelView(route) {
    const o = onlineState();
    if (!FZ.Auth || !FZ.Auth.isLoggedIn()) return onlineLoginPrompt();
    if (route.room) {
      const code = String(route.room).toUpperCase().trim();
      if (!o.loading && (!o.room || o.room.code !== code)) {
        o.loading = true; o.error = ''; o.code = code; o.room = null;
        setTimeout(() => loadOrJoinRoom(code), 0);
      }
      if (o.loading) return `<section class="panel"><div class="loading-row"><span class="spinner"></span><span>Подключаемся к комнате ${h(code)}…</span></div></section>`;
      if (o.error && !o.room) return `<section class="panel"><div class="callout callout-bad">${icon('alert', 19)}<div><b>Не получилось войти в комнату.</b> ${h(o.error)}</div></div><div class="row-wrap mt-2"><button type="button" class="btn btn-primary" data-online-reset>${icon('duel', 17)}<span>В лобби дуэлей</span></button></div></section>`;
    }
    if (o.loading) return `<section class="panel"><div class="loading-row"><span class="spinner"></span><span>${o.room ? 'Отправляем ответ…' : 'Создаём комнату…'}</span></div></section>`;
    if (o.room) return onlineRoomView(o.room, o);
    return onlineLobby(o);
  }

  /* ================= серверный рейтинг ================= */
  function ratingState() {
    if (!FZ.ui.rating) FZ.ui.rating = { data: null, loading: false, error: '', ts: 0 };
    return FZ.ui.rating;
  }
  async function fetchRating(force) {
    const r = ratingState();
    if (r.fetching) return;
    r.fetching = true; r.loading = true; r.error = '';
    try {
      const res = await FZ.api('/api/duel/rating', { timeout: 12000 });
      r.data = res; r.ts = Date.now();
      if (FZ.Auth && FZ.Auth.isLoggedIn()) {
        const me = res.me;
        if (me && FZ.Auth.rating) { FZ.Auth.rating = { rating: me.rating, games: me.games, wins: me.wins, losses: me.losses, draws: me.draws }; FZ.Auth.save(); }
      }
    } catch (e) {
      r.error = e.message || 'Не удалось загрузить рейтинг';
    } finally {
      r.fetching = false; r.loading = false;
      if (FZ.current && FZ.current.section === 'contest') FZ.rerender();
    }
  }
  FZ.refreshRating = function () { FZ.ui.rating = { data: null, loading: false, error: '', ts: 0 }; };

  function ratingView() {
    const r = ratingState();
    if (!r.data && !r.loading && !r.error) {
      r.loading = true;
      setTimeout(() => fetchRating(), 0);
      return `<section class="panel"><div class="loading-row"><span class="spinner"></span><span>Загружаем рейтинг дуэлей…</span></div></section>`;
    }
    if (!r.data) {
      if (r.error) return `<section class="panel"><div class="callout callout-bad">${icon('alert', 19)}<div><b>Рейтинг временно недоступен.</b> ${h(r.error)}</div></div><div class="row-wrap mt-2"><button type="button" class="btn btn-primary" data-contest-refresh>${icon('rotate', 16)}<span>Повторить</span></button></div></section>`;
      return `<section class="panel"><div class="loading-row"><span class="spinner"></span><span>Загружаем рейтинг дуэлей…</span></div></section>`;
    }
    const d = r.data, me = d.me, leaders = d.leaders || [];
    const logged = FZ.Auth && FZ.Auth.isLoggedIn();
    let myCard = '';
    if (me) {
      myCard = `<div class="rating-me-card">
        <div><span class="mono small muted">ТВОЁ МЕСТО</span><b class="mono">${me.games > 0 && me.rank ? '#' + me.rank : '—'}</b><span class="small muted">${me.games > 0 ? 'из ' + (me.totalPlayers || leaders.length) : 'сыграй первую дуэль'}</span></div>
        <div><span class="mono small muted">РЕЙТИНГ</span><b class="mono">${me.rating}</b><span class="small muted">Эло</span></div>
        <div><span class="mono small muted">ДУЭЛИ</span><b class="mono">${me.games}</b><span class="small muted">${me.wins} побед · ${me.losses} поражений · ${me.draws} ничьих</span></div>
      </div>`;
    } else {
      myCard = `<div class="callout callout-info">${icon('info', 18)}<div><b>Войди в аккаунт</b>, чтобы участвовать в рейтинге и видеть свою позицию. Рейтинг считается на сервере по системе Эло: старт — 1000 очков, K = 24.</div></div>
        <div class="row-wrap mt-2"><button type="button" class="btn btn-primary btn-sm" data-action="auth-login">${icon('arrow-right', 15)}<span>Войти</span></button><button type="button" class="btn btn-ghost btn-sm" data-action="auth-register">${icon('user', 15)}<span>Регистрация</span></button></div>`;
    }
    const rows = leaders.length ? leaders.map((u, i) => `<tr class="${me && u.username === me.username ? 'is-me' : ''}">
        <td class="mono">${i + 1}</td>
        <td><span class="rating-ava ${i === 0 ? 'gold' : me && u.username === me.username ? 'me' : ''}">${h((u.name || u.username || '?').trim().slice(0, 1).toUpperCase())}</span><b>@${h(u.username)}</b>${me && u.username === me.username ? '<span class="chip chip-orange">это ты</span>' : ''}${u.name ? `<span class="small muted rating-fullname"> · ${h(u.name)}</span>` : ''}</td>
        <td class="num mono"><b>${u.rating}</b></td>
        <td class="num mono">${u.games}</td>
        <td class="num small muted mono">${u.wins}–${u.losses}–${u.draws}</td>
      </tr>`).join('') : '';
    return `<section class="panel rating-panel">
      <div class="panel-head"><div><div class="eyebrow">Общий рейтинг · сервер</div><h2 class="panel-title mt-1">Рейтинг дуэлей</h2><p class="sec-sub">Стартовый рейтинг — 1000 очков. Очки начисляются за исход онлайн-дуэли, в которой оба игрока отправили ответы (система Эло, K = 24). Рейтинг хранится в аккаунте и общий для всех устройств.</p></div><button type="button" class="btn btn-sm btn-ghost" data-contest-refresh>${icon('rotate', 15)}<span>Обновить</span></button></div>
      ${myCard}
      ${leaders.length ? `<div class="rating-table-wrap"><table class="rating-table">
        <thead><tr><th>Место</th><th>Игрок</th><th class="num">Рейтинг</th><th class="num">Дуэли</th><th class="num">В–П–Н</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>` : `<div class="empty-state"><div class="empty-ico">${icon('crown', 28)}</div><h3>Рейтинг пока пуст</h3><p>Ещё никто не сыграл ни одной онлайн-дуэли. Стань первым — и твоё имя появится здесь.</p>${logged ? `<a class="btn btn-primary btn-sm" data-link href="?section=contest&mode=duel">${icon('duel', 15)}<span>Создать дуэль</span></a>` : ''}</div>`}
      ${logged ? `<div class="row-wrap mt-2"><a class="btn btn-primary" data-link href="?section=contest&mode=duel">${icon('duel', 17)}<span>Сыграть онлайн-дуэль</span></a><a class="btn btn-ghost btn-sm" data-link href="?section=contest&mode=bot">${icon('duel', 15)}<span>Тренировка с ботом</span></a></div>` : ''}
    </section>`;
  }

  /* ================= панели режимов ================= */
  function modePanel(mode) {
    if (mode === 'rating') return ratingView();
    if (mode === 'duel') return onlineDuelView(FZ.ui._contestRoute || {});
    const r = FZ.ui.round;
    if (r && r.finished && !r.dismissed) return resultHtml(r);
    if (FZ.ui.contestLoading) return `<section class="panel"><div class="loading-row"><span class="spinner"></span><span>Подбираем задачи и загружаем банк…</span></div></section>`;
    const isBot = mode === 'bot';
    return `<section class="contest-card panel">
      <div class="contest-card-head"><div class="contest-ico">${icon(isBot ? 'duel' : 'zap', 28)}</div><div><div class="eyebrow">${isBot ? 'Тренировка с ботом' : 'Соло'}</div><h2 class="panel-title mt-1">${isBot ? 'Тренировочная дуэль с ботом' : 'Соло на время'}</h2><p class="sec-sub">${isBot ? 'Тренировочный раунд без влияния на серверный рейтинг: ты и бот решаете одинаковые задачи, бот отвечает с заданной вероятностью. Для настоящего рейтинга сыграй онлайн-дуэль с человеком.' : 'Количество и объём задач зависят от времени раунда. Отвечай быстро, но внимательно: за ошибку балл не снимается, но время уходит. Серверный рейтинг соло не меняет.'}</p></div></div>
      ${FZ.ui.contestError ? `<div class="callout callout-bad mb-2">${icon('alert', 18)}<div>${h(FZ.ui.contestError)}</div></div>` : ''}
      ${settingsForm(isBot ? 'bot' : 'solo')}
      <div class="row-wrap mt-3"><button type="button" class="btn btn-primary btn-lg" data-contest-start>${icon('play', 18)}<span>${isBot ? 'Начать тренировку' : 'Начать раунд'}</span></button>${isBot ? `<a class="btn btn-ghost" data-link href="?section=contest&mode=duel">${icon('duel', 17)}<span>Онлайн-дуэль с человеком</span></a>` : `<span class="small muted">Результат не влияет на рейтинг</span>`}</div>
    </section>`;
  }

  /* ================= представление ================= */
  FZ.views.contest = function (route) {
    stopTimer();
    let mode = ['solo', 'duel', 'bot', 'rating'].includes(route.mode) ? route.mode : (route.room ? 'duel' : 'solo');
    if (mode === 'duel' && !route.room && !route.mode) mode = 'duel';
    const o = onlineState();
    if (FZ.ui.contestMode !== mode) {
      FZ.ui.contestMode = mode;
      if (FZ.ui.round && FZ.ui.round.finished) FZ.ui.round = null;
      FZ.ui.contestError = '';
      if (mode !== 'duel' && (o.room || o.loading)) {
        // уходим с вкладки дуэли: запоминаем живую комнату, чтобы вернуться к ней
        FZ.stopOnlinePoll();
        if (o.room && isLiveStatus(o.room.status)) saveActiveRoom(o.room);
        o.room = null; o.loading = false; o.error = ''; o.feedback = null; o.code = null; o.busy = false; o.pollError = '';
      }
    }
    FZ.ui._contestRoute = route;
    if (mode === 'duel' && FZ.Auth && FZ.Auth.isLoggedIn()) {
      if (route.room) {
        const rc = String(route.room).toUpperCase().trim();
        if (!o.loading && (!o.room || o.room.code !== rc)) {
          o.loading = true; o.error = ''; o.code = rc; o.room = null; o.busy = false;
          setTimeout(() => loadOrJoinRoom(rc), 0);
        }
      } else if (!o.room && !o.loading) {
        if (o.error) clearActiveRoom();
        else {
          const saved = savedActiveRoom();
          if (saved) {
            o.loading = true; o.error = ''; o.code = saved; o.room = null; o.busy = false;
            setTimeout(() => loadOrJoinRoom(saved), 0);
          }
        }
      }
    }
    const r = FZ.ui.round;
    const activeRound = r && !r.finished && (mode === 'solo' || mode === 'bot');
    let panel = '';
    if (activeRound) panel = roundHtml(r);
    else if (mode === 'duel') panel = onlineDuelView(route);
    else panel = modePanel(mode);
    let asideText = '3 режима';
    if (activeRound) asideText = 'раунд идёт';
    else if (mode === 'duel' && o.room) asideText = o.room.status === 'active' ? 'дуэль идёт' : 'онлайн-дуэль';
    else if (mode === 'bot') asideText = 'тренировка';
    return `<div class="page-enter contest-view">
      ${FZ.backLink('В главное меню', {})}
      ${FZ.pageHead({
        eyebrow: 'Раздел 05 · Соревнования',
        title: 'Соревнования',
        sub: 'Соло на время, настоящие онлайн-дуэли с реальными соперниками, общий рейтинг Эло и тренировка с ботом. Класс, тип задач, сложность и время — на твой выбор.',
        tone: 'pink',
        aside: `<div class="head-art">${icon('trophy', 66)}<span class="head-art-chip mono">${asideText}</span></div>`
      })}
      ${activeRound ? `<div class="pill-row mb-2"><button type="button" class="btn btn-sm btn-ghost" data-contest-abort>${icon('arrow-left', 15)}<span>Прервать раунд</span></button></div>` : `<nav class="contest-tabs" aria-label="Режим соревнований">${tabsHtml(mode)}</nav>`}
      ${mode === 'bot' && !activeRound ? `<div class="row-wrap mb-2"><a class="back-btn" style="margin-bottom:0" data-link href="?section=contest&mode=duel">${icon('arrow-left', 16)}<span>К онлайн-дуэли</span></a></div>` : ''}
      ${panel}
    </div>`;
  };

  /* ================= монтаж ================= */
  function startOnlinePolling(root, o) {
    FZ.stopOnlinePoll();
    const tick = async () => {
      const cur = onlineState();
      if (!cur.room || !FZ.Auth.isLoggedIn()) { FZ.stopOnlinePoll(); return; }
      if (!document.body.contains(root)) { FZ.stopOnlinePoll(); return; }
      const roomEl = root.querySelector('[data-online-root]');
      if (!roomEl) return;
      // локально обновляем таймеры каждый тик
      const now = FZ.now();
      const r = cur.room;
      const tm = root.querySelector('[data-online-timer]');
      if (tm) {
        if (r.status === 'countdown' && r.startsAt) tm.textContent = Math.max(0, Math.ceil((r.startsAt - now) / 1000)) + ' с';
        else if (r.status === 'active' && r.endsAt) { tm.textContent = timerText(r.endsAt - now); const box = root.querySelector('[data-online-timer-box]'); if (box) box.classList.toggle('low', (r.endsAt - now) < 30000); }
      }
      const cd = root.querySelector('[data-online-countdown]');
      if (cd && r.status === 'countdown' && r.startsAt) cd.textContent = Math.max(0, Math.ceil((r.startsAt - now) / 1000));
      if (cur.pollInFlight) return;
      cur.pollInFlight = true;
      try {
        const res = await FZ.api('/api/duel?room=' + encodeURIComponent(r.code), { timeout: 8000 });
        const nr = res.room, old = cur.room;
        if (!old || old.code !== nr.code) return;
        cur.pollError = '';
        cur.room = nr;
        const statusChanged = nr.status !== old.status;
        const qChanged = (nr.question && nr.question.index) !== (old.question && old.question.index);
        const playedChanged = nr.player.played !== old.player.played;
        const resultChanged = nr.result !== old.result;
        if (statusChanged && (nr.status === 'finished' || nr.status === 'expired')) clearActiveRoom();
        if (statusChanged && nr.status === 'finished' && FZ.Auth.isLoggedIn()) {
          FZ.Auth.refreshMe().catch(() => {});
          if (FZ.refreshRating) FZ.refreshRating();
        }
        if (statusChanged || qChanged || playedChanged || resultChanged) { FZ.rerender(); return; }
        // обновляем счёт и статус без перерисовки
        const ps = root.querySelector('[data-online-score="player"]'); if (ps) ps.textContent = nr.player.score;
        const os = root.querySelector('[data-online-score="opponent"]'); if (os) os.textContent = nr.opponent ? nr.opponent.score : 0;
        const stEl = root.querySelector('[data-online-status]');
        if (stEl) stEl.textContent = ({ waiting: 'ждём соперника', countdown: 'отсчёт', active: 'дуэль идёт', finished: 'завершена', expired: 'закрыта' })[nr.status] || nr.status;
        const recon = root.querySelector('.online-reconnect'); if (recon) recon.remove();
      } catch (e) {
        if (e.status === 403 || e.status === 404 || e.status === 410) {
          FZ.stopOnlinePoll(); clearActiveRoom(); cur.room = null; cur.error = e.message || 'Комната больше недоступна'; FZ.rerender();
        } else {
          cur.pollError = e.message || 'Связь прерывается, переподключаемся…';
          if (!root.querySelector('.online-reconnect')) {
            const p = document.createElement('p');
            p.className = 'small muted online-reconnect';
            p.textContent = 'Связь прерывается, переподключаемся…';
            roomEl.appendChild(p);
          }
        }
      } finally {
        cur.pollInFlight = false;
      }
    };
    o.pollTimer = setInterval(tick, 1000);
  }

  FZ.mounts.contest = function (root, route) {
    const mode = FZ.ui.contestMode || 'solo';
    const o = onlineState();

    // общие настройки соло/бота/лобби дуэли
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
    const refreshBtn = root.querySelector('[data-contest-refresh]');
    if (refreshBtn) refreshBtn.addEventListener('click', () => { FZ.refreshRating(); FZ.rerender(); });

    // соло/бот таймер
    const r = FZ.ui.round;
    if ((mode === 'solo' || mode === 'bot') && r && !r.finished) {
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
    }

    /* ---------- онлайн-дуэль ---------- */
    if (mode === 'duel' && FZ.Auth && FZ.Auth.isLoggedIn()) {
      if (o.room) {
        try {
          const sp = new URLSearchParams(location.search);
          if (sp.get('room') !== o.room.code) {
            sp.set('section', 'contest'); sp.set('mode', 'duel'); sp.set('room', o.room.code);
            history.replaceState({}, '', '?' + sp.toString());
          }
        } catch (e) {}
      }
      const createBtn = root.querySelector('[data-online-create]');
      if (createBtn) createBtn.addEventListener('click', () => createOnlineRoom());
      const joinForm = root.querySelector('[data-online-join]');
      if (joinForm) joinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = joinForm.querySelector('input[name="code"]');
        joinOnlineRoom(inp ? inp.value : '');
      });
      const copyBtn = root.querySelector('[data-online-copy]');
      const copyCodeBtn = root.querySelector('[data-online-copy-code]');
      const copyText = (txt, okMsg) => {
        const done = () => FZ.toast(okMsg || 'Скопировано');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
        else fallbackCopy(txt, done);
      };
      const fallbackCopy = (text, done) => {
        try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch (e) { FZ.toast('Не удалось скопировать', 'bad'); }
      };
      if (copyBtn && o.room) copyBtn.addEventListener('click', () => copyText(location.origin + location.pathname + '?section=contest&mode=duel&room=' + o.room.code, 'Ссылка на дуэль скопирована'));
      if (copyCodeBtn && o.room) copyCodeBtn.addEventListener('click', () => copyText(o.room.code, 'Код комнаты скопирован'));
      const cancelBtn = root.querySelector('[data-online-cancel]');
      if (cancelBtn && o.room) cancelBtn.addEventListener('click', () => {
        FZ.confirm('Закрыть комнату?', 'Соперник не сможет войти по этому коду. Комнату можно создать заново.', 'Закрыть комнату', async () => {
          try { await FZ.api('/api/duel', { method: 'POST', body: { action: 'cancel', code: o.room.code } }); } catch (e) {}
          clearOnline(true); FZ.toast('Комната закрыта', 'info'); FZ.rerender();
        });
      });
      const resetBtn = root.querySelector('[data-online-reset]');
      if (resetBtn) resetBtn.addEventListener('click', () => { clearOnline(true); FZ.rerender(); });

      // ответы в активной дуэли
      const form = root.querySelector('[data-online-form]');
      if (form && o.room && o.room.question) {
        const q = o.room.question;
        const values = q.fields.map(() => '');
        form.querySelectorAll('[data-online-input]').forEach((inp) => inp.addEventListener('input', () => { values[Number(inp.dataset.onlineInput)] = inp.value; }));
        form.querySelectorAll('[data-online-choice]').forEach((b) => b.addEventListener('click', () => {
          const i = Number(b.dataset.onlineChoice); values[i] = b.dataset.val;
          form.querySelectorAll(`[data-online-choice="${i}"]`).forEach((x) => x.classList.toggle('is-active', x === b));
        }));
        const submitAnswer = async (skip) => {
          if (o.busy) return;
          if (!skip && values.some((v) => !String(v || '').trim())) { FZ.toast('Заполни все поля ответа', 'info'); return; }
          o.busy = true;
          const btns = form.querySelectorAll('button'); btns.forEach((b) => { b.disabled = true; });
          try {
            const res = await FZ.api('/api/duel', { method: 'POST', body: { action: 'answer', code: o.room.code, index: q.index, answers: skip ? values.map(() => '') : values } });
            o.feedback = { correct: !!res.correct, index: q.index };
            o.room = res.room;
            FZ.Auth.setServerNow(res.now);
            if (res.room && res.room.status === 'finished' && FZ.Auth.isLoggedIn()) { FZ.Auth.refreshMe().catch(() => {}); if (FZ.refreshRating) FZ.refreshRating(); }
          } catch (e) {
            FZ.toast(e.message || 'Не удалось отправить ответ', 'bad');
          } finally {
            o.busy = false; btns.forEach((b) => { b.disabled = false; });
            FZ.rerender();
          }
        };
        form.addEventListener('submit', (e) => { e.preventDefault(); submitAnswer(false); });
        const skipBtn = form.querySelector('[data-online-skip]');
        if (skipBtn) skipBtn.addEventListener('click', () => submitAnswer(true));
      }

      // опрос комнаты
      if (o.room && ['waiting', 'countdown', 'active'].includes(o.room.status)) startOnlinePolling(root, o);
    }
  };
})();
