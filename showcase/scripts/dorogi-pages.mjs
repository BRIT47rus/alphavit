/* Генератор «Сказок-дорог» (2026-12-15): RU-only кластер /skazki/s-dorogami/.
 * Хаб + 2 сказки с развилками (src/data/dorogi.mjs). На каждой странице:
 * конструктор (имя, пол, буква чипами из azbuka-words.js), сказка собирается
 * на клиенте (skazki-dorogi.js), данные вшиваются inline JSON.
 *
 * Без JavaScript сказка идёт по первой дороге: полный статический текст
 * (title, абзацы и мини-вопросы) печатается генератором в разметку - страница
 * остаётся читаемой и индексируемой, как у «Читаем вдвоём» и книжки с именем.
 *
 * Подсветка буквы/слова - .tale-hl с цветом var(--letter-х) из theme.css
 * (те же токены, что у «Сказки с именем»). Печать - .azbuka-out из azbuka.css
 * (кнопка после постройки сказки, скрыта без JS классом js-only).
 */
import { DOROGI_TALES } from '../src/data/dorogi.mjs';
import { LETTER_NOTES } from '../src/data/letterNotes.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* Буквы чипов = буквы azbuka-words.js (30, без Ъ Ы Ь - как в «Сказке с именем»
   и в разделе «Раскраски»). Чипы строит клиент из window.BUKVOSHA_AZBUKA
   (буква + слово + эмодзи); генератору нужен только набор букв для копилки
   слов и проверки графа. */
export const DOROGI_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ё', 'Ж', 'З', 'И', 'Й', 'К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т', 'У', 'Ф', 'Х', 'Ц', 'Ч', 'Ш', 'Щ', 'Э', 'Ю', 'Я'];

/* Копилка слов для мини-вопросов: по 4 слова на букву из LETTER_NOTES
   (строчные). На сборке проверяем полноту - вопросы ссылаются на индексы 0..3. */
const WORD_BANK = {};
for (const letter of DOROGI_LETTERS) {
  const words = (LETTER_NOTES[letter] || {}).words || [];
  if (words.length < 4) throw new Error(`dorogi-pages: у буквы ${letter} меньше 4 слов (${words.length})`);
  WORD_BANK[letter] = words.slice(0, 4).map((w) => w.toLocaleLowerCase('ru-RU'));
}

/* ── Шаблон подстановки - тот же язык, что у skazka-s-imenem.js:
   {мужской/женский} пары, {имя}, {Слово}/{слово}, {Б}/{б}. ── */
const fill = (template, ctx) => {
  const text = template.replace(/\{([^{}\/]+)\/([^{}\/]+)\}/g, (_, male, female) => (ctx.gender === 'f' ? female : male));
  return text
    .split('{имя}').join(ctx.name)
    .split('{Слово}').join(ctx.wordCap || ctx.word || '')
    .split('{слово}').join(ctx.word || '')
    .split('{Б}').join(ctx.letter)
    .split('{б}').join(ctx.letterLow);
};

/* Подсветка буквы/слова в статическом тексте (серверная копия paint()
   из skazka-s-imenem.js): текст уже экранирован, слова чисто кириллические. */
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const paintHtml = (escaped, ctx) => {
  const parts = [ctx.wordCap, ctx.word, ctx.letter, ctx.letterLow].filter(Boolean).sort((a, b) => b.length - a.length);
  if (!parts.length) return escaped;
  const re = new RegExp(`(?<!\\p{L})(${parts.map(escapeRe).join('|')})(?!\\p{L})`, 'gu');
  const color = `var(--letter-${ctx.letterLow}, var(--accent-purple))`;
  return escaped.replace(re, `<span class="tale-hl" style="--hl: ${color}">$&</span>`);
};

/* Статический путь по умолчанию (первая развилка дважды): абзацы эпизодов
   + мини-вопросы как обычные абзацы. Имя в статике - условное «Маша»,
   с подсказкой на странице, что с JavaScript сказка собирается своя. */
const defaultPathParas = (tale) => {
  const paras = [];
  let id = tale.start;
  let guard = 0;
  while (id && guard < 64) {
    guard += 1;
    const node = tale.nodes[id];
    for (const t of node.t || []) paras.push({ t, word: null });
    if (typeof node.ask === 'number') paras.push({ t: node.askT, word: WORD_BANK['Б'][node.ask] });
    id = node.c ? node.c[0].n : node.next;
  }
  return paras.map((p) => {
    const ctx = { name: 'Маша', gender: 'f', letter: 'Б', letterLow: 'б' };
    if (p.word) {
      ctx.word = p.word;
      ctx.wordCap = p.word.charAt(0).toUpperCase() + p.word.slice(1);
    }
    return paintHtml(esc(fill(p.t, ctx)), ctx);
  });
};

const head = ({ site, url, title, description, keywords, jsonld }) => `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="keywords" content="${esc(keywords)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${site}${url}">
  <!--HREFLANG-->
  <meta name="theme-color" content="#a8d8ff">

  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${site}${url}">
  <meta property="og:image" content="${site}/img/og-cover.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:site_name" content="Буквоша">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${site}/img/og-cover.jpg">

  <link rel="icon" href="/img/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/img/icons/apple-touch-icon-180.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/css/theme.css">
  <link rel="stylesheet" href="/css/main.css">
  <link rel="stylesheet" href="/css/pechat.css">
  <link rel="stylesheet" href="/css/azbuka.css">
${jsonld.map((o) => `  <script type="application/ld+json">\n  ${JSON.stringify(o, null, 2).split('\n').join('\n  ')}\n  </script>`).join('\n')}
</head>`;

const crumbs = (items) =>
  `<nav class="crumbs" aria-label="Навигация по разделу">` +
  items.map((it, i) => (i === items.length - 1 ? `<span>${esc(it.name)}</span>` : `<a href="${it.url}">${esc(it.name)}</a><span aria-hidden="true">›</span>`)).join('') +
  `</nav>`;

const breadcrumbLd = (site, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site + it.url })),
});

const bodyHtml = (inner) => `<body>
  <!--HEADER-->

  <main id="main">
    <div class="page page--narrow">
${inner}
    </div>
  </main>

  <!--FOOTER-->

  <script src="/js/azbuka-words.js" defer></script>
  <script src="/js/skazki-dorogi.js" defer></script>
  <script src="/js/ad-fullscreen.js" defer></script>
  <script src="/js/pechat.js" defer></script>
  <script src="/js/main.js" defer></script>
</body>
</html>
`;

/* Блок-карточка сказки на хабе: крупная эмодзи-сцена вместо обложки -
   готовых og-thumbs под сказки-дороги нет, карточки честно эмодзи-плитки
   (персонализированные страницы хаба сделаны так же, 2026-12-11). */
const taleCard = (tale) => `      <a class="dorogi-card" href="/skazki/s-dorogami/${tale.slug}/">
        <span class="dorogi-card__emoji" aria-hidden="true">${tale.id === 'progulka' ? '🌊🌳' : '🚂🏡'}</span>
        <span class="dorogi-card__body">
          <span class="dorogi-card__title">${esc(tale.title)}</span>
          <span class="dorogi-card__desc">${esc(tale.cardDesc)}</span>
        </span>
        <span class="dorogi-card__go" aria-hidden="true">Читать →</span>
      </a>`;

const RELATED = `      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что рядом</h2>
        <ul class="related-list">
          <li><a href="/skazki/s-imenem/"><b>Сказка с именем ребёнка</b><span>семь готовых сюжетов с именем и буквой</span></a></li>
          <li><a href="/treker-bukv/"><b>Трекер букв</b><span>отметьте выученные буквы - сказка сама подставит текущую</span></a></li>
          <li><a href="/skazki/po-slogam/"><b>Сказки по слогам</b><span>короткие народные, гласные выделены цветом</span></a></li>
          <li><a href="/dz/"><b>Домашнее задание от логопеда</b><span>звуки, слоги и игры по ссылке - одним списком</span></a></li>
        </ul>
      </section>`;

const HOW_TO = `      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как читать сказку-дорогу</h2>
        <ol>
          <li><strong>Выберите имя и букву.</strong> Буква подставится сама - та, что отмечена последней в <a href="/treker-bukv/">трекере</a>; можно выбрать другую.</li>
          <li><strong>Читайте абзац - и выбирайте дорогу.</strong> Большая кнопка с эмодзи ведёт героя; захочется - вернитесь и пройдите по другой тропинке.</li>
          <li><strong>На остановках спрашивайте про букву.</strong> «С какой буквы начинается арбуз?» Пусть ребёнок назовёт звук сам - только потом открывайте ответ.</li>
          <li><strong>Проходите сказку второй раз.</strong> Другая дорога - другие остановки и слова: так буква повторяется без зубрёжки.</li>
        </ol>
      </section>`;

/* Форма конструктора одинакова на обеих сказках; скрипт читает данные
   сказки из inline JSON ниже (вшивается генератором). */
const makeForm = () => `      <section class="section-card accent-edge--purple" aria-labelledby="make">
        <h2 id="make">Собрать сказку</h2>
        <form class="sheet-form dorogi-form" data-dorogi-form novalidate>
          <label for="dorogi-name">Имя ребёнка</label>
          <input id="dorogi-name" name="name" type="text" maxlength="20" autocomplete="off" placeholder="Например, Саша" required data-dorogi-name>
          <p class="sheet-form__error" data-dorogi-error role="alert"></p>

          <fieldset class="dorogi-fieldset">
            <legend>Герой (для правильных глаголов)</legend>
            <div class="dorogi-gender" data-dorogi-gender role="group" aria-label="Герой сказки">
              <button type="button" class="dorogi-gender__btn" data-gender="m" aria-pressed="true"><span aria-hidden="true">🧒</span> Мальчик</button>
              <button type="button" class="dorogi-gender__btn" data-gender="f" aria-pressed="false"><span aria-hidden="true">👧</span> Девочка</button>
            </div>
          </fieldset>

          <fieldset class="dorogi-fieldset">
            <legend>Буква сказки</legend>
            <p class="dorogi-hint">Буква - та, что вы сейчас изучаете; по умолчанию берётся из <a href="/treker-bukv/">трекера букв</a>.</p>
            <div class="dorogi-chips" data-dorogi-chips></div>
            <p class="dorogi-hint dorogi-word-preview" data-dorogi-preview hidden></p>
          </fieldset>

          <div class="btn-row">
            <button class="btn btn-cta" type="submit" data-dorogi-start>Начать сказку</button>
          </div>
          <noscript><p class="subscribe__note">Без JavaScript сказка идёт по первой дороге - читайте текст ниже.</p></noscript>
        </form>
      </section>`;

const OUTPUT = `      <div class="azbuka-out" data-dorogi-out hidden>
        <div class="pechat-actions js-only dorogi__actions">
          <button class="btn" type="button" data-dorogi-print>🖨 Распечатать / сохранить PDF</button>
          <button class="btn btn--outline" type="button" data-dorogi-again hidden>⟲ Пройти заново</button>
        </div>
        <article class="azbuka-tale" data-dorogi-flow aria-live="polite"></article>
      </div>`;

const talePage = (site, tale) => {
  const url = `/skazki/s-dorogami/${tale.slug}/`;
  const title = `${tale.title}: сказка, где выбираешь дорогу | Буквоша`;
  const description = tale.description;
  const keywords = 'сказка с выбором дороги, интерактивная сказка для детей, сказка про буквы, сказка с именем ребёнка, изучаем букву, развивающая сказка 2-7 лет';
  const items = [
    { name: 'Главная', url: '/' },
    { name: 'Сказки', url: '/skazki/' },
    { name: 'Сказки с дорогами', url: '/skazki/s-dorogami/' },
    { name: tale.title, url },
  ];
  const titleFilled = fill(tale.title, { gender: 'f', letter: 'Б', letterLow: 'б', name: '' });
  const staticParas = defaultPathParas(tale).join('\n          ');
  const dataJson = JSON.stringify({ tale, bank: WORD_BANK }).split('</').join('<\\/');
  const inner = `      ${crumbs(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(titleFilled)}</h1>
        <p class="lead">${esc(fill(tale.lead, { gender: 'f', letter: 'Б', letterLow: 'б', name: '' }))}</p>
        <p class="subscribe__note">Имя не отправляется на сервер: сказка собирается в браузере.</p>
      </div>

${makeForm()}

      <section class="section-card tale-text" aria-labelledby="story">
        <h2 id="story">Сказка целиком (по первой дороге)</h2>
        <article class="azbuka-tale dorogi-static" data-dorogi-static>
          <h3 data-dorogi-static-title>${esc(titleFilled)}</h3>
          ${staticParas}
          <p class="dorogi-static__note">Это сказка по первой дороге - она читается без JavaScript. А с JavaScript сказка собирается шаг за шагом: имя, буква и обе развилки - ваши.</p>
        </article>
      </section>

${OUTPUT}

      <!--AD_SLOT-->

${HOW_TO}
${RELATED}`;

  const jsonld = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: titleFilled,
      url: site + url,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Любой браузер',
      description,
      inLanguage: 'ru',
      isAccessibleForFree: true,
      isFamilyFriendly: true,
      audience: { '@type': 'PeopleAudience', suggestedMinAge: 2, suggestedMaxAge: 7 },
    },
    breadcrumbLd(site, items),
  ];

  return {
    url,
    dist: `skazki/s-dorogami/${tale.slug}/index.html`,
    lang: 'ru',
    html: head({ site, url, title, description, keywords, jsonld }) + '\n' + bodyHtml(`${inner}\n\n  <script type="application/json" data-dorogi-data>${dataJson}</script>`),
  };
};

const hubPage = (site) => {
  const url = '/skazki/s-dorogami/';
  const title = 'Сказки с дорогами: ребёнок выбирает путь | Буквоша';
  const description = 'Короткие сказки, где ребёнок сам выбирает дорогу героя, а изучаемая буква подставляется в текст. Имя и путь - любые; читать вслух или распечатать.';
  const keywords = 'сказки с выбором сюжета, интерактивные сказки для детей, сказка-конструктор, сказка про буквы для детей, изучаем буквы играя, сказки 2-7 лет';
  const items = [
    { name: 'Главная', url: '/' },
    { name: 'Сказки', url: '/skazki/' },
    { name: 'Сказки с дорогами', url },
  ];
  const cards = DOROGI_TALES.map(taleCard).join('\n');
  const inner = `      ${crumbs(items)}
      <div class="page-panel hero-panel">
        <h1>Сказки с дорогами</h1>
        <p class="lead">Сказка, где дорогу выбирает ребёнок: после каждой остановки - две большие кнопки («к речке» или «в лес»), и дальше история идёт именно туда. А изучаемая буква сама подставляется в текст и спрашивает про свои слова.</p>
        <p class="subscribe__note">Буква подставляется из <a href="/treker-bukv/">трекера букв</a> - или выберите любую. Всё собирается в браузере, без регистрации.</p>
      </div>

      <figure class="article-ill">
        <img src="/img/skazki/skazki-dorogami-hero.webp" alt="Развилка трёх дорог в сказочном лесу: к замку, к морю и к пещере дракона" width="1200" height="892" loading="lazy">
      </figure>

      <section class="section-card accent-edge--gold" aria-labelledby="tales">
        <h2 id="tales">Две сказки-дороги</h2>
        <div class="dorogi-cards">
${cards}
        </div>
        <p class="dorogi-hint">Каждую сказку можно проходить заново: другая дорога - другие остановки, слова и вопросы про букву.</p>
      </section>

${HOW_TO}
${RELATED}`;

  const jsonld = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Сказки с дорогами',
      url: site + url,
      description,
      inLanguage: 'ru',
      isFamilyFriendly: true,
    },
    breadcrumbLd(site, items),
  ];

  return {
    url,
    dist: 'skazki/s-dorogami/index.html',
    lang: 'ru',
    html: head({ site, url, title, description, keywords, jsonld }) + '\n' + bodyHtml(inner),
  };
};

export function dorogiPages(site) {
  return [hubPage(site), ...DOROGI_TALES.map((tale) => talePage(site, tale))];
}
