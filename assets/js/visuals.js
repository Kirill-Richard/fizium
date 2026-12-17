/* ФИЗИУМ — визуализации интерактивных моделей инженерного каталога */
(function () {
  'use strict';
  const FZ = window.FZ, h = FZ.h;
  const fn = (v, d = 2) => FZ.fmtNum(v, d);
  const rad = (d) => d * Math.PI / 180;
  const deg = (r) => r * 180 / Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const ARCH = {
    buoyancy: 'fluid', hovercraft: 'fluid', hydraulic: 'fluid', suction: 'fluid', balloon: 'fluid', wing: 'fluid', lift: 'fluid',
    electric: 'circuit', capacitor: 'circuit', induction: 'circuit', magnetic: 'circuit', solar: 'circuit', absorption: 'circuit', electron: 'circuit', plasma: 'circuit', resonance: 'circuit', beam: 'circuit',
    optics: 'optics',
    thermal: 'thermal', gas: 'thermal', carnot: 'thermal', melting: 'thermal', humidity: 'thermal', pneumatic: 'thermal', fission: 'thermal', radiation: 'thermal',
    support: 'mech', lever: 'mech', elevator: 'mech', barometer: 'mech', thrust: 'mech', braking: 'mech', oscillator: 'mech', loop: 'mech', gimbal: 'mech',
    relativity: 'orbit',
    wave: 'waves', echo: 'waves', transmission: 'waves'
  };
  FZ.Visuals = {
    archetype: (kind) => ARCH[kind] || 'mech',
    svg(dev, vals, res) {
      const kind = dev.model.kind;
      const arch = ARCH[kind] || 'mech';
      const R = res.readings || [];
      const lvl = clamp(res.level === undefined ? 0.5 : res.level, 0, 1);
      const rv = (i, d = 2) => R[i] ? fn(R[i].value, d) + (R[i].unit ? ' ' + R[i].unit : '') : '—';
      const board = (inner, defs = '') => `<svg class="model-svg" viewBox="0 0 460 270" role="img" aria-label="Схема работы устройства: ${FZ.attr(dev.title)}">
        <defs>
          <pattern id="mGrid" width="23" height="23" patternUnits="userSpaceOnUse"><path d="M23 0H0V23" fill="none" stroke="#f4f0e6" stroke-opacity=".06"/></pattern>
          <marker id="mvO" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto"><path d="M0 0L7 3.2L0 6.4z" fill="#ff6d42"/></marker>
          <marker id="mvL" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto"><path d="M0 0L7 3.2L0 6.4z" fill="#d8f24f"/></marker>
          <marker id="mvB" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto"><path d="M0 0L7 3.2L0 6.4z" fill="#8ea0ff"/></marker>
          <marker id="mvW" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto"><path d="M0 0L7 3.2L0 6.4z" fill="#f4f0e6"/></marker>
          ${defs}
        </defs>
        <rect width="460" height="270" rx="18" fill="#14151a"/><rect width="460" height="270" rx="18" fill="url(#mGrid)"/>
        ${inner}
      </svg>`;
      const label = (x, y, text, color = '#f4f0e6', size = 12, anchor = 'start', weight = 600) =>
        `<text x="${x}" y="${y}" font-family="JetBrains Mono, monospace" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${FZ.h(text)}</text>`;

      /* ---------- 1. жидкость / газ / поток ---------- */
      if (arch === 'fluid') {
        const names = { buoyancy: 'Плавучесть', hovercraft: 'Воздушная подушка', hydraulic: 'Гидравлика', suction: 'Поток воздуха', balloon: 'Аэростат', wing: 'Подъёмная сила крыла', lift: 'Винты дрона' };
        const isAir = ['hovercraft', 'suction', 'balloon', 'wing', 'lift'].includes(kind);
        const fluidColor = isAir ? '#8ea0ff' : '#3f6fff';
        const level = clamp(vals[0] / (dev.model.parameters[0].max || 1), 0.25, 0.95);
        const objY = 214 - level * 88;
        let inner = `
          <rect x="104" y="60" width="238" height="176" rx="14" fill="none" stroke="#f4f0e6" stroke-width="3" stroke-opacity=".75"/>
          <rect x="107" y="112" width="232" height="121" rx="10" fill="${fluidColor}" opacity="${isAir ? 0.16 : 0.42}"/>
          <line x1="107" y1="112" x2="339" y2="112" stroke="${isAir ? '#8ea0ff' : '#7fb0ff'}" stroke-width="2.4"/>
        `;
        if (kind === 'balloon') {
          inner += `<g class="float-soft"><ellipse cx="223" cy="${(150 - lvl * 26).toFixed(1)}" rx="45" ry="52" fill="#ff6d42" stroke="#14151a" stroke-width="3"/><path d="M223 ${(202 - lvl * 26).toFixed(1)} l-10 30 h20 z" fill="#d8f24f" stroke="#14151a" stroke-width="2.4"/><line x1="223" y1="${(202 - lvl * 26).toFixed(1)}" x2="223" y2="236" stroke="#f4f0e6" stroke-width="2" stroke-dasharray="4 4"/></g>`;
        } else if (kind === 'lift') {
          inner += `<g class="float-soft"><rect x="176" y="${Object.prototype.toString ? '96' : '96'}" width="94" height="34" rx="12" fill="#d8f24f" stroke="#14151a" stroke-width="3"/><line x1="164" y1="102" x2="282" y2="102" stroke="#f4f0e6" stroke-width="4" stroke-linecap="round"/><line x1="223" y1="130" x2="223" y2="154" stroke="#f4f0e6" stroke-width="2.5"/><rect x="203" y="154" width="40" height="22" rx="6" fill="#ff6d42" stroke="#14151a" stroke-width="2.5"/></g>`;
        } else if (kind === 'hydraulic') {
          inner = `<rect x="64" y="96" width="60" height="118" rx="10" fill="#1b1e25" stroke="#f4f0e6" stroke-width="2.6" stroke-opacity=".8"/><rect x="300" y="72" width="96" height="142" rx="10" fill="#1b1e25" stroke="#f4f0e6" stroke-width="2.6" stroke-opacity=".8"/><rect x="67" y="150" width="54" height="61" fill="#3f6fff" opacity=".5"/><rect x="303" y="132" width="90" height="79" fill="#3f6fff" opacity=".5"/><line x1="124" y1="150" x2="300" y2="132" stroke="#3f6fff" stroke-width="5" opacity=".7"/><rect x="68" y="${(112 + lvl * 26).toFixed(1)}" width="52" height="12" rx="3" fill="#d8f24f" stroke="#14151a" stroke-width="2"/><line x1="94" y1="${(112 + lvl * 26).toFixed(1)}" x2="94" y2="62" stroke="#f4f0e6" stroke-width="4" stroke-linecap="round"/><rect x="304" y="${(84 + lvl * 26).toFixed(1)}" width="88" height="13" rx="3" fill="#ff6d42" stroke="#14151a" stroke-width="2"/><line x1="348" y1="${(84 + lvl * 26).toFixed(1)}" x2="348" y2="44" stroke="#f4f0e6" stroke-width="4" stroke-linecap="round"/>`;
        } else {
          const bx = 184, bw = 78, bh = kind === 'wing' ? 24 : 62;
          inner += `<g class="float-soft"><rect x="${bx}" y="${kind === 'wing' ? 108 : objY.toFixed(1)}" width="${bw}" height="${bh}" rx="${kind === 'wing' ? 20 : 9}" fill="#ff6d42" stroke="#14151a" stroke-width="3"/>`;
          if (isAir) inner += `<g fill="#8ea0ff" opacity=".85"><circle class="lab-jitter" cx="120" cy="132" r="3.4" style="animation-duration:1.2s"/><circle class="lab-jitter" cx="98" cy="176" r="3.4" style="animation-duration:1.5s;animation-delay:-.4s"/><circle class="lab-jitter" cx="88" cy="212" r="3.4" style="animation-duration:1.3s;animation-delay:-.8s"/><circle class="lab-jitter" cx="130" cy="222" r="3.4" style="animation-duration:1.7s;animation-delay:-.2s"/></g>`;
          inner += `<line x1="${bx + 12}" y1="${kind === 'wing' ? 120 : objY + 14}" x2="${bx + bw - 12}" y2="${kind === 'wing' ? 120 : objY + 14}" stroke="#14151a" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/></g>`;
          inner += `<line x1="${bx + bw + 14}" y1="${(kind === 'wing' ? 120 : objY + 22).toFixed(1)}" x2="${bx + bw + 14}" y2="${(kind === 'wing' ? 84 : objY - 6).toFixed(1)}" stroke="#d8f24f" stroke-width="3.2" marker-end="url(#mvL)"/><line x1="${bx - 14}" y1="${(kind === 'wing' ? 120 : objY + 40).toFixed(1)}" x2="${bx - 14}" y2="${(kind === 'wing' ? 156 : objY + 76).toFixed(1)}" stroke="#ff6d42" stroke-width="3.2" marker-end="url(#mvO)"/>`;
        }
        inner += `<rect x="24" y="22" width="176" height="28" rx="14" fill="#1c1f26" stroke="#f4f0e6" stroke-opacity=".22"/><circle cx="40" cy="36" r="4.5" fill="${res.meets ? '#d8f24f' : '#ff6d42'}"/>${label(52, 40.5, names[kind] || 'Модель', '#f4f0e6', 11.5)}`;
        inner += `<rect x="24" y="228" width="72" height="26" rx="13" fill="#1c1f26" stroke="#d8f24f" stroke-opacity=".5"/><circle cx="38" cy="241" r="4" fill="#d8f24f"/>${label(48, 245, 'F↑ ' + (R[0] ? fn(R[0].value, 1) + ' ' + R[0].unit : ''), '#d8f24f', 10.5)}`;
        inner += `<rect x="380" y="228" width="64" height="26" rx="13" fill="#1c1f26" stroke="#ff6d42" stroke-opacity=".5"/><circle cx="394" cy="241" r="4" fill="#ff6d42"/>${label(404, 245, (R[1] ? fn(R[1].value, 1) : '—') + ' ' + (R[1] ? R[1].unit : ''), '#ff8f6b', 10.5)}`;
        return board(inner);
      }

      /* ---------- 2. электричество / оптика-волны-частицы ---------- */
      if (arch === 'circuit') {
        const names = { electric: 'Электрическая цепь', capacitor: 'Конденсатор', induction: 'Электромагнитная индукция', magnetic: 'Сила Ампера', solar: 'Солнечная панель', absorption: 'Оптический датчик', electron: 'Электронный пучок', plasma: 'Плазма', resonance: 'Магнитный резонанс', beam: 'Лазерный луч' };
        const glow = lvl.toFixed(2);
        let inner = '';
        if (kind === 'solar') {
          inner += `<circle cx="86" cy="78" r="24" fill="#ffd84a" stroke="#14151a" stroke-width="2.6"/><g stroke="#ffd84a" stroke-width="2.6" stroke-linecap="round"><line x1="86" y1="36" x2="86" y2="46"/><line x1="86" y1="110" x2="86" y2="120"/><line x1="44" y1="78" x2="54" y2="78"/><line x1="118" y1="78" x2="128" y2="78"/><line x1="58" y1="50" x2="65" y2="57"/><line x1="107" y1="99" x2="114" y2="106"/></g>`;
          inner += `<g transform="rotate(-10 270 140)"><rect x="168" y="72" width="210" height="132" rx="12" fill="#172a5c" stroke="#f4f0e6" stroke-width="3"/><g stroke="#8ea0ff" stroke-width="2"><line x1="238" y1="74" x2="238" y2="202"/><line x1="308" y1="74" x2="308" y2="202"/><line x1="170" y1="116" x2="376" y2="116"/><line x1="170" y1="160" x2="376" y2="160"/></g><rect x="170" y="74" width="206" height="128" rx="10" fill="#d8f24f" opacity="${(glow * 0.35).toFixed(2)}"/></g>`;
        } else if (kind === 'plasma') {
          inner += `<ellipse cx="230" cy="140" rx="126" ry="72" fill="none" stroke="#f4f0e6" stroke-opacity=".7" stroke-width="3"/><ellipse cx="230" cy="140" rx="126" ry="72" fill="none" stroke="#ff6d42" stroke-width="${(3 + glow * 5).toFixed(1)}" opacity="${(0.3 + glow * 0.6).toFixed(2)}"/><ellipse cx="230" cy="140" rx="94" ry="48" fill="#ff6d42" opacity="${(0.12 + glow * 0.25).toFixed(2)}"/><g fill="#d8f24f"><circle class="lab-jitter" cx="160" cy="128" r="4" style="animation-duration:1.1s"/><circle class="lab-jitter" cx="220" cy="160" r="4" style="animation-duration:1.4s;animation-delay:-.3s"/><circle class="lab-jitter" cx="282" cy="124" r="4" style="animation-duration:1.2s;animation-delay:-.6s"/><circle class="lab-jitter" cx="256" cy="168" r="4" style="animation-duration:1.5s;animation-delay:-.9s"/><circle class="lab-jitter" cx="194" cy="112" r="4" style="animation-duration:1.3s;animation-delay:-.2s"/></g>`;
        } else if (kind === 'beam') {
          inner += `<rect x="52" y="118" width="88" height="44" rx="10" fill="#22262e" stroke="#f4f0e6" stroke-width="2.8"/><rect x="62" y="130" width="26" height="20" rx="5" fill="#ff6d42"/><line x1="140" y1="140" x2="330" y2="140" stroke="#ff6d42" stroke-width="${(4 + glow * 7).toFixed(1)}" opacity=".9"/><line x1="140" y1="140" x2="330" y2="140" stroke="#fff3c4" stroke-width="2"/><ellipse cx="330" cy="140" rx="${(6 + glow * 8).toFixed(1)}" ry="30" fill="#ff6d42" opacity=".55"/><rect x="336" y="104" width="72" height="72" rx="10" fill="#2a2d35" stroke="#f4f0e6" stroke-width="2.4"/>`;
        } else if (kind === 'capacitor') {
          inner += `<rect x="128" y="82" width="76" height="112" rx="10" fill="#8ea0ff" opacity=".5" stroke="#f4f0e6" stroke-width="2.8"/><rect x="256" y="82" width="76" height="112" rx="10" fill="#ff6d42" opacity=".6" stroke="#f4f0e6" stroke-width="2.8"/><g stroke="#d8f24f" stroke-width="2.2" stroke-linecap="round" opacity="${(0.4 + glow * 0.6).toFixed(2)}">${[0, 1, 2, 3, 4].map((i) => `<line x1="210" y1="${98 + i * 20}" x2="250" y2="${98 + i * 20}" marker-end="url(#mvL)"/>`).join('')}</g>${label(230, 56, 'E', '#d8f24f', 13, 'middle')}${label(230, 228, 'C = ε₀εS / d', '#f4f0e6', 12, 'middle', 500)}`;
        } else if (kind === 'induction') {
          inner += `<rect x="118" y="86" width="120" height="104" rx="12" fill="none" stroke="#ff6d42" stroke-width="3"/><g fill="#ff6d42"><circle cx="138" cy="110" r="4"/><circle cx="138" cy="134" r="4"/><circle cx="138" cy="158" r="4"/><circle cx="158" cy="176" r="4"/><circle cx="182" cy="176" r="4"/><circle cx="204" cy="176" r="4"/><circle cx="224" cy="158" r="4"/><circle cx="224" cy="134" r="4"/><circle cx="224" cy="110" r="4"/><circle cx="206" cy="96" r="4"/><circle cx="184" cy="96" r="4"/><circle cx="162" cy="96" r="4"/></g><line x1="284" y1="72" x2="284" y2="204" stroke="#8ea0ff" stroke-width="5" stroke-linecap="round" opacity="${(0.35 + glow * 0.65).toFixed(2)}"/><path d="M304 84 q20 22 0 44 q-20 22 0 44" fill="none" stroke="#8ea0ff" stroke-width="2.6" stroke-dasharray="5 5"/><line x1="252" y1="138" x2="276" y2="138" stroke="#d8f24f" stroke-width="2.6" marker-end="url(#mvL)"/>`;
        } else if (kind === 'magnetic') {
          inner += `<rect x="84" y="70" width="86" height="122" rx="14" fill="#8ea0ff" opacity=".55" stroke="#f4f0e6" stroke-width="2.8"/><rect x="290" y="70" width="86" height="122" rx="14" fill="#ff6d42" opacity=".6" stroke="#f4f0e6" stroke-width="2.8"/>${label(127, 138, 'N', '#14151a', 26, 'middle', 800)}${label(333, 138, 'S', '#14151a', 26, 'middle', 800)}<line x1="170" y1="132" x2="290" y2="132" stroke="#f4f0e6" stroke-width="6" stroke-linecap="round"/><g stroke="#d8f24f" stroke-width="2.6" marker-end="url(#mvL)" opacity="${(0.5 + glow * 0.5).toFixed(2)}"><line x1="190" y1="116" x2="240" y2="116"/><line x1="210" y1="148" x2="260" y2="148"/></g>${label(230, 226, 'F = B·I·l·sin α', '#f4f0e6', 12, 'middle', 500)}`;
        } else if (kind === 'absorption') {
          inner += `<rect x="92" y="74" width="64" height="122" rx="26" fill="#ffd2b8" stroke="#f4f0e6" stroke-width="2.8"/><line x1="30" y1="108" x2="86" y2="108" stroke="#ff6d42" stroke-width="4"/><line x1="30" y1="164" x2="86" y2="164" stroke="#8ea0ff" stroke-width="4"/><line x1="170" y1="108" x2="300" y2="108" stroke="#ff6d42" stroke-width="${(1.5 + glow * 3).toFixed(1)}" opacity=".85"/><line x1="170" y1="164" x2="300" y2="164" stroke="#8ea0ff" stroke-width="${(1.5 + (1 - glow) * 3).toFixed(1)}" opacity=".85"/><rect x="306" y="88" width="94" height="96" rx="12" fill="#1c1f26" stroke="#f4f0e6" stroke-width="2.6"/><path d="M326 150 l14 -30 l14 24 l14 -40 l14 46" fill="none" stroke="#d8f24f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
        } else if (kind === 'electron') {
          inner += `<rect x="50" y="118" width="70" height="34" rx="8" fill="#22262e" stroke="#f4f0e6" stroke-width="2.6"/><line x1="120" y1="135" x2="330" y2="135" stroke="#8ea0ff" stroke-width="3" stroke-dasharray="8 6"/><path d="M170 135 Q 250 135 330 86" fill="none" stroke="#d8f24f" stroke-width="3.4" marker-end="url(#mvL)"/><g fill="#8ea0ff"><circle cx="156" cy="135" r="4"/><circle cx="200" cy="135" r="4"/><circle cx="250" cy="120" r="4"/><circle cx="296" cy="98" r="4"/></g><rect x="216" y="168" width="70" height="34" rx="8" fill="#ff6d42" opacity=".7"/><line x1="251" y1="168" x2="251" y2="150" stroke="#ff6d42" stroke-width="2.6" marker-end="url(#mvO)"/>${label(251, 190, 'B', '#17181c', 15, 'middle', 800)}`;
        } else if (kind === 'resonance') {
          inner += `<circle cx="230" cy="138" r="72" fill="#2d4bff" opacity=".2" stroke="#8ea0ff" stroke-width="2.2" stroke-dasharray="6 6"/><circle cx="230" cy="138" r="34" fill="#ff6d42" stroke="#14151a" stroke-width="3"/><circle cx="230" cy="138" r="6" fill="#d8f24f"/><g transform="rotate(${(lvl * 180).toFixed(0)} 230 138)"><line x1="230" y1="138" x2="230" y2="88" stroke="#d8f24f" stroke-width="3.4" marker-end="url(#mvL)"/></g><g stroke="#8ea0ff" stroke-width="2.4" fill="none" opacity="${(0.35 + glow * 0.65).toFixed(2)}"><path d="M334 108 q26 30 0 60"/><path d="M358 92 q42 46 0 92"/></g>${label(230, 236, 'f₀ = 42,58 · B МГц', '#f4f0e6', 12, 'middle', 500)}`;
        } else {
          inner += `<path d="M110 76 H344 Q356 76 356 88 V182 Q356 194 344 194 H100 Q88 194 88 182 V88 Q88 76 110 76 Z" fill="none" stroke="#f4f0e6" stroke-opacity=".35" stroke-width="3"/><g fill="#d8f24f">${[0, 1, 2, 3, 4, 5].map((i) => `<circle r="4"><animateMotion dur="${(1.8 - lvl * 1.1).toFixed(2)}s" begin="-${(i * 0.28).toFixed(2)}s" repeatCount="indefinite" path="M110 76 H344 Q356 76 356 88 V182 Q356 194 344 194 H100 Q88 194 88 182 V88 Q88 76 110 76 Z"/></circle>`).join('')}</g><rect x="182" y="176" width="96" height="36" rx="9" fill="#22262e" stroke="#f4f0e6" stroke-width="2.6"/><rect x="182" y="176" width="96" height="36" rx="9" fill="#ff6d42" opacity="${(lvl * 0.85).toFixed(2)}"/><g stroke="#f4f0e6" stroke-width="3" stroke-linecap="round"><line x1="56" y1="122" x2="90" y2="122"/><line x1="64" y1="140" x2="84" y2="140"/></g>${label(230, 221, 'R', '#f4f0e6', 11, 'middle', 500)}`;
        }
        inner += `<rect x="24" y="22" width="182" height="28" rx="14" fill="#1c1f26" stroke="#f4f0e6" stroke-opacity=".22"/><circle cx="40" cy="36" r="4.5" fill="${res.meets ? '#d8f24f' : '#ff6d42'}"/>${label(52, 40.5, names[kind] || 'Модель', '#f4f0e6', 11.5)}`;
        return board(inner);
      }

      /* ---------- 3. оптика ---------- */
      if (arch === 'optics') {
        const n1 = vals[0], n2 = vals[1], a = vals[2];
        const sinB = n1 / n2 * Math.sin(rad(a)), tir = sinB > 1, b = tir ? a : deg(Math.asin(sinB));
        const O = [230, 136], L = 142;
        const P0 = [O[0] - Math.sin(rad(a)) * L, O[1] - Math.cos(rad(a)) * L];
        const P2 = [O[0] + Math.sin(rad(b)) * L * 0.9, O[1] + Math.cos(rad(b)) * L * 0.9];
        const PR = [O[0] + Math.sin(rad(a)) * L * 0.86, O[1] - Math.cos(rad(a)) * L * 0.86];
        let inner = `<rect x="0" y="0" width="460" height="136" rx="18" fill="#1b2440" opacity=".85"/><rect x="0" y="136" width="460" height="134" fill="#1d2b28" opacity=".9"/><line x1="0" y1="136" x2="460" y2="136" stroke="#f4f0e6" stroke-width="2.5"/><line x1="230" y1="26" x2="230" y2="248" stroke="#f4f0e6" stroke-opacity=".5" stroke-width="1.8" stroke-dasharray="6 6"/><line x1="${P0[0].toFixed(1)}" y1="${P0[1].toFixed(1)}" x2="230" y2="136" stroke="#ff6d42" stroke-width="3.2" marker-end="url(#mvO)" marker-start="url(#mvO)"/>`;
        if (tir) inner += `<line x1="230" y1="136" x2="${PR[0].toFixed(1)}" y2="${PR[1].toFixed(1)}" stroke="#ff6d42" stroke-width="3.2" marker-end="url(#mvO)"/>`;
        else inner += `<line x1="230" y1="136" x2="${PR[0].toFixed(1)}" y2="${PR[1].toFixed(1)}" stroke="#8ea0ff" stroke-width="2.2" stroke-dasharray="7 6" marker-end="url(#mvB)"/><line x1="230" y1="136" x2="${P2[0].toFixed(1)}" y2="${P2[1].toFixed(1)}" stroke="#d8f24f" stroke-width="3" marker-end="url(#mvL)"/>${label((P2[0] + 10).toFixed(1), (P2[1] + 2).toFixed(1), 'β = ' + fn(b, 1) + '°', '#d8f24f', 12.5)}`;
        inner += `<circle cx="230" cy="136" r="5" fill="#f4f0e6"/>${label(42, 32, 'n₁ = ' + fn(n1, 2) + ' · α = ' + fn(a, 0) + '°', '#ff8f6b', 12.5)}${label(42, 256, 'n₂ = ' + fn(n2, 2), '#b8c6ff', 12.5)}${tir ? `<rect x="282" y="160" width="156" height="30" rx="15" fill="#3d1a19" stroke="#ff7a76" stroke-width="1.6"/>${label(360, 179, 'полное внутреннее отражение', '#ff9b97', 11, 'middle')}` : ''}`;
        inner += `<rect x="24" y="20" width="128" height="28" rx="14" fill="#1c1f26" stroke="#f4f0e6" stroke-opacity=".22"/><circle cx="40" cy="34" r="4.5" fill="${res.meets ? '#d8f24f' : '#ff6d42'}"/>${label(52, 38.5, 'Ход луча', '#f4f0e6', 11.5)}`;
        return board(inner);
      }

      /* ---------- 4. тепловые модели ---------- */
      if (arch === 'thermal') {
        const names = { thermal: 'Тепловой баланс', gas: 'Состояние газа', carnot: 'Тепловой двигатель', melting: 'Лазерное плавление', humidity: 'Влажность и точка росы', pneumatic: 'Сжатый воздух', fission: 'Деление ядра', radiation: 'Тепловое излучение' };
        let inner = '';
        if (kind === 'radiation') {
          inner += `<rect x="130" y="86" width="200" height="70" rx="14" fill="#ff6d42" opacity="${(0.35 + lvl * 0.6).toFixed(2)}" stroke="#14151a" stroke-width="3"/><g stroke="#ffd84a" stroke-width="3" fill="none" stroke-linecap="round" opacity="${(0.4 + lvl * 0.6).toFixed(2)}"><path d="M150 66 q18 -22 36 0 t36 0 t36 0 t36 0"/><path d="M160 46 q14 -16 28 0 t28 0 t28 0 t28 0" opacity=".6"/></g>${label(230, 128, 'T = ' + fn(vals[0], 0) + ' К', '#17181c', 15, 'middle', 800)}`;
        } else if (kind === 'melting') {
          inner += `<rect x="96" y="196" width="268" height="26" rx="8" fill="#2a2d35" stroke="#f4f0e6" stroke-width="2.4"/><g fill="#8ea0ff">${Array.from({ length: 14 }, (_, i) => `<circle cx="${118 + i * 17}" cy="${190 - (i % 3) * 4}" r="4"/>`).join('')}</g><rect x="60" y="58" width="76" height="34" rx="8" fill="#22262e" stroke="#f4f0e6" stroke-width="2.4"/><line x1="136" y1="75" x2="230" y2="176" stroke="#ff6d42" stroke-width="${(2.5 + lvl * 4).toFixed(1)}" opacity=".9"/><ellipse cx="230" cy="178" rx="${(14 + lvl * 16).toFixed(1)}" ry="9" fill="#ff6d42" opacity=".55"/>`;
        } else if (kind === 'carnot') {
          inner += `<rect x="66" y="158" width="118" height="64" rx="12" fill="#8ea0ff" opacity=".5" stroke="#f4f0e6" stroke-width="2.6"/>${label(125, 196, 'Tх = ' + fn(vals[1], 0) + ' К', '#f4f0e6', 11.5, 'middle')}<rect x="276" y="158" width="118" height="64" rx="12" fill="#ff6d42" opacity=".65" stroke="#f4f0e6" stroke-width="2.6"/>${label(335, 196, 'Tн = ' + fn(vals[0], 0) + ' К', '#17181c', 11.5, 'middle', 700)}<circle cx="230" cy="130" r="34" fill="#d8f24f" stroke="#14151a" stroke-width="3"/><g transform="rotate(${(lvl * 300 - 60).toFixed(0)} 230 130)"><line x1="230" y1="130" x2="230" y2="100" stroke="#14151a" stroke-width="4" stroke-linecap="round"/></g>${label(230, 144, 'η', '#14181c', 18, 'middle', 800)}<line x1="288" y1="176" x2="252" y2="150" stroke="#ff6d42" stroke-width="3" marker-end="url(#mvO)"/><line x1="214" y1="156" x2="180" y2="178" stroke="#8ea0ff" stroke-width="3" marker-end="url(#mvB)"/>`;
        } else if (kind === 'humidity') {
          inner += `<rect x="88" y="56" width="132" height="160" rx="16" fill="#1f2a3d" stroke="#f4f0e6" stroke-width="2.8"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${106 + (i % 3) * 36 + (i > 5 ? 16 : 0)} ${92 + Math.floor(i / 3) * 36} q8 12 0 18 q-8 -6 0 -18z" fill="#8ea0ff" opacity="${(0.25 + lvl * 0.7).toFixed(2)}"/>`).join('')}<rect x="268" y="86" width="112" height="108" rx="14" fill="#2a2d35" stroke="#f4f0e6" stroke-width="2.8"/><g fill="#8ea0ff" opacity="${(0.2 + lvl * 0.8).toFixed(2)}"><circle cx="300" cy="116" r="5"/><circle cx="344" cy="130" r="6"/><circle cx="318" cy="156" r="5"/><circle cx="354" cy="170" r="4"/></g>${label(230, 240, 'Tросы = ' + fn(Math.min(vals[0], vals[2]), 1) + ' °C', '#f4f0e6', 12, 'middle', 500)}`;
        } else if (kind === 'fission') {
          inner += `<circle cx="180" cy="130" r="64" fill="#ff6d42" opacity="${(0.2 + lvl * 0.5).toFixed(2)}" stroke="#f4f0e6" stroke-width="2.6"/>${Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return `<circle cx="${(180 + Math.cos(a) * (22 + lvl * 22)).toFixed(1)}" cy="${(130 + Math.sin(a) * (22 + lvl * 22)).toFixed(1)}" r="7" fill="${i % 2 ? '#d8f24f' : '#8ea0ff'}" stroke="#14151a" stroke-width="2"/>`; }).join('')}<line x1="246" y1="130" x2="318" y2="130" stroke="#d8f24f" stroke-width="3" stroke-dasharray="6 5" marker-end="url(#mvL)"/>${label(350, 122, 'E = Δm·c²', '#f4f0e6', 12, 'middle', 500)}${label(350, 144, '→ турбина', '#d8f24f', 11, 'middle', 500)}`;
        } else {
          const gasTop = 92;
          const dur = clamp(2.2 - lvl * 1.5, 0.5, 2.2).toFixed(2);
          inner += `<rect x="140" y="56" width="180" height="170" rx="14" fill="#1b1e25" stroke="#f4f0e6" stroke-width="3" stroke-opacity=".8"/><rect x="144" y="${gasTop}" width="172" height="${226 - gasTop}" rx="9" fill="#2d4bff" opacity=".24"/><g>${Array.from({ length: 12 }, (_, i) => `<circle class="lab-jitter" cx="${160 + (i * 37) % 140}" cy="${108 + (i * 53) % 104}" r="4.4" fill="${i % 3 === 0 ? '#d8f24f' : '#8ea0ff'}" style="animation-duration:${dur}s;animation-delay:-${(i * 0.19).toFixed(2)}s"/>`).join('')}</g><rect x="144" y="${gasTop - 13}" width="172" height="13" rx="4" fill="#d8f24f" stroke="#14151a" stroke-width="2"/><line x1="230" y1="${gasTop - 13}" x2="230" y2="34" stroke="#f4f0e6" stroke-width="4.5" stroke-linecap="round"/><g stroke="#ff6d42" stroke-width="2.6" stroke-linecap="round" opacity="${(0.35 + lvl * 0.65).toFixed(2)}"><path d="M330 220 q7 -8 0 -16"/><path d="M342 220 q7 -8 0 -16"/><path d="M354 220 q7 -8 0 -16"/></g>`;
        }
        inner += `<rect x="24" y="22" width="172" height="28" rx="14" fill="#1c1f26" stroke="#f4f0e6" stroke-opacity=".22"/><circle cx="40" cy="36" r="4.5" fill="${res.meets ? '#d8f24f' : '#ff6d42'}"/>${label(52, 40.5, names[kind] || 'Модель', '#f4f0e6', 11.5)}`;
        return board(inner);
      }

      /* ---------- 5. механика ---------- */
      if (arch === 'mech') {
        const names = { support: 'Опора и движение', lever: 'Рычажное звено', elevator: 'Кабина и противовес', barometer: 'Мембрана барометра', thrust: 'Тяга двигателя', braking: 'Импульс и торможение', oscillator: 'Датчик и резонанс', loop: 'Петля Нестерова', gimbal: 'Подвес камеры' };
        let inner = `<line x1="40" y1="218" x2="420" y2="218" stroke="#f4f0e6" stroke-opacity=".4" stroke-width="2.4" stroke-dasharray="3 7"/>`;
        if (kind === 'braking') {
          inner += `<rect x="158" y="154" width="130" height="44" rx="12" fill="#ff6d42" stroke="#14151a" stroke-width="3"/><rect x="184" y="132" width="70" height="34" rx="10" fill="#ff6d42" stroke="#14151a" stroke-width="3"/><circle cx="192" cy="202" r="16" fill="#1b1e25" stroke="#f4f0e6" stroke-width="3.4"/><circle cx="258" cy="202" r="16" fill="#1b1e25" stroke="#f4f0e6" stroke-width="3.4"/><line x1="150" y1="190" x2="88" y2="190" stroke="#d8f24f" stroke-width="3.4" marker-end="url(#mvL)"/>${label(92, 174, 'Fторм', '#d8f24f', 12)}`;
        } else if (kind === 'thrust') {
          inner += `<g class="float-soft"><path d="M230 48 q26 40 12 96 h-24 q-14 -56 12 -96z" fill="#f4f0e6" stroke="#14151a" stroke-width="3"/><path d="M218 144 h24 l10 26 h-44z" fill="#ff6d42" stroke="#14151a" stroke-width="2.6"/><path d="M222 176 q8 30 -6 48 M238 176 q-8 30 6 48" fill="none" stroke="#ffd84a" stroke-width="4" stroke-linecap="round" opacity="${(0.4 + lvl * 0.6).toFixed(2)}"/></g><line x1="230" y1="190" x2="230" y2="236" stroke="#ff6d42" stroke-width="3.4" marker-end="url(#mvO)"/><line x1="286" y1="120" x2="286" y2="64" stroke="#d8f24f" stroke-width="3.4" marker-end="url(#mvL)"/>${label(296, 88, 'Fтяги', '#d8f24f', 12)}`;
        } else if (kind === 'lever') {
          inner += `<polygon points="230,168 208,218 252,218" fill="#d8f24f" stroke="#14151a" stroke-width="2.6"/><g transform="rotate(${((lvl - 0.5) * 14).toFixed(1)} 230 168)"><line x1="76" y1="168" x2="384" y2="168" stroke="#f4f0e6" stroke-width="5" stroke-linecap="round"/><line x1="100" y1="168" x2="100" y2="140" stroke="#d8f24f" stroke-width="3" marker-end="url(#mvL)"/></g><rect x="266" y="190" width="52" height="28" rx="6" fill="#ff6d42" stroke="#14151a" stroke-width="2.6"/>`;
        } else if (kind === 'barometer') {
          inner += `<rect x="112" y="86" width="36" height="132" rx="8" fill="#1b1e25" stroke="#f4f0e6" stroke-width="2.8"/><rect x="128" y="86" width="8" height="${(40 + lvl * 90).toFixed(1)}" fill="#ff6d42"/><rect x="86" y="70" width="88" height="16" rx="8" fill="#d8f24f" stroke="#14151a" stroke-width="2.4"/><circle cx="268" cy="140" r="62" fill="#1b1e25" stroke="#f4f0e6" stroke-width="3"/><line x1="268" y1="140" x2="${(268 + Math.cos(rad(-140 + lvl * 100)) * 44).toFixed(1)}" y2="${(140 + Math.sin(rad(-140 + lvl * 100)) * 44).toFixed(1)}" stroke="#d8f24f" stroke-width="3.4" stroke-linecap="round"/><circle cx="268" cy="140" r="6" fill="#f4f0e6"/>`;
        } else if (kind === 'loop') {
          inner += `<path d="M52 218 H152 Q 230 218 230 132 Q 230 46 308 126 Q 360 180 316 218 H414" fill="none" stroke="#f4f0e6" stroke-width="4" stroke-linecap="round"/><circle cx="230" cy="70" r="13" fill="#ff6d42" stroke="#14151a" stroke-width="2.6"/><line x1="230" y1="70" x2="230" y2="34" stroke="#d8f24f" stroke-width="3" marker-end="url(#mvL)"/>`;
        } else if (kind === 'oscillator') {
          inner += `<rect x="96" y="146" width="270" height="24" rx="8" fill="#3a3d48" stroke="#f4f0e6" stroke-width="2.6"/><rect x="190" y="86" width="76" height="60" rx="10" fill="#d8f24f" stroke="#14151a" stroke-width="3"/><line x1="228" y1="146" x2="228" y2="178" stroke="#f4f0e6" stroke-width="3"/><g stroke="#8ea0ff" stroke-width="2.6" fill="none" stroke-linecap="round"><path d="M286 70 q16 -18 32 0" opacity=".8"/><path d="M300 54 q26 -28 50 0" opacity=".5"/></g>`;
        } else if (kind === 'gimbal') {
          inner += `<circle cx="230" cy="132" r="70" fill="none" stroke="#8ea0ff" stroke-width="2.6" stroke-dasharray="8 6"/><g transform="rotate(${((lvl - 0.5) * 40).toFixed(1)} 230 132)"><rect x="178" y="104" width="104" height="58" rx="12" fill="#ff6d42" stroke="#14151a" stroke-width="3"/><circle cx="230" cy="133" r="18" fill="#1b1e25" stroke="#f4f0e6" stroke-width="3"/><circle cx="230" cy="133" r="7" fill="#8ea0ff"/></g><line x1="230" y1="196" x2="230" y2="230" stroke="#f4f0e6" stroke-width="4" stroke-linecap="round"/>`;
        } else {
          const h = 70 + lvl * 36;
          inner += `<rect x="164" y="${(218 - h).toFixed(1)}" width="132" height="${h.toFixed(1)}" rx="12" fill="${kind === 'support' ? '#ff6d42' : '#8ea0ff'}" stroke="#14151a" stroke-width="3"/><line x1="230" y1="${(218 - h - 32).toFixed(1)}" x2="230" y2="${(218 - h - 4).toFixed(1)}" stroke="#d8f24f" stroke-width="3.4" marker-end="url(#mvL)"/>${label(242, (218 - h - 22).toFixed(1), R[0] ? fn(R[0].value, 1) + ' ' + R[0].unit : '', '#d8f24f', 12)}<line x1="336" y1="${(150 + (1 - lvl) * 30).toFixed(1)}" x2="336" y2="210" stroke="#ff6d42" stroke-width="3" marker-end="url(#mvO)"/>`;
        }
        inner += `<rect x="24" y="22" width="176" height="28" rx="14" fill="#1c1f26" stroke="#f4f0e6" stroke-opacity=".22"/><circle cx="40" cy="36" r="4.5" fill="${res.meets ? '#d8f24f' : '#ff6d42'}"/>${label(52, 40.5, names[kind] || 'Модель', '#f4f0e6', 11.5)}`;
        return board(inner);
      }

      /* ---------- 6. волны и эхо ---------- */
      if (arch === 'waves') {
        const names = { wave: 'Сложение звука', echo: 'Эхо и время пролёта', transmission: 'Светопропускание' };
        const speed = clamp(2.4 - lvl * 1.8, 0.5, 2.4);
        let inner = `<rect x="52" y="104" width="58" height="62" rx="12" fill="#ff6d42" stroke="#14151a" stroke-width="3"/>`;
        for (let i = 0; i < 4; i++) inner += `<path class="lab-wave-arc" style="animation-delay:-${(i * 0.45).toFixed(2)}s" d="M${132 + i * 36} ${92 - i * 6} q${26 + i * 4} ${43 + i * 6} 0 ${86 + i * 12}" fill="none" stroke="${kind === 'transmission' ? '#8ea0ff' : '#d8f24f'}" stroke-width="${4 - i * 0.5}" stroke-linecap="round"/>`;
        inner += `<rect x="336" y="98" width="66" height="74" rx="12" fill="#22262e" stroke="#f4f0e6" stroke-width="2.8"/><circle cx="369" cy="135" r="${14 + lvl * 10}" fill="#d8f24f" opacity=".35"/><circle cx="369" cy="135" r="7" fill="#d8f24f"/>${label(369, 196, 'приёмник', '#f4f0e6', 10.5, 'middle', 500)}<rect x="24" y="22" width="184" height="28" rx="14" fill="#1c1f26" stroke="#f4f0e6" stroke-opacity=".22"/><circle cx="40" cy="36" r="4.5" fill="${res.meets ? '#d8f24f' : '#ff6d42'}"/>${label(52, 40.5, names[kind] || 'Модель', '#f4f0e6', 11.5)}`;
        return board(inner);
      }

      /* ---------- 7. орбита (СТО) ---------- */
      if (arch === 'orbit') {
        const inner = `<circle cx="172" cy="140" r="56" fill="#2d4bff" opacity=".55" stroke="#f4f0e6" stroke-width="2.8"/><path d="M124 118 q24 -18 50 -6 q22 12 48 0" fill="none" stroke="#d8f24f" stroke-width="3" stroke-linecap="round" opacity=".8"/><ellipse cx="172" cy="140" rx="142" ry="84" fill="none" stroke="#f4f0e6" stroke-opacity=".3" stroke-width="1.8" stroke-dasharray="5 7"/><g class="orbit-slow" style="transform-origin:172px 140px"><circle cx="314" cy="140" r="11" fill="#ff6d42" stroke="#14151a" stroke-width="2.6"/></g><rect x="318" y="80" width="108" height="30" rx="15" fill="#1c1f26" stroke="#d8f24f" stroke-opacity=".6"/><text x="372" y="99" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" fill="#d8f24f">спутник</text>${label(230, 250, 'Δt = Δt_грав + Δt_кин', '#f4f0e6', 12, 'middle', 500)}<rect x="24" y="22" width="150" height="28" rx="14" fill="#1c1f26" stroke="#f4f0e6" stroke-opacity=".22"/><circle cx="40" cy="36" r="4.5" fill="${res.meets ? '#d8f24f' : '#ff6d42'}"/>${label(52, 40.5, 'Часы на орбите', '#f4f0e6', 11.5)}`;
        return board(inner);
      }
      return board('');
    }
  };
})();
