/* ФИЗИУМ — клиент API: аккаунты, синхронизация состояния, серверное время */
(function () {
  'use strict';
  const FZ = window.FZ, h = FZ.h, icon = FZ.icon;
  FZ.API_BASE = 'https://fizium-api.kir7292724.workers.dev';

  FZ.now = function () { return Date.now() + (FZ.Auth && Number(FZ.Auth.serverOffset) || 0); };
  FZ.fmtCountdown = function (ms) {
    ms = Math.max(0, Number(ms) || 0);
    const total = Math.floor(ms / 1000);
    const d = Math.floor(total / 86400), hh = Math.floor((total % 86400) / 3600), mm = Math.floor((total % 3600) / 60), ss = total % 60;
    return (d ? d + ' д ' : '') + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
  };

  async function api(path, opts = {}) {
    const method = opts.method || 'GET';
    const headers = {};
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.auth !== false && FZ.Auth && FZ.Auth.token) headers['Authorization'] = 'Bearer ' + FZ.Auth.token;
    const ctrl = new AbortController();
    const timeout = opts.timeout || 15000;
    const to = setTimeout(() => ctrl.abort(), timeout);
    let res;
    try {
      res = await fetch(FZ.API_BASE + path, {
        method, headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: ctrl.signal,
        cache: 'no-store',
      });
    } catch (e) {
      clearTimeout(to);
      const err = new Error(e && e.name === 'AbortError' ? 'Сервер не ответил вовремя. Попробуй ещё раз.' : 'Нет связи с сервером. Проверь интернет и попробуй ещё раз.');
      err.network = true; throw err;
    }
    clearTimeout(to);
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (data && typeof data.now === 'number' && FZ.Auth) FZ.Auth.setServerNow(data.now);
    if (res.status === 401 && opts.auth !== false && FZ.Auth && FZ.Auth.token && !opts.skipUnauthorized) {
      FZ.Auth.onUnauthorized();
    }
    if (!res.ok) {
      const err = new Error((data && data.error) || ('Ошибка сервера (' + res.status + ')'));
      err.status = res.status; err.data = data; throw err;
    }
    return data || {};
  }
  FZ.api = api;

  /* ================= аккаунт ================= */
  const Auth = FZ.Auth = { token: null, user: null, rating: null, serverOffset: 0 };

  Auth.load = function () {
    const a = FZ.store.get('auth', null);
    if (a && a.token && a.user) { this.token = a.token; this.user = a.user; this.rating = a.rating || null; }
  };
  Auth.save = function () {
    if (this.token && this.user) FZ.store.set('auth', { token: this.token, user: this.user, rating: this.rating });
    else FZ.store.del('auth');
  };
  Auth.isLoggedIn = function () { return !!(this.token && this.user); };
  Auth.setServerNow = function (now) {
    const n = Number(now);
    if (!Number.isFinite(n)) return;
    const off = n - Date.now();
    if (Math.abs(off) < 24 * 3600 * 1000) this.serverOffset = off;
  };
  Auth.now = function () { return Date.now() + (Number(this.serverOffset) || 0); };
  Auth.notify = function () {
    if (typeof FZ.onAuthChange === 'function') { try { FZ.onAuthChange(); } catch (e) {} }
    window.dispatchEvent(new CustomEvent('fizium:auth'));
  };
  Auth.onUnauthorized = function () {
    if (!this.token) return;
    this.token = null; this.user = null; this.rating = null; this.save();
    FZ.Sync.state = 'idle'; FZ.Sync.error = '';
    if (FZ.resetOnlineRoom) FZ.resetOnlineRoom();
    this.notify();
    FZ.toast('Сессия истекла. Войди в аккаунт снова.', 'info');
  };
  Auth.applySession = async function (res) {
    this.token = res.token;
    this.user = res.user;
    this.rating = res.rating || { rating: 1000, games: 0, wins: 0, losses: 0, draws: 0 };
    this.setServerNow(res.now);
    this.save();
    FZ.state.profile.name = res.user.name || FZ.state.profile.name;
    FZ.state.profile.grade = res.user.grade || FZ.state.profile.grade;
    FZ.state.learning.grade = res.user.grade || FZ.state.learning.grade;
    FZ.store.set('profile', FZ.state.profile);
    await FZ.Sync.afterLogin();
    this.notify();
  };
  Auth.login = async function (email, password) {
    const res = await api('/api/auth/login', { method: 'POST', body: { email, password }, auth: false });
    await this.applySession(res);
    return res;
  };
  Auth.register = async function (data) {
    const res = await api('/api/auth/register', { method: 'POST', body: data, auth: false });
    await this.applySession(res);
    return res;
  };
  Auth.logout = async function () {
    const had = !!this.token;
    try { if (had) await api('/api/auth/logout', { method: 'POST', timeout: 5000 }); } catch (e) {}
    this.token = null; this.user = null; this.rating = null; this.save();
    FZ.Sync.state = 'idle'; FZ.Sync.error = '';
    clearTimeout(FZ.Sync.timer);
    if (FZ.resetOnlineRoom) FZ.resetOnlineRoom();
    this.notify();
  };
  Auth.refreshMe = async function () {
    if (!this.token) return;
    const res = await api('/api/auth/me');
    this.user = res.user; this.rating = res.rating; this.save(); this.notify();
  };
  Auth.updateProfile = async function (patch) {
    const res = await api('/api/profile', { method: 'PATCH', body: patch });
    this.user = res.user; this.rating = res.rating; this.save();
    FZ.state.profile.name = res.user.name;
    FZ.state.profile.grade = res.user.grade;
    FZ.store.set('profile', FZ.state.profile);
    this.notify();
    return res;
  };
  Auth.init = async function () {
    this.load();
    try { const hlt = await api('/api/health', { auth: false, timeout: 6000 }); this.setServerNow(hlt.now); } catch (e) {}
    if (this.token) {
      try {
        const res = await api('/api/auth/me', { skipUnauthorized: false });
        this.user = res.user; this.rating = res.rating; this.setServerNow(res.now); this.save();
        await FZ.Sync.afterLogin();
      } catch (e) {
        if (e.status === 401) { /* onUnauthorized уже сбросил */ }
        else { FZ.Sync.state = 'error'; FZ.Sync.error = e.message || 'нет связи'; }
      }
      this.notify();
    }
  };

  /* ================= синхронизация состояния ================= */
  const Sync = FZ.Sync = { state: 'idle', error: '', timer: null, pushing: false, lastSyncAt: 0 };

  Sync.buildState = function () {
    return {
      version: 1,
      favorites: FZ.state.favorites,
      snapshots: FZ.state.snapshots,
      progress: FZ.state.progress,
      learning: FZ.state.learning,
    };
  };

  Sync.mergeState = function (local, remote) {
    if (!remote) return local;
    if (!local) return remote;
    const keysFav = ['topics', 'formulas', 'terms', 'devices', 'tasks'];
    const lf = local.favorites || {}, rf = remote.favorites || {};
    const favorites = {};
    keysFav.forEach((k) => { favorites[k] = Array.from(new Set([...(rf[k] || []), ...(lf[k] || [])])); });
    const snapshots = Object.assign({}, rf.snapshots || {}, lf.snapshots || {});

    const lp = local.progress || {}, rp = remote.progress || {};
    const attempts = Object.assign({}, rp.attempts || {});
    Object.entries(lp.attempts || {}).forEach(([k, v]) => { attempts[k] = Math.max(Number(attempts[k] || 0), Number(v || 0)); });
    const solved = Object.assign({}, rp.solved || {});
    Object.entries(lp.solved || {}).forEach(([k, v]) => {
      const a = solved[k];
      if (!a) { solved[k] = v; return; }
      const cleanA = !a.usedHint && Number(a.tries || 0) <= 2;
      const cleanB = !v.usedHint && Number(v.tries || 0) <= 2;
      if (cleanB && !cleanA) solved[k] = v;
      else if (cleanA === cleanB) solved[k] = { tries: Math.min(Number(a.tries || 9), Number(v.tries || 9)), usedHint: !!(a.usedHint && v.usedHint), ts: Math.max(Number(a.ts || 0), Number(v.ts || 0)) };
    });
    const viewed = Object.assign({}, rp.viewed || {}, lp.viewed || {});
    const hints = Object.assign({}, rp.hints || {}, lp.hints || {});
    const drafts = Object.assign({}, rp.drafts || {}, lp.drafts || {});
    const progress = { attempts, solved, viewed, hints, drafts, totalSolved: Math.max(Number(lp.totalSolved || 0), Number(rp.totalSolved || 0)) };

    const ll = local.learning || {}, rl = remote.learning || {};
    const completed = Object.assign({}, rl.completed || {});
    Object.entries(ll.completed || {}).forEach(([k, v]) => {
      const a = completed[k];
      if (!a) { completed[k] = v; return; }
      const best = Number(v.score || 0) > Number(a.score || 0) ? v : a;
      const earliest = Math.min(Number(a.date || Infinity), Number(v.date || Infinity));
      completed[k] = { score: best.score, total: best.total !== undefined ? best.total : (v.total !== undefined ? v.total : a.total), date: Number.isFinite(earliest) ? earliest : (best.date || 0) };
    });
    const notes = Object.assign({}, rl.notes || {});
    Object.entries(ll.notes || {}).forEach(([k, v]) => { if (v && String(v).trim()) notes[k] = v; });
    const notebook = Object.assign({}, rl.notebook || {});
    Object.entries(ll.notebook || {}).forEach(([k, v]) => { notebook[k] = Math.max(Number(notebook[k] || 0), Number(v || 0)); });
    const history = Array.from(new Set([...(rl.history || []), ...(ll.history || [])]));
    const lFinal = ll.final, rFinal = rl.final;
    let final = null;
    if (rFinal && rFinal.done) final = rFinal; else if (lFinal && lFinal.done) final = lFinal; else final = lFinal || rFinal || null;
    const rating = ll.rating != null ? ll.rating : (rl.rating != null ? rl.rating : null);
    const started = Math.min(Number(rl.startedAt || Infinity), Number(ll.startedAt || Infinity));
    const learning = Object.assign({}, rl, ll, {
      grade: ll.grade || rl.grade || 7,
      pace: ll.pace || rl.pace || 'steady',
      level: ll.level || rl.level || 'medium',
      onboarded: !!(rl.onboarded || ll.onboarded),
      completed, notes, notebook, final, rating,
      startedAt: Number.isFinite(started) ? started : (ll.startedAt || rl.startedAt || null),
      history,
    });
    return { version: 1, favorites, snapshots, progress, learning };
  };

  Sync.apply = function (merged) {
    const m = merged || {};
    const f = m.favorites || {};
    FZ.state.favorites = {
      topics: Array.isArray(f.topics) ? f.topics : [], formulas: Array.isArray(f.formulas) ? f.formulas : [],
      terms: Array.isArray(f.terms) ? f.terms : [], devices: Array.isArray(f.devices) ? f.devices : [], tasks: Array.isArray(f.tasks) ? f.tasks : [],
    };
    FZ.state.snapshots = m.snapshots && typeof m.snapshots === 'object' ? m.snapshots : {};
    const p = m.progress || {};
    FZ.state.progress = { attempts: p.attempts || {}, solved: p.solved || {}, viewed: p.viewed || {}, hints: p.hints || {}, drafts: p.drafts || {}, totalSolved: Number(p.totalSolved || 0) };
    const l = m.learning || {};
    FZ.state.learning = Object.assign({ grade: 7, pace: 'steady', level: 'medium', onboarded: false, completed: {}, notes: {}, notebook: {}, final: null, rating: null, startedAt: null, history: [] }, l, {
      completed: l.completed || {}, notes: l.notes || {}, notebook: l.notebook || {}, history: Array.isArray(l.history) ? l.history : [],
    });
    FZ.store.set('favorites', FZ.state.favorites);
    FZ.store.set('task_snapshots', FZ.state.snapshots);
    FZ.store.set('progress', FZ.state.progress);
    FZ.store.set('learning', FZ.state.learning);
  };

  Sync.afterLogin = async function () {
    if (!Auth.isLoggedIn()) return;
    Sync.state = 'syncing'; Sync.error = '';
    Auth.notify();
    try {
      const res = await api('/api/state');
      const local = Sync.buildState();
      if (res.state && typeof res.state === 'object') {
        const merged = Sync.mergeState(local, res.state);
        Sync.apply(merged);
        await api('/api/state', { method: 'PUT', body: { state: merged } });
      } else {
        await api('/api/state', { method: 'PUT', body: { state: local } });
      }
      Sync.state = 'synced'; Sync.lastSyncAt = Date.now(); Sync.error = '';
    } catch (e) {
      Sync.state = 'error'; Sync.error = e.message || 'ошибка синхронизации';
    }
    Auth.notify();
  };

  Sync.schedule = function () {
    if (!Auth.isLoggedIn()) return;
    Sync.state = 'syncing';
    Auth.notify();
    clearTimeout(Sync.timer);
    Sync.timer = setTimeout(() => Sync.push(), 900);
  };

  Sync.push = async function () {
    if (!Auth.isLoggedIn() || Sync.pushing) return;
    Sync.pushing = true;
    try {
      await api('/api/state', { method: 'PUT', body: { state: Sync.buildState() } });
      Sync.state = 'synced'; Sync.error = ''; Sync.lastSyncAt = Date.now();
    } catch (e) {
      Sync.state = 'error'; Sync.error = e.message || 'ошибка синхронизации';
      if (Auth.isLoggedIn()) { clearTimeout(Sync.timer); Sync.timer = setTimeout(() => Sync.push(), 8000); }
    } finally {
      Sync.pushing = false;
      Auth.notify();
    }
  };

  Sync.label = function () {
    if (!Auth.isLoggedIn()) return '';
    if (Sync.state === 'synced') return 'Синхронизировано';
    if (Sync.state === 'syncing') return 'Синхронизация…';
    if (Sync.state === 'error') return 'Нет синхронизации: ' + (Sync.error || 'ошибка');
    return 'Ожидает синхронизации';
  };

  /* Оборачиваем сохранение локального состояния, чтобы изменения сразу уходили в аккаунт */
  if (FZ.save) {
    ['favorites', 'snapshots', 'progress', 'learning'].forEach((k) => {
      const orig = FZ.save[k].bind(FZ.save);
      FZ.save[k] = function () { orig(); if (Auth.isLoggedIn()) Sync.schedule(); };
    });
  }

  /* ================= модальное окно входа/регистрации ================= */
  function modalHtml(mode) {
    const isReg = mode === 'register';
    return `<div class="auth-modal">
      <div class="auth-tabs" role="tablist">
        <button type="button" class="auth-tab ${!isReg ? 'is-active' : ''}" data-auth-tab="login">Вход</button>
        <button type="button" class="auth-tab ${isReg ? 'is-active' : ''}" data-auth-tab="register">Регистрация</button>
      </div>
      <form class="auth-form" data-auth-form novalidate autocomplete="on">
        ${isReg ? `<label class="form-row"><span class="field-label">Имя</span><input class="input" name="name" maxlength="24" placeholder="Как тебя зовут" autocomplete="name" /></label>` : ''}
        ${isReg ? `<label class="form-row"><span class="field-label">Ник для дуэлей</span><input class="input" name="username" maxlength="20" placeholder="3–20 символов: латиница, цифры, _" autocomplete="username" required /></label>` : ''}
        <label class="form-row"><span class="field-label">E-mail</span><input class="input" name="email" type="email" placeholder="you@example.com" autocomplete="email" required /></label>
        <label class="form-row"><span class="field-label">Пароль</span><input class="input" name="password" type="password" placeholder="${isReg ? 'Минимум 6 символов' : 'Твой пароль'}" autocomplete="${isReg ? 'new-password' : 'current-password'}" required /></label>
        ${isReg ? `<label class="form-row"><span class="field-label">Класс</span><select class="select" name="grade">${[7, 8, 9, 10, 11].map((g) => `<option value="${g}" ${Number(FZ.state.profile.grade) === g ? 'selected' : ''}>${g} класс</option>`).join('')}</select></label>` : ''}
        <div class="callout callout-bad auth-error" data-auth-error hidden></div>
        ${isReg ? `<p class="small muted auth-note">${icon('info', 14)} Регистрация без подтверждения почты: письма не отправляются. E-mail нужен только для входа и восстановления доступа.</p>` : ''}
        <button type="submit" class="btn btn-primary btn-lg btn-block">${icon(isReg ? 'user' : 'arrow-right', 18)}<span>${isReg ? 'Создать аккаунт' : 'Войти'}</span></button>
        <p class="small muted center">${isReg ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'} <button type="button" class="text-link" data-auth-switch="${isReg ? 'login' : 'register'}">${isReg ? 'Войти' : 'Зарегистрироваться'}</button></p>
      </form>
    </div>`;
  }

  Auth.openModal = function (mode = 'login', opts = {}) {
    mode = mode === 'register' ? 'register' : 'login';
    FZ.modal({
      title: mode === 'register' ? 'Регистрация в ФИЗИУМ' : 'Вход в аккаунт',
      body: modalHtml(mode),
      onMount(root) {
        const form = root.querySelector('[data-auth-form]');
        const errBox = root.querySelector('[data-auth-error]');
        root.querySelectorAll('[data-auth-tab], [data-auth-switch]').forEach((b) => b.addEventListener('click', () => {
          Auth.openModal(b.dataset.authTab || b.dataset.authSwitch, opts);
        }));
        const showErr = (msg) => { errBox.hidden = false; errBox.textContent = msg; };
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const email = String(fd.get('email') || '').trim();
          const password = String(fd.get('password') || '');
          const btn = form.querySelector('button[type="submit"]');
          errBox.hidden = true;
          if (!email || !password) { showErr('Заполни e-mail и пароль'); return; }
          btn.disabled = true;
          const orig = btn.innerHTML;
          btn.innerHTML = '<span class="spinner" style="width:18px;height:18px;border-width:2px"></span><span>Подожди…</span>';
          try {
            let res;
            if (mode === 'register') {
              const username = String(fd.get('username') || '').trim();
              if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) throw new Error('Ник: 3–20 символов, латиница, цифры и _');
              res = await Auth.register({ name: String(fd.get('name') || '').trim(), username, email, password, grade: Number(fd.get('grade') || 8) });
            } else {
              res = await Auth.login(email, password);
            }
            FZ.closeModal();
            FZ.toast(mode === 'register' ? 'Аккаунт создан! Данные синхронизируются.' : 'С возвращением, ' + (res.user.name || '@' + res.user.username) + '!');
            if (opts.onDone) opts.onDone(res); else FZ.rerender();
          } catch (err) {
            btn.disabled = false; btn.innerHTML = orig;
            showErr(err.message || 'Не получилось. Попробуй ещё раз.');
          }
        });
        const first = form.querySelector('input:not([type=hidden])');
        if (first) setTimeout(() => first.focus(), 80);
      }
    });
  };
})();
