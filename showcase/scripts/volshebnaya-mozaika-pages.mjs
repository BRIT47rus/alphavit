/* «Волшебная мозаика» (2026-12-21): /pechat/volshebnaya-mozaika/ — хаб и 4
   листа-картинки 15×12 (ёлка, домик, грибок, ракета). Задание: «Раскрась
   квадратики с нужными буквами — и увидишь картинку». На сайте клетки с
   буквами из легенды закрашиваются нажатием (js/volshebnaya-mozaika.js),
   есть подсказка клетки, «Показать картинку», сброс и озвучка слова из
   /audio/words. Печатный лист А4 — цветной или чёрно-белый (переключатель
   у листа). Данные и проверка — src/data/volshebnaya-mozaika.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd, relatedList, prevNextLinks,
} from './pechat-pages.mjs';
import { extraSheet } from './logogames-sheets.mjs';
import { GAME_URL } from '../src/config.mjs';
import { taskVoice } from './zadanie-voice.mjs';
import {
  MZ_COLORS, MZ_SIZE, MZ_SHEETS, cellCounts, paintCount, validateMozaika,
} from '../src/data/volshebnaya-mozaika.mjs';
import { GS_AUDIO } from '../src/data/glasnye-soglasnye.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/volshebnaya-mozaika/';
const HUB_CRUMB = { name: 'Волшебная мозаика', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio');

validateMozaika();

const wordAudio = (slug) => (
  fs.existsSync(path.join(AUDIO_DIR, 'words', slug + '.mp3')) ? `/audio/words/${slug}.mp3` : ''
);
/* Название буквы для режима «Буквы вслух» — та же запись, что в игре. */
const letterAudioAttr = (ch) => {
  const rel = GS_AUDIO[String(ch).toUpperCase()];
  if (!rel) return '';
  return fs.existsSync(path.join(AUDIO_DIR, rel + '.mp3')) ? ` data-letter-audio="/audio/${rel}.mp3"` : '';
};

const legendText = (sheet) => sheet.legend
  .map((l) => `${l.letter.toUpperCase()} — ${MZ_COLORS[l.color].name}`)
  .join(', ');
const legendLetters = (sheet) => sheet.legend
  .map((l) => l.letter.toUpperCase())
  .join(', ');
const legendByLetter = (sheet) => Object.fromEntries(sheet.legend.map((l) => [l.letter, l]));

/* ── Мини-превью картинки (для хаба и демо): клетки без букв ── */
const miniCells = (sheet, cellClass) => sheet.rows.map((row) => (
  row.split('').map((ch) => {
    const leg = legendByLetter(sheet)[ch];
    return leg
      ? `<span class="${cellClass}" data-color="${leg.color}"></span>`
      : `<span class="${cellClass}"></span>`;
  }).join('')
)).join('\n');

const demoGrid = (sheet) => {
  const leg = legendByLetter(sheet);
  const cells = sheet.rows.map((row) => (
    row.split('').map((ch, x) => {
      const l = leg[ch];
      if (!l) return '<span class="mz-demo__cell"></span>';
      return `<span class="mz-demo__cell" data-color="${l.color}" style="--i:${x}"></span>`;
    }).join('')
  )).join('');
  return `<span class="mz-demo__grid" role="img" aria-label="Пример: разноцветные клетки складываются в картинку «${esc(sheet.word)}»" style="--mz-cols:${MZ_SIZE.cols}">${cells}</span>`;
};

const miniGrid = (sheet) => `<span class="mz-mini">
            <span class="mz-mini__grid" aria-hidden="true" style="--mz-cols:${MZ_SIZE.cols}">
${miniCells(sheet, 'mz-mini__cell')}
            </span>
          </span>`;

const legendDot = (color) => `<span class="mz-legend__dot" data-color="${color}" aria-hidden="true"></span>`;
const sheetDot = (color) => `<span class="mz-sheet__dot" data-color="${color}" aria-hidden="true"></span>`;

/* ── Интерактивная часть (на сайте) ── */
const gameCell = (sheet, ch) => {
  const l = legendByLetter(sheet)[ch];
  const upper = ch.toUpperCase();
  const letterAudio = letterAudioAttr(ch);
  if (!l) {
    return `          <button class="mz-cell mz-cell--bg" type="button" data-mz-cell data-letter="${esc(ch)}"${letterAudio} aria-label="Буква ${esc(upper)} — фон, не раскрашивается">${esc(ch)}</button>`;
  }
  const colorName = MZ_COLORS[l.color].name;
  return `          <button class="mz-cell mz-cell--paint" type="button" data-mz-cell data-letter="${esc(ch)}"${letterAudio} data-color="${l.color}" data-color-name="${esc(colorName)}" aria-pressed="false" aria-label="Буква ${esc(upper)} — ${esc(colorName)}. Нажми, чтобы раскрасить клетку">${esc(ch)}</button>`;
};

const gameBlock = (sheet) => {
  const total = paintCount(sheet);
  const counts = cellCounts(sheet);
  const audio = wordAudio(sheet.slug);
  const cells = sheet.rows.map((row) => row.split('').map((ch) => gameCell(sheet, ch)).join('\n')).join('\n');
  const legend = sheet.legend.map((l) => (
    `        <li class="mz-legend__item">${legendDot(l.color)}<span class="mz-legend__text"><b>${esc(l.letter.toUpperCase())}</b> — ${esc(MZ_COLORS[l.color].name)}</span></li>`
  )).join('\n');
  const letters = legendLetters(sheet);
  return `<div class="mz-game" data-mz data-mz-slug="${sheet.slug}">
      <div class="pb-progress">
        <div class="pb-progress__track" role="progressbar" aria-label="Раскрашено клеток" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0">
          <span class="pb-progress__fill" data-mz-fill></span>
        </div>
        <p class="pb-progress__text" data-mz-count>Раскрашено 0 из ${total} клеток</p>
      </div>
      <div class="pb-fx" data-mz-fx aria-hidden="true"></div>
      <div class="mz-field">
        <span class="mz-combo" data-mz-combo aria-hidden="true" hidden></span>
        <div class="mz-grid" data-mz-grid role="group" aria-label="Поле ${MZ_SIZE.cols} на ${MZ_SIZE.rows} клеток: нажимай на буквы из легенды — ${esc(letters)}" style="--mz-cols:${MZ_SIZE.cols}">
${cells}
        </div>
      </div>
      <ul class="mz-legend" aria-label="Какие буквы и каким цветом раскрашивать">
${legend}
      </ul>
      <p class="mz-counts">В легенде: ${sheet.legend.map((l) => `<b>${esc(l.letter.toUpperCase())}</b> — ${counts[l.color]} ${counts[l.color] === 1 ? 'клетка' : (counts[l.color] < 5 ? 'клетки' : 'клеток')}`).join(' · ')}. Фон — буква ${esc(sheet.bg.toUpperCase())}: её не раскрашиваем.</p>
      <div class="mz-controls">
        <button class="btn" type="button" data-mz-hint>💡 Подсказать клетку</button>
        <button class="btn btn--outline" type="button" data-mz-reveal>👀 Показать картинку</button>
        <button class="btn btn--outline" type="button" data-mz-reset>↺ Заново</button>
        <button class="btn btn--outline mz-voice" type="button" data-mz-voice aria-pressed="true">🔈 Буквы вслух: вкл</button>
        <p class="mz-hint">Нажимай на клетки с буквами из легенды — они закрасятся в свой цвет. Когда все нужные клетки будут раскрашены, картинка откроется!</p>
      </div>
      <p class="pb-status" data-mz-status role="status" aria-live="polite"></p>
      <div class="pb-win mz-win" data-mz-win hidden>
        <img class="pb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <div class="mz-win__body">
          <p><b>Картинка открылась!</b> Все нужные буквы раскрашены — это <b>${esc(sheet.word)}</b> ${sheet.emoji}. Молодец!</p>
          <button class="btn btn--outline mz-say" type="button" data-mz-say data-word="${esc(sheet.word)}"${audio ? ` data-audio="${audio}"` : ''}>🔊 Послушать: ${esc(sheet.word)}</button>
        </div>
      </div>
      <noscript><p class="subscribe__note">Игра-мозаика работает с включённым JavaScript. Лист для печати — ниже на этой странице.</p></noscript>
    </div>`;
};

/* ── Печатный лист А4 ── */
const sheetBody = (sheet) => {
  const cells = sheet.rows.map((row) => (
    `            ${row.split('').map((ch) => `<span class="mz-sheet__cell">${esc(ch)}</span>`).join('')}`
  )).join('\n');
  const legend = sheet.legend.map((l) => (
    `            <span class="mz-sheet__legend-item">${sheetDot(l.color)}<span class="mz-sheet__legend-text"><b>${esc(l.letter.toUpperCase())}</b> — ${esc(MZ_COLORS[l.color].name)}</span></span>`
  )).join('\n');
  return `      <div class="mz-sheet">
        <p class="mz-sheet__title">Раскрась квадратики с нужными буквами — и увидишь картинку!</p>
        <div class="mz-sheet__grid" style="--mz-cols:${MZ_SIZE.cols}">
${cells}
        </div>
        <div class="mz-sheet__legend">
${legend}
        </div>
        <p class="mz-sheet__foot">Закрашивай только клетки с буквами из легенды. Остальные клетки — буква ${esc(sheet.bg.toUpperCase())} — оставляй белыми.</p>
      </div>`;
};

const variantSwitch = `<div class="mz-variant" role="group" aria-label="Вариант листа для печати">
        <span class="mz-variant__label">Лист для печати:</span>
        <button class="btn btn--outline is-active" type="button" data-mz-variant="color" aria-pressed="true">🎨 Цветной</button>
        <button class="btn btn--outline" type="button" data-mz-variant="bw" aria-pressed="false">✏️ Чёрно-белый — раскраска</button>
      </div>`;

/* ── Страница листа ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${MZ_SHEETS[idx - 1].slug}/` : '';
  const next = idx < MZ_SHEETS.length - 1 ? `${BASE}${MZ_SHEETS[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.title, url }];
  const mushroom = sheet.slug === 'gribok';
  const title = mushroom ? 'Мозаика «Грибок» по буквам И, О, А — раскраска А4 | Буквоша' : `${sheet.title} — раскрась буквы | Буквоша`;
  const description = mushroom
    ? 'Раскрасьте грибок по буквам И, О и А. Найдите девять клеток солнца и сверьте шляпку с образцом. Мозаика онлайн и лист А4 для цветной и чёрно-белой печати.'
    : `Волшебная мозаика «${sheet.short}»: раскрась клетки с буквами (${legendText(sheet)}) и увидишь картинку. Онлайн или лист А4 — цветной и чёрно-белый.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Раскрась квадратики с нужными буквами — и увидишь картинку! ${esc(sheet.note)}</p>
        ${mushroom ? '<p class="lead">Начни с солнышка. В правом верхнем углу найди три ряда по три буквы О. Закрась их жёлтым.</p><a class="btn btn--outline" href="#cap">Как начать шляпку?</a>' : '<p class="lead">Тренируем внимание, моторику и знание букв: на сайте клетки закрашиваются нажатием и озвучивают слово, а ещё лист можно распечатать на А4 — цветным или чёрно-белым.</p>'}
      </div>

      <section class="section-card accent-edge--purple" aria-labelledby="game">
        <h2 id="game">Раскрась на сайте</h2>
        <p class="pb-lead">Нажимай на клетки с буквами ${esc(legendLetters(sheet))} — каждая закрашивается своим цветом: ${esc(legendText(sheet))}. Клетки с буквой ${esc(sheet.bg.toUpperCase())} не трогай: это фон. Когда все нужные клетки будут раскрашены, появится картинка!</p>
        ${gameBlock(sheet)}
        ${taskVoice('zadanie-mz', `Раскрась клетки с буквами: ${legendText(sheet)}. Что получилось? Назови картинку: ${sheet.word}.`)}
      </section>

      ${extraSheet('mosaic', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${variantSwitch}
        ${sheetFrame('Волшебная мозаика', sheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-mozaika`, 'Играть в «Буквоше»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься по листу</h2>
        <ol>
          <li><strong>Рассмотрите легенду.</strong> Объясните ребёнку, каким цветом раскрашивать буквы: ${esc(legendText(sheet))}. Буква ${esc(sheet.bg.toUpperCase())} — фон, её клетки остаются белыми.</li>
          <li><strong>Ищите буквы и раскрашивайте.</strong> Ребёнок находит клетку с нужной буквой, называет её вслух и закрашивает своим цветом — по одному квадратику за раз. На сайте достаточно нажать на клетку: она закрасится сама, а «💡 Подсказать клетку» поможет, если малыш застрял.</li>
          <li><strong>Что получилось?</strong> Когда все нужные клетки раскрашены, спросите, что изображено на картинке, и попросите назвать слово: ${esc(sheet.word)} ${sheet.emoji}.</li>
        </ol>
${mushroom ? `        <h3 id="cap">Сверим верх шляпки</h3>
        <p>В четвёртом ряду отсчитайте слева шесть букв У. Закрасьте три следующие И коричневым. В ряду ниже найдите две жёлтые буквы О, а ещё на ряд ниже — вторую пару правее.</p>
        <details class="disclosure">
          <summary>Показать кусочек шляпки <span class="disclosure__chevron" aria-hidden="true">▾</span></summary>
          <div class="disclosure__body">
            <p>Ряды с 4-го по 6-й, столбцы с 6-го по 10-й. Оставьте У без цвета.</p>
            <div class="mz-mini mz-fragment">
              <div class="mz-mini__grid" style="--mz-cols:5">${sheet.rows.slice(3, 6).map(row => row.slice(5, 10).split('').map(ch =>
                `<span class="mz-mini__cell" data-color="${legendByLetter(sheet)[ch]?.color || 'blank'}">${ch.toUpperCase()}</span>`
              ).join('')).join('')}</div>
            </div>
            <p>Сколько клеток травы под грибом? Проверьте два нижних ряда. В каждом по 15 букв А, всего 30.</p>
          </div>
        </details>` : ''}
        <p>Перед печатью переключите вариант листа: цветной или чёрно-белый. В чёрно-белом кружочки в легенде пустые — их можно раскрасить карандашами вместе с ребёнком, а заодно повторить цвета.</p>
        <p class="subscribe__note">Все картинки — на странице <a href="${BASE}">«Волшебная мозаика»</a>. Другие задания на буквы и внимание — в разделе <a href="/pechat/">«Распечатай и играй»</a>.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие картинки</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(MZ_SHEETS[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все картинки</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(MZ_SHEETS[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    [BASE, 'Волшебная мозаика: все картинки', '4 листа 15×12: ёлка, домик, грибок, ракета'],
    ['/pechat/volshebnaya-bukva/', 'Волшебная буква', 'добавь букву в начале: рот → крот'],
    ['/pechat/vnimanie/', 'Игры на внимание', 'таблицы Шульте, тени, мемори'],
    ['/pechat/', 'Все материалы для печати', 'прописи, раскраски, лабиринты и задания'],
  ])}`;

  return {
    url,
    dist: `pechat/volshebnaya-mozaika/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `волшебная мозаика, раскрась буквы и увидишь картинку, мозаика по буквам ${sheet.word}, буквы ${legendLetters(sheet)}, задания на внимание и моторику, знание букв, распечатать лист а4, мозаика ${sheet.word} распечатать`,
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/volshebnaya-mozaika.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/volshebnaya-mozaika/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Волшебная мозаика: раскрась буквы — увидишь картинку | Буквоша';
  const description = 'Волшебная мозаика для детей 4–7 лет: раскрась квадратики с буквами — и увидишь картинку. 4 листа 15×12 (ёлка, домик, грибок, ракета) онлайн и А4.';
  const first = MZ_SHEETS[0];
  const totalCells = MZ_SHEETS.reduce((sum, s) => sum + paintCount(s), 0);
  const cards = MZ_SHEETS.map((s) => {
    return `          <li class="mz-card" data-mz-card="${s.slug}">
            <a class="mz-card__link" href="${BASE}${s.slug}/">
              ${miniGrid(s)}
              <span class="mz-card__body">
                <b class="mz-card__title">${esc(s.title)}</b>
                <span class="mz-card__note">${esc(s.note)}</span>
                <span class="mz-card__meta">Раскрасить ${paintCount(s)} клеток · онлайн и печать А4</span>
                <span class="mz-card__done" data-mz-done hidden>✓ Картинка открыта</span>
              </span>
            </a>
          </li>`;
  }).join('\n');

  const demoLegend = first.legend.map((l) => (
    `<span class="mz-demo__legend-item"><span class="mz-legend__dot" data-color="${l.color}" aria-hidden="true"></span><b>${esc(l.letter.toUpperCase())}</b> — ${esc(MZ_COLORS[l.color].name)}</span>`
  )).join(' ');

  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel mz-hero">
        <h1>Волшебная мозаика: раскрась буквы — увидишь картинку</h1>
        <div class="mz-demo">
          ${demoGrid(first)}
          <div class="mz-demo__text">
            <p class="mz-demo__title">Раскрась квадратики с нужными буквами — и увидишь картинку!</p>
            <p class="mz-demo__legend">${demoLegend}</p>
            <p class="mz-demo__hint">Пример: так выглядит готовая мозаика «${esc(first.short)}». А на листах картинка спрятана — её нужно открыть!</p>
          </div>
        </div>
        <p class="lead">Закрашивай клетки с буквами из легенды — каждая буква имеет свой цвет, а клетки с буквой ${esc(first.bg.toUpperCase())} остаются белыми. Когда все нужные клетки раскрашены, появляется картинка: ёлка, домик, грибок или ракета.</p>
        <p class="lead">${MZ_SHEETS.length} листа 15×12 — ${totalCells} клеток для раскрашивания. Тренируем внимание, моторику и знание букв. Можно играть прямо на сайте: клетки закрашиваются нажатием, а слово звучит; или распечатать лист А4 — цветной или чёрно-белый.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${first.slug}/">Начать с мозаики «${esc(first.short)}»</a>
          <a class="btn btn--outline" href="#list">Все картинки</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="list" aria-labelledby="list-title">
        <h2 id="list-title">Картинки-мозаики</h2>
        <ul class="mz-cards">
${cards}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p><strong>Волшебная мозаика</strong> — это задание-раскраска по клеточкам. Ребёнок видит поле с буквами и легенду: каким цветом раскрашивать каждую букву. Нужно отыскать буквы из легенды среди фоновых клеток и закрасить их — и постепенно из цветных квадратиков проступает картинка.</p>
        <p>Задание тренирует сразу несколько навыков: <strong>внимание</strong> (нужно найти нужные буквы среди многих клеток и не перепутать цвета), <strong>мелкую моторику</strong> (аккуратно закрасить квадратик или нажать на него) и <strong>знание букв</strong> (ребёнок узнаёт и называет О, А, И, У, а на листе с ракетой — ещё С и К).</p>
        <p>А ещё это просто интересно: пока картинка не раскрашена, она спрятана, и хочется скорее узнать, что получится. Хотите продолжить на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <ol>
          <li><strong>Рассмотрите легенду.</strong> Покажите ребёнку, каким цветом каждая буква: О — жёлтый, А — зелёный, И — коричневый (на листе с ракетой: О — жёлтый, С — синий, К — красный). Буква У — фон, её клетки мы не раскрашиваем.</li>
          <li><strong>Найдите букву и раскрасьте клетку.</strong> Ребёнок ищет букву из легенды, называет её вслух и закрашивает клетку своим цветом. На сайте нажмите на клетку — она закрасится сама, а «💡 Подсказать клетку» подсветит следующую.</li>
          <li><strong>Назовите картинку.</strong> Когда все нужные клетки раскрашены, спросите, что получилось, и попросите назвать слово: ёлка, домик, грибок или ракета.</li>
        </ol>
        <p>Перед печатью на странице картинки переключите вариант листа: цветной или чёрно-белый. В чёрно-белом кружочки легенды пустые — их можно раскрасить карандашами и повторить цвета. Лист А4 помещается на одну страницу.</p>
        <p class="subscribe__note">Совет: занимайтесь по 5–10 минут и не торопите ребёнка. Важнее, чтобы он сам находил буквы и называл их, а не раскрасил всё как можно быстрее.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/volshebnaya-bukva/">Волшебная буква</a> — добавь одну букву в начале слова: рот → крот, ель → мель.</li>
          <li><a href="/pechat/vnimanie/">Игры на внимание</a> — таблицы Шульте, «Найди тень» и мемори-карточки.</li>
          <li><a href="/pechat/kruzhochki/">Логопедические кружочки</a> — закрашивай кружочки, называй слоги и картинки.</li>
          <li><a href="/raskraski/">Раскраски-азбука</a> — игры и печатные листы для всех 33 букв.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/volshebnaya-mozaika/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'волшебная мозаика, раскрась буквы и увидишь картинку, мозаика по буквам, раскрась квадратики с буквами, задания на внимание и моторику, знание букв, мозаика для детей распечатать а4, ёлка домик грибок ракета',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: MZ_SHEETS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/volshebnaya-mozaika.js" defer></script>\n'),
  };
};

export function volshebnayaMozaikaPages(site) {
  return [hubPage(site), ...MZ_SHEETS.map((s, idx) => sheetPage(site, s, idx))];
}
