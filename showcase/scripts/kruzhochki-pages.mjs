/* «Логопедические кружочки» (2026-12-21):
   /pechat/kruzhochki/ — хаб и 4 листа по звукам Р, Л, С, Ш.
   Задание: «Закрашивай кружочки, называй слоги и картинки» — в строке
   6 кружочков с одним слогом и картинка, слово которой начинается с этого
   слога (ра-ра-ра... → ракета). На сайте кружочки закрашиваются нажатием
   (js/kruzhochki.js): слог и слово озвучиваются записью из /audio/, если она
   есть, иначе — синтезом речи. Печатный лист А4 — цветной или чёрно-белый
   (переключатель у листа; картинки — src/assets/kruzhochki). Данные и
   проверка — src/data/kruzhochki.mjs. */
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
import { KRUGI, SYLLABLE_AUDIO, validateKrugi } from '../src/data/kruzhochki.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/kruzhochki/';
const HUB_CRUMB = { name: 'Логопедические кружочки', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const IMG_DIR = path.join(ASSETS_DIR, 'kruzhochki');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio');

validateKrugi();

for (const sheet of KRUGI) {
  for (const row of sheet.rows) {
    for (const rel of [`${row.slug}.webp`, `bw/${row.slug}.webp`]) {
      if (!fs.existsSync(path.join(IMG_DIR, rel))) {
        throw new Error(`kruzhochki: нет картинки src/assets/kruzhochki/${rel}`);
      }
    }
  }
}

const audioUrl = (kind, name) => (
  fs.existsSync(path.join(AUDIO_DIR, kind, name + '.mp3')) ? `/audio/${kind}/${name}.mp3` : ''
);
const syllableAudio = (syllable) => audioUrl('slogi', SYLLABLE_AUDIO[syllable] || syllable);
const wordAudio = (slug) => audioUrl('words', slug);

// Слова в начале берём из текущего листа, остальные — из знакомых наборов картинок.
const listenSets = {
  С: ['sok', ['лиса', 'paroli/lisa'], ['колосок', 'paroli/kolosok'], 'sanki'],
  Л: [['молоко', 'words/moloko'], 'lampa', 'lodka', ['пчела', 'paroli/pchela']],
  Р: ['ryba', ['корова', 'paroli/korova'], 'raketa', ['гора', 'paroli/gora']],
};

function listeningGame(sheet) {
  const set = listenSets[sheet.sound];
  if (!set) return null;
  const words = set.map(item => {
    const row = sheet.rows.find(r => r.slug === item);
    const [word, image] = row ? [row.word, `kruzhochki/${row.slug}`] : item;
    const audio = wordAudio(image.split('/')[1]);
    const pos = word.indexOf(sheet.sound.toLowerCase());
    if (!audio || pos < 0 || !fs.existsSync(path.join(ASSETS_DIR, image + '.webp'))) {
      throw new Error(`Проверьте картинку, звук и запись слова «${word}»`);
    }
    const answer = `${esc(word.slice(0, pos))}<b>${sheet.sound}</b>${esc(word.slice(pos + 1))}`;
    return { word, image, audio, answer, pos };
  });
  const group = first => words.filter(w => (w.pos === 0) === first).map(w => w.answer).join(', ');
  return {
    names: words.map(w => w.word).join(', '),
    html: `        <h3 id="listen">Где слышится звук ${sheet.sound}?</h3>
        <p>Положите перед ребёнком карандаш. Нажмите на картинку и послушайте слово. Если звук ${sheet.sound} слышен сразу, коснитесь кончика карандаша. Если позже, покажите на середину. Теперь поменяйтесь ролями.</p>
        <div class="kz-listen">${words.map(w => `
          <button type="button" class="kz-pic" data-kz-listen data-audio="${w.audio}" aria-label="Послушать слово «${esc(w.word)}»">
            <img src="/img/${w.image}.webp" width="96" height="96" loading="lazy" alt="">
          </button>`).join('')}
        </div>
        <details class="disclosure">
          <summary>Проверить себя <span class="disclosure__chevron" aria-hidden="true">▾</span></summary>
          <div class="disclosure__body"><p>В начале — ${group(true)}. В середине — ${group(false)}.</p></div>
        </details>`,
  };
}

/* ── Интерактивная часть (на сайте) ── */
const gameRow = (row) => {
  const sylAudio = syllableAudio(row.syllable);
  const wAudio = wordAudio(row.slug);
  const circles = Array.from({ length: 6 }, (_, k) => (
    `              <button class="kz-circle" type="button" data-kz-circle data-say="${esc(row.syllable)}"${sylAudio ? ` data-audio="${sylAudio}"` : ''} aria-pressed="false" aria-label="Закрасить кружочек ${k + 1} и произнести слог ${esc(row.syllable)}"><span>${esc(row.syllable)}</span></button>`
  )).join('\n');
  return `        <div class="kz-row" data-kz-row data-syllable="${esc(row.syllable)}" data-word="${esc(row.word)}" role="group" aria-label="Слог ${esc(row.syllable)}, картинка: ${esc(row.word)}">
          <div class="kz-circles">
${circles}
          </div>
          <button class="kz-pic" type="button" data-kz-pic data-say="${esc(row.word)}"${wAudio ? ` data-audio="${wAudio}"` : ''} title="${esc(row.word)}" aria-label="Послушать слово ${esc(row.word)}">
            <img src="/img/kruzhochki/${row.slug}.webp" width="512" height="512" loading="lazy" decoding="async" alt="">
            <span class="kz-pic__icon" aria-hidden="true">🔊</span>
          </button>
        </div>`;
};

const gameBlock = (sheet) => {
  const total = sheet.rows.length * 6;
  const stars = sheet.rows.map(() => '<span class="kz-star" data-kz-star aria-hidden="true">☆</span>').join('');
  return `<div class="kz-game" data-kz>
      <div class="kz-stars" data-kz-stars role="img" aria-label="Готовых строк: 0 из ${sheet.rows.length}">${stars}</div>
      <div class="pb-progress">
        <div class="pb-progress__track" role="progressbar" aria-label="Закрашено кружочков" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0">
          <span class="pb-progress__fill" data-kz-fill></span>
        </div>
        <p class="pb-progress__text" data-kz-count>Закрашено 0 из ${total}</p>
      </div>
      <div class="pb-fx" data-kz-fx aria-hidden="true"></div>
      <div class="kz-list">
${sheet.rows.map(gameRow).join('\n')}
      </div>
      <div class="kz-controls">
        <button class="btn btn-cta kz-auto" type="button" data-kz-auto aria-pressed="false">▶ Пройти сам</button>
        <button class="btn btn--outline" type="button" data-kz-reset>↺ Сбросить кружочки</button>
        <p class="kz-hint">Нажимай на кружочки — они закрасятся, а сайт назовёт слог. Нажми на картинку, чтобы услышать слово.</p>
      </div>
      <p class="pb-status" data-kz-status role="status" aria-live="polite"></p>
      <div class="pb-win" data-kz-win hidden>
        <img class="pb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <p><b>Здорово!</b> Все кружочки закрашены. Пройди по строкам ещё раз: назови слог и картинку — и можно печатать лист.</p>
      </div>
      <noscript><p class="subscribe__note">Игра с кружочками работает с включённым JavaScript. Лист для печати — ниже на этой странице.</p></noscript>
    </div>`;
};

/* ── Печатный лист А4 ── */
const sheetRow = (row) => {
  const circles = Array.from({ length: 6 }, () => (
    `            <span class="kz-sheet__circle">${esc(row.syllable)}</span>`
  )).join('\n');
  return `        <div class="kz-sheet__row">
          <div class="kz-sheet__circles">
${circles}
          </div>
          <span class="kz-sheet__pics" aria-hidden="true">
            <img class="kz-sheet__pic kz-sheet__pic--color" src="/img/kruzhochki/${row.slug}.webp" width="512" height="512" loading="eager" decoding="async" alt="">
            <img class="kz-sheet__pic kz-sheet__pic--bw" src="/img/kruzhochki/bw/${row.slug}.webp" width="256" height="256" loading="eager" decoding="async" alt="">
          </span>
        </div>`;
};

const sheetBody = (sheet) => `      <div class="kz-sheet">
        <p class="kz-sheet__label">Логопед</p>
        <p class="kz-sheet__title">Закрашивай кружочки, называй слоги и картинки.</p>
        <div class="kz-sheet__rows">
${sheet.rows.map(sheetRow).join('\n')}
        </div>
        <p class="kz-sheet__dict">Словарь: ${esc(sheet.rows.map((r) => r.word).join(', '))}.</p>
      </div>`;

const variantSwitch = `<div class="kz-variant" role="group" aria-label="Вариант листа для печати">
        <span class="kz-variant__label">Лист для печати:</span>
        <button class="btn btn--outline is-active" type="button" data-kz-variant="color" aria-pressed="true">🎨 Цветной</button>
        <button class="btn btn--outline" type="button" data-kz-variant="bw" aria-pressed="false">✏️ Чёрно-белый — раскраска</button>
      </div>`;

/* ── Страница листа ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${KRUGI[idx - 1].slug}/` : '';
  const next = idx < KRUGI.length - 1 ? `${BASE}${KRUGI[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.title, url }];
  const title = `${sheet.title} — слоги и картинки, распечатать А4 | Буквоша`;
  const listening = listeningGame(sheet);
  const description = listening
    ? `Кружочки на звук ${sheet.sound}. Где слышится ${sheet.sound} в словах ${listening.names}? Послушайте картинки и повторите слоги. Игра онлайн и два варианта листа А4.`
    : `Логопедические кружочки на звук ${sheet.sound}: закрашивай кружочки слогов и называй картинки. ${sheet.rows.length} строк на листе А4 — цветной и чёрно-белый, занимайтесь онлайн или печатайте.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Логопедическая зарядка на звук ${esc(sheet.sound)}: называй слог, закрашивай кружочек за каждым повтором и подбирай картинки, которые начинаются с этого слога. ${esc(sheet.note)}</p>
        ${listening ? '<a class="btn btn--outline" href="#listen">Где слышится звук?</a>' : ''}
      </div>

      <section class="section-card accent-edge--gold" aria-labelledby="game">
        <h2 id="game">Поиграй на сайте</h2>
        <p class="pb-lead">Нажимай на кружочки: каждый закрашенный кружочек — один повтор слога. Нажми на картинку, чтобы услышать слово. Когда все 6 кружочков в строке закрашены, строка готова.</p>
        ${gameBlock(sheet)}
        ${taskVoice('zadanie-kz', `Закрашивай кружочки и называй слоги: ${[...new Set(sheet.rows.map((r) => r.syllable))].join(', ')}. Потом назови картинки: ${sheet.rows.map((r) => r.word).join(', ')}.`)}
      </section>

      ${extraSheet('circles', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${variantSwitch}
        ${sheetFrame('Логопедия', sheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-kruzhochki`, 'Играть в «Буквоше»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься по листу</h2>
        <ol>
          <li><strong>Назови слог.</strong> Взрослый показывает кружочек, ребёнок произносит слог: ${esc(sheet.rows[0].syllable)}-${esc(sheet.rows[0].syllable)}-${esc(sheet.rows[0].syllable)}…</li>
          <li><strong>Закрашивай кружочки.</strong> За каждый повтор — один кружочек. Все шесть закрашены — назови картинку справа: ${esc(sheet.rows[0].word)}.</li>
          <li><strong>Пройди все строки.</strong> Потом повтори слова по словарю внизу листа: ${esc(sheet.rows.map((r) => r.word).join(', '))}.</li>
        </ol>
${listening?.html || ''}
        <p>Перед печатью переключите вариант листа: цветной или чёрно-белый — его удобно раскрашивать карандашами. Чёрно-белый лист экономит краску и даёт ребёнку дополнительную игру.</p>
        <p class="subscribe__note">Все звуки — на странице <a href="${BASE}">«Логопедические кружочки»</a>. Другие материалы для речи — в разделе <a href="/pechat/logopediya/">«Логопедия»</a>.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие звуки</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(KRUGI[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все листы</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(KRUGI[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    [`/pechat/logopediya/chistogovorki-${sheet.soundSlug}/`, `Чистоговорки на звук ${sheet.sound}`, 'короткие рифмовки для закрепления'],
    [`/pechat/logopediya/slova-zvuk-${sheet.soundSlug}/`, `Слова со звуком ${sheet.sound}`, 'звук в начале, середине и конце слова'],
    ['/pechat/logopediya/', 'Логопедия: все материалы', 'гимнастика, чистоговорки, слова и пары звуков'],
    ['/pechat/parol-iz-pervyh-bukv/', 'Секретный пароль из первых букв', 'первые буквы картинок: санки, нос, ель, гриб → СНЕГ'],
  ])}`;

  return {
    url,
    dist: `pechat/kruzhochki/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `логопедические кружочки, автоматизация звука ${sheet.sound.toLowerCase()} в слогах, слоги и картинки, задания на звук ${sheet.sound.toLowerCase()} распечатать, логопедические задания а4, звук ${sheet.sound.toLowerCase()} слоги`,
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/kruzhochki.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/kruzhochki/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Логопедические кружочки: слоги и картинки — 4 листа | Буквоша';
  const description = 'Логопедические кружочки на звуки Р, Л, С и Ш: закрашивайте кружочки, называйте слоги и картинки. Четыре листа А4 — цветной и чёрно-белый, онлайн и для печати.';
  const totalRows = KRUGI.reduce((sum, s) => sum + s.rows.length, 0);
  const demo = `<p class="kz-demo" role="img" aria-label="Пример: шесть кружочков со слогом ра и картинка ракета">
          ${Array.from({ length: 6 }, () => '<span class="kz-demo__circle">ра</span>').join('')}
          <span class="kz-demo__arrow" aria-hidden="true">→</span>
          <img class="kz-demo__img" src="/img/kruzhochki/raketa.webp" width="128" height="128" loading="eager" decoding="async" alt="">
          <span class="kz-demo__word">ракета</span>
        </p>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel kz-hero">
        <h1>Логопедические кружочки: слоги и картинки</h1>
        ${demo}
        <p class="lead">Закрашивай кружочки, называй слоги и картинки: в каждой строке шесть кружочков с одним слогом и картинка, слово которой начинается с этого слога. Простая «речевая зарядка» для автоматизации звуков Р, Л, С и Ш.</p>
        <p class="lead">${KRUGI.length} листа по ${KRUGI[0].rows.length} строк — ${totalRows} слоговых дорожек со словами. Можно заниматься прямо на сайте с озвучкой или распечатать лист А4: цветной или чёрно-белый для раскрашивания.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${KRUGI[0].slug}/">Начать со звука ${esc(KRUGI[0].sound)}</a>
          <a class="btn btn--outline" href="#list">Все листы</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="list" aria-labelledby="list-title">
        <h2 id="list-title">Листы по звукам</h2>
        <ul class="pechat-links">
${KRUGI.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>${esc(s.note)} · ${s.rows.length} строк</span></a></li>`).join('\n')}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p>Кружочки помогают закрепить звук в слогах, а затем в словах: ребёнок многократно повторяет слог <strong>ра</strong>, <strong>ро</strong>, <strong>ру</strong> или <strong>ры</strong>, и каждый повтор отмечает закрашенным кружочком. Так занятие превращается в маленькую игру, а не в механическое повторение.</p>
        <p>Когда строка закрашена, ребёнок называет картинку: <strong>ракета</strong>, <strong>робот</strong>, <strong>рубашка</strong>. Слог из кружочков и начало слова совпадают — мозг сам связывает звук с буквами, а раскрашивание кружочков тренирует мелкую моторику и усидчивость.</p>
        <p>Хотите продолжить на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова со звуком.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <ol>
          <li><strong>Назовите слог.</strong> Покажите кружочек и попросите ребёнка произнести слог: ра-ра-ра… На сайте нажмите на кружочек — он закрасится, а сайт назовёт слог.</li>
          <li><strong>Закрашивайте кружочки.</strong> Один повтор — один кружочек. Шесть кружочков в строке закрашены — назовите картинку справа: ракета.</li>
          <li><strong>Повторите слова.</strong> Пройдите все шесть строк листа, затем назовите слова по словарю внизу. Чёрно-белый вариант можно раскрасить карандашами.</li>
        </ol>
        <p>На сайте кружочки закрашиваются нажатием, слог и слово озвучиваются. Для печати переключите вариант листа на странице звука: цветной или чёрно-белый.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/logopediya/">Логопедия: гимнастика, чистоговорки и слова</a> — материалы для занятий речью дома.</li>
          <li><a href="/pechat/logopediya/chistogovorki-r/">Чистоговорки на звук Р</a> — короткие рифмовки для закрепления.</li>
          <li><a href="/pechat/parol-iz-pervyh-bukv/">Секретный пароль из первых букв</a> — первые буквы картинок складываются в новое слово.</li>
          <li><a href="/pechat/slogi/">Слоговые таблицы и карточки</a> — склады для чтения по строчкам и столбикам.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>

      <section class="section-card section-card--dark" aria-labelledby="note">
        <h2 id="note">Важно знать</h2>
        <p>Кружочки — для домашних занятий и «речевой зарядки». Они не заменяют логопеда: если звук не получается после месяца занятий, ребёнку больше 5,5–6 лет или вас что-то беспокоит — покажите ребёнка специалисту.</p>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/kruzhochki/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'логопедические кружочки, закрашивай кружочки называй слоги и картинки, автоматизация звуков в слогах, задания на звук р л с ш, логопедические задания распечатать а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: KRUGI.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function kruzhochkiPages(site) {
  return [hubPage(site), ...KRUGI.map((s, idx) => sheetPage(site, s, idx))];
}
