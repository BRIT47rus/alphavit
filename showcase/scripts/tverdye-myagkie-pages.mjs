/* «Твёрдый или мягкий?» (2026-12-21): /pechat/tverdye-i-myagkie/ — хаб и
   6 листов. Первые 5 листов — слова с картинками: определи первый согласный
   звук и отметь «Т» (твёрдый) или «М» (мягкий). Шестой лист — слоги-близнецы
   (МА—МЯ, ЛО—ЛЁ…). На сайте ребёнок нажимает на картинку (слово звучит) и
   выбирает Т или М; верный ответ отмечает карточку (js/tverdye-myagkie.js).
   Печатный лист А4 — цветной или чёрно-белый. Данные и проверка —
   src/data/tverdye-myagkie.mjs. */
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
import { TM_SHEETS, validateTM } from '../src/data/tverdye-myagkie.mjs';
import { SYLLABLE_AUDIO } from '../src/data/kruzhochki.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/tverdye-i-myagkie/';
const HUB_CRUMB = { name: 'Твёрдый или мягкий?', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio');
const WORDS_DIR = path.join(AUDIO_DIR, 'words');
const SLOGI_DIR = path.join(AUDIO_DIR, 'slogi');

validateTM();

for (const sheet of TM_SHEETS) {
  for (const it of sheet.items) {
    if (it.kind === 'word' && !fs.existsSync(path.join(ASSETS_DIR, it.folder, it.slug + '.webp'))) {
      throw new Error(`tverdye-myagkie: нет картинки src/assets/${it.folder}/${it.slug}.webp`);
    }
  }
}

const wordAudio = (it) => (
  it.kind === 'word' && fs.existsSync(path.join(WORDS_DIR, it.audio + '.mp3'))
    ? `/audio/words/${it.audio}.mp3` : ''
);
/* Слог озвучивается той же записью из /audio/slogi, что и в игре. */
const syllableAudio = (it) => {
  if (it.kind !== 'syllable') return '';
  const key = it.text.toLowerCase();
  const name = SYLLABLE_AUDIO[key] || key;
  return fs.existsSync(path.join(SLOGI_DIR, name + '.mp3')) ? `/audio/slogi/${name}.mp3` : '';
};
const picUrl = (it) => `/img/${it.folder}/${it.slug}.webp`;
const answerName = (v) => (v === 'T' ? 'твёрдый' : 'мягкий');
const answerLetter = (v) => (v === 'T' ? 'Т' : 'М');
const itemWord = (it) => (it.kind === 'word' ? it.word : it.text);

/* ── Интерактивная часть (на сайте) ── */
const choicesHtml = (it) => `          <div class="tm-choices" role="group" aria-label="${it.kind === 'word' ? `Первый звук в слове ${esc(it.word)}` : `Согласный в слоге ${esc(it.text)}`}: твёрдый или мягкий?">
            <button class="tm-choice tm-choice--hard" type="button" data-tm-choice data-v="T" aria-label="Т — твёрдый согласный"><b>Т</b><span>твёрдый</span></button>
            <button class="tm-choice tm-choice--soft" type="button" data-tm-choice data-v="M" aria-label="М — мягкий согласный"><b>М</b><span>мягкий</span></button>
          </div>`;

const gameCard = (it, index) => {
  if (it.kind === 'syllable') {
    const audio = syllableAudio(it);
    return `        <div class="tm-card tm-card--syl" data-tm-card data-answer="${esc(it.answer)}" data-prompt="${esc(it.text)}" data-kind="syllable">
          <button class="tm-syl" type="button" data-tm-say data-say="${esc(it.text.toLowerCase())}"${audio ? ` data-audio="${audio}"` : ''} title="Послушать слог ${esc(it.text.toLowerCase())}" aria-label="Послушать слог ${esc(it.text.toLowerCase())}">${esc(it.text)}</button>
${choicesHtml(it)}
          <span class="tm-mark" data-tm-mark aria-hidden="true"></span>
        </div>`;
  }
  const audio = wordAudio(it);
  return `        <div class="tm-card" data-tm-card data-answer="${esc(it.answer)}" data-prompt="${esc(it.word)}" data-kind="word">
          <button class="tm-pic" type="button" data-tm-say data-say="${esc(it.word.toLowerCase())}"${audio ? ` data-audio="${audio}"` : ''} title="${esc(it.word)}" aria-label="Послушать слово ${esc(it.word)}">
            <img src="${picUrl(it)}" width="512" height="512" loading="lazy" decoding="async" alt="">
            <span class="tm-pic__icon" aria-hidden="true">🔊</span>
          </button>
          <span class="tm-word">${esc(it.word)}</span>
${choicesHtml(it)}
          <span class="tm-mark" data-tm-mark aria-hidden="true"></span>
        </div>`;
};

const gameBlock = (sheet) => {
  const total = sheet.items.length;
  const stars = sheet.items.map(() => '<span class="tm-star" data-tm-star aria-hidden="true">☆</span>').join('');
  return `<div class="tm-game" data-tm>
      <div class="tm-stars" data-tm-stars role="img" aria-label="Решено заданий: 0 из ${total}">${stars}</div>
      <div class="pb-progress">
        <div class="pb-progress__track" role="progressbar" aria-label="Решено заданий" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0">
          <span class="pb-progress__fill" data-tm-fill></span>
        </div>
        <p class="pb-progress__text" data-tm-count>Решено 0 из ${total}</p>
      </div>
      <div class="pb-fx" data-tm-fx aria-hidden="true"></div>
      <div class="tm-cards">
${sheet.items.map(gameCard).join('\n')}
      </div>
      <div class="tm-controls">
        <button class="btn btn-cta" type="button" data-tm-hint>💡 Подсказка</button>
        <button class="btn btn--outline" type="button" data-tm-reset>↺ Заново</button>
        <p class="tm-hint">Нажми на картинку — услышишь слово. Первый согласный звук твёрдый или мягкий? Выбери Т или М.</p>
      </div>
      <p class="pb-status" data-tm-status role="status" aria-live="polite"></p>
      <div class="pb-win" data-tm-win hidden>
        <img class="pb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <p><b>Здорово!</b> Все звуки определены: твёрдые и мягкие согласные больше не перепутаются. Теперь можно печатать лист и пройти его ещё раз.</p>
      </div>
      <noscript><p class="subscribe__note">Игра со звуками работает с включённым JavaScript. Лист для печати — ниже на этой странице.</p></noscript>
    </div>`;
};

/* ── Печатный лист А4 ── */
const sheetWordCard = (it) => `        <div class="tm-sheet__card">
          <img class="tm-sheet__img" src="${picUrl(it)}" width="512" height="512" loading="eager" decoding="async" alt="">
          <span class="tm-sheet__word">${esc(it.word)}</span>
          <span class="tm-sheet__marks" aria-hidden="true"><span class="tm-sheet__mark"><b>Т</b><i>твёрдый</i></span><span class="tm-sheet__mark"><b>М</b><i>мягкий</i></span></span>
        </div>`;

const sheetSylCard = (it) => `        <div class="tm-sheet__card tm-sheet__card--syl">
          <span class="tm-sheet__syl">${esc(it.text)}</span>
          <span class="tm-sheet__marks" aria-hidden="true"><span class="tm-sheet__mark"><b>Т</b><i>твёрдый</i></span><span class="tm-sheet__mark"><b>М</b><i>мягкий</i></span></span>
        </div>`;

const sheetBody = (sheet) => {
  const isSyl = sheet.items[0].kind === 'syllable';
  const sub = isSyl ? 'Прочитай слог и обведи Т или М: согласный твёрдый или мягкий?' : 'Назови слово и обведи Т или М: первый согласный твёрдый или мягкий?';
  const key = sheet.items.map((it) => `${itemWord(it)} — ${answerLetter(it.answer)}`).join(', ');
  return `      <div class="tm-sheet${isSyl ? ' tm-sheet--syl' : ''}">
        <div class="tm-sheet__banner">
          <p class="tm-sheet__title">Твёрдый или мягкий?</p>
          <p class="tm-sheet__sub">${sub}</p>
        </div>
        <div class="tm-sheet__grid">
${sheet.items.map((it) => (it.kind === 'syllable' ? sheetSylCard(it) : sheetWordCard(it))).join('\n')}
        </div>
        <p class="tm-sheet__hint">Т — твёрдый согласный, М — мягкий. Сравни начало слогов МА и МЯ. В МА звук М твёрдый, в МЯ — мягкий.</p>
        <p class="tm-sheet__key">Ответы для взрослых: ${esc(key)}.</p>
      </div>`;
};

const variantSwitch = `<div class="tm-variant" role="group" aria-label="Вариант листа для печати">
        <span class="tm-variant__label">Лист для печати:</span>
        <button class="btn btn--outline is-active" type="button" data-tm-variant="color" aria-pressed="true">🎨 Цветной</button>
        <button class="btn btn--outline" type="button" data-tm-variant="bw" aria-pressed="false">✏️ Чёрно-белый — раскраска</button>
      </div>`;

/* ── Страница листа ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${TM_SHEETS[idx - 1].slug}/` : '';
  const next = idx < TM_SHEETS.length - 1 ? `${BASE}${TM_SHEETS[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.short, url }];
  const isSyl = sheet.items[0].kind === 'syllable';
  const pairs = {
    'pary-p-i-b': {
      names: 'П и Б',
      question: 'Почему в слове «пальто» первый звук твёрдый, хотя есть мягкий знак?',
      explanation: 'Произнесите по очереди «пальто» и «пирог». В начале слышны твёрдый П и мягкий П. В слове «пальто» мягкий знак стоит сразу после Л и показывает мягкость именно этого звука.',
      practice: 'Положите слева картинку с пальто, справа — с пирогом. Куда положить перо и поле? Затем сравните первые звуки в словах «барабан» и «бизон» и найдите каждому пару по твёрдости.',
    },
    'pary-r-i-k': {
      names: 'Р и К',
      question: 'Почему в слове «книга» первый звук твёрдый, хотя есть И?',
      explanation: 'Сравните «кит» и «книга». В первом слове И стоит сразу после К, поэтому слышится мягкий К. В слове «книга» за К идёт Н. Мягко звучит Н, а К остаётся твёрдым.',
      practice: 'Разделите лист пополам. Слева нарисуйте ракету, справа — реку. На какой стороне окажется рис, если искать похожее начало? Распределите так же кран, кита и книгу по твёрдости первого звука.',
    },
  };
  const pair = pairs[sheet.slug];
  const title = pair ? `Твёрдые и мягкие звуки ${pair.names} — 6 слов с картинками | Буквоша` : `${sheet.title} — лист А4 | Буквоша`;
  const description = pair
    ? `${pair.question} Сравните звуки ${pair.names} в шести словах. Послушайте, выберите Т или М и распечатайте лист А4.`
    : isSyl
    ? 'Лист «Слоги-близнецы»: прочитай слоги МА—МЯ, ЛО—ЛЁ, НУ—НЮ и отметь, твёрдый согласный или мягкий. 12 заданий онлайн с проверкой или печать А4.'
    : `Лист «${sheet.short}»: определи первый согласный звук в словах (${sheet.items.slice(0, 3).map((it) => it.word.toLowerCase()).join(', ')}…) и отметь Т или М. Онлайн с проверкой или печать А4.`;
  const lead = isSyl
    ? 'Сначала произнеси МА, потом МЯ. В первом слоге звук М твёрдый, во втором — мягкий. Прочитай остальные слоги и выбери Т или М. На этом листе подсказка — гласная буква, которая стоит сразу за согласной.'
    : `Назови слово на картинке, прислушайся к первому согласному звуку и обведи нужную букву: Т — если звук твёрдый, М — если мягкий. На сайте нажми на картинку, чтобы услышать слово, и выбери Т или М. ${esc(sheet.note)}`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">${lead}</p>
      </div>

      <section class="section-card accent-edge--purple" aria-labelledby="game">
        <h2 id="game">Определи на сайте</h2>
        <p class="pb-lead">Нажми на картинку (или слог) — сайт назовёт слово. Затем выбери «Т — твёрдый» или «М — мягкий». Верный ответ загорится на карточке, а прогресс пойдёт вперёд!</p>
        ${gameBlock(sheet)}
        ${taskVoice('zadanie-tm-pary', sheet.items[0].kind === 'syllable'
          ? `Прочитай слоги: ${sheet.items.map((it) => it.text.toLowerCase()).join(', ')}. Послушай согласный в каждом слоге. Твёрдый — Т, мягкий — М.`
          : `Назови картинки: ${sheet.items.map((it) => it.word.toLowerCase()).join(', ')}. Послушай первый согласный звук в каждом слове. Твёрдый — Т, мягкий — М.`)}
      </section>

      ${extraSheet('soft', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${variantSwitch}
        ${sheetFrame('Твёрдый или мягкий', sheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-tverdye-myagkie`, 'Играть в «Буквоше»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься по листу</h2>
        <ol>
          <li><strong>${isSyl ? 'Прочитай слог.' : 'Назови картинку.'}</strong> Начните с первой пары. Произнесите по очереди «${esc(itemWord(sheet.items[0]).toLowerCase())}» и «${esc(itemWord(sheet.items[1]).toLowerCase())}».</li>
          <li><strong>Послушай первый согласный.</strong> Произнесите слово вместе, выделяя первый звук. Твёрдый он или мягкий? Обведите Т или М на листе, а на сайте нажмите нужную кнопку.</li>
          <li><strong>Сравни с образцом.</strong> В МА первый звук твёрдый, в МЯ — мягкий. Если трудно услышать разницу, повторите пару медленно. Проверьте ответы по строке для взрослых.</li>
        </ol>
${pair ? `        <h3>Две группы слов</h3>
        <p>${esc(pair.practice)}</p>
        <details class="disclosure">
          <summary>${esc(pair.question)} <span class="disclosure__chevron" aria-hidden="true">▾</span></summary>
          <div class="disclosure__body">
            <p>${esc(pair.explanation)}</p>
            <p>Твёрдый звук в начале — ${sheet.items.filter(i => i.answer === 'T').map(i => esc(i.word.toLowerCase())).join(', ')}.</p>
            <p>Мягкий звук в начале — ${sheet.items.filter(i => i.answer === 'M').map(i => esc(i.word.toLowerCase())).join(', ')}.</p>
          </div>
        </details>` : ''}
        <p>Перед печатью переключите вариант листа: цветной или чёрно-белый. В чёрно-белом картинки становятся контурными — их можно раскрасить, а лист А4 помещается на одну страницу.</p>
        <p class="subscribe__note">Все листы — на странице <a href="${BASE}">«Твёрдый или мягкий?»</a>. Больше о звуках — в статье <a href="/poleznoe/tverdye-i-myagkie-soglasnye/">«Твёрдые и мягкие согласные»</a> и в разделе <a href="/pechat/logopediya/">«Логопедия»</a>.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие листы</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(TM_SHEETS[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все листы</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(TM_SHEETS[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    [BASE, 'Твёрдый или мягкий: все листы', '5 листов со словами и лист со слогами'],
    ['/pechat/glasnye-i-soglasnye/', 'Гласные и согласные', 'распредели буквы по двум домикам'],
    ['/pechat/pervyj-zvuk/', 'Определи первый звук', 'назови картинку и запиши первую букву'],
    ['/poleznoe/tverdye-i-myagkie-soglasnye/', 'Твёрдые и мягкие согласные', 'как объяснить ребёнку правило'],
  ])}`;

  return {
    url,
    dist: `pechat/tverdye-i-myagkie/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `твёрдый или мягкий, твёрдые и мягкие согласные, определи твёрдый мягкий звук, согласные звуки задания, первые согласные звуки, задания для дошкольников распечатать, лист а4${isSyl ? ', слоги твёрдые мягкие, ма мя ло лё' : ''}`,
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/tverdye-myagkie.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/tverdye-i-myagkie/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Твёрдый или мягкий? Согласные звуки: листы А4 | Буквоша';
  const description = 'Твёрдые и мягкие согласные для детей: определи первый звук в слове и отметь Т или М. 5 листов с картинками и лист со слогами — онлайн и печать А4.';
  const totalTasks = TM_SHEETS.reduce((sum, s) => sum + s.items.length, 0);
  const demoItems = [
    { word: 'Море', v: 'T', img: '/img/paroli/more.webp' },
    { word: 'Медведь', v: 'M', img: '/img/pervye-bukvy/medved.webp' },
  ].map((d) => (
    `<span class="tm-demo__card"><img src="${d.img}" width="96" height="96" loading="eager" decoding="async" alt=""><b>${d.word}</b><i class="tm-demo__mark tm-demo__mark--${d.v === 'T' ? 'hard' : 'soft'}">${answerLetter(d.v)}</i></span>`
  )).join('');
  const cards = TM_SHEETS.map((s) => {
    const isSyl = s.items[0].kind === 'syllable';
    const preview = isSyl
      ? `<span class="tm-hub-card__pics tm-hub-card__pics--syl" aria-hidden="true">${s.items.slice(0, 6).map((it) => `<b>${esc(it.text)}</b>`).join('')}</span>`
      : `<span class="tm-hub-card__pics" aria-hidden="true">${s.items.slice(0, 3).map((it) => `<img src="${picUrl(it)}" width="96" height="96" loading="lazy" decoding="async" alt="">`).join('')}</span>`;
    return `          <li class="tm-hub-card">
            <a class="tm-hub-card__link" href="${BASE}${s.slug}/">
              ${preview}
              <span class="tm-hub-card__body">
                <b class="tm-hub-card__title">${esc(s.short)}</b>
                <span class="tm-hub-card__note">${esc(s.note)}</span>
                <span class="tm-hub-card__meta">${s.items.length} ${isSyl ? 'слогов' : 'заданий'} · онлайн и печать А4</span>
              </span>
            </a>
          </li>`;
  }).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel tm-hero">
        <h1>Твёрдый или мягкий? Твёрдые и мягкие согласные</h1>
        <div class="tm-demo" role="img" aria-label="Пример: море — первый звук [м] твёрдый, медведь — первый звук [м'] мягкий">${demoItems}</div>
        <p class="lead">Один и тот же согласный может звучать твёрдо или мягко: <strong>м</strong> в слове «море» — твёрдый, а <strong>мь</strong> в слове «медведь» — мягкий. Ребёнок называет картинку, слушает первый согласный звук и отмечает «Т» или «М».</p>
        <p class="lead">${TM_SHEETS.length} листов: 5 листов со словами и картинками по 6 заданий и лист «Слоги-близнецы» на 12 слогов — всего ${totalTasks} заданий. Можно играть прямо на сайте с озвучкой или распечатать лист А4 — цветной или чёрно-белый.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${TM_SHEETS[0].slug}/">Начать с пар М и Л</a>
          <a class="btn btn--outline" href="#list">Все листы</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="list" aria-labelledby="list-title">
        <h2 id="list-title">Листы со словами и слогами</h2>
        <ul class="tm-hub-cards">
${cards}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p><strong>Твёрдые и мягкие согласные</strong> — важная тема перед школой и в первом классе. Мягкость согласного на письме обозначают гласные <strong>Е, Ё, И, Ю, Я</strong> или мягкий знак, а твёрдость — гласные <strong>А, О, У, Ы, Э</strong>. На слух мягкий звук звучит нежнее, «улыбается».</p>
        <p>Чтобы не путать букву и звук, мы начинаем со слов: ребёнок слышит первый согласный в знакомом слове и определяет, твёрдый он или мягкий. Лист «Слоги-близнецы» закрепляет правило: <strong>МА</strong> — твёрдо, <strong>МЯ</strong> — мягко, <strong>ЛО</strong> — твёрдо, <strong>ЛЁ</strong> — мягко.</p>
        <p>Хотите продолжить на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <ol>
          <li><strong>Назовите слово.</strong> Покажите картинку и попросите назвать слово. На сайте нажмите на картинку — слово прозвучит.</li>
          <li><strong>Послушайте первый согласный.</strong> Произнесите первый звук отдельно: [м] в слове «море» звучит твёрдо, [м'] в слове «медведь» — мягко. Обведите Т или М на листе.</li>
          <li><strong>Закрепите со слогами.</strong> На листе «Слоги-близнецы» прочитайте пары МА—МЯ, ЛО—ЛЁ, НУ—НЮ, РА—РЯ, СЫ—СИ, ТО—ТЁ и отметьте твёрдость или мягкость.</li>
        </ol>
        <p>Перед печатью на странице листа переключите вариант: цветной или чёрно-белый. В чёрно-белом картинки можно раскрасить, а лист А4 помещается на одну страницу.</p>
        <p class="subscribe__note">Совет: занимайтесь по 5–10 минут. Если ребёнок ошибается, попросите произнести звук несколько раз и сравните его со звуком в паре: М — Мь, Л — Ль, Р — Рь.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/poleznoe/tverdye-i-myagkie-soglasnye/">Твёрдые и мягкие согласные</a> — статья-объяснение для родителей.</li>
          <li><a href="/pechat/glasnye-i-soglasnye/">Гласные и согласные: домики с буквами</a> — распредели буквы по двум домикам.</li>
          <li><a href="/pechat/pervyj-zvuk/">Определи первый звук</a> — назови картинку и запиши первую букву.</li>
          <li><a href="/pechat/kruzhochki/">Логопедические кружочки</a> — слоги и картинки на звуки Р, Л, С и Ш.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/tverdye-i-myagkie/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'твёрдый или мягкий, твёрдые и мягкие согласные, твёрдые и мягкие звуки, определи твёрдый мягкий согласный, согласные звуки задания, задания для дошкольников распечатать, слоги твёрдые мягкие, лист а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: TM_SHEETS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/tverdye-myagkie.js" defer></script>\n'),
  };
};

export function tverdyeMyagkiePages(site) {
  return [hubPage(site), ...TM_SHEETS.map((s, idx) => sheetPage(site, s, idx))];
}
