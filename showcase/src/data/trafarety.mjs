/**
 * Данные раздела «Трафареты» (/pechat/trafarety/, 2026-12-07): фигуры для
 * обводки и вырезания на листах А4, два сезона - Новый год (29 листов) и
 * 23 февраля (21 лист, поле season: 'feb').
 * Все SVG рисуются кодом (viewBox 0 0 100 100), сборка воспроизводима, без
 * растровых ассетов. Три стиля:
 *  - контурные (outline: stroke #2b2b2b, без заливки);
 *  - форменные (plate: fill #2b2b2b + holes: fill #ffffff = «дырочки» цветом
 *    бумаги - как у настоящей бумажной вырезалки);
 *  - гибриды (контур + plate-детали: бант колокольчика, рога силуэта).
 * Звёзды, снежинки-тарелочки и силуэты считаются формулами.
 */

/* ── Полярные координаты вокруг центра 50,50 (угол в градусах, 0 = вправо) ── */
const xy = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};
const pol = (r, deg) => {
  const [x, y] = xy(r, deg);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
};

/* ── Звезда: 2n вершин по кругу (нечётные - внутренний радиус) ── */
const starPath = (cx, cy, R, r, n = 5) => {
  const pts = [];
  for (let i = 0; i < 2 * n; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const rad = i % 2 === 0 ? R : r;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
};

/* Грани звезды: линии от центра к вершинам (как на красной звезде) */
const starSpokes = (cx, cy, R, n = 5) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    d += `M${cx} ${cy} L${(cx + R * Math.cos(a)).toFixed(2)} ${(cy + R * Math.sin(a)).toFixed(2)} `;
  }
  return d;
};

/* Короткие «блёстки»-лучи на заданных углах (градусы, 0 = вправо) */
const raysAt = (cx, cy, degs, r0, r1) =>
  degs
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      return `M${(cx + r0 * Math.cos(a)).toFixed(2)} ${(cy + r0 * Math.sin(a)).toFixed(2)} L${(cx + r1 * Math.cos(a)).toFixed(2)} ${(cy + r1 * Math.sin(a)).toFixed(2)}`;
    })
    .join(' ');

/* Солнце: прямые лучи по кругу */
const sunRays = (cx, cy, r0, r1, n = 8) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n - Math.PI / 2;
    d += `M${(cx + r0 * Math.cos(a)).toFixed(1)} ${(cy + r0 * Math.sin(a)).toFixed(1)} L${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy + r1 * Math.sin(a)).toFixed(1)} `;
  }
  return d;
};

/* Солнце: кудрявые лучи (дуги-завитки в одну сторону) */
const sunWavyRays = (cx, cy, r0, r1, n = 8) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n - Math.PI / 2;
    const am = a + (Math.PI / n) * 0.9;
    const mr = (r0 + r1) / 2 + 4;
    d += `M${(cx + r0 * Math.cos(a)).toFixed(1)} ${(cy + r0 * Math.sin(a)).toFixed(1)} Q${(cx + mr * Math.cos(am)).toFixed(1)} ${(cy + mr * Math.sin(am)).toFixed(1)} ${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy + r1 * Math.sin(a)).toFixed(1)} `;
  }
  return d;
};

/* Ромашка: 8 лепестков-овалов вокруг центра (50,50), лепесток на «12 часов» в cy */
const daisyPetals = (cx, cy, rx, ry, fill) =>
  [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${cx} 50)"${fill ? ` fill="${fill}"` : ''}/>`)
    .join('');

/* Гроздь мимозы: 5 жёлтых шариков-кружков вокруг вершины */
const mimosaClump = (cx, cy) =>
  [[0, 0], [7.5, 2.5], [-7.5, 2.5], [4, -6.5], [-4, -6.5]]
    .map(([dx, dy]) => `<circle cx="${(cx + dx).toFixed(1)}" cy="${(cy + dy).toFixed(1)}" r="4.4"/>`)
    .join('');

/* Сердце: классический контур (нос вниз), «центр масс» примерно (50,48) */
const HEART_PATH = 'M50 84 C20 62 12 44 12 32 C12 18 24 12 34 12 C42 12 48 17 50 24 C52 17 58 12 66 12 C76 12 88 18 88 32 C88 44 80 62 50 84 Z';

/* Бабочка: 4 крыла (верх/низ) */
const butterflyWings = () =>
  `<ellipse cx="35" cy="48" rx="13" ry="11" transform="rotate(-25 35 48)"/><ellipse cx="65" cy="48" rx="13" ry="11" transform="rotate(25 65 48)"/><ellipse cx="37" cy="63" rx="9" ry="8" transform="rotate(15 37 63)"/><ellipse cx="63" cy="63" rx="9" ry="8" transform="rotate(-15 63 63)"/>`;
/* Бабочка: тельце, голова, усики с точками */
const butterflyBody = () =>
  `<ellipse cx="50" cy="58" rx="3.5" ry="11"/><circle cx="50" cy="44.5" r="3.8"/><path d="M48.5 41.5 Q45 34 42 31 M51.5 41.5 Q55 34 58 31"/><circle cx="42" cy="30" r="1.3"/><circle cx="58" cy="30" r="1.3"/>`;

/* Пасхальное яйцо: овал с «островком» сверху */
const EGG_PATH = 'M50 10 C34 10 26 30 26 50 C26 70 36 86 50 86 C64 86 74 70 74 50 C74 30 66 10 50 10 Z';

/* ── Снежинка-контур: 6 лучей с V-ветками на двух радиусах + шестигранная серединка ── */
const snowflakePath = () => {
  let d = '';
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    d += `M${(50 + ux * 10).toFixed(2)} ${(50 + uy * 10).toFixed(2)} L${(50 + ux * 44).toFixed(2)} ${(50 + uy * 44).toFixed(2)} `;
    for (const r of [26, 36]) {
      for (const s of [1, -1]) {
        const ba = a + s * (Math.PI / 3);
        d += `M${(50 + ux * r).toFixed(2)} ${(50 + uy * r).toFixed(2)} L${(50 + ux * r + Math.cos(ba) * 9).toFixed(2)} ${(50 + uy * r + Math.sin(ba) * 9).toFixed(2)} `;
      }
    }
  }
  return d;
};

/* Маленькая снежинка-деталь (для шаров/варежек): три оси без веток */
const snowAsterisk = (cx, cy, r) =>
  `M${cx - r} ${cy} H${cx + r} M${cx} ${cy - r} V${cy + r} M${(cx - r * 0.7).toFixed(1)} ${(cy - r * 0.7).toFixed(1)} L${(cx + r * 0.7).toFixed(1)} ${(cy + r * 0.7).toFixed(1)} M${(cx + r * 0.7).toFixed(1)} ${(cy - r * 0.7).toFixed(1)} L${(cx - r * 0.7).toFixed(1)} ${(cy + r * 0.7).toFixed(1)}`;

/* ── «Тарелочка»: силуэт снежинки с гранёными лучами ──
   Луч: основание r=16 (ширина ±16°), сужение до ±9° на r=46, кончик r=50. */
const platePath = () => {
  let d = '';
  for (let k = 0; k < 6; k++) {
    const a = -90 + 60 * k;
    d += (k ? ' L' : 'M') + pol(16, a - 16) + ' L' + pol(46, a - 9) + ' L' + pol(50, a) + ' L' + pol(46, a + 9) + ' L' + pol(16, a + 16);
  }
  return d + ' Z';
};

/* ── «Лепестки»: тарелочка с мягкими выпуклыми лучами (дуга через контроль r=66) ── */
const petalPath = () => {
  let d = '';
  for (let k = 0; k < 6; k++) {
    const a = -90 + 60 * k;
    d += (k ? ' L' : 'M') + pol(20, a - 20) + ' Q' + pol(66, a) + ' ' + pol(20, a + 20);
  }
  return d + ' Z';
};

/* Ромбовая дырочка: dr - половина по лучу, da - половина по углу */
const diamondHole = (r, deg, dr, da) =>
  `M${pol(r + dr, deg)} L${pol(r, deg + da)} L${pol(r - dr, deg)} L${pol(r, deg - da)} Z`;

/* Сердечко-дырочка (нос вверх), поворот ставит «верх» вдоль луча */
const heartHole = (r, deg, s) => {
  const [x, y] = xy(r, deg);
  const f = (v) => (v * s).toFixed(2);
  return `<path fill="#ffffff" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(deg + 90).toFixed(1)})" d="M0 ${f(0.45)} C${f(-0.55)} ${f(-0.05)} ${f(-0.55)} ${f(-0.55)} ${f(-0.2)} ${f(-0.55)} C${f(-0.05)} ${f(-0.55)} 0 ${f(-0.38)} 0 ${f(-0.3)} C0 ${f(-0.38)} ${f(0.05)} ${f(-0.55)} ${f(0.2)} ${f(-0.55)} C${f(0.55)} ${f(-0.55)} ${f(0.55)} ${f(-0.05)} 0 ${f(0.45)} Z"/>`;
};
const dotHole = (r, deg, rad) => {
  const [x, y] = xy(r, deg);
  return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${rad}" fill="#ffffff"/>`;
};

/* Дырочки шести лучей: f(a) -> разметка */
const armHoles = (f) => {
  let out = '';
  for (let k = 0; k < 6; k++) out += f(-90 + 60 * k);
  return out;
};

/* Ёлочка: три яруса + пенёк (общая для контурных и силуэтной) */
const treePath = 'M50 9 L64 30 H55 L70 52 H59 L74 74 H26 L41 52 H30 L45 30 H36 Z';
const treeTrunk = 'M44 74 H56 V87 H44 Z';
/* Игрушки-шарики на ёлке (общие для вариантов) */
const treeBalls = (fill, rad = 2.6) =>
  [[44, 42], [56, 42], [40, 62], [60, 62], [50, 70]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${rad}"${fill ? ` fill="${fill}"` : ''}/>`).join('');

/* ── Фигуры ──
   outline - контурные линии (stroke-группа в stencilSvg);
   dots    - залитые тёмные детали;
   plate   - тёмная заливка (форменные фигуры и гибриды);
   holes   - белые дырочки поверх plate. */
const SHAPES = {
  /* ── Снежинки (4) ── */
  snezhinka: {
    outline: `<path d="${snowflakePath()}"/><circle cx="50" cy="50" r="6"/>`,
  },
  snezhinka2: {
    plate: `<path fill="#2b2b2b" d="${platePath()}"/>`,
    holes:
      '<circle cx="50" cy="50" r="5.5" fill="#ffffff"/>' +
      armHoles(
        (a) =>
          `<path fill="#ffffff" d="${diamondHole(27, a, 6, 13)}"/>` +
          dotHole(36, a - 6, 2.4) +
          dotHole(36, a + 6, 2.4)
      ),
  },
  snezhinka3: {
    plate: `<path fill="#2b2b2b" d="${petalPath()}"/>`,
    holes:
      '<circle cx="50" cy="50" r="6" fill="#ffffff"/>' +
      armHoles(
        (a) => dotHole(30, a, 7) + dotHole(39, a, 2.4) + dotHole(10, a + 30, 2.2)
      ),
  },
  snezhinka4: {
    plate: `<path fill="#2b2b2b" d="${platePath()}"/>`,
    holes:
      '<circle cx="50" cy="50" r="5.5" fill="#ffffff"/>' +
      armHoles(
        (a) => heartHole(27, a, 9) + dotHole(38, a - 5.5, 2.2) + dotHole(38, a + 5.5, 2.2)
      ),
  },

  /* ── Снеговики (4) ── */
  snegovik: {
    outline: `<circle cx="50" cy="25" r="14"/><circle cx="50" cy="66" r="26"/><path d="M26 56 L11 44 M74 56 L89 44"/>`,
    dots: `<path d="M50 27 L59 29.5 L50 32 Z" fill="#2b2b2b" stroke="none"/><circle cx="45" cy="22" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="55" cy="22" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="58" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="66" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="74" r="2.2" fill="#2b2b2b" stroke="none"/>`,
  },
  snegovik2: {
    /* Ведро на голове + шарф-завязка */
    outline: `<circle cx="50" cy="25" r="14"/><circle cx="50" cy="66" r="26"/><path d="M26 56 L11 44 M74 56 L89 44"/><path d="M40 15 L43 4 H57 L60 15 M36 15 H64"/><path d="M33 40 Q50 48 67 40 M62 42 Q66 50 62 57"/>`,
    dots: `<path d="M50 27 L59 29.5 L50 32 Z" fill="#2b2b2b" stroke="none"/><circle cx="45" cy="22" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="55" cy="22" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="58" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="66" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="74" r="2.2" fill="#2b2b2b" stroke="none"/>`,
  },
  snegovik3: {
    /* Шапка с помпоном + шарф с двумя концами */
    outline: `<circle cx="50" cy="25" r="14"/><circle cx="50" cy="66" r="26"/><path d="M26 56 L11 44 M74 56 L89 44"/><path d="M38 16 Q50 5 62 16 M36 16 H64"/><circle cx="50" cy="6" r="3"/><path d="M33 40 Q50 48 67 40 M36 42 Q33 50 28 58 M64 42 Q68 50 64 60"/>`,
    dots: `<path d="M50 27 L59 29.5 L50 32 Z" fill="#2b2b2b" stroke="none"/><circle cx="45" cy="22" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="55" cy="22" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="58" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="66" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="74" r="2.2" fill="#2b2b2b" stroke="none"/>`,
  },
  snegovik4: {
    /* Силуэт: тёмный снеговик в шапке, глазки/морковка/пуговицы - дырочки */
    plate: `<g fill="#2b2b2b"><circle cx="50" cy="25" r="14"/><circle cx="50" cy="66" r="26"/><path d="M38 16 Q50 5 62 16 Z"/><circle cx="50" cy="7" r="3.2"/></g><path d="M26 56 L11 44 M74 56 L89 44" stroke="#2b2b2b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    holes: `<circle cx="45" cy="22" r="1.9" fill="#ffffff"/><circle cx="55" cy="22" r="1.9" fill="#ffffff"/><path d="M50 27 L59 29.5 L50 32 Z" fill="#ffffff"/><circle cx="50" cy="58" r="2.2" fill="#ffffff"/><circle cx="50" cy="66" r="2.2" fill="#ffffff"/><circle cx="50" cy="74" r="2.2" fill="#ffffff"/>`,
  },

  /* ── Олени (4) ── */
  olen: {
    outline: `<ellipse cx="50" cy="40" rx="15" ry="16"/><ellipse cx="50" cy="58" rx="10" ry="8"/><ellipse cx="33" cy="34" rx="7" ry="3.5" transform="rotate(-25 33 34)"/><ellipse cx="67" cy="34" rx="7" ry="3.5" transform="rotate(25 67 34)"/><path d="M42 24 C39 16 41 9 36 4 M39 13 C43 12 46 8 46 4 M58 24 C61 16 59 9 64 4 M61 13 C57 12 54 8 54 4"/>`,
    dots: `<circle cx="44" cy="42" r="2" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="42" r="2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="56" r="2.8" fill="#2b2b2b" stroke="none"/>`,
  },
  olentel: {
    /* Тёмный силуэт: туловище, 4 ноги, шея, голова, мордочка, ухо, хвост */
    plate: `<g fill="#2b2b2b"><ellipse cx="46" cy="52" rx="27" ry="15"/><rect x="25" y="58" width="6" height="31" rx="3"/><rect x="35" y="61" width="6" height="28" rx="3"/><rect x="53" y="61" width="6" height="28" rx="3"/><rect x="63" y="58" width="6" height="31" rx="3"/><rect x="14" y="24" width="10" height="27" rx="4" transform="rotate(-33 19 37.5)"/><ellipse cx="14" cy="23" rx="9" ry="6"/><circle cx="5.5" cy="25" r="3.4"/><path d="M21 19 L27 12 L24 21 Z"/><path d="M70 43 L77 37 L73 47 Z"/></g>`,
    holes: '<circle cx="11" cy="23" r="1.5" fill="#ffffff"/>',
    outline: `<path d="M12 16 C9 10 11 6 7 2 M10.5 11 C14 10 16 7 16 3 M18 15 C19 9 23 6 21 1 M19.5 10 C15.5 8.5 14.5 4 15.5 1"/>`,
  },
  olen2: {
    /* Рудольф: тот же силуэт, нос-фонарик - тёмное кольцо с белой серединкой */
    plate: `<g fill="#2b2b2b"><ellipse cx="46" cy="52" rx="27" ry="15"/><rect x="25" y="58" width="6" height="31" rx="3"/><rect x="35" y="61" width="6" height="28" rx="3"/><rect x="53" y="61" width="6" height="28" rx="3"/><rect x="63" y="58" width="6" height="31" rx="3"/><rect x="14" y="24" width="10" height="27" rx="4" transform="rotate(-33 19 37.5)"/><ellipse cx="14" cy="23" rx="9" ry="6"/><circle cx="5.5" cy="25" r="3.4"/><path d="M21 19 L27 12 L24 21 Z"/><path d="M70 43 L77 37 L73 47 Z"/></g>`,
    holes: '<circle cx="11" cy="23" r="1.5" fill="#ffffff"/><circle cx="5.5" cy="25" r="2.2" fill="#ffffff"/>',
    outline: `<path d="M12 16 C9 10 11 6 7 2 M10.5 11 C14 10 16 7 16 3 M18 15 C19 9 23 6 21 1 M19.5 10 C15.5 8.5 14.5 4 15.5 1"/>`,
  },
  olen3: {
    /* Олёнок: маленькое туловище, короткие ноги, крупная голова, малые рога */
    plate: `<g fill="#2b2b2b"><ellipse cx="48" cy="60" rx="22" ry="12"/><rect x="30" y="66" width="5" height="21" rx="2.5"/><rect x="39" y="68" width="5" height="19" rx="2.5"/><rect x="53" y="68" width="5" height="19" rx="2.5"/><rect x="61" y="66" width="5" height="21" rx="2.5"/><rect x="17" y="34" width="9" height="22" rx="4" transform="rotate(-30 21.5 45)"/><ellipse cx="18" cy="33" rx="9" ry="6.5"/><circle cx="10" cy="35" r="3.2"/><path d="M24 29 L30 23 L27 31 Z"/><path d="M66 52 L72 47 L69 56 Z"/></g>`,
    holes: '<circle cx="15" cy="33" r="1.4" fill="#ffffff"/>',
    outline: `<path d="M16 26 C14 22 15 19 13 16 M15 22 C17.5 21 19 19 19 16 M21 25 C22 21 25 19 24 15 M22 20 C19 18.5 18 15 19 12"/>`,
  },

  /* ── Ёлочки (4) ── */
  elka: {
    outline: `<path d="${treePath}"/><path d="${treeTrunk}"/>`,
  },
  elka2: {
    outline: `<path d="${treePath}"/><path d="${treeTrunk}"/><path d="${starPath(50, 6, 5.5, 2.3)}"/>${treeBalls(null)}`,
  },
  elka3: {
    plate: `<g fill="#2b2b2b"><path d="${treePath}"/><path d="${treeTrunk}"/></g>`,
    holes: `<path fill="#ffffff" d="${starPath(50, 7, 5, 2)}"/>${treeBalls('#ffffff', 2.4)}`,
  },
  elka4: {
    outline: `<path d="${treePath}"/><path d="${treeTrunk}"/><path d="${starPath(50, 6, 5.5, 2.3)}"/><path d="M32 40 Q50 50 68 40"/><circle cx="39" cy="44" r="2"/><circle cx="50" cy="47" r="2"/><circle cx="61" cy="44" r="2"/>`,
  },

  /* ── Варежки (4) ── */
  varezhka: {
    outline: `<path d="M28 40 Q28 18 50 18 Q72 18 72 40 V72 Q72 78 66 78 H34 Q28 78 28 72 Z"/><ellipse cx="76" cy="52" rx="9" ry="12" transform="rotate(15 76 52)"/><path d="M26 79 H74 V90 Q74 92 72 92 H28 Q26 92 26 90 Z"/><path d="${snowAsterisk(50, 45, 9)}"/>`,
  },
  varezhka2: {
    outline: `<path d="M28 40 Q28 18 50 18 Q72 18 72 40 V72 Q72 78 66 78 H34 Q28 78 28 72 Z"/><ellipse cx="76" cy="52" rx="9" ry="12" transform="rotate(15 76 52)"/><path d="M26 79 H74 V90 Q74 92 72 92 H28 Q26 92 26 90 Z"/><path d="M40 40 l4 4 l4 -4 l4 4 l4 -4 M42 52 l4 4 l4 -4 l4 4 l4 -4"/>`,
    dots: `<circle cx="44" cy="63" r="1.7" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="63" r="1.7" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="63" r="1.7" fill="#2b2b2b" stroke="none"/>`,
  },
  varezhka3: {
    /* Силуэт: тёмная варежка, снежинка и рубчик манжеты - белые */
    plate: `<g fill="#2b2b2b"><path d="M28 40 Q28 18 50 18 Q72 18 72 40 V72 Q72 78 66 78 H34 Q28 78 28 72 Z"/><ellipse cx="76" cy="52" rx="9" ry="12" transform="rotate(15 76 52)"/><rect x="26" y="79" width="48" height="13" rx="2"/></g>`,
    holes: `<path d="${snowAsterisk(50, 45, 9)}" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M32 84 H68 M32 88.5 H68" stroke="#ffffff" stroke-width="1.6"/>`,
  },
  varezhka4: {
    outline: `<path d="M28 40 Q28 18 50 18 Q72 18 72 40 V72 Q72 78 66 78 H34 Q28 78 28 72 Z"/><ellipse cx="76" cy="52" rx="9" ry="12" transform="rotate(15 76 52)"/><path d="M26 79 H74 V90 Q74 92 72 92 H28 Q26 92 26 90 Z"/><path d="M50 36 L56 45 H52 L59 55 H41 L48 45 H44 Z"/><path d="M48 55 H52 V60 H48 Z"/>`,
  },

  /* ── Звёзды (3) ── */
  zvezda: {
    outline: `<path d="${starPath(50, 53, 46, 19)}"/>`,
  },
  zvezda6: {
    outline: `<path d="${starPath(50, 53, 46, 18.5, 6)}"/>`,
  },
  zvezdaiskra: {
    outline: `<path d="M50 3 Q54 46 97 50 Q54 54 50 97 Q46 54 3 50 Q46 46 50 3 Z"/>`,
  },

  /* ── Шары (3) ── */
  shar: {
    outline: `<circle cx="50" cy="60" r="29"/><rect x="43" y="20" width="14" height="11" rx="2"/><path d="${snowAsterisk(50, 60, 13)}"/>`,
  },
  shar2: {
    outline: `<circle cx="50" cy="60" r="29"/><rect x="43" y="20" width="14" height="11" rx="2"/><path d="M22.13 52 H77.87 M22.13 68 H77.87"/><path d="${snowAsterisk(50, 60, 8)}"/>`,
  },
  shar3: {
    outline: `<circle cx="50" cy="60" r="29"/><rect x="43" y="20" width="14" height="11" rx="2"/>`,
    dots: `<circle cx="38" cy="52" r="3.2" fill="#2b2b2b" stroke="none"/><circle cx="62" cy="52" r="3.2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="64" r="3.2" fill="#2b2b2b" stroke="none"/><circle cx="36" cy="68" r="3.2" fill="#2b2b2b" stroke="none"/><circle cx="64" cy="68" r="3.2" fill="#2b2b2b" stroke="none"/>`,
  },

  /* ── Колокольчики (3) ── */
  kolokolchik: {
    outline: `<circle cx="50" cy="15" r="4"/><path d="M50 21 C34 21 28 37 26 52 C25 61 22 66 17 70 H83 C78 66 75 61 74 52 C72 37 66 21 50 21 Z"/><circle cx="50" cy="77" r="5"/>`,
  },
  kolokolchik2: {
    outline: `<circle cx="50" cy="15" r="4"/><path d="M50 21 C34 21 28 37 26 52 C25 61 22 66 17 70 Q28 78 39 70 Q50 78 61 70 Q72 78 83 70 C78 66 75 61 74 52 C72 37 66 21 50 21 Z"/><circle cx="50" cy="77" r="4.5"/>`,
    plate: `<g fill="#2b2b2b"><path d="M50 16 L37 9 L40 19 Z"/><path d="M50 16 L63 9 L60 19 Z"/><circle cx="50" cy="16" r="3.4"/></g>`,
  },
  bubenets: {
    outline: `<circle cx="50" cy="24" r="5"/><circle cx="50" cy="58" r="27"/><path d="M24.2 50 H75.8"/><circle cx="50" cy="79" r="2.8"/>`,
    dots: `<circle cx="38" cy="66" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="62" cy="66" r="2.2" fill="#2b2b2b" stroke="none"/>`,
  },

  /* ── Флаги (23 февраля) ── */
  flag: {
    outline: `<path d="M24 10 V88"/><circle cx="24" cy="9" r="2.6"/><path d="M24 16 H76 V48 H24 Z"/><path d="M24 26.7 H76 M24 37.3 H76"/>`,
  },
  flag2: {
    outline: `<path d="M24 10 V88"/><circle cx="24" cy="9" r="2.6"/><path d="M24 16 L74 21 L24 38 Z"/>`,
  },
  flag3: {
    outline: `<path d="M20 10 V88"/><circle cx="20" cy="9" r="2.6"/><path d="M20 16 C36 12 48 20 68 15 L68 45 C48 40 36 48 20 44 Z"/><path d="M20 25.3 C36 21.3 48 29.3 68 24.3 M20 34.7 C36 30.7 48 38.7 68 33.7"/>`,
  },

  /* ── Звёзды (23 февраля) ── */
  zvezdared: {
    outline: `<path d="${starPath(50, 53, 46, 19)}"/><path d="${starSpokes(50, 53, 46, 5)}"/>`,
  },
  zvezdakrug: {
    plate: `<circle cx="50" cy="52" r="32" fill="#2b2b2b"/>`,
    holes: `<path fill="#ffffff" d="${starPath(50, 52, 24, 9.5)}"/>`,
  },
  zvezdaorden: {
    outline: `<path d="${starPath(50, 58, 40, 16)}"/><path d="${raysAt(50, 58, [-90, -18, 54, 126, 198], 44, 51)}"/>`,
  },

  /* ── Ленточки (23 февраля) ── */
  lenta: {
    outline: `<path d="M36 30 Q50 8 64 30 M48 30 Q50 24 52 30"/><path d="M36 30 V84 L42 77 L48 84 V30"/><path d="M52 30 V88 L58 81 L64 88 V30"/><path d="M36 40 H48 M36 50 H48 M36 60 H48 M36 70 H48 M52 40 H64 M52 50 H64 M52 60 H64 M52 70 H64"/>`,
  },
  lenta2: {
    outline: `<path d="M46 42 H54 V56 H46 Z"/><path d="M46 44 C32 34 20 38 22 46 C24 54 36 54 46 52"/><path d="M54 44 C68 34 80 38 78 46 C76 54 64 54 54 52"/><path d="M47 56 L41 80 M53 56 L59 80"/>`,
  },
  lenta3: {
    outline: `<path d="M18 38 H82 L74 50 L82 62 H18 L26 50 Z"/><path d="M30 42.8 H70 M30 47.6 H70 M30 52.4 H70 M30 57.2 H70"/>`,
  },

  /* ── Самолёты (23 февраля) ── */
  samolet: {
    outline: `<ellipse cx="48" cy="52" rx="30" ry="7.5"/><path d="M24 49 L18 33 L30 36 L30 50 Z"/><path d="M44 55 L60 76 L49 76 L34 57 Z"/>`,
    dots: `<circle cx="44" cy="49" r="1.6" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="49" r="1.6" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="49" r="1.6" fill="#2b2b2b" stroke="none"/><circle cx="62" cy="49" r="1.6" fill="#2b2b2b" stroke="none"/><circle cx="68" cy="49" r="1.6" fill="#2b2b2b" stroke="none"/>`,
  },
  samolet2: {
    /* Истребитель (вид сверху): тёмный силуэт, кабина - белая дырочка */
    plate: `<g fill="#2b2b2b"><path d="M88 52 L60 46 L34 46 L18 52 L34 58 L60 58 Z"/><path d="M56 48 L40 28 L50 27 L64 47 Z"/><path d="M56 56 L40 76 L50 77 L64 57 Z"/><path d="M26 48 L14 40 L20 38 L32 47 Z"/><path d="M26 56 L14 64 L20 66 L32 53 Z"/></g>`,
    holes: `<ellipse cx="56" cy="52" rx="4.5" ry="2.8" fill="#ffffff"/>`,
  },
  samolet3: {
    outline: `<rect x="26" y="32" width="48" height="9" rx="4.5"/><path d="M34 41 L38 52 M66 41 L62 52"/><ellipse cx="50" cy="56" rx="28" ry="7"/><path d="M26 53 L20 38 L29 40 L29 52 Z"/><circle cx="50" cy="46" r="2.2"/><circle cx="79" cy="56" r="2.6"/><path d="M79 45 V67"/><circle cx="42" cy="67" r="4.2"/><circle cx="58" cy="67" r="4.2"/>`,
  },

  /* ── Солдатики (23 февраля) ── */
  soldatik: {
    outline: `<path d="M40 20 Q50 11 60 20 Z"/><circle cx="50" cy="26" r="5.5"/><path d="M43 33 H57 L61 62 H39 Z"/><path d="M41 50 H59"/><path d="M43 35 Q37 42 37.5 51 M57 35 Q63 42 62.5 51"/><circle cx="37.5" cy="52" r="1.6"/><circle cx="62.5" cy="52" r="1.6"/><path d="M46 62 V79 M54 62 V79 M46 79 H40 M54 79 H60" stroke-width="3.5"/>`,
    dots: `<circle cx="50" cy="40" r="1.4" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="45" r="1.4" fill="#2b2b2b" stroke="none"/>`,
  },
  soldatik2: {
    outline: `<path d="M40 20 Q50 11 60 20 Z"/><circle cx="50" cy="26" r="5.5"/><path d="M43 33 H57 L61 62 H39 Z"/><path d="M41 50 H59"/><path d="M43 35 Q37 42 37.5 51"/><circle cx="37.5" cy="52" r="1.6"/><path d="M57 35 Q64 30 66 24"/><circle cx="66" cy="24" r="1.6"/><path d="M66 24 V10"/><path d="M66 10 L80 14 L66 19 Z"/><path d="M46 62 V79 M54 62 V79 M46 79 H40 M54 79 H60" stroke-width="3.5"/>`,
    dots: `<circle cx="50" cy="40" r="1.4" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="45" r="1.4" fill="#2b2b2b" stroke="none"/>`,
  },
  soldatik3: {
    /* Силуэт в каске: звезда на каске, пуговицы и ремень - белые */
    plate: `<g fill="#2b2b2b"><path d="M35 22 Q50 8 65 22 Z"/><rect x="32" y="22" width="36" height="3"/><circle cx="50" cy="28" r="5"/><path d="M42 33 H58 L62 62 H38 Z"/><rect x="44.5" y="62" width="4" height="18" rx="2"/><rect x="51.5" y="62" width="4" height="18" rx="2"/><rect x="40" y="76" width="7" height="5" rx="2"/><rect x="53" y="76" width="7" height="5" rx="2"/></g><path d="M42 35 Q36 42 36.5 50 M58 35 Q64 42 63.5 50" stroke="#2b2b2b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    holes: `<path fill="#ffffff" d="${starPath(50, 17, 4.2, 1.7)}"/><circle cx="50" cy="40" r="1.4" fill="#ffffff"/><circle cx="50" cy="45" r="1.4" fill="#ffffff"/><path d="M41 50 H59" stroke="#ffffff" stroke-width="1.6"/>`,
  },

  /* ── Танки (23 февраля) ── */
  tank: {
    outline: `<ellipse cx="47" cy="70" rx="27" ry="8.5"/><circle cx="28" cy="70" r="4"/><circle cx="38" cy="70" r="4"/><circle cx="48" cy="70" r="4"/><circle cx="58" cy="70" r="4"/><circle cx="68" cy="70" r="4"/><path d="M18 58 L72 58 L78 63 L14 63 Z"/><path d="M36 58 L35 47 Q47 41 59 47 L58 58 Z"/><circle cx="47" cy="44" r="2.4"/><path d="M58 48 L84 45" stroke-width="3"/>`,
  },
  tank2: {
    outline: `<ellipse cx="47" cy="70" rx="27" ry="8.5"/><circle cx="28" cy="70" r="4"/><circle cx="38" cy="70" r="4"/><circle cx="48" cy="70" r="4"/><circle cx="58" cy="70" r="4"/><circle cx="68" cy="70" r="4"/><path d="M18 58 L72 58 L78 63 L14 63 Z"/><path d="M36 58 L35 47 Q47 41 59 47 L58 58 Z"/><path d="M58 48 L84 45" stroke-width="3"/><path d="M36 47 L30 34"/><path d="M30 34 L38 36 L30 39 Z"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" d="${starPath(47, 51, 4.5, 1.8)}"/>`,
  },
  tank3: {
    /* Силуэт: колёса и люк - белые дырочки */
    plate: `<g fill="#2b2b2b"><ellipse cx="47" cy="70" rx="27" ry="8.5"/><path d="M18 58 L72 58 L78 63 L14 63 Z"/><path d="M36 58 L35 47 Q47 41 59 47 L58 58 Z"/><path d="M58 48 L84 45" stroke="#2b2b2b" stroke-width="4" fill="none" stroke-linecap="round"/></g>`,
    holes: `<circle cx="28" cy="70" r="3" fill="#ffffff"/><circle cx="38" cy="70" r="3" fill="#ffffff"/><circle cx="48" cy="70" r="3" fill="#ffffff"/><circle cx="58" cy="70" r="3" fill="#ffffff"/><circle cx="68" cy="70" r="3" fill="#ffffff"/><circle cx="47" cy="44" r="1.8" fill="#ffffff"/>`,
  },

  /* ── Кораблики (23 февраля) ── */
  korablik: {
    outline: `<path d="M18 62 L82 62 L72 78 H28 Z"/><path d="M40 50 H60 V62 H40 Z"/><path d="M50 50 V32"/><path d="M50 32 L62 35 L50 38 Z"/><path d="M60 55 L72 53" stroke-width="2.5"/>`,
    dots: `<circle cx="34" cy="68" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="42" cy="68" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="68" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="58" cy="68" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="46" cy="55" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="54" cy="55" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  korablik2: {
    outline: `<path d="M20 62 L80 62 L70 76 H30 Z"/><path d="M50 28 V62"/><path d="M52 32 L74 58 H52 Z"/><path d="M48 40 L31 58 H48 Z"/><path d="M50 28 L58 30 L50 33 Z"/>`,
  },
  korablik3: {
    /* Подводная лодка: тёмный корпус, илминаторы - белые */
    plate: `<g fill="#2b2b2b"><ellipse cx="50" cy="64" rx="30" ry="11"/><rect x="42" y="47" width="16" height="12" rx="3"/><path d="M50 47 V36 H56" stroke="#2b2b2b" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`,
    holes: `<circle cx="36" cy="64" r="2.5" fill="#ffffff"/><circle cx="50" cy="64" r="2.5" fill="#ffffff"/><circle cx="64" cy="64" r="2.5" fill="#ffffff"/><circle cx="50" cy="53" r="2.4" fill="#ffffff"/>`,
  },

  /* ── Ромашки (8 марта) ── */
  romashka: {
    outline: `${daisyPetals(50, 27, 6, 13)}<circle cx="50" cy="50" r="11"/>`,
  },
  romashka2: {
    plate: `<circle cx="50" cy="50" r="40" fill="#2b2b2b"/>`,
    holes: `${daisyPetals(50, 29, 5.5, 12, '#ffffff')}<circle cx="50" cy="50" r="6" fill="#ffffff"/>`,
  },
  romashka3: {
    outline: `${daisyPetals(50, 27, 6, 13)}<circle cx="50" cy="50" r="11"/><path d="M45 54 Q50 58.5 55 54"/>`,
    dots: `<circle cx="46" cy="47" r="1.7" fill="#2b2b2b" stroke="none"/><circle cx="54" cy="47" r="1.7" fill="#2b2b2b" stroke="none"/>`,
  },

  /* ── Тюльпаны (8 марта) ── */
  tyulpan: {
    outline: `<path d="M36 32 V22 L43 27 L50 17 L57 27 L64 22 V32 Q64 42 50 44 Q36 42 36 32 Z"/><path d="M50 44 V78"/><path d="M50 64 C42 62 36 54 36 46 C44 48 50 54 50 64 Z"/><path d="M50 70 C58 68 64 60 64 52 C56 54 50 60 50 70 Z"/>`,
  },
  tyulpan2: {
    outline: `<path d="M40 34 V26 L45 30 L50 23 L55 30 L60 26 V34 Q60 42 50 43.5 Q40 42 40 34 Z"/><path d="M50 43.5 V62"/><path d="M50 56 C45 54 42 49 42 44 C47 46 50 50 50 56 Z"/><path d="M50 60 C55 58 58 53 58 48 C53 50 50 54 50 60 Z"/><path d="M36 62 H64 V67 H36 Z"/><path d="M39 67 H61 L58 84 H42 Z"/>`,
  },
  tyulpan3: {
    plate: `<g fill="#2b2b2b"><path d="M36 32 V22 L43 27 L50 17 L57 27 L64 22 V32 Q64 42 50 44 Q36 42 36 32 Z"/><rect x="48.5" y="44" width="3" height="34"/><path d="M50 64 C42 62 36 54 36 46 C44 48 50 54 50 64 Z"/><path d="M50 70 C58 68 64 60 64 52 C56 54 50 60 50 70 Z"/></g>`,
    holes: `<circle cx="44" cy="29" r="2" fill="#ffffff"/><circle cx="50" cy="32" r="2" fill="#ffffff"/><circle cx="56" cy="29" r="2" fill="#ffffff"/>`,
  },

  /* ── Мимоза (8 марта) ── */
  mimosa: {
    outline: `<path d="M50 86 C44 70 36 58 32 44 M50 86 C48 66 48 44 50 28 M50 86 C56 70 64 58 68 44"/>${mimosaClump(32, 42)}${mimosaClump(50, 26)}${mimosaClump(68, 42)}`,
  },
  mimosa2: {
    outline: `<path d="M38 64 H62 V69 H38 Z"/><path d="M40 69 H60 L56 86 H44 Z"/><path d="M50 64 C44 54 38 46 34 38 M50 64 C50 52 50 40 50 26 M50 64 C56 54 62 46 66 38"/>${mimosaClump(32, 36)}${mimosaClump(50, 22)}${mimosaClump(68, 36)}`,
  },
  mimosa3: {
    outline: `<path d="M50 88 C48 74 48 60 50 40 M49 62 C43 58 38 55 35 50 M51 62 C57 58 62 55 65 50"/>${mimosaClump(50, 34)}${mimosaClump(34, 50)}${mimosaClump(66, 50)}<circle cx="50" cy="76" r="2.6"/><path d="M48 76 C40 70 34 74 38 80 C42 84 46 82 48 78 M52 76 C60 70 66 74 62 80 C58 84 54 82 52 78"/>`,
  },

  /* ── Сердца (8 марта) ── */
  serdce: {
    outline: `<path d="${HEART_PATH}"/>`,
  },
  serdce2: {
    outline: `<path d="${HEART_PATH}"/><path d="M48 28 C40 22 34 26 38 32 C42 36 46 33 48 29 M52 28 C60 22 66 26 62 32 C58 36 54 33 52 29"/>`,
  },
  serdce3: {
    plate: `<path fill="#2b2b2b" d="${HEART_PATH}"/>`,
    holes: `<path fill="#ffffff" transform="translate(50 49) scale(0.55) translate(-50 -48)" d="${HEART_PATH}"/>`,
  },

  /* ── Бабочки (8 марта) ── */
  babochka: {
    outline: `${butterflyWings()}${butterflyBody()}`,
  },
  babochka2: {
    outline: `${butterflyWings()}${butterflyBody()}`,
    dots: `<circle cx="35" cy="48" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="65" cy="48" r="2.2" fill="#2b2b2b" stroke="none"/><circle cx="30" cy="41" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="70" cy="41" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="37" cy="63" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="63" cy="63" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  babochka3: {
    plate: `<g fill="#2b2b2b"><ellipse cx="35" cy="48" rx="13" ry="11" transform="rotate(-25 35 48)"/><ellipse cx="65" cy="48" rx="13" ry="11" transform="rotate(25 65 48)"/><ellipse cx="37" cy="63" rx="9" ry="8" transform="rotate(15 37 63)"/><ellipse cx="63" cy="63" rx="9" ry="8" transform="rotate(-15 63 63)"/><ellipse cx="50" cy="58" rx="3.5" ry="11"/><circle cx="50" cy="44.5" r="3.8"/></g><path d="M48.5 41.5 Q45 34 42 31 M51.5 41.5 Q55 34 58 31" stroke="#2b2b2b" stroke-width="2" fill="none"/>`,
    holes: `<circle cx="35" cy="48" r="2.5" fill="#ffffff"/><circle cx="65" cy="48" r="2.5" fill="#ffffff"/><circle cx="37" cy="63" r="2" fill="#ffffff"/><circle cx="63" cy="63" r="2" fill="#ffffff"/><ellipse cx="50" cy="58" rx="1.6" ry="8" fill="#ffffff"/>`,
  },

  /* ── Чашки (8 марта) ── */
  chashka: {
    outline: `<path d="M30 46 L66 46 L63 74 C62 79 58 80 54 80 L42 80 C38 80 34 78 33 74 Z"/><path d="M66 52 C74 51 77 57 76 61 C75 66 70 68 65 67"/><ellipse cx="48" cy="83" rx="24" ry="4"/><path d="M40 36 Q43 30 40 24 M50 38 Q53 32 50 26 M60 36 Q63 30 60 24"/>`,
  },
  chashka2: {
    outline: `<path d="M30 46 L66 46 L63 74 C62 79 58 80 54 80 L42 80 C38 80 34 78 33 74 Z"/><path d="M66 52 C74 51 77 57 76 61 C75 66 70 68 65 67"/><ellipse cx="48" cy="83" rx="24" ry="4"/><path d="M40 36 Q43 30 40 24 M50 38 Q53 32 50 26 M60 36 Q63 30 60 24"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" transform="translate(47 61) scale(0.17) translate(-50 -48)" d="${HEART_PATH}"/>`,
  },
  chashka3: {
    plate: `<g fill="#2b2b2b"><path d="M30 46 L66 46 L63 74 C62 79 58 80 54 80 L42 80 C38 80 34 78 33 74 Z"/><ellipse cx="48" cy="83" rx="24" ry="4"/></g><path d="M66 52 C74 51 77 57 76 61 C75 66 70 68 65 67" stroke="#2b2b2b" stroke-width="3.5" fill="none"/>`,
    holes: `<path fill="#ffffff" transform="translate(48 62) scale(0.2) translate(-50 -48)" d="${HEART_PATH}"/><path d="M33 52 H63" stroke="#ffffff" stroke-width="1.6"/>`,
  },

  /* ── Подарки (8 марта) ── */
  podarok: {
    outline: `<rect x="26" y="48" width="48" height="36"/><rect x="22" y="40" width="56" height="8"/><path d="M46 40 V84 M54 40 V84"/><path d="M50 38 C42 28 32 30 36 36 C39 41 46 40 49 38 M50 38 C58 28 68 30 64 36 C61 41 54 40 51 38"/><circle cx="50" cy="39" r="2.5"/>`,
  },
  podarok2: {
    outline: `<rect x="26" y="48" width="48" height="36"/><rect x="22" y="40" width="56" height="8"/><path d="M46 40 V84 M54 40 V84 M26 62 H46 M54 62 H74 M26 70 H46 M54 70 H74"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" transform="translate(50 33) scale(0.2) translate(-50 -48)" d="${HEART_PATH}"/>`,
  },
  podarok3: {
    plate: `<g fill="#2b2b2b"><rect x="26" y="48" width="48" height="36"/><rect x="22" y="40" width="56" height="8"/><path d="M50 38 C42 28 32 30 36 36 C39 41 46 40 49 38 M50 38 C58 28 68 30 64 36 C61 41 54 40 51 38"/></g>`,
    holes: `<rect x="46" y="40" width="8" height="44" fill="#ffffff"/><circle cx="50" cy="39" r="2.2" fill="#ffffff"/>`,
  },

  /* ── Блины (Масленица) ── */
  blin: {
    outline: `<ellipse cx="50" cy="70" rx="30" ry="6"/><circle cx="50" cy="54" r="22"/>`,
    dots: `<circle cx="42" cy="50" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="52" cy="46" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="58" cy="56" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="46" cy="60" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  blin2: {
    outline: `<ellipse cx="50" cy="46" rx="24" ry="6"/><ellipse cx="50" cy="58" rx="24" ry="6"/><ellipse cx="50" cy="70" rx="24" ry="6"/><path d="M44 40 L56 40 L54 46 L46 46 Z"/><ellipse cx="50" cy="78" rx="30" ry="5"/>`,
  },
  blin3: {
    outline: `<circle cx="50" cy="56" r="22"/><path d="M42 32 L58 32 L56 38 L44 38 Z"/><ellipse cx="50" cy="74" rx="28" ry="5"/>`,
    dots: `<circle cx="43" cy="52" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="55" cy="48" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="62" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },

  /* ── Солнце (Масленица) ── */
  solnce: {
    outline: `<circle cx="50" cy="50" r="22"/><path d="${sunRays(50, 50, 28, 44)}"/>`,
  },
  solnce2: {
    outline: `<circle cx="50" cy="50" r="22"/><path d="${sunRays(50, 50, 28, 44)}"/><path d="M43 54 Q50 61 57 54"/>`,
    dots: `<circle cx="44" cy="45" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="45" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  solnce3: {
    outline: `<circle cx="50" cy="50" r="20"/><path d="${sunWavyRays(50, 50, 26, 44)}"/>`,
  },

  /* ── Чучело (Масленица) ── */
  chuchelo: {
    outline: `<path d="M50 22 V88"/><path d="M30 38 H70"/><circle cx="50" cy="28" r="7"/><path d="M46 20 Q50 14 54 20"/><path d="M40 44 H60 L65 74 H35 Z"/><path d="M37 58 H63"/><path d="M30 38 V52 M70 38 V52"/><path d="M30 52 L26 58 M30 52 L34 58 M70 52 L66 58 M70 52 L74 58"/>`,
    dots: `<circle cx="47" cy="26" r="1.2" fill="#2b2b2b" stroke="none"/><circle cx="53" cy="26" r="1.2" fill="#2b2b2b" stroke="none"/>`,
  },
  chuchelo2: {
    outline: `<path d="M50 22 V88"/><path d="M30 38 H70"/><circle cx="50" cy="28" r="7"/><path d="M46 20 Q50 14 54 20"/><path d="M40 44 H60 L65 74 H35 Z"/><path d="M37 58 H63"/><path d="M30 38 V52 M70 38 V52"/><path d="M30 52 L26 58 M30 52 L34 58 M70 52 L66 58 M70 52 L74 58"/><circle cx="24" cy="60" r="5.5"/>`,
    dots: `<circle cx="47" cy="26" r="1.2" fill="#2b2b2b" stroke="none"/><circle cx="53" cy="26" r="1.2" fill="#2b2b2b" stroke="none"/>`,
  },
  chuchelo3: {
    plate: `<g fill="#2b2b2b"><rect x="48" y="22" width="4" height="66"/><rect x="30" y="36" width="40" height="4"/><circle cx="50" cy="28" r="7"/><path d="M40 44 H60 L65 74 H35 Z"/></g>`,
    holes: `<circle cx="47" cy="26" r="1.4" fill="#ffffff"/><circle cx="53" cy="26" r="1.4" fill="#ffffff"/><path d="M47 31 Q50 33.5 53 31" stroke="#ffffff" stroke-width="1.4" fill="none"/><path d="M37 58 H63" stroke="#ffffff" stroke-width="1.6"/><circle cx="46" cy="66" r="1.6" fill="#ffffff"/><circle cx="54" cy="66" r="1.6" fill="#ffffff"/>`,
  },

  /* ── Самовар (Масленица) ── */
  samovar: {
    outline: `<path d="M34 46 Q34 40 40 40 H60 Q66 40 66 46 V68 Q66 74 60 74 H40 Q34 74 34 68 Z"/><path d="M40 40 Q50 32 60 40 Z"/><circle cx="50" cy="30" r="3"/><path d="M66 58 H74 V63"/><path d="M40 74 V80 M60 74 V80"/>`,
    dots: `<circle cx="44" cy="60" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="60" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="60" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  samovar2: {
    outline: `<path d="M26 50 Q26 44 32 44 H52 Q58 44 58 50 V70 Q58 76 52 76 H32 Q26 76 26 70 Z"/><path d="M32 44 Q42 36 52 44 Z"/><circle cx="42" cy="34" r="3"/><path d="M58 60 H66 V65"/><path d="M32 76 V82 M52 76 V82"/><path d="M74 68 H88 L87 76 Q86.5 78 84 78 H78 Q75.5 78 75 76 Z"/><path d="M88 70 Q91 73 88 76"/>`,
  },
  samovar3: {
    plate: `<g fill="#2b2b2b"><path d="M34 46 Q34 40 40 40 H60 Q66 40 66 46 V68 Q66 74 60 74 H40 Q34 74 34 68 Z"/><path d="M40 40 Q50 32 60 40 Z"/><circle cx="50" cy="30" r="3"/></g><path d="M66 58 H74 V63" stroke="#2b2b2b" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
    holes: `<path d="M36 54 H64" stroke="#ffffff" stroke-width="1.6"/><circle cx="42" cy="62" r="1.8" fill="#ffffff"/><circle cx="50" cy="62" r="1.8" fill="#ffffff"/><circle cx="58" cy="62" r="1.8" fill="#ffffff"/>`,
  },

  /* ── Платок (Масленица) ── */
  platok: {
    outline: `<path d="M50 18 L84 80 H16 Z"/><path d="M50 27 L78 72 H22 Z"/>`,
    dots: `<circle cx="50" cy="58" r="2" fill="#2b2b2b" stroke="none"/><circle cx="40" cy="66" r="2" fill="#2b2b2b" stroke="none"/><circle cx="60" cy="66" r="2" fill="#2b2b2b" stroke="none"/>`,
  },
  platok2: {
    outline: `<path d="M50 18 L84 80 H16 Z"/><path d="M50 27 L78 72 H22 Z"/>`,
    dots: `<circle cx="50" cy="50" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="38" cy="62" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="62" cy="62" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="44" cy="72" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="72" r="2.6" fill="#2b2b2b" stroke="none"/>`,
  },
  platok3: {
    plate: `<path fill="#2b2b2b" d="M50 18 L84 80 H16 Z"/>`,
    holes: `<path d="M50 27 L78 72 H22" stroke="#ffffff" stroke-width="1.8" fill="none"/><circle cx="50" cy="56" r="2" fill="#ffffff"/><circle cx="38" cy="66" r="2" fill="#ffffff"/><circle cx="62" cy="66" r="2" fill="#ffffff"/>`,
  },

  /* ── Баранки (Масленица) ── */
  baranka: {
    outline: `<circle cx="50" cy="55" r="21"/><circle cx="50" cy="55" r="11"/>`,
    dots: `<circle cx="50" cy="40" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="62" cy="55" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="70" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  baranka2: {
    outline: `<path d="M14 56 Q50 76 86 56"/><circle cx="30" cy="62" r="14"/><circle cx="30" cy="62" r="7"/><circle cx="50" cy="66" r="14"/><circle cx="50" cy="66" r="7"/><circle cx="70" cy="62" r="14"/><circle cx="70" cy="62" r="7"/>`,
  },
  baranka3: {
    plate: `<circle cx="50" cy="55" r="23" fill="#2b2b2b"/>`,
    holes: `<circle cx="50" cy="55" r="12" fill="#ffffff"/><circle cx="50" cy="40" r="1.6" fill="#ffffff"/><circle cx="63" cy="55" r="1.6" fill="#ffffff"/><circle cx="50" cy="70" r="1.6" fill="#ffffff"/>`,
  },

  /* ── Балалайка (Масленица) ── */
  balalayka: {
    outline: `<path d="M50 44 L74 86 Q50 92 26 86 Z"/><rect x="46.5" y="18" width="7" height="26"/><circle cx="50" cy="14" r="4.5"/><path d="M46 86 V20 M50 88 V18 M54 86 V20"/><circle cx="50" cy="64" r="4"/>`,
    dots: `<circle cx="46" cy="10" r="1.2" fill="#2b2b2b" stroke="none"/><circle cx="54" cy="10" r="1.2" fill="#2b2b2b" stroke="none"/>`,
  },
  balalayka2: {
    outline: `<path d="M50 44 L74 86 Q50 92 26 86 Z"/><rect x="46.5" y="18" width="7" height="26"/><circle cx="50" cy="14" r="4.5"/><path d="M46 86 V20 M50 88 V18 M54 86 V20"/><circle cx="50" cy="64" r="4"/>`,
    dots: `<circle cx="44" cy="74" r="2" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="74" r="2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="80" r="2" fill="#2b2b2b" stroke="none"/><circle cx="46" cy="10" r="1.2" fill="#2b2b2b" stroke="none"/><circle cx="54" cy="10" r="1.2" fill="#2b2b2b" stroke="none"/>`,
  },
  balalayka3: {
    plate: `<g fill="#2b2b2b"><path d="M50 44 L74 86 Q50 92 26 86 Z"/><rect x="46.5" y="18" width="7" height="26"/><circle cx="50" cy="14" r="4.5"/></g>`,
    holes: `<path d="M46 86 V22 M50 88 V20 M54 86 V22" stroke="#ffffff" stroke-width="1.4"/><circle cx="50" cy="64" r="3.5" fill="#ffffff"/><circle cx="46" cy="10" r="1.2" fill="#ffffff"/><circle cx="54" cy="10" r="1.2" fill="#ffffff"/>`,
  },

  /* ── Ракеты (День космонавтики) ── */
  raketa: {
    outline: `<path d="M50 10 Q60 22 60 40 V64 H40 V40 Q40 22 50 10 Z"/><path d="M40 54 L26 72 L40 72 Z"/><path d="M60 54 L74 72 L60 72 Z"/><circle cx="50" cy="36" r="6"/><path d="M44 64 L42 70 H58 L56 64"/><path d="M45 72 Q50 86 55 72"/>`,
  },
  raketa2: {
    plate: `<g fill="#2b2b2b"><path d="M50 10 Q60 22 60 40 V64 H40 V40 Q40 22 50 10 Z"/><path d="M40 54 L26 72 L40 72 Z"/><path d="M60 54 L74 72 L60 72 Z"/><path d="M44 64 L42 70 H58 L56 64 Z"/></g>`,
    holes: `<circle cx="50" cy="36" r="6" fill="#ffffff"/><path fill="#ffffff" d="${starPath(50, 52, 5.5, 2.2)}"/>`,
  },
  raketa3: {
    outline: `<path d="M50 10 Q60 22 60 40 V64 H40 V40 Q40 22 50 10 Z"/><path d="M40 54 L26 72 L40 72 Z"/><path d="M60 54 L74 72 L60 72 Z"/><circle cx="50" cy="36" r="6"/><path d="M44 64 L42 70 H58 L56 64"/><path d="M45 72 Q50 86 55 72"/>`,
    dots: `<circle cx="16" cy="22" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="84" cy="18" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="20" cy="62" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="82" cy="58" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="14" cy="42" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="88" cy="40" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },

  /* ── Спутники (День космонавтики) ── */
  sputnik: {
    outline: `<rect x="40" y="42" width="20" height="20"/><rect x="18" y="46" width="18" height="12"/><rect x="64" y="46" width="18" height="12"/><path d="M36 52 H40 M60 52 H64 M23 46 V58 M28 46 V58 M33 46 V58 M69 46 V58 M74 46 V58 M79 46 V58"/><path d="M50 42 V30"/><circle cx="50" cy="28" r="2.5"/>`,
    dots: `<circle cx="46" cy="52" r="2" fill="#2b2b2b" stroke="none"/><circle cx="54" cy="52" r="2" fill="#2b2b2b" stroke="none"/>`,
  },
  sputnik2: {
    outline: `<rect x="40" y="42" width="20" height="20"/><rect x="18" y="46" width="18" height="12"/><rect x="64" y="46" width="18" height="12"/><path d="M36 52 H40 M60 52 H64 M23 46 V58 M28 46 V58 M33 46 V58 M69 46 V58 M74 46 V58 M79 46 V58"/><path d="M60 34 Q70 24 80 34 Q70 41 60 34 Z"/><path d="M70 40 V46"/>`,
    dots: `<circle cx="46" cy="52" r="2" fill="#2b2b2b" stroke="none"/><circle cx="54" cy="52" r="2" fill="#2b2b2b" stroke="none"/>`,
  },
  sputnik3: {
    plate: `<g fill="#2b2b2b"><rect x="40" y="42" width="20" height="20"/><rect x="18" y="46" width="18" height="12"/><rect x="64" y="46" width="18" height="12"/><path d="M50 42 V30" stroke="#2b2b2b" stroke-width="2.5" fill="none"/></g><circle cx="50" cy="28" r="2.5" fill="#2b2b2b"/>`,
    holes: `<circle cx="46" cy="52" r="2" fill="#ffffff"/><circle cx="54" cy="52" r="2" fill="#ffffff"/><path d="M23 46 V58 M28 46 V58 M33 46 V58 M69 46 V58 M74 46 V58 M79 46 V58" stroke="#ffffff" stroke-width="1.6"/>`,
  },

  /* ── Планеты (День космонавтики) ── */
  planeta: {
    outline: `<circle cx="50" cy="50" r="26"/><ellipse cx="50" cy="50" rx="44" ry="12" transform="rotate(-18 50 50)"/><path d="M25 46 Q50 40 75 46"/>`,
    dots: `<circle cx="42" cy="56" r="2" fill="#2b2b2b" stroke="none"/><circle cx="58" cy="60" r="2" fill="#2b2b2b" stroke="none"/>`,
  },
  planeta2: {
    outline: `<circle cx="50" cy="52" r="36"/><path d="M34 34 Q42 28 50 32 Q54 38 46 42 Q36 44 34 34 Z"/><path d="M56 58 Q66 54 68 62 Q64 70 56 66 Q52 62 56 58 Z"/><path d="M38 62 Q44 60 46 66 Q40 70 38 62 Z"/>`,
  },
  planeta3: {
    outline: `<circle cx="50" cy="52" r="34"/><circle cx="40" cy="40" r="5"/><circle cx="62" cy="48" r="4"/><circle cx="48" cy="64" r="6"/><circle cx="64" cy="68" r="3"/>`,
  },

  /* ── Кометы (День космонавтики) ── */
  kometa: {
    outline: `<circle cx="30" cy="68" r="12"/><path d="M40 61 L78 23 M42 67 L86 50 M41 74 L84 76"/>`,
    dots: `<circle cx="60" cy="42" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="74" cy="38" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="70" cy="60" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="78" cy="74" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  kometa2: {
    outline: `<circle cx="28" cy="70" r="10"/><path d="M36 64 L84 26 M37 68 L92 38 M38 72 L94 52 M37 76 L90 66 M35 80 L84 80"/>`,
  },
  kometa3: {
    plate: `<g fill="#2b2b2b"><circle cx="30" cy="68" r="12"/><path d="M40 62 L82 22 L88 34 L46 72 Z"/><path d="M40 70 L90 60 L88 74 L44 78 Z"/></g>`,
    holes: `<circle cx="28" cy="66" r="1.5" fill="#ffffff"/><circle cx="33" cy="71" r="1.5" fill="#ffffff"/><path fill="#ffffff" d="${starPath(74, 34, 4, 1.6)}"/>`,
  },

  /* ── Космонавты (День космонавтики) ── */
  kosmonavt: {
    outline: `<circle cx="50" cy="24" r="10"/><circle cx="50" cy="23" r="5.5"/><rect x="40" y="34" width="20" height="28" rx="3"/><rect x="32" y="36" width="7" height="18"/><path d="M40 38 L32 52 M60 38 L68 52"/><circle cx="32" cy="54" r="2.5"/><circle cx="68" cy="54" r="2.5"/><rect x="42" y="62" width="6" height="18" rx="2"/><rect x="52" y="62" width="6" height="18" rx="2"/><rect x="41" y="80" width="8" height="5" rx="2"/><rect x="51" y="80" width="8" height="5" rx="2"/><path d="M40 56 H60"/>`,
    dots: `<circle cx="45" cy="44" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="55" cy="44" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="50" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  kosmonavt2: {
    outline: `<circle cx="50" cy="24" r="10"/><circle cx="50" cy="23" r="5.5"/><rect x="40" y="34" width="20" height="28" rx="3"/><rect x="32" y="36" width="7" height="18"/><path d="M40 38 L32 52"/><circle cx="32" cy="54" r="2.5"/><path d="M60 38 L70 28"/><path d="M70 28 V12"/><path d="M70 12 L84 16 L70 21 Z"/><rect x="42" y="62" width="6" height="18" rx="2"/><rect x="52" y="62" width="6" height="18" rx="2"/><rect x="41" y="80" width="8" height="5" rx="2"/><rect x="51" y="80" width="8" height="5" rx="2"/><path d="M40 56 H60"/>`,
    dots: `<circle cx="45" cy="44" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="55" cy="44" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="50" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  kosmonavt3: {
    plate: `<g fill="#2b2b2b"><circle cx="50" cy="24" r="10"/><rect x="40" y="34" width="20" height="28" rx="3"/><rect x="32" y="36" width="7" height="18"/><rect x="42" y="62" width="6" height="18" rx="2"/><rect x="52" y="62" width="6" height="18" rx="2"/><rect x="41" y="80" width="8" height="5" rx="2"/><rect x="51" y="80" width="8" height="5" rx="2"/></g><path d="M40 38 L32 52 M60 38 L68 52" stroke="#2b2b2b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    holes: `<ellipse cx="50" cy="23.5" rx="4.5" ry="4" fill="#ffffff"/><path d="M40 56 H60" stroke="#ffffff" stroke-width="1.6"/><circle cx="45" cy="44" r="1.5" fill="#ffffff"/><circle cx="55" cy="44" r="1.5" fill="#ffffff"/>`,
  },

  /* ── Месяц (День космонавтики) ── */
  luna: {
    outline: `<path d="M62 12 A40 40 0 1 0 62 88 A38 38 0 0 1 62 12 Z"/>`,
  },
  luna2: {
    outline: `<path d="M62 12 A40 40 0 1 0 62 88 A38 38 0 0 1 62 12 Z"/><path d="M15 42 Q18 45 21 42 M15 50 Q18 53 21 50"/>`,
    dots: `<circle cx="78" cy="26" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="84" cy="44" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="74" cy="62" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="86" cy="70" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="80" cy="84" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  luna3: {
    plate: `<path fill="#2b2b2b" d="M62 12 A40 40 0 1 0 62 88 A38 38 0 0 1 62 12 Z"/>`,
    holes: `<path fill="#ffffff" d="${starPath(17, 38, 5, 2)}"/><circle cx="16" cy="56" r="1.5" fill="#ffffff"/><circle cx="19" cy="66" r="1.5" fill="#ffffff"/>`,
  },

  /* ── Телескопы (День космонавтики) ── */
  teleskop: {
    outline: `<path d="M34 46 L64 22 L72 33 L42 57 Z"/><circle cx="52" cy="55" r="3"/><path d="M52 55 L38 86 M52 55 L66 86 M52 55 V86"/>`,
  },
  teleskop2: {
    outline: `<path d="M34 46 L64 22 L72 33 L42 57 Z"/><circle cx="52" cy="55" r="3"/><path d="M52 55 L38 86 M52 55 L66 86 M52 55 V86"/>`,
    dots: `<circle cx="80" cy="20" r="2" fill="#2b2b2b" stroke="none"/><circle cx="88" cy="36" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="86" cy="52" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  teleskop3: {
    plate: `<path fill="#2b2b2b" d="M34 46 L64 22 L72 33 L42 57 Z"/><path d="M52 55 L38 86 M52 55 L66 86 M52 55 V86" stroke="#2b2b2b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    holes: `<path d="M42 48 L66 29" stroke="#ffffff" stroke-width="2"/><circle cx="52" cy="55" r="2.5" fill="#ffffff"/>`,
  },

  /* ── Яйца (Пасха) ── */
  yaytso: {
    outline: `<path d="${EGG_PATH}"/><path d="M30 44 Q50 40 70 44 M30 60 Q50 56 70 60"/>`,
  },
  yaytso2: {
    outline: `<path d="${EGG_PATH}"/>`,
    dots: `<circle cx="40" cy="40" r="3" fill="#2b2b2b" stroke="none"/><circle cx="58" cy="36" r="3" fill="#2b2b2b" stroke="none"/><circle cx="48" cy="52" r="3" fill="#2b2b2b" stroke="none"/><circle cx="60" cy="58" r="3" fill="#2b2b2b" stroke="none"/><circle cx="38" cy="64" r="3" fill="#2b2b2b" stroke="none"/>`,
  },
  yaytso3: {
    plate: `<path fill="#2b2b2b" d="${EGG_PATH}"/>`,
    holes: `<path d="M28 48 Q39 42 50 48 Q61 54 72 48" stroke="#ffffff" stroke-width="2.5" fill="none"/><path d="M32 62 Q43 56 50 62 Q59 68 68 62" stroke="#ffffff" stroke-width="2" fill="none"/><circle cx="50" cy="28" r="2.5" fill="#ffffff"/>`,
  },

  /* ── Куличи (Пасха) ── */
  kulich: {
    outline: `<path d="M32 48 H68 V78 Q68 82 64 82 H36 Q32 82 32 78 Z"/><path d="M32 48 Q32 34 42 32 H58 Q68 34 68 48 Z"/><path d="M38 48 Q37 54 39 58 M50 48 Q49 55 51 62 M62 48 Q63 54 61 58"/>`,
    dots: `<circle cx="40" cy="66" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="70" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="60" cy="66" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="46" cy="74" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  kulich2: {
    outline: `<path d="M32 48 H68 V78 Q68 82 64 82 H36 Q32 82 32 78 Z"/><path d="M32 48 Q32 34 42 32 H58 Q68 34 68 48 Z"/><rect x="46" y="16" width="8" height="16"/><path d="M50 8 C46 12 46 15 50 16 C54 15 54 12 50 8 Z"/><path d="M38 48 Q37 54 39 58 M62 48 Q63 54 61 58"/>`,
    dots: `<circle cx="42" cy="66" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="72" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="58" cy="66" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  kulich3: {
    plate: `<g fill="#2b2b2b"><path d="M32 48 H68 V78 Q68 82 64 82 H36 Q32 82 32 78 Z"/><path d="M32 48 Q32 34 42 32 H58 Q68 34 68 48 Z"/></g>`,
    holes: `<path d="M38 48 Q37 54 39 58 M50 48 Q49 55 51 62 M62 48 Q63 54 61 58" stroke="#ffffff" stroke-width="1.8" fill="none"/><circle cx="40" cy="66" r="1.8" fill="#ffffff"/><circle cx="50" cy="70" r="1.8" fill="#ffffff"/><circle cx="60" cy="66" r="1.8" fill="#ffffff"/>`,
  },

  /* ── Цыплята (Пасха) ── */
  tsiplenok: {
    outline: `<circle cx="50" cy="60" r="18"/><circle cx="50" cy="40" r="13"/><path d="M37 38 L27 41 L37 44 Z"/><path d="M50 58 Q62 56 60 66 Q54 68 48 63"/><path d="M44 78 V86 M56 78 V86"/><path d="M44 86 H39 M44 86 H49 M56 86 H51 M56 86 H61"/>`,
    dots: `<circle cx="44" cy="36" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  tsiplenok2: {
    outline: `<circle cx="50" cy="44" r="12"/><path d="M46 46 L54 46 L50 51 Z"/><path d="M30 58 L36 62 L42 56 L48 62 L54 56 L60 62 L66 56 L70 60 Q70 80 50 80 Q30 80 30 58 Z"/><path d="M44 80 V88 M56 80 V88"/><path d="M44 88 H39 M44 88 H49 M56 88 H51 M56 88 H61"/>`,
    dots: `<circle cx="45" cy="41" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="55" cy="41" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  tsiplenok3: {
    plate: `<g fill="#2b2b2b"><circle cx="50" cy="60" r="18"/><circle cx="50" cy="40" r="13"/><path d="M37 38 L27 41 L37 44 Z"/></g>`,
    holes: `<circle cx="44" cy="36" r="1.8" fill="#ffffff"/><path d="M50 58 Q62 56 60 66 Q54 68 48 63" stroke="#ffffff" stroke-width="1.6" fill="none"/>`,
  },

  /* ── Корзинки (Пасха) ── */
  korzinka: {
    outline: `<path d="M26 52 H74 L68 78 Q66 82 60 82 H40 Q34 82 32 78 Z"/><path d="M30 60 H70 M32 68 H68 M34 76 H66"/><path d="M32 52 Q50 30 68 52"/>`,
  },
  korzinka2: {
    outline: `<path d="M26 56 H74 L68 80 Q66 84 60 84 H40 Q34 84 32 80 Z"/><path d="M30 64 H70 M32 72 H68 M34 78 H66"/><path d="M40 52 C36 40 38 30 44 30 C50 30 52 40 48 52 Z"/><path d="M56 52 C52 40 54 30 60 30 C66 30 68 40 64 52 Z"/>`,
  },
  korzinka3: {
    plate: `<g fill="#2b2b2b"><path d="M26 56 H74 L68 80 Q66 84 60 84 H40 Q34 84 32 80 Z"/><path d="M40 52 C36 40 38 30 44 30 C50 30 52 40 48 52 Z"/><path d="M56 52 C52 40 54 30 60 30 C66 30 68 40 64 52 Z"/></g>`,
    holes: `<path d="M30 64 H70 M32 72 H68 M34 78 H66" stroke="#ffffff" stroke-width="1.6"/><circle cx="42" cy="44" r="2" fill="#ffffff"/><circle cx="60" cy="44" r="2" fill="#ffffff"/>`,
  },

  /* ── Верба (Пасха) ── */
  verba: {
    outline: `<path d="M50 88 C48 70 46 52 42 22"/><path d="M46 62 Q38 56 34 48 M46 46 Q54 42 58 34 M44 34 Q38 30 36 22"/>${[[47, 74, 5], [45, 58, 8], [43, 42, 12], [41, 28, 15], [34, 46, -20], [58, 32, -40], [36, 20, -30]].map(([cx, cy, r]) => `<ellipse cx="${cx}" cy="${cy}" rx="3" ry="5" transform="rotate(${r} ${cx} ${cy})"/>`).join('')}`,
  },
  verba2: {
    outline: `<path d="M38 62 H62 V67 H38 Z"/><path d="M40 67 H60 L56 86 H44 Z"/><path d="M50 62 C48 50 46 38 44 24"/><path d="M46 48 Q54 44 58 36"/>${[[47, 54, 5], [45, 40, 10], [43, 28, 15], [58, 34, -40]].map(([cx, cy, r]) => `<ellipse cx="${cx}" cy="${cy}" rx="3" ry="5" transform="rotate(${r} ${cx} ${cy})"/>`).join('')}`,
  },
  verba3: {
    plate: `<path d="M50 88 C48 70 46 52 42 22" stroke="#2b2b2b" stroke-width="3" fill="none"/>${[[47, 74, 5], [45, 58, 8], [43, 42, 12], [41, 28, 15], [34, 46, -20], [58, 32, -40], [36, 20, -30]].map(([cx, cy, r]) => `<ellipse fill="#2b2b2b" cx="${cx}" cy="${cy}" rx="3.4" ry="5.4" transform="rotate(${r} ${cx} ${cy})"/>`).join('')}`,
    holes: `<circle cx="43" cy="28" r="1.4" fill="#ffffff"/><circle cx="34" cy="46" r="1.4" fill="#ffffff"/><circle cx="45" cy="58" r="1.4" fill="#ffffff"/>`,
  },

  /* ── Кролики (Пасха) ── */
  krolik: {
    outline: `<circle cx="50" cy="62" r="14"/><ellipse cx="40" cy="36" rx="5" ry="15" transform="rotate(-10 40 36)"/><ellipse cx="60" cy="36" rx="5" ry="15" transform="rotate(10 60 36)"/><path d="M36 66 L28 64 M36 70 L28 72 M64 66 L72 64 M64 70 L72 72"/>`,
    dots: `<circle cx="44" cy="58" r="2" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="58" r="2" fill="#2b2b2b" stroke="none"/><path fill="#2b2b2b" stroke="none" d="M48 64 L52 64 L50 67 Z"/>`,
  },
  krolik2: {
    outline: `<circle cx="50" cy="62" r="14"/><ellipse cx="40" cy="36" rx="5" ry="15" transform="rotate(-10 40 36)"/><ellipse cx="60" cy="36" rx="5" ry="15" transform="rotate(10 60 36)"/><path d="M36 66 L28 64 M36 70 L28 72 M64 66 L72 64 M64 70 L72 72"/><path transform="translate(50 81) scale(0.2) translate(-50 -48)" d="${EGG_PATH}"/><path d="M38 74 Q36 80 41 82 M62 74 Q64 80 59 82"/>`,
    dots: `<circle cx="44" cy="58" r="2" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="58" r="2" fill="#2b2b2b" stroke="none"/><path fill="#2b2b2b" stroke="none" d="M48 64 L52 64 L50 67 Z"/>`,
  },
  krolik3: {
    plate: `<g fill="#2b2b2b"><circle cx="50" cy="62" r="14"/><ellipse cx="40" cy="36" rx="5" ry="15" transform="rotate(-10 40 36)"/><ellipse cx="60" cy="36" rx="5" ry="15" transform="rotate(10 60 36)"/></g>`,
    holes: `<circle cx="44" cy="58" r="2" fill="#ffffff"/><circle cx="56" cy="58" r="2" fill="#ffffff"/><ellipse cx="40" cy="37" rx="2.4" ry="10" transform="rotate(-10 40 37)" fill="#ffffff"/><ellipse cx="60" cy="37" rx="2.4" ry="10" transform="rotate(10 60 37)" fill="#ffffff"/>`,
  },

  /* ── Колокола (Пасха) ── */
  pasbell: {
    outline: `<path d="M32 66 Q32 40 50 38 Q68 40 68 66 Q73 72 78 76 H22 Q27 72 32 66 Z"/><circle cx="50" cy="34" r="3.5"/><path d="M32 70 Q50 64 68 70"/><circle cx="50" cy="82" r="4"/>`,
  },
  pasbell2: {
    outline: `<path d="M32 66 Q32 40 50 38 Q68 40 68 66 Q73 72 78 76 H22 Q27 72 32 66 Z"/><path d="M32 70 Q50 64 68 70"/><circle cx="50" cy="82" r="4"/><path d="M47 36 C40 30 34 34 38 40 C42 44 46 42 47 38 M53 36 C60 30 66 34 62 40 C58 44 54 42 53 38"/>`,
  },
  pasbell3: {
    plate: `<g fill="#2b2b2b"><path d="M32 66 Q32 40 50 38 Q68 40 68 66 Q73 72 78 76 H22 Q27 72 32 66 Z"/><circle cx="50" cy="82" r="4"/></g>`,
    holes: `<path d="M32 70 Q50 64 68 70" stroke="#ffffff" stroke-width="1.8" fill="none"/><circle cx="42" cy="56" r="1.8" fill="#ffffff"/><circle cx="50" cy="52" r="1.8" fill="#ffffff"/><circle cx="58" cy="56" r="1.8" fill="#ffffff"/>`,
  },

  /* ── Гвоздики (9 мая) ── */
  gvozdika: {
    outline: `<path d="M36 26 L40 15 L44 24 L48 13 L52 24 L56 13 L60 24 L64 15 L68 26 Q66 37 52 39 Q38 37 36 26 Z"/><path d="M52 39 V84"/><path d="M52 62 C44 60 40 52 40 46 C48 48 52 54 52 62 Z"/><path d="M52 72 C60 70 64 62 64 56 C56 58 52 64 52 72 Z"/>`,
  },
  gvozdika2: {
    outline: `<path d="M36 26 L40 15 L44 24 L48 13 L52 24 L56 13 L60 24 L64 15 L68 26 Q66 37 52 39 Q38 37 36 26 Z"/><path d="M52 39 V84"/><path d="M52 62 C44 60 40 52 40 46 C48 48 52 54 52 62 Z"/><path d="M52 72 C60 70 64 62 64 56 C56 58 52 64 52 72 Z"/><path d="M17 44 L20 36 L23 42 L26 34 L29 41 L32 37 L35 44 Q33 52 26 53 Q19 52 17 44 Z"/><path d="M26 53 C36 56 46 60 52 62"/>`,
  },
  gvozdika3: {
    plate: `<g fill="#2b2b2b"><path d="M36 26 L40 15 L44 24 L48 13 L52 24 L56 13 L60 24 L64 15 L68 26 Q66 37 52 39 Q38 37 36 26 Z"/><rect x="50" y="39" width="4" height="45"/><path d="M52 62 C44 60 40 52 40 46 C48 48 52 54 52 62 Z"/><path d="M52 72 C60 70 64 62 64 56 C56 58 52 64 52 72 Z"/></g>`,
    holes: `<path d="M46 50 C42 46 38 48 40 52 C42 55 45 54 46 51 M58 50 C62 46 66 48 64 52 C62 55 59 54 58 51" stroke="#ffffff" stroke-width="1.4" fill="none"/>`,
  },

  /* ── Голуби (9 мая) ── */
  golub: {
    outline: `<path d="M22 58 Q28 44 46 44 L66 36 L58 48 Q70 50 72 58 Q56 68 36 66 Q26 64 22 58 Z"/><path d="M44 48 Q36 28 52 24 Q46 36 54 44 Z"/><path d="M24 58 L12 64 L24 64 Z"/><path d="M70 54 L80 48"/><circle cx="64" cy="50" r="1.5"/>`,
  },
  golub2: {
    outline: `<path d="M28 66 Q28 50 44 50 Q60 50 62 62 L74 56 L66 66 Q70 68 70 72 Q50 80 32 76 Q28 72 28 66 Z"/><circle cx="60" cy="46" r="7"/><path d="M67 46 L74 48 L67 50 Z"/><path d="M28 66 L14 60 L20 70 Z"/><path d="M44 76 V82 M52 76 V82"/><path d="M44 82 H40 M44 82 H48 M52 82 H48 M52 82 H56"/>`,
    dots: `<circle cx="62" cy="45" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  golub3: {
    plate: `<g fill="#2b2b2b"><path d="M22 58 Q28 44 46 44 L66 36 L58 48 Q70 50 72 58 Q56 68 36 66 Q26 64 22 58 Z"/><path d="M44 48 Q36 28 52 24 Q46 36 54 44 Z"/><path d="M24 58 L12 64 L24 64 Z"/></g>`,
    holes: `<circle cx="64" cy="50" r="1.5" fill="#ffffff"/><path d="M70 54 L80 48" stroke="#ffffff" stroke-width="1.6"/>`,
  },

  /* ── Вечный огонь (9 мая) ── */
  ogon: {
    outline: `<path d="M30 80 L34 64 H66 L70 80 Z"/><path d="${starPath(50, 66, 12, 5)}"/><path d="M44 56 Q40 42 50 28 Q60 42 56 56 Q53 52 50 56 Q47 52 44 56 Z"/>`,
  },
  ogon2: {
    outline: `<path d="M34 58 H66 Q64 70 50 74 Q36 70 34 58 Z"/><path d="M42 58 Q38 40 50 22 Q62 40 58 58 Q54 52 50 58 Q46 52 42 58 Z"/><path d="M30 74 H70 L66 84 H34 Z"/>`,
  },
  ogon3: {
    plate: `<g fill="#2b2b2b"><path d="M30 80 L34 64 H66 L70 80 Z"/><path d="${starPath(50, 66, 12, 5)}"/><path d="M44 56 Q40 42 50 28 Q60 42 56 56 Q53 52 50 56 Q47 52 44 56 Z"/></g>`,
    holes: `<path fill="#ffffff" transform="translate(50 47) scale(0.45) translate(-50 -42)" d="M44 56 Q40 42 50 28 Q60 42 56 56 Q53 52 50 56 Q47 52 44 56 Z"/>`,
  },

  /* ── Салют (9 мая) ── */
  salyut: {
    outline: `<path d="${starPath(30, 30, 10, 4)}"/><path d="${starPath(70, 24, 12, 5)}"/><path d="${starPath(52, 56, 9, 3.5)}"/>`,
    dots: `<circle cx="44" cy="14" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="86" cy="44" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="22" cy="52" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="66" cy="74" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="40" cy="80" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  salyut2: {
    outline: `<path d="M14 88 V62 H30 V88 M30 88 V52 H46 V88 M46 88 V66 H62 V88 M62 88 V56 H78 V88 M78 88 V70 H90 V88"/><path d="${starPath(30, 26, 10, 4)}"/><path d="${starPath(70, 20, 12, 5)}"/>`,
    dots: `<circle cx="22" cy="70" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="38" cy="60" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="54" cy="74" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="70" cy="64" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="84" cy="76" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="52" cy="12" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="90" cy="40" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="10" cy="36" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },
  salyut3: {
    plate: `<g fill="#2b2b2b"><path d="${starPath(30, 30, 12, 5)}"/><path d="${starPath(70, 26, 14, 5.5)}"/><path d="${starPath(50, 62, 10, 4)}"/></g>`,
    holes: `<circle cx="30" cy="30" r="2" fill="#ffffff"/><circle cx="70" cy="26" r="2" fill="#ffffff"/><circle cx="50" cy="62" r="2" fill="#ffffff"/>`,
  },

  /* ── Пилотки (9 мая) ── */
  pilotka: {
    outline: `<path d="M32 42 Q50 16 68 42 Z"/><path d="M38 42 Q50 50 62 42"/><path d="M44 26 V40 M56 26 V40"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" d="${starPath(50, 32, 5, 2)}"/>`,
  },
  pilotka2: {
    outline: `<path d="M32 42 Q50 16 68 42 Z"/><path d="M38 42 Q50 50 62 42"/><path d="M44 26 V40 M56 26 V40"/><path d="M62 28 L64 23 L66 27 L68 22 L70 27 L72 23 L74 28 Q73 33 68 34 Q63 33 62 28 Z"/><path d="M68 34 V40"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" d="${starPath(50, 32, 5, 2)}"/>`,
  },
  pilotka3: {
    plate: `<path fill="#2b2b2b" d="M32 42 Q50 16 68 42 Z"/>`,
    holes: `<path fill="#ffffff" d="${starPath(50, 32, 5, 2)}"/><path d="M44 26 V40 M56 26 V40" stroke="#ffffff" stroke-width="1.4"/><path d="M38 42 Q50 50 62 42" stroke="#ffffff" stroke-width="1.6" fill="none"/>`,
  },

  /* ── Медали (9 мая) ── */
  medal: {
    outline: `<path d="M38 20 H62 V34 H38 Z"/><path d="M46 20 V34 M54 20 V34"/><circle cx="50" cy="56" r="16"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" d="${starPath(50, 56, 8, 3.2)}"/>`,
  },
  medal2: {
    outline: `<path d="M38 20 H62 V34 H38 Z"/><path d="M46 20 V34 M54 20 V34"/><circle cx="50" cy="56" r="16"/><path d="M32 68 Q22 62 24 48 M68 68 Q78 62 76 48"/><ellipse cx="26" cy="62" rx="2" ry="3.5" transform="rotate(-30 26 62)"/><ellipse cx="24" cy="54" rx="2" ry="3.5" transform="rotate(-80 24 54)"/><ellipse cx="74" cy="62" rx="2" ry="3.5" transform="rotate(30 74 62)"/><ellipse cx="76" cy="54" rx="2" ry="3.5" transform="rotate(80 76 54)"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" d="${starPath(50, 56, 8, 3.2)}"/>`,
  },
  medal3: {
    plate: `<g fill="#2b2b2b"><path d="M38 20 H62 V34 H38 Z"/><circle cx="50" cy="56" r="16"/></g>`,
    holes: `<path d="M46 20 V34 M54 20 V34" stroke="#ffffff" stroke-width="1.6"/><path fill="#ffffff" d="${starPath(50, 56, 8, 3.2)}"/>`,
  },

  /* ── Башня (9 мая) ── */
  bashnya: {
    outline: `<path d="M38 50 V44 H43 V50 H48 V44 H52 V50 H57 V44 H62 V50"/><path d="M38 50 H62 V82 H38 Z"/><path d="M38 44 Q50 26 62 44"/><path d="M50 28 V22"/><path d="M44 82 V72 Q50 66 56 72 V82"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" d="${starPath(50, 18, 4.5, 1.8)}"/>`,
  },
  bashnya2: {
    outline: `<path d="M38 50 V44 H43 V50 H48 V44 H52 V50 H57 V44 H62 V50"/><path d="M38 50 H62 V82 H38 Z"/><path d="M38 44 Q50 26 62 44"/><path d="M50 28 V22"/><path d="M44 82 V72 Q50 66 56 72 V82"/><circle cx="50" cy="60" r="6"/><path d="M50 60 L50 56.5 M50 60 L52.8 60"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" d="${starPath(50, 18, 4.5, 1.8)}"/>`,
  },
  bashnya3: {
    plate: `<g fill="#2b2b2b"><path d="M38 50 V44 H43 V50 H48 V44 H52 V50 H57 V44 H62 V50 H38 Z"/><path d="M38 50 H62 V82 H38 Z"/><path d="M38 44 Q50 26 62 44 Z"/></g>`,
    holes: `<path fill="#ffffff" d="${starPath(50, 18, 4.5, 1.8)}"/><path d="M44 82 V72 Q50 66 56 72 V82" stroke="#ffffff" stroke-width="1.6" fill="none"/><rect x="44" y="58" width="4" height="6" fill="#ffffff"/><rect x="52" y="58" width="4" height="6" fill="#ffffff"/>`,
  },

  /* ── Воздушные шары (День рождения) ── */
  sharik: {
    outline: `<ellipse cx="50" cy="42" rx="20" ry="24"/><path d="M46 66 L54 66 L50 72 Z"/><path d="M50 72 Q42 78 48 84 Q52 88 46 92"/>`,
  },
  sharik2: {
    outline: `<ellipse cx="36" cy="44" rx="16" ry="20"/><ellipse cx="64" cy="50" rx="16" ry="20"/><path d="M33 64 L39 64 L36 69 Z"/><path d="M61 70 L67 70 L64 75 Z"/><path d="M36 69 Q30 78 36 88 M64 75 Q58 82 64 90"/>`,
  },
  sharik3: {
    plate: `<g fill="#2b2b2b"><ellipse cx="50" cy="42" rx="20" ry="24"/><path d="M46 66 L54 66 L50 72 Z"/></g>`,
    holes: `<ellipse cx="42" cy="32" rx="4" ry="7" transform="rotate(20 42 32)" fill="#ffffff"/>`,
  },

  /* ── Торты (День рождения) ── */
  tort: {
    outline: `<path d="M26 60 H74 V80 Q74 84 70 84 H30 Q26 84 26 80 Z"/><path d="M26 60 Q32 54 38 60 Q44 66 50 60 Q56 54 62 60 Q68 66 74 60"/><rect x="47" y="40" width="6" height="18"/><path d="M50 34 C47 37 47 40 50 41 C53 40 53 37 50 34 Z"/>`,
    dots: `<circle cx="36" cy="58" r="2.5" fill="#2b2b2b" stroke="none"/><circle cx="64" cy="58" r="2.5" fill="#2b2b2b" stroke="none"/>`,
  },
  tort2: {
    outline: `<path d="M22 66 H78 V82 Q78 86 74 86 H26 Q22 86 22 82 Z"/><path d="M34 48 H66 V66 H34 Z"/><path d="M34 48 Q38 42 44 48 Q50 42 56 48 Q62 42 66 48"/><rect x="47" y="30" width="6" height="16"/><path d="M50 24 C47 27 47 30 50 31 C53 30 53 27 50 24 Z"/>`,
    dots: `<circle cx="30" cy="74" r="2.5" fill="#2b2b2b" stroke="none"/><circle cx="70" cy="74" r="2.5" fill="#2b2b2b" stroke="none"/>`,
  },
  tort3: {
    plate: `<g fill="#2b2b2b"><path d="M26 60 H74 V80 Q74 84 70 84 H30 Q26 84 26 80 Z"/><rect x="47" y="40" width="6" height="18"/></g>`,
    holes: `<path d="M26 60 Q32 54 38 60 Q44 66 50 60 Q56 54 62 60 Q68 66 74 60" stroke="#ffffff" stroke-width="1.8" fill="none"/><path d="M50 34 C47 37 47 40 50 41 C53 40 53 37 50 34 Z" fill="#ffffff"/>`,
  },

  /* ── Гирлянды (День рождения) ── */
  girlyanda: {
    outline: `<path d="M10 28 Q50 46 90 28"/><path d="M14 30 L26 34 L20 46 Z"/><path d="M30 36 L42 40 L36 52 Z"/><path d="M44 40 L56 44 L50 56 Z"/><path d="M58 36 L70 40 L64 52 Z"/><path d="M74 30 L86 34 L80 46 Z"/>`,
  },
  girlyanda2: {
    outline: `<path d="M10 28 Q50 46 90 28"/><rect x="15" y="30" width="12" height="12"/><rect x="31" y="37" width="12" height="12"/><rect x="45" y="41" width="12" height="12"/><rect x="59" y="37" width="12" height="12"/><rect x="75" y="30" width="12" height="12"/>`,
    dots: `<circle cx="21" cy="36" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="37" cy="43" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="51" cy="47" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="65" cy="43" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="81" cy="36" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  girlyanda3: {
    plate: `<path d="M10 28 Q50 46 90 28" stroke="#2b2b2b" stroke-width="2.5" fill="none"/><path d="M14 30 L26 34 L20 46 Z"/><path d="M44 40 L56 44 L50 56 Z"/><path d="M74 30 L86 34 L80 46 Z"/>`,
    holes: `<circle cx="20" cy="38" r="1.8" fill="#ffffff"/><circle cx="50" cy="48" r="1.8" fill="#ffffff"/><circle cx="80" cy="38" r="1.8" fill="#ffffff"/>`,
  },

  /* ── Колпаки (День рождения) ── */
  kolpak: {
    outline: `<path d="M50 14 L72 74 Q50 82 28 74 Z"/><circle cx="50" cy="12" r="5"/><path d="M38 46 Q50 50 62 46 M34 58 Q50 63 66 58"/>`,
  },
  kolpak2: {
    outline: `<path d="M50 14 L72 74 Q50 82 28 74 Z"/><circle cx="50" cy="12" r="5"/><path d="M38 46 Q50 50 62 46 M34 58 Q50 63 66 58"/>`,
    dots: `<circle cx="44" cy="40" r="2" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="40" r="2" fill="#2b2b2b" stroke="none"/><circle cx="40" cy="56" r="2" fill="#2b2b2b" stroke="none"/><circle cx="60" cy="56" r="2" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="66" r="2" fill="#2b2b2b" stroke="none"/>`,
  },
  kolpak3: {
    plate: `<g fill="#2b2b2b"><path d="M50 14 L72 74 Q50 82 28 74 Z"/><circle cx="50" cy="12" r="5"/></g>`,
    holes: `<path d="M38 46 Q50 50 62 46 M34 58 Q50 63 66 58" stroke="#ffffff" stroke-width="1.8" fill="none"/><circle cx="50" cy="38" r="2" fill="#ffffff"/>`,
  },

  /* ── Мороженое (День рождения) ── */
  morozhenoe: {
    outline: `<path d="M36 54 L64 54 L50 88 Z"/><circle cx="50" cy="44" r="18"/><circle cx="50" cy="23" r="3.5"/><path d="M40 60 H60 M43 68 H57"/>`,
  },
  morozhenoe2: {
    outline: `<path d="M36 54 L64 54 L50 88 Z"/><circle cx="42" cy="40" r="14"/><circle cx="58" cy="40" r="14"/><circle cx="50" cy="22" r="4"/><path d="M40 60 H60 M43 68 H57"/>`,
  },
  morozhenoe3: {
    outline: `<path d="M34 30 H66 V58 Q66 70 50 72 Q34 70 34 58 Z"/><rect x="47" y="72" width="6" height="16"/><path d="M34 44 H66"/>`,
    dots: `<circle cx="30" cy="50" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="70" cy="48" r="1.5" fill="#2b2b2b" stroke="none"/>`,
  },

  /* ── Короны (День рождения) ── */
  korona: {
    outline: `<path d="M26 68 L24 36 L38 50 L50 30 L62 50 L76 36 L74 68 Z"/><path d="M26 62 H74"/>`,
    dots: `<circle cx="32" cy="58" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="56" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="68" cy="58" r="2.6" fill="#2b2b2b" stroke="none"/>`,
  },
  korona2: {
    outline: `<path d="M26 68 L24 36 L38 50 L50 30 L62 50 L76 36 L74 68 Z"/><path d="M26 62 H74"/>`,
    dots: `<circle cx="32" cy="58" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="56" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="68" cy="58" r="2.6" fill="#2b2b2b" stroke="none"/><circle cx="34" cy="48" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="44" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="66" cy="48" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="42" cy="64" r="1.8" fill="#2b2b2b" stroke="none"/><circle cx="58" cy="64" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  korona3: {
    plate: `<path fill="#2b2b2b" d="M26 68 L24 36 L38 50 L50 30 L62 50 L76 36 L74 68 Z"/>`,
    holes: `<circle cx="32" cy="58" r="3" fill="#ffffff"/><circle cx="50" cy="56" r="3" fill="#ffffff"/><circle cx="68" cy="58" r="3" fill="#ffffff"/>`,
  },

  /* ── Конфетти (День рождения) ── */
  konfetti: {
    outline: `<rect x="18" y="20" width="6" height="6" transform="rotate(20 21 23)"/><rect x="60" y="16" width="6" height="6" transform="rotate(-15 63 19)"/><rect x="80" y="52" width="6" height="6" transform="rotate(30 83 55)"/><rect x="26" y="64" width="6" height="6" transform="rotate(-20 29 67)"/><rect x="54" y="82" width="6" height="6" transform="rotate(10 57 85)"/><circle cx="42" cy="34" r="3"/><circle cx="70" cy="34" r="3"/><circle cx="34" cy="48" r="3"/><circle cx="72" cy="72" r="3"/><path d="M46 16 L50 26 M18 44 L28 48 M62 62 L70 70"/>`,
  },
  konfetti2: {
    outline: `<path d="M16 30 Q28 20 40 30 Q52 40 64 30 Q76 20 88 30 M16 52 Q28 42 40 52 Q52 62 64 52 Q76 42 88 52 M16 74 Q28 64 40 74 Q52 84 64 74 Q76 64 88 74"/>`,
  },
  konfetti3: {
    outline: `<path d="M16 32 Q28 22 40 32 Q52 42 64 32 Q76 22 88 32 M16 62 Q28 52 40 62 Q52 72 64 62 Q76 52 88 62"/><rect x="44" y="14" width="6" height="6" transform="rotate(15 47 17)"/><rect x="24" y="82" width="6" height="6" transform="rotate(-12 27 85)"/><circle cx="72" cy="80" r="3"/><circle cx="12" cy="48" r="3"/><circle cx="90" cy="48" r="3"/>`,
  },

  /* ── Портфели (1 сентября) ── */
  portfel: {
    outline: `<rect x="24" y="34" width="52" height="48" rx="6"/><path d="M38 34 Q38 22 50 22 Q62 22 62 34"/><rect x="42" y="50" width="16" height="12" rx="2"/><path d="M42 56 H58"/>`,
  },
  portfel2: {
    outline: `<rect x="24" y="38" width="52" height="46" rx="6"/><path d="M38 38 Q38 26 50 26 Q62 26 62 38"/><path d="M42 54 H58 L56 46 C54 34 46 34 44 46 Z"/>${[0, 1, 2].map((k) => `<ellipse cx="${42 + k * 8}" cy="46" rx="2.4" ry="5" transform="rotate(${-25 + k * 25} ${42 + k * 8} 46)"/>`).join('')}`,
  },
  portfel3: {
    plate: `<g fill="#2b2b2b"><rect x="24" y="34" width="52" height="48" rx="6"/><path d="M38 34 Q38 22 50 22 Q62 22 62 34 Z"/></g>`,
    holes: `<rect x="42" y="50" width="16" height="12" rx="2" fill="#ffffff"/><path d="M42 56 H58" stroke="#2b2b2b" stroke-width="1.4"/><circle cx="30" cy="46" r="2.2" fill="#ffffff"/><circle cx="70" cy="46" r="2.2" fill="#ffffff"/>`,
  },

  /* ── Карандаши (1 сентября) ── */
  karandash: {
    outline: `<path d="M40 20 L60 20 L60 74 L50 88 L40 74 Z"/><path d="M50 88 L46 78 H54 Z"/><path d="M40 26 H60"/><path d="M46 78 V44 M54 78 V44"/>`,
    dots: `<circle cx="50" cy="14" r="2" fill="#2b2b2b" stroke="none"/>`,
  },
  karandash2: {
    outline: `<path d="M28 66 L64 24 L72 32 L36 74 L28 76 Z"/><path d="M64 24 L60 18 L70 10 L74 16 Z"/><path d="M36 74 L28 76 L30 68 Z"/>`,
  },
  karandash3: {
    plate: `<g fill="#2b2b2b"><path d="M40 20 L60 20 L60 74 L50 88 L40 74 Z"/><circle cx="50" cy="14" r="2"/></g>`,
    holes: `<path d="M46 78 V44 M54 78 V44" stroke="#ffffff" stroke-width="1.6"/><path d="M40 26 H60" stroke="#ffffff" stroke-width="1.6"/>`,
  },

  /* ── Линейки (1 сентября) ── */
  lineika: {
    outline: `<rect x="20" y="36" width="60" height="20" rx="3"/><path d="M26 36 V42 M34 36 V40 M42 36 V42 M50 36 V40 M58 36 V42 M66 36 V40 M74 36 V42"/>`,
  },
  lineika2: {
    outline: `<path d="M18 78 L82 78 L82 30 Z"/><path d="M30 78 L30 60 M42 78 L42 52 M54 78 L54 44 M66 78 L66 36"/>`,
  },
  lineika3: {
    plate: `<rect fill="#2b2b2b" x="20" y="36" width="60" height="20" rx="3"/>`,
    holes: `<path d="M26 36 V42 M34 36 V40 M42 36 V42 M50 36 V40 M58 36 V42 M66 36 V40 M74 36 V42" stroke="#ffffff" stroke-width="1.8"/>`,
  },

  /* ── Пеналы (1 сентября) ── */
  penal: {
    outline: `<rect x="20" y="40" width="60" height="26" rx="8"/><path d="M34 40 V66 M66 40 V66"/><path d="M30 40 Q30 34 36 34 M64 66 Q64 72 58 72"/>`,
  },
  penal2: {
    outline: `<path d="M22 58 H78 V72 Q78 76 74 76 H26 Q22 76 22 72 Z"/><path d="M22 58 L30 36 H70 L78 58"/>${[38, 50, 62].map((x) => `<path d="M${x} 58 V${34 - (x - 50) * (x - 50) / 144}"/>`).join('')}<circle cx="38" cy="32" r="2.5"/><circle cx="50" cy="34" r="2.5"/><circle cx="62" cy="32" r="2.5"/>`,
  },
  penal3: {
    plate: `<g fill="#2b2b2b"><rect x="20" y="40" width="60" height="26" rx="8"/></g>`,
    holes: `<path d="M34 40 V66 M66 40 V66" stroke="#ffffff" stroke-width="1.8"/><circle cx="40" cy="53" r="2.2" fill="#ffffff"/><circle cx="50" cy="53" r="2.2" fill="#ffffff"/><circle cx="60" cy="53" r="2.2" fill="#ffffff"/>`,
  },

  /* ── Книги (1 сентября) ── */
  kniga: {
    outline: `<path d="M50 30 Q34 24 18 26 V72 Q34 70 50 76 Q66 70 82 72 V26 Q66 24 50 30 Z"/><path d="M50 30 V76"/><path d="M24 34 Q36 32 44 36 M24 44 Q36 42 44 46 M24 54 Q36 52 44 56"/><path d="M76 34 Q64 32 56 36 M76 44 Q64 42 56 46 M76 54 Q64 52 56 56"/>`,
  },
  kniga2: {
    outline: `<rect x="30" y="22" width="40" height="58" rx="3"/><path d="M30 22 Q40 18 50 22 M30 80 Q40 84 50 80"/><path d="M62 22 V52 L58 46 L54 52 V22"/>`,
  },
  kniga3: {
    plate: `<g fill="#2b2b2b"><rect x="30" y="22" width="40" height="58" rx="3"/></g>`,
    holes: `<path d="M62 22 V52 L58 46 L54 52 V22" fill="#ffffff"/><circle cx="40" cy="34" r="2.2" fill="#ffffff"/><circle cx="40" cy="44" r="2.2" fill="#ffffff"/><circle cx="40" cy="54" r="2.2" fill="#ffffff"/>`,
  },

  /* ── Будильники (1 сентября) ── */
  budilnik: {
    outline: `<circle cx="50" cy="54" r="24"/><circle cx="38" cy="42" r="8"/><circle cx="62" cy="42" r="8"/><path d="M50 54 V40 M50 54 L58 58"/><path d="M36 76 L30 86 M64 76 L70 86"/><path d="M30 34 L24 28 M70 34 L76 28"/>`,
  },
  budilnik2: {
    outline: `<circle cx="50" cy="54" r="24"/><circle cx="38" cy="42" r="8"/><circle cx="62" cy="42" r="8"/><path d="M50 54 V40 M50 54 L58 58"/><path d="M36 76 L30 86 M64 76 L70 86"/><path d="M20 44 Q14 38 18 30 M80 44 Q86 38 82 30"/><path d="M26 30 Q22 36 26 40 M74 30 Q78 36 74 40"/>`,
  },
  budilnik3: {
    plate: `<g fill="#2b2b2b"><circle cx="50" cy="54" r="24"/><circle cx="38" cy="42" r="8"/><circle cx="62" cy="42" r="8"/><path d="M36 76 L30 86 M64 76 L70 86" stroke="#2b2b2b" stroke-width="4" fill="none"/></g>`,
    holes: `<path d="M50 54 V40 M50 54 L58 58" stroke="#ffffff" stroke-width="2.4"/><circle cx="50" cy="70" r="2" fill="#ffffff"/>`,
  },

  /* ── Совы (1 сентября) ── */
  sova: {
    outline: `<ellipse cx="50" cy="58" rx="24" ry="28"/><circle cx="40" cy="42" r="9"/><circle cx="60" cy="42" r="9"/><circle cx="40" cy="42" r="4"/><circle cx="60" cy="42" r="4"/><path d="M46 50 L50 56 L54 50 Z"/><path d="M36 30 L32 20 L40 26 M64 30 L68 20 L60 26"/><path d="M42 66 Q50 62 58 66"/>`,
  },
  sova2: {
    outline: `<ellipse cx="50" cy="58" rx="24" ry="28"/><circle cx="40" cy="42" r="9"/><circle cx="60" cy="42" r="9"/><circle cx="40" cy="42" r="4"/><circle cx="60" cy="42" r="4"/><path d="M46 50 L50 56 L54 50 Z"/><path d="M36 30 L32 20 L40 26 M64 30 L68 20 L60 26"/><path d="M34 24 L66 16 L64 26 Z"/>`,
  },
  sova3: {
    plate: `<g fill="#2b2b2b"><ellipse cx="50" cy="58" rx="24" ry="28"/><circle cx="40" cy="42" r="9"/><circle cx="60" cy="42" r="9"/></g>`,
    holes: `<circle cx="40" cy="42" r="4" fill="#ffffff"/><circle cx="60" cy="42" r="4" fill="#ffffff"/><path d="M42 66 Q50 62 58 66" stroke="#ffffff" stroke-width="1.6" fill="none"/><ellipse cx="38" cy="76" rx="3" ry="5" fill="#ffffff"/><ellipse cx="50" cy="78" rx="3" ry="5" fill="#ffffff"/><ellipse cx="62" cy="76" rx="3" ry="5" fill="#ffffff"/>`,
  },

  /* ── Листья (Осень) ── */
  list: {
    outline: `<path d="${starPath(50, 44, 38, 11, 5)}"/><path d="${starSpokes(50, 44, 38, 5)}"/><path d="M50 55 V92"/>`,
  },
  list2: {
    plate: `<circle cx="50" cy="50" r="46" fill="#2b2b2b"/>`,
    holes: `<path fill="#ffffff" d="${starPath(50, 46, 34, 10, 5)}"/><path d="M50 56 V84" stroke="#ffffff" stroke-width="1.8"/>`,
  },
  list3: {
    outline: `<path d="${starPath(28, 30, 14, 4.5, 5)}"/><path d="${starPath(62, 24, 12, 4, 5)}"/><path d="${starPath(46, 62, 16, 5, 5)}"/><path d="M28 42 V54 M62 34 V44 M46 74 V88"/><path d="M14 78 Q24 72 34 78 M66 88 Q76 82 86 88"/>`,
  },

  /* ── Грибы (Осень) ── */
  grib: {
    outline: `<path d="M26 46 Q26 26 50 26 Q74 26 74 46 Q74 50 68 50 H32 Q26 50 26 46 Z"/><path d="M42 50 H58 L56 78 Q55 82 50 82 Q45 82 44 78 Z"/><path d="M30 84 Q32 78 30 74 M36 84 Q38 80 36 76 M64 84 Q62 78 64 74 M70 84 Q68 80 70 76"/>`,
    dots: `<circle cx="40" cy="38" r="2" fill="#2b2b2b" stroke="none"/><circle cx="60" cy="38" r="2" fill="#2b2b2b" stroke="none"/>`,
  },
  grib2: {
    outline: `<path d="M26 46 Q26 26 50 26 Q74 26 74 46 Q74 50 68 50 H32 Q26 50 26 46 Z"/><path d="M42 50 H58 L56 78 Q55 82 50 82 Q45 82 44 78 Z"/><path d="M30 84 Q32 78 30 74 M70 84 Q68 80 70 76"/>`,
    dots: `<circle cx="36" cy="38" r="3" fill="#2b2b2b" stroke="none"/><circle cx="50" cy="32" r="3" fill="#2b2b2b" stroke="none"/><circle cx="64" cy="38" r="3" fill="#2b2b2b" stroke="none"/><circle cx="44" cy="44" r="2.5" fill="#2b2b2b" stroke="none"/><circle cx="58" cy="44" r="2.5" fill="#2b2b2b" stroke="none"/>`,
  },
  grib3: {
    plate: `<g fill="#2b2b2b"><path d="M26 46 Q26 26 50 26 Q74 26 74 46 Q74 50 68 50 H32 Q26 50 26 46 Z"/><path d="M42 50 H58 L56 78 Q55 82 50 82 Q45 82 44 78 Z"/></g>`,
    holes: `<circle cx="36" cy="38" r="3" fill="#ffffff"/><circle cx="50" cy="32" r="3" fill="#ffffff"/><circle cx="64" cy="38" r="3" fill="#ffffff"/><circle cx="44" cy="44" r="2.5" fill="#ffffff"/><circle cx="58" cy="44" r="2.5" fill="#ffffff"/>`,
  },

  /* ── Жёлуди (Осень) ── */
  zholyd: {
    outline: `<path d="M36 30 Q50 20 64 30 L66 38 Q50 44 34 38 Z"/><path d="M38 38 Q50 42 62 38 Q66 52 50 62 Q34 52 38 38 Z"/><path d="M48 20 Q50 12 56 10"/>`,
  },
  zholyd2: {
    outline: `<path d="M36 30 Q50 20 64 30 L66 38 Q50 44 34 38 Z"/><path d="M38 38 Q50 42 62 38 Q66 52 50 62 Q34 52 38 38 Z"/><path d="M48 20 Q50 12 56 10"/><path d="M20 44 Q30 36 40 44 L42 50 Q30 54 18 50 Z"/><path d="M22 50 Q30 53 38 50 Q41 60 30 67 Q19 60 22 50 Z"/><path d="M28 36 Q30 30 35 28"/>`,
  },
  zholyd3: {
    plate: `<g fill="#2b2b2b"><path d="M36 30 Q50 20 64 30 L66 38 Q50 44 34 38 Z"/><path d="M38 38 Q50 42 62 38 Q66 52 50 62 Q34 52 38 38 Z"/></g>`,
    holes: `<circle cx="44" cy="34" r="1.8" fill="#ffffff"/><circle cx="56" cy="34" r="1.8" fill="#ffffff"/>`,
  },

  /* ── Ёжики (Осень) ── */
  ezhik: {
    outline: `<path d="M20 60 L26 46 L32 58 L38 42 L44 56 L50 38 L56 56 L62 42 L68 58 L74 48 L80 60 Q78 72 62 74 H38 Q24 72 20 60 Z"/>`,
    dots: `<circle cx="30" cy="64" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="22" cy="64" r="1.6" fill="#2b2b2b" stroke="none"/>`,
  },
  ezhik2: {
    outline: `<path d="M20 60 L26 46 L32 58 L38 42 L44 56 L50 38 L56 56 L62 42 L68 58 L74 48 L80 60 Q78 72 62 74 H38 Q24 72 20 60 Z"/><circle cx="50" cy="30" r="6.5"/><path d="M50 23 Q54 20 56 23"/>`,
    dots: `<circle cx="30" cy="64" r="1.5" fill="#2b2b2b" stroke="none"/><circle cx="22" cy="64" r="1.6" fill="#2b2b2b" stroke="none"/>`,
  },
  ezhik3: {
    plate: `<g fill="#2b2b2b"><path d="M20 60 L26 46 L32 58 L38 42 L44 56 L50 38 L56 56 L62 42 L68 58 L74 48 L80 60 Q78 72 62 74 H38 Q24 72 20 60 Z"/></g>`,
    holes: `<circle cx="30" cy="64" r="1.5" fill="#ffffff"/><circle cx="23" cy="64" r="1.4" fill="#ffffff"/>`,
  },

  /* ── Рябина (Осень) ── */
  ryabina: {
    outline: `<path d="M50 14 C50 30 50 46 50 60"/><ellipse cx="36" cy="26" rx="6" ry="10" transform="rotate(-25 36 26)"/><ellipse cx="64" cy="26" rx="6" ry="10" transform="rotate(25 64 26)"/><circle cx="42" cy="64" r="4"/><circle cx="58" cy="64" r="4"/><circle cx="50" cy="70" r="4"/><circle cx="42" cy="74" r="4"/><circle cx="58" cy="74" r="4"/><circle cx="50" cy="80" r="4"/>`,
  },
  ryabina2: {
    outline: `<path d="M50 12 V56"/><ellipse cx="36" cy="26" rx="6" ry="10" transform="rotate(-25 36 26)"/><ellipse cx="64" cy="26" rx="6" ry="10" transform="rotate(25 64 26)"/><ellipse cx="50" cy="12" rx="5" ry="9"/><circle cx="42" cy="62" r="4"/><circle cx="58" cy="62" r="4"/><circle cx="50" cy="68" r="4"/><circle cx="42" cy="72" r="4"/><circle cx="58" cy="72" r="4"/><circle cx="50" cy="78" r="4"/>`,
  },
  ryabina3: {
    plate: `<path d="M50 14 C50 30 50 46 50 60" stroke="#2b2b2b" stroke-width="2.5" fill="none"/><g fill="#2b2b2b"><ellipse cx="36" cy="26" rx="6" ry="10" transform="rotate(-25 36 26)"/><ellipse cx="64" cy="26" rx="6" ry="10" transform="rotate(25 64 26)"/><circle cx="42" cy="64" r="4"/><circle cx="58" cy="64" r="4"/><circle cx="50" cy="70" r="4"/><circle cx="42" cy="74" r="4"/><circle cx="58" cy="74" r="4"/><circle cx="50" cy="80" r="4"/></g>`,
    holes: `<circle cx="42" cy="64" r="1.4" fill="#ffffff"/><circle cx="50" cy="70" r="1.4" fill="#ffffff"/><circle cx="58" cy="74" r="1.4" fill="#ffffff"/>`,
  },

  /* ── Тыквы (Осень) ── */
  tykva: {
    outline: `<path d="M50 26 Q34 26 30 50 Q26 74 44 78 Q50 80 56 78 Q74 74 70 50 Q66 26 50 26 Z"/><path d="M40 28 Q34 50 40 76 M60 28 Q66 50 60 76"/><path d="M48 26 Q47 16 55 12"/>`,
  },
  tykva2: {
    outline: `<path d="M50 26 Q34 26 30 50 Q26 74 44 78 Q50 80 56 78 Q74 74 70 50 Q66 26 50 26 Z"/><path d="M40 28 Q34 50 40 76 M60 28 Q66 50 60 76"/><path d="M48 26 Q47 16 55 12"/><path d="M42 60 Q50 66 58 60"/>`,
    dots: `<path fill="#2b2b2b" stroke="none" d="M42 46 L46 46 L44 51 Z"/><path fill="#2b2b2b" stroke="none" d="M54 46 L58 46 L56 51 Z"/>`,
  },
  tykva3: {
    plate: `<g fill="#2b2b2b"><path d="M50 26 Q34 26 30 50 Q26 74 44 78 Q50 80 56 78 Q74 74 70 50 Q66 26 50 26 Z"/><path d="M48 26 Q47 16 55 12" stroke="#2b2b2b" stroke-width="2.5" fill="none"/></g>`,
    holes: `<path d="M40 28 Q34 50 40 76 M60 28 Q66 50 60 76" stroke="#ffffff" stroke-width="1.6" fill="none"/><path d="M42 60 Q50 66 58 60" stroke="#ffffff" stroke-width="1.6" fill="none"/><path fill="#ffffff" d="M42 46 L46 46 L44 51 Z"/><path fill="#ffffff" d="M54 46 L58 46 L56 51 Z"/>`,
  },

  /* ── Тучки (Осень) ── */
  tuchka: {
    outline: `<path d="M24 48 Q16 48 16 40 Q16 32 26 32 Q28 22 40 22 Q48 16 56 22 Q68 20 72 30 Q82 32 82 40 Q82 48 72 48 Z"/><path d="M34 56 C32 62 30 64 34 68 C38 64 36 62 34 56 Z"/><path d="M50 56 C48 62 46 64 50 68 C54 64 52 62 50 56 Z"/><path d="M66 56 C64 62 62 64 66 68 C70 64 68 62 66 56 Z"/>`,
  },
  tuchka2: {
    outline: `<path d="M24 48 Q16 48 16 40 Q16 32 26 32 Q28 22 40 22 Q48 16 56 22 Q68 20 72 30 Q82 32 82 40 Q82 48 72 48 Z"/><path d="M50 54 C48 60 46 62 50 66 C54 62 52 60 50 54 Z"/><path d="M30 78 Q50 58 70 78 Z"/><path d="M50 78 V88"/><path d="M50 88 Q55 88 55 83"/>`,
  },
  tuchka3: {
    plate: `<g fill="#2b2b2b"><path d="M24 48 Q16 48 16 40 Q16 32 26 32 Q28 22 40 22 Q48 16 56 22 Q68 20 72 30 Q82 32 82 40 Q82 48 72 48 Z"/><path d="M34 56 C32 62 30 64 34 68 C38 64 36 62 34 56 Z"/><path d="M50 56 C48 62 46 64 50 68 C54 64 52 62 50 56 Z"/><path d="M66 56 C64 62 62 64 66 68 C70 64 68 62 66 56 Z"/></g>`,
    holes: `<circle cx="40" cy="38" r="2" fill="#ffffff"/><circle cx="54" cy="36" r="2" fill="#ffffff"/><circle cx="66" cy="40" r="2" fill="#ffffff"/>`,
  },

  /* ── Кошки (Животные) ── */
  koshka: {
    outline: `<circle cx="32" cy="34" r="12"/><path d="M25 25 L22 11 L34 21 Z"/><path d="M39 25 L42 11 L30 21 Z"/><ellipse cx="54" cy="60" rx="23" ry="17"/><path d="M77 60 C90 56 92 42 82 36"/><path d="M42 74 V87 M52 76 V87 M62 76 V87"/><path d="M20 36 L10 33 M20 40 L10 41 M21 43 L13 47 M43 34 L51 30 M44 37 L52 35"/>`,
    dots: `<circle cx="28" cy="31" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="37" cy="31" r="1.9" fill="#2b2b2b" stroke="none"/><path d="M31 35.5 L35 35.5 L33 38.5 Z" fill="#2b2b2b" stroke="none"/>`,
  },
  koshka2: {
    /* Кошка с клубком ниток: клубок режется по кругу, ниточка - к лапке */
    outline: `<circle cx="32" cy="34" r="12"/><path d="M25 25 L22 11 L34 21 Z"/><path d="M39 25 L42 11 L30 21 Z"/><ellipse cx="54" cy="60" rx="23" ry="17"/><path d="M77 60 C90 56 92 42 82 36"/><path d="M42 74 V87 M52 76 V87 M62 76 V87"/><path d="M20 36 L10 33 M20 40 L10 41 M21 43 L13 47"/><circle cx="78" cy="80" r="9"/><path d="M70.5 76 Q78 72 85.5 77 M69.5 82 Q78 86 86.5 81 M72 88.5 Q79 90 84 87.5"/><path d="M72 72 Q66 64 59 67"/>`,
    dots: `<circle cx="28" cy="31" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="37" cy="31" r="1.9" fill="#2b2b2b" stroke="none"/><path d="M31 35.5 L35 35.5 L33 38.5 Z" fill="#2b2b2b" stroke="none"/>`,
  },
  koshka3: {
    /* Силуэт: тёмная кошка, глазки/нос/грудка - белые дырочки */
    plate: `<g fill="#2b2b2b"><circle cx="32" cy="34" r="12"/><path d="M25 25 L22 11 L33 22 Z"/><path d="M39 25 L42 11 L31 22 Z"/><ellipse cx="54" cy="60" rx="23" ry="17"/><rect x="40" y="72" width="5" height="15" rx="2.5"/><rect x="50" y="75" width="5" height="13" rx="2.5"/><rect x="60" y="75" width="5" height="13" rx="2.5"/><path d="M77 60 C90 56 92 42 82 36 L77.5 39.5 C84.5 43 84.5 51 74.5 54.5 Z"/></g>`,
    holes: `<circle cx="28" cy="31" r="2" fill="#ffffff"/><circle cx="37" cy="31" r="2" fill="#ffffff"/><path d="M31 35 L35 35 L33 38.5 Z" fill="#ffffff"/><ellipse cx="48" cy="62" rx="6" ry="9" fill="#ffffff"/>`,
  },

  /* ── Собаки (Животные) ── */
  sobaka: {
    outline: `<circle cx="38" cy="32" r="12"/><path d="M28 23 C21 31 21 44 28 47"/><path d="M48 23 C55 31 55 44 48 47"/><ellipse cx="56" cy="62" rx="22" ry="16"/><path d="M42 42 L44 50 M52 42 L52 47"/><path d="M78 60 C88 56 90 46 84 42"/><path d="M44 74 V87 M54 76 V87 M64 75 V87"/><path d="M33 41 Q36 43 39 41"/>`,
    dots: `<circle cx="34" cy="29" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="42" cy="29" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="33.5" cy="37" r="2.2" fill="#2b2b2b" stroke="none"/>`,
  },
  sobaka2: {
    /* Собака с косточкой: капсула с четырьмя круглыми бугорками на концах */
    outline: `<circle cx="38" cy="32" r="12"/><path d="M28 23 C21 31 21 44 28 47"/><path d="M48 23 C55 31 55 44 48 47"/><ellipse cx="56" cy="62" rx="22" ry="16"/><path d="M42 42 L44 50 M52 42 L52 47"/><path d="M78 60 C88 56 90 46 84 42"/><path d="M44 74 V87 M54 76 V87 M64 75 V87"/><path d="M33 41 Q36 43 39 41"/><path d="M66 79.5 H80 A3.5 3.5 0 1 1 80 86.5 H66 A3.5 3.5 0 1 1 66 79.5 Z"/><circle cx="80" cy="79.5" r="3"/><circle cx="80" cy="86.5" r="3"/><circle cx="66" cy="79.5" r="3"/><circle cx="66" cy="86.5" r="3"/>`,
    dots: `<circle cx="34" cy="29" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="42" cy="29" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="33.5" cy="37" r="2.2" fill="#2b2b2b" stroke="none"/>`,
  },
  sobaka3: {
    /* Силуэт: тёмная собака, глазки/нос/грудка - белые дырочки */
    plate: `<g fill="#2b2b2b"><circle cx="38" cy="32" r="12"/><ellipse cx="27" cy="37" rx="5" ry="10" transform="rotate(15 27 37)"/><ellipse cx="49" cy="37" rx="5" ry="10" transform="rotate(-15 49 37)"/><path d="M40 40 L44 54 L56 44 Z"/><ellipse cx="56" cy="62" rx="22" ry="16"/><rect x="42" y="72" width="5" height="15" rx="2.5"/><rect x="52" y="75" width="5" height="13" rx="2.5"/><rect x="62" y="74" width="5" height="14" rx="2.5"/><path d="M78 60 C88 56 90 46 84 42 L80.5 45 C85 49 84 55 75 57.5 Z"/></g>`,
    holes: `<circle cx="34" cy="29" r="2" fill="#ffffff"/><circle cx="42" cy="29" r="2" fill="#ffffff"/><circle cx="33.5" cy="37" r="2.2" fill="#ffffff"/><ellipse cx="52" cy="60" rx="6" ry="8.5" fill="#ffffff"/>`,
  },

  /* ── Зайцы (Животные) ── */
  zayats: {
    outline: `<circle cx="38" cy="34" r="11"/><ellipse cx="33" cy="15" rx="4.5" ry="12" transform="rotate(-8 33 15)"/><ellipse cx="45" cy="15" rx="4.5" ry="12" transform="rotate(8 45 15)"/><ellipse cx="58" cy="62" rx="21" ry="16"/><circle cx="79" cy="70" r="5"/><path d="M42 43 L44 51 M50 44 L52 48"/><path d="M48 74 V87 M58 77 V87 M66 76 V87"/><path d="M27 37 L17 35 M27 40 L17 42 M48 34 L56 31 M48 37 L56 38"/>`,
    dots: `<circle cx="34" cy="31" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="43" cy="31" r="1.9" fill="#2b2b2b" stroke="none"/><path d="M37.5 36.5 L41.5 36.5 L39.5 39.5 Z" fill="#2b2b2b" stroke="none"/>`,
  },
  zayats2: {
    /* Заяц с морковкой: конус по трём прямым + ботва */
    outline: `<circle cx="38" cy="34" r="11"/><ellipse cx="33" cy="15" rx="4.5" ry="12" transform="rotate(-8 33 15)"/><ellipse cx="45" cy="15" rx="4.5" ry="12" transform="rotate(8 45 15)"/><ellipse cx="58" cy="62" rx="21" ry="16"/><circle cx="79" cy="70" r="5"/><path d="M42 43 L44 51 M50 44 L52 48"/><path d="M48 74 V87 M58 77 V87 M66 76 V87"/><path d="M27 37 L17 35 M27 40 L17 42"/><path d="M76 78 L90 82 L80 90 Z"/><path d="M77 79 L73 71 M82 79 L81 72 M87 81 L90 75"/>`,
    dots: `<circle cx="34" cy="31" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="43" cy="31" r="1.9" fill="#2b2b2b" stroke="none"/><path d="M37.5 36.5 L41.5 36.5 L39.5 39.5 Z" fill="#2b2b2b" stroke="none"/>`,
  },
  zayats3: {
    /* Силуэт: тёмный заяц, глазки/носик - белые дырочки */
    plate: `<g fill="#2b2b2b"><circle cx="38" cy="34" r="11"/><ellipse cx="33" cy="15" rx="4.5" ry="12" transform="rotate(-8 33 15)"/><ellipse cx="45" cy="15" rx="4.5" ry="12" transform="rotate(8 45 15)"/><path d="M42 42 L44 51 L52 46 Z"/><ellipse cx="58" cy="62" rx="21" ry="16"/><circle cx="79" cy="70" r="5.5"/><rect x="46" y="72" width="5" height="15" rx="2.5"/><rect x="56" y="75" width="5" height="13" rx="2.5"/><rect x="65" y="74" width="5" height="14" rx="2.5"/></g>`,
    holes: `<circle cx="34" cy="31" r="2" fill="#ffffff"/><circle cx="43" cy="31" r="2" fill="#ffffff"/><path d="M37.5 36 L41.5 36 L39.5 39.5 Z" fill="#ffffff"/>`,
  },

  /* ── Лошадки (Животные) ── */
  loshadka: {
    outline: `<ellipse cx="52" cy="55" rx="22" ry="13"/><path d="M32 50 L28 32 M40 44 L36 30"/><ellipse cx="28" cy="27" rx="9.5" ry="6" transform="rotate(-18 28 27)"/><path d="M31 21 L34 12 L37 21 Z"/><path d="M36 42 L31 34 M39 38 L34 31"/><path d="M73 52 C84 50 86 60 81 66"/><path d="M38 66 V87 M48 68 V87 M58 68 V87 M66 66 V87"/>`,
    dots: `<circle cx="24" cy="25" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  loshadka2: {
    /* Лошадка-качалка: дуга-полоз, седло, короткие ноги на дуге */
    outline: `<ellipse cx="52" cy="55" rx="22" ry="13"/><path d="M32 50 L28 32 M40 44 L36 30"/><ellipse cx="28" cy="27" rx="9.5" ry="6" transform="rotate(-18 28 27)"/><path d="M31 21 L34 12 L37 21 Z"/><path d="M36 42 L31 34 M39 38 L34 31"/><path d="M73 52 C84 50 86 60 81 66"/><path d="M40 66 V77 M48 68 V76 M58 68 V77 M66 66 V78"/><path d="M16 86 Q50 66 84 86"/><path d="M46 42 Q54 37 62 42 L60 49 Q54 45 48 49 Z"/>`,
    dots: `<circle cx="24" cy="25" r="1.8" fill="#2b2b2b" stroke="none"/>`,
  },
  loshadka3: {
    /* Силуэт: тёмная лошадка, глазик/седло - белые дырочки */
    plate: `<g fill="#2b2b2b"><ellipse cx="52" cy="55" rx="22" ry="13"/><path d="M32 50 L27 30 L38 28 L42 46 Z"/><ellipse cx="28" cy="26" rx="10" ry="6" transform="rotate(-18 28 26)"/><path d="M30 21 L33 11 L37 21 Z"/><rect x="36" y="64" width="5" height="23" rx="2.5"/><rect x="46" y="66" width="5" height="21" rx="2.5"/><rect x="56" y="66" width="5" height="21" rx="2.5"/><rect x="64" y="64" width="5" height="23" rx="2.5"/><path d="M72 50 C84 46 88 58 82 66 L77 64 C82 59 80 52 70 54 Z"/></g>`,
    holes: `<circle cx="24" cy="24" r="1.8" fill="#ffffff"/><path d="M46 44 Q54 39 62 44 L60 51 Q54 47 48 51 Z" fill="#ffffff"/>`,
    outline: `<path d="M36 42 L31 34 M39 38 L34 31 M41 34 L37 27"/>`,
  },

  /* ── Рыбки (Животные) ── */
  rybka: {
    outline: `<ellipse cx="45" cy="55" rx="22" ry="13"/><path d="M66 55 L84 44 L80 55 L84 66 Z"/><path d="M42 42.5 L46 34 L51 42"/><path d="M44 67.5 L48 75 L52 67.5"/><path d="M40 50 Q44 55 40 60 M48 50 Q52 55 48 60 M56 50 Q60 55 56 60"/><path d="M24 59 Q27 61 30 59.5"/><circle cx="20" cy="40" r="2"/><circle cx="15" cy="33" r="2.5"/><circle cx="21" cy="26" r="2"/>`,
    dots: `<circle cx="31" cy="52" r="2" fill="#2b2b2b" stroke="none"/>`,
  },
  rybka2: {
    /* Рыбка в круглом аквариуме: песок, водоросли, пузырьки */
    outline: `<circle cx="50" cy="50" r="34"/><path d="M19 64 Q50 74 81 64"/><ellipse cx="45" cy="50" rx="15" ry="8.5"/><path d="M59 50 L70 43 L67.5 50 L70 57 Z"/><path d="M42 42 L45 36 L49 42"/><path d="M40 46 Q43 50 40 54 M47 46 Q50 50 47 54"/><path d="M30 70 C26 60 32 56 28 46 M37 70 C41 62 35 58 40 50"/><circle cx="32" cy="36" r="1.6"/><circle cx="29" cy="30" r="1.3"/>`,
    dots: `<circle cx="34" cy="47.5" r="1.6" fill="#2b2b2b" stroke="none"/>`,
  },
  rybka3: {
    /* Силуэт: тёмная рыбка, глазик и чешуйки - белые дырочки */
    plate: `<g fill="#2b2b2b"><ellipse cx="45" cy="55" rx="22" ry="13"/><path d="M66 55 L84 44 L80 55 L84 66 Z"/><path d="M42 42 L46 34 L51 42 Z"/><path d="M44 67 L48 75 L52 67 Z"/></g>`,
    holes: `<circle cx="31" cy="52" r="2.2" fill="#ffffff"/><circle cx="41" cy="55" r="1.6" fill="#ffffff"/><circle cx="49" cy="55" r="1.6" fill="#ffffff"/><circle cx="57" cy="55" r="1.6" fill="#ffffff"/>`,
  },

  /* ── Медведи (Животные) ── */
  medved: {
    outline: `<circle cx="50" cy="30" r="15"/><circle cx="37" cy="20" r="6.5"/><circle cx="63" cy="20" r="6.5"/><ellipse cx="50" cy="62" rx="20" ry="15"/><ellipse cx="31" cy="56" rx="5" ry="9" transform="rotate(20 31 56)"/><ellipse cx="69" cy="56" rx="5" ry="9" transform="rotate(-20 69 56)"/><ellipse cx="39" cy="79" rx="6.5" ry="5"/><ellipse cx="61" cy="79" rx="6.5" ry="5"/><ellipse cx="50" cy="38" rx="7" ry="5"/><path d="M50 41 V43.5 M46.5 45 Q50 47 53.5 45"/>`,
    dots: `<circle cx="44" cy="28" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="28" r="1.9" fill="#2b2b2b" stroke="none"/><ellipse cx="50" cy="36.5" rx="2.8" ry="2" fill="#2b2b2b" stroke="none"/>`,
  },
  medved2: {
    /* Мишка с бочонком мёда: полоски на бочонке - для раскраски */
    outline: `<circle cx="50" cy="30" r="15"/><circle cx="37" cy="20" r="6.5"/><circle cx="63" cy="20" r="6.5"/><ellipse cx="50" cy="62" rx="20" ry="15"/><ellipse cx="31" cy="56" rx="5" ry="9" transform="rotate(20 31 56)"/><ellipse cx="69" cy="56" rx="5" ry="9" transform="rotate(-20 69 56)"/><ellipse cx="39" cy="79" rx="6.5" ry="5"/><ellipse cx="61" cy="79" rx="6.5" ry="5"/><ellipse cx="50" cy="38" rx="7" ry="5"/><path d="M50 41 V43.5 M46.5 45 Q50 47 53.5 45"/><rect x="78" y="60" width="15" height="19" rx="3"/><path d="M78 66 H93 M78 73 H93"/>`,
    dots: `<circle cx="44" cy="28" r="1.9" fill="#2b2b2b" stroke="none"/><circle cx="56" cy="28" r="1.9" fill="#2b2b2b" stroke="none"/><ellipse cx="50" cy="36.5" rx="2.8" ry="2" fill="#2b2b2b" stroke="none"/>`,
  },
  medved3: {
    /* Силуэт: тёмный мишка, глазки/мордочка - белые дырочки, нос тёмный */
    plate: `<g fill="#2b2b2b"><circle cx="50" cy="30" r="15"/><circle cx="37" cy="20" r="6.5"/><circle cx="63" cy="20" r="6.5"/><ellipse cx="50" cy="62" rx="20" ry="15"/><ellipse cx="31" cy="56" rx="5" ry="9" transform="rotate(20 31 56)"/><ellipse cx="69" cy="56" rx="5" ry="9" transform="rotate(-20 69 56)"/><ellipse cx="39" cy="79" rx="6.5" ry="5"/><ellipse cx="61" cy="79" rx="6.5" ry="5"/></g>`,
    holes: `<circle cx="44" cy="28" r="2" fill="#ffffff"/><circle cx="56" cy="28" r="2" fill="#ffffff"/><ellipse cx="50" cy="38" rx="6.5" ry="4.5" fill="#ffffff"/>`,
    dots: `<ellipse cx="50" cy="36.5" rx="2.5" ry="1.8" fill="#2b2b2b" stroke="none"/>`,
  },

  /* ── Мышки (Животные) ── */
  myshka: {
    outline: `<circle cx="32" cy="52" r="9"/><circle cx="27" cy="40" r="5"/><circle cx="38" cy="39" r="5.5"/><path d="M38 59 L41 63"/><ellipse cx="55" cy="66" rx="19" ry="12"/><path d="M74 70 C88 72 91 84 79 86"/><path d="M44 76 V87 M54 78 V87"/><path d="M24 55 L15 53 M25 58 L16 60"/>`,
    dots: `<circle cx="28.5" cy="50" r="1.7" fill="#2b2b2b" stroke="none"/><circle cx="23.5" cy="53.5" r="1.3" fill="#2b2b2b" stroke="none"/>`,
  },
  myshka2: {
    /* Мышка с сыром: треугольная горка с тремя дырочками */
    outline: `<circle cx="32" cy="52" r="9"/><circle cx="27" cy="40" r="5"/><circle cx="38" cy="39" r="5.5"/><path d="M38 59 L41 63"/><ellipse cx="55" cy="66" rx="19" ry="12"/><path d="M74 70 C88 72 91 84 79 86"/><path d="M44 76 V87 M54 78 V87"/><path d="M24 55 L15 53 M25 58 L16 60"/><path d="M74 90 L98 90 L86 71 Z"/><circle cx="84" cy="84" r="1.6"/><circle cx="90" cy="85.5" r="1.6"/><circle cx="88" cy="79" r="1.4"/>`,
    dots: `<circle cx="28.5" cy="50" r="1.7" fill="#2b2b2b" stroke="none"/><circle cx="23.5" cy="53.5" r="1.3" fill="#2b2b2b" stroke="none"/>`,
  },
  myshka3: {
    /* Силуэт: тёмная мышка, глазки/ушки/носик - белые дырочки, хвост-волна */
    plate: `<g fill="#2b2b2b"><circle cx="32" cy="52" r="9.5"/><circle cx="27" cy="40" r="5.5"/><circle cx="38" cy="39" r="6"/><path d="M38 58 L42 64 L44 58 Z"/><ellipse cx="55" cy="66" rx="19" ry="12"/><rect x="42" y="74" width="5" height="13" rx="2.5"/><rect x="52" y="76" width="5" height="11" rx="2.5"/></g><path d="M74 70 C88 72 91 84 79 86" stroke="#2b2b2b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    holes: `<circle cx="28.5" cy="50" r="1.8" fill="#ffffff"/><circle cx="27" cy="40" r="2.4" fill="#ffffff"/><circle cx="38" cy="39" r="2.6" fill="#ffffff"/><circle cx="23.5" cy="53.5" r="1.5" fill="#ffffff"/>`,
  },
};

/* ── Метаданные листов ──
   word - слово с листа (проговорить по слогам); desc - подпись карточки;
   how - блок «Как заниматься»; descSeo - короткое <meta description>
   для длинных имён (шаблон по умолчанию рассчитан на имя ≤ 20 симв.). */
export const STENCILS = [
  /* Снежинки */
  {
    slug: 'snezhinka', name: 'Снежинка', word: 'СНЕЖИНКА',
    desc: 'Шесть лучей с ветками: вырежьте и посчитайте лучи, украсьте окно.',
    how: '<p>Вырежьте снежинку по внешнему контуру или обведите её на цветной бумаге и сложите в гирлянду. Посчитайте лучи вслух: один, два… шесть.</p><p>Слово делим по слогам: СНЕ-ЖИН-КА - три части. Спросите, с какой буквы начинается слово: со звонкой С.</p>',
  },
  {
    slug: 'snezhinka2', name: 'Снежинка-тарелочка', word: 'СНЕЖИНКА',
    desc: 'Плотная снежинка с гранёными лучами и дырочками: режется по прямым.',
    how: '<p>Вырежьте снежинку по внешнему краю: грани у лучей прямые, резать легко. Сквозь круглые и ромбовые дырочки просветит окно - приклейте на стекло.</p><p>Посчитайте лучи: шесть. Слово то же, что у контурной снежинки: СНЕ-ЖИН-КА.</p>',
  },
  {
    slug: 'snezhinka3', name: 'Снежинка-лепестки', word: 'СНЕЖИНКА',
    desc: 'Мягкие лепестки и круглые дырочки: похоже на цветок-ромашку.',
    how: '<p>Лепестки режутся по кругу - потренируйте плавные повороты ножницами. Большая дырочка в каждом лепестке: проденьте нитку - готовая ёлочная игрушка.</p><p>Спросите, на что похожа снежинка-ромашка, и посчитайте лепестки: шесть.</p>',
  },
  {
    slug: 'snezhinka4', name: 'Снежинка-сердечки', word: 'СНЕЖИНКА',
    desc: 'Ажурная снежинка с сердечками: узор для уверенных в ножницах.',
    how: '<p>Сердечки - узор посложнее: эта снежинка для 6–7 лет. Взрослый может вырезать одно сердечко сам, а ребёнок - следующие.</p><p>Из таких снежинок выходит открытка «любимой бабушке»: сердечки зимы любят все.</p>',
  },

  /* Снеговики */
  {
    slug: 'snegovik', name: 'Снеговик', word: 'СНЕГОВИК',
    desc: 'Три снежных кома, нос-морковка и ветки-руки: обведите и дорисуйте ведро.',
    how: '<p>Обведите круги карандашом и раскрасьте снеговика, дорисуйте ведро или шапочку. Посчитайте комья: три. Прохлопайте слово: С-НЕ-ГО-ВИК - четыре слога.</p><p>Спросите, из чего лепят снеговика на улице: из снега. Какой звук в начале слова СНЕГ? С.</p>',
  },
  {
    slug: 'snegovik2', name: 'Снеговик в ведре', word: 'СНЕГОВИК',
    desc: 'Снеговик в ведре на голове: вырежьте ведро вместе с ним.',
    how: '<p>Ведро - трапеция с полями: режется по прямым линиям, удобно для первых ножниц. Раскрасьте ведро синим или жёлтым.</p><p>Завязка-шарф на шее: спросите, зачем снеговику шарф, если он не мёрзнет? Пусть ребёнок придумает ответ.</p>',
  },
  {
    slug: 'snegovik3', name: 'Снеговик в шапке', word: 'СНЕГОВИК',
    desc: 'Снеговик в шапке с помпоном и длинным шарфом с концами.',
    how: '<p>Шапку с помпоном раскрасьте в любимый цвет, а концы шарфа - в два разных. Посчитайте вместе: у снеговика одна шапка, один нос и сколько пуговиц?</p><p>Слово СНЕГОВИК - четыре слога: С-НЕ-ГО-ВИК. Прохлопайте каждый.</p>',
  },
  {
    slug: 'snegovik4', name: 'Снеговик силуэт', word: 'СНЕГОВИК',
    desc: 'Тёмный силуэт снеговика: глазки, нос и пуговицы - белые дырочки.',
    how: '<p>Силуэт режется одним движением по внешнему краю - самый быстрый снеговик. Белые глазки, морковка и пуговицы просветят на окне.</p><p>Приклейте силуэт на тёмный картон - получится ночная открытка: снеговик на зимнем небе.</p>',
  },

  /* Олени */
  {
    slug: 'olen', name: 'Олень (маска)', word: 'ОЛЕНЬ',
    desc: 'Голова с рогами и ушками: вырежьте и приделайте к ободку - маска.',
    how: '<p>Вырежьте оленя и приклейте на полоску картона - получится маска на голову. Рога пусть ребёнок обведёт дважды: у оленя их два.</p><p>Слово ОЛЕНЬ начинается с гласной О - её можно тянуть: О-о-о. Изобразите оленя вместе: руки - рога.</p>',
  },
  {
    slug: 'olentel', name: 'Олень с телом', word: 'ОЛЕНЬ',
    desc: 'Целый олень: тело, четыре ноги и рога - силуэт для окна.',
    how: '<p>Силуэт режется по внешнему контуру: ноги узкие - начните с тела, а ноги дорезайте мелкими шагами. Приклейте на тёмный картон - фигурка на окно.</p><p>Посчитайте ноги: четыре. Чем этот олень не похож на маску? У этого есть тело!</p>',
  },
  {
    slug: 'olen2', name: 'Олень с носом-фонариком', tname: 'Олень с фонариком', word: 'ОЛЕНЬ',
    desc: 'Силуэт оленя с носом-фонариком: раскрасьте нос красным!',
    how: '<p>Это олень с волшебным носом-фонариком: вырежьте силуэт и раскрасьте нос красным или жёлтым - он будет светить в темноте.</p><p>Рога у этого оленя ветвистые: обведите каждую ветку пальцем и посчитайте. Слово ОЛЕНЬ - тянем первое О: О-о-о.</p>',
    descSeo: 'Трафарет «Олень с носом-фонариком» для детей 3–7 лет: силуэт оленя, нос раскрасьте красным. Большая фигура и мини-копии на листе А4. Печать бесплатно.',
  },
  {
    slug: 'olen3', name: 'Олёнок', word: 'ОЛЕНЬ',
    desc: 'Олень-малыш: короткие ножки, крупная голова и маленькие рога.',
    how: '<p>Олёнок - олень-малыш: ножки короткие, голову можно раскрасить в пятнышках. Поставьте его рядом с большим оленем: кто выше?</p><p>Сравните два силуэта: у олёнка те же четыре ноги, но меньше ростом. Слово ОЛЕНЬ - одно, а оленей два.</p>',
  },

  /* Ёлочки */
  {
    slug: 'elka', name: 'Ёлочка', word: 'ЁЛОЧКА',
    desc: 'Три яруса и пенёк: вырежьте, раскрасьте и нарядите точками-игрушками.',
    how: '<p>Вырежьте ёлочку или обведите её на зелёной бумаге. Пусть ребёнок нарисует на ярусах шарики-игрушки: по два на каждом ярусе, всего шесть.</p><p>Прохлопайте слово по слогам: Ё-ЛОЧ-КА. Попросите найти у снеговика и у ёлочки одинаковые детали: и там, и там есть круги.</p>',
  },
  {
    slug: 'elka2', name: 'Ёлочка с шариками', word: 'ЁЛОЧКА',
    desc: 'Ёлочка с пятью шариками и звездой на макушке.',
    how: '<p>На этой ёлке уже есть игрушки: пять шариков. Посчитайте их и раскрасьте каждый в свой цвет. Звезда на макушке - та же, что отдельным трафаретом.</p><p>Ёлочка с шариками + звезда сверху = готовая верхушка новогодней композиции на окне.</p>',
  },
  {
    slug: 'elka3', name: 'Ёлочка силуэт', word: 'ЁЛОЧКА',
    desc: 'Тёмный силуэт ёлочки: шарики и звезда - белые дырочки.',
    how: '<p>Силуэт режется по внешнему краю быстро и легко. Белые шарики и звезда просветят, если приклеить ёлку на окно.</p><p>Сделайте зимний уголок: тёмная ёлка-силуэт + светлый снеговик-силуэт рядом - ночь перед праздником.</p>',
  },
  {
    slug: 'elka4', name: 'Ёлочка с гирляндой', word: 'ЁЛОЧКА',
    desc: 'Ёлочка с волнистой гирляндой и тремя огоньками.',
    how: '<p>Гирлянда - волнистая линия с тремя огоньками-кружками. Раскрасьте огоньки в красный, жёлтый и синий: какая гирлянда без цвета!</p><p>Посчитайте ярусы ёлки: три, и огоньки: три - поровну. Слово ЁЛОЧКА делим: Ё-ЛОЧ-КА.</p>',
  },

  /* Варежки */
  {
    slug: 'varezhka', name: 'Варежка', word: 'ВАРЕЖКА',
    desc: 'Варежка с большим пальцем и узором: вырежьте пару и украсьте.',
    how: '<p>Вырежьте две варежки - пара должна быть одинаковой, как в адвенте. Узор-снежинку на варежке можно раскрасить или обвести узором по кругу.</p><p>Слово ВАРЕЖКА - три слога: ВА-РЕЖ-КА. Спросите, для чего большой палец отдельно: чтобы брать ложку и держать ручку.</p>',
  },
  {
    slug: 'varezhka2', name: 'Варежка с зигзагом', word: 'ВАРЕЖКА',
    desc: 'Варежка с узором-зигзагом и горошинками: как настоящий узор.',
    how: '<p>Зигзаг - «молния» из уголка в уголок: режьте короткими шагами, как лесенкой. Горошинки раскрасьте в разные цвета.</p><p>Узоры на варежках настоящие вязальщицы придумывают сами - пусть ребёнок нарисует свой узор на второй варежке.</p>',
  },
  {
    slug: 'varezhka3', name: 'Варежка силуэт', word: 'ВАРЕЖКА',
    desc: 'Тёмная варежка-силуэт: снежинка и рубчик манжеты - белые.',
    how: '<p>Силуэт варежки режется одним контуром - быстро. Белая снежинка и рубчик на манжете просветят на окне.</p><p>Куда убегает большой палец? Вправо! Склейте две варежки-силуэта зеркально - получатся «варежки на верёвочке».</p>',
  },
  {
    slug: 'varezhka4', name: 'Варежка с ёлочкой', word: 'ВАРЕЖКА',
    desc: 'Варежка с маленькой ёлочкой внутри вместо узора.',
    how: '<p>На этой варежке вместо снежинки - маленькая ёлочка: вырежьте её вместе с варежкой или раскрасьте зелёным.</p><p>Получится варежка «про праздник». Найдите на листе три фигуры: варежка, ёлочка, звезда - и вспомните, где вы их уже вырезали.</p>',
  },

  /* Звёзды */
  {
    slug: 'zvezda', name: 'Звезда (5 лучей)', word: 'ЗВЕЗДА',
    desc: 'Пятиконечная звезда на верхушку ёлки: жёлтая бумага - и готово.',
    how: '<p>Вырежьте звезду и приклейте на верхушку вырезанной ёлочки. Посчитайте вместе лучи звезды: пять. Найдите букву З в слове ЗВЕЗДА.</p><p>Фигура с пятью углами - попросите ребёнка обвести пальцем каждый угол и посчитать: это первые «многоугольники».</p>',
  },
  {
    slug: 'zvezda6', name: 'Звезда (6 лучей)', word: 'ЗВЕЗДА',
    desc: 'Шестилучевая звезда: лучи потоньше - для верхней ветки ёлки.',
    how: '<p>Шесть лучей - на один больше, чем у обычной звезды: посчитайте и сравните с пятилучевой. Лучи тонкие - режьте не спеша.</p><p>Две звезды рядом - первое сравнение форм: чем похожи, чем отличаются?</p>',
  },
  {
    slug: 'zvezdaiskra', name: 'Звезда-искра', word: 'ЗВЕЗДА',
    desc: 'Четыре длинных луча-искры: блёстки на окно и открытки.',
    how: '<p>Искра с четырьмя лучами: вырежьте несколько и разбросайте по окну - получится «звёздное небо». Вогнутые стороны режутся от точки к точке.</p><p>Посчитайте лучи: четыре. Слово ЗВЕЗДА не меняется - как и у других звёзд.</p>',
  },

  /* Шары */
  {
    slug: 'shar', name: 'Ёлочный шар', word: 'ШАР',
    desc: 'Шар с петлёй и снежинкой внутри: короткое слово из трёх букв.',
    how: '<p>Вырежьте шар и приклейте петлю-ниточку сверху. Внутри шара - снежинка: обведите её линии и посчитайте, сколько лучей пересекаются в центре.</p><p>Слово ШАР - самое короткое: три буквы и один слог. Какой звук в начале: Ш-Ш-Ш, как снег под ногами.</p>',
  },
  {
    slug: 'shar2', name: 'Шар в полоску', word: 'ШАР',
    desc: 'Шар с двумя полосками и снежинкой в центре: режьте по линейке.',
    how: '<p>Полоски - две ровные линии внутри круга: режьте прямо, по линейке. Снежинку в центре можно не вырезать, а раскрасить.</p><p>Слово ШАР - по-прежнему один слог из трёх букв: Ш-А-Р.</p>',
  },
  {
    slug: 'shar3', name: 'Шар в горошек', word: 'ШАР',
    desc: 'Шар с пятью горошинками: посчитайте точки прямо на игрушке.',
    how: '<p>Пять горошинок: вырежьте шар и попросите ребёнка посчитать точки - счёт от одного до пяти прямо на ёлочной игрушке.</p><p>Горошек можно раскрасить в разные цвета - и каждый шар получится свой.</p>',
  },

  /* Колокольчики */
  {
    slug: 'kolokolchik', name: 'Колокольчик', word: 'КОЛОКОЛЬЧИК',
    desc: 'Колокольчик с язычком: вырежьте и «позвените» - дзинь-дзинь.',
    how: '<p>Вырежьте колокольчик и покажите, как он звенит: ДЗИНЬ-ДЗИНЬ. Язычок внизу - нарисуйте ниточку, чтобы повесить на ёлку.</p><p>Слово длинное: КО-ЛО-КОЛЬ-ЧИК - четыре слога. Прохлопайте каждый и посчитайте буквы: их десять.</p>',
  },
  {
    slug: 'kolokolchik2', name: 'Колокольчик с бантом', word: 'КОЛОКОЛЬЧИК',
    desc: 'Колокольчик с бантом и волнистым краем: как на подарке.',
    how: '<p>Волнистый край режется дугами - как у настоящего колокольчика. Бант сверху можно раскрасить красным: подарок готов.</p><p>Прохлопайте: КО-ЛО-КОЛЬ-ЧИК - и позвените: ДЗИНЬ-ДЗИНЬ.</p>',
  },
  {
    slug: 'bubenets', name: 'Бубенец', word: 'БУБЕНЕЦ',
    desc: 'Круглый бубенец со щёлкой и язычком: звонче всех - дзинь!',
    how: '<p>Бубенец - колокольчик-шарик: режется по кругу, самые простые повороты. Маленькая дырочка внизу - оттуда звучит язычок.</p><p>Слово БУБЕНЕЦ: БУ-БЕ-НЕЦ - три слога. Кто звонче - бубенец или колокольчик?</p>',
  },

  /* ── 23 февраля ── */

  /* Флаги */
  {
    slug: 'flag', season: 'feb', name: 'Флаг России', word: 'ФЛАГ',
    desc: 'Три полосы для раскраски: белая, синяя, красная.',
    how: '<p>Вырежьте флаг или обведите его на белой бумаге и раскрасьте три полосы: сверху белая, посередине синяя, снизу красная. Приклейте на палочку от мороженого - флажок готов.</p><p>Посчитайте полосы: три. Слово ФЛАГ - короткое, один слог: Ф-ЛАГ. Какой первый звук? Ф.</p>',
  },
  {
    slug: 'flag2', season: 'feb', name: 'Флажок-вымпел', word: 'ФЛАГ',
    desc: 'Треугольный флажок: нарежьте несколько - гирлянда готова.',
    how: '<p>Вырежьте несколько флажков и нанижите на нитку - получится гирлянда к празднику. Треугольник режется по прямым линиям - удобно для первых ножниц.</p><p>У флажка три стороны: посчитайте. Каким цветом будет ваш вымпел - красным, синим, жёлтым?</p>',
  },
  {
    slug: 'flag3', season: 'feb', name: 'Флаг на ветру', word: 'ФЛАГ',
    desc: 'Флаг с волнистым краем: как будто развевается на ветру.',
    how: '<p>У этого флага волнистые края - он будто развевается на ветру. Волны режьте плавно, не спеша. Раскрасьте полосы в цвета российского флага.</p><p>Сравните с прямым флагом: чем похожи, чем отличаются? Оба - ФЛАГ, один слог.</p>',
  },

  /* Звёзды */
  {
    slug: 'zvezdared', season: 'feb', name: 'Звезда красная', word: 'ЗВЕЗДА',
    desc: 'Звезда с гранями: раскрасьте красным - как на пилотке.',
    how: '<p>Звезда с гранями: линии от центра к вершинам делят её на половинки-лучи. Раскрасьте красным - как звезда на пилотке, и приклейте на открытку папе.</p><p>Посчитайте лучи: пять. Слово ЗВЕЗДА - два слога: ЗВЕЗ-ДА.</p>',
  },
  {
    slug: 'zvezdakrug', season: 'feb', name: 'Звезда в круге', word: 'ЗВЕЗДА',
    desc: 'Тёмный круг с белой звездой внутри: вырезалка с формой.',
    how: '<p>Круг режется одним движением - самая простая фигура. Белая звезда внутри просветит, если приклеить круг на окно.</p><p>Сколько лучей у звезды внутри круга? Пять. А у круга сколько углов? Ни одного!</p>',
  },
  {
    slug: 'zvezdaorden', season: 'feb', name: 'Звезда в лучах', word: 'ЗВЕЗДА',
    desc: 'Звезда с блёстками-лучами вокруг: как награда на открытке.',
    how: '<p>Звезда в лучах похожа на награду-орден: вырежьте и приклейте на самодельную пилотку или открытку. Лучики короткие - режьте аккуратно.</p><p>Пять лучей у звезды и пять блёсток вокруг: посчитайте всё вместе - десять!</p>',
  },

  /* Ленточки */
  {
    slug: 'lenta', season: 'feb', name: 'Георгиевская ленточка', word: 'ЛЕНТА',
    desc: 'Петля с хвостиками и полосками: чёрные и оранжевые по очереди.',
    how: '<p>Ленточка-петля с двумя хвостиками: вырежьте и раскрасьте полоски по очереди - чёрная, оранжевая, чёрная, оранжевая, чёрная. Носите её на груди на празднике.</p><p>Слово ЛЕНТА - два слога: ЛЕН-ТА. Посчитайте полоски: пять.</p>',
    descSeo: 'Трафарет «Георгиевская ленточка» для детей 3–7 лет: петля с полосками для раскраски. Большая фигура и три мини-копии на листе А4. Печать бесплатно.',
  },
  {
    slug: 'lenta2', season: 'feb', name: 'Лента-бантик', word: 'ЛЕНТА',
    desc: 'Бантик из ленты: приклейте на подарок папе или открытку.',
    how: '<p>Бантик: две круглые петельки и узелок. Вырежьте и приклейте на подарок папе или на открытку. Петли режутся по кругу - потренируйте плавные повороты.</p><p>Две петли и один узелок: посчитайте части банта. Слово ЛЕНТА - ЛЕН-ТА.</p>',
  },
  {
    slug: 'lenta3', season: 'feb', name: 'Лента с полосками', word: 'ЛЕНТА',
    desc: 'Прямая лента с полосками: самая простая для первых ножниц.',
    how: '<p>Самая простая лента: прямые линии и полоски. Идеально для 3–4 лет: режьте по прямой, как по дорожке. Раскрасьте пять полосок в чёрный и оранжевый.</p><p>На концах - уголки-галочки: попросите ребёнка показать пальчиком, где лента «срезана».</p>',
  },

  /* Самолёты */
  {
    slug: 'samolet', season: 'feb', name: 'Самолёт', word: 'САМОЛЁТ',
    desc: 'Пассажирский самолёт с окошками-иллюминаторами.',
    how: '<p>Вырежьте самолёт: плавный круглый нос и хвост. Окошки-иллюминаторы раскрасьте голубым. Запустите полёт: пронесите самолёт по комнате со звуком «у-у-и»!</p><p>Слово САМОЛЁТ - три слога: СА-МО-ЛЁТ. Посчитайте окошки: пять.</p>',
  },
  {
    slug: 'samolet2', season: 'feb', name: 'Истребитель', word: 'САМОЛЁТ',
    desc: 'Тёмный истребитель с белой кабиной: силуэт для окна.',
    how: '<p>Истребитель летит быстрее звука: острый нос и стреловидные крылья. Силуэт режется одним контуром. Белая кабина просветит на окне.</p><p>Чем истребитель не похож на пассажирский самолёт? Крылья острые и смотрят назад. Слово тот же: СА-МО-ЛЁТ.</p>',
  },
  {
    slug: 'samolet3', season: 'feb', name: 'Биплан', word: 'САМОЛЁТ',
    desc: 'Старинный биплан с двумя крыльями и пропеллером.',
    how: '<p>Биплан - старинный самолёт с двумя крыльями: верхним и нижним. Посчитайте крылья: два. Пропеллер спереди крутится - нарисуйте линии движения.</p><p>Раскрасьте биплан, как летящий сто лет назад: зелёный верх, коричневые крылья. Слово САМОЛЁТ - СА-МО-ЛЁТ.</p>',
  },

  /* Солдатики */
  {
    slug: 'soldatik', season: 'feb', name: 'Солдатик', word: 'СОЛДАТИК',
    desc: 'Солдатик в пилотке: обведите и раскрасьте форму.',
    how: '<p>Солдатик стоит по стойке смирно: пилотка, шинель, ремень. Вырежьте и раскрасьте форму зелёным. Поставьте на стол «на парад».</p><p>Посчитайте части: голова, шинель, две руки, две ноги. Слово СОЛДАТИК - три слога: СОЛ-ДА-ТИК.</p>',
  },
  {
    slug: 'soldatik2', season: 'feb', name: 'Солдатик с флажком', word: 'СОЛДАТИК',
    desc: 'Солдатик машет флажком: он поздравляет папу с праздником.',
    how: '<p>Этот солдатик приветствует флажком - он поздравляет папу с праздником. Приклейте его на открытку рядом с пожеланиями.</p><p>Флажок треугольный: три стороны. Солдатик один, а желает поздравлений много!</p>',
  },
  {
    slug: 'soldatik3', season: 'feb', name: 'Солдатик в каске', word: 'СОЛДАТИК',
    desc: 'Тёмный силуэт в каске: звезда и пуговицы - белые дырочки.',
    how: '<p>Силуэт солдатика в каске режется одним контуром. Белая звезда на каске и пуговицы просветят, если приклеить фигурку на тёмный картон.</p><p>Каска защищает голову: спросите, зачем солдату каска. Слово СОЛДАТИК - СОЛ-ДА-ТИК.</p>',
  },

  /* Танки */
  {
    slug: 'tank', season: 'feb', name: 'Танк', word: 'ТАНК',
    desc: 'Танк с гусеницами и башней: посчитайте колёса - пять.',
    how: '<p>Танк: корпус, башня с пушкой и гусеницы с колёсами. Вырежьте и раскрасьте зелёным - защитным цветом. Гусеницу можно обвести «дорожкой».</p><p>Посчитайте колёса: пять. Слово ТАНК - один слог, как ФЛАГ: Т-АНК.</p>',
  },
  {
    slug: 'tank2', season: 'feb', name: 'Танк со звездой', word: 'ТАНК',
    desc: 'Танк со звездой на башне и флажком-вымпелом на антенне.',
    how: '<p>Этот танк - с наградой: звезда на башне и флажок-вымпел на антенне. Вырежьте и расставьте целый парад: танк, самолёт и кораблик рядом.</p><p>Звезда на башне пятиконечная: посчитайте лучи. Слово ТАНК - Т-АНК.</p>',
  },
  {
    slug: 'tank3', season: 'feb', name: 'Танк силуэт', word: 'ТАНК',
    desc: 'Тёмный танк-силуэт: колёса - белые дырочки.',
    how: '<p>Тёмный танк-силуэт: режьте по внешнему краю, колёса вырежутся белыми дырочками. Приклейте на тёмный картон - ночная техника на параде.</p><p>Сколько белых колёс видно сквозь силуэт? Пять. Слово ТАНК - один слог.</p>',
  },

  /* Кораблики */
  {
    slug: 'korablik', season: 'feb', name: 'Кораблик', word: 'КОРАБЛИК',
    desc: 'Военный кораблик с вымпелом: плывёт к папиному празднику.',
    how: '<p>Военный кораблик: надстройка, мачта с вымпелом и орудие. Вырежьте и «поплывите» им по ковру со звуком волн: «ш-ш-ш».</p><p>Посчитайте окошки на борту: четыре. Слово КОРАБЛИК - три слога: КО-РАБ-ЛИК.</p>',
  },
  {
    slug: 'korablik2', season: 'feb', name: 'Парусник', word: 'КОРАБЛИК',
    desc: 'Парусник с двумя парусами: обведите и раскрасьте.',
    how: '<p>Парусник с двумя парусами: большим и маленьким. Вырежьте, раскрасьте парусы в яркие цвета и приклейте на синюю «морскую» бумагу.</p><p>Два паруса и одна мачта: посчитайте. Слово КОРАБЛИК - КО-РАБ-ЛИК.</p>',
  },
  {
    slug: 'korablik3', season: 'feb', name: 'Подводная лодка', word: 'ЛОДКА',
    desc: 'Тёмная подводная лодка с белыми окошками-иллюминаторами.',
    how: '<p>Подводная лодка плывёт под водой: тёмный корпус с белыми окошками. Вырежьте и приклейте на синюю бумагу - «море» вокруг.</p><p>Слово ЛОДКА - два слога: ЛОД-КА. Перископ поднимается наверх: покажите пальчиком, куда он смотрит.</p>',
  },

  /* ── 8 марта ── */

  /* Ромашки */
  {
    slug: 'romashka', season: 'mart', name: 'Ромашка', word: 'РОМАШКА',
    desc: 'Восемь лепестков и круглая серединка: обведите и раскрасьте.',
    how: '<p>Ромашка - самый простой цветок: восемь лепестков вокруг серединки. Вырежьте и раскрасьте лепестки белым, а серединку - жёлтым, или придумайте свою ромашку: синюю, розовую, полосатую.</p><p>Посчитайте лепестки: восемь. Слово РО-МАШ-КА - три слога, прохлопайте каждый.</p>',
  },
  {
    slug: 'romashka2', season: 'mart', name: 'Цветок в круге', word: 'РОМАШКА',
    desc: 'Тёмный круг с белым цветком внутри: вырезалка с формой.',
    how: '<p>Круг режется одним движением - самая простая фигура. Белый цветок внутри просветит, если приклеить круг на окно или повесить на штору.</p><p>Сколько лепестков у цветка в круге? Восемь. А у круга сколько углов? Ни одного - поэтому он и держит форму.</p>',
  },
  {
    slug: 'romashka3', season: 'mart', name: 'Ромашка с лицом', word: 'РОМАШКА',
    desc: 'Ромашка с глазками и улыбкой: подарок с настроением.',
    how: '<p>У этой ромашки глазки и улыбка - цветок как живой. Вырежьте, раскрасьте серединку жёлтым и подарите маме «цветок, который улыбается».</p><p>Глазка два, лепестков восемь: посчитайте всё вместе - десять. Слово РО-МАШ-КА.</p>',
  },

  /* Тюльпаны */
  {
    slug: 'tyulpan', season: 'mart', name: 'Тюльпан', word: 'ТЮЛЬПАН',
    desc: 'Тюльпан с двумя листиками: весенний цветок на открытку.',
    how: '<p>Вырежьте тюльпан и раскрасьте головку красным, жёлтым или розовым, а листики - зелёным. Приклейте на сложенную пополам бумагу - открытка готова.</p><p>Слово ТЮЛЬПАН - два слога: ТЮЛЬ-ПАН. Спросите, какие весенние цветы ребёнок уже видел на клумбе.</p>',
  },
  {
    slug: 'tyulpan2', season: 'mart', name: 'Тюльпан в горшке', word: 'ТЮЛЬПАН',
    desc: 'Тюльпан в горшке: цветок, который «подарили» маме.',
    how: '<p>Тюльпан растёт в горшке: горшок раскрасьте в любой цвет, головку - в яркий. Так удобно дарить цветок, который не завянет: он бумажный!</p><p>Проверьте вместе: стебель, два листика, горшок - сколько частей? Четыре. Слово ТЮЛЬПАН - ТЮЛЬ-ПАН.</p>',
  },
  {
    slug: 'tyulpan3', season: 'mart', name: 'Тюльпан силуэт', word: 'ТЮЛЬПАН',
    desc: 'Тёмный силуэт тюльпана: головка с белыми точками.',
    how: '<p>Силуэт режется одним контуром - стебель тонкий, режьте не спеша. Белые точки на головке просветят, если приклеить тюльпан на тёмный картон.</p><p>Поставьте тёмный тюльпан рядом с контурным: чем похожи, чем отличаются? Слово одно - ТЮЛЬ-ПАН.</p>',
  },

  /* Мимоза */
  {
    slug: 'mimosa', season: 'mart', name: 'Мимоза', word: 'МИМОЗА',
    desc: 'Веточка мимозы: жёлтые шарики-клубочки к 8 марта.',
    how: '<p>Мимоза - первый весенний цветок: веточка с пушистыми жёлтыми шариками. Вырежьте и раскрасьте каждый шарик жёлтым - получится настоящая мимоза.</p><p>Посчитайте шарики: на веточке их много - считайте вместе до десяти. Слово МИ-МО-ЗА - три слога.</p>',
  },
  {
    slug: 'mimosa2', season: 'mart', name: 'Мимоза в вазе', word: 'МИМОЗА',
    desc: 'Мимоза в вазе: готовая аппликация-подарок.',
    how: '<p>Веточка мимозы стоит в вазе: вазу раскрасьте синим или голубым, шарики - жёлтым. Приклейте на лист цветной бумаги - подарок для бабушки готов.</p><p>Три грозди шариков: посчитайте каждую. Слово МИ-МО-ЗА - прохлопайте три слога.</p>',
  },
  {
    slug: 'mimosa3', season: 'mart', name: 'Мимоза с бантиком', word: 'МИМОЗА',
    desc: 'Мимоза с бантиком: веточка на подарок маме.',
    how: '<p>Эта веточка мимозы перевязана бантиком - как букет перед дарением. Вырежьте, раскрасьте шарики жёлтым, бантик - красным.</p><p>Где узелок банта? Пусть ребёнок покажет пальчиком. Слово МИ-МО-ЗА - три слога.</p>',
  },

  /* Сердца */
  {
    slug: 'serdce', season: 'mart', name: 'Сердце', word: 'СЕРДЦЕ',
    desc: 'Большое сердце: признание маме в любви на открытке.',
    how: '<p>Вырежьте сердце и приклейте на открытку - или обведите на красной бумаге несколько раз и составьте гирлянду из сердец. Подарите маме вместе со словами «люблю».</p><p>Проведите пальчиком по контуру: две дужки сверху и острый уголок внизу. Слово СЕРДЦЕ - СЕРД-ЦЕ.</p>',
  },
  {
    slug: 'serdce2', season: 'mart', name: 'Сердце с бантиком', word: 'СЕРДЦЕ',
    desc: 'Сердце с бантиком: праздничное, как на подарке.',
    how: '<p>Сердце с бантиком сверху - как подарочная коробка, только мягче. Вырежьте и раскрасьте: сердце красным или розовым, бантик - любым ярким цветом.</p><p>У банта две петельки и узелок: посчитайте. Слово СЕРДЦЕ - СЕРД-ЦЕ.</p>',
  },
  {
    slug: 'serdce3', season: 'mart', name: 'Сердце в сердце', word: 'СЕРДЦЕ',
    desc: 'Тёмное сердце с белым сердцем внутри: двойное признание.',
    how: '<p>Силуэт сердца с маленьким белым сердцем внутри: режьте по внешнему краю одним движением. Белое сердечко просветит на окне - «двойная любовь».</p><p>Слово СЕРДЦЕ - СЕРД-ЦЕ. Сколько сердец на листе? Большое и маленькое - два.</p>',
  },

  /* Бабочки */
  {
    slug: 'babochka', season: 'mart', name: 'Бабочка', word: 'БАБОЧКА',
    desc: 'Бабочка с четырьмя крыльями и усиками: весенняя гостья.',
    how: '<p>Бабочка: четыре крылышка, тельце и усики. Вырежьте и раскрасьте крылья в самые яркие цвета - у настоящих бабочек узоры неповторимые.</p><p>Посчитайте крылья: четыре. А у самолёта из трафаретов? Два! Слово БА-БОЧ-КА.</p>',
  },
  {
    slug: 'babochka2', season: 'mart', name: 'Бабочка в горошек', word: 'БАБОЧКА',
    desc: 'Бабочка с горошками на крыльях: узоры для раскраски.',
    how: '<p>Крылья бабочки в горошек: раскрасьте каждую точку в свой цвет. Узор на левой половине повторяет правую - так у настоящих бабочек.</p><p>Проверьте симметрию: приложите пальчики на точки слева и справа - они одинаковые! Слово БА-БОЧ-КА.</p>',
  },
  {
    slug: 'babochka3', season: 'mart', name: 'Бабочка силуэт', word: 'БАБОЧКА',
    desc: 'Тёмная бабочка-силуэт с белыми точками на крыльях.',
    how: '<p>Силуэт бабочки режется одним контуром: крылья плавные - тренировка поворотов. Белые точки просветят, если приклеить бабочку на окно.</p><p>Приклейте тёмную бабочку рядом с цветком в круге - получится «летний день» на тёмном картоне. Слово БА-БОЧ-КА.</p>',
  },

  /* Чашки */
  {
    slug: 'chashka', season: 'mart', name: 'Чашка чая', word: 'ЧАШКА',
    desc: 'Чашка с блюдцем и паром: уютное чаепитие с мамой.',
    how: '<p>Чашка с блюдцем и тремя «волнами» пара: вырежьте и раскрасьте чашку в любимый цвет мамы. Придумайте вместе, какой узор нарисовать на чашке.</p><p>Волны пара - плавные линии: обведите пальчиком каждую. Слово ЧАШ-КА - два слога.</p>',
  },
  {
    slug: 'chashka2', season: 'mart', name: 'Чашка с сердечком', word: 'ЧАШКА',
    desc: 'Чашка с сердечком на боку: «люблю» прямо на посуде.',
    how: '<p>На чашке - сердечко: раскрасьте его красным, а чашку - любым цветом. Подарите маме со словами: «это чашка для нашего чая вдвоём».</p><p>Устройте настоящее чаепитие и поставьте вырезанную чашку на стол. Слово ЧАШ-КА.</p>',
  },
  {
    slug: 'chashka3', season: 'mart', name: 'Чашка силуэт', word: 'ЧАШКА',
    desc: 'Тёмная чашка-силуэт с белым сердечком и ободком.',
    how: '<p>Силуэт чашки с блюдцем режется одним контуром. Белое сердечко и ободок просветят на тёмном фоне - «вечерний чай».</p><p>Пар поднимается вверх, а блюдце внизу: покажите, что сверху, что снизу. Слово ЧАШ-КА - два слога.</p>',
  },

  /* Подарки */
  {
    slug: 'podarok', season: 'mart', name: 'Подарок', word: 'ПОДАРОК',
    desc: 'Подарочная коробка с лентой и бантом: для маминого сюрприза.',
    how: '<p>Коробка с крышкой, лентой и бантом: вырежьте и раскрасьте - придумайте, какой сюрприз «внутри». Режется по прямым линиям - для первых ножниц.</p><p>Прямоугольники и линии: посчитайте стороны коробки. Слово ПО-ДА-РОК - три слога.</p>',
  },
  {
    slug: 'podarok2', season: 'mart', name: 'Подарок с сердцем', word: 'ПОДАРОК',
    desc: 'Подарок с сердцем вместо банта: «с любовью для мамы».',
    how: '<p>На этой коробке вместо банта - сердечко: «подарок с любовью». Вырежьте, раскрасьте ленты в цвет коробки, сердечко - красным.</p><p>Ленты пересекаются крестом: найдите, где они «встретились». Слово ПО-ДА-РОК.</p>',
  },
  {
    slug: 'podarok3', season: 'mart', name: 'Подарок силуэт', word: 'ПОДАРОК',
    desc: 'Тёмная коробка-силуэт с белой лентой и бантом.',
    how: '<p>Силуэт подарка режется по прямым линиям - быстро. Белая лента и бант просветят, если приклеить коробку на тёмный картон.</p><p>Слово ПО-ДА-РОК - три слога: ПО-ДА-РОК. Пусть ребёнок загадает, что лежит «внутри» силуэта.</p>',
  },

  /* ── Масленица ── */

  /* Блины */
  {
    slug: 'blin', season: 'masl', name: 'Блин', word: 'БЛИН',
    desc: 'Румяный блин на тарелке с пузырьками: обведите и раскрасьте.',
    how: '<p>Блин - самый простой круг: режется одним движением. Раскрасьте золотистым, пузырьки-точки - тёмным. Приклейте на «тарелку» из цветной бумаги.</p><p>Посчитайте пузырьки: четыре. Слово БЛИН - один слог, как ФЛАГ и ТАНК: Б-ЛИН.</p>',
  },
  {
    slug: 'blin2', season: 'masl', name: 'Стопка блинов', word: 'БЛИН',
    desc: 'Три блина стопкой с маслом: посчитайте их прямо на трафарете.',
    how: '<p>Стопка блинов: три овала друг на друге и кусочек масла сверху. Вырежьте, раскрасьте каждый блин - снизу темнее, сверху светлее, как настоящая стопка.</p><p>Посчитайте блины: три. Слово БЛИН - Б-ЛИН, один слог.</p>',
  },
  {
    slug: 'blin3', season: 'masl', name: 'Блин с маслом', word: 'БЛИН',
    desc: 'Блин с кусочком масла: самое вкусное блюдо Масленицы.',
    how: '<p>Блин с маслом: масло - квадратик-параллелограмм сверху. Вырежьте и раскрасьте блин золотым, масло - жёлтым. Пусть ребёнок расскажет, как он любит блины.</p><p>Масло тает на горячем блине: спросите, что ещё кладут на блины? Сметану, варенье, мёд. Слово БЛИН - Б-ЛИН.</p>',
  },

  /* Солнце */
  {
    slug: 'solnce', season: 'masl', name: 'Солнце', word: 'СОЛНЦЕ',
    desc: 'Круглое солнце с восемью лучами: символ Масленицы.',
    how: '<p>Солнце - символ Масленицы: блин похож на солнце! Вырежьте круг и лучи - восемь линий. Раскрасьте жёлтым или оранжевым и приклейте на окно.</p><p>Посчитайте лучи: восемь. Слово СОЛНЦЕ - СОЛН-ЦЕ, два слога. Какой первый звук? С.</p>',
  },
  {
    slug: 'solnce2', season: 'masl', name: 'Солнце с улыбкой', word: 'СОЛНЦЕ',
    desc: 'Весёлое солнце с глазками и улыбкой.',
    how: '<p>У этого солнца глазки и улыбка: оно радуется празднику. Вырежьте, раскрасьте и придумайте вместе, о чём улыбается солнце.</p><p>Глаза - два, лучей - восемь: посчитайте всё вместе - десять. Слово СОЛНЦЕ - СОЛН-ЦЕ.</p>',
  },
  {
    slug: 'solnce3', season: 'masl', name: 'Солнце с кудрями', word: 'СОЛНЦЕ',
    desc: 'Солнце с кудрявыми лучами-завитками.',
    how: '<p>Лучи этого солнца кудрявые - как завитки. Режьте плавно, не спеша: дуги тренируют поворот ножниц. Красное солнце - как на народном платке.</p><p>Сколько лучей-завитков? Восемь. Слово СОЛНЦЕ - СОЛН-ЦЕ.</p>',
  },

  /* Чучело */
  {
    slug: 'chuchelo', season: 'masl', name: 'Чучело Масленицы', word: 'ЧУЧЕЛО',
    desc: 'Чучело на шесте с платком и сарафаном: главный герой праздника.',
    how: '<p>Чучело Масленицы: шест, перекладина, платок на голове и сарафан. Вырежьте и раскрасьте: платок - красный, сарафан - в цветочек. Поставьте на стол «на гулянье».</p><p>Из чего делают чучело? Из соломы и старой одежды. Слово ЧУ-ЧЕ-ЛО - три слога.</p>',
  },
  {
    slug: 'chuchelo2', season: 'masl', name: 'Чучело с блином', word: 'ЧУЧЕЛО',
    desc: 'Чучело держит блин в руке: праздник в полном разгаре.',
    how: '<p>Это чучело - с блином на руке: праздник идёт! Вырежьте и расставьте «гулянье»: чучело, стопку блинов и самовар рядом.</p><p>Посчитайте части чучела: голова, сарафан, два рукава. Слово ЧУ-ЧЕ-ЛО.</p>',
  },
  {
    slug: 'chuchelo3', season: 'masl', name: 'Чучело силуэт', word: 'ЧУЧЕЛО',
    desc: 'Тёмный силуэт чучела: лицо и узоры сарафана - белые.',
    how: '<p>Силуэт чучела режется одним контуром. Белое лицо и точечный узор сарафана просветят, если приклеить чучело на тёмный картон.</p><p>Поставьте тёмное чучело рядом со светлым солнцем - «вечернее гулянье». Слово ЧУ-ЧЕ-ЛО.</p>',
  },

  /* Самовар */
  {
    slug: 'samovar', season: 'masl', name: 'Самовар', word: 'САМОВАР',
    desc: 'Пузатый самовар с краником: чай к блинам готов.',
    how: '<p>Самовар: пузатое тело, крышечка с шишечкой, краник и ножки. Вырежьте и раскрасьте золотым или синим - как расписной. Рядом приклейте блин - «чай с блинами».</p><p>Посчитайте точки-украшения: три. Слово СА-МО-ВАР - три слога, прохлопайте.</p>',
  },
  {
    slug: 'samovar2', season: 'masl', name: 'Самовар с чашкой', word: 'САМОВАР',
    desc: 'Самовар и чашка чая рядом: готовая сценка чаепития.',
    how: '<p>Самовар уже налил чай: рядом стоит чашка. Вырежьте обе фигуры и составьте сценку на столе. Чашку можно раскрасить с узором, как у мамы.</p><p>Самовар и чашка - найдите, чем они похожи: и там, и там есть ручки. Слово СА-МО-ВАР.</p>',
  },
  {
    slug: 'samovar3', season: 'masl', name: 'Самовар силуэт', word: 'САМОВАР',
    desc: 'Тёмный самовар-силуэт: белый пояс и узорные точки.',
    how: '<p>Силуэт самовара режется одним контуром. Белый пояс и точки просветят на тёмном фоне - «вечерний чай при самоваре».</p><p>Приклейте тёмный самовар рядом со светлым блином. Слово СА-МО-ВАР - три слога.</p>',
  },

  /* Платок */
  {
    slug: 'platok', season: 'masl', name: 'Платок', word: 'ПЛАТОК',
    desc: 'Бабушкин платок с узором-каймой: вырежьте и «повяжите».',
    how: '<p>Платок - треугольник с каймой и точками-узорами. Вырежьте и раскрасьте кайму в яркий цвет. Платок - традиционный узор для праздника.</p><p>У треугольника три угла: посчитайте. Слово ПЛА-ТОК - два слога. Какой первый звук? П.</p>',
  },
  {
    slug: 'platok2', season: 'masl', name: 'Платок в цветочек', word: 'ПЛАТОК',
    desc: 'Платок с пятью цветочками: посчитайте узор прямо на платке.',
    how: '<p>На этом платке - пять цветочков: раскрасьте каждый в свой цвет. Кайма по краю - как у настоящих павлопосадских платков.</p><p>Посчитайте цветочки: пять. Сколько углов у платка? Три. Слово ПЛА-ТОК.</p>',
  },
  {
    slug: 'platok3', season: 'masl', name: 'Платок силуэт', word: 'ПЛАТОК',
    desc: 'Тёмный платок-силуэт: белая кайма и узорные точки.',
    how: '<p>Силуэт платка режется по прямым линиям - быстро и легко. Белая кайма и точки просветят, если приклеить платок на тёмный картон.</p><p>Приклейте тёмный платок рядом с чучелом - «гулянье в сумерках». Слово ПЛА-ТОК.</p>',
  },

  /* Баранки */
  {
    slug: 'baranka', season: 'masl', name: 'Баранка', word: 'БАРАНКА',
    desc: 'Круглая баранка с блеском: кольцо внутри кольца.',
    how: '<p>Баранка - два круга: внешний и внутренний. Режьте сначала внешний, потом внутренний - тренируйте два круговых движения. Раскрасьте румяно-жёлтым.</p><p>Слово БА-РАН-КА - три слога. Чем баранка не похожа на блин? Блин - сплошной, а у баранки дырочка!</p>',
  },
  {
    slug: 'baranka2', season: 'masl', name: 'Баранки на нитке', word: 'БАРАНКА',
    desc: 'Три баранки на нитке: как продавали на празднике.',
    how: '<p>Баранки нанизаны на нитку - как раньше носили на шее у торговцев. Вырежьте все три и нитку, «продайте» их за смех.</p><p>Посчитайте баранки: три. Сколько дырочек? Тоже три. Слово БА-РАН-КА.</p>',
  },
  {
    slug: 'baranka3', season: 'masl', name: 'Баранка силуэт', word: 'БАРАНКА',
    desc: 'Тёмная баранка-силуэт: белая дырочка и блеск.',
    how: '<p>Силуэт баранки: тёмное кольцо с белой серединкой. Режьте по внешнему кругу, потом по внутреннему. Белый «блеск» просветит на тёмном картоне.</p><p>Приклейте тёмную баранку рядом со стопкой блинов. Слово БА-РАН-КА - три слога.</p>',
  },

  /* Балалайка */
  {
    slug: 'balalayka', season: 'masl', name: 'Балалайка', word: 'БАЛАЛАЙКА',
    desc: 'Треугольная балалайка со струнами: музыка для гулянья.',
    how: '<p>Балалайка: треугольный корпус, гриф, три струны и розетка. Вырежьте и раскрасьте. Струны - тонкие прямые линии, режьте аккуратно.</p><p>Посчитайте струны: три. Слово БА-ЛА-ЛАЙ-КА - четыре слога, как СНЕГОВИК!</p>',
  },
  {
    slug: 'balalayka2', season: 'masl', name: 'Балалайка в горошек', word: 'БАЛАЛАЙКА',
    desc: 'Балалайка с горошком на корпусе: нарядная, как у артистов.',
    how: '<p>Горошек на корпусе - как у скоморошьих нарядах: раскрасьте каждую точку. Струны уже нарисованы - «соскребите» пальчиком звук: дзынь!</p><p>Три точки-горошка и три струны: поровну. Слово БА-ЛА-ЛАЙ-КА.</p>',
  },
  {
    slug: 'balalayka3', season: 'masl', name: 'Балалайка силуэт', word: 'БАЛАЛАЙКА',
    desc: 'Тёмная балалайка-силуэт: белые струны и розетка.',
    how: '<p>Силуэт балалайки: тёмный треугольник с белыми струнами. Режьте по внешнему краю, струны вырежутся сами - белыми линиями.</p><p>Соберите «оркестр»: тёмная балалайка + бубенец из зимних трафаретов. Слово БА-ЛА-ЛАЙ-КА.</p>',
  },

  /* ── День космонавтики ── */

  /* Ракеты */
  {
    slug: 'raketa', season: 'kosm', name: 'Ракета', word: 'РАКЕТА',
    desc: 'Ракета с окном, крыльями и огнём: обведите и раскрасьте.',
    how: '<p>Ракета летит вверх: острый нос, круглое окно, два крыла и огонь снизу. Вырежьте и раскрасьте серебристым или красным. Огонь - жёлтым и оранжевым.</p><p>Посчитайте крылья: два. Слово РА-КЕ-ТА - три слога, прохлопайте каждый.</p>',
  },
  {
    slug: 'raketa2', season: 'kosm', name: 'Ракета силуэт', word: 'РАКЕТА',
    desc: 'Тёмная ракета-силуэт: окно и звезда - белые дырочки.',
    how: '<p>Силуэт ракеты режется одним контуром. Белое окно и звезда просветят, если приклеить ракету на тёмный картон - «старт ночью».</p><p>Приклейте тёмную ракету рядом с месяцем - получится космос. Слово РА-КЕ-ТА.</p>',
  },
  {
    slug: 'raketa3', season: 'kosm', name: 'Ракета к звёздам', word: 'РАКЕТА',
    desc: 'Ракета в звёздном небе: точки-звёзды вокруг.',
    how: '<p>Ракета летит среди звёзд: вокруг - шесть точек-звёздочек. Вырежьте, раскрасьте и посчитайте звёзды: их шесть. Придумайте вместе, куда летит ракета.</p><p>Шесть звёзд и два крыла: всё вместе - восемь. Слово РА-КЕ-ТА.</p>',
  },

  /* Спутники */
  {
    slug: 'sputnik', season: 'kosm', name: 'Спутник', word: 'СПУТНИК',
    desc: 'Спутник с двумя панелями и антенной: обведите и раскрасьте.',
    how: '<p>Спутник летает вокруг Земли: тело, две солнечные панели и антенна. Вырежьте и раскрасьте панели синим, тело - серебристым. Прямые линии - для первых ножниц.</p><p>Посчитайте панели: две. Слово СПУТ-НИК - два слога. Какой первый звук? С.</p>',
  },
  {
    slug: 'sputnik2', season: 'kosm', name: 'Спутник с тарелкой', word: 'СПУТНИК',
    desc: 'Спутник с тарелкой-антенной: передаёт сигнал на Землю.',
    how: '<p>У этого спутника - тарелка-антенна: она передаёт сигнал. Вырежьте и раскрасьте. Тарелка режется по дуге - потренируйте плавный поворот.</p><p>Спутник «разговаривает» с Землёй: скажите за него: «пииф-пииф!». Слово СПУТ-НИК.</p>',
  },
  {
    slug: 'sputnik3', season: 'kosm', name: 'Спутник силуэт', word: 'СПУТНИК',
    desc: 'Тёмный спутник-силуэт: белые окна и линии панелей.',
    how: '<p>Силуэт спутника: тёмное тело и панели. Белые окна и линии просветят на тёмном фоне - спутник летит в ночном космосе.</p><p>Приклейте тёмный спутник рядом с ракетой-силуэтом. Слово СПУТ-НИК - два слога.</p>',
  },

  /* Планеты */
  {
    slug: 'planeta', season: 'kosm', name: 'Планета с кольцом', word: 'ПЛАНЕТА',
    desc: 'Сатурн: круглая планета и кольцо наискось.',
    how: '<p>Это Сатурн - планета с кольцом. Вырежьте круг и кольцо-овал, раскрасьте кольцо жёлтым, планету - оранжевой. Кольцо режьте медленно, по овалу.</p><p>Слово ПЛА-НЕ-ТА - три слога. Спросите, какие планеты ребёнок уже знает.</p>',
  },
  {
    slug: 'planeta2', season: 'kosm', name: 'Земля', word: 'ЗЕМЛЯ',
    desc: 'Наша планета с материками: обведите и раскрасьте.',
    how: '<p>Земля: круглый океан и три материка-кляксы. Раскрасьте океан синим, материки - зелёным. Найдите на глобусе настоящие материки - как на трафарете.</p><p>Слово ЗЕМ-ЛЯ - два слога. На Земле живём мы с вами!</p>',
  },
  {
    slug: 'planeta3', season: 'kosm', name: 'Луна с кратерами', word: 'ЛУНА',
    desc: 'Полная Луна с четырьмя кратерами.',
    how: '<p>Луна круглая, с кратерами-ямками: четыре круга. Вырежьте и раскрасьте серым или жёлтым. Кратеры - тоже круги: режьте по кругу дважды.</p><p>Посчитайте кратеры: четыре. Слово ЛУ-НА - два слога. Кто летал на Луну? Космонавты!</p>',
  },

  /* Кометы */
  {
    slug: 'kometa', season: 'kosm', name: 'Комета', word: 'КОМЕТА',
    desc: 'Комета с хвостом из трёх линий и звёздной пылью.',
    how: '<p>Комета летит и машет хвостом: круглое ядро и три линии хвоста. Вырежьте и раскрасьте ядро голубым, хвост - белым или жёлтым.</p><p>Посчитайте линии хвоста: три. Слово КО-МЕ-ТА - три слога.</p>',
  },
  {
    slug: 'kometa2', season: 'kosm', name: 'Комета-веер', word: 'КОМЕТА',
    desc: 'Комета с хвостом-веером из пяти лучей.',
    how: '<p>Хвост этой кометы - веер из пяти лучей: режьте каждую линию отдельно. Раскрасьте лучи в разные цвета - получится радужная комета.</p><p>Посчитайте лучи: пять. Слово КО-МЕ-ТА - КО-МЕ-ТА.</p>',
  },
  {
    slug: 'kometa3', season: 'kosm', name: 'Комета силуэт', word: 'КОМЕТА',
    desc: 'Тёмная комета-силуэт: белые искры и звезда в хвосте.',
    how: '<p>Силуэт кометы: тёмное ядро и хвост. Белые искры и звезда просветят, если приклеить комету на тёмный картон - «ночной полёт».</p><p>Приклейте тёмную комету рядом с месяцем-силуэтом. Слово КО-МЕ-ТА.</p>',
  },

  /* Космонавты */
  {
    slug: 'kosmonavt', season: 'kosm', name: 'Космонавт', word: 'КОСМОНАВТ',
    desc: 'Космонавт в скафандре с ранцем: обведите и раскрасьте.',
    how: '<p>Космонавт: круглый шлем с визором, скафандр, ранец и ботинки. Вырежьте и раскрасьте скафандр белым или серебристым. В визоре можно нарисовать отражение звёзд.</p><p>Посчитайте кнопки: три. Слово КО-СМО-НАВТ - три слога. 12 апреля - День космонавтики!</p>',
  },
  {
    slug: 'kosmonavt2', season: 'kosm', name: 'Космонавт с флажком', word: 'КОСМОНАВТ',
    desc: 'Космонавт приветствует флажком: открытка к 12 апреля.',
    how: '<p>Космонавт машет флажком - поздравляет с праздником. Приклейте его на открытку, добавьте ракету рядом - «экипаж готов».</p><p>Флажок треугольный: три стороны. Слово КО-СМО-НАВТ.</p>',
  },
  {
    slug: 'kosmonavt3', season: 'kosm', name: 'Космонавт силуэт', word: 'КОСМОНАВТ',
    desc: 'Тёмный космонавт-силуэт: белые визор и кнопки.',
    how: '<p>Силуэт космонавта режется одним контуром. Белый визор и кнопки просветят на тёмном картоне - «выход в открытый космос».</p><p>Соберите всю команду: космонавт, ракета и спутник-силуэты рядом. Слово КО-СМО-НАВТ.</p>',
  },

  /* Месяц */
  {
    slug: 'luna', season: 'kosm', name: 'Месяц', word: 'ЛУНА',
    desc: 'Месяц-серп: вырежьте и повесьте к звёздам.',
    how: '<p>Месяц-серп режется по двум дугам: внешней и внутренней. Тренируйте плавный поворот ножниц. Раскрасьте жёлтым - и на окно, к звёздам.</p><p>У месяца два острых конца: покажите пальчиком оба. Слово ЛУ-НА - два слога.</p>',
  },
  {
    slug: 'luna2', season: 'kosm', name: 'Месяц со звёздами', word: 'ЛУНА',
    desc: 'Месяц со спящей мордочкой и точками-звёздами.',
    how: '<p>Месяц заснул: у него закрытые глазки, а вокруг - звёздочки. Вырежьте, раскрасьте жёлтым и приклейте над кроватью - «ночное небо».</p><p>Посчитайте звёздочки: пять. Слово ЛУ-НА - ЛУ-НА.</p>',
  },
  {
    slug: 'luna3', season: 'kosm', name: 'Месяц силуэт', word: 'ЛУНА',
    desc: 'Тёмный месяц-силуэт: белая звезда и искры.',
    how: '<p>Силуэт месяца режется по двум дугам. Белая звезда и искры просветят, если приклеить месяц на тёмный картон - «луна ночью».</p><p>Соберите ночное небо: тёмные месяц, комета и ракета - рядом. Слово ЛУ-НА.</p>',
  },

  /* Телескопы */
  {
    slug: 'teleskop', season: 'kosm', name: 'Телескоп', word: 'ЗВЕЗДА',
    desc: 'Телескоп на треноге: смотрит на звёзды.',
    how: '<p>Телескоп: наклонная труба на треноге. Вырежьте и раскрасьте. Поставьте на подоконник рядом с настоящим окном - «наблюдаем за звёздами».</p><p>Тренога - три ноги: посчитайте. Слово на листе - ЗВЕЗДА: ЗВЕЗ-ДА.</p>',
  },
  {
    slug: 'teleskop2', season: 'kosm', name: 'Телескоп со звездой', word: 'ЗВЕЗДА',
    desc: 'Телескоп нашёл звезду: точки-звёзды в объективе.',
    how: '<p>Телескоп смотрит - и видит звёзды: три точки рядом с трубой. Вырежьте и раскрасьте. Придумайте вместе: какую звезду он увидел?</p><p>Три звезды и три ноги - поровну. Слово ЗВЕЗДА - ЗВЕЗ-ДА.</p>',
  },
  {
    slug: 'teleskop3', season: 'kosm', name: 'Телескоп силуэт', word: 'ЗВЕЗДА',
    desc: 'Тёмный телескоп-силуэт с белой полосой на трубе.',
    how: '<p>Силуэт телескопа: тёмная труба и тренога. Белая полоса на трубе просветит на тёмном фоне - «наблюдение ночью».</p><p>Приклейте тёмный телескоп рядом с тёмным месяцем. Слово ЗВЕЗДА - два слога.</p>',
  },

  /* ── Пасха ── */

  /* Яйца */
  {
    slug: 'yaytso', season: 'pash', name: 'Яйцо', word: 'ЯЙЦО',
    desc: 'Пасхальное яйцо с двумя полосками для раскраски.',
    how: '<p>Пасхальное яйцо: овал с двумя волнами-полосками. Вырежьте и раскрасьте каждую полосу в свой цвет - красный, синий, жёлтый. Приклейте на открытку или в корзинку.</p><p>Слово ЯЙ-ЦО - два слога. Какой первый звук? Й - как в слове «йод».</p>',
  },
  {
    slug: 'yaytso2', season: 'pash', name: 'Яйцо в горошек', word: 'ЯЙЦО',
    desc: 'Яйцо с пятью горошинками: посчитайте точки.',
    how: '<p>Яйцо в горошек: раскрасьте каждую точку в свой цвет. Горошек - любимый узор пасхальных яиц: простой и весёлый.</p><p>Посчитайте горошинки: пять. Слово ЯЙ-ЦО - два слога.</p>',
  },
  {
    slug: 'yaytso3', season: 'pash', name: 'Яйцо-писанка', word: 'ЯЙЦО',
    desc: 'Тёмное яйцо-писанка: белые волны-узоры.',
    how: '<p>Писанка - яйцо с узором: тёмное яйцо с белыми волнами. Вырежьте по овалу одним движением - белые узоры просветят на окне.</p><p>Раньше писанки рисовали с пожеланиями: придумайте свой узор на втором яйце. Слово ЯЙ-ЦО.</p>',
  },

  /* Куличи */
  {
    slug: 'kulich', season: 'pash', name: 'Кулич', word: 'КУЛИЧ',
    desc: 'Пасхальный кулич с глазурью и изюмом.',
    how: '<p>Кулич: пышная шапка-глазурь с потёками и изюм. Вырежьте и раскрасьте шапку белым, потёки - голубым, тело - жёлто-коричневым. Рядом можно приклеить яйцо.</p><p>Слово КУ-ЛИЧ - два слога. Что кладут сверху? Глазурь и посыпку!</p>',
  },
  {
    slug: 'kulich2', season: 'pash', name: 'Кулич со свечой', word: 'КУЛИЧ',
    desc: 'Кулич со свечой и пламенем: праздничный вариант.',
    how: '<p>Кулич со свечой: свеча торчит из шапки, пламя - капелька. Вырежьте и раскрасьте свечу белым, пламя - жёлтым. Режьте по прямым линиям - легко.</p><p>Свеча горит в праздник: спросите, зачем свеча на куличе. Слово КУ-ЛИЧ.</p>',
  },
  {
    slug: 'kulich3', season: 'pash', name: 'Кулич силуэт', word: 'КУЛИЧ',
    desc: 'Тёмный кулич-силуэт: белые потёки и изюм.',
    how: '<p>Силуэт кулича режется одним контуром. Белые потёки и изюм просветят на тёмном картоне - «кулич вечером».</p><p>Поставьте тёмный кулич рядом со светлым яйцом. Слово КУ-ЛИЧ - два слога.</p>',
  },

  /* Цыплята */
  {
    slug: 'tsiplenok', season: 'pash', name: 'Цыплёнок', word: 'ЦЫПЛЁНОК',
    desc: 'Жёлтый цыплёнок с клювом, крылышком и лапками.',
    how: '<p>Цыплёнок: круглые головка и тельце, клювик, крылышко и лапки. Вырежьте и раскрасьте жёлтым. Пасхальный цыплёнок - символ весны.</p><p>Посчитайте лапки: две. Слово ЦЫП-ЛЁ-НОК - три слога. Какой первый звук? Ц.</p>',
  },
  {
    slug: 'tsiplenok2', season: 'pash', name: 'Цыплёнок из скорлупы', word: 'ЦЫПЛЁНОК',
    desc: 'Цыплёнок вылупляется из скорлупы: зубчатый край.',
    how: '<p>Цыплёнок только что вылупился: нижняя половина скорлупы с зубчиками. Вырежьте зубчики аккуратно - «царап-царап», и цыплёнок родился!</p><p>Зубчиков на скорлупе много: посчитайте вместе. Слово ЦЫП-ЛЁ-НОК.</p>',
  },
  {
    slug: 'tsiplenok3', season: 'pash', name: 'Цыплёнок силуэт', word: 'ЦЫПЛЁНОК',
    desc: 'Тёмный цыплёнок-силуэт с белым глазом и крылом.',
    how: '<p>Силуэт цыплёнка режется одним контуром: два круга и клюв. Белый глаз и крылышко просветят на тёмном картоне.</p><p>Приклейте тёмного цыплёнка рядом со светлой корзинкой. Слово ЦЫП-ЛЁ-НОК.</p>',
  },

  /* Корзинки */
  {
    slug: 'korzinka', season: 'pash', name: 'Корзинка', word: 'КОРЗИНА',
    desc: 'Плетёная корзинка с ручкой: для пасхальных яиц.',
    how: '<p>Корзинка: трапеция с тремя «плетёными» полосами и ручка-дуга. Вырежьте и раскрасьте коричневым или оранжевым - как настоящая лоза.</p><p>Посчитайте полосы плетения: три. Слово КОР-ЗИ-НА - три слога.</p>',
  },
  {
    slug: 'korzinka2', season: 'pash', name: 'Корзинка с яйцами', word: 'КОРЗИНА',
    desc: 'Корзинка, в которой уже лежат два яйца.',
    how: '<p>В корзинке уже лежат два яйца: они выглядывают сверху. Вырежьте корзинку и яйца вместе, раскрасьте яйца в разные цвета.</p><p>Посчитайте яйца: два. Слово КОР-ЗИ-НА - три слога.</p>',
  },
  {
    slug: 'korzinka3', season: 'pash', name: 'Корзинка силуэт', word: 'КОРЗИНА',
    desc: 'Тёмная корзинка-силуэт с белым плетением.',
    how: '<p>Силуэт корзинки: тёмная трапеция и ручки-яйца. Белые линии плетения просветят на тёмном фоне.</p><p>Приклейте тёмную корзинку рядом со светлым куличом. Слово КОР-ЗИ-НА.</p>',
  },

  /* Верба */
  {
    slug: 'verba', season: 'pash', name: 'Верба', word: 'ВЕРБА',
    desc: 'Веточка вербы с пушистыми почками.',
    how: '<p>Верба: изогнутая веточка и семь пушистых почек-овалов. Вырежьте и раскрасьте почки серо-белым, ветку - коричневым. Неделя вербы перед Пасхой.</p><p>Посчитайте почки: семь. Слово ВЕР-БА - два слога.</p>',
  },
  {
    slug: 'verba2', season: 'pash', name: 'Верба в вазе', word: 'ВЕРБА',
    desc: 'Веточка вербы в вазе: готовая весенняя аппликация.',
    how: '<p>Верба стоит в вазе: вазу раскрасьте синим, почки - белым. Приклейте на лист бумаги - весенняя картина готова.</p><p>Ваза и корзинка - сравните: обе «держат» подарок. Слово ВЕР-БА.</p>',
  },
  {
    slug: 'verba3', season: 'pash', name: 'Верба силуэт', word: 'ВЕРБА',
    desc: 'Тёмная верба-силуэт с белыми искрами в почках.',
    how: '<p>Силуэт вербы: тёмная ветка и почки. Белые точки в почках - «пух», просветит на тёмном фоне.</p><p>Приклейте тёмную вербу рядом с месяцем - ночная весна. Слово ВЕР-БА - два слога.</p>',
  },

  /* Кролики */
  {
    slug: 'krolik', season: 'pash', name: 'Кролик', word: 'КРОЛИК',
    desc: 'Пасхальный кролик: длинные уши, носик и усы.',
    how: '<p>Пасхальный кролик: круглая мордочка, длинные уши, усы. Вырежьте и раскрасьте уши розовым внутри. По легенде кролик приносит пасхальные яйца.</p><p>Посчитайте усы: с каждой стороны по два. Слово КРО-ЛИК - два слога.</p>',
  },
  {
    slug: 'krolik2', season: 'pash', name: 'Кролик с яйцом', word: 'КРОЛИК',
    desc: 'Кролик держит пасхальное яйцо в лапках.',
    how: '<p>Кролик несёт яйцо - свою работу он сделал! Вырежьте кролика и яйцо вместе, раскрасьте яйцо красным - праздничным цветом.</p><p>Яйцо у кролика в лапках: посчитайте лапки, которые держат. Слово КРО-ЛИК.</p>',
  },
  {
    slug: 'krolik3', season: 'pash', name: 'Кролик силуэт', word: 'КРОЛИК',
    desc: 'Тёмный кролик-силуэт: белые глаза и уши внутри.',
    how: '<p>Силуэт кролика режется одним контуром. Белые глаза и внутренние уши просветят на тёмном картоне - «кролик ночью».</p><p>Приклейте тёмного кролика рядом с яйцом-писанкой. Слово КРО-ЛИК.</p>',
  },

  /* Колокола */
  {
    slug: 'pasbell', season: 'pash', name: 'Пасхальный колокол', word: 'КОЛОКОЛ',
    desc: 'Большой колокол с языком: пасхальный звон.',
    how: '<p>Пасхальный колокол: купол, юбка и язык снизу. Вырежьте и «позвоните»: колокольный звон - на всю неделю праздника. Режьте по дугам не спеша.</p><p>Слово КО-ЛО-КОЛ - три слога. Какой первый звук? К.</p>',
  },
  {
    slug: 'pasbell2', season: 'pash', name: 'Колокол с бантом', word: 'КОЛОКОЛ',
    desc: 'Колокол, украшенный бантом сверху.',
    how: '<p>Этот колокол нарядный: сверху бант. Вырежьте и раскрасьте бант красным - как на праздник. Позвоните: дзынь-дзынь!</p><p>У банта две петельки: посчитайте. Слово КО-ЛО-КОЛ.</p>',
  },
  {
    slug: 'pasbell3', season: 'pash', name: 'Колокол силуэт', word: 'КОЛОКОЛ',
    desc: 'Тёмный колокол-силуэт с белым поясом.',
    how: '<p>Силуэт колокола режется одним контуром. Белый пояс и узорные точки просветят на тёмном картоне - «звон в сумерках».</p><p>Соберите пасхальный набор: тёмные колокол, кулич и цыплёнок. Слово КО-ЛО-КОЛ.</p>',
  },

  /* ── 9 мая ── */

  /* Гвоздики */
  {
    slug: 'gvozdika', season: 'may9', name: 'Гвоздика', word: 'ГВОЗДИКА',
    desc: 'Красная гвоздика: цветок, который дарят ветеранам.',
    how: '<p>Гвоздика: зубчатая головка, стебель и два листика. Вырежьте и раскрасьте головку красным, стебель - зелёным. Подарите дедушке или бабушке ко Дню Победы.</p><p>Посчитайте зубчики на головке: их много - считайте вслух. Слово ГВОЗ-ДИ-КА - три слога.</p>',
  },
  {
    slug: 'gvozdika2', season: 'may9', name: 'Две гвоздики', word: 'ГВОЗДИКА',
    desc: 'Две гвоздики: большая и маленькая, как букет.',
    how: '<p>Букет из двух гвоздик: большая и маленькая рядом. Вырежьте и раскрасьте. Поставьте в самодельную вазу из стаканчика - «живой букет» из бумаги.</p><p>Две гвоздики: посчитайте головки и листики. Слово ГВОЗ-ДИ-КА.</p>',
  },
  {
    slug: 'gvozdika3', season: 'may9', name: 'Гвоздика силуэт', word: 'ГВОЗДИКА',
    desc: 'Тёмная гвоздика-силуэт с бантиком на стебле.',
    how: '<p>Силуэт гвоздики режется одним контуром. Белый бантик на стебле просветит, если приклеить цветок на тёмный картон.</p><p>Приклейте тёмную гвоздику рядом со светлым салютом. Слово ГВОЗ-ДИ-КА.</p>',
  },

  /* Голуби */
  {
    slug: 'golub', season: 'may9', name: 'Голубь мира', word: 'ГОЛУБЬ',
    desc: 'Голубь в полёте с веточкой: символ мира.',
    how: '<p>Голубь мира летит и держит веточку в клюве. Вырежьте и раскрасьте белым - голубь мира всегда белый. Приклейте на окно или открытку.</p><p>Слово ГО-ЛУБЬ - два слога. Голубь - символ чего? Мира!</p>',
  },
  {
    slug: 'golub2', season: 'may9', name: 'Голубь сидящий', word: 'ГОЛУБЬ',
    desc: 'Голубь сидит и смотрит: спокойный, домашний.',
    how: '<p>Этот голубь сидит и смотрит вокруг. Вырежьте и раскрасьте. Поставьте его рядом с гвоздикой - «мир и память» на одном листе.</p><p>Посчитайте лапки: две. Слово ГО-ЛУБЬ - ГО-ЛУБЬ.</p>',
  },
  {
    slug: 'golub3', season: 'may9', name: 'Голубь силуэт', word: 'ГОЛУБЬ',
    desc: 'Тёмный голубь-силуэт с белой веточкой.',
    how: '<p>Силуэт голубя режется одним контуром. Белая веточка и глаз просветят на тёмном фоне - «голубь в вечернем небе».</p><p>Приклейте тёмного голубя рядом с вечным огнём. Слово ГО-ЛУБЬ.</p>',
  },

  /* Вечный огонь */
  {
    slug: 'ogon', season: 'may9', name: 'Вечный огонь', word: 'ОГОНЬ',
    desc: 'Звезда с пламенем на постаменте: памятник Победы.',
    how: '<p>Вечный огонь: звезда на постаменте и пламя сверху. Вырежьте и раскрасьте звезду золотым, пламя - жёлто-оранжевым. Постамент - серым или тёмным.</p><p>Вечный огонь горит всегда - в память о героях. Слово О-ГОНЬ - два слога.</p>',
  },
  {
    slug: 'ogon2', season: 'may9', name: 'Огонь памяти', word: 'ОГОНЬ',
    desc: 'Пламя в чаше на подставке: огонь памяти.',
    how: '<p>Огонь памяти: пламя горит в чаше. Вырежьте и раскрасьте пламя жёлтым, чашу - золотым. Зажгите «огонёк» в игре - бумажный огонь не обжигает.</p><p>Пламя поднимается вверх: покажите пальчиком, куда. Слово О-ГОНЬ.</p>',
  },
  {
    slug: 'ogon3', season: 'may9', name: 'Вечный огонь силуэт', word: 'ОГОНЬ',
    desc: 'Тёмный вечный огонь: белое пламя внутри.',
    how: '<p>Силуэт вечного огня: тёмная звезда и постамент. Белое пламя внутри просветит на тёмном картоне - «огонь ночью».</p><p>Соберите памятник: тёмный огонь + гвоздика + голубь. Слово О-ГОНЬ - два слога.</p>',
  },

  /* Салют */
  {
    slug: 'salyut', season: 'may9', name: 'Салют', word: 'САЛЮТ',
    desc: 'Три звезды-вспышки и искры: праздничный салют.',
    how: '<p>Салют: три звезды-вспышки и искры-точки вокруг. Вырежьте и раскрасьте каждую звезду своим цветом - красный, жёлтый, синий. Лучи тонкие - режьте аккуратно.</p><p>Посчитайте звёзды: три, и точки: пять. Слово СА-ЛЮТ - два слога.</p>',
  },
  {
    slug: 'salyut2', season: 'may9', name: 'Салют над городом', word: 'САЛЮТ',
    desc: 'Салют над крышами домов с окошками.',
    how: '<p>Салют над городом: внизу дома с окошками, вверху - звёзды-вспышки. Вырежьте и раскрасьте окошки жёлтым - «вечером все смотрят салют».</p><p>Посчитайте дома: пять. Слово СА-ЛЮТ - СА-ЛЮТ.</p>',
  },
  {
    slug: 'salyut3', season: 'may9', name: 'Салют силуэт', word: 'САЛЮТ',
    desc: 'Тёмные звёзды-вспышки с белыми серединками.',
    how: '<p>Силуэт салюта: тёмные звёзды. Белые серединки просветят, если приклеить салют на тёмный картон - «салют ночью».</p><p>Приклейте тёмный салют над тёмной башней. Слово СА-ЛЮТ - два слога.</p>',
  },

  /* Пилотки */
  {
    slug: 'pilotka', season: 'may9', name: 'Пилотка', word: 'ПИЛОТКА',
    desc: 'Пилотка со звездой: армейская шапочка.',
    how: '<p>Пилотка: купол со складками и звезда спереди. Вырежьте и раскрасьте зелёным - полевая форма. Звезду - красным. Можно приклеить на ободок и «надеть».</p><p>Посчитайте складки: две. Слово ПИ-ЛОТ-КА - три слога.</p>',
  },
  {
    slug: 'pilotka2', season: 'may9', name: 'Пилотка с гвоздикой', word: 'ПИЛОТКА',
    desc: 'Пилотка с гвоздичкой: как у ветеранов на параде.',
    how: '<p>За пилоткой - гвоздичка: так ветераны носят цветы на параде. Вырежьте и раскрасьте. Подарите такую «пилотку с цветком» дедушке.</p><p>Гвоздичка маленькая: сколько у неё лепестков? Слово ПИ-ЛОТ-КА.</p>',
  },
  {
    slug: 'pilotka3', season: 'may9', name: 'Пилотка силуэт', word: 'ПИЛОТКА',
    desc: 'Тёмная пилотка-силуэт: белая звезда и складки.',
    how: '<p>Силуэт пилотки режется одним контуром. Белая звезда и складки просветят на тёмном фоне.</p><p>Приклейте тёмную пилотку рядом с медалью. Слово ПИ-ЛОТ-КА.</p>',
  },

  /* Медали */
  {
    slug: 'medal', season: 'may9', name: 'Медаль', word: 'МЕДАЛЬ',
    desc: 'Медаль с колодкой и звездой: бумажная награда.',
    how: '<p>Медаль: колодка сверху, круглая медаль и звезда внутри. Вырежьте и раскрасьте колодку в цвета георгиевской ленты - оранжевый и чёрный. Подарите папе или дедушке.</p><p>Посчитайте полоски на колодке: две. Слово МЕ-ДАЛЬ - два слога.</p>',
  },
  {
    slug: 'medal2', season: 'may9', name: 'Медаль с лавром', word: 'МЕДАЛЬ',
    desc: 'Медаль с лавровыми ветками по бокам.',
    how: '<p>Медаль с лавровыми ветками: лавр - знак победы ещё с древности. Вырежьте и раскрасьте листья зелёным. Такая медаль - «за добрые дела».</p><p>Посчитайте листики: четыре. Слово МЕ-ДАЛЬ.</p>',
  },
  {
    slug: 'medal3', season: 'may9', name: 'Медаль силуэт', word: 'МЕДАЛЬ',
    desc: 'Тёмная медаль-силуэт: белая звезда и полоски.',
    how: '<p>Силуэт медали режется одним контуром. Белая звезда и полоски колодки просветят на тёмном фоне.</p><p>Соберите награду: тёмная медаль + светлая гвоздика. Слово МЕ-ДАЛЬ - два слога.</p>',
  },

  /* Башня */
  {
    slug: 'bashnya', season: 'may9', name: 'Кремлёвская башня', word: 'БАШНЯ',
    desc: 'Башня с зубцами, куполом и звездой.',
    how: '<p>Кремлёвская башня: тело с зубцами, купол и звезда на шпиле. Вырежьте и раскрасьте тело красным - как настоящие стены Кремля, звезду - рубиновым.</p><p>Посчитайте зубцы: три. Слово БАШ-НЯ - два слога.</p>',
  },
  {
    slug: 'bashnya2', season: 'may9', name: 'Башня с часами', word: 'БАШНЯ',
    desc: 'Башня с часами: как Спасская на Красной площади.',
    how: '<p>У этой башни часы: круг со стрелками. Вырежьте и раскрасьте. Куранты бьют в Новый год - а 9 мая под ними идёт Парад Победы.</p><p>Сколько стрелок у часов? Две. Слово БАШ-НЯ.</p>',
  },
  {
    slug: 'bashnya3', season: 'may9', name: 'Башня силуэт', word: 'БАШНЯ',
    desc: 'Тёмная башня-силуэт: белая звезда и окошки.',
    how: '<p>Силуэт башни режется одним контуром. Белая звезда, окошки и арка просветят на тёмном фоне - «башня ночью».</p><p>Соберите Москву: тёмные башня и салют - праздник на картоне. Слово БАШ-НЯ.</p>',
  },

  /* ── День рождения ── */

  /* Воздушные шары */
  {
    slug: 'sharik', season: 'bday', name: 'Воздушный шар', word: 'ШАРИК',
    desc: 'Воздушный шар с ниткой: главный символ праздника.',
    how: '<p>Воздушный шар: овал, узелок и волнистая нитка. Вырежьте и раскрасьте в самый любимый цвет. Нитка - плавная волна, режьте не спеша.</p><p>Слово ША-РИК - два слога. Какой первый звук? Ш - как воздух выходит из шарика: ш-ш-ш.</p>',
  },
  {
    slug: 'sharik2', season: 'bday', name: 'Два шарика', word: 'ШАРИК',
    desc: 'Два шарика с нитками: один красный, другой синий.',
    how: '<p>Два шарика взлетели вместе: оба на нитках. Вырежьте и раскрасьте каждый в свой цвет. На праздник их нужно много - обведите шарик ещё раз сами!</p><p>Посчитайте шарики: два, нитки: две. Слово ША-РИК.</p>',
  },
  {
    slug: 'sharik3', season: 'bday', name: 'Шарик силуэт', word: 'ШАРИК',
    desc: 'Тёмный шарик-силуэт с белым бликом.',
    how: '<p>Силуэт шарика режется по овалу одним движением. Белый блик просветит, если приклеить шарик на тёмный картон - «шарик блестит».</p><p>Приклейте тёмный шарик рядом со светлым тортом. Слово ША-РИК.</p>',
  },

  /* Торты */
  {
    slug: 'tort', season: 'bday', name: 'Торт', word: 'ТОРТ',
    desc: 'Торт с глазурью, свечой и вишенками.',
    how: '<p>Торт: ярус с волнистой глазурью, свеча с огоньком и две вишенки. Вырежьте и раскрасьте: торт - розовым или жёлтым, свеча - красной. Задуйте свечу: ф-ф-ф!</p><p>Посчитайте вишенки: две. Слово ТОРТ - один слог, как БЛИН: Т-ОРТ.</p>',
  },
  {
    slug: 'tort2', season: 'bday', name: 'Торт двухъярусный', word: 'ТОРТ',
    desc: 'Большой торт в два яруса со свечой сверху.',
    how: '<p>Двухъярусный торт: большой и маленький ярус, свеча на макушке. Вырежьте и раскрасьте каждый ярус своим цветом - как настоящие торты на дне рождения.</p><p>Посчитайте ярусы: два. Слово ТОРТ - Т-ОРТ.</p>',
  },
  {
    slug: 'tort3', season: 'bday', name: 'Торт силуэт', word: 'ТОРТ',
    desc: 'Тёмный торт-силуэт: белая глазурь и огонёк.',
    how: '<p>Силуэт торта режется одним контуром. Белая глазурь и огонёк свечи просветят на тёмном картоне - «вечеринка при свечах».</p><p>Приклейте тёмный торт рядом со светлым шариком. Слово ТОРТ - один слог.</p>',
  },

  /* Гирлянды */
  {
    slug: 'girlyanda', season: 'bday', name: 'Гирлянда флажков', word: 'ФЛАЖОК',
    desc: 'Верёвка с пятью флажками: украшение для комнаты.',
    how: '<p>Гирлянда: верёвка-дуга и пять флажков-треугольников. Вырежьте и раскрасьте каждый флажок своим цветом. Повесьте гирлянду на настоящую верёвочку.</p><p>Посчитайте флажки: пять. Слово ФЛА-ЖОК - два слога. Какой первый звук? Ф.</p>',
  },
  {
    slug: 'girlyanda2', season: 'bday', name: 'Гирлянда с точками', word: 'ФЛАЖОК',
    desc: 'Прямоугольные флажки с точками-горошками.',
    how: '<p>Флажки-прямоугольники с точкой на каждом: раскрасьте точки в разные цвета. Прямые линии режутся легко - для первых ножниц.</p><p>Пять флажков и пять точек: поровну! Слово ФЛА-ЖОК.</p>',
  },
  {
    slug: 'girlyanda3', season: 'bday', name: 'Гирлянда силуэт', word: 'ФЛАЖОК',
    desc: 'Тёмные флажки на верёвке с белыми точками.',
    how: '<p>Силуэт гирлянды: тёмные флажки на верёвке. Белые точки просветят, если приклеить гирлянду на тёмный картон - «вечерний праздник».</p><p>Приклейте тёмную гирлянду над тёмным тортом. Слово ФЛА-ЖОК.</p>',
  },

  /* Колпаки */
  {
    slug: 'kolpak', season: 'bday', name: 'Праздничный колпак', word: 'КОЛПАК',
    desc: 'Колпак с помпоном и полосками: для именинника.',
    how: '<p>Праздничный колпак: конус с помпоном и двумя волнистыми полосками. Вырежьте и раскрасьте. Склейте по краю - и колпак можно надеть на игрушку!</p><p>Посчитайте полоски: две. Слово КОЛ-ПАК - два слога.</p>',
  },
  {
    slug: 'kolpak2', season: 'bday', name: 'Колпак в горошек', word: 'КОЛПАК',
    desc: 'Колпак с пятью горошинками.',
    how: '<p>Колпак в горошек: раскрасьте каждую точку своим цветом - как у клоуна. Горошек по конусу: точки уменьшаются к вершине.</p><p>Посчитайте горошинки: пять. Слово КОЛ-ПАК.</p>',
  },
  {
    slug: 'kolpak3', season: 'bday', name: 'Колпак силуэт', word: 'КОЛПАК',
    desc: 'Тёмный колпак-силуэт с белыми полосками.',
    how: '<p>Силуэт колпака режется одним контуром. Белые полоски и точка просветят на тёмном фоне - «колпак при свечах».</p><p>Приклейте тёмный колпак рядом с короной. Слово КОЛ-ПАК.</p>',
  },

  /* Мороженое */
  {
    slug: 'morozhenoe', season: 'bday', name: 'Мороженое', word: 'МОРОЖЕНОЕ',
    desc: 'Рожок с шариком мороженого и вишенкой.',
    how: '<p>Мороженое: рожок с клеточками, шарик сверху и вишенка. Вырежьте и раскрасьте шарик - белым или розовым, рожок - жёлто-коричневым. Вкусно и из бумаги!</p><p>Слово длинное: МО-РО-ЖЕ-НО-Е - пять слогов, прохлопайте все!</p>',
  },
  {
    slug: 'morozhenoe2', season: 'bday', name: 'Мороженое с вишенкой', word: 'МОРОЖЕНОЕ',
    desc: 'Два шарика мороженого в рожке.',
    how: '<p>Два шарика в одном рожке: какой сверху? Вырежьте и раскрасьте шарики в разные вкусы: белый - ванильный, розовый - клубничный.</p><p>Посчитайте шарики: два. Слово МО-РО-ЖЕ-НО-Е - пять слогов.</p>',
  },
  {
    slug: 'morozhenoe3', season: 'bday', name: 'Эскимо', word: 'МОРОЖЕНОЕ',
    desc: 'Эскимо на палочке с полоской и капельками.',
    how: '<p>Эскимо на палочке: прямоугольник со скруглённым низом, полоска и палочка. Режется по прямым линиям - для самых первых ножниц. Капельки - «тает!»</p><p>Слово МО-РО-ЖЕ-НО-Е - по-прежнему пять слогов.</p>',
  },

  /* Короны */
  {
    slug: 'korona', season: 'bday', name: 'Корона', word: 'КОРОНА',
    desc: 'Корона с тремя камнями: для именинницы.',
    how: '<p>Корона: три зубца-луча и три камешка. Вырежьте, раскрасьте золотым или жёлтым, камни - разноцветными. Склейте в кольцо - корона готова!</p><p>Посчитайте зубцы: три, и камни: три. Слово КО-РО-НА - три слога.</p>',
  },
  {
    slug: 'korona2', season: 'bday', name: 'Корона в горошек', word: 'КОРОНА',
    desc: 'Корона с камнями и горошком.',
    how: '<p>Нарядная корона: камни сверху и горошек по бокам. Раскрасьте всё по-разному - «самая красивая корона на празднике».</p><p>Посчитайте все точки вместе: восемь. Слово КО-РО-НА.</p>',
  },
  {
    slug: 'korona3', season: 'bday', name: 'Корона силуэт', word: 'КОРОНА',
    desc: 'Тёмная корона-силуэт с белыми камнями.',
    how: '<p>Силуэт короны режется одним контуром: три луча. Белые камни просветят на тёмном картоне - «корона блестит».</p><p>Приклейте тёмную корону рядом с тёмным шариком. Слово КО-РО-НА.</p>',
  },

  /* Конфетти */
  {
    slug: 'konfetti', season: 'bday', name: 'Конфетти', word: 'ПРАЗДНИК',
    desc: 'Разноцветное конфетти: квадратики, кружки и полоски.',
    how: '<p>Конфетти летит по всей странице: квадратики, кружочки и полоски. Вырежьте каждую фигурку и рассыпьте по столу - праздник начался!</p><p>Посчитайте квадратики: пять, кружки: четыре. Слово ПРАЗД-НИК - два слога.</p>',
  },
  {
    slug: 'konfetti2', season: 'bday', name: 'Серпантин', word: 'ПРАЗДНИК',
    desc: 'Три волнистые ленты-серпантины.',
    how: '<p>Серпантин: три волнистые ленты. Режьте плавно по волнам - лучшая тренировка поворотов ножниц. Раскрасьте каждую ленту своим цветом.</p><p>Посчитайте ленты: три. Слово ПРАЗД-НИК - два слога.</p>',
  },
  {
    slug: 'konfetti3', season: 'bday', name: 'Праздник', word: 'ПРАЗДНИК',
    desc: 'Серпантин с конфетти вместе: полный праздник.',
    how: '<p>Всё вместе: серпантин, квадратики и кружки. Вырежьте и рассыпьте на столе вместе с настоящим тортом. Самый весёлый лист коллекции!</p><p>Слово ПРАЗД-НИК - два слога. С днём рождения!</p>',
  },

  /* ── 1 сентября ── */

  /* Портфели */
  {
    slug: 'portfel', season: 'sept', name: 'Портфель', word: 'ПОРТФЕЛЬ',
    desc: 'Школьный портфель с ручкой и застёжкой.',
    how: '<p>Портфель: прямоугольник с ручкой-дугой и застёжкой. Вырежьте и раскрасьте коричневым или синим - как у настоящего первоклассника. Прямые линии - легко!</p><p>Слово длинное: ПОРТ-ФЕЛЬ - два слога, зато сразу слышится твёрдое П. Какой первый звук? П.</p>',
  },
  {
    slug: 'portfel2', season: 'sept', name: 'Портфель с букетом', word: 'ПОРТФЕЛЬ',
    desc: 'Портфель, из которого торчит букет цветов.',
    how: '<p>Первое сентября: из портфеля выглядывает букет - три цветочка на стебельках. Вырежьте и раскрасьте цветы красным и жёлтым. Так школьники дарят учителю.</p><p>Посчитайте цветочки: три. Слово ПОРТ-ФЕЛЬ.</p>',
  },
  {
    slug: 'portfel3', season: 'sept', name: 'Портфель силуэт', word: 'ПОРТФЕЛЬ',
    desc: 'Тёмный портфель-силуэт с белой застёжкой.',
    how: '<p>Силуэт портфеля режется одним контуром. Белая застёжка и точечки просветят на тёмном картоне - «портфель в рюкзаке ночи».</p><p>Приклейте тёмный портфель рядом со светлым букетом. Слово ПОРТ-ФЕЛЬ.</p>',
  },

  /* Карандаши */
  {
    slug: 'karandash', season: 'sept', name: 'Карандаш', word: 'КАРАНДАШ',
    desc: 'Карандаш с грифелем: главный инструмент первоклассника.',
    how: '<p>Карандаш: шестигранное тело, заточка и грифель. Вырежьте и раскрасьте тело жёлтым, грифель - тёмным. Такой карандаш можно «точить» в игре.</p><p>Слово КА-РАН-ДАШ - три слога. Шуршит на бумаге: ш-ш-ш.</p>',
  },
  {
    slug: 'karandash2', season: 'sept', name: 'Карандаш наискось', word: 'КАРАНДАШ',
    desc: 'Карандаш наклонён и рисует: как будто пишет.',
    how: '<p>Карандаш наклонился - он пишет! Вырежьте и приложите к бумаге: «пишет» ли он? Раскрасьте в любимый цвет.</p><p>Карандаш летит по диагонали: покажите пальчиком, откуда и куда. Слово КА-РАН-ДАШ.</p>',
  },
  {
    slug: 'karandash3', season: 'sept', name: 'Карандаш силуэт', word: 'КАРАНДАШ',
    desc: 'Тёмный карандаш-силуэт с белыми гранями.',
    how: '<p>Силуэт карандаша: тёмное тело с остриём. Белые грани просветят на тёмном фоне - «карандаш в пенале».</p><p>Приклейте тёмный карандаш рядом с портфелем-силуэтом. Слово КА-РАН-ДАШ.</p>',
  },

  /* Линейки */
  {
    slug: 'lineika', season: 'sept', name: 'Линейка', word: 'ЛИНЕЙКА',
    desc: 'Линейка с делениями: чертим прямые линии.',
    how: '<p>Линейка: полоска с делениями-рисками. Вырежьте и раскрасьте. Приложите настоящую линейку - сравните деления: они тоже идут по порядку!</p><p>Посчитайте риски: семь. Слово ЛИ-НЕЙ-КА - три слога.</p>',
  },
  {
    slug: 'lineika2', season: 'sept', name: 'Линейка-треугольник', word: 'ЛИНЕЙКА',
    desc: 'Треугольная линейка с делениями по стороне.',
    how: '<p>Линейка-треугольник: чертит углы! Вырежьте и проверьте: у треугольника три угла. Деления идут по длинной стороне.</p><p>Три угла, четыре риски: посчитайте всё вместе - семь. Слово ЛИ-НЕЙ-КА.</p>',
  },
  {
    slug: 'lineika3', season: 'sept', name: 'Линейка силуэт', word: 'ЛИНЕЙКА',
    desc: 'Тёмная линейка-силуэт с белыми делениями.',
    how: '<p>Силуэт линейки: тёмная полоска. Белые риски просветят на тёмном фоне - «линейка в тёмном пенале».</p><p>Приклейте тёмную линейку рядом с карандашом-силуэтом. Слово ЛИ-НЕЙ-КА.</p>',
  },

  /* Пеналы */
  {
    slug: 'penal', season: 'sept', name: 'Пенал', word: 'ПЕНАЛ',
    desc: 'Пенал с молнией: дом для карандашей.',
    how: '<p>Пенал: мягкий прямоугольник с молнией-полосой. Вырежьте и раскрасьте в любимый цвет. Пенал «открывается»: проведите пальчиком по молнии - з-з-зип!</p><p>Слово ПЕ-НАЛ - два слога. В пенале живут карандаши.</p>',
  },
  {
    slug: 'penal2', season: 'sept', name: 'Пенал открытый', word: 'ПЕНАЛ',
    desc: 'Открытый пенал: три карандаша уже внутри.',
    how: '<p>Пенал открыт: три карандаша торчат вверх. Вырежьте и раскрасьте каждый карандаш своим цветом - красный, синий, зелёный.</p><p>Посчитайте карандаши: три. Слово ПЕ-НАЛ.</p>',
  },
  {
    slug: 'penal3', season: 'sept', name: 'Пенал силуэт', word: 'ПЕНАЛ',
    desc: 'Тёмный пенал-силуэт с белой молнией.',
    how: '<p>Силуэт пенала режется одним контуром. Белая молния и точечки просветят на тёмном фоне.</p><p>Соберите школьный набор: тёмные пенал, портфель и карандаш. Слово ПЕ-НАЛ.</p>',
  },

  /* Книги */
  {
    slug: 'kniga', season: 'sept', name: 'Открытая книга', word: 'КНИГА',
    desc: 'Раскрытая книга с строчками текста.',
    how: '<p>Открытая книга: два листа со строчками. Вырежьте и раскрасьте обложку. Книга «читает»: проведите пальчиком по строчкам слева направо.</p><p>Слово КНИ-ГА - два слога. В книге живут сказки и буквы.</p>',
  },
  {
    slug: 'kniga2', season: 'sept', name: 'Книга с закладкой', word: 'КНИГА',
    desc: 'Закрытая книга с лентой-закладкой.',
    how: '<p>Книга с закладкой: ленточка выглядывает снизу - «читаю здесь». Вырежьте и раскрасьте обложку в любимый цвет. Закладка помнит, где остановились.</p><p>Слово КНИ-ГА - два слога. Какую книгу читаете перед сном?</p>',
  },
  {
    slug: 'kniga3', season: 'sept', name: 'Книга силуэт', word: 'КНИГА',
    desc: 'Тёмная книга-силуэт с белой закладкой.',
    how: '<p>Силуэт книги режется одним контуром. Белая закладка и точки просветят на тёмном фоне - «чтение на ночь».</p><p>Приклейте тёмную книгу рядом с совой-силуэтом. Слово КНИ-ГА.</p>',
  },

  /* Будильники */
  {
    slug: 'budilnik', season: 'sept', name: 'Будильник', word: 'БУДИЛЬНИК',
    desc: 'Будильник с колокольчиками: пора в школу!',
    how: '<p>Будильник: круглые часы с двумя колокольчиками сверху и ножками. Вырежьте и раскрасьте. «Заведите» его на 8 утра - стрелки показывают время!</p><p>Посчитайте стрелки: две. Слово БУ-ДИЛЬ-НИК - три слога.</p>',
  },
  {
    slug: 'budilnik2', season: 'sept', name: 'Будильник звонит', word: 'БУДИЛЬНИК',
    desc: 'Будильник со звоном: линии-«дзынь» вокруг.',
    how: '<p>Будильник звонит: з-з-зинь! Вокруг колокольчиков - волны звука. Вырежьте и «прозвените»: ДЗЫНЬ-ДЗЫНЬ. Пора вставать!</p><p>Волны звука - плавные дуги: обведите пальчиком. Слово БУ-ДИЛЬ-НИК.</p>',
  },
  {
    slug: 'budilnik3', season: 'sept', name: 'Будильник силуэт', word: 'БУДИЛЬНИК',
    desc: 'Тёмный будильник-силуэт с белыми стрелками.',
    how: '<p>Силуэт будильника режется одним контуром. Белые стрелки просветят на тёмном фоне - «раннее утро».</p><p>Приклейте тёмный будильник рядом с совой. Слово БУ-ДИЛЬ-НИК.</p>',
  },

  /* Совы */
  {
    slug: 'sova', season: 'sept', name: 'Сова', word: 'СОВА',
    desc: 'Умная сова с большими глазами: символ знаний.',
    how: '<p>Сова: пузатое тельце, большие глаза-блюдца, клювик и кисточки на голове. Вырежьте и раскрасьте коричневым. Сова - самая умная птица, она всё знает!</p><p>Посчитайте глаза: два. Слово СО-ВА - два слога. Какой первый звук? С.</p>',
  },
  {
    slug: 'sova2', season: 'sept', name: 'Сова в шапочке', word: 'СОВА',
    desc: 'Сова в академической шапочке выпускника.',
    how: '<p>Сова закончила школу: на голове - академическая шапочка с кисточкой. Вырежьте и раскрасьте шапочку чёрным, кисточку - жёлтым. Теперь сова - профессор!</p><p>Шапочка четырёхугольная: посчитайте стороны. Слово СО-ВА.</p>',
  },
  {
    slug: 'sova3', season: 'sept', name: 'Сова силуэт', word: 'СОВА',
    desc: 'Тёмная сова-силуэт с белыми глазами и пёрышками.',
    how: '<p>Силуэт совы режется одним контуром. Белые глаза и пёрышки на животе просветят на тёмном фоне - «сова ночью».</p><p>Приклейте тёмную сову рядом с книгой-силуэтом - умная пара! Слово СО-ВА.</p>',
  },

  /* ── Осень ── */

  /* Листья */
  {
    slug: 'list', season: 'autumn', name: 'Лист клёна', word: 'ЛИСТ',
    desc: 'Кленовый лист с прожилками и хвостиком.',
    how: '<p>Клёновый лист: пять зубцов-лопастей и прожилки от центра. Вырежьте и раскрасьте жёлтым, оранжевым или красным. Соберите осенний букет из нескольких листов.</p><p>Посчитайте зубцы: пять. Слово ЛИСТ - один слог: ЛИСТ.</p>',
  },
  {
    slug: 'list2', season: 'autumn', name: 'Лист в круге', word: 'ЛИСТ',
    desc: 'Тёмный круг с белым листом внутри: вырезалка с формой.',
    how: '<p>Круг режется одним движением - самая простая фигура. Белый лист внутри просветит, если приклеить круг на окно - «осень на стекле».</p><p>Сколько зубцов у листа в круге? Пять. А у круга углов? Ни одного.</p>',
  },
  {
    slug: 'list3', season: 'autumn', name: 'Листопад', word: 'ЛИСТ',
    desc: 'Три листика кружатся в листопаде.',
    how: '<p>Листопад: три листика летят вниз, а ветер гонит волны. Вырежьте и раскрасьте каждый лист своим цветом. Подбросьте настоящие листья - как на картинке!</p><p>Посчитайте листики: три. Слово ЛИСТ - ЛИСТ.</p>',
  },

  /* Грибы */
  {
    slug: 'grib', season: 'autumn', name: 'Гриб', word: 'ГРИБ',
    desc: 'Боровик с круглой шляпкой и травинками.',
    how: '<p>Боровик: круглая шляпка, толстая ножка и травинки вокруг. Вырежьте и раскрасьте шляпку коричневым, ножку - светлым. Гриб растёт в лесу - расскажите, где видели.</p><p>Слово ГРИБ - один слог: ГРИБ. Какой первый звук? Г.</p>',
  },
  {
    slug: 'grib2', season: 'autumn', name: 'Мухомор', word: 'ГРИБ',
    desc: 'Мухомор с пятью точками на шляпке.',
    how: '<p>Мухомор - самый красивый и самый несъедобный: точки на шляпке - предупреждение. Вырежьте и раскрасьте шляпку красным, точки - белыми кружками.</p><p>Посчитайте точки: пять. Мухомор трогать нельзя! Слово ГРИБ - ГРИБ.</p>',
  },
  {
    slug: 'grib3', season: 'autumn', name: 'Гриб силуэт', word: 'ГРИБ',
    desc: 'Тёмный мухомор-силуэт с белыми точками.',
    how: '<p>Силуэт гриба режется одним контуром. Белые точки на шляпке просветят на тёмном картоне - «гриб в тёмном лесу».</p><p>Приклейте тёмный гриб рядом со светлым листом. Слово ГРИБ - один слог.</p>',
  },

  /* Жёлуди */
  {
    slug: 'zholyd', season: 'autumn', name: 'Жёлудь', word: 'ЖЁЛУДЬ',
    desc: 'Жёлудь в шляпке с хвостиком: угощение для белочки.',
    how: '<p>Жёлудь: шляпка-беретик, округлое тело и хвостик сверху. Вырежьте и раскрасьте шляпку коричневым, тело - светло-жёлтым. Белочки обожают жёлуди!</p><p>Слово ЖЁ-ЛУДЬ - два слога. Какой первый звук? Ж.</p>',
  },
  {
    slug: 'zholyd2', season: 'autumn', name: 'Два жёлудя', word: 'ЖЁЛУДЬ',
    desc: 'Два жёлудя: большой и маленький.',
    how: '<p>Два жёлудя упали с ветки: большой и маленький. Вырежьте и расставьте пару - белочка собирает запасы на зиму. Поставьте рядом вырезанного ёжика!</p><p>Посчитайте жёлуди: два. Слово ЖЁ-ЛУДЬ.</p>',
  },
  {
    slug: 'zholyd3', season: 'autumn', name: 'Жёлудь силуэт', word: 'ЖЁЛУДЬ',
    desc: 'Тёмный жёлудь-силуэт с белыми точками на шляпке.',
    how: '<p>Силуэт жёлудя режется одним контуром. Белые точки на шляпке просветят на тёмном фоне.</p><p>Приклейте тёмный жёлудь рядом с тёмным ежиком. Слово ЖЁ-ЛУДЬ.</p>',
  },

  /* Ёжики */
  {
    slug: 'ezhik', season: 'autumn', name: 'Ёжик', word: 'ЁЖИК',
    desc: 'Ёжик с иголками-зигзагом: осенняя классика.',
    how: '<p>Ёжик: спинка с иголками-зигзагом и мягкое брюшко. Вырежьте и раскрасьте иголки тёмными, брюшко - бежевым. Зигзаг режется «лесенкой» - короткими шагами.</p><p>Слово Ё-ЖИК - два слога. Какой первый звук? Йо - как в слове «ёлка».</p>',
  },
  {
    slug: 'ezhik2', season: 'autumn', name: 'Ёжик с яблоком', word: 'ЁЖИК',
    desc: 'Ёжик несёт яблоко на иголках.',
    how: '<p>Ёжик поймал яблоко на иголки - несёт домой! Вырежьте и раскрасьте яблоко красным, листик - зелёным. Ёжик всё лето готовится к зиме.</p><p>Яблоко круглое: режьте по кругу. Слово Ё-ЖИК.</p>',
  },
  {
    slug: 'ezhik3', season: 'autumn', name: 'Ёжик силуэт', word: 'ЁЖИК',
    desc: 'Тёмный ёжик-силуэт с белым носиком и глазом.',
    how: '<p>Силуэт ёжика режется одним контуром: зигзаг и брюшко. Белые глаз и нос просветят на тёмном картоне - «ёжик ночью».</p><p>Приклейте тёмного ёжика рядом с тёмным грибом. Слово Ё-ЖИК.</p>',
  },

  /* Рябина */
  {
    slug: 'ryabina', season: 'autumn', name: 'Рябина', word: 'РЯБИНА',
    desc: 'Гроздь рябины с листьями: красные бусины осени.',
    how: '<p>Рябина: веточка, два листика и гроздь красных ягод. Вырежьте и раскрасьте ягоды красным - «бусины» на нитке. Птицы зимой едят рябину!</p><p>Посчитайте ягоды: шесть. Слово РЯ-БИ-НА - три слога.</p>',
  },
  {
    slug: 'ryabina2', season: 'autumn', name: 'Рябина с листьями', word: 'РЯБИНА',
    desc: 'Рябина с тремя листиками и полной гроздью.',
    how: '<p>Рябина нарядилась: три листика и гроздь. Вырежьте и раскрасьте листья жёлтым - осень золотит всё вокруг. Гроздь висит тяжёлая - урожай!</p><p>Три листика и шесть ягод: посчитайте всё вместе - девять. Слово РЯ-БИ-НА.</p>',
  },
  {
    slug: 'ryabina3', season: 'autumn', name: 'Рябина силуэт', word: 'РЯБИНА',
    desc: 'Тёмная рябина-силуэт с белыми искрами на ягодах.',
    how: '<p>Силуэт рябины: тёмные листья и ягоды. Белые точки на ягодах просветят на тёмном картоне - «рябина в сумерках».</p><p>Приклейте тёмную рябину рядом с листом в круге. Слово РЯ-БИ-НА.</p>',
  },

  /* Тыквы */
  {
    slug: 'tykva', season: 'autumn', name: 'Тыква', word: 'ТЫКВА',
    desc: 'Тыква с дольками и хвостиком: королева осени.',
    how: '<p>Тыква: пузатое тело с дольками и хвостик сверху. Вырежьте и раскрасьте ярко-оранжевым. Из тыквы варят кашу и делают поделки на осенний праздник.</p><p>Посчитайте дольки: две видны, а сколько всего? Спросите у настоящей тыквы. Слово ТЫК-ВА - два слога.</p>',
  },
  {
    slug: 'tykva2', season: 'autumn', name: 'Тыква улыбается', word: 'ТЫКВА',
    desc: 'Тыква с глазками-треугольниками и улыбкой.',
    how: '<p>Тыква улыбается: глазки-треугольники и широкая улыбка. Вырежьте и раскрасьте оранжевым, улыбку - тёмным. Получится фонарик из сказки!</p><p>Глаза - треугольники: три стороны. Слово ТЫК-ВА.</p>',
  },
  {
    slug: 'tykva3', season: 'autumn', name: 'Тыква силуэт', word: 'ТЫКВА',
    desc: 'Тёмная тыква-силуэт с белой улыбкой и дольками.',
    how: '<p>Силуэт тыквы режется одним контуром. Белые дольки и улыбка просветят на тёмном картоне - «тыква-фонарь ночью».</p><p>Приклейте тёмную тыкву рядом с тучкой. Слово ТЫК-ВА - два слога.</p>',
  },

  /* Тучки */
  {
    slug: 'tuchka', season: 'autumn', name: 'Тучка с дождём', word: 'ДОЖДЬ',
    desc: 'Тучка и три капли дождя: осенняя погода.',
    how: '<p>Тучка приплыла и полила дождём: три капли-слезинки. Вырежьте и раскрасьте тучку серо-голубой, капли - синими. Капли режьте по капельке - «кап-кап»!</p><p>Посчитайте капли: три. Слово ДОЖДЬ - один слог: ДОЖДЬ.</p>',
  },
  {
    slug: 'tuchka2', season: 'autumn', name: 'Тучка и зонт', word: 'ДОЖДЬ',
    desc: 'Тучка поливает, а зонт укрывается.',
    how: '<p>Тучка поливает, а внизу зонт - кто-то спрятался от дождя! Вырежьте и раскрасьте зонт красным - яркий в серый день. Кто под зонтом? Придумайте вместе.</p><p>У зонта купол и ручка: покажите обе части. Слово ДОЖДЬ - ДОЖДЬ.</p>',
  },
  {
    slug: 'tuchka3', season: 'autumn', name: 'Тучка силуэт', word: 'ДОЖДЬ',
    desc: 'Тёмная тучка с дождём: капли падают вниз.',
    how: '<p>Силуэт тучки с дождём: тёмная туча и тёмные капли. Белые точки в туче просветят на тёмном картоне - «дождливый вечер».</p><p>Приклейте тёмную тучку рядом со светлым листом. Слово ДОЖДЬ - один слог.</p>',
  },

  /* ── Животные ── */

  /* Кошки */
  {
    slug: 'koshka', season: 'animals', name: 'Кошка', word: 'КОШКА',
    desc: 'Сидящая кошка с усами и хвостом-завитком: обведите и раскрасьте.',
    how: '<p>Вырежьте кошку по контуру: ушки - треугольники, режутся двумя прямыми линиями. Раскрасьте кошку рыжей или серой, усы подрисуйте тонким карандашом.</p><p>Прохлопайте слово: КОШ-КА - два слога. Посчитайте усы: три слева и две справа - пять!</p>',
  },
  {
    slug: 'koshka2', season: 'animals', name: 'Кошка с клубком', word: 'КОШКА',
    desc: 'Кошка играет с клубком ниток: посчитайте петельки на клубке.',
    how: '<p>Клубок режется по кругу - хорошая тренировка плавных поворотов. Ниточка ведёт от клубка к лапке: не разрежьте её!</p><p>Посчитайте петельки на клубке: три. Слово то же: КОШ-КА.</p>',
  },
  {
    slug: 'koshka3', season: 'animals', name: 'Кошка силуэт', word: 'КОШКА',
    desc: 'Тёмная кошка-силуэт: глазки, нос и грудка - белые дырочки.',
    how: '<p>Силуэт режется одним контуром - самая быстрая кошка. Белые глазки, нос и грудка просветят, если наклеить силуэт на тёмный картон.</p><p>Сделайте кошке компанию: тёмный мишка или мышка-силуэт из этого же раздела - «ночной зоопарк» готов.</p>',
  },

  /* Собаки */
  {
    slug: 'sobaka', season: 'animals', name: 'Собака', word: 'СОБАКА',
    desc: 'Собака с висячими ушами: вырежьте и нарисуйте ей ошейник.',
    how: '<p>Уши у собаки висячие - режьте плавной дугой вниз, как капельку. После вырезания нарисуйте собаке ошейник и будку рядом.</p><p>Собака - друг: спросите, как собака разговаривает (Гав!), и прохлопайте слово: СО-БА-КА - три слога.</p>',
  },
  {
    slug: 'sobaka2', season: 'animals', name: 'Собака с косточкой', word: 'СОБАКА',
    desc: 'Собака с косточкой: посчитайте бугорки на косточке.',
    how: '<p>Косточка лежит рядом с лапой: режьте по прямой и вокруг круглых бугорков на концах. Посчитайте бугорки: четыре - по два с каждой стороны.</p><p>Слово СО-БА-КА - три слога, а КОС-ТОЧ-КА - тоже три. Прохлопайте оба.</p>',
  },
  {
    slug: 'sobaka3', season: 'animals', name: 'Собака силуэт', word: 'СОБАКА',
    desc: 'Тёмная собака-силуэт: глазки, нос и грудка - белые.',
    how: '<p>Силуэт собаки режется по внешнему краю одним движением. Белые глазки, нос и грудка светятся на тёмном фоне.</p><p>Поставьте силуэтную собаку рядом с кошкой-силуэтом - «дружные звери» на тёмном картоне.</p>',
  },

  /* Зайцы */
  {
    slug: 'zayats', season: 'animals', name: 'Заяц', word: 'ЗАЯЦ',
    desc: 'Заяц с длинными ушами: ушки можно раскрасить в полоску.',
    how: '<p>Уши у зайца длинные: режьте медленно, поворачивая лист, а не ножницы. Раскрасьте зайца белым или серым - как зимой в лесу.</p><p>Посчитайте уши: два, а лап - четыре. Прохлопайте: ЗА-ЯЦ - два слога, звук З в начале - звонкий.</p>',
  },
  {
    slug: 'zayats2', season: 'animals', name: 'Заяц с морковкой', word: 'ЗАЯЦ',
    desc: 'Заяц с морковкой: морковку раскрасьте оранжевым.',
    how: '<p>Морковка - треугольник с хвостиками ботвы: режется по трём прямым, удобно для первых ножниц. Раскрасьте оранжевым, ботву - зелёным.</p><p>Заяц любит морковку: спросите, что ещё он ест - капусту, яблоко. Слово МОР-КОВ-КА - три слога.</p>',
  },
  {
    slug: 'zayats3', season: 'animals', name: 'Заяц силуэт', word: 'ЗАЯЦ',
    desc: 'Тёмный заяц-силуэт: глазки и носик - белые дырочки.',
    how: '<p>Силуэт зайца с ушами торчком: уши узкие - режьте их короткими шажками. Глазки и носик просветят на тёмном фоне.</p><p>Сравните: контурный заяц и силуэт - один и тот же заяц, а выглядит по-разному. Слово одно: ЗА-ЯЦ.</p>',
  },

  /* Лошадки */
  {
    slug: 'loshadka', season: 'animals', name: 'Лошадка', word: 'ЛОШАДКА',
    desc: 'Лошадка с гривой и хвостом: расчешите гриву карандашом.',
    how: '<p>Лошадка стоит на четырёх ногах: ноги - прямые линии, грива и хвост - волнистые. Раскрасьте гриву в яблоках-кружочках.</p><p>Посчитайте ноги: четыре. Лошадка цокает: ЦОК-ЦОК! Слово ЛО-ШАД-КА - три слога.</p>',
  },
  {
    slug: 'loshadka2', season: 'animals', name: 'Лошадка-качалка', word: 'ЛОШАДКА',
    desc: 'Лошадка-качалка с седлом: покатайте игрушки на ней.',
    how: '<p>Это лошадка-качалка: она стоит на дуге-полозе и катается взад-вперёд. Дугу режьте плавно, одним поворотом. Седло раскрасьте красным.</p><p>Посадите на лошадку маленькую игрушку - покатайте! Слово ЛО-ШАД-КА - три слога.</p>',
  },
  {
    slug: 'loshadka3', season: 'animals', name: 'Лошадка силуэт', word: 'ЛОШАДКА',
    desc: 'Тёмная лошадка-силуэт: глазик и седло - белые.',
    how: '<p>Силуэт лошадки с белым седлом: режется по внешнему контуру, седло просветит белым пятном.</p><p>Кто скачет быстрее - лошадка или заяц? Устройте скачки из вырезанных фигур. Слово ЛО-ШАД-КА.</p>',
  },

  /* Рыбки */
  {
    slug: 'rybka', season: 'animals', name: 'Рыбка', word: 'РЫБКА',
    desc: 'Рыбка с чешуёй и пузырьками: хвост режется по прямым.',
    how: '<p>Рыбка плывёт влево: хвост с двумя остриями режется по прямым, чешуйки-дуги - полукругами. Пузырьки - маленькие круги для первых ножниц.</p><p>Посчитайте чешуйки: три, и пузырька: три - поровну. Слово РЫБ-КА - два слога, звук Р - рычащий.</p>',
  },
  {
    slug: 'rybka2', season: 'animals', name: 'Рыбка в аквариуме', word: 'РЫБКА',
    desc: 'Рыбка в круглом аквариуме: с водорослями и песком.',
    how: '<p>Аквариум - большой круг: режьте плавно, не отрывая ножниц. Внутри - песок, водоросли и сама рыбка: всё можно раскрасить.</p><p>Сколько живёт в аквариуме? Одна рыбка и две водоросли. Слово АК-ВА-РИ-УМ - четыре слога.</p>',
  },
  {
    slug: 'rybka3', season: 'animals', name: 'Рыбка силуэт', word: 'РЫБКА',
    desc: 'Тёмная рыбка-силуэт: глазик и чешуйки - белые.',
    how: '<p>Силуэт рыбки режется одним контуром - быстро. Белый глазик и чешуйки-точки просветят, если наклеить рыбку на синюю «воду».</p><p>Сделайте море: тёмный картон или синяя бумага, а рыбки-силуэты плывут косяком - три штуки с разных листов.</p>',
  },

  /* Медведи */
  {
    slug: 'medved', season: 'animals', name: 'Мишка', word: 'МЕДВЕДЬ',
    desc: 'Мишка с круглыми ушами: обведите и раскрасьте коричневым.',
    how: '<p>Мишка собран из кругов: голова, уши и пузико. Круги - отличная тренировка для первых ножниц. Раскрасьте коричневым.</p><p>Мишка топает: ТОП-ТОП! Посчитайте уши: два, лапы: четыре. Слово МЕД-ВЕДЬ - два слога.</p>',
  },
  {
    slug: 'medved2', season: 'animals', name: 'Мишка с бочонком', word: 'МЕДВЕДЬ',
    desc: 'Мишка с бочонком мёда: полоски на бочонке - для раскраски.',
    how: '<p>Бочонок с мёдом стоит рядом: полоски на нём - прямые линии для раскраски. Любимое лакомство мишки - расскажите сказку про мёд.</p><p>Посчитайте полоски на бочонке: две. Слово МЁД - один слог, а МЕД-ВЕДЬ - два!</p>',
  },
  {
    slug: 'medved3', season: 'animals', name: 'Мишка силуэт', word: 'МЕДВЕДЬ',
    desc: 'Тёмный мишка-силуэт: глазки и мордочка - белые.',
    how: '<p>Силуэт мишки с белой мордочкой: режьте по внешнему краю, ушки - аккуратные полукруги.</p><p>Мишка засыпает на зиму: приклейте силуэт на тёмный картон - «берлога» готова. Слово МЕД-ВЕДЬ.</p>',
  },

  /* Мышки */
  {
    slug: 'myshka', season: 'animals', name: 'Мышка', word: 'МЫШКА',
    desc: 'Мышка с круглыми ушками и длинным хвостом: быстро режется.',
    how: '<p>Мышка - самая маленькая фигура раздела: круглая головка, ушки и длинный хвост-волна. Хвост режьте плавной дугой.</p><p>Мышка пищит: ПИ-ПИ-ПИ - тонким голоском! Слово МЫШ-КА - два слога, звук М - губной.</p>',
  },
  {
    slug: 'myshka2', season: 'animals', name: 'Мышка с сыром', word: 'МЫШКА',
    desc: 'Мышка с сыром: посчитайте дырочки в сыре.',
    how: '<p>Сыр - треугольная горка с дырочками: режется по трём прямым. Дырочки посчитайте прямо на трафарете: три.</p><p>Мышка любит сыр: спросите, что любит кошка - молоко! Слово СЫР - один слог, как ШАР из новогодних трафаретов.</p>',
  },
  {
    slug: 'myshka3', season: 'animals', name: 'Мышка силуэт', word: 'МЫШКА',
    desc: 'Тёмная мышка-силуэт: глазки, ушки и носик - белые.',
    how: '<p>Силуэт мышки с белыми ушками: ушки-кружочки просветят, хвост - белая волна на тёмном фоне.</p><p>Кто боится мышку, а мышка боится кошку? Играйте в «цепочку»: мышка - сыр - кошка. Слово МЫШ-КА.</p>',
  },
];

/* Группы для статьи и хаба: тот же список, разбитый по смыслу и по сезону
   (season: 'ng' - Новый год, 'feb' - 23 февраля). */
export const STENCIL_GROUPS = [
  { id: 'snezhinki', title: 'Снежинки', season: 'ng', slugs: ['snezhinka', 'snezhinka2', 'snezhinka3', 'snezhinka4'] },
  { id: 'snegoviki', title: 'Снеговики', season: 'ng', slugs: ['snegovik', 'snegovik2', 'snegovik3', 'snegovik4'] },
  { id: 'oleni', title: 'Олени', season: 'ng', slugs: ['olen', 'olentel', 'olen2', 'olen3'] },
  { id: 'elochki', title: 'Ёлочки', season: 'ng', slugs: ['elka', 'elka2', 'elka3', 'elka4'] },
  { id: 'varezhki', title: 'Варежки', season: 'ng', slugs: ['varezhka', 'varezhka2', 'varezhka3', 'varezhka4'] },
  { id: 'zvezdy', title: 'Звёзды', season: 'ng', slugs: ['zvezda', 'zvezda6', 'zvezdaiskra'] },
  { id: 'shary', title: 'Шары', season: 'ng', slugs: ['shar', 'shar2', 'shar3'] },
  { id: 'kolokols', title: 'Колокольчики', season: 'ng', slugs: ['kolokolchik', 'kolokolchik2', 'bubenets'] },
  { id: 'flagi', title: 'Флаги', season: 'feb', slugs: ['flag', 'flag2', 'flag3'] },
  { id: 'zvezdy-fev', title: 'Звёзды', season: 'feb', slugs: ['zvezdared', 'zvezdakrug', 'zvezdaorden'] },
  { id: 'lenty', title: 'Ленточки', season: 'feb', slugs: ['lenta', 'lenta2', 'lenta3'] },
  { id: 'samolety', title: 'Самолёты', season: 'feb', slugs: ['samolet', 'samolet2', 'samolet3'] },
  { id: 'soldatiki', title: 'Солдатики', season: 'feb', slugs: ['soldatik', 'soldatik2', 'soldatik3'] },
  { id: 'tanki', title: 'Танки', season: 'feb', slugs: ['tank', 'tank2', 'tank3'] },
  { id: 'korabli', title: 'Кораблики', season: 'feb', slugs: ['korablik', 'korablik2', 'korablik3'] },
  { id: 'romashki', title: 'Ромашки', season: 'mart', slugs: ['romashka', 'romashka2', 'romashka3'] },
  { id: 'tyulpany', title: 'Тюльпаны', season: 'mart', slugs: ['tyulpan', 'tyulpan2', 'tyulpan3'] },
  { id: 'mimozy', title: 'Мимоза', season: 'mart', slugs: ['mimosa', 'mimosa2', 'mimosa3'] },
  { id: 'serdtsa', title: 'Сердца', season: 'mart', slugs: ['serdce', 'serdce2', 'serdce3'] },
  { id: 'babochki', title: 'Бабочки', season: 'mart', slugs: ['babochka', 'babochka2', 'babochka3'] },
  { id: 'chashki', title: 'Чашки', season: 'mart', slugs: ['chashka', 'chashka2', 'chashka3'] },
  { id: 'podarki', title: 'Подарки', season: 'mart', slugs: ['podarok', 'podarok2', 'podarok3'] },
  { id: 'bliny', title: 'Блины', season: 'masl', slugs: ['blin', 'blin2', 'blin3'] },
  { id: 'solntsa', title: 'Солнце', season: 'masl', slugs: ['solnce', 'solnce2', 'solnce3'] },
  { id: 'chuchela', title: 'Чучело', season: 'masl', slugs: ['chuchelo', 'chuchelo2', 'chuchelo3'] },
  { id: 'samovary', title: 'Самовары', season: 'masl', slugs: ['samovar', 'samovar2', 'samovar3'] },
  { id: 'platki', title: 'Платки', season: 'masl', slugs: ['platok', 'platok2', 'platok3'] },
  { id: 'baranki', title: 'Баранки', season: 'masl', slugs: ['baranka', 'baranka2', 'baranka3'] },
  { id: 'balalajki', title: 'Балалайки', season: 'masl', slugs: ['balalayka', 'balalayka2', 'balalayka3'] },
  { id: 'rakety', title: 'Ракеты', season: 'kosm', slugs: ['raketa', 'raketa2', 'raketa3'] },
  { id: 'sputniki', title: 'Спутники', season: 'kosm', slugs: ['sputnik', 'sputnik2', 'sputnik3'] },
  { id: 'planety', title: 'Планеты', season: 'kosm', slugs: ['planeta', 'planeta2', 'planeta3'] },
  { id: 'komety', title: 'Кометы', season: 'kosm', slugs: ['kometa', 'kometa2', 'kometa3'] },
  { id: 'kosmonavty', title: 'Космонавты', season: 'kosm', slugs: ['kosmonavt', 'kosmonavt2', 'kosmonavt3'] },
  { id: 'mesyatsy', title: 'Месяц', season: 'kosm', slugs: ['luna', 'luna2', 'luna3'] },
  { id: 'teleskopy', title: 'Телескопы', season: 'kosm', slugs: ['teleskop', 'teleskop2', 'teleskop3'] },
  { id: 'yaitsa', title: 'Яйца', season: 'pash', slugs: ['yaytso', 'yaytso2', 'yaytso3'] },
  { id: 'kulichi', title: 'Куличи', season: 'pash', slugs: ['kulich', 'kulich2', 'kulich3'] },
  { id: 'tsipljata', title: 'Цыплята', season: 'pash', slugs: ['tsiplenok', 'tsiplenok2', 'tsiplenok3'] },
  { id: 'korzinki', title: 'Корзинки', season: 'pash', slugs: ['korzinka', 'korzinka2', 'korzinka3'] },
  { id: 'verby', title: 'Верба', season: 'pash', slugs: ['verba', 'verba2', 'verba3'] },
  { id: 'kroliki', title: 'Кролики', season: 'pash', slugs: ['krolik', 'krolik2', 'krolik3'] },
  { id: 'kolokola', title: 'Колокола', season: 'pash', slugs: ['pasbell', 'pasbell2', 'pasbell3'] },
  { id: 'gvozdiki', title: 'Гвоздики', season: 'may9', slugs: ['gvozdika', 'gvozdika2', 'gvozdika3'] },
  { id: 'golubi', title: 'Голуби', season: 'may9', slugs: ['golub', 'golub2', 'golub3'] },
  { id: 'ogon', title: 'Вечный огонь', season: 'may9', slugs: ['ogon', 'ogon2', 'ogon3'] },
  { id: 'salyuty', title: 'Салют', season: 'may9', slugs: ['salyut', 'salyut2', 'salyut3'] },
  { id: 'pilotki', title: 'Пилотки', season: 'may9', slugs: ['pilotka', 'pilotka2', 'pilotka3'] },
  { id: 'medali', title: 'Медали', season: 'may9', slugs: ['medal', 'medal2', 'medal3'] },
  { id: 'bashni', title: 'Башня', season: 'may9', slugs: ['bashnya', 'bashnya2', 'bashnya3'] },
  { id: 'shary-bday', title: 'Воздушные шары', season: 'bday', slugs: ['sharik', 'sharik2', 'sharik3'] },
  { id: 'torty', title: 'Торты', season: 'bday', slugs: ['tort', 'tort2', 'tort3'] },
  { id: 'girlyandy', title: 'Гирлянды', season: 'bday', slugs: ['girlyanda', 'girlyanda2', 'girlyanda3'] },
  { id: 'kolpaki-bday', title: 'Колпаки', season: 'bday', slugs: ['kolpak', 'kolpak2', 'kolpak3'] },
  { id: 'morozhenoe', title: 'Мороженое', season: 'bday', slugs: ['morozhenoe', 'morozhenoe2', 'morozhenoe3'] },
  { id: 'korony', title: 'Короны', season: 'bday', slugs: ['korona', 'korona2', 'korona3'] },
  { id: 'konfetti', title: 'Конфетти', season: 'bday', slugs: ['konfetti', 'konfetti2', 'konfetti3'] },
  { id: 'portfeli', title: 'Портфели', season: 'sept', slugs: ['portfel', 'portfel2', 'portfel3'] },
  { id: 'karandashi', title: 'Карандаши', season: 'sept', slugs: ['karandash', 'karandash2', 'karandash3'] },
  { id: 'linejki', title: 'Линейки', season: 'sept', slugs: ['lineika', 'lineika2', 'lineika3'] },
  { id: 'penaly', title: 'Пеналы', season: 'sept', slugs: ['penal', 'penal2', 'penal3'] },
  { id: 'knigi', title: 'Книги', season: 'sept', slugs: ['kniga', 'kniga2', 'kniga3'] },
  { id: 'budilniki', title: 'Будильники', season: 'sept', slugs: ['budilnik', 'budilnik2', 'budilnik3'] },
  { id: 'sovy', title: 'Совы', season: 'sept', slugs: ['sova', 'sova2', 'sova3'] },
  { id: 'listya', title: 'Листья', season: 'autumn', slugs: ['list', 'list2', 'list3'] },
  { id: 'griby', title: 'Грибы', season: 'autumn', slugs: ['grib', 'grib2', 'grib3'] },
  { id: 'zholudi', title: 'Жёлуди', season: 'autumn', slugs: ['zholyd', 'zholyd2', 'zholyd3'] },
  { id: 'ezhiki', title: 'Ёжики', season: 'autumn', slugs: ['ezhik', 'ezhik2', 'ezhik3'] },
  { id: 'ryabiny', title: 'Рябина', season: 'autumn', slugs: ['ryabina', 'ryabina2', 'ryabina3'] },
  { id: 'tykvy', title: 'Тыквы', season: 'autumn', slugs: ['tykva', 'tykva2', 'tykva3'] },
  { id: 'tuchki', title: 'Тучки', season: 'autumn', slugs: ['tuchka', 'tuchka2', 'tuchka3'] },
  { id: 'koshki', title: 'Кошки', season: 'animals', slugs: ['koshka', 'koshka2', 'koshka3'] },
  { id: 'sobaki', title: 'Собаки', season: 'animals', slugs: ['sobaka', 'sobaka2', 'sobaka3'] },
  { id: 'zaytsy', title: 'Зайцы', season: 'animals', slugs: ['zayats', 'zayats2', 'zayats3'] },
  { id: 'loshadki', title: 'Лошадки', season: 'animals', slugs: ['loshadka', 'loshadka2', 'loshadka3'] },
  { id: 'rybki', title: 'Рыбки', season: 'animals', slugs: ['rybka', 'rybka2', 'rybka3'] },
  { id: 'medvedi', title: 'Медведи', season: 'animals', slugs: ['medved', 'medved2', 'medved3'] },
  { id: 'myshki', title: 'Мышки', season: 'animals', slugs: ['myshka', 'myshka2', 'myshka3'] },
];

/* Inline SVG фигуры: cls - класс контейнера. Контур - атрибутами на <g>,
   чтобы печать не зависела от CSS (как в mazeSvg). */
export const stencilSvg = (slug, cls = '') => {
  const s = SHAPES[slug];
  if (!s) throw new Error(`trafarety: нет фигуры ${slug}`);
  return `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 100 100" role="img" aria-hidden="true" focusable="false">${s.plate ?? ''}${s.holes ?? ''}<g fill="none" stroke="#2b2b2b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s.outline ?? ''}</g>${s.dots ?? ''}</svg>`;
};
