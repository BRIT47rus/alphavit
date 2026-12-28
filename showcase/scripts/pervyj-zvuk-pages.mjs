/* «Определи первый звук» (2026-12-21): /pechat/pervyj-zvuk/ — хаб и 6 листов
   по 6 картинок. Задание: назвать картинку и записать первую букву (первый
   звук). На сайте у каждой карточки 4 буквы-варианта: верная заполняет
   окошко, слово озвучивается (js/pervyj-zvuk.js). Печатный лист А4 — сетка
   3×2, цветной или чёрно-белый (переключатель у листа). Данные и проверка —
   src/data/pervyj-zvuk.mjs. */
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
import { PZ_SHEETS, pzOptions, validatePZ } from '../src/data/pervyj-zvuk.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/pervyj-zvuk/';
const HUB_CRUMB = { name: 'Определи первый звук', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio', 'words');
const ZVUKI_DIR = path.join(ASSETS_DIR, 'audio', 'zvuki');
/* Звук буквы (согласной/гласной), а не её название: звучит перед словом.
   Для Б, В, Д, И записи звука пока нет - берём название буквы из bukvi/. */
const LETTER_SOUND = {
  'А': 'zvuki/a', 'О': 'zvuki/o', 'У': 'zvuki/u', 'И': 'bukvi/i',
  'Б': 'bukvi/b', 'В': 'bukvi/v', 'Г': 'zvuki/g', 'Д': 'bukvi/d', 'З': 'zvuki/ze',
  'К': 'zvuki/ka', 'Л': 'zvuki/l', 'М': 'zvuki/m', 'Н': 'zvuki/n', 'П': 'zvuki/pe',
  'Р': 'zvuki/r', 'С': 'zvuki/s', 'Т': 'zvuki/t', 'Х': 'zvuki/kh', 'Ц': 'zvuki/ts', 'Ш': 'zvuki/sh',
};
const letterSoundAttr = (letter) => {
  const rel = LETTER_SOUND[letter];
  if (!rel) return '';
  const file = path.join(path.dirname(ZVUKI_DIR), rel + '.mp3');
  return fs.existsSync(file) ? ` data-sound="/audio/${rel}.mp3"` : '';
};

validatePZ();

for (const sheet of PZ_SHEETS) {
  for (const it of sheet.items) {
    if (!fs.existsSync(path.join(ASSETS_DIR, it.folder, it.slug + '.webp'))) {
      throw new Error(`pervyj-zvuk: нет картинки src/assets/${it.folder}/${it.slug}.webp`);
    }
  }
}

const wordAudio = (it) => (
  fs.existsSync(path.join(AUDIO_DIR, it.audio + '.mp3')) ? `/audio/words/${it.audio}.mp3` : ''
);

/** Детерминированно переставляем варианты, чтобы верная буква не была первой. */
const optionsFor = (it, index) => {
  const base = pzOptions(it, index);
  if (base.length !== 4) return base;
  const shift = (index * 3 + 1) % 4;
  return base.slice(shift).concat(base.slice(0, shift));
};

/* ── Интерактивная часть (на сайте) ── */
const gameCard = (it, index) => {
  const audio = wordAudio(it);
  const options = optionsFor(it, index);
  return `        <div class="pz-card" data-pz-card data-answer="${esc(it.letter)}" data-word="${esc(it.word)}">
          <button class="pz-pic" type="button" data-pz-say data-say="${esc(it.word)}"${audio ? ` data-audio="${audio}"` : ''} title="${esc(it.word)}" aria-label="Послушать слово ${esc(it.word)}">
            <img src="/img/${it.folder}/${it.slug}.webp" width="512" height="512" loading="lazy" decoding="async" alt="">
            <span class="pz-pic__icon" aria-hidden="true">🔊</span>
          </button>
          <span class="pz-answer" data-pz-answer aria-hidden="true"></span>
          <div class="pz-options" role="group" aria-label="Выбери первую букву слова ${esc(it.word)}">
${options.map((l) => `            <button class="pz-option" type="button" data-pz-option data-letter="${esc(l)}"${letterSoundAttr(l)}>${esc(l)}</button>`).join('\n')}
          </div>
        </div>`;
};

const gameBlock = (sheet) => {
  const total = sheet.items.length;
  const stars = sheet.items.map(() => '<span class="pz-star" data-pz-star aria-hidden="true">☆</span>').join('');
  const cards = [];
  sheet.items.forEach((it, index) => cards.push(gameCard(it, index)));
  return `<div class="pz-game" data-pz>
      <div class="pz-stars" data-pz-stars role="img" aria-label="Решено карточек: 0 из ${total}">${stars}</div>
      <div class="pb-progress">
        <div class="pb-progress__track" role="progressbar" aria-label="Решено карточек" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0">
          <span class="pb-progress__fill" data-pz-fill></span>
        </div>
        <p class="pb-progress__text" data-pz-count>Решено 0 из ${total}</p>
      </div>
      <div class="pb-fx" data-pz-fx aria-hidden="true"></div>
      <div class="pz-cards">
${cards.join('\n')}
      </div>
      <div class="pz-controls">
        <button class="btn btn-cta" type="button" data-pz-hint>💡 Подсказка</button>
        <button class="btn btn--outline" type="button" data-pz-reset>↺ Заново</button>
        <p class="pz-hint">Нажми на картинку — услышишь слово. Выбери первую букву слова: она появится в окошке.</p>
      </div>
      <p class="pb-status" data-pz-status role="status" aria-live="polite"></p>
      <div class="pb-win" data-pz-win hidden>
        <img class="pb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <p><b>Здорово!</b> Все первые звуки найдены. Пройди по картинкам ещё раз и назови первую букву каждого слова — и можно печатать лист.</p>
      </div>
      <noscript><p class="subscribe__note">Игра с картинками работает с включённым JavaScript. Лист для печати — ниже на этой странице.</p></noscript>
    </div>`;
};

/* ── Печатный лист А4 ── */
const sheetCard = (it) => `        <div class="pz-sheet__card">
          <img class="pz-sheet__img" src="/img/${it.folder}/${it.slug}.webp" width="512" height="512" loading="eager" decoding="async" alt="">
          <span class="pz-sheet__box" aria-hidden="true"></span>
        </div>`;

const sheetBody = (sheet) => `      <div class="pz-sheet">
        <div class="pz-sheet__banner">
          <p class="pz-sheet__title">Определи первый звук</p>
          <p class="pz-sheet__sub">Назови картинку и запиши первую букву.</p>
        </div>
        <div class="pz-sheet__grid">
${sheet.items.map(sheetCard).join('\n')}
        </div>
        <p class="pz-sheet__key">Ответы для взрослых: ${esc(sheet.items.map((it) => it.letter).join(', '))}.</p>
      </div>`;

const variantSwitch = `<div class="pz-variant" role="group" aria-label="Вариант листа для печати">
        <span class="pz-variant__label">Лист для печати:</span>
        <button class="btn btn--outline is-active" type="button" data-pz-variant="color" aria-pressed="true">🎨 Цветной</button>
        <button class="btn btn--outline" type="button" data-pz-variant="bw" aria-pressed="false">✏️ Чёрно-белый — раскраска</button>
      </div>`;

const picUrl = (it) => `/img/${it.folder}/${it.slug}.webp`;

/* ── Страница листа ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${PZ_SHEETS[idx - 1].slug}/` : '';
  const next = idx < PZ_SHEETS.length - 1 ? `${BASE}${PZ_SHEETS[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.short, url }];
  const title = `${sheet.title} — лист А4 | Буквоша`;
  const description = `Лист «${sheet.short}»: назови картинку и запиши первую букву — ${sheet.items.map((it) => it.word.toLowerCase()).join(', ')}. Онлайн с проверкой или печать А4, цветной и чёрно-белый.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Посмотри на картинку, назови слово вслух и определи, с какого звука оно начинается. Запиши первую букву в окошко. На сайте выбери букву из четырёх вариантов — правильная сразу появится в окошке. ${esc(sheet.note)}</p>
      </div>

      <section class="section-card accent-edge--gold" aria-labelledby="game">
        <h2 id="game">Определи на сайте</h2>
        <p class="pb-lead">Нажми на картинку — сайт назовёт слово. Затем выбери первую букву слова: если ответ верный, буква появится в окошке, а карточка загорится звёздочкой. Все шесть карточек решены — ты молодец!</p>
        ${gameBlock(sheet)}
        ${taskVoice('zadanie-pz', `Посмотри на картинки: ${sheet.items.map((it) => it.word.toLowerCase()).join(', ')}. Назови каждую и выбери первую букву слова. Нажми на букву: сначала услышишь её звук, потом слово.`)}
      </section>

      ${extraSheet('first', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${variantSwitch}
        ${sheetFrame('Первый звук', sheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-pervyj-zvuk`, 'Играть в «Буквоше»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься по листу</h2>
        <ol>
          <li><strong>Рассмотри картинку.</strong> Взрослый показывает картинку и просит назвать слово: ${esc(sheet.items[0].word.toLowerCase())}, ${esc(sheet.items[1].word.toLowerCase())}…</li>
          <li><strong>Выдели первый звук.</strong> Ребёнок произносит первый звук и называет букву, которая его обозначает. В окошке под картинкой нужно написать эту букву.</li>
          <li><strong>Проверь ответы.</strong> Ответы для взрослых напечатаны внизу листа. На сайте правильность проверяется нажатием: неверная буква исчезает, а верная встаёт в окошко.</li>
        </ol>
        <p>Перед печатью переключите вариант листа: цветной или чёрно-белый. В чёрно-белом картинки становятся контурными — их можно раскрасить карандашами, а лист А4 помещается на одну страницу.</p>
        <p class="subscribe__note">Все листы — на странице <a href="${BASE}">«Определи первый звук»</a>. Другие задания на звуки — в разделе <a href="/pechat/glasnye-i-soglasnye/">«Гласные и согласные»</a>, <a href="/pechat/tverdye-i-myagkie/">«Твёрдый или мягкий?»</a> и <a href="/pechat/logopediya/">«Логопедия»</a>.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие листы</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(PZ_SHEETS[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все листы</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(PZ_SHEETS[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    [BASE, 'Определи первый звук: все листы', '6 листов по 6 картинок — онлайн и печать А4'],
    ['/pechat/glasnye-i-soglasnye/', 'Гласные и согласные', 'распредели буквы по двум домикам'],
    ['/pechat/tverdye-i-myagkie/', 'Твёрдый или мягкий?', 'согласные звуки в словах и слогах'],
    ['/pechat/parol-iz-pervyh-bukv/', 'Секретный пароль из первых букв', 'первые буквы картинок: санки, нос, ель, гриб → СНЕГ'],
  ])}`;

  return {
    url,
    dist: `pechat/pervyj-zvuk/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `определи первый звук, первая буква слова, назови картинку и запиши первый звук, первый звук задания, гласные и согласные звуки, задания для дошкольников распечатать, лист а4, слова ${sheet.items.map((it) => it.word.toLowerCase()).join(', ')}`,
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pervyj-zvuk.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/pervyj-zvuk/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Определи первый звук: картинки и первая буква | Буквоша';
  const description = 'Определи первый звук по картинке: назови слово и запиши первую букву. 6 листов А4 по 6 заданий с картинками — онлайн с проверкой и для печати.';
  const totalTasks = PZ_SHEETS.reduce((sum, s) => sum + s.items.length, 0);
  const first = PZ_SHEETS[0];
  const demoItems = first.items.slice(0, 3).map((it) => (
    `<span class="pz-demo__item"><img src="${picUrl(it)}" width="96" height="96" loading="eager" decoding="async" alt=""><b>${esc(it.word)}</b><i>${esc(it.letter)}</i></span>`
  )).join('');
  const cards = PZ_SHEETS.map((s) => `          <li class="pz-hub-card">
            <a class="pz-hub-card__link" href="${BASE}${s.slug}/">
              <span class="pz-hub-card__pics" aria-hidden="true">${s.items.slice(0, 3).map((it) => `<img src="${picUrl(it)}" width="96" height="96" loading="lazy" decoding="async" alt="">`).join('')}</span>
              <span class="pz-hub-card__body">
                <b class="pz-hub-card__title">${esc(s.short)}</b>
                <span class="pz-hub-card__note">${esc(s.note)}</span>
                <span class="pz-hub-card__meta">${s.items.length} заданий · онлайн и печать А4</span>
              </span>
            </a>
          </li>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel pz-hero">
        <h1>Определи первый звук: назови картинку и запиши букву</h1>
        <div class="pz-demo" role="img" aria-label="Пример: арбуз начинается на А, дом — на Д, утка — на У">${demoItems}</div>
        <p class="lead">Ребёнок смотрит на картинку, называет слово вслух и определяет первый звук. На листе нужно записать первую букву в окошко, а на сайте — выбрать её из четырёх вариантов: верная буква сразу встанет в окошко, а слово можно послушать.</p>
        <p class="lead">${PZ_SHEETS.length} листов по ${first.items.length} картинок — ${totalTasks} заданий. В каждом слове первый звук и первая буква совпадают, поэтому задание отлично подходит для знакомства со звуковым анализом перед школой.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${first.slug}/">Начать с разминки</a>
          <a class="btn btn--outline" href="#list">Все листы</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="list" aria-labelledby="list-title">
        <h2 id="list-title">Листы с картинками</h2>
        <ul class="pz-hub-cards">
${cards}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p><strong>Первый звук</strong> — это то, с чего начинается слово, когда мы его произносим. Умение выделить первый звук — важная ступенька к чтению и письму: ребёнок учится слышать звуки в слове, а не только узнавать буквы.</p>
        <p>В этом задании первые звуки и буквы совпадают: <strong>Арбуз</strong> начинается на <strong>А</strong>, <strong>Дом</strong> — на <strong>Д</strong>, <strong>Утка</strong> — на <strong>У</strong>. Поэтому ребёнок может опираться и на слух, и на знание букв. Слова на Е, Ё, Ю, Я мы намеренно не брали: там первая буква обозначает два звука, и для первых занятий это сложнее.</p>
        <p>Хотите продолжить на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <ol>
          <li><strong>Назовите картинку.</strong> Попросите ребёнка назвать предмет на картинке. На сайте нажмите на картинку — слово прозвучит.</li>
          <li><strong>Выделите первый звук.</strong> Произнесите слово вместе, чуть выделяя первый звук: «А-а-арбуз», «Д-д-дом». Спросите: «С какого звука начинается слово?»</li>
          <li><strong>Запишите букву.</strong> На листе ребёнок пишет букву в окошке, на сайте — выбирает из четырёх вариантов. В конце проверьте ответы по строке для взрослых.</li>
        </ol>
        <p>Перед печатью на странице листа переключите вариант: цветной или чёрно-белый. В чёрно-белом картинки можно раскрасить, а лист А4 помещается на одну страницу.</p>
        <p class="subscribe__note">Совет: не торопите ребёнка. Если звук не слышится, пропойте или протяните его: «А-а-а», «М-м-м». Играйте по 5–10 минут.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/glasnye-i-soglasnye/">Гласные и согласные: домики с буквами</a> — распредели буквы по двум домикам.</li>
          <li><a href="/pechat/tverdye-i-myagkie/">Твёрдый или мягкий?</a> — определи характер согласного звука.</li>
          <li><a href="/pechat/parol-iz-pervyh-bukv/">Секретный пароль из первых букв</a> — первые буквы картинок складываются в новое слово.</li>
          <li><a href="/pechat/kruzhochki/">Логопедические кружочки</a> — слоги и картинки на звуки Р, Л, С и Ш.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/pervyj-zvuk/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'определи первый звук, первая буква слова, назови картинку и запиши первый звук, первый звук задания для дошкольников, звуковой анализ слова, задания на звуки распечатать, лист а4, картинки со словами',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: PZ_SHEETS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pervyj-zvuk.js" defer></script>\n'),
  };
};

export function pervyjZvukPages(site) {
  return [hubPage(site), ...PZ_SHEETS.map((s, idx) => sheetPage(site, s, idx))];
}
