/* «Секретный пароль из слогов» (2026-12-18): /pechat/parol-iz-slogov/ — хаб
   и 9 листов по 4 задания. Задание: сложить последние слоги двух слов:
   Лиса (ли-СА) + Халат (ха-ЛАТ) = САЛАТ. На каждом листе — интерактивная
   проверка на сайте (js/parol.js) и печатный лист А4 с ответами для проверки.
   Данные и проверка слогов — src/data/paroli.mjs; картинки — src/assets/paroli
   (если файла нет, показывается эмодзи-заглушка). */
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
import { PAROLI, validateParoli } from '../src/data/paroli.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/parol-iz-slogov/';
const HUB_CRUMB = { name: 'Пароль из слогов', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const IMG_DIR = path.join(ASSETS_DIR, 'paroli');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio', 'words');
const IMG_EXT = ['.webp', '.png', '.jpg', '.jpeg'];

validateParoli();

const imageExt = (slug) => IMG_EXT.find((ext) => fs.existsSync(path.join(IMG_DIR, slug + ext))) || '';

/* Озвучка слова: запись из /audio/words, если файл уже есть; иначе кнопка
   озвучивает слово синтезом речи (parol.js). */
const audioSrc = (audio) => (fs.existsSync(path.join(AUDIO_DIR, audio + '.mp3')) ? `/audio/words/${audio}.mp3` : '');

/* Картинка слова: рисованная из src/assets/paroli, пока файла нет — эмодзи. */
const picture = (wd) => {
  const ext = imageExt(wd.slug);
  if (ext) {
    return `<img class="parol-pic parol-pic--img" src="/img/paroli/${wd.slug}${ext}" width="160" height="160" loading="lazy" decoding="async" alt="">`;
  }
  return `<span class="parol-emoji" aria-hidden="true">${wd.emoji}</span>`;
};

/* Подсказка со слогами: последний слог — заглавными: ли-СА. */
const splitHint = (wd) => wd.syl
  .map((s, i) => (i === wd.syl.length - 1 ? `<b>${esc(s.toUpperCase())}</b>` : esc(s)))
  .join('-');

/* ── Интерактивное задание (на сайте) ── */
const gameRow = (item, i) => {
  const { a, b, answer } = item;
  const sayCell = (wd) => {
    const audio = audioSrc(wd.audio);
    return `<button class="parol-say parol-say--pic" type="button" data-say="${esc(wd.w)}"${audio ? ` data-audio="${audio}"` : ''} aria-label="Послушать слово ${esc(wd.w)}">${picture(wd)}<span class="parol-say__icon" aria-hidden="true">🔊</span></button>
            <span class="parol-word">${esc(wd.w)}</span>`;
  };
  return `        <div class="parol-row parol-row--game" data-parol-row data-answer="${esc(answer)}" role="group" aria-label="Задание ${i + 1}: ${esc(a.w)} и ${esc(b.w)}">
          <span class="parol-num" aria-hidden="true">${i + 1}</span>
          <div class="parol-pair">
            <div class="parol-cell parol-cell--a">${sayCell(a)}</div>
            <span class="parol-op parol-op--plus" aria-hidden="true">+</span>
            <div class="parol-cell parol-cell--b">${sayCell(b)}</div>
          </div>
          <div class="parol-answer-line">
            <span class="parol-op parol-op--eq" aria-hidden="true">=</span>
            <div class="parol-answer parol-answer--input">
              <input class="parol-input" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="${answer.length + 2}" placeholder="пароль" data-parol-input aria-label="Пароль из слов ${esc(a.w)} и ${esc(b.w)}">
              <span class="parol-mark" data-parol-mark aria-hidden="true"></span>
            </div>
          </div>
          <p class="parol-hint" data-parol-hint hidden>Подсказка: ${splitHint(a)} + ${splitHint(b)}</p>
        </div>`;
};

const gameBlock = (sheet) => `<div class="parol-game" data-parol>
      <div class="parol-progress">
        <div class="parol-progress__track" role="progressbar" aria-label="Разгадано паролей" aria-valuemin="0" aria-valuemax="${sheet.items.length}" aria-valuenow="0">
          <span class="parol-progress__fill" data-parol-fill></span>
        </div>
        <p class="parol-progress__text" data-parol-count>Разгадано 0 из ${sheet.items.length}</p>
      </div>
      <div class="parol-fx" data-parol-fx aria-hidden="true"></div>
      <div class="parol-list parol-list--game">
${sheet.items.map(gameRow).join('\n')}
      </div>
      <div class="parol-controls">
        <button class="btn btn-cta parol-controls__main" type="button" data-parol-check>✨ Проверить</button>
        <div class="parol-controls__aux">
          <button class="btn btn--outline" type="button" data-parol-hint-btn>💡 Подсказка</button>
          <button class="btn btn--outline" type="button" data-parol-reveal>👀 Показать ответы</button>
          <button class="btn btn--outline" type="button" data-parol-reset>↺ Заново</button>
        </div>
      </div>
      <p class="parol-status" data-parol-status role="status" aria-live="polite"></p>
      <div class="parol-win" data-parol-win hidden>
        <img class="parol-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <p><b>Шифр взломан!</b> Все пароли разгаданы. Теперь придумай свой пароль из слогов и загадай его друзьям.</p>
      </div>
      <noscript><p class="subscribe__note">Проверка работает с включённым JavaScript. Лист для печати с ответами — ниже на этой странице.</p></noscript>
    </div>`;

/* ── Печатный лист А4 ── */
const sheetRow = (item) => `        <div class="parol-row">
          <div class="parol-cell parol-cell--a">${picture(item.a)}<span class="parol-word">${esc(item.a.w)}</span></div>
          <span class="parol-op parol-op--plus" aria-hidden="true">+</span>
          <div class="parol-cell parol-cell--b">${picture(item.b)}<span class="parol-word">${esc(item.b.w)}</span></div>
          <span class="parol-op parol-op--eq" aria-hidden="true">=</span>
          <span class="parol-answer parol-answer--blank" aria-hidden="true"></span>
        </div>`;

const sheetBody = (sheet) => `      <div class="parol-sheet">
        <div class="parol-banner">
          <p class="sheet__title">Собери слово из последних слогов</p>
        </div>
        <p class="sheet__sub">Например: Лиса (ли-СА) + Халат (ха-ЛАТ) = САЛАТ.</p>
        <div class="parol-list parol-list--sheet">
${sheet.items.map(sheetRow).join('\n')}
        </div>
        <p class="parol-key">Ответы: ${esc(sheet.items.map((it) => it.answer).join(', '))}</p>
      </div>`;

/* ── Страница выпуска ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${PAROLI[idx - 1].slug}/` : '';
  const next = idx < PAROLI.length - 1 ? `${BASE}${PAROLI[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.short, url }];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title}: ${sheet.items.length} задания «собери слово из последних слогов» для детей 5–7 лет. Решайте онлайн или печатайте лист А4 с ответами.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Секретный пароль из слогов: возьми последний слог каждого слова и сложи новое слово. Можно решить прямо на сайте или распечатать лист А4 — ${sheet.items.length} задания и ответы для проверки.</p>
      </div>

      <section class="section-card accent-edge--purple" aria-labelledby="game">
        <h2 id="game">Реши на сайте</h2>
        <p class="parol-lead">Прочитай слова, возьми последний слог каждого и впиши пароль в окошко. Например: Лиса (ли-СА) + Халат (ха-ЛАТ) = САЛАТ. Кнопка 🔊 подскажет, как звучит слово.</p>
        ${gameBlock(sheet)}
        ${taskVoice(`zadanie-pr-${sheet.slug}`, `Прочитай слова: ${sheet.items.map((it) => `${it.a.w} и ${it.b.w}`).join(', ')}. Возьми последний слог первого слова и последний слог второго. Сложи их — получится пароль.`)}
      </section>

      ${extraSheet('syllables', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Пароли из слогов', sheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-parol-slogi`, 'Играть в «Буквоше»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как разгадать пароль</h2>
        <ol>
          <li>Прочитай первое слово по слогам: Лиса — ли-СА. Последний слог — <b>СА</b>.</li>
          <li>Прочитай второе слово: Халат — ха-ЛАТ. Последний слог — <b>ЛАТ</b>.</li>
          <li>Сложи слоги вместе: СА + ЛАТ = <b>САЛАТ</b>. Запиши пароль в окошко.</li>
        </ol>
        <p>Если не получается с первого раза, послушайте слово (🔊) и проговорите слоги вслух. Подсказка со слогами появится после неверной попытки.</p>
        <p class="subscribe__note">Все выпуски — на странице <a href="${BASE}">«Секретный пароль из слогов»</a>. Распечатать лист можно кнопкой выше: в окне печати выберите принтер или «Сохранить как PDF».</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие выпуски</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(PAROLI[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все выпуски</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(PAROLI[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    ['/pechat/piramidki-slov/', 'Слоговые пирамидки', 'слово растёт по буквам: К - КО - КОТ'],
    ['/pechat/slogi/', 'Слоговые таблицы и карточки', 'склады, карточки для вырезания'],
    ['/trenazher-sliyaniya/', 'Тянем дорожку', 'онлайн-тренажёр слияния слогов'],
    ['/skazki/po-slogam/', 'Сказки по слогам', 'читаем по слогам с фонариком'],
  ])}`;

  return {
    url,
    dist: `pechat/parol-iz-slogov/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'секретный пароль из слогов, собери слово из последних слогов, слоговой анализ задания, задания для детей 5-7 лет распечатать, чтение по слогам а4',
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/parol.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/parol-iz-slogov/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Секретный пароль из слогов: 9 листов заданий | Буквоша';
  const description = 'Собери слово из последних слогов: Лиса + Халат = САЛАТ. 36 заданий на 9 листах А4: решайте онлайн или распечатайте с ответами.';
  const total = PAROLI.reduce((sum, s) => sum + s.items.length, 0);
  const perSheet = PAROLI[0].items.length;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Секретный пароль из слогов</h1>
        <p class="lead">Новый уровень чтения: нужно быть очень внимательным, чтобы разгадать шифр. Возьми последний слог от каждого слова и соедини их: Лиса (ли-СА) + Халат (ха-ЛАТ) = САЛАТ. 🥗</p>
        <p class="lead">${PAROLI.length} листов по ${perSheet} задания — ${total} паролей. Можно решать прямо на сайте с проверкой или распечатать лист А4.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${PAROLI[0].slug}/">Начать с выпуска 1</a>
          <a class="btn btn--outline" href="#vypuski">Все выпуски</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="vypuski" aria-labelledby="vypuski-title">
        <h2 id="vypuski-title">Выпуски заданий</h2>
        <ul class="pechat-links">
${PAROLI.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>${esc(s.note)} · ${s.items.length} задания</span></a></li>`).join('\n')}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p>Задание тренирует <strong>слоговой анализ</strong> — умение услышать и выделить часть слова. Это одна из главных ступенек перед школой: ребёнок уже читает слоги, но ему нужно научиться удерживать их в голове и складывать в новое слово.</p>
        <p>Такие «секретные пароли» полезны и для внимания: нужно прочитать два слова, найти в каждом последний слог и не перепутать порядок. Начните с выпуска 1, а когда пойдёт легко — переходите к последним выпускам со словами посложнее.</p>
        <p>Хотите продолжение на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там слова, слоги и первые тексты со звуком.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как решать</h2>
        <ol>
          <li><strong>Прочитайте слово по слогам.</strong> Лиса — ли-СА. Выделите последний слог: СА.</li>
          <li><strong>Найдите последний слог второго слова.</strong> Халат — ха-ЛАТ. Это ЛАТ.</li>
          <li><strong>Сложите слоги.</strong> СА + ЛАТ = САЛАТ — вот и пароль!</li>
        </ol>
        <p>На каждом листе четыре задания и ответы мелким шрифтом внизу для проверки. На сайте ответ можно вписать в окошко и сразу проверить, а если трудно — послушать слово и открыть подсказку.</p>
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/piramidki-slov/">Слоговые пирамидки</a> — слово растёт по одной букве.</li>
          <li><a href="/pechat/slogi/">Слоговые таблицы и карточки</a> — склады и слоги для вырезания.</li>
          <li><a href="/trenazher-sliyaniya/">«Тянем дорожку»</a> — онлайн-тренажёр слияния слогов.</li>
          <li><a href="/skazki/po-slogam/">Сказки по слогам</a> — первые тексты для самостоятельного чтения.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/parol-iz-slogov/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'секретный пароль из слогов, собери слово из последних слогов, слоговой анализ, задания для детей 5-7 лет, чтение по слогам, распечатать задания',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: PAROLI.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function paroliPages(site) {
  return [hubPage(site), ...PAROLI.map((s, idx) => sheetPage(site, s, idx))];
}
