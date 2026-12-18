/* ФИЗИУМ — главная страница */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h;
  const totalTopics = Object.values(D.curriculum).reduce((a, arr) => a + arr.length, 0);
  const totalTasks = D.practiceTopics.reduce((a, t) => a + t.count, 0);
  const totalLessons = Object.values(D.learning).reduce((a, tr) => a + tr.sections.reduce((b, s) => b + s.lessons.length, 0), 0);
  const totalLabs = FZ.labsList().length;
  const totalDevices = D.catalog.length;

  FZ.stats = { totalTopics, totalTasks, totalLessons, totalLabs, totalDevices, totalFormulas: D.formulas.length, totalTerms: D.glossary.length };

  FZ.views.home = function () {
    const l = FZ.state.learning;
    let learnDesc = 'Личный маршрут: 112 уроков с теорией, заданиями и контрольными. Темп и уровень — под себя, новый шаг открывается раз в 24 часа.';
    if (l.onboarded) {
      const steps = FZ.learningSteps ? FZ.learningSteps(l.grade) : [];
      const done = steps.filter((s) => l.completed[s.id]).length;
      learnDesc = `Твой маршрут: ${l.grade} класс · пройдено ${done} из ${steps.length} шагов. Новый шаг открывается раз в 24 часа.`;
    }
    const fav = FZ.favCount();
    const cards = [
      { n: '01', id: 'theory', tone: 'orange', icon: 'book', title: 'Теория', desc: '50 тем по 5 классам, 79 формул с выводом, 62 термина, 11 виртуальных лабораторий и разборы ОГЭ и ЕГЭ.', meta: '5 подразделов', cta: 'Открыть теорию', span: 'w7' },
      { n: '02', id: 'practice', tone: 'blue', icon: 'flask', title: 'Практика', desc: `Задачник на ${totalTasks.toLocaleString('ru-RU')} проверяемых задач, помощник по физике и наглядный прогресс.`, meta: '3 раздела', cta: 'К задачам', span: 'w5' },
      { n: '03', id: 'catalog', tone: 'lime', icon: 'atom', title: 'Каталог', desc: '50 реальных устройств — от гидропресса и подлодки «Мир» до токамака. У каждого рабочая инженерная модель.', meta: '50 моделей', cta: 'В каталог', span: 'w5' },
      { n: '04', id: 'learning', tone: 'paper', icon: 'route', title: 'Программа', desc: learnDesc, meta: l.onboarded ? 'маршрут активен' : 'с нуля до итоговой', cta: l.onboarded ? 'Продолжить программу' : 'Собрать маршрут', span: 'w7' },
      { n: '05', id: 'contest', tone: 'pink', icon: 'trophy', title: 'Соревнования', desc: 'Онлайн-дуэли с реальными соперниками и общий рейтинг Эло, соло на время и тренировка с ботом. Класс, сложность и время — на выбор.', meta: 'онлайн-дуэли', cta: 'Принять вызов', span: 'w7' },
      { n: '06', id: 'favorites', tone: 'soft', icon: 'star', title: 'Избранное', desc: fav ? `Сохранено ${fav} ${FZ.plural(fav, 'объект', 'объекта', 'объектов')}: темы, формулы, термины, устройства и задачи всегда под рукой.` : 'Складывай сюда темы, формулы, термины, устройства и трудные задачи — всё, к чему хочется вернуться.', meta: fav ? `${fav} в коллекции` : 'пока пусто', cta: 'Открыть избранное', span: 'w5' },
    ];
    return `<div class="page-enter home-view">
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow">Интерактивный практикум · 7–11 классы</div>
          <h1 class="hero-title">Физика, которую <span class="hero-mark">можно потрогать</span></h1>
          <p class="hero-lead">Не конспект и не сборник сухих правил. Крути ползунки, запускай опыты, разбирай реальные устройства и решай задачи, которые проверяются сразу.</p>
          <div class="hero-cta">
            <a class="btn btn-lg btn-primary" data-link href="?section=theory">${FZ.icon('book', 19)}<span>Начать с теории</span></a>
            <a class="btn btn-lg btn-ghost" data-link href="?section=catalog">${FZ.icon('atom', 19)}<span>Открыть каталог</span></a>
          </div>
          <div class="hero-note mono">${FZ.icon('zap', 14)} гостевой режим · аккаунт и синхронизация · онлайн-дуэли</div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="hero-card">
            <svg viewBox="0 0 500 420" class="hero-svg" role="presentation">
              <defs>
                <pattern id="hgrid" width="25" height="25" patternUnits="userSpaceOnUse">
                  <path d="M25 0H0V25" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width="1"/>
                </pattern>
              </defs>
              <rect x="0" y="0" width="500" height="420" fill="url(#hgrid)"/>
              <path d="M28 352H472" stroke="currentColor" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>
              <g class="hero-gantry" opacity=".8">
                <path d="M60 352V300M92 352V322M368 352V298M398 352V320" stroke="currentColor" stroke-width="2"/>
              </g>
              <g class="hero-trajectory">
                <path d="M46 338 Q 250 -10 448 330" fill="none" stroke="#2d4bff" stroke-width="2.5" stroke-dasharray="7 8" stroke-linecap="round"/>
                <circle cx="250" cy="156" r="8" fill="#d8f24f" stroke="#17181c" stroke-width="2.5"/>
              </g>
              <g transform="rotate(0 250 212)"><g class="orbit orbit-1"><ellipse cx="250" cy="212" rx="178" ry="64" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="428" cy="212" r="8" fill="#d8f24f" stroke="#17181c" stroke-width="2.4"/></g></g>
              <g transform="rotate(60 250 212)"><g class="orbit orbit-2"><ellipse cx="250" cy="212" rx="178" ry="64" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="428" cy="212" r="7" fill="#2d4bff" stroke="#17181c" stroke-width="2.4"/></g></g>
              <g transform="rotate(120 250 212)"><g class="orbit orbit-3"><ellipse cx="250" cy="212" rx="178" ry="64" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="72" cy="212" r="6" fill="#ff5a2a" stroke="#17181c" stroke-width="2.4"/></g></g>
              <g transform="translate(250 212)">
                <circle r="62" fill="#ff5a2a" stroke="#17181c" stroke-width="3.5"/>
                <circle r="50" fill="none" stroke="#17181c" stroke-opacity=".22" stroke-width="2" stroke-dasharray="4 7"/>
                <text x="0" y="14" text-anchor="middle" font-family="Unbounded, sans-serif" font-weight="800" font-size="42" fill="#17181c">Ф</text>
              </g>
              <g font-family="JetBrains Mono, monospace" font-weight="600" fill="currentColor">
                <text x="38" y="44" font-size="13">F = ma</text>
                <text x="410" y="392" font-size="13">E = mc²</text>
              </g>
              <g stroke="#ff5a2a" stroke-width="2.5" stroke-linecap="round" fill="none">
                <path d="M66 252l38-20"/><path d="M70 242l4 10 10 4"/>
              </g>
              <text x="58" y="234" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#2d4bff">v →</text>
            </svg>
          </div>
          <div class="hero-chip chip-1 mono">v = v₀ + at</div>
          <div class="hero-chip chip-2 mono">50 моделей</div>
          <div class="hero-sticker"><b>7–11</b><span>классы</span></div>
          <div class="hero-spark s1">${FZ.icon('sparkles', 22)}</div>
          <div class="hero-spark s2">${FZ.icon('zap', 20)}</div>
        </div>
      </section>

      <section class="stats-strip" aria-label="Коротко о проекте">
        <div class="stat-cell"><b>${totalTopics}</b><span>тем теории</span></div>
        <div class="stat-cell"><b>${totalLabs}</b><span>виртуальных лабораторий</span></div>
        <div class="stat-cell"><b>${totalDevices}</b><span>инженерных моделей</span></div>
        <div class="stat-cell"><b>${totalTasks.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')}</b><span>задач с проверкой</span></div>
        <div class="stat-cell"><b>${totalLessons}</b><span>уроков программы</span></div>
      </section>

      <section class="home-menu" aria-labelledby="menu-title">
        <div class="between menu-head">
          <div>
            <div class="eyebrow">Главное меню</div>
            <h2 class="sec-title" id="menu-title">Куда отправимся?</h2>
          </div>
          <div class="mono small muted">06 разделов · один учебник</div>
        </div>
        <div class="menu-grid">
          ${cards.map((c) => `<a class="menu-card tone-${c.tone} ${c.span}" data-link href="?section=${c.id}">
            <div class="menu-card-top">
              <span class="menu-num mono">${c.n}</span>
              <span class="menu-ico">${FZ.icon(c.icon, 26)}</span>
            </div>
            <div class="menu-card-body">
              <h3>${h(c.title)}</h3>
              <p>${h(c.desc)}</p>
            </div>
            <div class="menu-card-foot">
              <span class="menu-meta mono">${h(c.meta)}</span>
              <span class="menu-go"><span>${h(c.cta)}</span>${FZ.icon('arrow-right', 18)}</span>
            </div>
          </a>`).join('')}
        </div>
      </section>
    </div>`;
  };
})();
