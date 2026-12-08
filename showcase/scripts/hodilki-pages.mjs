/* Настольные игры-ходилки (/pechat/hodilki/, 2026-12-08): поле-дорожка из кружков
   (слоги, буквы, слова) + общий лист «кубик и фишки». Поле - inline SVG 4×8 клеток,
   змейкой от СТАРТА к ФИНИШУ, золотые клетки-события. Кубик - развёртка с пипсами.
   Хелперы общие с scripts/pechat-pages.mjs. Данные слов - src/data/pechat.mjs. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions,
} from './pechat-pages.mjs';
import { WORDS_SHORT } from '../src/data/pechat.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/hodilki/';
const HODILKI_HUB = { name: 'Настольные ходилки', url: BASE };

/* ── Поле: 8 колонок × 4 ряда кружков, змейкой ── */
const COLS = 8;
const ROWS = 4;
const X0 = 66;
const DX = 84;
const Y0 = 84;
const DY = 140;
const R = 35;

const cellPos = (i) => {
  const row = ROWS - 1 - Math.floor(i / COLS); // идём снизу вверх
  const k = i % COLS;
  const x = X0 + DX * (Math.floor(i / COLS) % 2 === 0 ? k : COLS - 1 - k);
  return { x, y: Y0 + DY * row };
};

const chevron = (x1, y1, x2, y2) => {
  const mx = x1 + (x2 - x1) * 0.5;
  const my = y1 + (y2 - y1) * 0.5;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const size = 12;
  const p = (ang, len) => `${(mx + Math.cos(a + ang) * len).toFixed(1)} ${(my + Math.sin(a + ang) * len).toFixed(1)}`;
  return `<path d="M${p(0, -size * 0.7)} L${p(0, size)} L${p(Math.PI, -size * 0.7)}Z" fill="#2b2b2b"/>`;
};

/* Клетки-события: стоп / +2 / финиш */
const SPECIALS = { 8: 'стоп', 16: '+2', 24: 'стоп', 31: 'финиш' };

const cellTextSize = (text, type) => {
  if (type === 'let') return 44;
  if (type === 'word') return text.length >= 4 ? 17 : 20;
  return 34;
};

const fieldSvg = (cells) => {
  const parts = [];
  /* стрелки между соседними клетками */
  for (let i = 0; i < cells.length - 1; i++) {
    const a = cellPos(i);
    const b = cellPos(i + 1);
    parts.push(chevron(a.x, a.y, b.x, b.y));
  }
  cells.forEach((cell, i) => {
    const { x, y } = cellPos(i);
    const special = SPECIALS[i] || '';
    const fill = i === 0 ? '#dff1df' : SPECIALS[i] ? '#ffe9b3' : '#ffffff';
    parts.push(`<circle cx="${x}" cy="${y}" r="${R}" fill="${fill}" stroke="#2b2b2b" stroke-width="3"/>`);
    if (special === 'стоп' || special === '+2') {
      parts.push(`<text x="${x}" y="${y + 8}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="22" fill="#b85c00">${esc(special)}</text>`);
    } else if (cell.text) {
      parts.push(`<text x="${x}" y="${y + cellTextSize(cell.text, cell.type) * 0.36}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="${cellTextSize(cell.text, cell.type)}" fill="#2b2b2b">${esc(cell.text)}</text>`);
    }
    if (i === 0) {
      parts.push(`<text x="${x}" y="${y + R + 26}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="22" fill="#2e6e2e">СТАРТ</text>`);
    }
    if (i === cells.length - 1) {
      parts.push(`<text x="${x}" y="${y - R - 12}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="22" fill="#b85c00">ФИНИШ</text>`);
    }
  });
  return `<svg class="hodilka-field" viewBox="0 0 720 600" role="img" aria-label="Поле игры-ходилки: 32 кружка от старта до финиша" style="width:100%;height:auto;display:block">${parts.join('')}</svg>`;
};

/* ── Варианты полей ── */
const syllableCells = () => {
  const out = [];
  for (const v of ['а', 'о', 'у', 'ы', 'и']) {
    for (const c of ['м', 'п', 'б', 'т', 'с', 'н', 'л', 'р', 'в']) {
      out.push({ text: (c + v).toUpperCase(), type: 'syl' });
      if (out.length >= 32) return out;
    }
  }
  return out;
};

const letterCells = () => {
  const order = ['А', 'О', 'У', 'И', 'Ы', 'Э', 'М', 'С', 'Н', 'Л', 'Р', 'П', 'Б', 'В', 'Т', 'Д', 'К', 'Г', 'З', 'Ш', 'Ж', 'Ф', 'Х', 'Ц', 'Ч', 'Щ', 'Й', 'Е', 'Ё', 'Ю', 'Я'];
  const cells = order.slice(0, 32).map((ch) => ({ text: ch, type: 'let' }));
  while (cells.length < 32) cells.push({ text: 'А', type: 'let' });
  return cells;
};

const wordCells = () => {
  const cells = [];
  let idx = 0;
  while (cells.length < 32) {
    const w = WORDS_SHORT[idx % WORDS_SHORT.length];
    cells.push({ text: w.word.toUpperCase(), type: 'word' });
    idx++;
  }
  return cells;
};

/* ── Лист с полем ── */
const fieldSheet = (cells, tag, qrUrl, rulesTitle, rules) => {
  const body = `      <p class="sheet__title">${esc(tag)}</p>
      <p class="sheet__sub">Кидайте кубик и двигайте фишку от старта до финиша</p>
      ${fieldSvg(cells)}
      <div class="hodilka-rules">
        <p><b>${esc(rulesTitle)}</b></p>
        <p>${rules}</p>
      </div>`;
  return sheetFrame('Настольная ходилка', body, qrUrl, `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`);
};

const fieldPage = (site, { slug, name, tag, title, description, keywords, cells, rulesTitle, rules, gameLink, howHtml }) => {
  const url = `${BASE}${slug}/`;
  const items = [HOME, SECTION, HODILKI_HUB, { name, url }];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(name)}</h1>
        <p class="lead">${esc(description.split('.')[0])}. Поле, правила и QR-код - на одном листе А4. Кубик и фишки - <a href="${BASE}kubik-i-fishki/">на отдельном листе</a>.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${fieldSheet(cells, tag, gameLink, rulesTitle, rules)}
        ${printActions(gameLink, 'Закрепить в игре')}
      </section>

      ${howHtml}`;
  return {
    url,
    dist: `pechat/hodilki/${slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, name, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Лист «кубик и фишки» ── */
const PIPS = {
  1: [[75, 75]],
  2: [[45, 45], [105, 105]],
  3: [[40, 40], [75, 75], [110, 110]],
  4: [[45, 45], [105, 45], [45, 105], [105, 105]],
  5: [[45, 45], [105, 45], [75, 75], [45, 105], [105, 105]],
  6: [[45, 42], [105, 42], [45, 75], [105, 75], [45, 108], [105, 108]],
};

const face = (n, x, y) => {
  const pips = (PIPS[n] || []).map(([px, py]) => `<circle cx="${x + px}" cy="${y + py}" r="10" fill="#2b2b2b"/>`).join('');
  return `<rect x="${x}" y="${y}" width="150" height="150" rx="14" fill="#ffffff" stroke="#2b2b2b" stroke-width="3"/>${pips}<text x="${x + 22}" y="${y + 30}" font-family="Arial, sans-serif" font-size="20" fill="#7d6352">${n}</text>`;
};

const diceSvg = () => {
  const p = [];
  p.push(face(1, 285, 90));
  p.push(face(2, 15, 240));
  p.push(face(3, 165, 240));
  p.push(face(4, 315, 240));
  p.push(face(5, 465, 240));
  p.push(face(6, 315, 390));
  /* фишки */
  p.push(`<circle cx="220" cy="650" r="55" fill="#dff1df" stroke="#2b2b2b" stroke-width="3"/><text x="220" y="664" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="40" fill="#2b2b2b">1</text>`);
  p.push(`<circle cx="500" cy="650" r="55" fill="#ffe9b3" stroke="#2b2b2b" stroke-width="3"/><text x="500" y="664" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="40" fill="#2b2b2b">2</text>`);
  return `<svg viewBox="0 0 720 730" role="img" aria-label="Развёртка кубика и две фишки для вырезания" style="width:100%;height:auto;display:block">${p.join('')}</svg>`;
};

const kubikPage = (site) => {
  const url = `${BASE}kubik-i-fishki/`;
  const items = [HOME, SECTION, HODILKI_HUB, { name: 'Кубик и фишки', url }];
  const gameLink = GAME_ROOT;
  const title = 'Кубик и фишки для ходилок - вырезать и склеить | Буквоша';
  const description = 'Развёртка игрального кубика с точками и две фишки для настольных ходилок: вырежьте, согните по линиям и склейте скотчем. Лист А4, бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Кубик и фишки для ходилок</h1>
        <p class="lead">Один лист на все ходилки: развёртка кубика с точками и две круглые фишки. Вырежьте, согните по линиям и склейте - игра готова.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Кубик и фишки', `
        <p class="sheet__title">Кубик и фишки</p>
        <p class="sheet__sub">✂ Вырежьте, согните по линиям и склейте скотчем</p>
        ${diceSvg()}
        <div class="hodilka-rules">
          <p><b>Как склеить кубик</b></p>
          <p>Вырежьте фигуру по внешнему краю. Согните все грани по линиям между квадратами и склейте рёбра скотчем - кубик готов. Фишки вырежьте по кругу.</p>
        </div>`, gameLink, `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`)}
        ${printActions(gameLink, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть в ходилки</h2>
        <p>Игроки ставят фишки на клетку «СТАРТ» и кидают кубик по очереди. Фишка идёт по дорожке на столько кружков, сколько точек выпало. Выпало больше, чем нужно до финиша, - фишка остаётся на месте.</p>
        <p>Что делать на клетке, подскажет ходилка: <a href="${BASE}hodilka-slogi/">со слогами</a> - прочитать слог вслух, <a href="${BASE}hodilka-bukvy/">с буквами</a> - назвать слово на букву, <a href="${BASE}hodilka-slova/">со словами</a> - прочитать слово целиком.</p>
      </section>`;
  return {
    url,
    dist: 'pechat/hodilki/kubik-i-fishki/index.html',
    html: head({
      site, url, title, description,
      keywords: 'кубик для настольной игры распечатать, развёртка кубика, фишки для ходилки, настольная игра для детей печать а4',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, 'Кубик и фишки для ходилок', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HODILKI_HUB];
  const title = 'Настольные игры-ходилки для печати А4 | Буквоша';
  const description = 'Настольные ходилки для детей 4-7 лет: дорожка со слогами, буквами и словами. Распечатайте поле, кубик и фишки - играйте всей семьёй без экрана.';
  const gameLink = GAME_ROOT;
  const card = (id, edge, name, href, text) => `
      <section class="section-card accent-edge--${edge}" aria-labelledby="${id}">
        <h2 id="${id}"><a href="${href}">${name}</a></h2>
        <p>${text}</p>
        <p><a class="btn btn--outline" href="${href}">Распечатать</a></p>
      </section>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Настольные игры-ходилки</h1>
        <p class="lead">Домашняя настольная игра из двух листов: дорожка из кружков и кубик с фишками. Кидайте кубик, читайте вслух - игра учит без экрана.</p>
      </div>

${card('h-slogi', 'blue', 'Ходилка со слогами', `${BASE}hodilka-slogi/`, '32 кружка со слогами МА, ПА, КО, ЛУ: встали на клетку - прочитайте слог вслух. Первый настольный матч по чтению.')}

${card('h-bukvy', 'green', 'Ходилка с буквами', `${BASE}hodilka-bukvy/`, 'На каждой клетке буква: назовите слово, которое начинается с неё. Кто больше слов за игру - тот и победил.')}

${card('h-slova', 'gold', 'Ходилка со словами', `${BASE}hodilka-slova/`, 'Кружки со словами ДОМ, КОТ, РЫБА: прочитайте слово целиком, чтобы шагнуть дальше. Для тех, кто уже складывает слоги.')}

${card('h-kubik', 'purple', 'Кубик и фишки', `${BASE}kubik-i-fishki/`, 'Развёртка кубика с точками и две фишки: вырежьте, склейте - и любые ходилки превращаются в настольную игру.')}

      <section class="section-card accent-edge--blue" aria-labelledby="rules">
        <h2 id="rules">Правила одним абзацем</h2>
        <p>Фишки на старте, бросайте кубик по очереди. Фишка шагает по дорожке на столько кружков, сколько точек на кубике. Дальше задание клетки: прочитать слог, назвать слово на букву или прочитать слово целиком. Золотая клетка «+2» - шагните ещё на две, «стоп» - пропустите ход. Кто первый встал на финиш - победил и получает объятия чемпиона.</p>
        <p>Играть можно и с настоящим кубиком из другой настольки, и с пуговицей вместо фишки. А если листа под рукой нет - закрепите те же слоги в <a href="${gameLink}">игре «Буквоша»</a>.</p>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/hodilki/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'настольные игры для детей распечатать, ходилка настольная игра, игра ходилка а4, настольные игры 4-7 лет, игры для всей семьи печать',
      ogType: 'website',
      jsonld: [
        creativeLd(site, BASE, 'Настольные игры-ходилки', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Точка входа ── */
export function hodilkiPages(site) {
  const games = [
    {
      slug: 'hodilka-slogi',
      name: 'Ходилка со слогами',
      tag: 'Ходилка: слоги',
      title: 'Ходилка со слогами: настольная игра для печати А4 | Буквоша',
      description: 'Настольная ходилка со слогами для детей 4-7 лет: поле А4, кубик и фишки для печати. Кидайте кубик и читайте слоги вслух. Бесплатно, без регистрации.',
      keywords: 'ходилка со слогами, настольная игра слоги, игры для чтения слогов, настольная игра для детей 4-7 лет распечатать',
      cells: syllableCells(),
      rulesTitle: 'Что делать на клетке',
      rules: 'Прочитайте слог вслух: МА-МА, КО-ЗА. Золотая клетка «+2» - шагните ещё на две, «стоп» - пропустите ход. Кто первый на финише - победил.',
      gameLink: `${GAME_ROOT}/kubiki-zayceva`,
      howHtml: `
      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <p>Слог читает тот, чья фишка встала на клетку. Сначала читает взрослый, ребёнок повторяет - через пару партий роли меняются. Слоги подобраны так, что соседние отличаются гласной: МА, МО, МУ - так слышно, как меняется звучание.</p>
        <p>Те же слоги «поют» на кубиках в игре <a href="${GAME_ROOT}/kubiki-zayceva">«Кубики Зайцева»</a> - QR-код на листе.</p>
      </section>`,
    },
    {
      slug: 'hodilka-bukvy',
      name: 'Ходилка с буквами',
      tag: 'Ходилка: буквы',
      title: 'Ходилка с буквами: настольная игра для печати А4 | Буквоша',
      description: 'Настольная ходилка с буквами для детей 4-7 лет: поле А4 с буквами, кубик и фишки для печати. Встали на клетку - назовите слово на эту букву.',
      keywords: 'ходилка с буквами, настольная игра буквы, игры для запоминания букв, настольные игры для дошкольников',
      cells: letterCells(),
      rulesTitle: 'Что делать на клетке',
      rules: 'Назовите слово, которое начинается с этой буквы, и скажите, какой звук она даёт. «+2» - шагните ещё на две, «стоп» - пропустите ход.',
      gameLink: `${GAME_ROOT}/najdi-bukvu`,
      howHtml: `
      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <p>Идти в порядке от простых букв к сложным не нужно: буквы на дорожке перемешаны, и это даже полезно - так ребёнок узнаёт их вне алфавитного ряда. Кто не может назвать слово, остаётся на месте, ход переходит дальше.</p>
        <p>Закрепить буквы можно в игре <a href="${GAME_ROOT}/najdi-bukvu">«Найди букву»</a> - QR-код на листе.</p>
      </section>`,
    },
    {
      slug: 'hodilka-slova',
      name: 'Ходилка со словами',
      tag: 'Ходилка: слова',
      title: 'Ходилка со словами: настольная игра для печати А4 | Буквоша',
      description: 'Настольная ходилка со словами для детей 5-8 лет: поле А4 со словами ДОМ, КОТ, РЫБА, кубик и фишки для печати. Встали на клетку - прочитайте слово.',
      keywords: 'ходилка со словами, настольная игра чтение слов, первые слова чтение игра, настольные игры для детей 5-8 лет',
      cells: wordCells(),
      rulesTitle: 'Что делать на клетке',
      rules: 'Прочитайте слово целиком и объясните, что оно значит. «+2» - шагните ещё на две, «стоп» - пропустите ход.',
      gameLink: `${GAME_ROOT}/build-word`,
      howHtml: `
      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <p>Эта ходилка - для тех, кто уже складывает слоги. Прочитал слово целиком - шагаешь дальше; прочитал по буквам - шагаешь на половину, и это честно: так игра подстраивается под уровень.</p>
        <p>Собрать те же слова по слогам можно в игре <a href="${GAME_ROOT}/build-word">«Собери слово»</a> - QR-код на листе.</p>
      </section>`,
    },
  ];
  return [hubPage(site), ...games.map((g) => fieldPage(site, g)), kubikPage(site)];
}
