/* ФИЗИУМ — оболочка приложения: маршрутизация, тема, профиль, PWA */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;
  const main = document.getElementById('main');
  const crumbsEl = document.getElementById('crumbs');
  const themeBtn = document.getElementById('theme-btn');
  const profileBtn = document.getElementById('profile-btn');
  const profilePop = document.getElementById('profile-pop');
  const SECTION_IDS = ['theory', 'practice', 'catalog', 'learning', 'contest', 'favorites'];
  let deferredPrompt = null;
  let searchTimer = null;

  /* ---------- тема ---------- */
  function applyTheme() {
    const dark = FZ.state.theme === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#111214' : '#f2eee2');
    if (themeBtn) {
      themeBtn.innerHTML = `${icon(dark ? 'sun' : 'moon', 16)}<span>${dark ? 'Светлая' : 'Тёмная'}</span>`;
      themeBtn.setAttribute('aria-pressed', String(dark));
      themeBtn.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
    }
  }

  /* ---------- хлебные крошки ---------- */
  function crumbLink(label, params) {
    return `<a data-link href="${FZ.attr(FZ.qs(params))}">${h(label)}</a>`;
  }
  function crumbs(route, section) {
    if (section === 'home') return `<span class="crumb-note mono">7–11 классы · интерактивный практикум</span>`;
    const parts = [];
    const sep = `<span class="sep">/</span>`;
    parts.push(crumbLink('Меню', {}));
    parts.push(sep);
    const secTitle = { theory: 'Теория', practice: 'Практика', catalog: 'Каталог', learning: 'Программа', contest: 'Соревнования', favorites: 'Избранное' }[section];
    parts.push(crumbLink(secTitle, { section }));
    let cur = '';
    if (section === 'theory') {
      if (route.topic) {
        const curT = FZ.findCurriculum(route.topic) || FZ.findInteractive(route.topic);
        cur = curT ? (curT.name || curT.title) : 'Тема';
        parts.push(sep); parts.push(crumbLink('Темы', { section: 'theory', tab: 'topics', grade: (curT && curT.grade) || 7 }));
      } else if (route.tab === 'formulas') cur = 'Формулы';
      else if (route.tab === 'glossary') cur = 'Термины';
      else if (route.tab === 'labs') cur = 'Лаборатории';
      else if (route.tab === 'exams') { cur = route.examId ? (FZ.findExam(route.examId) || {}).title || 'Разбор' : 'ОГЭ и ЕГЭ'; }
      else if (route.tab === 'topics' || route.grade) cur = 'Темы · ' + (FZ.clamp(Number(route.grade) || 7, 7, 11)) + ' класс';
    } else if (section === 'practice') {
      if (route.tab === 'tasks') cur = route.topic ? ((FZ.findPracticeTopic(route.topic) || {}).shortName || 'Задачник') : 'Задачник';
      else if (route.tab === 'tutor') cur = 'Помощник';
      else if (route.tab === 'stats') cur = 'Прогресс';
    } else if (section === 'catalog') {
      if (route.topic) cur = (FZ.findDevice(route.topic) || {}).title || 'Устройство';
      else if (route.tab === 'all') cur = 'Все устройства';
      else if (route.grade) cur = (FZ.clamp(Number(route.grade) || 7, 7, 11)) + ' класс';
    } else if (section === 'learning') {
      if (route.tab === 'route') cur = 'Маршрут';
      else if (route.tab === 'notebook') cur = 'Учебная тетрадь';
      else if (route.tab === 'step') cur = 'Шаг программы';
      else if (route.tab === 'final') cur = 'Итоговая работа';
      else if (route.edit === '1') cur = 'Настройка маршрута';
    } else if (section === 'favorites') {
      cur = route.tab && route.tab !== 'all' ? ({ topics: 'Темы', formulas: 'Формулы', terms: 'Термины', devices: 'Изобретения', tasks: 'Задачи' }[route.tab] || '') : '';
    }
    if (cur) { parts.push(sep); parts.push(`<span class="cur">${h(cur)}</span>`); }
    return parts.join('');
  }

  /* ---------- рендер ---------- */
  function getRoute() {
    const r = FZ.parseQuery();
    r.section = SECTION_IDS.includes(r.section) ? r.section : 'home';
    return r;
  }
  function errorView(err) {
    return `<div class="page-enter"><div class="panel"><h1 class="page-title">Что-то пошло не так</h1><p class="page-sub">Не удалось отрисовать раздел. Попробуй вернуться в меню.</p><pre class="formula-block mt-2">${h(String(err && err.message || err))}</pre><div class="row-wrap mt-2"><a class="btn btn-primary" data-link href="?">В главное меню</a></div></div></div>`;
  }
  function render(opts = {}) {
    const route = getRoute();
    const section = route.section;
    FZ.current = route;
    if (FZ.stopOnlinePoll) FZ.stopOnlinePoll();
    if (section !== 'contest' && FZ.stopContestTimer) FZ.stopContestTimer();
    FZ.ui.trainer = null;
    let html = '';
    try { html = (FZ.views[section] || FZ.views.home)(route); }
    catch (err) { console.error('FIZIUM render error:', err); html = errorView(err); }
    main.innerHTML = html;
    crumbsEl.innerHTML = crumbs(route, section);
    crumbsEl.setAttribute('aria-label', 'Навигация по разделам');
    applyTheme();
    try { if (FZ.mounts[section]) FZ.mounts[section](main, route); }
    catch (err) { console.error('FIZIUM mount error:', err); FZ.toast('Ошибка инициализации раздела: ' + (err.message || err), 'bad'); }
    // прокрутка
    requestAnimationFrame(() => {
      if (location.hash) {
        const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      }
      if (opts.scroll !== false) window.scrollTo(0, 0);
    });
    // вернуть фокус в поиск после перерисовки
    if (FZ._restoreSearch) {
      FZ._restoreSearch = false;
      const inp = main.querySelector('[data-search-input]');
      if (inp) { inp.focus({ preventScroll: true }); const v = inp.value; inp.value = ''; inp.value = v; }
    }
    closeProfile();
  }
  FZ.rerender = function () { render({ scroll: false }); };
  FZ.onRoute = function (opts) { render(opts); };

  function goHref(href) {
    if (!href) return;
    try { history.pushState({}, '', href); } catch (e) { location.href = href; return; }
    render({ scroll: true });
  }
  FZ.goHref = goHref;

  /* ---------- профиль и аккаунт ---------- */
  function initialLetter(name) { return (name || 'Г').trim().slice(0, 1).toUpperCase() || 'Г'; }
  function updateProfileButton() {
    if (!profileBtn) return;
    if (FZ.Auth && FZ.Auth.isLoggedIn()) {
      const u = FZ.Auth.user;
      profileBtn.innerHTML = `<span class="profile-ava-mini">${h(initialLetter(u.name || u.username))}</span>`;
      profileBtn.title = 'Аккаунт: ' + (u.name || u.username);
    } else {
      profileBtn.innerHTML = icon('user', 20);
      profileBtn.title = 'Профиль';
    }
  }
  function syncStatusHtml() {
    if (!FZ.Auth || !FZ.Auth.isLoggedIn()) return '';
    const st = FZ.Sync.state || 'idle';
    const label = FZ.Sync.label();
    const cls = st === 'synced' ? 'is-ok' : st === 'error' ? 'is-bad' : 'is-wait';
    return `<div class="sync-pill ${cls}" title="${FZ.attr(label)}"><span class="sync-dot"></span><span>${h(label)}</span></div>`;
  }
  function renderProfilePop() {
    const p = FZ.state.profile, fav = FZ.favCount(), solved = Object.keys(FZ.state.progress.solved || {}).length;
    const grades = [7, 8, 9, 10, 11].map((g) => `<option value="${g}">${g} класс</option>`).join('');
    if (FZ.Auth && FZ.Auth.isLoggedIn()) {
      const u = FZ.Auth.user;
      const r = FZ.Auth.rating || { rating: 1000, games: 0, wins: 0, losses: 0, draws: 0 };
      const gradeOpts = [7, 8, 9, 10, 11].map((g) => `<option value="${g}" ${Number(u.grade) === g ? 'selected' : ''}>${g} класс</option>`).join('');
      profilePop.innerHTML = `<div class="profile-head"><div class="profile-ava is-auth">${h(initialLetter(u.name || u.username))}</div><div class="grow"><div class="profile-name">${h(u.name || u.username)}</div><div class="profile-role">@${h(u.username)} · ${h(u.email)}</div></div></div>
        ${syncStatusHtml()}
        <p class="small muted profile-cloud-note">Аккаунт ФИЗИУМ. Прогресс, избранное, программа и рейтинг хранятся на сервере и доступны с любого устройства.</p>
        <div class="profile-stats">
          <div class="profile-stat"><b>${solved}</b><span>решено задач</span></div>
          <div class="profile-stat"><b>${fav}</b><span>в избранном</span></div>
          <div class="profile-stat"><b>${r.rating}</b><span>рейтинг дуэлей</span></div>
        </div>
        <p class="small muted profile-rating-line">Дуэли: ${r.games} · побед ${r.wins} · поражений ${r.losses} · ничьих ${r.draws}</p>
        <form class="profile-form" data-profile-form autocomplete="off">
          <label>Имя<input class="input" name="pf-name" maxlength="24" value="${FZ.attr(u.name)}" placeholder="Как тебя зовут" /></label>
          <label>Ник для дуэлей<input class="input" name="pf-username" maxlength="20" value="${FZ.attr(u.username)}" placeholder="латиница, цифры, _" /></label>
          <label>Класс<select class="select" name="pf-grade">${gradeOpts}</select></label>
          <button type="submit" class="btn btn-sm btn-primary">${icon('check', 15)}<span>Сохранить профиль</span></button>
        </form>
        <div class="profile-links">
          <a data-link href="?section=learning"><span>${icon('route', 18)}</span>Моя учебная программа</a>
          <a data-link href="?section=practice&tab=stats"><span>${icon('chart', 18)}</span>Прогресс в задачнике</a>
          <a data-link href="?section=contest&mode=rating"><span>${icon('crown', 18)}</span>Рейтинг дуэлей</a>
          <a data-link href="?section=favorites"><span>${icon('star', 18)}</span>Избранное</a>
          <a href="#" data-action="logout"><span>${icon('arrow-left', 18)}</span>Выйти из аккаунта</a>
          <a href="#" class="danger" data-action="reset-all"><span>${icon('trash', 18)}</span>Сбросить локальные данные</a>
        </div>`;
      const form = profilePop.querySelector('[data-profile-form]');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = form.querySelector('[name="pf-name"]').value.trim();
        const username = form.querySelector('[name="pf-username"]').value.trim();
        const grade = Number(form.querySelector('[name="pf-grade"]').value);
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        try {
          await FZ.Auth.updateProfile({ name, username, grade });
          FZ.toast('Профиль сохранён');
          renderProfilePop();
        } catch (err) {
          FZ.toast(err.message || 'Не удалось сохранить профиль', 'bad');
          btn.disabled = false;
        }
      });
    } else {
      const gradeOpts = [7, 8, 9, 10, 11].map((g) => `<option value="${g}" ${Number(p.grade) === g ? 'selected' : ''}>${g} класс</option>`).join('');
      profilePop.innerHTML = `<div class="profile-head"><div class="profile-ava">${h(initialLetter(p.name))}</div><div><div class="profile-name">${h(p.name || 'Гость')}</div><div class="profile-role">Гостевой режим · ${p.grade} класс</div></div></div>
        <p>Ты занимаешься как гость: прогресс хранится только в этом браузере. Войди или зарегистрируйся, чтобы синхронизировать его между устройствами и играть в онлайн-дуэли.</p>
        <div class="profile-auth-actions">
          <button type="button" class="btn btn-primary btn-sm" data-action="auth-login">${icon('arrow-right', 15)}<span>Войти</span></button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="auth-register">${icon('user', 15)}<span>Регистрация</span></button>
        </div>
        <form class="profile-form" data-profile-form autocomplete="off">
          <label>Имя или ник<input class="input" name="pf-name" maxlength="24" value="${FZ.attr(p.name)}" placeholder="Например, Саша" /></label>
          <label>Класс<select class="select" name="pf-grade">${gradeOpts}</select></label>
          <button type="submit" class="btn btn-sm btn-ghost">${icon('check', 15)}<span>Сохранить гостевой профиль</span></button>
        </form>
        <div class="profile-stats">
          <div class="profile-stat"><b>${solved}</b><span>решено задач</span></div>
          <div class="profile-stat"><b>${fav}</b><span>в избранном</span></div>
          <div class="profile-stat"><b>${Object.keys(FZ.state.learning.completed || {}).length}</b><span>шагов программы</span></div>
        </div>
        <div class="profile-links">
          <a data-link href="?section=learning"><span>${icon('route', 18)}</span>Моя учебная программа</a>
          <a data-link href="?section=practice&tab=stats"><span>${icon('chart', 18)}</span>Прогресс в задачнике</a>
          <a data-link href="?section=favorites"><span>${icon('star', 18)}</span>Избранное</a>
          <a href="#" class="danger" data-action="reset-all"><span>${icon('trash', 18)}</span>Сбросить все локальные данные</a>
        </div>`;
      const form = profilePop.querySelector('[data-profile-form]');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = form.querySelector('[name="pf-name"]').value.trim();
        const grade = Number(form.querySelector('[name="pf-grade"]').value);
        FZ.state.profile = { name: name.slice(0, 24), grade: [7, 8, 9, 10, 11].includes(grade) ? grade : 8 };
        FZ.save.profile();
        renderProfilePop();
        FZ.toast('Гостевой профиль сохранён');
      });
    }
  }
  function openProfile() {
    renderProfilePop();
    profilePop.classList.add('open');
    profileBtn.setAttribute('aria-expanded', 'true');
  }
  function closeProfile() {
    if (!profilePop) return;
    profilePop.classList.remove('open');
    if (profileBtn) profileBtn.setAttribute('aria-expanded', 'false');
  }
  FZ.onAuthChange = function () {
    updateProfileButton();
    if (profilePop && profilePop.classList.contains('open')) renderProfilePop();
  };

  /* ---------- установка (PWA) ---------- */
  function openInstallModal() {
    if ('serviceWorker' in navigator && !navigator.serviceWorker.controller) { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
    if (deferredPrompt) {
      FZ.modal({
        title: 'Установить ФИЗИУМ',
        body: `<p class="modal-text">Приложение установится как отдельное окно с иконкой в Dock или на домашнем экране. Работает офлайн: интерфейс, справочники, банк задач и прогресс останутся под рукой.</p>`,
        actions: `<button type="button" class="btn btn-ghost" data-modal-close>Позже</button><button type="button" class="btn btn-primary" id="pwa-install-go">${icon('download', 17)}<span>Установить</span></button>`,
        onMount(root) {
          root.querySelector('#pwa-install-go').addEventListener('click', async () => {
            FZ.closeModal();
            try { deferredPrompt.prompt(); await deferredPrompt.userChoice; } catch (e) {}
            deferredPrompt = null;
          });
        }
      });
      return;
    }
    FZ.modal({
      title: 'Установить как приложение',
      body: `<p class="modal-text">ФИЗИУМ — это PWA: сайт можно установить как отдельное приложение. Прогресс, избранное и программа хранятся в аккаунте и синхронизируются между устройствами, а в гостевом режиме — в этом браузере.</p>
        <h3>Chrome, Edge, Яндекс Браузер</h3><p>Нажми на значок установки в адресной строке или открой меню браузера → «Установить приложение» / «Сохранить и поделиться» → «Создать ярлык».</p>
        <h3>Safari на Mac</h3><p>В меню «Файл» выбери «Добавить в Dock…».</p>
        <h3>iPhone и iPad</h3><p>В Safari нажми «Поделиться» → «На экран „Домой“».</p>
        <p class="small muted">Если сайт открыт напрямую с диска (file://), установка браузером может быть недоступна — запусти его через локальный сервер, например <span class="mono">python3 -m http.server</span>.</p>`,
      actions: `<button type="button" class="btn btn-primary" data-modal-close>Понятно</button>`
    });
  }

  /* ---------- глобальные действия ---------- */
  function syncStarButtons(kind, id, on) {
    document.querySelectorAll('.star-btn').forEach((b) => {
      if (b.dataset.kind === kind && b.dataset.id === id) {
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
        b.title = on ? 'Убрать из избранного' : 'В избранное';
      }
    });
  }
  function handleAction(action, el, e) {
    if (action === 'toggle-theme') {
      FZ.state.theme = FZ.state.theme === 'dark' ? 'light' : 'dark';
      FZ.save.theme(); applyTheme();
      return;
    }
    if (action === 'toggle-profile') {
      if (profilePop.classList.contains('open')) closeProfile(); else openProfile();
      return;
    }
    if (action === 'install') { openInstallModal(); return; }
    if (action === 'auth-login') { e.preventDefault(); closeProfile(); FZ.Auth.openModal('login'); return; }
    if (action === 'auth-register') { e.preventDefault(); closeProfile(); FZ.Auth.openModal('register'); return; }
    if (action === 'logout') {
      e.preventDefault(); closeProfile();
      FZ.Auth.logout().then(() => { FZ.toast('Ты вышел из аккаунта. Гостевые данные остались в браузере.', 'info'); FZ.rerender(); });
      return;
    }
    if (action === 'star') {
      e.preventDefault(); e.stopPropagation();
      const kind = el.dataset.kind, id = el.dataset.id;
      const was = FZ.isFav(kind, id);
      if (!was && kind === 'tasks') {
        let task = FZ.findTask(id);
        if (task) FZ.snapshotTask(task);
      }
      const now = FZ.toggleFavorite(kind, id);
      syncStarButtons(kind, id, now);
      FZ.toast(now ? 'Добавлено в избранное' : 'Убрано из избранного', now ? 'ok' : 'info');
      if (FZ.current && FZ.current.section === 'favorites') FZ.rerender();
      return;
    }
    if (action === 'reset-progress') {
      FZ.confirm('Сбросить прогресс задачника?', 'Все решённые задачи, попытки, подсказки и черновики ответов будут удалены. Это действие нельзя отменить.', 'Сбросить прогресс', () => {
        FZ.state.progress = { attempts: {}, solved: {}, viewed: {}, hints: {}, drafts: {}, totalSolved: 0 };
        FZ.save.progress(); FZ.rerender(); FZ.toast('Прогресс задачника сброшен', 'info');
      });
      return;
    }
    if (action === 'reset-all') {
      e.preventDefault(); closeProfile();
      const logged = FZ.Auth && FZ.Auth.isLoggedIn();
      if (logged) {
        FZ.confirm('Очистить локальную копию на этом устройстве?', 'Данные в этом браузере будут удалены и заново загружены из аккаунта. Аккаунт, прогресс на сервере и рейтинг дуэлей останутся нетронутыми.', 'Очистить и загрузить', () => {
          try { Object.keys(localStorage).filter((k) => k.indexOf('fizium_') === 0 && k !== 'fizium_auth').forEach((k) => localStorage.removeItem(k)); } catch (err) {}
          location.href = location.pathname;
        });
      } else {
        FZ.confirm('Сбросить все локальные данные?', 'Будут удалены профиль, избранное, прогресс задач, маршрут программы, история помощника и настройки. Сайт вернётся к самому первому запуску.', 'Удалить всё', () => {
          try { Object.keys(localStorage).filter((k) => k.indexOf('fizium_') === 0).forEach((k) => localStorage.removeItem(k)); } catch (err) {}
          location.href = location.pathname;
        });
      }
      return;
    }
    if (action === 'retry-bank') {
      FZ.ui.bankError = null; FZ.rerender(); return;
    }
  }

  document.addEventListener('click', (e) => {
    const modalClose = e.target.closest('[data-modal-close]');
    if (modalClose) { FZ.closeModal(); return; }
    const link = e.target.closest('a[data-link]');
    if (link) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = link.getAttribute('href');
      if (href && href.charAt(0) === '?') { e.preventDefault(); closeProfile(); goHref(href); return; }
    }
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const act = actionEl.dataset.action;
      if (['toggle-theme', 'toggle-profile', 'install', 'star', 'reset-progress', 'reset-all', 'retry-bank', 'auth-login', 'auth-register', 'logout'].includes(act)) {
        handleAction(act, actionEl, e);
        return;
      }
    }
    if (!e.target.closest('.profile-wrap') && profilePop && profilePop.classList.contains('open')) closeProfile();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (FZ.ui.modal) { FZ.closeModal(); return; }
      closeProfile();
    }
  });
  // Поиск с задержкой
  document.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-search-input]');
    if (!inp) return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const val = inp.value.trim();
      const curQ = FZ.parseQuery().q || '';
      if (val === curQ) return;
      FZ._restoreSearch = true;
      FZ.setParams({ q: val || null, shown: null }, { scroll: false });
    }, 300);
  });
  // Enter в поиске — применить сразу
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-search-input]')) {
      e.preventDefault();
      clearTimeout(searchTimer);
      const val = e.target.value.trim();
      const curQ = FZ.parseQuery().q || '';
      if (val !== curQ) { FZ._restoreSearch = true; FZ.setParams({ q: val || null, shown: null }, { scroll: false }); }
    }
  });

  window.addEventListener('popstate', () => { render({ scroll: false }); window.scrollTo(0, 0); });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; FZ.toast('ФИЗИУМ установлен как приложение'); });
  window.addEventListener('online', () => { if (FZ.Auth && FZ.Auth.isLoggedIn()) FZ.Sync.push(); });

  /* ---------- таймеры открытия шагов программы ---------- */
  function tickUnlockTimers() {
    const els = document.querySelectorAll('[data-unlock-timer]');
    if (!els.length) return;
    let needRerender = false;
    els.forEach((el) => {
      const at = Number(el.dataset.at) || 0;
      const left = at - FZ.now();
      el.textContent = FZ.fmtCountdown(left);
      if (left <= 0 && !el.dataset.fired) { el.dataset.fired = '1'; needRerender = true; }
    });
    if (needRerender && !FZ.ui.modal) {
      clearTimeout(FZ._unlockRerender);
      FZ._unlockRerender = setTimeout(() => { if (FZ.current && FZ.current.section === 'learning') FZ.rerender(); }, 250);
    }
  }

  /* ---------- запуск ---------- */
  function init() {
    applyTheme();
    if (FZ.Auth) FZ.Auth.load();
    updateProfileButton();
    const inst = document.getElementById('install-ico');
    if (inst) inst.innerHTML = icon('download', 16);
    // бегущая строка
    const ticker = document.getElementById('ticker-track');
    if (ticker) {
      const items = ['F = ma', 'E = mc²', 'F_A = ρ_ж·g·V', 'I = U / R', 'Q = cmΔt', 'T = 2π√(L/g)', 'pV = νRT', 'A = F·s', 'η = A_пол / A_затр', 'F = k·q₁q₂ / r²', 'λ = v / ν', 'N = N₀·2^(−t/T½)'];
      const once = items.map((x) => `<span>${h(x)} <b>✦</b></span>`).join('');
      ticker.innerHTML = once + once;
    }
    render({ scroll: false });
    tickUnlockTimers();
    setInterval(tickUnlockTimers, 1000);
    if (FZ.Auth) {
      FZ.Auth.init().then(() => { if (FZ.Auth.isLoggedIn()) FZ.rerender(); }).catch(() => {});
    }
    const isLocal = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && (!isLocal || location.search.includes('pwa=1'))) {
      window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
    }
  }
  init();
})();
