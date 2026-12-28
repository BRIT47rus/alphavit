/* «Секретный пароль из первых букв» (2026-12-18):
   /pechat/parol-iz-pervyh-bukv/ — хаб и 9 листов по 6 заданий. Задание:
   назвать картинки, взять первую букву каждого слова и собрать новое слово:
   Санки, Нос, Ель, Гриб → СНЕГ. На каждом листе — интерактивная проверка
   на сайте (js/pervye-bukvy.js) и печатный лист А4 с ответами для проверки.
   Данные и проверка — src/data/pervye-bukvy.mjs. Картинки ищутся в
   src/assets/pervye-bukvy, затем в уже готовых наборах paroli и
   volshebnaya-bukva; пока файла нет — показывается эмодзи-заглушка.
   Озвучка берётся из /audio/words, если запись есть; иначе слово читает
   синтез речи в браузере. */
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
import { PERVYE_BUKVY, validatePervyeBukvy } from '../src/data/pervye-bukvy.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/parol-iz-pervyh-bukv/';
const HUB_CRUMB = { name: 'Пароль из первых букв', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const IMG_DIRS = ['pervye-bukvy', 'paroli', 'volshebnaya-bukva'];
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio', 'words');
const IMG_EXT = ['.webp', '.png', '.jpg', '.jpeg'];

validatePervyeBukvy();

const findImage = (slug) => {
  for (const dir of IMG_DIRS) {
    for (const ext of IMG_EXT) {
      if (fs.existsSync(path.join(ASSETS_DIR, dir, slug + ext))) {
        return { url: `/img/${dir}/${slug}${ext}`, found: true };
      }
    }
  }
  return { url: '', found: false };
};

/* Озвучка слова: запись из /audio/words, если файл уже есть; иначе кнопка
   озвучивает слово синтезом речи (pervye-bukvy.js). */
const audioSrc = (audio) => (fs.existsSync(path.join(AUDIO_DIR, audio + '.mp3')) ? `/audio/words/${audio}.mp3` : '');

/* Печатная версия картинки — 256×256 (src/assets/pervye-bukvy/print):
   на листе картинка занимает ~17 мм, этого хватает с запасом, а Chrome
   печатает такой лист быстро и без зависаний на больших растровых копиях. */
const findPrintImage = (slug) => (
  fs.existsSync(path.join(ASSETS_DIR, 'pervye-bukvy', 'print', slug + '.webp'))
    ? `/img/pervye-bukvy/print/${slug}.webp`
    : ''
);

/* Картинка слова: рисованная или эмодзи-заглушка. В интерактиве картинка —
   CSS-фон (span), а в печатном листе — <img loading="eager">: так сборка не
   ставит lazy, и картинки сразу попадают в печать. */
const picture = (clue, forGame = false) => {
  if (!forGame) {
    const printUrl = findPrintImage(clue.slug);
    if (printUrl) {
      return `<img class="pb-pic__img" src="${printUrl}" width="256" height="256" loading="eager" decoding="async" alt="">`;
    }
  }
  const img = findImage(clue.slug);
  if (img.found) {
    if (forGame) {
      return `<span class="pb-pic-bg" style="background-image:url('${img.url}')" aria-hidden="true"></span>`;
    }
    return `<img class="pb-pic__img" src="${img.url}" width="512" height="512" loading="eager" decoding="async" alt="">`;
  }
  return `<span class="pb-emoji" aria-hidden="true">${clue.emoji}</span>`;
};

/* ── Интерактивное задание (на сайте) ── */
const gameRow = (item, i) => {
  const cells = item.clues.map((c) => {
    const audio = audioSrc(c.audio);
    return `            <div class="pb-cell" data-pb-cell data-word="${esc(c.w)}">
              <button class="pb-say" type="button" data-say="${esc(c.w)}"${audio ? ` data-audio="${audio}"` : ''} title="${esc(c.w)}" aria-label="Послушать слово ${esc(c.w)}">${picture(c, true)}<span class="pb-say__icon" aria-hidden="true">🔊</span></button>
              <input class="pb-letter" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="1" data-pb-letter aria-label="Первая буква слова ${esc(c.w)}">
            </div>`;
  }).join('\n');
  const hint = item.answer.split('').join(' · ');
  return `        <div class="pb-row pb-row--game" data-pb-row data-answer="${esc(item.answer)}" role="group" aria-label="Задание ${i + 1}: собери слово из первых букв">
          <span class="pb-num" aria-hidden="true">${i + 1}</span>
          <div class="pb-body">
            <div class="pb-cells">
${cells}
            </div>
            <span class="pb-arrow" aria-hidden="true">→</span>
            <div class="pb-result" data-pb-result aria-live="polite">
              <span class="pb-result__word" data-pb-word></span>
              <span class="pb-mark" data-pb-mark aria-hidden="true"></span>
            </div>
          </div>
          <p class="pb-hint" data-pb-hint hidden>Подсказка: первые буквы — <b>${hint}</b></p>
        </div>`;
};

const gameBlock = (sheet) => `<div class="pb-game" data-pb>
      <div class="pb-progress">
        <div class="pb-progress__track" role="progressbar" aria-label="Разгадано паролей" aria-valuemin="0" aria-valuemax="${sheet.items.length}" aria-valuenow="0">
          <span class="pb-progress__fill" data-pb-fill></span>
        </div>
        <p class="pb-progress__text" data-pb-count>Разгадано 0 из ${sheet.items.length}</p>
      </div>
      <div class="pb-fx" data-pb-fx aria-hidden="true"></div>
      <div class="pb-list pb-list--game">
${sheet.items.map(gameRow).join('\n')}
      </div>
      <div class="pb-controls">
        <button class="btn btn-cta pb-controls__main" type="button" data-pb-check>✨ Проверить</button>
        <div class="pb-controls__aux">
          <button class="btn btn--outline" type="button" data-pb-hint-btn>💡 Подсказка</button>
          <button class="btn btn--outline" type="button" data-pb-reveal>👀 Показать ответы</button>
          <button class="btn btn--outline" type="button" data-pb-reset>↺ Заново</button>
        </div>
      </div>
      <p class="pb-status" data-pb-status role="status" aria-live="polite"></p>
      <div class="pb-win" data-pb-win hidden>
        <img class="pb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <p><b>Шифр взломан!</b> Все пароли собраны. Придумай свой секретный пароль из первых букв и загадай его друзьям.</p>
      </div>
      <noscript><p class="subscribe__note">Проверка работает с включённым JavaScript. Лист для печати с ответами — ниже на этой странице.</p></noscript>
    </div>`;

/* ── Печатный лист А4 ── */
const sheetCard = (clue) => `            <div class="pb-card">
              <div class="pb-card__pic">${picture(clue)}</div>
              <span class="pb-box" aria-hidden="true"></span>
            </div>`;

const sheetRow = (item) => `        <div class="pb-row pb-row--sheet">
          <div class="pb-cells">
${item.clues.map(sheetCard).join('\n')}
          </div>
          <span class="pb-arrow" aria-hidden="true">→</span>
          <span class="pb-blank" aria-hidden="true"></span>
        </div>`;

const sheetBody = (sheet, idx) => {
  const deco = idx === 0 ? '❄️' : '✨';
  return `      <div class="pb-sheet">
        <div class="pb-banner">
          <span class="pb-flake" aria-hidden="true">${deco}</span>
          <div class="pb-banner__text">
            <p class="pb-title">Секретный пароль</p>
            <p class="pb-sub">Возьми первые буквы и собери слово.</p>
          </div>
          <span class="pb-flake" aria-hidden="true">${deco}</span>
        </div>
        <p class="pb-example">Например: Санки, Нос, Ель, Гриб → С, Н, Е, Г → СНЕГ.</p>
        <div class="pb-list pb-list--sheet">
${sheet.items.map(sheetRow).join('\n')}
        </div>
        <p class="pb-key">Ответы для проверки: ${esc(sheet.items.map((it) => it.answer).join(', '))}</p>
      </div>`;
};

/* ── Страница выпуска ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${PERVYE_BUKVY[idx - 1].slug}/` : '';
  const next = idx < PERVYE_BUKVY.length - 1 ? `${BASE}${PERVYE_BUKVY[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.short, url }];
  const title = `${sheet.title} — лист А4 | Буквоша`;
  const description = `${sheet.short}: секретный пароль из первых букв. ${sheet.items.length} заданий с картинками — собери слово и проверь себя онлайн или распечатай А4 с ответами.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Секретный пароль из первых букв: назови предмет на картинке, возьми первую букву каждого слова и собери новое слово. Например, Санки, Нос, Ель, Гриб → СНЕГ. Можно решить прямо на сайте или распечатать лист А4 — ${sheet.items.length} заданий и ответы для проверки.</p>
      </div>

      <section class="section-card accent-edge--purple" aria-labelledby="game">
        <h2 id="game">Реши на сайте</h2>
        <p class="pb-lead">Нажми на картинку, чтобы услышать слово. Впиши первую букву каждого слова в окошко — пароль в большом окошке справа соберётся сам. Например: Санки, Нос, Ель, Гриб → СНЕГ. Enter тоже проверяет.</p>
        ${gameBlock(sheet)}
        ${taskVoice('zadanie-pb', `Назови картинки: ${[...new Set(sheet.items.flatMap((it) => it.clues.map((c) => c.w)))].join(', ')}. Возьми первую букву каждого слова и собери новое слово.`)}
      </section>

      ${extraSheet('key', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Пароль из первых букв', sheetBody(sheet, idx), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-parol-bukv`, 'Играть в «Буквоше»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как разгадать пароль</h2>
        <ol>
          <li>Рассмотри картинки и назови слова: санки, нос, ель, гриб.</li>
          <li>Выдели первый звук в каждом слове и запиши букву: <b>С</b>, <b>Н</b>, <b>Е</b>, <b>Г</b>.</li>
          <li>Прочитай получившееся слово: <b>СНЕГ</b>. Если буква не подошла, окошко станет красным, а подсказка откроется сама.</li>
        </ol>
        <p>Подойдёт и печатный вариант: впиши буквы в маленькие квадратики под картинками, а слово — в большое окошко справа. Ответы для проверки — внизу листа.</p>
        <p class="subscribe__note">Все выпуски — на странице <a href="${BASE}">«Секретный пароль из первых букв»</a>. Распечатать лист можно кнопкой выше: в окне печати выберите принтер или «Сохранить как PDF».</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие выпуски</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(PERVYE_BUKVY[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все выпуски</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(PERVYE_BUKVY[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    ['/pechat/parol-iz-slogov/', 'Секретный пароль из слогов', 'последние слоги: Лиса + Халат = САЛАТ'],
    ['/pechat/volshebnaya-bukva/', 'Волшебная буква', 'добавь букву в начале: рот → крот'],
    ['/pechat/piramidki-slov/', 'Слоговые пирамидки', 'слово растёт по буквам: К - КО - КОТ'],
    ['/pechat/slogi/', 'Слоговые таблицы и карточки', 'склады, карточки для вырезания'],
  ])}`;

  return {
    url,
    dist: `pechat/parol-iz-pervyh-bukv/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'секретный пароль из первых букв, возьми первые буквы, звуко-буквенный анализ, задания для детей 5-7 лет распечатать, чтение и письмо а4, зимние задания',
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pervye-bukvy.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/parol-iz-pervyh-bukv/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Секретный пароль из первых букв: 9 листов заданий | Буквоша';
  const description = 'Секретный пароль из первых букв: возьми первые буквы слов и собери новое слово. 54 задания на 9 листах А4: решайте онлайн с проверкой или печатайте.';
  const total = PERVYE_BUKVY.reduce((sum, s) => sum + s.items.length, 0);
  const perSheet = PERVYE_BUKVY[0].items.length;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel pb-hero">
        <div class="pb-snow" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<span class="pb-snow__flake" style="left:${(i * 37) % 100}%;animation-delay:${((i * 0.41) % 4).toFixed(2)}s;animation-duration:${6 + (i % 5)}s;font-size:${0.7 + (i % 3) * 0.25}rem">❄</span>`).join('')}</div>
        <h1>Секретный пароль из первых букв</h1>
        <p class="pb-demo" role="img" aria-label="Пример: Санки, Нос, Ель, Гриб. Первые буквы С, Н, Е, Г. Получается СНЕГ.">
          <span class="pb-demo__word"><i>С</i>анки</span>
          <span class="pb-demo__word"><i>Н</i>ос</span>
          <span class="pb-demo__word"><i>Е</i>ль</span>
          <span class="pb-demo__word"><i>Г</i>риб</span>
          <span class="pb-demo__arrow" aria-hidden="true">→</span>
          <span class="pb-demo__answer">СНЕГ</span>
        </p>
        <p class="lead">Как из «санок», «носа», «ели» и «гриба» получить «снег»? Очень просто: возьми первую букву каждого слова и сложи из них новый пароль! ❄️</p>
        <p class="lead">${PERVYE_BUKVY.length} листов по ${perSheet} заданий — ${total} паролей. Можно решать прямо на сайте с проверкой или распечатать лист А4 с ответами.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${PERVYE_BUKVY[0].slug}/">Начать с выпуска 1</a>
          <a class="btn btn--outline" href="#vypuski">Все выпуски</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="vypuski" aria-labelledby="vypuski-title">
        <h2 id="vypuski-title">Выпуски заданий</h2>
        <ul class="pechat-links">
${PERVYE_BUKVY.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>${esc(s.note)} · ${s.items.length} заданий</span></a></li>`).join('\n')}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p>Задание отлично тренирует <strong>звуко-буквенный анализ</strong>: ребёнок называет предмет, слышит первый звук и соотносит его с буквой. Это важная ступенька к чтению и письму.</p>
        <p>А ещё «секретные пароли» развивают внимание и логику: нужно рассмотреть все картинки, не перепутать порядок букв и прочитать получившееся слово. На зимнем выпуске можно обсудить, почему снег, лёд и шапка — слова одной темы.</p>
        <p>Хотите продолжение на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова со звуком.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <ol>
          <li><strong>Назовите картинки.</strong> Санки, нос, ель, гриб. На сайте нажмите на картинку, чтобы услышать слово.</li>
          <li><strong>Выделите первый звук.</strong> В каждом слове назовите первый звук и найдите его букву: С, Н, Е, Г.</li>
          <li><strong>Соберите пароль.</strong> Прочитайте буквы по порядку: СНЕГ! Обсудите, что значит новое слово.</li>
        </ol>
        <p>На каждом листе шесть заданий и ответы для проверки внизу. На сайте буквы можно вписать в окошки — пароль соберётся сам, а при ошибке подсказка откроется автоматически.</p>
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/parol-iz-slogov/">Секретный пароль из слогов</a> — сложи слово из последних слогов.</li>
          <li><a href="/pechat/volshebnaya-bukva/">Волшебная буква</a> — добавь одну букву и получи новое слово.</li>
          <li><a href="/pechat/piramidki-slov/">Слоговые пирамидки</a> — слово растёт по одной букве.</li>
          <li><a href="/pechat/slogi/">Слоговые таблицы и карточки</a> — склады и слоги для вырезания.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/parol-iz-pervyh-bukv/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'секретный пароль из первых букв, возьми первые буквы и собери слово, звуко-буквенный анализ, задания для детей 5-7 лет, зимние задания, распечатать задания',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: PERVYE_BUKVY.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function pervyeBukvyPages(site) {
  return [hubPage(site), ...PERVYE_BUKVY.map((s, idx) => sheetPage(site, s, idx))];
}
