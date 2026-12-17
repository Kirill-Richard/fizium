/* ФИЗИУМ — ядро приложения: утилиты, состояние, иконки, проверка ответов, загрузка банков */
(function () {
  'use strict';
  const FZ = (window.FZ = window.FZ || {});
  const DATA = window.FZ_DATA || {};
  FZ.data = DATA;
  FZ.views = {};
  FZ.ui = {};

  /* ---------- базовые утилиты ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  FZ.h = function (s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, (c) => ESC[c]);
  };
  FZ.nl = function (s) {
    return FZ.h(s).replace(/\r?\n/g, '<br>');
  };
  FZ.attr = function (s) {
    return FZ.h(s).replace(/\n/g, ' ');
  };
  FZ.strip = function (s) {
    return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  };
  FZ.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  FZ.fmtNum = function (v, digits = 2) {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return String(v);
    const n = Number(v);
    if (n !== 0 && (Math.abs(n) < 0.001 || Math.abs(n) >= 1e7)) return n.toExponential(2).replace('.', ',');
    return n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
  };
  FZ.plural = function (n, one, few, many) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  };
  FZ.debounce = function (fn, ms) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), ms);
    };
  };
  FZ.cls = function (...parts) { return parts.filter(Boolean).join(' '); };
  FZ.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  FZ.uid = () => Math.random().toString(36).slice(2, 9);
  FZ.timeStr = function (ts) {
    const d = ts ? new Date(ts) : new Date();
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  };
  FZ.dateStr = function (ts) {
    const d = ts ? new Date(ts) : new Date();
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  };
  FZ.todayKey = function () {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  /* ---------- localStorage ---------- */
  const PREFIX = 'fizium_';
  FZ.store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); return true; } catch (e) { return false; }
    },
    del(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) {} }
  };

  /* ---------- состояние ---------- */
  const defaults = {
    favorites: { topics: [], formulas: [], terms: [], devices: [], tasks: [] },
    snapshots: {},
    progress: { attempts: {}, solved: {}, viewed: {}, hints: {}, drafts: {}, totalSolved: 0 },
    profile: { name: '', grade: 8 },
    contest: { grade: 8, type: 'all', level: 'all', minutes: 10, bot: 'steady' },
    duel: { rating: 1000, games: 0, wins: 0, losses: 0, draws: 0, history: [] },
    learning: { grade: 7, pace: 'steady', level: 'medium', onboarded: false, completed: {}, notes: {}, notebook: {}, final: null, rating: null, startedAt: null, history: [] }
  };
  function mergeDefaults(obj, def) {
    if (Array.isArray(def)) return Array.isArray(obj) ? obj : def.slice();
    const out = Object.assign({}, def);
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      Object.keys(obj).forEach((k) => {
        const dv = def ? def[k] : undefined;
        if (dv && typeof dv === 'object' && !Array.isArray(dv) && obj[k] && typeof obj[k] === 'object' && !Array.isArray(obj[k])) out[k] = mergeDefaults(obj[k], dv);
        else out[k] = obj[k];
      });
    }
    return out;
  }
  FZ.state = {
    theme: FZ.store.get('theme', 'light') === 'dark' ? 'dark' : 'light',
    favorites: mergeDefaults(FZ.store.get('favorites', null), defaults.favorites),
    snapshots: mergeDefaults(FZ.store.get('task_snapshots', null), defaults.snapshots),
    progress: mergeDefaults(FZ.store.get('progress', null), defaults.progress),
    profile: mergeDefaults(FZ.store.get('profile', null), defaults.profile),
    contest: mergeDefaults(FZ.store.get('contest', null), defaults.contest),
    duel: mergeDefaults(FZ.store.get('duel', null), defaults.duel),
    learning: mergeDefaults(FZ.store.get('learning', null), defaults.learning)
  };
  FZ.save = {
    favorites() { FZ.store.set('favorites', FZ.state.favorites); },
    snapshots() { FZ.store.set('task_snapshots', FZ.state.snapshots); },
    progress() { FZ.store.set('progress', FZ.state.progress); },
    profile() { FZ.store.set('profile', FZ.state.profile); },
    contest() { FZ.store.set('contest', FZ.state.contest); },
    duel() { FZ.store.set('duel', FZ.state.duel); },
    learning() { FZ.store.set('learning', FZ.state.learning); },
    theme() { FZ.store.set('theme', FZ.state.theme); }
  };

  FZ.toggleFavorite = function (kind, id) {
    const arr = FZ.state.favorites[kind] || (FZ.state.favorites[kind] = []);
    const i = arr.indexOf(id);
    if (i >= 0) { arr.splice(i, 1); FZ.save.favorites(); return false; }
    arr.push(id);
    if (kind === 'tasks') {
      // снимок задачи, чтобы избранное работало без загрузки всего банка
      FZ.save.favorites();
    } else FZ.save.favorites();
    return true;
  };
  FZ.isFav = function (kind, id) {
    const arr = FZ.state.favorites[kind];
    return !!(arr && arr.includes(id));
  };
  FZ.favCount = function () {
    const f = FZ.state.favorites;
    return (f.topics.length + f.formulas.length + f.terms.length + f.devices.length + f.tasks.length);
  };
  FZ.starBtn = function (kind, id, label) {
    const on = FZ.isFav(kind, id);
    return `<button type="button" class="star-btn ${on ? 'is-on' : ''}" data-action="star" data-kind="${kind}" data-id="${FZ.attr(id)}" aria-pressed="${on}" aria-label="${FZ.attr(label || 'В избранное')}" title="${on ? 'Убрать из избранного' : 'В избранное'}">${FZ.icon('star', 20)}</button>`;
  };

  /* ---------- иконки ---------- */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    book: '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v17H4.5A2.5 2.5 0 0 0 2 22z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v17h6.5A2.5 2.5 0 0 1 22 22z"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6l-5.5 9.5a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7.5 15h9"/>',
    atom: '<circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="4.2"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(120 12 12)"/>',
    route: '<circle cx="6" cy="19" r="2.6"/><circle cx="18" cy="5" r="2.6"/><path d="M8.6 19H14a4 4 0 0 0 4-4v-2"/><path d="M15.4 5H10a4 4 0 0 0-4 4v3"/>',
    trophy: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a2 2 0 0 0 2 4h1"/><path d="M17 6h3a2 2 0 0 1-2 4h-1"/>',
    star: '<path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8z"/>',
    'arrow-left': '<path d="M19 12H5"/><path d="M11 18l-6-6 6-6"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    'chevron-right': '<path d="M9 6l6 6-6 6"/>',
    'chevron-down': '<path d="M6 9l6 6 6-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    lightbulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    volume: '<path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h13l-2.5 4L18 12H5"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 9v5M12 17.5v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4L10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    crown: '<path d="M3 18L2 7l5.5 4L12 4l4.5 7L22 7l-1 11z"/><path d="M3 21h18"/>',
    medal: '<circle cx="12" cy="14" r="6"/><path d="M8.5 9L6 2h12l-2.5 7"/><path d="M12 11l1 2 2.2.3-1.6 1.5.4 2.2L12 16l-2 1 .4-2.2-1.6-1.5L11 13z"/>',
    notebook: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M12 8h5M12 12h5M12 16h3"/>',
    graduation: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c3 3 9 3 12 0v-4.5"/><path d="M22 9v6"/>',
    layers: '<path d="M12 3l10 5-10 5L2 8z"/><path d="M2 13l10 5 10-5"/><path d="M2 17l10 5 10-5"/>',
    scale: '<path d="M12 3v18M7 21h10"/><path d="M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0z"/><path d="M19 7l-3 6a3 3 0 0 0 6 0z"/>',
    zap: '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
    waves: '<path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M2 14c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    wrench: '<path d="M14.5 6.5a4.5 4.5 0 0 0-6 6L3 18l3 3 5.5-5.5a4.5 4.5 0 0 0 6-6L14 13l-3-3z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    duel: '<path d="M4 4l7 7M20 4l-7 7"/><path d="M14 14l6 6M10 14l-6 6"/><path d="M16 20l4-4M8 20l-4-4"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.7"/>',
    xCircle: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    circle: '<circle cx="12" cy="12" r="8"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    bookOpen: '<path d="M2 4h7a3 3 0 0 1 3 3v14a2.5 2.5 0 0 0-2.5-2.5H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v14a2.5 2.5 0 0 1 2.5-2.5H22z"/>',
    mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v4"/>'
  };
  FZ.icon = function (name, size = 20, cls = '') {
    const body = ICONS[name] || ICONS.circle;
    return `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  };

  /* ---------- уведомления и модальные окна ---------- */
  FZ.toast = function (msg, type = 'ok') {
    const host = document.getElementById('toasts');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.innerHTML = `<span class="toast-ico">${FZ.icon(type === 'bad' ? 'alert' : type === 'info' ? 'info' : 'check', 18)}</span><span>${FZ.h(msg)}</span>`;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); }, 2600);
  };
  FZ.modal = function (opts) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    FZ.ui.modal = opts;
    root.innerHTML = `<div class="modal-backdrop" data-modal-close></div>
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${FZ.attr(opts.title || 'Окно')}">
        <button type="button" class="icon-btn modal-x" data-modal-close aria-label="Закрыть">${FZ.icon('x', 20)}</button>
        ${opts.title ? `<h2 class="modal-title">${FZ.h(opts.title)}</h2>` : ''}
        <div class="modal-body">${opts.body || ''}</div>
        ${opts.actions ? `<div class="modal-actions">${opts.actions}</div>` : ''}
      </div>`;
    root.classList.add('open');
    document.body.classList.add('modal-open');
    if (opts.onMount) opts.onMount(root);
  };
  FZ.closeModal = function () {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.remove('open');
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
    FZ.ui.modal = null;
  };
  FZ.confirm = function (title, text, okLabel, onOk) {
    FZ.modal({
      title,
      body: `<p class="modal-text">${FZ.h(text)}</p>`,
      actions: `<button type="button" class="btn btn-ghost" data-modal-close>Отмена</button><button type="button" class="btn btn-danger" id="modal-ok">${FZ.h(okLabel || 'Подтвердить')}</button>`,
      onMount(root) {
        const btn = root.querySelector('#modal-ok');
        if (btn) btn.addEventListener('click', () => { FZ.closeModal(); onOk(); });
      }
    });
  };

  /* ---------- маршрутизация ---------- */
  FZ.parseQuery = function () {
    const out = {};
    const sp = new URLSearchParams(location.search);
    for (const [k, v] of sp.entries()) out[k] = v;
    return out;
  };
  FZ.qs = function (params) {
    const sp = new URLSearchParams();
    Object.keys(params || {}).forEach((k) => {
      const v = params[k];
      if (v !== null && v !== undefined && v !== '' && v !== false) sp.set(k, String(v));
    });
    const s = sp.toString();
    return s ? '?' + s : '?';
  };
  FZ.href = function (params) { return FZ.qs(params); };
  FZ.go = function (params, opts = {}) {
    const q = FZ.qs(params);
    try { history.pushState({}, '', q); } catch (e) { location.search = q; return; }
    if (FZ.onRoute) FZ.onRoute({ scroll: opts.scroll !== false });
  };
  FZ.setParams = function (patch, opts = {}) {
    const cur = FZ.parseQuery();
    Object.keys(patch).forEach((k) => {
      if (patch[k] === null || patch[k] === undefined || patch[k] === '') delete cur[k];
      else cur[k] = String(patch[k]);
    });
    FZ.go(cur, opts);
  };
  FZ.back = function () {
    if (history.length > 1) history.back(); else FZ.go({});
  };

  /* ---------- проверка ответов ---------- */
  function normText(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е').replace(/[−–—]/g, '-').replace(/\u00a0/g, ' ').trim();
  }
  function compact(s) {
    return normText(s).replace(/[.,;:!?]+$/g, '').replace(/\s+/g, ' ').trim();
  }
  function toNumber(s) {
    if (s === null || s === undefined) return null;
    let t = normText(s).replace(/\s+/g, '').replace(',', '.');
    if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) return parseFloat(t);
    return null;
  }
  function stripUnit(s, unit) {
    if (!unit) return s;
    const u = normText(unit).replace(/\s+/g, '');
    let t = normText(s).trim();
    const tu = t.replace(/\s+/g, '');
    if (tu.endsWith(u)) return t.slice(0, t.length - u.length).trim();
    return t;
  }
  FZ.normText = normText;
  FZ.checkValue = function (input, part) {
    if (input === null || input === undefined) return false;
    const raw = String(input).trim();
    if (!raw) return false;
    const answers = Array.isArray(part.answers) ? part.answers : [part.answers];
    const variants = [input];
    if (part.unit) variants.push(stripUnit(input, part.unit));
    for (const variant of variants) {
      const c = compact(variant);
      const cNoSpace = c.replace(/\s+/g, '');
      for (const ans of answers) {
        const ca = compact(ans);
        if (c === ca || cNoSpace === ca.replace(/\s+/g, '')) return true;
        const n1 = toNumber(variant), n2 = toNumber(ans);
        if (n1 !== null && n2 !== null) {
          const tol = part.relativeTolerance !== undefined && part.relativeTolerance !== null
            ? Math.abs(n2) * Number(part.relativeTolerance) + 1e-9
            : Math.max(0.01, Math.abs(n2) * 0.012);
          if (Math.abs(n1 - n2) <= tol) return true;
        }
      }
    }
    return false;
  };
  FZ.partsForTask = function (task) {
    if (!task) return [];
    if (Array.isArray(task.answerParts) && task.answerParts.length) {
      return task.answerParts.map((p) => ({ label: p.label || 'Ответ', answers: p.answers || [], choices: p.choices, unit: p.unit || '', relativeTolerance: p.relativeTolerance }));
    }
    return [{ label: 'Ответ', answers: task.acceptableAnswers || [], unit: '' }];
  };
  FZ.checkTask = function (task, values) {
    const parts = FZ.partsForTask(task);
    if (!parts.length) return false;
    return parts.every((p, i) => FZ.checkValue(values[i], p));
  };
  FZ.checkText = function (input, answers, unit) {
    return FZ.checkValue(input, { answers: Array.isArray(answers) ? answers : [answers], unit: unit || '' });
  };

  /* ---------- банк задач (ленивая загрузка) ---------- */
  const bankPromises = {};
  FZ.loadBank = function (topicId) {
    if (window.FZ_BANK && window.FZ_BANK[topicId]) return Promise.resolve(window.FZ_BANK[topicId]);
    if (bankPromises[topicId]) return bankPromises[topicId];
    bankPromises[topicId] = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = 'bank/' + topicId + '.js';
      sc.async = true;
      sc.onload = () => {
        if (window.FZ_BANK && window.FZ_BANK[topicId]) resolve(window.FZ_BANK[topicId]);
        else { delete bankPromises[topicId]; reject(new Error('Банк не загружен')); }
      };
      sc.onerror = () => { delete bankPromises[topicId]; reject(new Error('Не удалось загрузить банк')); };
      document.head.appendChild(sc);
    });
    return bankPromises[topicId];
  };
  FZ.bank = function (topicId) { return (window.FZ_BANK && window.FZ_BANK[topicId]) || null; };
  FZ.findTask = function (taskId) {
    if (!window.FZ_BANK) return null;
    for (const tid of Object.keys(window.FZ_BANK)) {
      const found = window.FZ_BANK[tid].find((t) => t.id === taskId);
      if (found) return found;
    }
    return null;
  };

  const DIFF = { easy: 'Лёгкая', medium: 'Средняя', hard: 'Сложная', olympiad: 'Олимпиадная' };
  const DIFF_ORDER = { easy: 1, medium: 2, hard: 3, olympiad: 4 };
  FZ.DIFF = DIFF; FZ.DIFF_ORDER = DIFF_ORDER;
  FZ.typeLabel = (t) => t === 'quantitative' ? 'Расчётная' : 'Качественная';
  FZ.diffLabel = (d) => DIFF[d] || d;
  FZ.taskStatus = function (taskId) {
    const p = FZ.state.progress;
    const s = p.solved[taskId];
    if (s) return (s.usedHint || s.tries >= 3) ? 'solved_hint' : 'solved_clean';
    if ((p.attempts[taskId] || 0) > 0) return 'wrong';
    return 'untouched';
  };
  FZ.STATUS_LABEL = { untouched: 'Без попыток', wrong: 'Есть попытка, не решено', solved_hint: 'Решено с подсказкой или с 3-й попытки', solved_clean: 'Верно за 1–2 попытки без подсказки' };

  /* ---------- предметные помощники ---------- */
  FZ.findCurriculum = function (topicId) {
    const cur = DATA.curriculum || {};
    for (const g of Object.keys(cur)) {
      const t = cur[g].find((x) => x.id === topicId);
      if (t) return t;
    }
    return null;
  };
  FZ.findInteractive = function (id) { return (DATA.interactive || []).find((x) => x.id === id) || null; };
  FZ.findFormula = function (id) { return (DATA.formulas || []).find((x) => x.id === id) || null; };
  FZ.findTerm = function (id) { return (DATA.glossary || []).find((x) => x.id === id) || null; };
  FZ.findDevice = function (id) { return (DATA.catalog || []).find((x) => x.id === id) || null; };
  FZ.findExam = function (id) { return (DATA.exams || []).find((x) => x.id === id) || null; };
  FZ.findPracticeTopic = function (id) { return (DATA.practiceTopics || []).find((x) => x.id === id) || null; };
  FZ.practiceTopicForCurriculum = function (cur) {
    if (!cur) return null;
    // interactive topic id совпадает с practice topic для 13 тем
    if (cur.interactiveTopicId && DATA.interactiveTraining && FZ.findPracticeTopic(cur.interactiveTopicId)) return FZ.findPracticeTopic(cur.interactiveTopicId);
    const map = {
      'c7-structure': 'diffusion-7', 'c7-diffusion': 'diffusion-7', 'c7-density': 'diffusion-7',
      'c7-forces': 'pressure-7', 'c7-pressure': 'pressure-7', 'c7-pascal': 'pressure-7',
      'c7-archimedes': 'archimedes-7', 'c7-floating': 'archimedes-7',
      'c7-work-energy': 'lever-7', 'c7-mechanisms': 'lever-7', 'c7-efficiency': 'lever-7',
      'c8-heat-transfer': 'thermal-8', 'c8-heat-capacity': 'thermal-8', 'c8-phase-changes': 'thermal-8', 'c8-fuel': 'thermal-8',
      'c8-current-resistance': 'ohm-8', 'c8-ohm-law': 'ohm-8', 'c8-circuits': 'ohm-8', 'c8-power-heat': 'ohm-8',
      'c8-magnetic-field': 'magnetic-8', 'c8-optics-reflection': 'optics-8', 'c8-lenses': 'optics-8',
      'c9-kinematics': 'newton-9', 'c9-dynamics': 'newton-9', 'c9-momentum': 'momentum-9', 'c9-jet-propulsion': 'momentum-9',
      'c9-oscillations': 'pendulum-9', 'c9-sound-resonance': 'pendulum-9', 'c9-em-induction': 'faraday-11',
      'c9-atom-structure': 'nuclear-9', 'c9-radioactivity': 'nuclear-9', 'c9-nuclear-reactions': 'nuclear-9',
      'c10-mechanics-ballistics': 'ballistics-10', 'c10-conservation-laws': 'momentum-9', 'c10-mkt': 'mkt-gaslaws-10',
      'c10-isoprocesses': 'mkt-gaslaws-10', 'c10-clapeyron': 'mkt-gaslaws-10', 'c10-thermodynamics': 'thermodynamics-10',
      'c10-electrostatics': 'coulomb-10', 'c11-ohm-full-circuit': 'ohm-8', 'c11-lorentz-ampere': 'lorentz-11',
      'c11-faraday-lenz': 'faraday-11', 'c11-oscillatory-circuit': 'oscillatory-circuit-11', 'c11-ac-current': 'oscillatory-circuit-11',
      'c11-transformer': 'faraday-11', 'c11-em-waves': 'oscillatory-circuit-11', 'c11-wave-optics': 'wave-optics-11',
      'c11-photoelectric': 'wave-optics-11', 'c11-relativity': 'ballistics-10', 'c11-universe': 'nuclear-9'
    };
    return map[cur.id] ? FZ.findPracticeTopic(map[cur.id]) : null;
  };
  FZ.termsForTopic = function (topic) {
    const all = DATA.glossary || [];
    if (!topic) return [];
    const grade = topic.grade;
    const list = all.filter((t) => t.grade === grade);
    if (topic.id === 'c7-structure') return list.filter((t) => ['g7-matter', 'g7-molecule'].includes(t.id));
    return list.filter((t) => {
      if (topic.interactiveTopicId && t.relatedInteractiveId === topic.interactiveTopicId) return true;
      const term = t.term.toLowerCase();
      const name = (topic.name || topic.title || '').toLowerCase();
      const summary = (topic.summary || topic.description || '').toLowerCase();
      if (name.includes(term) || term.includes(name)) return true;
      const words = term.split(/[\s,-]+/).filter((w) => w.length > 3);
      if (words.length && words.every((w) => name.includes(w) || summary.includes(w))) return true;
      return (topic.laws || []).some((l) => {
        const ln = l.name.toLowerCase();
        return ln.includes(term) || (words.length && words.every((w) => ln.includes(w)));
      });
    });
  };
  FZ.interactiveForCurriculum = function (cur) {
    if (!cur) return null;
    return (DATA.interactive || []).find((t) => t.id === (cur.interactiveTopicId || cur.id)) || null;
  };
  FZ.labsList = function () {
    const list = [];
    (DATA.interactive || []).forEach((inter) => {
      if (!inter.labId) return;
      let cur = null;
      for (const g of Object.keys(DATA.curriculum || {})) {
        cur = (DATA.curriculum[g] || []).find((c) => c.interactiveTopicId === inter.id);
        if (cur) break;
      }
      list.push({ labId: inter.labId, inter, cur, grade: inter.grade, title: inter.title, desc: inter.description });
    });
    const order = ['diffusion', 'lever', 'archimedes', 'ohm', 'optics', 'pendulum', 'gaslaws', 'coulomb', 'nuclear', 'ballistics', 'interference'];
    list.sort((a, b) => order.indexOf(a.labId) - order.indexOf(b.labId));
    return list;
  };

  /* ---------- общие кусочки разметки ---------- */
  FZ.backLink = function (label, params) {
    const href = typeof params === 'string' ? params : FZ.qs(params);
    return `<a class="back-btn" data-link href="${FZ.attr(href)}">${FZ.icon('arrow-left', 18)}<span>${FZ.h(label)}</span></a>`;
  };
  FZ.pageHead = function (opts) {
    return `<header class="page-head ${opts.tone ? 'tone-' + opts.tone : ''}">
      <div class="page-head-main">
        ${opts.eyebrow ? `<div class="eyebrow">${opts.eyebrow}</div>` : ''}
        <h1 class="page-title">${opts.title || ''}</h1>
        ${opts.sub ? `<p class="page-sub">${opts.sub}</p>` : ''}
      </div>
      ${opts.aside ? `<div class="page-head-aside">${opts.aside}</div>` : ''}
    </header>`;
  };
  FZ.formulaBlock = function (text, cls = '') {
    return `<pre class="formula-block ${cls}">${FZ.h(text || '')}</pre>`;
  };
  FZ.emptyState = function (iconName, title, text, actionHtml) {
    return `<div class="empty-state"><div class="empty-ico">${FZ.icon(iconName || 'sparkles', 30)}</div><h3>${FZ.h(title)}</h3><p>${FZ.h(text || '')}</p>${actionHtml || ''}</div>`;
  };
})();
