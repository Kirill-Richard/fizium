/* ФИЗИУМ API — Cloudflare Worker + D1: аккаунты, синхронизация, онлайн-дуэли и рейтинг Эло */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

const TOPICS = {
  7: ['archimedes-7', 'lever-7', 'diffusion-7', 'pressure-7'],
  8: ['thermal-8', 'ohm-8', 'optics-8', 'magnetic-8'],
  9: ['newton-9', 'momentum-9', 'pendulum-9', 'nuclear-9'],
  10: ['ballistics-10', 'mkt-gaslaws-10', 'thermodynamics-10', 'coulomb-10'],
  11: ['faraday-11', 'lorentz-11', 'oscillatory-circuit-11', 'wave-optics-11'],
};

const SESSION_TTL = 30 * 24 * 60 * 60 * 1000;
const ROOM_WAIT_TTL = 15 * 60 * 1000;
const COUNTDOWN_MS = 5000;
const ELO_K = 24;
const PBKDF2_ITERATIONS = 100000;
const MAX_STATE_BYTES = 1_200_000;

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign({}, CORS, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    }),
  });
}

/* ---------- кодирование и криптография ---------- */
function bytesToB64(bytes) {
  let s = '';
  const b = new Uint8Array(bytes);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
}
function b64ToBytes(str) {
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64url(bytes) {
  return bytesToB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function randomBytes(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}
function randomHex(bytes = 5) {
  return Array.from(randomBytes(bytes)).map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS }, key, 256);
  return new Uint8Array(bits);
}
async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await derivePassword(password, salt);
  return { salt: bytesToB64(salt), hash: bytesToB64(hash) };
}
async function verifyPassword(password, stored) {
  try {
    const [saltB64, hashB64] = String(stored).split(':');
    if (!saltB64 || !hashB64) return false;
    const hash = await derivePassword(password, b64ToBytes(saltB64));
    const expected = b64ToBytes(hashB64);
    if (hash.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < hash.length; i++) diff |= hash[i] ^ expected[i];
    return diff === 0;
  } catch (e) {
    return false;
  }
}

/* ---------- D1 ---------- */
async function dbFirst(env, sql, ...args) {
  return env.DB.prepare(sql).bind(...args).first();
}
async function dbAll(env, sql, ...args) {
  const res = await env.DB.prepare(sql).bind(...args).all();
  return res.results || [];
}
async function dbRun(env, sql, ...args) {
  return env.DB.prepare(sql).bind(...args).run();
}

/* ---------- валидация ---------- */
function cleanStr(v, max = 100) {
  return String(v == null ? '' : v).trim().slice(0, max);
}
function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function validUsername(u) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(u);
}
function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name || '',
    username: row.username,
    grade: Number(row.grade) || 8,
    createdAt: row.created_at,
  };
}
function ratingObj(row) {
  return {
    rating: row && row.rating != null ? Number(row.rating) : 1000,
    games: row && row.games != null ? Number(row.games) : 0,
    wins: row && row.wins != null ? Number(row.wins) : 0,
    losses: row && row.losses != null ? Number(row.losses) : 0,
    draws: row && row.draws != null ? Number(row.draws) : 0,
  };
}

/* ---------- сессии и авторизация ---------- */
async function createSession(env, userId, now) {
  const token = b64url(randomBytes(32));
  const tokenHash = await sha256Hex(token);
  await dbRun(env, 'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)', tokenHash, userId, now, now + SESSION_TTL);
  if (Math.random() < 0.05) {
    await dbRun(env, 'DELETE FROM sessions WHERE expires_at < ?', now).catch(() => {});
  }
  return token;
}
async function getAuth(request, env, now) {
  const header = request.headers.get('Authorization') || '';
  const m = header.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const tokenHash = await sha256Hex(m[1].trim());
  const row = await dbFirst(
    env,
    `SELECT s.token_hash, s.expires_at, u.id, u.email, u.name, u.username, u.grade, u.created_at,
            r.rating, r.games, r.wins, r.losses, r.draws
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN ratings r ON r.user_id = u.id
      WHERE s.token_hash = ?`,
    tokenHash
  );
  if (!row) return null;
  if (row.expires_at < now) {
    await dbRun(env, 'DELETE FROM sessions WHERE token_hash = ?', tokenHash).catch(() => {});
    return null;
  }
  return {
    tokenHash,
    user: publicUser(row),
    rating: ratingObj(row),
  };
}
async function requireAuth(request, env, now) {
  const auth = await getAuth(request, env, now);
  if (!auth) throw new ApiError(401, 'Требуется вход в аккаунт');
  return auth;
}

async function ensureRating(env, userId, now) {
  const row = await dbFirst(env, 'SELECT * FROM ratings WHERE user_id = ?', userId);
  if (row) return row;
  await dbRun(env, 'INSERT OR IGNORE INTO ratings (user_id, rating, games, wins, losses, draws, updated_at) VALUES (?, 1000, 0, 0, 0, 0, ?)', userId, now);
  return dbFirst(env, 'SELECT * FROM ratings WHERE user_id = ?', userId);
}

async function readJson(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_STATE_BYTES + 200000) throw new ApiError(413, 'Слишком большой запрос');
  try {
    return await request.json();
  } catch (e) {
    throw new ApiError(400, 'Некорректный JSON');
  }
}

/* ---------- аккаунты ---------- */
async function register(request, env, now) {
  const body = await readJson(request);
  const email = cleanStr(body.email, 254).toLowerCase();
  const password = String(body.password == null ? '' : body.password);
  let name = cleanStr(body.name, 24);
  let username = cleanStr(body.username, 20);
  const grade = [7, 8, 9, 10, 11].includes(Number(body.grade)) ? Number(body.grade) : 8;
  if (!validEmail(email)) throw new ApiError(400, 'Введи корректный e-mail');
  if (password.length < 6) throw new ApiError(400, 'Пароль должен быть не короче 6 символов');
  if (password.length > 200) throw new ApiError(400, 'Слишком длинный пароль');
  if (!name) name = username || email.split('@')[0].slice(0, 24);
  if (!username) {
    const base = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+|_+$/g, '').slice(0, 16);
    username = (base.length >= 3 ? base : 'player_' + base).slice(0, 20);
    for (let i = 0; i < 8; i++) {
      const exists = await dbFirst(env, 'SELECT id FROM users WHERE username = ? COLLATE NOCASE', username);
      if (!exists) break;
      username = ((base.length >= 3 ? base : 'player') + '_' + randomHex(2).toLowerCase()).slice(0, 20);
    }
  }
  if (!validUsername(username)) throw new ApiError(400, 'Ник: 3–20 символов, латиница, цифры и _');
  const emailExists = await dbFirst(env, 'SELECT id FROM users WHERE email = ?', email);
  if (emailExists) throw new ApiError(409, 'Этот e-mail уже зарегистрирован');
  const userExists = await dbFirst(env, 'SELECT id FROM users WHERE username = ? COLLATE NOCASE', username);
  if (userExists) throw new ApiError(409, 'Этот ник уже занят');
  const { salt, hash } = await hashPassword(password);
  let inserted;
  try {
    inserted = await dbRun(env, 'INSERT INTO users (email, password_hash, name, username, grade, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', email, salt + ':' + hash, name, username, grade, now, now);
  } catch (e) {
    throw new ApiError(409, 'E-mail или ник уже заняты');
  }
  const userId = inserted.meta && inserted.meta.last_row_id ? inserted.meta.last_row_id : (await dbFirst(env, 'SELECT id FROM users WHERE email = ?', email)).id;
  await dbRun(env, 'INSERT OR IGNORE INTO ratings (user_id, rating, games, wins, losses, draws, updated_at) VALUES (?, 1000, 0, 0, 0, 0, ?)', userId, now);
  const token = await createSession(env, userId, now);
  const row = await dbFirst(env, 'SELECT * FROM users WHERE id = ?', userId);
  return json({ token, user: publicUser(row), rating: ratingObj({ rating: 1000, games: 0, wins: 0, losses: 0, draws: 0 }), now }, 201);
}

async function login(request, env, now) {
  const body = await readJson(request);
  const email = cleanStr(body.email, 254).toLowerCase();
  const password = String(body.password == null ? '' : body.password);
  if (!email || !password) throw new ApiError(400, 'Введи e-mail и пароль');
  const row = await dbFirst(env, 'SELECT * FROM users WHERE email = ?', email);
  if (!row || !(await verifyPassword(password, row.password_hash))) throw new ApiError(401, 'Неверный e-mail или пароль');
  const token = await createSession(env, row.id, now);
  const rating = await ensureRating(env, row.id, now);
  return json({ token, user: publicUser(row), rating: ratingObj(rating), now });
}

async function me(request, env, now) {
  const auth = await requireAuth(request, env, now);
  return json({ user: auth.user, rating: auth.rating, now });
}

async function logout(request, env, now) {
  const auth = await getAuth(request, env, now);
  if (auth) await dbRun(env, 'DELETE FROM sessions WHERE token_hash = ?', auth.tokenHash);
  return json({ ok: true });
}

async function updateProfile(request, env, now) {
  const auth = await requireAuth(request, env, now);
  const body = await readJson(request);
  const row = await dbFirst(env, 'SELECT * FROM users WHERE id = ?', auth.user.id);
  let name = row.name || '';
  let username = row.username;
  let grade = Number(row.grade) || 8;
  if (body.name !== undefined) {
    name = cleanStr(body.name, 24);
    if (!name) throw new ApiError(400, 'Имя не может быть пустым');
  }
  if (body.grade !== undefined) {
    if (![7, 8, 9, 10, 11].includes(Number(body.grade))) throw new ApiError(400, 'Некорректный класс');
    grade = Number(body.grade);
  }
  if (body.username !== undefined) {
    const u = cleanStr(body.username, 20);
    if (!validUsername(u)) throw new ApiError(400, 'Ник: 3–20 символов, латиница, цифры и _');
    if (u.toLowerCase() !== String(row.username).toLowerCase()) {
      const busy = await dbFirst(env, 'SELECT id FROM users WHERE username = ? COLLATE NOCASE AND id != ?', u, row.id);
      if (busy) throw new ApiError(409, 'Этот ник уже занят');
    }
    username = u;
  }
  await dbRun(env, 'UPDATE users SET name = ?, username = ?, grade = ?, updated_at = ? WHERE id = ?', name, username, grade, now, row.id);
  const updated = await dbFirst(env, 'SELECT * FROM users WHERE id = ?', row.id);
  const rating = await ensureRating(env, row.id, now);
  return json({ user: publicUser(updated), rating: ratingObj(rating), now });
}

/* ---------- состояние пользователя (синхронизация) ---------- */
async function getState(request, env, now) {
  const auth = await requireAuth(request, env, now);
  const row = await dbFirst(env, 'SELECT data, updated_at FROM user_state WHERE user_id = ?', auth.user.id);
  let state = null;
  if (row) {
    try { state = JSON.parse(row.data); } catch (e) { state = null; }
  }
  return json({ state, updatedAt: row ? row.updated_at : 0, now });
}

async function putState(request, env, now) {
  const auth = await requireAuth(request, env, now);
  const body = await readJson(request);
  if (!body || typeof body.state !== 'object' || body.state === null || Array.isArray(body.state)) throw new ApiError(400, 'Ожидается объект state');
  const data = JSON.stringify(body.state);
  if (data.length > MAX_STATE_BYTES) throw new ApiError(413, 'Слишком большой объём данных для синхронизации');
  await dbRun(
    env,
    `INSERT INTO user_state (user_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    auth.user.id, data, now
  );
  return json({ ok: true, updatedAt: now, now });
}

/* ---------- банк задач для дуэлей ---------- */
const bankCache = new Map();

function taskParts(t) {
  if (Array.isArray(t.answerParts) && t.answerParts.length) {
    return t.answerParts.map((p) => {
      const part = { label: p.label || 'Ответ', answers: Array.isArray(p.answers) ? p.answers : [], unit: p.unit || '' };
      if (Array.isArray(p.choices) && p.choices.length) part.choices = p.choices;
      if (p.relativeTolerance != null) part.relativeTolerance = p.relativeTolerance;
      return part;
    });
  }
  return [{ label: 'Ответ', answers: Array.isArray(t.acceptableAnswers) ? t.acceptableAnswers : [], unit: '' }];
}

async function loadBank(env, topicId) {
  if (bankCache.has(topicId)) return bankCache.get(topicId);
  const base = String(env.BANKS_BASE || 'https://fizium.pages.dev').replace(/\/+$/, '');
  const res = await fetch(`${base}/bank/${topicId}.js`, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!res.ok) throw new Error('bank fetch ' + res.status + ' ' + topicId);
  const text = await res.text();
  const idx = text.indexOf(']=');
  if (idx < 0) throw new Error('bad bank format ' + topicId);
  let raw;
  try {
    raw = JSON.parse(text.slice(idx + 2).trim().replace(/;\s*$/, ''));
  } catch (e) {
    throw new Error('bad bank json ' + topicId);
  }
  const tasks = raw.map((t) => ({
    id: t.id,
    type: t.type,
    difficulty: t.difficulty,
    title: t.title,
    condition: t.condition,
    parts: taskParts(t),
    hasFigures: Array.isArray(t.figures) && t.figures.length > 0,
  }));
  bankCache.set(topicId, tasks);
  return tasks;
}

const DUEL_SECONDS = { easy: 45, medium: 70, hard: 100, olympiad: 135 };

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor((randomBytes(4).reduce((x, b) => (x * 256 + b) >>> 0, 0) / 4294967296) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function pickDuelTasks(env, settings) {
  const topicIds = TOPICS[settings.grade] || [];
  const groups = await Promise.all(topicIds.map((id) => loadBank(env, id).catch(() => [])));
  let pool = groups.flat().filter((t) => {
    if (t.hasFigures) return false;
    if (!t.parts || !t.parts.length) return false;
    if (settings.type !== 'all' && t.type !== settings.type) return false;
    if (settings.level !== 'all') {
      if (settings.level === 'hard') { if (!(t.difficulty === 'hard' || t.difficulty === 'olympiad')) return false; }
      else if (t.difficulty !== settings.level) return false;
    }
    return t.parts.some((p) => p.answers && p.answers.length);
  });
  const seen = new Set();
  pool = pool.filter((t) => {
    const key = String(t.condition || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 140);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!pool.length) throw new ApiError(422, 'Нет задач для выбранных настроек. Измени класс, тип или сложность.');
  const shuffled = shuffle(pool);
  const budget = settings.minutes * 60 * 0.7;
  const picked = [];
  let used = 0;
  for (const t of shuffled) {
    if (picked.length >= 8) break;
    const sec = DUEL_SECONDS[t.difficulty] || 70;
    if (payloadSize(picked) + 1 > 8) break;
    if (used + sec > budget && picked.length >= 1) continue;
    picked.push({ id: t.id, type: t.type, difficulty: t.difficulty, title: t.title, condition: t.condition, parts: t.parts });
    used += sec;
  }
  if (!picked.length) picked.push(shuffled[0]);
  // сохраняем в компактном виде: убираем флаг hasFigures и служебные поля
  return picked.map((t) => ({
    id: t.id, type: t.type, difficulty: t.difficulty, title: t.title, condition: t.condition,
    parts: t.parts.map((p) => {
      const x = { label: p.label, answers: p.answers, unit: p.unit || '' };
      if (p.choices) x.choices = p.choices;
      if (p.relativeTolerance != null) x.relativeTolerance = p.relativeTolerance;
      return x;
    }),
  }));
}
function payloadSize(arr) { return arr.length; }

function normText(s) {
  return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е').replace(/[−–—]/g, '-').replace(/\u00a0/g, ' ').trim();
}
function compactText(s) {
  return normText(s).replace(/[.,;:!?]+$/g, '').replace(/\s+/g, ' ').trim();
}
function toNumber(s) {
  if (s == null) return null;
  const t = normText(s).replace(/\s+/g, '').replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : null;
}
function checkValue(input, part) {
  const raw = String(input == null ? '' : input).trim();
  if (!raw) return false;
  const answers = Array.isArray(part.answers) ? part.answers : [];
  const variants = [raw];
  if (part.unit) {
    const unit = normText(part.unit).replace(/\s+/g, '');
    const trimmed = normText(raw).replace(/\s+/g, '');
    if (unit && trimmed.endsWith(unit)) variants.push(raw.slice(0, raw.length - part.unit.length));
  }
  for (const v of variants) {
    const c = compactText(v);
    const cn = c.replace(/\s+/g, '');
    for (const ans of answers) {
      const ca = compactText(ans);
      if (c === ca || cn === ca.replace(/\s+/g, '')) return true;
      const n1 = toNumber(v), n2 = toNumber(ans);
      if (n1 != null && n2 != null) {
        const tol = part.relativeTolerance != null ? Math.abs(n2) * Number(part.relativeTolerance) + 1e-9 : Math.max(0.01, Math.abs(n2) * 0.012);
        if (Math.abs(n1 - n2) <= tol) return true;
      }
    }
  }
  return false;
}
function checkDuelAnswers(task, values) {
  const parts = Array.isArray(task.parts) ? task.parts : [];
  if (!parts.length) return false;
  return parts.every((p, i) => checkValue(values && values[i] != null ? values[i] : '', p));
}

/* ---------- комнаты дуэлей ---------- */
async function getRoom(env, code) {
  return dbFirst(env, 'SELECT * FROM duel_rooms WHERE code = ?', code);
}
async function getUserBrief(env, id) {
  if (!id) return null;
  const row = await dbFirst(
    env,
    `SELECT u.id, u.name, u.username, COALESCE(r.rating, 1000) AS rating, COALESCE(r.games, 0) AS games
       FROM users u LEFT JOIN ratings r ON r.user_id = u.id WHERE u.id = ?`,
    id
  );
  if (!row) return null;
  return { id: row.id, name: row.name || '', username: row.username, rating: Number(row.rating) || 1000, games: Number(row.games) || 0 };
}

async function finishRoom(env, code, now) {
  const room = await getRoom(env, code);
  if (!room || room.status !== 'active' || room.rating_applied) return room;
  let res = 0;
  if (room.host_score > room.guest_score) res = 1;
  else if (room.host_score < room.guest_score) res = -1;
  else {
    const hl = room.host_last_correct_at, gl = room.guest_last_correct_at;
    if (hl && gl) res = hl < gl ? 1 : gl < hl ? -1 : 0;
    else if (hl && !gl) res = 1;
    else if (!hl && gl) res = -1;
    else res = 0;
  }
  if (!room.guest_id) {
    await dbRun(env, "UPDATE duel_rooms SET status = 'expired', updated_at = ? WHERE code = ? AND status = 'active'", now, code);
    return getRoom(env, code);
  }
  const host = await getUserBrief(env, room.host_id);
  const guest = await getUserBrief(env, room.guest_id);
  const rH = host ? host.rating : 1000;
  const rG = guest ? guest.rating : 1000;
  const expH = 1 / (1 + Math.pow(10, (rG - rH) / 400));
  const actualH = res === 1 ? 1 : res === -1 ? 0 : 0.5;
  const deltaH = Math.round(ELO_K * (actualH - expH));
  const newH = Math.max(100, rH + deltaH);
  const newG = Math.max(100, rG - deltaH);
  const winnerId = res === 1 ? room.host_id : res === -1 ? room.guest_id : null;
  const claim = await dbRun(
    env,
    `UPDATE duel_rooms
        SET status = 'finished', winner_id = ?, result_host = ?,
            rating_host_before = ?, rating_guest_before = ?, rating_host_after = ?, rating_guest_after = ?,
            rating_change_host = ?, rating_change_guest = ?, rating_applied = 1, updated_at = ?
      WHERE code = ? AND status = 'active' AND rating_applied = 0`,
    winnerId, res, rH, rG, newH, newG, newH - rH, newG - rG, now, code
  );
  if (!claim.meta || !claim.meta.changes) return getRoom(env, code);
  const winH = res === 1 ? 1 : 0, loseH = res === -1 ? 1 : 0, draw = res === 0 ? 1 : 0;
  const stmts = [
    env.DB.prepare('UPDATE ratings SET rating = ?, games = games + 1, wins = wins + ?, losses = losses + ?, draws = draws + ?, updated_at = ? WHERE user_id = ?')
      .bind(newH, winH, loseH, draw, now, room.host_id),
    env.DB.prepare('UPDATE ratings SET rating = ?, games = games + 1, wins = wins + ?, losses = losses + ?, draws = draws + ?, updated_at = ? WHERE user_id = ?')
      .bind(newG, loseH, winH, draw, now, room.guest_id),
  ];
  await env.DB.batch(stmts);
  return getRoom(env, code);
}

async function refreshRoom(env, room, now) {
  if (!room) return null;
  let r = room;
  if (r.status === 'waiting' && now - r.created_at > ROOM_WAIT_TTL) {
    await dbRun(env, "UPDATE duel_rooms SET status = 'expired', updated_at = ? WHERE code = ? AND status = 'waiting'", now, r.code);
    return getRoom(env, r.code);
  }
  if (r.status === 'countdown' && r.starts_at && now >= r.starts_at) {
    await dbRun(env, "UPDATE duel_rooms SET status = 'active', updated_at = ? WHERE code = ? AND status = 'countdown'", now, r.code);
    r = await getRoom(env, r.code);
  }
  if (r.status === 'active') {
    let count = 0;
    try { count = JSON.parse(r.tasks).length; } catch (e) { count = 0; }
    if ((r.ends_at && now >= r.ends_at) || (r.host_played >= count && r.guest_played >= count)) {
      await finishRoom(env, r.code, now);
      return getRoom(env, r.code);
    }
  }
  return r;
}

function sanitizeQuestion(task, index, total) {
  return {
    index,
    number: index + 1,
    total,
    id: task.id,
    title: task.title,
    condition: task.condition,
    type: task.type,
    difficulty: task.difficulty,
    fields: (task.parts || []).map((p) => {
      const f = { label: p.label || 'Ответ', unit: p.unit || '' };
      if (p.choices) f.choices = p.choices;
      return f;
    }),
  };
}

async function buildRoomView(env, room, auth, now) {
  const tasks = JSON.parse(room.tasks || '[]');
  const count = tasks.length;
  const isHost = room.host_id === auth.user.id;
  const host = await getUserBrief(env, room.host_id);
  const guest = room.guest_id ? await getUserBrief(env, room.guest_id) : null;
  const me = isHost ? host : guest;
  const opp = isHost ? guest : host;
  const view = {
    code: room.code,
    status: room.status,
    settings: JSON.parse(room.settings || '{}'),
    count,
    serverNow: now,
    createdAt: room.created_at,
    startsAt: room.starts_at,
    endsAt: room.ends_at,
    isHost,
    player: {
      name: me ? me.name : '',
      username: me ? me.username : '',
      rating: me ? me.rating : 1000,
      score: isHost ? room.host_score : room.guest_score,
      played: isHost ? room.host_played : room.guest_played,
    },
    opponent: opp ? { name: opp.name, username: opp.username, rating: opp.rating, score: isHost ? room.guest_score : room.host_score, played: isHost ? room.guest_played : room.host_played } : null,
    question: null,
    result: null,
    rating: null,
    winnerId: room.winner_id || null,
  };
  if (room.status === 'active' && view.player.played < count && (!room.ends_at || now < room.ends_at)) {
    view.question = sanitizeQuestion(tasks[view.player.played], view.player.played, count);
  }
  if (room.status === 'finished') {
    const rh = room.result_host == null ? 0 : room.result_host;
    view.result = isHost ? rh : -rh;
    const before = isHost ? room.rating_host_before : room.rating_guest_before;
    const after = isHost ? room.rating_host_after : room.rating_guest_after;
    view.rating = { before, after, change: (after || 0) - (before || 0) };
    view.reason = room.ends_at && room.updated_at >= room.ends_at ? 'time' : 'done';
  }
  return view;
}

async function duelPost(request, env, auth, now) {
  const body = await readJson(request);
  const action = String(body.action || '');
  if (action === 'create') {
    const s = body.settings || {};
    const settings = {
      grade: [7, 8, 9, 10, 11].includes(Number(s.grade)) ? Number(s.grade) : 8,
      type: ['all', 'qualitative', 'quantitative'].includes(s.type) ? s.type : 'all',
      level: ['all', 'easy', 'medium', 'hard'].includes(s.level) ? s.level : 'all',
      minutes: [5, 10, 20, 30].includes(Number(s.minutes)) ? Number(s.minutes) : 10,
    };
    // старые комнаты подчищаем, чтобы база не росла
    if (Math.random() < 0.15) {
      await dbRun(env, 'DELETE FROM duel_answers WHERE code IN (SELECT code FROM duel_rooms WHERE created_at < ?)', now - 3 * 24 * 60 * 60 * 1000).catch(() => {});
      await dbRun(env, 'DELETE FROM duel_rooms WHERE created_at < ?', now - 3 * 24 * 60 * 60 * 1000).catch(() => {});
    }
    const tasks = await pickDuelTasks(env, settings);
    let code = '';
    for (let i = 0; i < 8; i++) {
      code = randomHex(5);
      const exists = await dbFirst(env, 'SELECT code FROM duel_rooms WHERE code = ?', code);
      if (!exists) break;
      code = '';
    }
    if (!code) throw new ApiError(500, 'Не удалось создать комнату, попробуй ещё раз');
    await dbRun(
      env,
      "INSERT INTO duel_rooms (code, host_id, settings, tasks, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'waiting', ?, ?)",
      code, auth.user.id, JSON.stringify(settings), JSON.stringify(tasks), now, now
    );
    const room = await getRoom(env, code);
    return json({ ok: true, room: await buildRoomView(env, room, auth, now), now });
  }

  const code = cleanStr(body.code, 16).toUpperCase();
  if (!code) throw new ApiError(400, 'Не указан код комнаты');
  let room = await getRoom(env, code);
  if (!room) throw new ApiError(404, 'Комната не найдена');

  if (action === 'join') {
    if (room.guest_id === auth.user.id) return json({ ok: true, room: await buildRoomView(env, await refreshRoom(env, room, now), auth, now), now });
    if (room.host_id === auth.user.id) throw new ApiError(409, 'Нельзя войти в свою же комнату — отправь код или ссылку другу');
    if (room.status !== 'waiting' || room.guest_id) throw new ApiError(409, 'Комната уже занята или завершена');
    const settings = JSON.parse(room.settings);
    const startsAt = now + COUNTDOWN_MS;
    const endsAt = startsAt + settings.minutes * 60 * 1000;
    const upd = await dbRun(
      env,
      "UPDATE duel_rooms SET guest_id = ?, status = 'countdown', starts_at = ?, ends_at = ?, updated_at = ? WHERE code = ? AND status = 'waiting' AND guest_id IS NULL",
      auth.user.id, startsAt, endsAt, now, code
    );
    if (!upd.meta || !upd.meta.changes) throw new ApiError(409, 'Комната уже занята');
    room = await getRoom(env, code);
    return json({ ok: true, room: await buildRoomView(env, room, auth, now), now });
  }

  if (action === 'cancel') {
    if (room.host_id !== auth.user.id) throw new ApiError(403, 'Закрыть комнату может только создатель');
    if (room.status !== 'waiting') throw new ApiError(409, 'Комнату уже нельзя закрыть');
    await dbRun(env, 'DELETE FROM duel_answers WHERE code = ?', code).catch(() => {});
    await dbRun(env, 'DELETE FROM duel_rooms WHERE code = ? AND status = ?', code, 'waiting');
    return json({ ok: true, now });
  }

  if (action === 'answer') {
    if (room.host_id !== auth.user.id && room.guest_id !== auth.user.id) throw new ApiError(403, 'Ты не участник этой дуэли');
    room = await refreshRoom(env, room, now);
    if (!room || room.status === 'expired') throw new ApiError(410, 'Комната закрыта');
    if (room.status === 'finished') return json({ ok: true, finished: true, room: await buildRoomView(env, room, auth, now), now });
    if (room.status !== 'active') throw new ApiError(409, 'Дуэль ещё не началась');
    if (room.ends_at && now >= room.ends_at) throw new ApiError(409, 'Время дуэли вышло');
    const tasks = JSON.parse(room.tasks || '[]');
    const isHost = room.host_id === auth.user.id;
    const played = isHost ? room.host_played : room.guest_played;
    const index = Number(body.index);
    if (!Number.isInteger(index) || index !== played) throw new ApiError(409, 'Ответ на эту задачу уже отправлен или номер не совпадает');
    if (played >= tasks.length) throw new ApiError(409, 'Все задачи уже пройдены');
    const values = Array.isArray(body.answers) ? body.answers.map((x) => String(x == null ? '' : x)) : [];
    const correct = checkDuelAnswers(tasks[played], values) ? 1 : 0;
    let insert;
    try {
      insert = await dbRun(env, 'INSERT INTO duel_answers (code, user_id, idx, answer, correct, created_at) VALUES (?, ?, ?, ?, ?, ?)', code, auth.user.id, index, JSON.stringify(values), correct, now);
    } catch (e) {
      throw new ApiError(409, 'Ответ на эту задачу уже отправлен');
    }
    if (isHost) {
      await dbRun(env, 'UPDATE duel_rooms SET host_score = host_score + ?, host_played = host_played + 1, host_last_correct_at = CASE WHEN ? = 1 THEN ? ELSE host_last_correct_at END, updated_at = ? WHERE code = ?', correct, correct, now, now, code);
    } else {
      await dbRun(env, 'UPDATE duel_rooms SET guest_score = guest_score + ?, guest_played = guest_played + 1, guest_last_correct_at = CASE WHEN ? = 1 THEN ? ELSE guest_last_correct_at END, updated_at = ? WHERE code = ?', correct, correct, now, now, code);
    }
    room = await refreshRoom(env, await getRoom(env, code), now);
    return json({ ok: true, correct: !!correct, answeredIndex: index, room: await buildRoomView(env, room, auth, now), now });
  }

  throw new ApiError(400, 'Неизвестное действие');
}

async function duelGet(request, env, auth, url, now) {
  const code = cleanStr(url.searchParams.get('room'), 16).toUpperCase();
  if (!code) throw new ApiError(400, 'Не указан код комнаты');
  let room = await getRoom(env, code);
  if (!room) throw new ApiError(404, 'Комната не найдена');
  if (room.host_id !== auth.user.id && room.guest_id !== auth.user.id) throw new ApiError(403, 'Ты не участник этой дуэли');
  room = await refreshRoom(env, room, now);
  return json({ ok: true, room: await buildRoomView(env, room, auth, now), now });
}

async function ratingGet(request, env, now) {
  const auth = await getAuth(request, env, now);
  const leaders = await dbAll(
    env,
    `SELECT u.username, u.name, r.rating, r.games, r.wins, r.losses, r.draws
       FROM ratings r JOIN users u ON u.id = r.user_id
      WHERE r.games > 0
      ORDER BY r.rating DESC, r.games DESC, u.username ASC
      LIMIT 100`
  );
  let meOut = null;
  if (auth) {
    const row = await ensureRating(env, auth.user.id, now);
    const higher = await dbFirst(
      env,
      `SELECT COUNT(*) AS c FROM ratings
        WHERE games > 0 AND (rating > ? OR (rating = ? AND games > ?) OR (rating = ? AND games = ? AND user_id < ?))`,
      row.rating, row.rating, row.games, row.rating, row.games, auth.user.id
    );
    const total = await dbFirst(env, 'SELECT COUNT(*) AS c FROM ratings WHERE games > 0');
    const rank = row.games > 0 ? Number(higher.c) + 1 : null;
    meOut = Object.assign({ username: auth.user.username, name: auth.user.name, rank, totalPlayers: Number(total.c) }, ratingObj(row));
  }
  return json({
    leaders: leaders.map((r) => ({ username: r.username, name: r.name || '', rating: Number(r.rating), games: Number(r.games), wins: Number(r.wins), losses: Number(r.losses), draws: Number(r.draws) })),
    me: meOut,
    now,
  });
}

/* ---------- маршрутизация ---------- */
async function route(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();
  const now = Date.now();

  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (path === '/api/health' || path === '/') {
    return json({ ok: true, service: 'fizium-api', now });
  }
  if (method === 'POST' && path === '/api/auth/register') return register(request, env, now);
  if (method === 'POST' && path === '/api/auth/login') return login(request, env, now);
  if (method === 'POST' && path === '/api/auth/logout') return logout(request, env, now);
  if (method === 'GET' && path === '/api/auth/me') return me(request, env, now);
  if (method === 'PATCH' && path === '/api/profile') return updateProfile(request, env, now);
  if (method === 'GET' && path === '/api/state') return getState(request, env, now);
  if (method === 'PUT' && path === '/api/state') return putState(request, env, now);
  if (path === '/api/duel/rating' && method === 'GET') return ratingGet(request, env, now);
  if (path === '/api/duel' && method === 'GET') {
    const auth = await requireAuth(request, env, now);
    return duelGet(request, env, auth, url, now);
  }
  if (path === '/api/duel' && method === 'POST') {
    const auth = await requireAuth(request, env, now);
    return duelPost(request, env, auth, now);
  }
  throw new ApiError(404, 'Не найдено');
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env);
    } catch (e) {
      if (e instanceof ApiError) return json({ error: e.message }, e.status);
      console.error('fizium-api error', e && e.stack ? e.stack : e);
      return json({ error: 'Внутренняя ошибка сервера. Попробуй ещё раз.' }, 500);
    }
  },
};
