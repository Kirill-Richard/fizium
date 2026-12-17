/* ФИЗИУМ — 11 виртуальных лабораторий для раздела «Теория» */
(function () {
  'use strict';
  const FZ = window.FZ, h = FZ.h;
  const fn = (v, d = 2) => FZ.fmtNum(v, d);
  const rad = (d) => d * Math.PI / 180;
  const deg = (r) => r * 180 / Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* SVG-каркас «лабораторной доски» */
  function board(inner, defsExtra = '') {
    return `<svg class="lab-svg" viewBox="0 0 460 280" role="img" aria-label="Виртуальный опыт">
      <defs>
        <pattern id="labGrid" width="23" height="23" patternUnits="userSpaceOnUse"><path d="M23 0H0V23" fill="none" stroke="#f4f0e6" stroke-opacity=".06"/></pattern>
        <marker id="mO" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto"><path d="M0 0L7 3.2L0 6.4z" fill="#ff6d42"/></marker>
        <marker id="mL" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto"><path d="M0 0L7 3.2L0 6.4z" fill="#d8f24f"/></marker>
        <marker id="mB" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto"><path d="M0 0L7 3.2L0 6.4z" fill="#8ea0ff"/></marker>
        <marker id="mW" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto"><path d="M0 0L7 3.2L0 6.4z" fill="#f4f0e6"/></marker>
        ${defsExtra}
      </defs>
      <rect width="460" height="280" rx="18" fill="#14151a"/>
      <rect width="460" height="280" rx="18" fill="url(#labGrid)"/>
      ${inner}
    </svg>`;
  }
  const label = (x, y, text, color = '#f4f0e6', size = 12, anchor = 'start', weight = 600) =>
    `<text x="${x}" y="${y}" font-family="JetBrains Mono, monospace" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${FZ.h(text)}</text>`;

  function rot(px, py, x, y, a) {
    const dx = x - px, dy = y - py, c = Math.cos(a), s = Math.sin(a);
    return [px + dx * c - dy * s, py + dx * s + dy * c];
  }

  /* ================= конфигурации лабораторий ================= */
  const LABS = {
    /* 1. Диффузия */
    diffusion: {
      title: 'Диффузия и температура',
      formula: 'v ~ √T  ·  D ~ v·λ  ·  чем теплее — тем быстрее',
      controls: [
        { key: 'T', label: 'Температура', min: 0, max: 90, step: 1, value: 25, unit: '°C' },
      ],
      compute(v) {
        const T = v.T, K = T + 273;
        const vRel = Math.sqrt(K / 298.15);
        const mix = clamp((T + 5) / 100, 0.08, 0.96);
        const dots = [];
        const rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
        const N = 54;
        for (let i = 0; i < N; i++) {
          const isOrange = i % 2 === 0;
          const a = rnd(i, 1), b = rnd(i, 2);
          let x, y;
          if (isOrange) {
            const baseX = 255 + a * 138, targetX = 74 + a * 320;
            x = baseX * (1 - mix) + targetX * mix;
          } else {
            const baseX = 66 + a * 148, targetX = 74 + a * 320;
            x = baseX * (1 - mix) + targetX * mix;
          }
          y = 62 + b * 168;
          const dur = Math.max(0.5, 2.4 / (0.45 + vRel * 0.9 + T / 130));
          dots.push(`<circle class="lab-jitter" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(isOrange ? 5 : 4.4)}" fill="${isOrange ? '#ff6d42' : '#8ea0ff'}" style="animation-duration:${dur.toFixed(2)}s;animation-delay:-${(rnd(i, 3) * 3).toFixed(2)}s"/>`);
        }
        const svg = board(`
          <rect x="52" y="40" width="356" height="208" rx="20" fill="#1c1f26" stroke="#f4f0e6" stroke-opacity=".35" stroke-width="2"/>
          <line x1="230" y1="48" x2="230" y2="240" stroke="#f4f0e6" stroke-opacity=".16" stroke-dasharray="4 6"/>
          ${dots.join('')}
          ${label(68, 68, '● холодное облако', '#8ea0ff', 11, 'start', 500)}
          ${label(392, 230, '● тёплое облако', '#ff6d42', 11, 'end', 500)}
        `);
        const note = T < 15 ? 'При низкой температуре молекулы движутся медленнее, и вещества перемешиваются медленно — представь сахар в холодном чае.' : T < 55 ? 'Умеренная температура: частицы уже активно перемешиваются. Подними температуру и сравни, как меняется картина.' : 'Горячо! Молекулы движутся очень быстро, поэтому диффузия идёт интенсивно. Именно поэтому чай заваривается быстрее в кипятке.';
        return {
          svg,
          out: [
            { label: 'Относительная скорость молекул', value: fn(vRel, 2) + '×', unit: '' },
            { label: 'Температура (К)', value: fn(K, 0), unit: 'К' },
            { label: 'Качественная оценка перемешивания', value: Math.round(mix * 100), unit: '%' },
          ],
          note,
        };
      }
    },

    /* 2. Рычаг */
    lever: {
      title: 'Правило моментов рычага',
      formula: 'M₁ = F₁·l₁  ·  M₂ = F₂·l₂  ·  равновесие при M₁ = M₂',
      controls: [
        { key: 'm', label: 'Масса груза слева', min: 2, max: 20, step: 1, value: 8, unit: 'кг' },
        { key: 'l1', label: 'Левое плечо', min: 0.3, max: 1.5, step: 0.05, value: 0.9, unit: 'м' },
        { key: 'l2', label: 'Правое плечо', min: 0.3, max: 1.5, step: 0.05, value: 0.6, unit: 'м' },
        { key: 'F2', label: 'Сила справа', min: 10, max: 250, step: 5, value: 120, unit: 'Н' },
      ],
      compute(v) {
        const g = 9.8;
        const F1 = v.m * g, M1 = F1 * v.l1, M2 = v.F2 * v.l2;
        const diff = M2 - M1;
        const tilt = clamp(diff / (M1 + M2) * 9, -9, 9);
        const a = rad(tilt), px = 230, py = 166;
        const xL = px - v.l1 * 105, xR = px + v.l2 * 105;
        const [lx, ly] = rot(px, py, xL, py, a);
        const [rx, ry] = rot(px, py, xR, py, a);
        const halfL = Math.max(40, px - xL + 24), halfR = Math.max(40, xR - px + 24);
        const balanced = Math.abs(diff) < Math.max(M1, M2) * 0.03;
        const f2len = 26 + Math.min(40, (v.F2 / 250) * 38);
        const f1len = 26 + Math.min(40, (F1 / 200) * 38);
        const svg = board(`
          <line x1="36" y1="214" x2="424" y2="214" stroke="#f4f0e6" stroke-opacity=".28" stroke-width="2" stroke-dasharray="3 7"/>
          <polygon points="230,166 208,214 252,214" fill="#d8f24f" stroke="#f4f0e6" stroke-width="2"/>
          <g transform="rotate(${tilt.toFixed(2)} ${px} ${py})">
            <line x1="${px - halfL}" y1="${py}" x2="${px + halfR}" y2="${py}" stroke="#f4f0e6" stroke-width="5" stroke-linecap="round"/>
            <circle cx="${px}" cy="${py}" r="7" fill="#14151a" stroke="#f4f0e6" stroke-width="3"/>
          </g>
          <line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${(ly + 30).toFixed(1)}" stroke="#f4f0e6" stroke-width="2"/>
          <rect x="${(lx - 24).toFixed(1)}" y="${(ly + 30).toFixed(1)}" width="48" height="36" rx="7" fill="#ff6d42" stroke="#14151a" stroke-width="2.5"/>
          ${label(lx.toFixed(1), (ly + 54).toFixed(1), fn(v.m, 0) + ' кг', '#17181c', 13, 'middle', 700)}
          <line x1="${rx.toFixed(1)}" y1="${ry.toFixed(1)}" x2="${rx.toFixed(1)}" y2="${(ry + 30 + f2len * 0.55).toFixed(1)}" stroke="#d8f24f" stroke-width="3" marker-end="url(#mL)"/>
          ${label((rx + 12).toFixed(1), (ry + 28).toFixed(1), 'F₂', '#d8f24f', 12)}
          <line x1="${lx.toFixed(1)}" y1="${(ly + 86).toFixed(1)}" x2="${lx.toFixed(1)}" y2="${(ly + 86 + f1len * 0.55).toFixed(1)}" stroke="#ff6d42" stroke-width="3" marker-end="url(#mO)"/>
          ${label((lx + 12).toFixed(1), (ly + 96).toFixed(1), 'F₁', '#ff6d42', 12)}
          ${label((px - v.l1 * 105 / 2 - 4).toFixed(1), 128, 'l₁ = ' + fn(v.l1, 2) + ' м', '#8ea0ff', 12, 'middle')}
          ${label((px + v.l2 * 105 / 2).toFixed(1), 128, 'l₂ = ' + fn(v.l2, 2) + ' м', '#8ea0ff', 12, 'middle')}
          <rect x="332" y="26" width="104" height="32" rx="16" fill="${balanced ? '#1d4a35' : '#3a2a14'}" stroke="${balanced ? '#4ad99a' : '#ffcf5c'}" stroke-width="1.6"/>
          ${label(384, 46, balanced ? '⚖ равновесие' : (diff > 0 ? 'право тяжелее' : 'лево тяжелее'), balanced ? '#6fe3af' : '#ffd27a', 11.5, 'middle')}
        `);
        return {
          svg,
          out: [
            { label: 'Сила тяжести груза F₁', value: fn(F1, 1), unit: 'Н' },
            { label: 'Момент слева M₁', value: fn(M1, 1), unit: 'Н·м' },
            { label: 'Момент справа M₂', value: fn(M2, 1), unit: 'Н·м' },
            { label: 'Состояние рычага', value: balanced ? 'Равновесие' : diff > 0 ? 'Перевес вправо' : 'Перевес влево', unit: '' },
          ],
          note: balanced ? 'Моменты равны — рычаг в равновесии. Правило моментов работает: M₁ = M₂.' : 'Моменты не равны. Чтобы уравновесить рычаг, измени силу или плечо так, чтобы произведения F·l совпали.',
        };
      }
    },

    /* 3. Архимед */
    archimedes: {
      title: 'Сила Архимеда и плавание тел',
      formula: 'F_A = ρ_ж · g · V_погр  ·  условие плавания: ρ_тела < ρ_жидкости',
      controls: [
        { key: 'liq', label: 'Жидкость', type: 'select', value: 1000, options: [{ v: 1000, l: 'Вода — 1000 кг/м³' }, { v: 1030, l: 'Морская вода — 1030 кг/м³' }, { v: 920, l: 'Масло — 920 кг/м³' }, { v: 710, l: 'Бензин — 710 кг/м³' }, { v: 13600, l: 'Ртуть — 13600 кг/м³' }] },
        { key: 'body', label: 'Материал тела', type: 'select', value: 500, options: [{ v: 25, l: 'Пенопласт — 25 кг/м³' }, { v: 500, l: 'Сосна — 500 кг/м³' }, { v: 800, l: 'Дуб — 800 кг/м³' }, { v: 900, l: 'Лёд — 900 кг/м³' }, { v: 2700, l: 'Алюминий — 2700 кг/м³' }, { v: 7800, l: 'Сталь — 7800 кг/м³' }] },
        { key: 'V', label: 'Объём тела', min: 0.5, max: 5, step: 0.1, value: 2, unit: 'л' },
      ],
      compute(v) {
        const g = 9.8, Vm3 = v.V / 1000;
        const Fт = v.body * Vm3 * g, FAfull = v.liq * Vm3 * g;
        const floats = v.body < v.liq;
        const frac = floats ? clamp(v.body / v.liq, 0, 1) : 1;
        const FA = floats ? Fт : FAfull;
        const N = floats ? 0 : Math.max(0, Fт - FA);
        const colors = { 25: '#f4f0e6', 500: '#e0a15a', 800: '#b4733a', 900: '#a8dcff', 2700: '#c3ccd9', 7800: '#8a94a6' };
        const surface = 86, bottom = 238, block = 58, bx = 200;
        let by;
        if (floats) by = surface + frac * block - block;
        else by = bottom - block - 3;
        const arrowLen = 34;
        const liqColor = v.liq === 13600 ? '#b9c3d3' : v.liq === 920 ? '#e3b24a' : v.liq === 710 ? '#d4a05c' : '#3f6fff';
        const cy = by + block / 2;
        const svg = board(`
          <rect x="128" y="46" width="204" height="204" rx="12" fill="none" stroke="#f4f0e6" stroke-width="3" stroke-opacity=".75"/>
          <rect x="131" y="${surface}" width="198" height="${bottom - surface + 9}" fill="${liqColor}" opacity="${v.liq === 13600 ? 0.62 : 0.48}"/>
          <line x1="131" y1="${surface}" x2="329" y2="${surface}" stroke="#8ea0ff" stroke-width="2.5"/>
          <g>
            <rect x="${bx}" y="${by.toFixed(1)}" width="${block}" height="${block}" rx="7" fill="${colors[v.body] || '#e0a15a'}" stroke="#14151a" stroke-width="3"/>
            <line x1="${bx + 12}" y1="${(by + 12).toFixed(1)}" x2="${bx + 46}" y2="${(by + 12).toFixed(1)}" stroke="#14151a" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>
          </g>
          <line x1="${bx - 16}" y1="${(cy + 12).toFixed(1)}" x2="${bx - 16}" y2="${(cy + 12 - arrowLen - 8).toFixed(1)}" stroke="#d8f24f" stroke-width="3.2" marker-end="url(#mL)"/>
          ${label(bx - 22, (cy + 4 - arrowLen).toFixed(1), 'F_A', '#d8f24f', 12.5, 'end')}
          <line x1="${bx + block + 16}" y1="${(cy - 12).toFixed(1)}" x2="${bx + block + 16}" y2="${(cy - 12 + arrowLen + 8).toFixed(1)}" stroke="#ff6d42" stroke-width="3.2" marker-end="url(#mO)"/>
          ${label(bx + block + 10, (cy + 2 + arrowLen).toFixed(1), 'Fт', '#ff6d42', 12.5, 'start')}
          <g stroke="#8ea0ff" stroke-width="2.4" fill="none">
            <line x1="350" y1="60" x2="384" y2="60"/><line x1="350" y1="86" x2="384" y2="86"/><line x1="350" y1="112" x2="384" y2="112"/>
          </g>
          ${label(392, 64, '1 л', '#8ea0ff', 10.5, 'start', 500)}${label(392, 90, '2 л', '#8ea0ff', 10.5, 'start', 500)}${label(392, 116, '3 л', '#8ea0ff', 10.5, 'start', 500)}
          <rect x="30" y="34" width="114" height="30" rx="15" fill="${floats ? '#1d4a35' : '#3d1a19'}" stroke="${floats ? '#4ad99a' : '#ff7a76'}" stroke-width="1.6"/>
          ${label(87, 53, floats ? (frac > 0.92 ? 'почти тонет' : 'плавает') : 'утонуло', floats ? '#6fe3af' : '#ff9b97', 11.5, 'middle')}
        `);
        return {
          out: [
            { label: 'Сила тяжести Fт', value: fn(Fт, 2), unit: 'Н' },
            { label: 'Сила Архимеда F_A', value: fn(FA, 2), unit: 'Н' },
            { label: 'Доля погружения', value: fn(frac * 100, 1), unit: '%' },
            { label: 'Реакция дна N', value: fn(N, 2), unit: 'Н' },
          ],
          svg,
          note: floats ? `Средняя плотность тела (${v.body} кг/м³) меньше плотности жидкости (${v.liq} кг/м³), поэтому тело плавает и вытесняет ровно столько жидкости, сколько весит само.` : `Тело плотнее жидкости (${v.body} > ${v.liq} кг/м³) — оно тонет. Сила Архимеда меньше силы тяжести, разницу компенсирует реакция дна.`,
        };
      }
    },

    /* 4. Закон Ома */
    ohm: {
      title: 'Закон Ома и тепловое действие тока',
      formula: 'I = U / R  ·  P = U·I  ·  Q = I²·R·t',
      controls: [
        { key: 'U', label: 'Напряжение', min: 1, max: 24, step: 1, value: 12, unit: 'В' },
        { key: 'R', label: 'Сопротивление', min: 1, max: 50, step: 1, value: 10, unit: 'Ом' },
        { key: 't', label: 'Время работы', min: 10, max: 300, step: 10, value: 60, unit: 'с' },
      ],
      compute(v) {
        const I = v.U / v.R, P = v.U * I, Q = I * I * v.R * v.t;
        const heat = clamp(P / 30, 0, 1);
        const speed = clamp(3 / Math.max(I, 0.3), 0.35, 4);
        const dots = Array.from({ length: 9 }, (_, i) => `<circle r="4" fill="#d8f24f"><animateMotion dur="${(speed * 2.4).toFixed(2)}s" begin="-${(i * speed * 2.4 / 9).toFixed(2)}s" repeatCount="indefinite" path="M110 76 H372 Q382 76 382 86 V180 Q382 190 372 190 H88 Q78 190 78 180 V86 Q78 76 88 76 Z"/></circle>`).join('');
        const svg = board(`
          <path d="M110 76 H372 Q382 76 382 86 V180 Q382 190 372 190 H88 Q78 190 78 180 V86 Q78 76 88 76 Z" fill="none" stroke="#f4f0e6" stroke-opacity=".35" stroke-width="3"/>
          ${dots}
          <rect x="180" y="172" width="96" height="36" rx="9" fill="#22262e" stroke="#f4f0e6" stroke-width="2.6"/>
          <rect x="180" y="172" width="96" height="36" rx="9" fill="#ff6d42" opacity="${(heat * 0.85).toFixed(2)}"/>
          ${label(228, 217, 'R = ' + fn(v.R, 0) + ' Ом', '#f4f0e6', 12, 'middle')}
          <g stroke="#f4f0e6" stroke-width="3" stroke-linecap="round"><line x1="56" y1="120" x2="92" y2="120"/><line x1="64" y1="138" x2="84" y2="138"/></g>
          <line x1="56" y1="112" x2="56" y2="146" stroke="#8ea0ff" stroke-width="2" stroke-dasharray="3 4"/>
          ${label(40, 134, 'U', '#8ea0ff', 14, 'middle', 700)}
          ${label(20, 22, '', '#f4f0e6')}
          ${label(20, 265, 'I = ' + fn(I, 2) + ' А   ·   P = ' + fn(P, 1) + ' Вт', '#d8f24f', 13, 'start', 600)}
          ${label(440, 265, 'Q = ' + fn(Q / 1000, 2) + ' кДж', '#ff6d42', 13, 'end', 600)}
          <g opacity="${heat.toFixed(2)}" stroke="#ff6d42" stroke-width="2.4" stroke-linecap="round">
            <path d="M266 168 q8 -8 0 -16 q-8 -8 0 -16"/><path d="M282 168 q8 -8 0 -16 q-8 -8 0 -16"/><path d="M298 168 q8 -8 0 -16 q-8 -8 0 -16"/>
          </g>
        `);
        return {
          svg,
          out: [
            { label: 'Сила тока I', value: fn(I, 2), unit: 'А' },
            { label: 'Мощность P', value: fn(P, 1), unit: 'Вт' },
            { label: 'Теплота Q за время t', value: fn(Q / 1000, 2), unit: 'кДж' },
            { label: 'Время t', value: fn(v.t, 0), unit: 'с' },
          ],
          note: heat > 0.75 ? 'Проводник раскаляется: мощность большая. Именно так работает нагреватель, но при коротком замыкании это опасно.' : heat > 0.3 ? 'Умеренный нагрев. Увеличь напряжение или уменьши сопротивление — ток и тепловыделение вырастут.' : 'Нагрев небольшой. Обрати внимание: при уменьшении сопротивления сила тока растёт по закону Ома.',
        };
      }
    },

    /* 5. Оптика */
    optics: {
      title: 'Преломление и полное внутреннее отражение',
      formula: 'n₁·sin α = n₂·sin β  ·  sin α₀ = n₂ / n₁',
      controls: [
        { key: 'n1', label: 'Откуда идёт луч', type: 'select', value: 1.0, options: [{ v: 1.0, l: 'Воздух — n = 1,00' }, { v: 1.33, l: 'Вода — n = 1,33' }, { v: 1.5, l: 'Стекло — n = 1,50' }] },
        { key: 'n2', label: 'Куда попадает луч', type: 'select', value: 1.33, options: [{ v: 1.0, l: 'Воздух — n = 1,00' }, { v: 1.33, l: 'Вода — n = 1,33' }, { v: 1.5, l: 'Стекло — n = 1,50' }] },
        { key: 'a', label: 'Угол падения α', min: 0, max: 85, step: 1, value: 40, unit: '°' },
      ],
      compute(v) {
        const n1 = v.n1, n2 = v.n2, a = v.a;
        const sinB = n1 / n2 * Math.sin(rad(a));
        const tir = sinB > 1;
        const b = tir ? null : deg(Math.asin(sinB));
        const O = [230, 140], L = 150;
        const P0 = [O[0] - Math.sin(rad(a)) * L, O[1] - Math.cos(rad(a)) * L];
        const PR = [O[0] + Math.sin(rad(a)) * L * 0.86, O[1] - Math.cos(rad(a)) * L * 0.86];
        let refr = '';
        if (!tir) {
          const pb = rad(b);
          const P2 = [O[0] + Math.sin(pb) * L * 0.9, O[1] + Math.cos(pb) * L * 0.9];
          refr = `<line x1="${O[0]}" y1="${O[1]}" x2="${P2[0].toFixed(1)}" y2="${P2[1].toFixed(1)}" stroke="#d8f24f" stroke-width="3" marker-end="url(#mL)"/>${label((P2[0] + 8).toFixed(1), (P2[1] + 4).toFixed(1), 'β = ' + fn(b, 1) + '°', '#d8f24f', 12.5)}`;
        }
        const svg = board(`
          <rect x="0" y="0" width="460" height="140" rx="18" fill="#1b2440" opacity=".8"/>
          <rect x="0" y="140" width="460" height="140" fill="#1d2b28" opacity=".9"/>
          <line x1="0" y1="140" x2="460" y2="140" stroke="#f4f0e6" stroke-width="2.5"/>
          <line x1="230" y1="26" x2="230" y2="256" stroke="#f4f0e6" stroke-opacity=".5" stroke-width="1.8" stroke-dasharray="6 6"/>
          <line x1="${P0[0].toFixed(1)}" y1="${P0[1].toFixed(1)}" x2="230" y2="140" stroke="#ff6d42" stroke-width="3.2" marker-end="url(#mO)" marker-start="url(#mO)"/>
          <line x1="230" y1="140" x2="${PR[0].toFixed(1)}" y2="${PR[1].toFixed(1)}" stroke="${tir ? '#ff6d42' : '#8ea0ff'}" stroke-width="${tir ? 3.2 : 2.2}" stroke-dasharray="${tir ? '' : '7 6'}" marker-end="url(#${tir ? 'mO' : 'mB'})"/>
          ${refr}
          <circle cx="230" cy="140" r="5" fill="#f4f0e6"/>
          ${label(44, 34, 'n₁ = ' + fn(n1, 2) + ' · α = ' + a + '°', '#ff8f6b', 12.5)}
          ${label(44, 262, 'n₂ = ' + fn(n2, 2), '#b8c6ff', 12.5)}
          ${label(244, 118, 'α', '#ff8f6b', 12)}
          ${tir ? `<rect x="298" y="158" width="140" height="30" rx="15" fill="#3d1a19" stroke="#ff7a76" stroke-width="1.6"/>${label(368, 177, 'полное отражение', '#ff9b97', 11.5, 'middle')}` : ''}
          ${label(20, 266, '', '#f4f0e6')}
        `);
        return {
          svg,
          out: [
            { label: 'Угол падения α', value: fn(a, 0), unit: '°' },
            { label: 'Угол преломления β', value: tir ? '—' : fn(b, 1), unit: tir ? '' : '°' },
            { label: 'Отношение n₂ / n₁', value: fn(n2 / n1, 2), unit: '' },
            { label: 'Явление', value: tir ? 'Полное внутреннее отражение' : (Math.abs(n1 - n2) < 0.001 ? 'Луч не преломляется' : (n1 < n2 ? 'Луч отклоняется к нормали' : 'Луч отклоняется от нормали')), unit: '' },
          ],
          note: tir ? 'Луч идёт из оптически более плотной среды в менее плотную под углом больше предельного — он полностью отражается обратно. На этом работает оптоволокно.' : 'Свет на границе двух сред меняет направление: sin α / sin β = n₂ / n₁. Если n₂ > n₁, луч прижимается к нормали.',
        };
      }
    },

    /* 6. Маятник */
    pendulum: {
      title: 'Колебания математического маятника',
      formula: 'T = 2π·√(L / g)  ·  ν = 1 / T',
      controls: [
        { key: 'L', label: 'Длина нити', min: 0.2, max: 2.5, step: 0.05, value: 1, unit: 'м' },
        { key: 'g', label: 'Планета', type: 'select', value: 9.8, options: [{ v: 9.8, l: 'Земля — g = 9,8 м/с²' }, { v: 1.62, l: 'Луна — g = 1,62 м/с²' }, { v: 3.72, l: 'Марс — g = 3,72 м/с²' }] },
        { key: 'A', label: 'Амплитуда (угол)', min: 5, max: 35, step: 1, value: 18, unit: '°' },
      ],
      compute(v) {
        const T = 2 * Math.PI * Math.sqrt(v.L / v.g), f = 1 / T;
        const px = 230, py = 44;
        const len = 52 + v.L * 64;
        const A = rad(v.A);
        const ex = px + len * Math.sin(A), ey = py + len * Math.cos(A);
        const lx = px - len * Math.sin(A), ly = ey;
        const arc = `M${lx.toFixed(1)} ${ly.toFixed(1)} A ${len.toFixed(1)} ${len.toFixed(1)} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`;
        const dur = clamp(T, 0.5, 4.5);
        const svg = board(`
          <line x1="120" y1="36" x2="340" y2="36" stroke="#f4f0e6" stroke-width="4" stroke-linecap="round"/>
          <path d="${arc}" fill="none" stroke="#f4f0e6" stroke-opacity=".35" stroke-width="1.8" stroke-dasharray="5 6"/>
          <line x1="230" y1="44" x2="230" y2="${(py + len + 22).toFixed(1)}" stroke="#f4f0e6" stroke-opacity=".25" stroke-width="1.6" stroke-dasharray="4 6"/>
          <g class="lab-swing" style="--dur:${dur.toFixed(2)}s;--amp:${v.A}deg;transform-origin:${px}px ${py}px">
            <line x1="${px}" y1="${py}" x2="${px}" y2="${(py + len).toFixed(1)}" stroke="#f4f0e6" stroke-width="2.6"/>
            <circle cx="${px}" cy="${(py + len).toFixed(1)}" r="17" fill="#ff6d42" stroke="#14151a" stroke-width="2.6"/>
          </g>
          <circle cx="${px}" cy="${py}" r="6" fill="#d8f24f" stroke="#14151a" stroke-width="2"/>
          ${label(px + 12, py + len * 0.52, 'L = ' + fn(v.L, 2) + ' м', '#8ea0ff', 12.5)}
          ${label(px - len * Math.sin(A) - 4, ey + 26, 'A = ' + v.A + '°', '#f4f0e6', 11.5, 'middle', 500)}
          <rect x="306" y="232" width="132" height="32" rx="16" fill="#1c2740" stroke="#8ea0ff" stroke-width="1.6"/>
          ${label(372, 252, 'T = ' + fn(T, 2) + ' с', '#b8c6ff', 12.5, 'middle')}
        `);
        return {
          svg,
          out: [
            { label: 'Период колебаний T', value: fn(T, 3), unit: 'с' },
            { label: 'Частота ν', value: fn(f, 3), unit: 'Гц' },
            { label: 'Длина нити L', value: fn(v.L, 2), unit: 'м' },
            { label: 'Ускорение свободного падения g', value: fn(v.g, 2), unit: 'м/с²' },
          ],
          note: 'Период зависит только от длины нити и ускорения свободного падения — масса груза и амплитуда (при малых углах) на него не влияют. На Луне маятник качался бы медленнее.',
        };
      }
    },

    /* 7. Изопроцессы и газ */
    gaslaws: {
      title: 'Уравнение состояния идеального газа',
      formula: 'p·V = ν·R·T  ·  R = 8,31 Дж/(моль·К)',
      controls: [
        { key: 'nu', label: 'Количество вещества ν', min: 0.1, max: 2, step: 0.1, value: 0.5, unit: 'моль' },
        { key: 'T', label: 'Температура T', min: 200, max: 600, step: 5, value: 300, unit: 'К' },
        { key: 'V', label: 'Объём V', min: 2, max: 20, step: 0.5, value: 10, unit: 'л' },
      ],
      compute(v) {
        const R = 8.31, Vm3 = v.V / 1000;
        const p = v.nu * R * v.T / Vm3;
        const nParticles = clamp(Math.round(v.nu * 8), 3, 16);
        const gasH = 34 + (v.V / 20) * 148;
        const top = 236 - gasH;
        const dur = clamp(2.6 - (v.T - 200) / 400 * 2.0, 0.45, 2.7);
        const parts = [];
        const rnd = (i, s) => { const x = Math.sin(i * 91.7 + s * 33.1) * 43758.5453; return x - Math.floor(x); };
        for (let i = 0; i < nParticles; i++) {
          const x = 168 + rnd(i, 1) * 112, y = top + 12 + rnd(i, 2) * Math.max(10, gasH - 26);
          parts.push(`<circle class="lab-jitter" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="${i % 3 === 0 ? '#d8f24f' : '#8ea0ff'}" style="animation-duration:${dur.toFixed(2)}s;animation-delay:-${(rnd(i, 3) * 2).toFixed(2)}s"/>`);
        }
        const svg = board(`
          <rect x="150" y="50" width="160" height="190" rx="12" fill="#1b1e25" stroke="#f4f0e6" stroke-width="3" stroke-opacity=".8"/>
          <rect x="154" y="${top.toFixed(1)}" width="152" height="${gasH.toFixed(1)}" rx="8" fill="#2d4bff" opacity=".26"/>
          ${parts.join('')}
          <rect x="154" y="${(top - 13).toFixed(1)}" width="152" height="13" rx="4" fill="#d8f24f" stroke="#14151a" stroke-width="2"/>
          <line x1="230" y1="${(top - 13).toFixed(1)}" x2="230" y2="30" stroke="#f4f0e6" stroke-width="4.5" stroke-linecap="round"/>
          <g stroke="#ff6d42" stroke-width="2.6" stroke-linecap="round" opacity=".9"><path d="M318 222 q7 -8 0 -16"/><path d="M330 222 q7 -8 0 -16"/></g>
          ${label(318, 246, 'T = ' + fn(v.T, 0) + ' К', '#ff8f6b', 12, 'start')}
          ${label(52, 78, 'V = ' + fn(v.V, 1) + ' л', '#b8c6ff', 13)}
          ${label(52, 112, 'p = ' + fn(p / 1000, 1) + ' кПа', '#d8f24f', 14, 'start', 700)}
          ${label(52, 146, 'ν = ' + fn(v.nu, 1) + ' моль', '#f4f0e6', 12, 'start', 500)}
          ${label(372, 100, 'частиц: ' + nParticles, '#f4f0e6', 11.5, 'start', 500)}
        `);
        return {
          svg,
          out: [
            { label: 'Давление p', value: fn(p / 1000, 2), unit: 'кПа' },
            { label: 'Произведение p·V', value: fn(p * Vm3, 1), unit: 'Дж' },
            { label: 'Температура T', value: fn(v.T, 0), unit: 'К' },
            { label: 'Концентрация n = N/V', value: fn(v.nu * 6.02e23 / Vm3 / 1e26, 2), unit: '10²⁶ м⁻³' },
          ],
          note: 'Увеличь температуру при том же объёме — давление вырастет (изохорный процесс). Увеличь объём при той же температуре — давление упадёт (изотермический процесс).',
        };
      }
    },

    /* 8. Закон Кулона */
    coulomb: {
      title: 'Закон Кулона',
      formula: 'F = k·|q₁·q₂| / r²  ·  k = 9·10⁹ Н·м²/Кл²',
      controls: [
        { key: 'q1', label: 'Заряд q₁', min: -10, max: 10, step: 0.5, value: 4, unit: 'мкКл' },
        { key: 'q2', label: 'Заряд q₂', min: -10, max: 10, step: 0.5, value: 3, unit: 'мкКл' },
        { key: 'r', label: 'Расстояние r', min: 5, max: 50, step: 1, value: 20, unit: 'см' },
      ],
      compute(v) {
        const k = 9e9, q1 = v.q1 * 1e-6, q2 = v.q2 * 1e-6, r = v.r / 100;
        const F = k * Math.abs(q1 * q2) / (r * r);
        const dpx = 70 + (v.r / 50) * 220;
        const cx = 230, x1 = cx - dpx / 2, x2 = cx + dpx / 2, y = 132;
        const interact = (v.q1 === 0 || v.q2 === 0) ? 'none' : (v.q1 * v.q2 < 0 ? 'attract' : 'repel');
        const flen = v.q1 === 0 || v.q2 === 0 ? 0 : 16 + 36 * Math.min(1, Math.sqrt(F / 12));
        let arrows = '';
        if (interact !== 'none' && flen > 0) {
          const lx1 = x1 + 32, lx2 = x2 - 32;
          if (interact === 'attract') {
            arrows = `<line x1="${x1 + 32}" y1="${y}" x2="${x1 + 32 + flen}" y2="${y}" stroke="#d8f24f" stroke-width="3" marker-end="url(#mL)"/><line x1="${x2 - 32}" y1="${y}" x2="${x2 - 32 - flen}" y2="${y}" stroke="#d8f24f" stroke-width="3" marker-end="url(#mL)"/>`;
          } else {
            arrows = `<line x1="${x1 - 30}" y1="${y}" x2="${x1 - 30 - flen}" y2="${y}" stroke="#ff6d42" stroke-width="3" marker-end="url(#mO)"/><line x1="${x2 + 30}" y1="${y}" x2="${x2 + 30 + flen}" y2="${y}" stroke="#ff6d42" stroke-width="3" marker-end="url(#mO)"/>`;
          }
        }
        const sgn = (q) => (q > 0 ? '+' : q < 0 ? '−' : '0');
        const colA = v.q1 >= 0 ? '#ff6d42' : '#6b82ff', colB = v.q2 >= 0 ? '#ff6d42' : '#6b82ff';
        const svg = board(`
          <line x1="40" y1="${y + 36}" x2="420" y2="${y + 36}" stroke="#f4f0e6" stroke-opacity=".22" stroke-width="1.8" stroke-dasharray="4 6"/>
          <line x1="${x1}" y1="${y + 36}" x2="${x1}" y2="${y + 52}" stroke="#f4f0e6" stroke-opacity=".4" stroke-width="1.8"/>
          <line x1="${x2}" y1="${y + 36}" x2="${x2}" y2="${y + 52}" stroke="#f4f0e6" stroke-opacity=".4" stroke-width="1.8"/>
          ${arrows}
          <circle cx="${x1}" cy="${y}" r="25" fill="${colA}" stroke="#14151a" stroke-width="3"/>
          <circle cx="${x2}" cy="${y}" r="25" fill="${colB}" stroke="#14151a" stroke-width="3"/>
          ${label(x1, y + 7, sgn(v.q1), '#17181c', 22, 'middle', 800)}
          ${label(x2, y + 7, sgn(v.q2), '#17181c', 22, 'middle', 800)}
          ${label(x1, y + 72, 'q₁ = ' + fn(v.q1, 1) + ' мкКл', '#f4f0e6', 12, 'middle')}
          ${label(x2, y + 72, 'q₂ = ' + fn(v.q2, 1) + ' мкКл', '#f4f0e6', 12, 'middle')}
          ${label(cx, y - 48, 'r = ' + fn(v.r, 0) + ' см', '#8ea0ff', 12.5, 'middle')}
          <rect x="162" y="232" width="136" height="32" rx="16" fill="#1b1e25" stroke="#f4f0e6" stroke-opacity=".2" stroke-width="1.5"/>
          ${label(230, 252, interact === 'none' ? 'заряд равен нулю' : (interact === 'attract' ? 'притягиваются' : 'отталкиваются') + ' · F = ' + fn(F, 2) + ' Н', interact === 'attract' ? '#d8f24f' : '#ff9b6b', 11.5, 'middle')}
        `);
        return {
          svg,
          out: [
            { label: 'Сила взаимодействия F', value: fn(F, 3), unit: 'Н' },
            { label: 'Расстояние r', value: fn(r, 2), unit: 'м' },
            { label: 'Произведение |q₁·q₂|', value: fn(Math.abs(v.q1 * v.q2), 1), unit: '(мкКл)²' },
            { label: 'Характер взаимодействия', value: interact === 'none' ? 'Нет взаимодействия' : interact === 'attract' ? 'Притяжение' : 'Отталкивание', unit: '' },
          ],
          note: 'Одноимённые заряды отталкиваются, разноимённые — притягиваются. Уменьши расстояние вдвое — сила вырастет в 4 раза, ведь она обратно пропорциональна r².',
        };
      }
    },

    /* 9. Радиоактивный распад */
    nuclear: {
      title: 'Закон радиоактивного распада',
      formula: 'N = N₀ · 2^(−t / T₁/₂)',
      controls: [
        { key: 'iso', label: 'Изотоп', type: 'select', value: 10, options: [{ v: 10, l: 'Учебный образец — T½ = 10 с' }, { v: 8, l: 'Йод-131 — T½ ≈ 8 суток' }, { v: 3.8, l: 'Радон-222 — T½ ≈ 3,8 суток' }, { v: 5730, l: 'Углерод-14 — T½ ≈ 5730 лет' }] },
        { key: 't', label: 'Прошло периодов t / T½', min: 0, max: 8, step: 0.25, value: 2 },
      ],
      compute(v) {
        const n = v.t, frac = Math.pow(2, -n), pct = frac * 100, decayed = (1 - frac) * 100;
        const halfNames = { 10: '10 с', 8: '8 суток', 3.8: '3,8 суток', 5730: '5730 лет' };
        const cells = [];
        const decayedCount = Math.round(60 * (1 - frac));
        for (let i = 0; i < 60; i++) {
          const col = i % 10, row = Math.floor(i / 10);
          const x = 44 + col * 18.5, y = 66 + row * 29;
          const isDecayed = ((i * 7) % 60) < decayedCount;
          cells.push(isDecayed
            ? `<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#f4f0e6" stroke-opacity=".38" stroke-width="1.6" stroke-dasharray="2 3"/>`
            : `<circle cx="${x}" cy="${y}" r="6.5" fill="#ff6d42" stroke="#14151a" stroke-width="1.6"/>`);
        }
        const chart = [];
        const cx0 = 274, cy0 = 58, cw = 152, ch = 170;
        for (let i = 0; i <= 64; i++) {
          const tt = i / 64 * 8, ff = Math.pow(2, -tt);
          chart.push(`${i === 0 ? 'M' : 'L'}${(cx0 + tt / 8 * cw).toFixed(1)} ${(cy0 + (1 - ff) * ch).toFixed(1)}`);
        }
        const mx = cx0 + n / 8 * cw, my = cy0 + (1 - frac) * ch;
        const svg = board(`
          ${cells.join('')}
          ${label(44, 44, 'Ядра вещества (60 шт.)', '#f4f0e6', 12, 'start', 500)}
          <line x1="${cx0}" y1="${cy0 + ch}" x2="${cx0 + cw + 8}" y2="${cy0 + ch}" stroke="#f4f0e6" stroke-opacity=".45" stroke-width="2"/>
          <line x1="${cx0}" y1="${cy0 - 4}" x2="${cx0}" y2="${cy0 + ch}" stroke="#f4f0e6" stroke-opacity=".45" stroke-width="2"/>
          <path d="${chart.join(' ')}" fill="none" stroke="#8ea0ff" stroke-width="3" stroke-linecap="round"/>
          <line x1="${mx.toFixed(1)}" y1="${cy0 + ch}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#d8f24f" stroke-width="1.8" stroke-dasharray="4 4"/>
          <line x1="${cx0}" y1="${my.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#d8f24f" stroke-width="1.8" stroke-dasharray="4 4"/>
          <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="6" fill="#d8f24f" stroke="#14151a" stroke-width="2"/>
          ${label(cx0 + cw, cy0 + ch + 20, 't / T½', '#f4f0e6', 11, 'end', 500)}
          ${label(cx0, cy0 - 12, 'N / N₀', '#f4f0e6', 11, 'start', 500)}
          ${label(cx0 + cw, cy0 + 2, '100%', '#f4f0e6', 10, 'end', 500)}
          ${label(cx0 - 6, cy0 + ch + 4, '0', '#f4f0e6', 10, 'end', 500)}
        `);
        return {
          svg,
          out: [
            { label: 'Осталось ядер', value: fn(pct, 2), unit: '%' },
            { label: 'Распалось', value: fn(decayed, 2), unit: '%' },
            { label: 'Прошло периодов полураспада', value: fn(n, 2), unit: '' },
            { label: 'Период полураспада', value: halfNames[v.iso] || '', unit: '' },
          ],
          note: 'Через каждый период полураспада остаётся вдвое меньше ядер. Распад — случайный процесс для каждого отдельного ядра, но для большого числа ядер закон выполняется точно.',
        };
      }
    },

    /* 10. Баллистика */
    ballistics: {
      title: 'Движение тела, брошенного под углом к горизонту',
      formula: 'L = v₀²·sin(2α) / g  ·  H = v₀²·sin²α / (2g)  ·  t = 2v₀·sinα / g',
      controls: [
        { key: 'v0', label: 'Начальная скорость v₀', min: 5, max: 40, step: 1, value: 20, unit: 'м/с' },
        { key: 'a', label: 'Угол броска α', min: 10, max: 80, step: 1, value: 40, unit: '°' },
        { key: 'g', label: 'Планета', type: 'select', value: 9.8, options: [{ v: 9.8, l: 'Земля — g = 9,8 м/с²' }, { v: 1.62, l: 'Луна — g = 1,62 м/с²' }, { v: 3.72, l: 'Марс — g = 3,72 м/с²' }] },
      ],
      compute(v) {
        const a = rad(v.a), vx = v.v0 * Math.cos(a), vy = v.v0 * Math.sin(a);
        const g = v.g, t = 2 * vy / g, L = vx * t, H = vy * vy / (2 * g);
        const s = Math.min(300 / Math.max(L, 1), 142 / Math.max(H, 0.25), 70);
        const x0 = 62, y0 = 236, ex = x0 + L * s, hpx = H * s;
        const cxq = x0 + (ex - x0) / 2, cyq = y0 - 2 * hpx;
        const dur = clamp(t, 0.9, 6);
        const path = `M${x0} ${y0} Q${cxq.toFixed(1)} ${cyq.toFixed(1)} ${ex.toFixed(1)} ${y0}`;
        const svg = board(`
          <line x1="34" y1="236" x2="432" y2="236" stroke="#f4f0e6" stroke-opacity=".5" stroke-width="2.2"/>
          <line x1="${x0}" y1="236" x2="${x0}" y2="40" stroke="#f4f0e6" stroke-opacity=".35" stroke-width="2"/>
          <path d="${path}" fill="none" stroke="#ff6d42" stroke-width="2.6" stroke-dasharray="7 6" stroke-linecap="round"/>
          <line x1="${x0}" y1="${y0 - 22}" x2="${(x0 + 42 * Math.cos(a)).toFixed(1)}" y2="${(y0 - 22 - 42 * Math.sin(a)).toFixed(1)}" stroke="#d8f24f" stroke-width="3.2" marker-end="url(#mL)"/>
          ${label((x0 + 48 * Math.cos(a)).toFixed(1), (y0 - 12 - 48 * Math.sin(a)).toFixed(1), 'v₀', '#d8f24f', 12.5)}
          <line x1="${cxq.toFixed(1)}" y1="${y0}" x2="${cxq.toFixed(1)}" y2="${(y0 - hpx).toFixed(1)}" stroke="#8ea0ff" stroke-width="1.8" stroke-dasharray="4 5"/>
          <line x1="${cxq.toFixed(1)}" y1="${(y0 - hpx).toFixed(1)}" x2="${(ex + 10).toFixed(1)}" y2="${(y0 - hpx).toFixed(1)}" stroke="#8ea0ff" stroke-width="1.8" stroke-dasharray="4 5"/>
          ${label((ex + 12).toFixed(1), (y0 - hpx + 4).toFixed(1), 'H = ' + fn(H, 1) + ' м', '#b8c6ff', 12)}
          ${label(((x0 + ex) / 2).toFixed(1), 256, 'L = ' + fn(L, 1) + ' м', '#ff8f6b', 12.5, 'middle')}
          <circle r="7" fill="#ff6d42" stroke="#14151a" stroke-width="2.2"><animateMotion dur="${dur.toFixed(2)}s" repeatCount="indefinite" path="${path}"/></circle>
          ${label(40, 34, 'α = ' + v.a + '°  ·  v₀ = ' + v.v0 + ' м/с', '#f4f0e6', 12, 'start', 500)}
        `);
        return {
          svg,
          out: [
            { label: 'Дальность полёта L', value: fn(L, 2), unit: 'м' },
            { label: 'Максимальная высота H', value: fn(H, 2), unit: 'м' },
            { label: 'Время полёта t', value: fn(t, 2), unit: 'с' },
            { label: 'Проекции скорости vₓ, vᵧ', value: fn(vx, 1) + ' / ' + fn(vy, 1), unit: 'м/с' },
          ],
          note: 'Горизонтальная проекция скорости постоянна, а вертикальная равномерно уменьшается под действием силы тяжести. Максимальная дальность при прочих равных достигается при угле 45°.',
        };
      }
    },

    /* 11. Интерференция */
    interference: {
      title: 'Интерференция волн',
      formula: 'A = √(A₁² + A₂² + 2·A₁·A₂·cos Δφ)  ·  max при Δφ = 0, min при Δφ = π',
      controls: [
        { key: 'dphi', label: 'Разность фаз Δφ', min: 0, max: 360, step: 10, value: 0, unit: '°' },
        { key: 'a2', label: 'Амплитуда второй волны A₂', min: 0.2, max: 1.5, step: 0.1, value: 1 },
      ],
      compute(v) {
        const ph = rad(v.dphi), a1 = 1, a2 = v.a2;
        const A = Math.sqrt(a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(ph));
        const Amax = a1 + a2;
        const pct = A / Amax * 100;
        const wave = (amp, phase, base, color) => {
          const pts = [];
          for (let x = 0; x <= 360; x += 4) {
            const y = base - amp * Math.sin(x / 360 * Math.PI * 4 + phase);
            pts.push(`${x === 0 ? 'M' : 'L'}${(48 + x).toFixed(1)} ${y.toFixed(1)}`);
          }
          return `<path d="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
        };
        const scale = 20;
        const sumPts = [];
        for (let x = 0; x <= 360; x += 4) {
          const y = 216 - scale * (a1 * Math.sin(x / 360 * Math.PI * 4) + a2 * Math.sin(x / 360 * Math.PI * 4 + ph));
          sumPts.push(`${x === 0 ? 'M' : 'L'}${(48 + x).toFixed(1)} ${y.toFixed(1)}`);
        }
        const svg = board(`
          <line x1="38" y1="72" x2="430" y2="72" stroke="#f4f0e6" stroke-opacity=".2" stroke-dasharray="3 6"/>
          <line x1="38" y1="142" x2="430" y2="142" stroke="#f4f0e6" stroke-opacity=".2" stroke-dasharray="3 6"/>
          <line x1="38" y1="216" x2="430" y2="216" stroke="#f4f0e6" stroke-opacity=".35" stroke-width="1.8"/>
          ${wave(scale * a1, 0, 72, '#8ea0ff')}
          ${wave(scale * a2, ph, 142, '#ff6d42')}
          <path d="${sumPts.join(' ')}" fill="none" stroke="#d8f24f" stroke-width="3.6" stroke-linecap="round"/>
          ${label(44, 36, 'Волна 1 · амплитуда A₁', '#b8c6ff', 11.5, 'start', 500)}
          ${label(390, 108, 'Волна 2 · A₂ = ' + fn(a2, 1), '#ff9b6b', 11.5, 'end', 500)}
          ${label(44, 264, 'Результат сложения · A = ' + fn(A, 2) + ' A₁ (' + Math.round(pct) + '%)', '#d8f24f', 12.5, 'start', 600)}
        `);
        const nearMax = pct > 96, nearMin = pct < 12;
        return {
          svg,
          out: [
            { label: 'Амплитуда результирующей волны', value: fn(A, 2), unit: '× A₁' },
            { label: 'Доля от максимума', value: fn(pct, 1), unit: '%' },
            { label: 'Разность фаз Δφ', value: fn(v.dphi, 0), unit: '°' },
            { label: 'Тип интерференции', value: nearMax ? 'Максимум (усиление)' : nearMin ? 'Минимум (гашение)' : 'Промежуточный случай', unit: '' },
          ],
          note: nearMax ? 'Волны приходят в фазе: гребни совпадают с гребнями — амплитуды складываются. Это интерференционный максимум.' : nearMin ? 'Волны приходят в противофазе: гребни встречаются со впадинами — волны гасят друг друга. Это интерференционный минимум.' : 'Сдвиг фаз между крайними случаями: результирующая амплитуда между максимумом и минимумом. Попробуй Δφ = 0° и 180°.',
        };
      }
    },
  };

  const ALL = Object.keys(LABS);
  const state = {};

  function controlHtml(labId, c, val) {
    if (c.type === 'select') {
      return `<label class="lab-control">
        <span class="lab-control-label">${h(c.label)}</span>
        <select class="select lab-select" data-lab-input="${c.key}">${c.options.map((o) => `<option value="${o.v}" ${String(o.v) === String(val) ? 'selected' : ''}>${h(o.l)}</option>`).join('')}</select>
      </label>`;
    }
    return `<label class="lab-control">
      <div class="between"><span class="lab-control-label">${h(c.label)}</span><output class="lab-value mono" data-lab-out="${c.key}">${h(fn(val, 2))}${c.unit ? ' ' + h(c.unit) : ''}</output></div>
      <input class="lab-range" type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${val}" data-lab-input="${c.key}" />
    </label>`;
  }

  function stageHtml(labId) {
    const cfg = LABS[labId], v = state[labId];
    const res = cfg.compute(v);
    return `${res.svg}
      <div class="lab-readouts">${res.out.map((o) => `<div class="lab-readout"><span>${h(o.label)}</span><b>${h(String(o.value))}${o.unit ? ` <small>${h(o.unit)}</small>` : ''}</b></div>`).join('')}</div>
      <div class="callout callout-info lab-note">${FZ.icon('lightbulb', 18)}<div>${h(res.note || '')}</div></div>`;
  }

  FZ.Labs = {
    has: (id) => !!LABS[id],
    shell(labId) {
      const cfg = LABS[labId];
      if (!cfg) return '';
      state[labId] = {};
      cfg.controls.forEach((c) => { state[labId][c.key] = c.value; });
      const res = cfg.compute(state[labId]);
      return `<div class="lab-layout" data-lab-id="${labId}">
        <div class="lab-side">
          <div class="lab-controls">${cfg.controls.map((c) => controlHtml(labId, c, c.value)).join('')}</div>
          <div class="callout callout-tip lab-formula">${FZ.icon('sparkles', 18)}<div class="mono">${h(cfg.formula)}</div></div>
        </div>
        <div class="lab-stage" data-lab-stage>${res.svg}<div class="lab-readouts">${res.out.map((o) => `<div class="lab-readout"><span>${h(o.label)}</span><b>${h(String(o.value))}${o.unit ? ` <small>${h(o.unit)}</small>` : ''}</b></div>`).join('')}</div><div class="callout callout-info lab-note">${FZ.icon('lightbulb', 18)}<div>${h(res.note || '')}</div></div></div>
      </div>`;
    },
    mount(labId, root) {
      const cfg = LABS[labId];
      if (!cfg) return;
      if (!state[labId]) { state[labId] = {}; cfg.controls.forEach((c) => { state[labId][c.key] = c.value; }); }
      const stage = root.querySelector('[data-lab-stage]');
      function update(key, c) {
        const v = state[labId];
        if (key) {
          const out = root.querySelector(`[data-lab-out="${key}"]`);
          if (out && c) out.textContent = fn(v[key], 2) + (c.unit ? ' ' + c.unit : '');
        }
        const res = cfg.compute(v);
        stage.innerHTML = `${res.svg}<div class="lab-readouts">${res.out.map((o) => `<div class="lab-readout"><span>${h(o.label)}</span><b>${h(String(o.value))}${o.unit ? ` <small>${h(o.unit)}</small>` : ''}</b></div>`).join('')}</div><div class="callout callout-info lab-note">${FZ.icon('lightbulb', 18)}<div>${h(res.note || '')}</div></div>`;
      }
      root.querySelectorAll('[data-lab-input]').forEach((inp) => {
        const key = inp.dataset.labInput;
        const c = cfg.controls.find((x) => x.key === key);
        const handler = () => { state[labId][key] = Number(inp.value); update(key, c); };
        inp.addEventListener('input', handler);
        inp.addEventListener('change', handler);
      });
    }
  };
})();
