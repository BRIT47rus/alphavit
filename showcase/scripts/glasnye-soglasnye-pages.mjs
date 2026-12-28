/* «Гласный или согласный?» (2026-12-21):
   /pechat/glasnye-i-soglasnye/ — хаб и 5 листов «распредели буквы по
   двум домикам». На сайте буква выбирается нажатием, затем нажимается
   домик «Гласные» или «Согласные» (js/glasnye-soglasnye.js): верная буква
   перелетает в домик, звучит название буквы и подсказка. Печатный лист А4 —
   цветной или чёрно-белый (переключатель у листа). Данные и проверка —
   src/data/glasnye-soglasnye.mjs. */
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
import { GS_SHEETS, GS_AUDIO, gsKind, validateGS } from '../src/data/glasnye-soglasnye.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/glasnye-i-soglasnye/';
const HUB_CRUMB = { name: 'Гласные и согласные', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio');

validateGS();

const letterAudio = (letter) => {
  const rel = GS_AUDIO[letter];
  if (!rel) return '';
  return fs.existsSync(path.join(AUDIO_DIR, rel + '.mp3')) ? `/audio/${rel}.mp3` : '';
};

/* ── Интерактивная часть (на сайте) ── */
const gameLetter = (letter, idx) => {
  const audio = letterAudio(letter);
  return `        <button class="gl-letter${idx === 0 ? ' is-active' : ''}" type="button" data-gl-letter data-letter="${esc(letter)}" data-kind="${gsKind(letter)}" data-say="${esc(letter)}"${audio ? ` data-audio="${audio}"` : ''} aria-pressed="${idx === 0 ? 'true' : 'false'}" aria-label="Буква ${esc(letter)}. Выбери домик">${esc(letter)}</button>`;
};

const gameBlock = (sheet) => {
  const total = sheet.letters.length;
  const stars = sheet.letters.map(() => '<span class="gl-star" data-gl-star aria-hidden="true">☆</span>').join('');
  return `<div class="gl-game" data-gl>
      <div class="gl-stars" data-gl-stars role="img" aria-label="Разложено букв: 0 из ${total}">${stars}</div>
      <div class="pb-progress">
        <div class="pb-progress__track" role="progressbar" aria-label="Разложено букв" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0">
          <span class="pb-progress__fill" data-gl-fill></span>
        </div>
        <p class="pb-progress__text" data-gl-count>Разложено 0 из ${total}</p>
      </div>
      <div class="pb-fx" data-gl-fx aria-hidden="true"></div>
      <p class="gl-prompt" data-gl-prompt>Сейчас буква <b data-gl-current>${esc(sheet.letters[0])}</b>: выбери домик — гласные или согласные.</p>
      <div class="gl-bank" data-gl-bank role="group" aria-label="Буквы для распределения">
${sheet.letters.map(gameLetter).join('\n')}
      </div>
      <div class="gl-houses">
        <button class="gl-house gl-house--vowel" type="button" data-gl-house="vowel" aria-label="Домик гласных">
          <span class="gl-house__roof" aria-hidden="true"></span>
          <span class="gl-house__body">
            <span class="gl-house__sign">Гласные</span>
            <span class="gl-house__slots" data-gl-slots="vowel"></span>
          </span>
        </button>
        <button class="gl-house gl-house--consonant" type="button" data-gl-house="consonant" aria-label="Домик согласных">
          <span class="gl-house__roof" aria-hidden="true"></span>
          <span class="gl-house__body">
            <span class="gl-house__sign">Согласные</span>
            <span class="gl-house__slots" data-gl-slots="consonant"></span>
          </span>
        </button>
      </div>
      <div class="gl-controls">
        <button class="btn btn-cta" type="button" data-gl-hint>💡 Подсказка</button>
        <button class="btn btn--outline" type="button" data-gl-reset>↺ Заново</button>
        <p class="gl-hint">Нажми на букву, затем на домик. Гласные можно пропеть, а согласные встречают преграду.</p>
      </div>
      <p class="pb-status" data-gl-status role="status" aria-live="polite"></p>
      <div class="pb-win" data-gl-win hidden>
        <img class="pb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <p><b>Молодец!</b> Все буквы разобраны по домикам: гласные — в красном домике, согласные — в синем. Теперь можно печатать лист и расставить буквы ещё раз.</p>
      </div>
      <noscript><p class="subscribe__note">Игра с домиками работает с включённым JavaScript. Лист для печати — ниже на этой странице.</p></noscript>
    </div>`;
};

/* ── Печатный лист А4 ── */
const sheetHouse = (kind) => {
  const label = kind === 'vowel' ? 'ГЛАСНЫЕ' : 'СОГЛАСНЫЕ';
  const lines = Array.from({ length: 5 }, () => '          <span class="gl-sheet__line"><b></b></span>').join('\n');
  return `        <div class="gl-sheet__house gl-sheet__house--${kind}">
          <span class="gl-sheet__roof" aria-hidden="true"></span>
          <span class="gl-sheet__body">
            <span class="gl-sheet__sign">${label}</span>
            <span class="gl-sheet__lines">
${lines}
            </span>
          </span>
        </div>`;
};

const sheetBody = (sheet) => `      <div class="gl-sheet">
        <div class="gl-sheet__banner">
          <p class="gl-sheet__title">Гласный или согласный?</p>
          <p class="gl-sheet__sub">Распредели буквы по двум домикам.</p>
        </div>
        <div class="gl-sheet__bank">
${sheet.letters.map((l) => `          <span class="gl-sheet__letter">${esc(l)}</span>`).join('\n')}
        </div>
        <div class="gl-sheet__houses">
${sheetHouse('vowel')}
${sheetHouse('consonant')}
        </div>
        <p class="gl-sheet__foot">Гласные можно пропеть: А-О-У-И… Согласные встречают преграду: М, К, Р…</p>
      </div>`;

const variantSwitch = `<div class="gl-variant" role="group" aria-label="Вариант листа для печати">
        <span class="gl-variant__label">Лист для печати:</span>
        <button class="btn btn--outline is-active" type="button" data-gl-variant="color" aria-pressed="true">🎨 Цветной</button>
        <button class="btn btn--outline" type="button" data-gl-variant="bw" aria-pressed="false">✏️ Чёрно-белый</button>
      </div>`;

/* ── Страница листа ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${GS_SHEETS[idx - 1].slug}/` : '';
  const next = idx < GS_SHEETS.length - 1 ? `${BASE}${GS_SHEETS[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.short, url }];
  const title = `${sheet.title} — лист А4 | Буквоша`;
  const description = `Лист «${sheet.short}»: ${sheet.letters.length} букв — распредели по домикам «Гласные» и «Согласные». Онлайн с проверкой или печать А4, цветной и чёрно-белый.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Помоги буквам найти свой домик: гласные буквы посели в красный домик, согласные — в синий. На сайте выбери букву, затем нажми на домик — сайт проверит ответ и назовёт букву. ${esc(sheet.note)}</p>
      </div>

      <section class="section-card accent-edge--blue" aria-labelledby="game">
        <h2 id="game">Распредели на сайте</h2>
        <p class="pb-lead">Нажми на букву в рамке — она станет активной. Потом нажми на домик: «Гласные» или «Согласные». Если буква попала в свой домик, она перелетит туда, а сайт назовёт её. Когда все буквы разобраны — ты молодец!</p>
        ${gameBlock(sheet)}
        ${taskVoice('zadanie-gs', `Посмотри на буквы: ${sheet.letters.join(', ')}. Гласные поселяем в красный домик, согласные — в синий. Нажми на букву и перетащи её в домик или нажми на домик.`)}
      </section>

      ${extraSheet('houses', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${variantSwitch}
        ${sheetFrame('Гласные и согласные', sheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-glasnye-soglasnye`, 'Играть в «Буквоше»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься по листу</h2>
        <ol>
          <li><strong>Назови буквы.</strong> Прочитай вместе с ребёнком буквы в пунктирной рамке: ${esc(sheet.letters.join(', '))}.</li>
          <li><strong>Посели в домик.</strong> Гласную букву ребёнок вписывает в строчку домика «Гласные», согласную — в домик «Согласные». На сайте достаточно выбрать букву и нажать на домик.</li>
          <li><strong>Проверь себя.</strong> Гласные можно пропеть — голос не встречает преграды. Согласные произносятся с преградой: губы, зубы или язык мешают воздуху.</li>
        </ol>
        <p>Перед печатью переключите вариант листа: цветной или чёрно-белый. Чёрно-белый лист экономит краску — домики можно раскрасить карандашами: красный для гласных, синий для согласных.</p>
        <p class="subscribe__note">Все листы — на странице <a href="${BASE}">«Гласные и согласные»</a>. Другие задания на звуки — в разделе <a href="/pechat/logopediya/">«Логопедия»</a> и на странице <a href="/pechat/pervyj-zvuk/">«Определи первый звук»</a>.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие листы</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(GS_SHEETS[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все листы</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(GS_SHEETS[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    [BASE, 'Гласные и согласные: все листы', '5 листов с разными наборами букв'],
    ['/pechat/pervyj-zvuk/', 'Определи первый звук', 'назови картинку и запиши первую букву'],
    ['/pechat/tverdye-i-myagkie/', 'Твёрдый или мягкий?', 'согласные звуки в словах и слогах'],
    ['/pechat/logopediya/', 'Логопедия: все материалы', 'гимнастика, чистоговорки, слова и кружочки'],
  ])}`;

  return {
    url,
    dist: `pechat/glasnye-i-soglasnye/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `гласные и согласные, гласные и согласные буквы, распредели буквы по домикам, домики гласных и согласных, гласный или согласный звук, задания на буквы распечатать, логопедические задания а4, буквы ${sheet.letters.join(' ').toLowerCase()}`,
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/glasnye-soglasnye.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/glasnye-i-soglasnye/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Гласные и согласные: распредели буквы по домикам | Буквоша';
  const description = 'Гласные и согласные буквы для детей 4–7 лет: распредели буквы по двум домикам. 5 листов А4 с разными наборами букв — онлайн с проверкой и для печати.';
  const totalLetters = GS_SHEETS.reduce((sum, s) => sum + s.letters.length, 0);
  const cards = GS_SHEETS.map((s) => `          <li class="gl-card">
            <a class="gl-card__link" href="${BASE}${s.slug}/">
              <span class="gl-card__letters" aria-hidden="true">${s.letters.map((l) => `<span class="gl-card__chip">${esc(l)}</span>`).join('')}</span>
              <span class="gl-card__body">
                <b class="gl-card__title">${esc(s.short)}</b>
                <span class="gl-card__note">${esc(s.note)}</span>
                <span class="gl-card__meta">${s.letters.length} букв · онлайн и печать А4</span>
              </span>
            </a>
          </li>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel gl-hero">
        <h1>Гласные и согласные: распредели буквы по домикам</h1>
        <div class="gl-demo" role="img" aria-label="Пример: буквы А, О, У — в домике гласных, буквы М, К, Р — в домике согласных">
          <div class="gl-demo__house gl-demo__house--vowel">
            <span class="gl-demo__sign">Гласные</span>
            <span class="gl-demo__chips"><b>А</b><b>О</b><b>У</b></span>
          </div>
          <div class="gl-demo__house gl-demo__house--consonant">
            <span class="gl-demo__sign">Согласные</span>
            <span class="gl-demo__chips"><b>М</b><b>К</b><b>Р</b></span>
          </div>
        </div>
        <p class="lead">Два домика, два характера букв: гласные можно пропеть — голос звучит свободно, а согласные встречают преграду: губы, зубы или язык. Ребёнок смотрит на буквы в рамке и расселяет их по домикам.</p>
        <p class="lead">${GS_SHEETS.length} листов по ${GS_SHEETS[0].letters.length}–10 букв — ${totalLetters} букв для распределения. Можно играть прямо на сайте: выбери букву, нажми на домик — сайт проверит и назовёт букву; или распечатать лист А4 — цветной или чёрно-белый.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${GS_SHEETS[0].slug}/">Начать с разминки</a>
          <a class="btn btn--outline" href="#list">Все листы</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="list" aria-labelledby="list-title">
        <h2 id="list-title">Листы с буквами</h2>
        <ul class="gl-cards">
${cards}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p><strong>Гласные и согласные</strong> — первое большое открытие на пути к чтению. В русском алфавите 10 гласных букв (А, Е, Ё, И, О, У, Ы, Э, Ю, Я) и 21 согласная (без Ь и Ъ — они не обозначают звука). Гласные звуки можно тянуть и петь, а согласные произносятся с преградой.</p>
        <p>Задание с двумя домиками превращает скучную классификацию в игру: ребёнок сам выбирает, в какой домик поселить букву, сразу видит результат и запоминает характер каждой буквы. Это помогает на занятиях с логопедом, при подготовке к школе и в первом классе.</p>
        <p>Хотите продолжить на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <ol>
          <li><strong>Назовите буквы.</strong> Покажите буквы в пунктирной рамке и попросите ребёнка назвать их. На сайте нажмите на букву — сайт произнесёт её.</li>
          <li><strong>Распределите по домикам.</strong> Гласные поселяем в красный домик, согласные — в синий. На сайте выберите букву и нажмите на домик: верная буква перелетит в свой домик.</li>
          <li><strong>Проверьте себя.</strong> Попробуйте пропеть буквы из домика гласных: А-О-У-И… Согласные пропеть не получится — они встречают преграду.</li>
        </ol>
        <p>Перед печатью на странице листа переключите вариант: цветной или чёрно-белый. В чёрно-белом домики можно раскрасить карандашами, а лист А4 помещается на одну страницу.</p>
        <p class="subscribe__note">Совет: занимайтесь по 5–10 минут. Если ребёнок ошибся, не исправляйте сразу — предложите пропеть букву или произнести её вслух и услышать преграду.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/pervyj-zvuk/">Определи первый звук</a> — назови картинку и запиши первую букву слова.</li>
          <li><a href="/pechat/tverdye-i-myagkie/">Твёрдый или мягкий?</a> — учимся слышать твёрдые и мягкие согласные.</li>
          <li><a href="/pechat/parol-iz-pervyh-bukv/">Секретный пароль из первых букв</a> — первые буквы картинок складываются в слово.</li>
          <li><a href="/pechat/kruzhochki/">Логопедические кружочки</a> — закрашивай кружочки, называй слоги и картинки.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/glasnye-i-soglasnye/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'гласные и согласные, гласные и согласные буквы, распредели буквы по домикам, домики гласных и согласных, гласный или согласный, гласные и согласные задания распечатать, буквы для детей 4-7 лет, логопедические задания а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: GS_SHEETS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/glasnye-soglasnye.js" defer></script>\n'),
  };
};

export function glasnyeSoglasnyePages(site) {
  return [hubPage(site), ...GS_SHEETS.map((s, idx) => sheetPage(site, s, idx))];
}
