/* Графические диктанты (2026-12-08): /pechat/diktanty/ - хаб + 3 листа фигур
   (ёлочка, домик, ракета - путь задан координатами, команды генерируются из
   него, поэтому линия всегда непрерывна и шаги валидны) + лист-генератор
   узоров на клиенте (src/scripts/diktant.js) + статья
   /poleznoe/graficheskie-diktanty/. SVG-сетки в мм (как у судоку/книжек). */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd, qrSvg,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/diktanty/';
const HUB_CRUMB = { name: 'Графические диктанты', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ARTICLE_DATE = '2026-12-08';

/* ── Фигуры: ломаная из точек (ось X вправо, Y вниз). Все отрезки -
   строго горизонтальные/вертикальные; команды генерируются из пути. ── */
const FIGURES = [
  {
    slug: 'diktant-elka',
    name: 'Ёлочка',
    age: '6-7 лет',
    intro: 'Новогодняя красавица из 22 команд: ярусы-ступеньки и ствол.',
    path: [
      [4, 0], [5, 0], [5, 1], [6, 1], [6, 3], [7, 3], [7, 5], [8, 5], [8, 8],
      [9, 8], [6, 8], [6, 10], [3, 10], [3, 8], [0, 8], [1, 8], [1, 5],
      [2, 5], [2, 3], [3, 3], [3, 1], [4, 1], [4, 0],
    ],
  },
  {
    slug: 'diktant-domik',
    name: 'Домик',
    age: '5-7 лет',
    intro: 'Ступенчатая крыша и стены - 17 команд, замыкается последней строчкой.',
    path: [
      [0, 6], [0, 3], [1, 3], [1, 2], [2, 2], [2, 1], [3, 1], [3, 0], [4, 0],
      [4, 1], [5, 1], [5, 2], [6, 2], [6, 3], [7, 3], [7, 6], [3, 6], [0, 6],
    ],
  },
  {
    slug: 'diktant-raketa',
    name: 'Ракета',
    age: '6-7 лет',
    intro: 'Нос, стабилизаторы и сопла - 20 команд, полёт к звёздам.',
    path: [
      [3, 0], [3, 1], [4, 1], [4, 3], [5, 3], [5, 4], [4, 4], [4, 8],
      [3, 8], [3, 9], [2, 9], [2, 8], [1, 8], [1, 4], [0, 4], [0, 3],
      [1, 3], [1, 1], [2, 1], [2, 0], [3, 0],
    ],
  },
];

const DIRS = { '1,0': 'вправо', '-1,0': 'влево', '0,1': 'вниз', '0,-1': 'вверх' };

/* Команды из пути: { n, dir, len } + валидация осей и длины шага. */
const commandsFromPath = (path) => {
  const out = [];
  for (let i = 0; i < path.length - 1; i++) {
    const dx = path[i + 1][0] - path[i][0];
    const dy = path[i + 1][1] - path[i][1];
    if ((dx !== 0 && dy !== 0) || (dx === 0 && dy === 0)) {
      throw new Error(`Диктант: отрезок ${i} не осевой (${dx},${dy})`);
    }
    const len = Math.abs(dx) + Math.abs(dy);
    if (len > 4) throw new Error(`Диктант: отрезок ${i} длиннее 4 клеток`);
    const dir = DIRS[`${Math.sign(dx)},${Math.sign(dy)}`];
    out.push({ n: i + 1, dir, len });
  }
  return out;
};

const boundsOf = (path) => {
  const xs = path.map((p) => p[0]);
  const ys = path.map((p) => p[1]);
  return { w: Math.max(...xs), h: Math.max(...ys) };
};

/* SVG-сетка (мм) с опциональными штрихами и стартовой точкой. */
const strokePath = (path, cell, offX = 0, offY = 0) => {
  const pts = path.map(([x, y]) => `${(x + offX) * cell},${(y + offY) * cell}`).join(' ');
  return `<polyline points="${pts}" fill="none" stroke="#2b2b2b" stroke-width="${cell * 0.06}" stroke-linejoin="round"/>`;
};

const startDot = (path, cell, offX = 0, offY = 0) =>
  `<circle cx="${(path[0][0] + offX) * cell}" cy="${(path[0][1] + offY) * cell}" r="${cell * 0.16}" fill="#b8443a"/>`;

const gridSvg = (w, h, cell, { strokes = '', dot = '' } = {}) => {
  const lines = [];
  for (let i = 0; i <= h; i++) lines.push(`<line x1="0" y1="${i * cell}" x2="${w * cell}" y2="${i * cell}" stroke="#c9d4de" stroke-width="${cell * 0.02}"/>`);
  for (let j = 0; j <= w; j++) lines.push(`<line x1="${j * cell}" y1="0" x2="${j * cell}" y2="${h * cell}" stroke="#c9d4de" stroke-width="${cell * 0.02}"/>`);
  return `<svg viewBox="0 0 ${w * cell} ${h * cell}" style="height:${h * cell}mm;width:${w * cell}mm" role="img" aria-label="Сетка для диктанта">
    <rect x="0" y="0" width="${w * cell}" height="${h * cell}" fill="#fff"/>
${lines.join('\n')}
${strokes}${dot}
</svg>`;
};

const commandLines = (cmds) => cmds
  .map((c) => `<span class="dik__cmd"><b>${c.n}.</b> ${c.len === 1 ? '' : `${c.len} `}${esc(c.dir)}</span>`)
  .join('');

const figureSheetBody = (fig) => {
  const cmds = commandsFromPath(fig.path);
  const { w, h } = boundsOf(fig.path);
  const gridW = w + 2;
  const gridH = h + 2;
  const cell = 7;
  const check = gridSvg(w + 1, h + 1, 3.2, { strokes: strokePath(fig.path, 3.2, 0.5, 0.5) });
  return `      <p class="sheet__title">Диктант: ${esc(fig.name.toLowerCase())}</p>
      <p class="sheet__sub">Старт - красная точка. Ведите линию по командам, не отрывая карандаш</p>
      <div class="dik__row">
        <div class="dik__grid">
          ${gridSvg(gridW, gridH, cell, { dot: startDot(fig.path, cell, 1, 1) })}
        </div>
        <div class="dik__cmds">
          <p class="dik__cmdstitle">Команды (${cmds.length}):</p>
          <div class="dik__cmdslist">
            ${commandLines(cmds)}
          </div>
        </div>
      </div>
      <p class="dik__check">Проверка (не подглядывать!):</p>
      ${check}`;
};

const FIG_SHEETS = FIGURES.map((fig) => ({ slug: fig.slug, title: `Графический диктант: ${fig.name.toLowerCase()}`, body: () => figureSheetBody(fig), fig }));

/* ── Узоры: наборы раппортов (серверный дефолт + клиентский генератор) ── */
const PATTERNS = {
  volna: { name: 'Волна', strokes: (p) => [[p.h1, -1], [p.h2, 1]] },
  lesenka: { name: 'Лесенка', strokes: (p) => [[p.a, -p.b], [p.a, p.b]] },
  zaborchik: { name: 'Заборчик', strokes: () => [[1, -1], [1, 1]] },
  strely: { name: 'Стрелы', strokes: () => [[2, -1], [2, 1]] },
};

/* Разворачивает раппорт в полные штрихи линии (repeats повторов) с проверкой ширины. */
const buildPatternStrokes = (kind, params, repeats, maxW) => {
  const rapport = PATTERNS[kind].strokes(params);
  const rapportW = rapport.reduce((s, [dx]) => s + dx, 0);
  const maxUp = Math.max(...rapport.map(([, dy]) => -dy));
  const maxDown = Math.max(...rapport.map(([, dy]) => dy));
  if (maxW) repeats = Math.min(repeats, Math.floor(maxW / rapportW));
  const strokes = [];
  for (let i = 0; i < repeats; i++) {
    for (const [dx, dy] of rapport) {
      const prev = strokes.length ? strokes[strokes.length - 1] : [0, 0];
      strokes.push([prev[0] + dx, prev[1] + dy]);
    }
  }
  return { strokes, rapport, repeats, maxUp, maxDown, width: strokes.length ? strokes[strokes.length - 1][0] : 0 };
};

const DEFAULT_PATTERN = { kind: 'volna', params: { h1: 2, h2: 2 }, repeats: 5 };

const patternStrokesPath = (strokes) => [[0, 0], ...strokes];

const patternCommands = (rapport, repeats) => {
  const cmds = [];
  let n = 1;
  for (let r = 0; r < repeats; r++) {
    for (const [dx, dy] of rapport) {
      const len = Math.abs(dx);
      const dir = dy < 0 ? 'вверх' : dy > 0 ? 'вниз' : null;
      if (dir) cmds.push({ n: n++, dir, len: Math.abs(dy), dx: false });
      cmds.push({ n: n++, dir: 'вправо', len, dx: true });
    }
  }
  return cmds;
};

const patternSheetBody = (pattern) => {
  const { strokes, rapport, repeats } = buildPatternStrokes(pattern.kind, pattern.params, pattern.repeats, 0);
  const path = patternStrokesPath(strokes);
  const { w } = boundsOf(path);
  const upMax = Math.max(...strokes.map((s) => -s[1]), 1);
  const downMax = Math.max(...strokes.map((s) => s[1]), 1);
  const cell = 7;
  const gridW = w + 2;
  const gridH = upMax + downMax + 2;
  const check = gridSvg(w + 1, upMax + downMax + 1, 3.2, { strokes: strokePath(path, 3.2, 0.5, upMax + 0.5) });
  return `      <p class="sheet__title">Узор по клеточкам: ${esc(PATTERNS[pattern.kind].name.toLowerCase())}</p>
      <p class="sheet__sub">Старт - красная точка. Раппорт повторяется ${repeats} раза - получится ряд узора</p>
      <div class="dik__row">
        <div class="dik__grid">
          ${gridSvg(gridW, gridH, cell, { dot: startDot(path, cell, 1, upMax + 1) })}
        </div>
        <div class="dik__cmds">
          <p class="dik__cmdstitle">Команды:</p>
          <div class="dik__cmdslist">
            ${commandLines(patternCommands(rapport, repeats))}
          </div>
        </div>
      </div>
      <p class="dik__check">Проверка (не подглядывать!):</p>
      ${check}`;
};

const UZORY_SLUG = 'diktant-uzory';
const uzoryPage = (site) => {
  const url = `${BASE}${UZORY_SLUG}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Узоры по клеточкам', url }];
  const title = 'Узоры по клеточкам: диктант — распечатать | Буквоша';
  const description = 'Графический диктант-узор: волна, лесенка, заборчик и стрелы. Соберите свой вариант на странице и распечатайте лист А4 - бесплатно.';
  const opt = (arr) => arr.map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join('');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Узоры по клеточкам</h1>
        <p class="lead">Выберите узор - команды соберутся на листе. Каждый вариант новый: узор нельзя «выучить наизусть», только слушать и рисовать.</p>
      </div>

      <section class="section-card" aria-labelledby="form">
        <h2 id="form">Вариант узора</h2>
        <form class="sheet-form" data-diktant-form novalidate>
          <label for="diktant-kind">Тип узора</label>
          <select id="diktant-kind" name="kind">${opt([
    { value: 'volna', label: 'Волна' },
    { value: 'lesenka', label: 'Лесенка' },
    { value: 'zaborchik', label: 'Заборчик' },
    { value: 'strely', label: 'Стрелы' },
  ])}</select>
          <div class="sheet-form__row">
            <button class="btn btn--outline js-only" type="submit">Собрать узор</button>
          </div>
        </form>
        <p class="subscribe__note">Узор собирается прямо в браузере. Без JS на странице остаётся готовый лист «Волна».</p>
      </section>

      <section class="section-card" data-sheet-holder data-diktant aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        <div class="sheet-wrap">
          <div class="sheet" data-sheet>
            <div class="sheet__head">
              <img src="/img/logo-360.webp" width="52" height="52" alt="">
              <span class="sheet__brand">Буквоша</span>
              <span class="sheet__tag">Диктант · узор</span>
            </div>
            <div class="sheet__body" data-diktant-body>
${patternSheetBody(DEFAULT_PATTERN)}
            </div>
            <div class="sheet__foot">
              ${qrSvg(GAME_ROOT)}
              <span class="sheet__qr-note">${GAME_NOTE}</span>
            </div>
          </div>
        </div>
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="why">
        <h2 id="why">Зачем каждый день новый узор</h2>
        <p>Дети быстро запоминают порядок команд одного листа и рисуют «по памяти». Свежий узор возвращает занятию честность: ребёнок слушает каждую команду и считает клетки, а не вспоминает.</p>
        <p>После узоров переходите к фигурам: <a href="${BASE}diktant-domik/">«Домик»</a> и <a href="${BASE}diktant-elka/">«Ёлочка»</a>. План занятий - в статье <a href="/poleznoe/graficheskie-diktanty/">«Графические диктанты: как заниматься»</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/diktanty/${UZORY_SLUG}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'графический диктант узоры распечатать, узоры по клеточкам для детей, генератор графических диктантов, диктант по клеточкам',
      ogType: 'website',
      jsonld: [
        creativeLd(site, url, 'Узоры по клеточкам: генератор диктантов', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/diktant.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const figurePage = (site, sheet) => {
  const url = `${BASE}${sheet.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.fig.name, url }];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title} по клеточкам для детей ${sheet.fig.age}: команды на листе, стартовая точка и проверка внизу. Распечатайте А4 и рисуйте под диктовку.`;
  const next = FIG_SHEETS[FIG_SHEETS.indexOf(sheet) + 1];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">${esc(sheet.fig.intro)} Возраст: ${esc(sheet.fig.age)}.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Диктант', sheet.body(), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как диктовать</h2>
        <p>Сядьте рядом, но не показывайте лист целиком: ребёнок слушает команду («две клетки вниз»), отсчитывает клетки и ведёт линию. Одна команда - одна пауза; продиктовали, дождались, идём дальше.</p>
        <p>«Проверка» внизу листа - для вас: сравните после диктовки. Не совпало - это не ошибка, а повод посчитать клетки вместе и найти шаг, где «уехали».</p>
        <p class="subscribe__note">Новое занятие каждый день: <a href="${BASE}${UZORY_SLUG}/">генератор узоров</a> собирает свежий вариант. Дальше - <a href="/poleznoe/graficheskie-diktanty/">статья «Графические диктанты»</a>.</p>
      </section>
${next ? `
      <section class="section-card accent-edge--blue" aria-labelledby="nextfig">
        <h2 id="nextfig">Следующий диктант</h2>
        <p><a href="${BASE}${next.slug}/">${esc(next.title)}</a>.</p>
      </section>` : ''}`;
  return {
    url,
    dist: `pechat/diktanty/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `графический диктант ${sheet.fig.name.toLowerCase()} распечатать, диктант по клеточкам ${sheet.fig.name.toLowerCase()}, графические диктанты для детей ${sheet.fig.age}`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/diktanty/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Графические диктанты по клеточкам: распечатать | Буквоша';
  const description = 'Диктанты по клеточкам для детей 5-7 лет: ёлочка, домик, ракета и генератор узоров. Команды на листе А4, проверка внизу. Бесплатно, без регистрации.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Графические диктанты по клеточкам для печати</h1>
        <p class="lead">Взрослый диктует - ребёнок рисует: «две клетки вниз, одна вправо». Готовит руку к письму и учит слушать до конца.</p>
      </div>

      <section class="section-card accent-edge--gold" aria-labelledby="g-uzory">
        <h2 id="g-uzory"><a href="${BASE}${UZORY_SLUG}/">Узоры по клеточкам - генератор</a></h2>
        <p>Соберите свежий узор прямо на странице: волна, лесенка, заборчик или стрелы. Для разминки и для каждого дня.</p>
        <p><a class="btn btn--outline" href="${BASE}${UZORY_SLUG}/">Собрать узор</a></p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="g-fig">
        <h2 id="g-fig">Диктанты-фигуры</h2>
        <ul class="pechat-links">
${FIG_SHEETS.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>${esc(s.fig.age)} · проверка внизу листа</span></a></li>`).join('\n')}
        </ul>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>Правило одно: команда - пауза - линия. Не показывайте ребёнку будущую фигуру: интерес «что получится?» - половина мотивации. Проверку сравнивайте вместе после.</p>
        <p>Подробный план по возрастам - в статье <a href="/poleznoe/graficheskie-diktanty/">«Графические диктанты: как заниматься»</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/diktanty/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'графические диктанты распечатать, диктант по клеточкам для дошкольников, графический диктант 5-6 лет, подготовка руки к письму а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: [...FIG_SHEETS, { slug: UZORY_SLUG, title: 'Узоры по клеточкам' }].map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/diktant.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Статья «Полезного»: /poleznoe/graficheskie-diktanty/ ── */
const articlePage = (site) => {
  const url = '/poleznoe/graficheskie-diktanty/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Графические диктанты', url }];
  const title = 'Графические диктанты: как заниматься | Буквоша';
  const description = 'Графические диктанты по клеточкам: что дают, как диктовать по командам и по возрастам. Ёлочка, домик, ракета и генератор узоров для печати.';
  const faq = [
    {
      q: 'С какого возраста можно графические диктанты?',
      a: 'Узоры-«заборчики» - с 4-4,5 лет, простые фигуры - с 5-5,5 лет, многоходовые (ёлочка, ракета) - в 6-7 лет, перед школой. Раньше времени диктанты только расстраивают: рука и счёт клеток должны уже подружиться.',
    },
    {
      q: 'Ребёнок рисует не под диктовку, а как хочет. Это плохо?',
      a: 'Для моторики - нет, для диктанта - смена игры. Дайте тогда просто обводить узоры, а диктовку вернитесь через неделю. Ключ диктанта - слушать команду и удерживать её до конца действия.',
    },
    {
      q: 'Нужно ли следить, чтобы линия не отрывалась?',
      a: 'Стремиться - да, требовать жёстко - нет. Главная задача - счёт клеток и внимание к направлению. Если ребёнок отрывает руку на длинных командах, это нормальный этап.',
    },
    {
      q: 'Как часто заниматься?',
      a: '10 минут 2-3 раза в неделю достаточно. Лучше один диктант с разбором, чем три подряд «на скорость». После диктанта полезно раскрасить получившуюся фигуру - приятное завершение.',
    },
  ];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Графические диктанты по клеточкам</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> взрослый диктует - «две клетки вниз, одна вправо» - ребёнок рисует линию по клеткам. Это тренировка внимания, счёта и руки одновременно: упражнение из репетиции письма перед школой. 📐</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="dlya">
        <h2 id="dlya">Что дают графические диктанты</h2>
        <ul>
          <li><strong>Умение слушать до конца.</strong> Команду нужно услышать, удержать в голове и выполнить точно - это тот же навык, что и выполнение инструкции учителя.</li>
          <li><strong>Счёт и направления.</strong> «Три клетки влево» - каждый день: право-лево, вверх-вниз перестают путаться (это же база против зеркальных Б и Д).</li>
          <li><strong>Рука к письму.</strong> Ровная линия, остановка на границе клетки, поворот в нужной точке - прямая подготовка к письму букв по линейке.</li>
          <li><strong>Самопроверка.</strong> Ребёнок сравнивает результат с «проверкой» и сам ищет шаг, где линия «уехала», - первый опыт проверки своей работы.</li>
        </ul>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="kak">
        <h2 id="kak">Как диктовать: пять правил</h2>
        <ol>
          <li><strong>Одна команда - одна пауза.</strong> Продиктовали, подождали, убедились, что линия дошла, - следующая.</li>
          <li><strong>Не показывайте результат.</strong> Интерес «что же получится?» держит внимание сильнее любой мотивации. Проверка - после.</li>
          <li><strong>Считайте вслух вместе.</strong> На первых занятиях считайте клетки хором: «один, два - стоп».</li>
          <li><strong>Не подгоняйте.</strong> Диктант - не на скорость. Медленно и точно полезнее, чем быстро и мимо.</li>
          <li><strong>Разбирайте расхождения.</strong> Не «опять мимо», а «где мы уехали? на какой команде?» - так ребёнок учится проверять себя.</li>
        </ol>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="vozrast">
        <h2 id="vozrast">По возрастам</h2>
        <ul>
          <li>🖐 <strong>4-4,5 года - узоры.</strong> «Заборчик» и «волна»: 2-4 команды в раппорте, много повторов. Мы собрали <a href="${BASE}${UZORY_SLUG}/">генератор узоров</a> - свежий вариант на каждый день.</li>
          <li>🏠 <strong>5-5,5 года - простые фигуры.</strong> <a href="${BASE}diktant-domik/">«Домик»</a>: 17 команд, замыкается в узнаваемый силуэт.</li>
          <li>🚀 <strong>6-7 лет - многоходовые.</strong> <a href="${BASE}diktant-raketa/">«Ракета»</a> и <a href="${BASE}diktant-elka/">«Ёлочка»</a>: до 22 команд - тренировка удержания длинной инструкции перед школой.</li>
        </ul>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="listy">
        <h2 id="listy">Листы для печати</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="${BASE}${UZORY_SLUG}/"><b>Узоры по клеточкам</b><span>генератор: волна, лесенка, заборчик, стрелы</span></a></li>
          <li class="pechat-link"><a href="${BASE}diktant-domik/"><b>Диктант «Домик»</b><span>17 команд, 5-7 лет</span></a></li>
          <li class="pechat-link"><a href="${BASE}diktant-elka/"><b>Диктант «Ёлочка»</b><span>22 команды, 6-7 лет</span></a></li>
          <li class="pechat-link"><a href="${BASE}diktant-raketa/"><b>Диктант «Ракета»</b><span>20 команд, 6-7 лет</span></a></li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Внимание и счёт в игре</h2>
        <p>В <a href="/bukvosha/">«Буквоше»</a> направления и счёт тренируются без бумаги: «Нарисуй букву» ведёт палец по контуру, игры на внимание - «Найди и покажи». Бумага и игра усиливают друг друга.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}">Все диктанты для печати</a>
          <a class="btn btn--outline" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <h3>${esc(f.q)}</h3>\n        <p>${esc(f.a)}</p>`).join('\n')}
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что почитать дальше</h2>
        <ul>
          <li><a href="/poleznoe/rebusy-dlya-detey/">Ребусы для детей: правила и 20 ребусов</a></li>
          <li><a href="/poleznoe/rebenok-putaet-bukvy/">Ребёнок путает буквы Б и Д: что делать</a></li>
          <li><a href="/poleznoe/chek-list-k-shkole/">Что уметь ребёнку к школе: чек-лист по возрастам</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/graficheskie-diktanty/index.html',
    html: head({
      site, url, title, description,
      keywords: 'графические диктанты по клеточкам, графический диктант для дошкольников, диктанты по клеточкам 5-6 лет, подготовка руки к письму',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Графические диктанты по клеточкам: как заниматься',
          description, inLanguage: 'ru',
          datePublished: ARTICLE_DATE, dateModified: ARTICLE_DATE,
          author: { '@type': 'Organization', name: 'Destiny' },
          publisher: { '@type': 'Organization', name: 'Destiny' },
          mainEntityOfPage: `${site}${url}`,
        },
        breadcrumbLd(site, items),
        {
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: faq.map((f) => ({
            '@type': 'Question', name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function diktantyPages(site) {
  return [hubPage(site), ...FIG_SHEETS.map((s) => figurePage(site, s)), uzoryPage(site), articlePage(site)];
}
