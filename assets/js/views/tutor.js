/* ФИЗИУМ — «Помощник по физике»: офлайн-справочник с разборами тем, формул, задач и опытов */
(function () {
  'use strict';
  const FZ = window.FZ, D = FZ.data, h = FZ.h, icon = FZ.icon;
  const GRADES = [7, 8, 9, 10, 11];

  const WELCOME = `<p><b>Привет! Я помощник ФИЗИУМ для 7–11 классов.</b></p><p>Я работаю офлайн: отвечаю по справочнику сайта — 50 темам, 79 формулам, 62 терминам, разборам задач и опытам. Выбери готовый вопрос слева или напиши свой: например, «почему лёд легче воды» или «объясни закон Ома».</p>`;

  FZ.Tutor = {};

  /* ---------- маленькие конструкторы ответов ---------- */
  const fm = (t) => `<pre class="formula-block chat-formula">${h(t)}</pre>`;
  const p = (t) => `<p>${FZ.nl(t)}</p>`;
  const tip = (t) => `<div class="callout callout-tip chat-callout">${icon('lightbulb', 17)}<div><b>Лайфхак.</b> ${FZ.nl(t)}</div></div>`;
  const link = (params, label) => `<a class="btn btn-sm btn-ghost chat-link" data-link href="${FZ.attr(FZ.qs(params))}">${icon('arrow-up-right', 14)}<span>${h(label)}</span></a>`;
  const block = (title, body) => `<div class="chat-block"><div class="chat-block-title mono">${FZ.h(title)}</div>${body}</div>`;

  function topicLinks(cur, inter) {
    const out = [];
    if (cur) out.push(link({ section: 'theory', grade: cur.grade, topic: cur.id, part: 'overview' }, 'Открыть тему'));
    if (cur && cur.labId) out.push(link({ section: 'theory', grade: cur.grade, topic: cur.id, part: 'lab' }, 'Открыть лабораторию'));
    const pt = FZ.practiceTopicForCurriculum(cur);
    if (pt) out.push(link({ section: 'practice', tab: 'tasks', grade: pt.grade, topic: pt.id }, 'Решать задачи'));
    const dev = (D.catalog || []).find((d) => cur && (d.topics || []).includes(cur.id));
    if (dev) out.push(link({ section: 'catalog', topic: dev.id, part: 'model' }, 'Модель: ' + dev.title.slice(0, 28) + (dev.title.length > 28 ? '…' : '')));
    return out.length ? `<div class="chat-links">${out.join('')}</div>` : '';
  }

  FZ.Tutor.ansTopic = function (cur) {
    const inter = FZ.interactiveForCurriculum(cur);
    let html = `<p>Разберём тему <b>«${h(cur.name)}»</b> (${cur.grade} класс).</p>`;
    html += block('Коротко о главном', p(cur.summary));
    if (cur.keyFormula) html += block('Ключевая формула', fm(cur.keyFormula));
    const laws = cur.laws || [];
    if (laws.length) {
      html += block('Законы и смысл', laws.slice(0, 2).map((l) => `<div class="chat-law"><b>${h(l.name)}</b>${p(l.statement)}${l.formula ? fm(l.formula) : ''}<p class="small muted"><b>Смысл:</b> ${FZ.nl(l.physicalMeaning)}</p></div>`).join(''));
    }
    if (cur.detailedTheory) html += block('Подробнее', p(cur.detailedTheory));
    if (cur.lifehack) html += tip(cur.lifehack);
    html += topicLinks(cur, inter);
    return html;
  };

  FZ.Tutor.ansTerm = function (t) {
    let html = `<p><b>${h(t.term)}</b> — термин из курса ${t.grade} класса (${h(t.category)}).</p>`;
    html += block('Определение', p(t.shortDefinition));
    html += block('Как понять глубже', p(t.fullExplanation) + (t.realWorldExample ? `<div class="callout callout-info chat-callout">${icon('compass', 17)}<div><b>Пример из жизни.</b> ${FZ.nl(t.realWorldExample)}</div></div>` : ''));
    if (t.relatedInteractiveId) {
      const inter = FZ.findInteractive(t.relatedInteractiveId);
      let cur = null;
      GRADES.forEach((g) => { if (!cur) cur = (D.curriculum[g] || []).find((c) => c.interactiveTopicId === t.relatedInteractiveId) || null; });
      if (cur) html += topicLinks(cur, inter);
    }
    return html;
  };

  FZ.Tutor.ansFormula = function (f) {
    let html = `<p>Формула <b>«${h(f.name)}»</b> — ${f.grade} класс, ${h(f.topic || '')}.</p>`;
    html += fm(f.formula);
    if ((f.variables || []).length) html += block('Что означают величины', `<table class="vars-table"><tbody>${f.variables.map((v) => `<tr><td>${h(v.symbol)}</td><td>${h(v.name)}${v.unit ? `, <span class="mono">${h(v.unit)}</span>` : ''}</td></tr>`).join('')}</tbody></table>`);
    if (f.conditions) html += block('Когда применима', p(f.conditions));
    if (f.realWorldAngle) html += block('Где встречается', p(f.realWorldAngle));
    if (f.lifehack) html += tip(f.lifehack);
    html += `<div class="chat-links">${link({ section: 'theory', tab: 'formulas', grade: f.grade, q: f.name.split(' ')[0] }, 'Открыть в справочнике формул')}${link({ section: 'practice', tab: 'tutor', askFormula: f.id }, 'Показать ещё раз')}</div>`;
    return html;
  };

  FZ.Tutor.ansTask = function (task, meta) {
    const parts = FZ.partsForTask(task);
    let html = `<p>Разбираем задачу <b>«${h(task.title)}»</b> из темы «${h(meta.title)}».</p>`;
    html += block('Условие', `<p class="small">${FZ.nl(task.condition)}</p>`);
    const start = task.type === 'quantitative'
      ? 'Выпиши, что дано, и переведи все величины в СИ. Обозначь искомую величину и вспомни формулу темы: ' + meta.formula + '. Подставляй числа только после того, как получишь рабочую формулу в общем виде.'
      : 'Определи, что в описанной ситуации меняется, а что остаётся неизменным. Найди физический закон, который связывает эти величины, и сформулируй вывод одним предложением.';
    html += block('С чего начать', p(start));
    if (task.hint) html += `<div class="callout callout-info chat-callout">${icon('lightbulb', 17)}<div><b>Подсказка к задаче.</b> ${FZ.nl(task.hint)}</div></div>`;
    html += block('Полное решение', p(task.solution || ''));
    const ans = parts.map((x) => (x.answers || [])[0]).filter(Boolean);
    if (ans.length) html += `<div class="callout callout-ok chat-callout">${icon('checkCircle', 18)}<div><b>Ответ:</b> ${h(ans.join('; '))}</div></div>`;
    html += `<div class="chat-links">${link({ section: 'practice', tab: 'tasks', grade: meta.grade, topic: meta.id, task: task.id }, 'Открыть задачу')}${link({ section: 'practice', tab: 'tasks', grade: meta.grade, topic: meta.id }, 'Похожие задачи')}</div>`;
    return html;
  };

  FZ.Tutor.ansFormulaById = function (id) { const f = FZ.findFormula(id); return f ? FZ.Tutor.ansFormula(f) : FZ.Tutor.ansFallback(''); };

  FZ.Tutor.ansExam = function (e) {
    let html = `<p>Разбор задачи <b>${h(e.examType)}</b> (${e.grade} класс): «${h(e.title)}».</p>`;
    html += block('Условие', p(e.condition));
    html += block('Что дано и что найти', `<p><b>Дано:</b> ${(e.given || []).map((g) => `${h(g.param)} = ${h(g.value)}`).join('; ')}.</p><p><b>Найти:</b> ${(e.toFind || []).map((g) => h(g.param) + ' — ' + h(g.description || '')).join('; ')}.</p>`);
    if (e.lawsJustification && e.lawsJustification.length) html += block('С чего начать: обоснование', `<ol class="crit-list">${e.lawsJustification.map((x) => `<li>${FZ.nl(x)}</li>`).join('')}</ol>`);
    if (e.solutionSteps && e.solutionSteps.length) html += block('Ход решения', e.solutionSteps.map((st) => `<div class="chat-law"><b>Шаг ${st.stepNumber}. ${h(st.title)}</b>${p(st.explanation)}${st.formula ? fm(st.formula) : ''}</div>`).join(''));
    if (e.calculation) html += block('Расчёт', fm(e.calculation));
    if (e.answer) html += `<div class="callout callout-ok chat-callout">${icon('checkCircle', 18)}<div><b>Ответ:</b> ${h(e.answer)}</div></div>`;
    html += `<div class="chat-links">${link({ section: 'theory', tab: 'exams', exam: e.examType, examId: e.id }, 'Открыть полный разбор')}${link({ section: 'theory', tab: 'topics', grade: e.grade }, `Темы ${e.grade} класса`)}</div>`;
    return html;
  };

  FZ.Tutor.ansDevice = function (dev, vals) {
    const m = dev.model;
    const v = (vals && vals.length === m.parameters.length && vals.every((x) => Number.isFinite(Number(x)))) ? vals.map(Number) : m.parameters.map((p) => p.value);
    const res = FZModel.calc(m, v);
    let html = `<p><b>${h(dev.title)}</b> — ${dev.grade} класс, тема «${h(dev.theme)}».</p>`;
    html += block('Как устроено', p(dev.essence) + (dev.parts && dev.parts.length ? `<ul class="crit-list">${dev.parts.map((x) => `<li><b>${h(x.name)}.</b> ${FZ.nl(x.description)}</li>`).join('')}</ul>` : ''));
    html += block('Расчёт по твоим настройкам', `<p class="small muted">${m.parameters.map((pp, i) => `${h(pp.label)} = <b>${FZ.fmtNum(v[i], 3)} ${h(pp.unit || '')}</b>`).join(' · ')}</p>${fm(res.formula || m.formula || '')}<table class="vars-table"><tbody>${res.readings.map((r) => `<tr><td>${h(r.label)}</td><td><b>${FZ.fmtNum(r.value, 3)} ${h(r.unit || '')}</b></td></tr>`).join('')}</tbody></table><p>${FZ.nl(res.explanation || '')}</p><div class="callout ${res.meets ? 'callout-ok' : 'callout-warn'} chat-callout">${icon(res.meets ? 'checkCircle' : 'alert', 17)}<div><b>${res.meets ? 'Условие опыта выполнено.' : 'Условие опыта пока не выполнено.'}</b> ${FZ.nl(m.condition || '')}</div></div>`);
    if (dev.gradeLaws && dev.gradeLaws.length) html += block('Какие законы работают', `<ul class="crit-list">${dev.gradeLaws.map((l) => `<li><b>${h(l.name)}.</b> ${FZ.nl(l.connection)}</li>`).join('')}</ul>`);
    html += `<div class="chat-links">${link({ section: 'catalog', topic: dev.id, part: 'model' }, 'Открыть модель')}${link({ section: 'catalog', topic: dev.id, part: 'task' }, 'Решить инженерную задачу')}</div>`;
    return html;
  };

  FZ.Tutor.ansLab = function (labId) {
    const meta = FZ.labsList().find((x) => x.labId === labId);
    if (!meta) return FZ.Tutor.ansFallback('');
    const inter = meta.inter;
    const sit = (inter.problemSituations || [])[0];
    let html = `<p>Опыт <b>«${h(inter.title)}»</b> (${inter.grade} класс).</p>`;
    html += block('Что проверяем', p(inter.description) + fm(inter.formula));
    if (sit) html += block('Связь с жизнью: ' + sit.title, p(sit.situation) + `<div class="callout callout-question chat-callout">${icon('target', 17)}<div><b>Вопрос.</b> ${FZ.nl(sit.question)}</div></div><details class="fold mt-1"><summary>Показать объяснение</summary><div class="fold-body">${p(sit.explanation)}</div></details>`);
    html += block('Как работать с моделью', p('Меняй по одному ползунку за раз и наблюдай, какие показания растут, а какие падают. Сравни новое значение с исходным и объясни изменение через формулу.'));
    html += `<div class="chat-links">${link({ section: 'theory', grade: meta.grade, topic: meta.cur ? meta.cur.id : inter.id, part: 'lab' }, 'Открыть лабораторию')}</div>`;
    return html;
  };

  FZ.Tutor.ansSituation = function (sit, inter) {
    let html = `<p><b>${h(sit.title)}</b> — ситуация из темы «${h(inter.title)}» (${inter.grade} класс).</p>`;
    html += block('Ситуация', p(sit.situation));
    html += `<div class="callout callout-question chat-callout">${icon('target', 17)}<div><b>Вопрос.</b> ${FZ.nl(sit.question)}</div></div>`;
    html += block('Объяснение', p(sit.explanation) + (sit.lifehack ? tip(sit.lifehack) : ''));
    let cur = null;
    GRADES.forEach((g) => { if (!cur) cur = (D.curriculum[g] || []).find((c) => c.interactiveTopicId === inter.id) || null; });
    if (cur) html += topicLinks(cur, inter);
    return html;
  };

  FZ.Tutor.ansLifehack = function (cur) {
    let html = `<p>Лайфхак из темы <b>«${h(cur.name)}»</b> (${cur.grade} класс).</p>`;
    html += tip(cur.lifehack);
    html += block('Почему это работает', p(cur.summary) + (cur.keyFormula ? fm(cur.keyFormula) : ''));
    html += topicLinks(cur, null);
    return html;
  };

  FZ.Tutor.ansFallback = function (q) {
    const suggestions = [
      { cur: FZ.findCurriculum('c7-archimedes'), label: 'Закон Архимеда и плавание тел' },
      { cur: FZ.findCurriculum('c8-ohm-law'), label: 'Закон Ома для участка цепи' },
      { cur: FZ.findCurriculum('c9-dynamics'), label: 'Законы Ньютона' },
    ].filter((x) => x.cur);
    return `<p>Я не нашёл точного совпадения в офлайн-справочнике${q ? ` по запросу «${h(q.slice(0, 80))}»` : ''}. Я не нейросеть и отвечаю только по материалам сайта, поэтому лучше выбери готовый вопрос слева или открой тему.</p><p>Возможно, тебе подойдут:</p><div class="chat-links">${suggestions.map((s) => link({ section: 'theory', grade: s.cur.grade, topic: s.cur.id, part: 'overview' }, s.label)).join('')}</div>`;
  };

  /* ---------- готовые развёрнутые ответы на 6 классических вопросов ---------- */
  const CURATED = {
    'archimedes-ship': () => {
      const cur = FZ.findCurriculum('c7-archimedes');
      return `<p>Короткий ответ: <b>плавает не сталь, а вся конструкция целиком</b> — оболочка корпуса плюс огромный объём воздуха внутри. У болта воздуха внутри нет.</p>
        ${block('Средняя плотность решает всё', p('Средняя плотность тела — это масса, делённая на полный объём: ρ_ср = m / V. У танкера водоизмещением 200 000 т масса распределена по корпусу длиной в сотни метров. Средняя плотность получается около 150–250 кг/м³ — намного меньше плотности воды 1000 кг/м³. У сплошного стального болта ρ = 7800 кг/м³ > 1000 кг/м³, поэтому он тонет.') + fm('F_A = ρ_ж · g · V_погр\nусловие плавания:  F_A = m · g  ⟹  V_погр = m / ρ_ж'))}
        ${block('Почему гигант не тонет', p('Сила Архимеда равна весу воды в объёме погружённой части. Чем больше объём вытесненной воды, тем больше выталкивающая сила. Танкер погружается ровно настолько, чтобы F_A сравнялась с силой тяжести. Когда в порту его разгружают, масса падает — судно всплывает, осадка уменьшается. В солёной воде ρ_ж больше, поэтому нужен меньший погружённый объём: осадка тоже меньше.') + fm('F_A = ρ_ж · g · V_погр    F_тяж = m · g'))}
        ${tip('Хочешь проверить сама или сам? Возьми мандарин с кожурой — он плавает, потому что кожура с порами увеличивает объём и снижает среднюю плотность. Сними кожуру — и он утонет. Тот же принцип, что у подводной лодки с балластными цистернами.')}
        ${cur ? topicLinks(cur, null) : ''}`;
    },
    'braking': () => {
      const cur = FZ.findCurriculum('c9-dynamics') || FZ.findCurriculum('c7-forces');
      return `<p>Тормозной путь определяется тем, какую работу совершит сила трения, чтобы погасить кинетическую энергию автомобиля.</p>
        ${block('Вывод формулы', p('Кинетическая энергия: E_k = m·v²/2. При торможении юзом сила трения скольжения F_тр = μ·m·g совершает работу A = F_тр·s. Приравниваем A = E_k:') + fm('μ · m · g · s = m · v² / 2  ⟹  s = v² / (2 · μ · g)'))}
        ${block('Почему скорость в 2 раза — путь в 4 раза', p('В формуле скорость стоит в квадрате. При v = 60 км/ч (16,7 м/с) и μ = 0,7 на сухом асфальте: s = 16,7² / (2·0,7·9,8) ≈ 20 м. При 120 км/ч числитель вырастает в 4 раза — около 81 м. Масса машины сократилась и на путь не влияет, а вот состояние шин и дороги — влияет: на льду μ ≈ 0,1–0,2, и путь растёт в 3–7 раз.') + fm('v₂ = 2·v₁  ⟹  s₂ = (2v₁)² / (2μg) = 4 · s₁'))}
        ${tip('Зимой держи дистанцию в 3–4 раза больше летней и тормози прерывисто, не блокируя колёса. Если шины «лысые», коэффициент трения падает — формула сразу напоминает, на сколько вырастет путь.')}
        ${cur ? topicLinks(cur, null) : ''}`;
    },
    'magnus': () => {
      const cur = FZ.findCurriculum('c10-mechanics-ballistics') || FZ.findCurriculum('c7-pressure');
      return `<p>«Сухой лист» — это эффект Магнуса: вращающийся мяч увлекает за собой воздух и сам создаёт себе поперечную силу.</p>
        ${block('Закон Бернулли', p('Вдоль линии тока сумма давления и динамического напора постоянна:') + fm('p + ρ·v² / 2 = const') + p('Если скорость потока с одной стороны мяча больше, давление там меньше. Разность давлений и даёт боковую силу.') + fm('F_M ~ ρ · v · ω · r³'))}
        ${block('Откуда берётся вращение', p('При ударе «щёчкой» или внешней стороной стопы мяч получает вращение вокруг почти вертикальной оси. Слой воздуха рядом с поверхностью увлекается вращением: с одной стороны он движется навстречу набегающему потоку (скорость складывается), с другой — по ходу (скорость вычитается). Возникает поперечная сила Магнуса, и траектория изгибается. Направление зависит от того, как закручен мяч.') )}
        ${tip('На тренировке сначала учись стабильно попадать по центру, а уже потом добавляй вращение. И помни: чем быстрее мяч и сильнее закрутка, тем круче дуга — но тем сложнее предсказать концовку.')}
        ${cur ? topicLinks(cur, null) : ''}`;
    },
    'short-circuit': () => {
      const cur = FZ.findCurriculum('c8-ohm-law') || FZ.findCurriculum('c8-power-heat');
      return `<p>Короткое замыкание — это путь для тока с почти нулевым сопротивлением. Дальше всё решает закон Ома и квадрат тока в законе Джоуля–Ленца.</p>
        ${block('Почему ток резко растёт', p('Напряжение в розетке 220 В, сопротивление исправной нагрузки — десятки или сотни Ом. При замыкании сопротивление участка R падает почти до нуля (доли Ома), а ток I = U / R вырастает до сотен и тысяч ампер:') + fm('I = U / R   (R → 0  ⟹  I резко растёт)') + p('Проводка рассчитана на 16–25 А. Ток в тысячи ампер мгновенно разогревает провод и контакты по закону Джоуля–Ленца:') + fm('Q = I² · R · t   (при I ×10 теплота растёт в 100 раз)'))}
        ${block('Кто нас спасает', p('Автоматический выключатель имеет тепловой расцепитель (биметаллическая пластина изгибается от нагрева) и электромагнитный (срабатывает за миллисекунды при больших токах). УЗО (устройство защитного отключения) сравнивает токи в фазном и нулевом проводах: если часть тока утекает через человека или неисправный прибор, УЗО отключает сеть за доли секунды при утечке 10–30 мА.') )}
        ${tip('Мощность прибора = ток × напряжение: 16 А × 220 В ≈ 3,5 кВт на одну линию. Не включай обогреватель, чайник и электроплиту в один удлинитель. И никогда не вставляй в розетку самодельные «жучки» вместо пробок.')}
        ${cur ? topicLinks(cur, null) : ''}`;
    },
    'rocket': () => {
      const cur = FZ.findCurriculum('c9-momentum') || FZ.findCurriculum('c9-jet-propulsion');
      return `<p>Ракете не нужно отталкиваться от воздуха или земли: она отталкивается от собственного выхлопа, а работает здесь закон сохранения импульса.</p>
        ${block('Закон сохранения импульса', p('Импульс тела p = m·v — векторная величина. В замкнутой системе суммарный импульс сохраняется. Газ массой m_г выбрасывается назад со скоростью v_г, поэтому ракета массой m_р получает вперёд такой же по модулю импульс:') + fm('m_р · v_р = m_г · v_г  ⟹  v_р = m_г · v_г / m_р') + p('В открытом космосе нет воздуха, но топливо и окислитель находятся внутри самой ракеты. Горячие газы вылетают назад с огромной скоростью (2–4 км/с), а ракета получает противоположный импульс.') )}
        ${block('Формула Циолковского и вторая космическая', p('По мере сгорания топлива масса ракеты уменьшается, поэтому скорость растёт по логарифмическому закону:') + fm('v = u · ln(m₀ / m)\nвторая космическая скорость ≈ 11,2 км/с') + p('Именно 11,2 км/с — минимальная скорость у поверхности Земли, чтобы навсегда преодолеть её притяжение и уйти в межпланетное пространство.') )}
        ${tip('Надуй воздушный шарик и отпусти его, не завязывая: воздух выходит назад — шарик летит вперёд. Это та же реактивная тяга, только вместо сопла — горлышко шарика.')}
        ${cur ? topicLinks(cur, null) : ''}`;
    },
    'thermos': () => {
      const cur = FZ.findCurriculum('c8-heat-transfer') || FZ.findCurriculum('c8-heat-capacity');
      return `<p>Термос не «производит холод» и не «создаёт тепло» — он мешает трём видам теплопередачи сразу: теплопроводности, конвекции и излучению.</p>
        ${block('Три вида теплопередачи и три барьера', `<ul class="crit-list"><li><b>Теплопроводность</b> — перенос энергии при столкновениях молекул без переноса вещества. Двойные стенки колбы и <b>вакуум</b> между ними почти полностью исключают этот путь.</li><li><b>Конвекция</b> — перенос энергии потоками тёплого воздуха или жидкости. В вакууме потоку нечему образовываться, а узкое горлышко и пробка мешают циркуляции у открытой поверхности.</li><li><b>Излучение</b> — электромагнитные волны, которые возможны и в вакууме. <b>Зеркальное покрытие</b> стенок отражает инфракрасное излучение обратно к чаю.</li></ul>`)}
        ${block('Физика количества теплоты', p('Чтобы понять, сколько энергии уйдёт, используют формулу:') + fm('Q = c · m · Δt') + p('Для 1 л воды c ≈ 4200 Дж/(кг·°C), m = 1 кг. Остывание на 20 °C отдаёт 84 кДж. Хороший термос теряет за сутки единицы процентов этой энергии, поэтому чай остаётся горячим.') )}
        ${tip('Перед тем как налить чай, ополосни термос кипятком на 30 секунд — стекло или металл прогреются, и первые потери тепла пойдут не на нагрев стенок. И закрывай пробку плотнее: через открытое горлышко уходит больше всего тепла.')}
        ${cur ? topicLinks(cur, null) : ''}`;
    }
  };

  /* ---------- свободный вопрос: поиск по справочнику ---------- */
  const STOP = new Set(['какой', 'какая', 'какое', 'какие', 'почему', 'объясни', 'расскажи', 'физика', 'физике', 'меняется', 'происходит', 'можно', 'нужно', 'этот', 'этом', 'если', 'когда', 'будет', 'через', 'между', 'связи', 'связаны', 'работает', 'работают', 'покажи', 'выдели', 'формулы', 'формулу', 'жизни', 'примере', 'пример', 'тела', 'тело', 'вещества', 'более', 'менее', 'очень', 'такое', 'также', 'закон']);
  const CONCEPTS = [
    [/л[её]д|льд|айсберг|снег|иней/, ['плаван', 'плотност', 'архимед', 'жидкост']],
    [/тонет|утонет|тонут|всплыв|плава|плавает/, ['плаван', 'архимед', 'плотност']],
    [/корабл|судн|танкер|лодк|подлодк|батискаф/, ['архимед', 'плаван', 'плотност', 'давлен']],
    [/тормоз|трени[ея]|скольж|дистанц/, ['трени', 'скольж', 'ньютон', 'инерц']],
    [/ток|напряж|сопротив|резистор|цеп[ьи]|провод|лампочк|амперметр/, ['ом', 'сопротив', 'электр', 'цеп']],
    [/линз|фокус|прелом|отраж|оптик|зеркал|призм|мираж/, ['оптик', 'линз', 'прелом', 'отраж', 'свет']],
    [/маятник|колебан|период|частот|резонанс/, ['колебан', 'маятник', 'частот', 'период']],
    [/волн|звук|эхо|интерфер|дифрак|громк/, ['волн', 'звук', 'интерфер', 'дифрак']],
    [/газ|объ[её]м|баллон|поршень|давлен/, ['газ', 'давлен', 'объем', 'поршень']],
    [/тепл|нагрев|охлажд|термос|кипит|плавл|теплоемк/, ['тепл', 'внутрен', 'количество теплоты', 'теплоемк']],
    [/заряд|кулон|конденсатор|электриз|молни/, ['заряд', 'кулон', 'конденсатор']],
    [/магнит|индукц|фараде|лоренц|ампер|генератор|трансформатор/, ['магнит', 'индукц', 'фараде', 'лоренц']],
    [/атом|ядр|радиоактив|распад|изотоп|нейтрон/, ['радиоактив', 'распад', 'атом', 'ядр']],
    [/фотон|фотоэффект|квант|лазер|свет/, ['фотоэффект', 'фотон', 'квант', 'свет']],
    [/космос|планет|спутник|орбит|вселенн|звезд|галактик/, ['вселенн', 'гравитац', 'космическ', 'планет']],
    [/самолет|самолёт|крыл|подъемн|подъёмн|аэроплан/, ['крыл', 'подъемн', 'давлен', 'самолет']],
    [/ракет|импульс|отдач|столкновен/, ['импульс', 'реактивн', 'ракет']],
    [/работ|мощност|энерги|кпд|механизм|рычаг|блок/, ['работ', 'мощност', 'энерги', 'рычаг']]
  ];
  function stems(text) {
    const low = String(text || '').toLowerCase().replace(/ё/g, 'е');
    const toks = (low.match(/[а-яa-z0-9]{3,}/g) || []).filter((w) => !STOP.has(w));
    const out = [];
    toks.forEach((w) => {
      out.push(w.length >= 7 ? w.slice(0, 5) : w.slice(0, Math.min(4, w.length)));
      if (w.length > 4) out.push(w);
    });
    CONCEPTS.forEach(([re, add]) => { if (re.test(low)) add.forEach((x) => out.push(x)); });
    return Array.from(new Set(out.map((x) => x.replace(/ё/g, 'е'))));
  }
  FZ.Tutor.answer = function (text, opts = {}) {
    const low = String(text || '').toLowerCase().replace(/ё/g, 'е');
    if (/архимед/.test(low) && /(корабл|суда|танкер|плав|тонет|болт)/.test(low)) return CURATED['archimedes-ship']();
    if (/(тормоз|трени|скольжени)/.test(low) && /(автомоб|путь|скорост|зимн|колес|дорог)/.test(low)) return CURATED['braking']();
    if (/(магнус|закрут|сухой лист|бернулли)/.test(low)) return CURATED['magnus']();
    if (/(коротк\w* замыкан|замыкан|автомат|узо|проводк.*гор|проводк.*загор)/.test(low)) return CURATED['short-circuit']();
    if (/(ракет|реактивн|циолковск|космическ\w* скорост|импульс)/.test(low) && /(ракет|циолковск|космическ|реактивн)/.test(low)) return CURATED['rocket']();
    if (/термос/.test(low)) return CURATED['thermos']();
    if (/л[её]д|льд|айсберг/.test(low) && /(вод|тонет|плав|легче|плотн)/.test(low)) {
      const cur = FZ.findCurriculum('c7-floating');
      return `<p><b>Короткий ответ:</b> лёд легче воды, потому что его плотность меньше: около <b>900 кг/м³</b> против <b>1000 кг/м³</b> у жидкой воды. При замерзании молекулы воды выстраиваются в кристаллическую решётку с полостями, и объём увеличивается примерно на 9%.</p><p>Поэтому при одинаковой массе лёд занимает больший объём, а его средняя плотность меньше плотности воды. По условию плавания тел (ρ_тела < ρ_жидкости) лёд всплывает и погружается примерно на 90% объема — именно поэтому над поверхностью видна лишь десятая часть айсберга.</p>${cur ? FZ.Tutor.ansTopic(cur) : ''}`;
    }
    const st = stems(text);
    if (!st.length) return FZ.Tutor.ansFallback(text);
    const prefGrade = opts.grade && opts.grade !== 'all' ? Number(opts.grade) : null;
    let best = null;
    GRADES.forEach((g) => {
      (D.curriculum[g] || []).forEach((t) => {
        const name = (t.name || '').toLowerCase().replace(/ё/g, 'е'), sum = (t.summary || '').toLowerCase().replace(/ё/g, 'е');
        const laws = (t.laws || []).map((l) => l.name + ' ' + l.statement).join(' ').toLowerCase().replace(/ё/g, 'е');
        const theory = (t.detailedTheory || '').toLowerCase().replace(/ё/g, 'е');
        let sc = 0;
        st.forEach((x) => { if (name.includes(x)) sc += 4; if (sum.includes(x)) sc += 2; if (laws.includes(x)) sc += 1.5; if (theory.includes(x)) sc += 0.7; });
        if (prefGrade && t.grade === prefGrade) sc += 0.8;
        if (!best || sc > best.score) best = { kind: 'topic', score: sc, item: t };
      });
    });
    (D.glossary || []).forEach((t) => {
      const hay = (t.term + ' ' + t.shortDefinition).toLowerCase().replace(/ё/g, 'е');
      let sc = 0; st.forEach((x) => { if (t.term.toLowerCase().replace(/ё/g, 'е').includes(x)) sc += 4; else if (hay.includes(x)) sc += 1.2; });
      if (prefGrade && t.grade === prefGrade) sc += 0.4;
      if (!best || sc > best.score) best = { kind: 'term', score: sc, item: t };
    });
    (D.formulas || []).forEach((f) => {
      const hay = (f.name + ' ' + (f.topic || '')).toLowerCase().replace(/ё/g, 'е');
      let sc = 0; st.forEach((x) => { if (f.name.toLowerCase().replace(/ё/g, 'е').includes(x)) sc += 3.5; else if (hay.includes(x)) sc += 1; });
      if (!best || sc > best.score) best = { kind: 'formula', score: sc, item: f };
    });
    if (best && best.score >= 3) {
      if (best.kind === 'topic') return FZ.Tutor.ansTopic(best.item);
      if (best.kind === 'term') return FZ.Tutor.ansTerm(best.item);
      return FZ.Tutor.ansFormula(best.item);
    }
    return FZ.Tutor.ansFallback(text);
  };

  /* ---------- готовые вопросы ---------- */
  const CAT_LABEL = { all: 'Все', sport: 'Спорт', tech: 'Техника', safety: 'Безопасность', life: 'Быт' };
  function buildPrompts(cat, grade) {
    const out = [];
    const g = grade && grade !== 'all' ? Number(grade) : null;
    (D.assistantPrompts || []).forEach((x) => {
      if (cat === 'all' || x.category === cat) out.push({ key: 'cur-' + x.id, title: x.title, prompt: x.prompt, category: x.category, grade: null, kind: 'curated', id: x.id });
    });
    let sitCount = 0;
    (D.interactive || []).forEach((inter) => {
      if (g && inter.grade !== g) return;
      (inter.problemSituations || []).forEach((sit) => {
        if (cat !== 'all' && sit.angle !== cat) return;
        if (cat === 'all' && sitCount >= 8) return;
        sitCount++;
        out.push({ key: 'sit-' + inter.id + '-' + sit.id, title: sit.angleLabel + ' · ' + sit.title, prompt: sit.question, category: sit.angle, grade: inter.grade, kind: 'sit', sit, inter });
      });
    });
    if (cat === 'all' || cat === 'life') {
      let lifeCount = 0;
      GRADES.forEach((gg) => {
        if (g && gg !== g) return;
        (D.curriculum[String(gg)] || []).forEach((cur) => {
          if (!cur.lifehack) return;
          if (cat === 'all' && lifeCount >= 4) return;
          lifeCount++;
          out.push({ key: 'life-' + cur.id, title: '💡 ' + cur.name.slice(0, 40) + (cur.name.length > 40 ? '…' : ''), prompt: 'Объясни с точки зрения физики: ' + cur.lifehack, category: 'life', grade: cur.grade, kind: 'life', cur });
        });
      });
    }
    return out;
  }

  function promptButton(p) {
    return `<button type="button" class="prompt-btn" data-prompt-key="${FZ.attr(p.key)}"><span class="prompt-title">${h(p.title)}</span>${p.grade ? `<span class="chip chip-mono">${p.grade} кл</span>` : ''}</button>`;
  }

  function renderMessages(messages) {
    return messages.map((m, idx) => {
      if (m.role === 'user') {
        return `<div class="msg msg-user"><div class="msg-bubble">${FZ.nl(m.text)}</div><div class="msg-meta mono">${FZ.timeStr(m.ts)}</div></div>`;
      }
      return `<div class="msg msg-assistant" data-msg-index="${idx}">
        <div class="msg-ava">${icon('sparkles', 17)}</div>
        <div class="msg-body">
          <div class="msg-author mono">ПОМОЩНИК ФИЗИУМ</div>
          <div class="msg-content">${m.html}</div>
          <div class="msg-actions"><span class="mono">${FZ.timeStr(m.ts)}</span><button type="button" class="msg-act" data-copy-msg="${idx}">${icon('copy', 14)}<span>Копировать</span></button><button type="button" class="msg-act" data-speak-msg="${idx}">${icon('volume', 14)}<span>Озвучить</span></button></div>
        </div>
      </div>`;
    }).join('');
  }

  FZ.views.tutor = function (route) {
    if (!FZ.ui.tutorFilter) FZ.ui.tutorFilter = { cat: 'all', grade: 'all' };
    const filt = FZ.ui.tutorFilter;
    const prompts = buildPrompts(filt.cat, filt.grade);
    const messages = FZ.store.get('tutor_chat', null);
    const hasSaved = Array.isArray(messages) && messages.length;
    const list = hasSaved ? messages : [{ role: 'assistant', html: WELCOME, ts: Date.now() }];
    FZ.ui.tutorPrompts = {};
    prompts.forEach((x) => { FZ.ui.tutorPrompts[x.key] = x; });
    const catBtn = (id, label, ico) => `<button type="button" class="pill tutor-cat ${filt.cat === id ? 'is-active' : ''}" data-tutor-cat="${id}">${ico ? icon(ico, 14) : ''}<span>${h(label)}</span></button>`;
    const gradeBtn = (id, label) => `<button type="button" class="pill pill-sm tutor-grade ${String(filt.grade) === String(id) ? 'is-active' : ''}" data-tutor-grade="${id}">${h(label)}</button>`;
    return `<div class="page-enter">
      ${FZ.backLink('К разделам практики', { section: 'practice' })}
      ${FZ.pageHead({
        eyebrow: 'Практика · Помощник',
        title: 'Помощник по физике',
        sub: 'Офлайн-справочник, который объясняет темы, формулы, задачи и опыты. Отвечает по материалам сайта — без интернета и без нейросети.',
        tone: 'lime',
        aside: `<div class="head-art">${icon('sparkles', 62)}<span class="head-art-chip mono">на связи 24/7</span></div>`
      })}
      <div class="tutor-layout" data-tutor-root>
        <aside class="tutor-side panel panel-flat">
          <div class="between"><div class="eyebrow">Готовые вопросы</div><span class="badge-count" data-prompt-count>${prompts.length}</span></div>
          <div class="pill-row tutor-cats mt-2">${catBtn('all', 'Все', 'sparkles')}${catBtn('sport', 'Спорт', 'target')}${catBtn('tech', 'Техника', 'wrench')}${catBtn('safety', 'Безопасность', 'shield')}${catBtn('life', 'Быт', 'lightbulb')}</div>
          <div class="tutor-prompts" data-tutor-prompts>${prompts.length ? prompts.map(promptButton).join('') : FZ.emptyState('search', 'Нет готовых вопросов', 'Попробуй другую категорию или класс.')}</div>
          <div class="offline-note">${icon('info', 16)}<span>Помощник офлайн: он не сочиняет ответы, а собирает их из теории, формул и разборов сайта. Нажми на вопрос слева или напиши свой.</span></div>
        </aside>
        <section class="tutor-chat panel">
          <header class="chat-head">
            <div class="chat-id"><div class="msg-ava big">${icon('sparkles', 20)}</div><div><div class="chat-name">ФИЗИУМ · помощник</div><div class="chat-status mono"><span class="online-dot"></span> офлайн-справочник · 50 тем</div></div></div>
            <div class="row-wrap chat-tools">
              <div class="pill-row">${gradeBtn('all', 'Все')}${GRADES.map((g) => gradeBtn(g, g + ' кл')).join('')}</div>
              <button type="button" class="btn btn-sm btn-ghost" data-tutor-reset>${icon('rotate', 15)}<span>Сброс</span></button>
            </div>
          </header>
          <div class="chat-scroll" data-chat-scroll tabindex="0" aria-live="polite">${renderMessages(list)}</div>
          <form class="chat-form" data-chat-form autocomplete="off">
            <textarea class="textarea chat-input" data-chat-input rows="1" placeholder="Спроси про закон, формулу, явление или лайфхак…" aria-label="Вопрос помощнику"></textarea>
            <button type="submit" class="btn btn-primary chat-send" aria-label="Отправить">${icon('send', 18)}<span>Спросить</span></button>
          </form>
        </section>
      </div>
    </div>`;
  };

  FZ.mounts.tutor = function (root, route) {
    const wrap = root.querySelector('[data-tutor-root]');
    if (!wrap) return;
    const scroll = wrap.querySelector('[data-chat-scroll]');
    const form = wrap.querySelector('[data-chat-form]');
    const input = wrap.querySelector('[data-chat-input]');
    const promptsBox = wrap.querySelector('[data-tutor-prompts]');
    const countEl = wrap.querySelector('[data-prompt-count]');
    if (!FZ.ui.tutorFilter) FZ.ui.tutorFilter = { cat: 'all', grade: 'all' };

    function getMessages() {
      const saved = FZ.store.get('tutor_chat', null);
      if (Array.isArray(saved) && saved.length) return saved;
      return [{ role: 'assistant', html: WELCOME, ts: Date.now() }];
    }
    let messages = getMessages();
    function persist() { FZ.store.set('tutor_chat', messages.slice(-40)); }
    function scrollBottom() { if (scroll) scroll.scrollTop = scroll.scrollHeight; }
    function append(role, payload) {
      const msg = role === 'user' ? { role: 'user', text: payload, ts: Date.now() } : { role: 'assistant', html: payload, ts: Date.now() };
      messages.push(msg); persist();
      const div = document.createElement('div');
      div.innerHTML = renderMessages([msg]);
      scroll.appendChild(div.firstElementChild);
      scrollBottom();
    }
    function ask(text, answerHtml) {
      if (!text || !text.trim()) return;
      append('user', text.trim());
      const typing = document.createElement('div');
      typing.className = 'msg msg-assistant typing';
      typing.innerHTML = `<div class="msg-ava">${icon('sparkles', 17)}</div><div class="msg-body"><div class="msg-author mono">ПОМОЩНИК ФИЗИУМ</div><div class="msg-content"><span class="typing-dots"><i></i><i></i><i></i></span></div></div>`;
      scroll.appendChild(typing); scrollBottom();
      setTimeout(() => {
        typing.remove();
        append('assistant', typeof answerHtml === 'function' ? answerHtml() : answerHtml);
      }, 420);
    }
    function reRenderChat() {
      messages = getMessages();
      scroll.innerHTML = renderMessages(messages);
      scrollBottom();
    }
    scrollBottom();

    // отправка формы
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      input.value = ''; input.style.height = 'auto';
      const f = FZ.ui.tutorFilter;
      ask(q, () => FZ.Tutor.answer(q, { grade: f.grade }));
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
    });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(150, input.scrollHeight) + 'px'; });

    // делегирование кликов в чате (копировать / озвучить / ссылки)
    scroll.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-copy-msg]');
      if (copyBtn) {
        const idx = Number(copyBtn.dataset.copyMsg);
        const msg = messages[idx];
        const text = msg ? FZ.strip(msg.html || msg.text || '') : '';
        const done = () => { FZ.toast('Текст скопирован'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
        else fallbackCopy(text, done);
        return;
      }
      const speakBtn = e.target.closest('[data-speak-msg]');
      if (speakBtn) {
        const idx = Number(speakBtn.dataset.speakMsg);
        const msg = messages[idx];
        const text = msg ? FZ.strip(msg.html || msg.text || '') : '';
        if (!('speechSynthesis' in window)) { FZ.toast('Озвучивание недоступно в этом браузере', 'info'); return; }
        if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
        const u = new SpeechSynthesisUtterance(text.slice(0, 1600));
        u.lang = 'ru-RU'; u.rate = 1.02;
        speechSynthesis.speak(u); FZ.toast('Читаю ответ aloud…', 'info');
      }
    });
    function fallbackCopy(text, done) {
      try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch (e) { FZ.toast('Не удалось скопировать', 'bad'); }
    }

    function bindPrompts() {
      promptsBox.querySelectorAll('[data-prompt-key]').forEach((b) => b.addEventListener('click', () => {
        const p = FZ.ui.tutorPrompts[b.dataset.promptKey];
        if (!p) return;
        let ans;
        if (p.kind === 'curated') ans = (CURATED[p.id] || (() => FZ.Tutor.ansFallback(p.prompt)))();
        else if (p.kind === 'sit') ans = FZ.Tutor.ansSituation(p.sit, p.inter);
        else if (p.kind === 'life') ans = FZ.Tutor.ansLifehack(p.cur);
        ask(p.prompt, ans);
        b.classList.add('is-asked');
      }));
    }
    bindPrompts();

    function refreshPrompts() {
      const f = FZ.ui.tutorFilter;
      const list = buildPrompts(f.cat, f.grade);
      FZ.ui.tutorPrompts = {};
      list.forEach((x) => { FZ.ui.tutorPrompts[x.key] = x; });
      promptsBox.innerHTML = list.length ? list.map(promptButton).join('') : FZ.emptyState('search', 'Нет готовых вопросов', 'Попробуй другую категорию или класс.');
      countEl.textContent = String(list.length);
      bindPrompts();
      wrap.querySelectorAll('[data-tutor-cat]').forEach((b) => b.classList.toggle('is-active', b.dataset.tutorCat === f.cat));
      wrap.querySelectorAll('[data-tutor-grade]').forEach((b) => b.classList.toggle('is-active', String(f.grade) === b.dataset.tutorGrade));
    }
    wrap.querySelectorAll('[data-tutor-cat]').forEach((b) => b.addEventListener('click', () => { FZ.ui.tutorFilter.cat = b.dataset.tutorCat; refreshPrompts(); }));
    wrap.querySelectorAll('[data-tutor-grade]').forEach((b) => b.addEventListener('click', () => { FZ.ui.tutorFilter.grade = b.dataset.tutorGrade; refreshPrompts(); }));

    // сброс
    const resetBtn = wrap.querySelector('[data-tutor-reset]');
    if (resetBtn) resetBtn.addEventListener('click', () => {
      FZ.store.del('tutor_chat');
      messages = [];
      persist();
      reRenderChat();
      FZ.toast('Диалог очищен', 'info');
    });

    // автозапросы из других разделов
    const key = [route.askTask, route.askFormula, route.askExam, route.askDevice, route.askLab].filter(Boolean).join('|');
    FZ.ui.tutorHandled = FZ.ui.tutorHandled || {};
    if (key && !FZ.ui.tutorHandled[key]) {
      FZ.ui.tutorHandled[key] = true;
      if (route.askTask && route.askTopic) {
        const meta = FZ.findPracticeTopic(route.askTopic);
        const bank = FZ.bank(route.askTopic);
        if (meta && bank) {
          const task = bank.find((t) => t.id === route.askTask);
          if (task) {
            FZ.ui.tutorFilter.grade = meta.grade;
            refreshPrompts();
            ask('Разбери задачу: «' + task.title + '»', () => FZ.Tutor.ansTask(task, meta));
          }
        } else if (meta) {
          FZ.loadBank(route.askTopic).then((loaded) => {
            const task = loaded.find((t) => t.id === route.askTask);
            if (task && scroll.isConnected) { FZ.ui.tutorFilter.grade = meta.grade; refreshPrompts(); ask('Разбери задачу: «' + task.title + '»', () => FZ.Tutor.ansTask(task, meta)); }
          }).catch(() => {});
        }
      }
      if (route.askFormula) {
        const f = FZ.findFormula(route.askFormula);
        if (f) { if (f.grade) FZ.ui.tutorFilter.grade = f.grade; refreshPrompts(); ask('Объясни формулу: ' + f.name, () => FZ.Tutor.ansFormula(f)); }
      }
      if (route.askExam) {
        const e = FZ.findExam(route.askExam);
        if (e) { FZ.ui.tutorFilter.grade = e.grade; refreshPrompts(); ask('Помоги разобрать задачу ' + e.examType + ': «' + e.title + '»', () => FZ.Tutor.ansExam(e)); }
      }
      if (route.askDevice) {
        const dev = FZ.findDevice(route.askDevice);
        if (dev) {
          FZ.ui.tutorFilter.grade = dev.grade; refreshPrompts();
          const vals = route.askDeviceValues ? route.askDeviceValues.split(',').map(Number) : null;
          ask('Объясни, как работает устройство «' + dev.title + '»' + (vals ? ' при моих настройках модели' : ''), () => FZ.Tutor.ansDevice(dev, vals));
        }
      }
      if (route.askLab) {
        const meta = FZ.labsList().find((x) => x.labId === route.askLab);
        if (meta) { FZ.ui.tutorFilter.grade = meta.grade; refreshPrompts(); ask('Расскажи про опыт «' + meta.title + '» и что в нём проверить', () => FZ.Tutor.ansLab(route.askLab)); }
      }
    }
  };
})();
