/* «Волшебная буква» (2026-12-18): /pechat/volshebnaya-bukva/ — хаб и 9
   листов по 4 задания. Задание: добавить одну букву в начале слова, чтобы
   получилось новое слово: рот + К = крот, ель + М = мель. На каждом листе —
   интерактивная проверка на сайте (js/volshebnaya-bukva.js) и печатный лист
   А4 с ответами. Данные и проверка — src/data/volshebnaya-bukva.mjs;
   картинки — src/assets/volshebnaya-bukva (если файла нет, показывается
   эмодзи-заглушка). Озвучка: нажатие на картинку — слово-основа из
   /audio/words/<slug>.mp3 (если запись есть), победа — frazy/molodec.mp3;
   иначе синтез речи. */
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
import { VB_SHEETS, validateVolshebnayaBukva } from '../src/data/volshebnaya-bukva.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/volshebnaya-bukva/';
const HUB_CRUMB = { name: 'Волшебная буква', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const IMG_DIR = path.join(ASSETS_DIR, 'volshebnaya-bukva');
const IMG_EXT = ['.webp', '.png', '.jpg', '.jpeg'];
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio', 'words');

validateVolshebnayaBukva();

/* Озвучка слова-основы: файл в /audio/words, если он есть (slug = имя файла;
   у «ухи» в игре файл ukha.mp3 — транслит х→kh, как в bukvi/). */
const AUDIO_ALIAS = { uha: 'ukha' };
const wordAudio = (slug) => {
  const name = AUDIO_ALIAS[slug] || slug;
  return fs.existsSync(path.join(AUDIO_DIR, name + '.mp3')) ? `/audio/words/${name}.mp3` : '';
};

const imageExt = (slug) => IMG_EXT.find((ext) => fs.existsSync(path.join(IMG_DIR, slug + ext))) || '';

/* Картинка слова: рисованная из src/assets/volshebnaya-bukva, пока файла нет — эмодзи. */
const picture = (item) => {
  const ext = imageExt(item.slug);
  if (ext) {
    return `<img class="vb-pic__img" src="/img/volshebnaya-bukva/${item.slug}${ext}" width="512" height="512" alt="">`;
  }
  return `<span class="vb-emoji" aria-hidden="true">${item.emoji}</span>`;
};

const accepts = (item) => [
  { add: item.add, word: item.answer, emoji: item.resultEmoji },
  ...(item.alts || []),
];

/* Строка для data-ok: «К:крот:🐁|Г:грот:🕳️» — читает volshebnaya-bukva.js. */
const okAttr = (item) => accepts(item).map((a) => `${a.add}:${a.word}:${a.emoji}`).join('|');

/* ── Интерактивное задание (на сайте) ── */
const gameRow = (item, i) => {
  const more = item.alts && item.alts.length
    ? ' <span class="vb-hint__more">Есть и другие настоящие слова — попробуй!</span>'
    : '';
  const audio = wordAudio(item.slug);
  return `        <div class="vb-row" data-vb-row data-ok="${esc(okAttr(item))}" role="group" aria-label="Задание ${i + 1}: добавь букву к слову ${esc(item.w)}">
          <span class="vb-num" aria-hidden="true">${i + 1}</span>
          <div class="vb-pic" data-vb-say data-say="${esc(item.w)}"${audio ? ` data-audio="${audio}"` : ''} role="button" tabindex="0" title="Послушать слово ${esc(item.w)}" aria-label="Послушать слово ${esc(item.w)}">${picture(item)}<span class="vb-pic__icon" aria-hidden="true">🔊</span></div>
          <div class="vb-line">
            <div class="vb-input-wrap">
              <input class="vb-input" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="1" placeholder="?" data-vb-input aria-label="Буква перед словом ${esc(item.w)}">
              <span class="vb-mark" data-vb-mark aria-hidden="true"></span>
            </div>
            <span class="vb-word">${esc(item.w)}</span>
          </div>
          <p class="vb-result" data-vb-result hidden></p>
          <p class="vb-hint" data-vb-hint hidden>Подсказка: добавь букву <b>${esc(item.add)}</b> — получится <b>${esc(item.answer)}</b> ${item.resultEmoji}.${more}</p>
        </div>`;
};

const gameBlock = (sheet) => `<div class="vb-game" data-vb>
      <div class="vb-progress">
        <div class="vb-progress__track" role="progressbar" aria-label="Разгадано превращений" aria-valuemin="0" aria-valuemax="${sheet.items.length}" aria-valuenow="0">
          <span class="vb-progress__fill" data-vb-fill></span>
        </div>
        <p class="vb-progress__text" data-vb-count>Разгадано 0 из ${sheet.items.length}</p>
      </div>
      <div class="vb-fx" data-vb-fx aria-hidden="true"></div>
      <div class="vb-list vb-list--game">
${sheet.items.map(gameRow).join('\n')}
      </div>
      <div class="vb-tray js-only" data-vb-tray role="group" aria-label="Буквы для ответа"></div>
      <div class="vb-controls">
        <button class="btn btn-cta vb-controls__main" type="button" data-vb-check>✨ Проверить</button>
        <div class="vb-controls__aux">
          <button class="btn btn--outline" type="button" data-vb-hint-btn>💡 Подсказка</button>
          <button class="btn btn--outline" type="button" data-vb-reveal>👀 Показать ответы</button>
          <button class="btn btn--outline" type="button" data-vb-reset>↺ Заново</button>
        </div>
      </div>
      <p class="vb-status" data-vb-status role="status" aria-live="polite"></p>
      <div class="vb-win" data-vb-win hidden>
        <img class="vb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <p><b>Волшебство получилось!</b> Все слова превращены. Придумай своё превращение: возьми любое слово и добавь букву в начале.</p>
      </div>
      <noscript><p class="subscribe__note">Проверка работает с включённым JavaScript. Лист для печати с ответами — ниже на этой странице.</p></noscript>
    </div>`;

/* ── Печатный лист А4 ── */
const sheetCard = (item) => `        <div class="vb-card">
          <div class="vb-card__pic">${picture(item)}</div>
          <div class="vb-card__word"><span class="vb-blank" aria-hidden="true"></span><span class="vb-word">${esc(item.w)}</span></div>
        </div>`;

const keyPart = (item) => accepts(item).map((a) => `${a.word} (${a.add})`).join(' / ');

const sheetBody = (sheet) => `      <div class="vb-sheet">
        <div class="vb-banner">
          <p class="sheet__title">Добавь одну букву в начале — получится новое слово!</p>
        </div>
        <p class="sheet__sub">Например: ___ рот + К = крот. Подойдёт и другая буква, если получается настоящее слово: ___ рот + Г = грот.</p>
        <div class="vb-grid vb-grid--sheet">
${sheet.items.map(sheetCard).join('\n')}
        </div>
        <p class="vb-key">Ответы: ${esc(sheet.items.map(keyPart).join(' · '))}</p>
      </div>`;

/* ── Страница выпуска ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${VB_SHEETS[idx - 1].slug}/` : '';
  const next = idx < VB_SHEETS.length - 1 ? `${BASE}${VB_SHEETS[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.short, url }];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title}: 4 задания «добавь одну букву в начале — получится новое слово». Решайте на сайте с проверкой или печатайте лист А4 с ответами.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Волшебная буква: добавь одну букву в начале слова — и получится новое слово. Например, «рот» + К = «крот», а «ель» + М = «мель». Можно решить прямо на сайте или распечатать лист А4 — ${sheet.items.length} задания и ответы для проверки.</p>
      </div>

      <section class="section-card accent-edge--purple" aria-labelledby="game">
        <h2 id="game">Реши на сайте</h2>
        <p class="vb-lead">Посмотри на картинку, прочитай слово и впиши одну букву в окошко перед ним или нажми букву снизу. Например: «рот» + К = «крот». Подойдёт любое настоящее слово: к «рот» можно добавить и Г — получится «грот». Enter тоже проверяет.</p>
        ${gameBlock(sheet)}
        ${taskVoice('zadanie-vb', `Прочитай слова: ${sheet.items.map((it) => it.w).join(', ')}. Добавь к каждому слову одну букву в начале — получится новое слово.`)}
      </section>

      ${extraSheet('magic', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Волшебная буква', sheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-volshebnaya-bukva`, 'Играть в «Буквоше»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <ol>
          <li>Покажите ребёнку картинку и прочитайте слово: «рот».</li>
          <li>Спросите: «Какую букву нужно добавить в начале, чтобы получилось новое слово?» Например, букву <b>К</b> — получится <b>крот</b>.</li>
          <li>Попросите ребёнка объяснить значение нового слова.</li>
        </ol>
        <p>Подойдёт любое настоящее слово: «рот» + Г = <b>грот</b>, «ель» + Ц = <b>цель</b>. Если буква не подошла, окошко встряхнётся и откроется подсказка.</p>
        <p class="subscribe__note">Все выпуски — на странице <a href="${BASE}">«Волшебная буква»</a>. Распечатать лист можно кнопкой выше: в окне печати выберите принтер или «Сохранить как PDF».</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие выпуски</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(VB_SHEETS[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все выпуски</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(VB_SHEETS[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    ['/pechat/parol-iz-slogov/', 'Секретный пароль из слогов', 'последние слоги: Лиса + Халат = САЛАТ'],
    ['/pechat/piramidki-slov/', 'Слоговые пирамидки', 'слово растёт по буквам: К - КО - КОТ'],
    ['/pechat/slogi/', 'Слоговые таблицы и карточки', 'склады, карточки для вырезания'],
    ['/pechat/kartochki-svoi-slova/', 'Карточки из своих слов', 'впишите слова — получите карточки для чтения'],
  ])}`;

  return {
    url,
    dist: `pechat/volshebnaya-bukva/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'волшебная буква, добавь одну букву, играем со словами, звуковой анализ слова, задания для детей 5-7 лет распечатать, чтение и письмо а4',
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/volshebnaya-bukva.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/volshebnaya-bukva/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Волшебная буква: добавь букву — получи новое слово | Буквоша';
  const description = 'Волшебная буква: добавьте одну букву в начале слова — и получится новое. 36 заданий на 9 листах А4: решайте на сайте с проверкой или печатайте.';
  const total = VB_SHEETS.reduce((sum, s) => sum + s.items.length, 0);
  const perSheet = VB_SHEETS[0].items.length;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Волшебная буква</h1>
        <p class="vb-demo" role="img" aria-label="Пример: добавь к слову рот букву К, получится крот"><span class="vb-demo__add" aria-hidden="true">К</span><span class="vb-demo__word" aria-hidden="true">рот</span></p>
        <p class="lead">Как из «рта» сделать «крота», а из «ели» — «мель»? Очень просто: добавить всего одну букву в начале! ✨</p>
        <p class="lead">${VB_SHEETS.length} листов по ${perSheet} задания — ${total} превращений. Можно решать прямо на сайте с проверкой или распечатать лист А4 с ответами. Озвучка не нужна: ребёнок читает слово и подбирает букву сам.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${VB_SHEETS[0].slug}/">Начать с выпуска 1</a>
          <a class="btn btn--outline" href="#vypuski">Все выпуски</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="vypuski" aria-labelledby="vypuski-title">
        <h2 id="vypuski-title">Выпуски заданий</h2>
        <ul class="pechat-links">
${VB_SHEETS.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>${esc(s.note)} · ${s.items.length} задания</span></a></li>`).join('\n')}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p>Задание — отличный тренажёр для будущих первоклассников. Оно учит ребёнка <strong>слышать и выделять звуки в словах</strong>, понимать разницу между звуком и буквой и быть внимательным к тому, как устроено слово.</p>
        <p>А ещё каждое превращение обогащает словарный запас: «рот» — «крот», «ель» — «мель», «роза» — «гроза». Обязательно спросите, что значит новое слово, и предложите придумать с ним предложение.</p>
        <p>Хотите продолжение на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова со звуком.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <ol>
          <li><strong>Прочитайте слово.</strong> Покажите картинку и назовите слово: «рот».</li>
          <li><strong>Спросите про букву.</strong> «Какую букву нужно добавить в начале, чтобы получилось новое слово?» — «К» — получится «крот».</li>
          <li><strong>Объясните новое слово.</strong> Попросите ребёнка сказать, что оно значит, и придумать с ним предложение.</li>
        </ol>
        <p>Подойдёт любое настоящее слово: к «рот» можно добавить К (<b>крот</b>) или Г (<b>грот</b>), к «ель» — М (<b>мель</b>), Ц (<b>цель</b>) или Щ (<b>щель</b>). На сайте принимаются все детские варианты, а на печатном листе внизу — ответы для проверки.</p>
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/parol-iz-slogov/">Секретный пароль из слогов</a> — сложи слово из последних слогов.</li>
          <li><a href="/pechat/volshebnaya-mozaika/">Волшебная мозаика</a> — раскрась буквы и увидишь картинку: ёлка, домик, грибок, ракета.</li>
          <li><a href="/pechat/piramidki-slov/">Слоговые пирамидки</a> — слово растёт по одной букве.</li>
          <li><a href="/pechat/slogi/">Слоговые таблицы и карточки</a> — склады и слоги для вырезания.</li>
          <li><a href="/pechat/kartochki-svoi-slova/">Карточки из своих слов</a> — впишите слова и получите карточки для чтения.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/volshebnaya-bukva/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'волшебная буква, добавь одну букву, играем со словами, из рта крот, из ели мель, звуковой анализ, задания для детей 5-7 лет, распечатать задания',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: VB_SHEETS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function volshebnayaBukvaPages(site) {
  return [hubPage(site), ...VB_SHEETS.map((s, idx) => sheetPage(site, s, idx))];
}
