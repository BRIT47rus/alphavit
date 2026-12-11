/* Генератор раздела «Сказки» (RU и EN): страницы собираются из src/data/skazki.mjs и skazki.en.mjs при сборке.
   Раздел не ссылается с главной и из шапки - только через поиск (sitemap).
   «По слогам» (2026-12-08): /skazki/po-slogam/ - RU-only кластер: текст шести коротких
   народных сказок, разбитый на слоги (scripts/syllables.mjs), гласные выделены цветом. */
import { SKAZKI_SECTIONS } from '../src/data/skazki.mjs';
import { SKAZKI_EN } from '../src/data/skazki.en.mjs';
import { PROPISI, LABIRINTY } from '../src/data/pechat.mjs';
import { paragraphSyllHtml } from './syllables.mjs';
import fs from 'node:fs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LABELS = {
  ru: {
    lang: 'ru', locale: 'ru_RU', home: '/', base: '/skazki/', siteName: 'Буквоша',
    crumbsNav: 'Навигация по разделу', homeName: 'Главная', sectionName: 'Сказки',
    indexTitle: 'Сказки для детей: народные и классика русских писателей',
    indexDescription: 'Сказки для детей 2–7 лет: русские и мировые народные сказки, сказки Пушкина и Толстого. Полные тексты для чтения вслух онлайн.',
    indexKeywords: 'сказки для детей, народные сказки, русские сказки, сказки Пушкина, сказки Толстого, читать сказки детям, сказки онлайн',
    indexH1: 'Сказки для детей',
    indexLead: 'Сказки на ночь, на дневной сон и на первое самостоятельное чтение: короткие народные, большие классические и тексты по слогам. Выбирайте раздел - читать будем вслух.',
    indexOpen: 'Открыть раздел', rightsH: 'Откуда тексты',
    rightsBody: 'Народные сказки приведены полностью по публикациям источников: А. Н. Афанасьев; братья Гримм в переводах П. Н. Полевого и С. И. Снессоревой; «Петушок и бобовое зёрнышко» - в пересказе А. Н. Толстого. Классика русских и зарубежных авторов - тексты, перешедшие в общественное достояние (авторы умерли более 70 лет назад); переводы И. С. Тургенева, А. и П. Ганзен, П. Н. Полевого. Тексты из Викитеки публикуются с сохранением условий лицензии CC BY-SA и ссылкой на источник.',
    sectionTitleSuffix: ': сказки для детей - Буквоша',
    readTale: 'Читать сказку', originBy: '',
    taleTextH: 'Текст сказки', otherTales: 'Другие сказки раздела', allTales: 'Все сказки раздела',
    playH: 'Поиграть после чтения', playBody: 'Сказка закрепляется в игре: собирайте слова и слоги, находите буквы, проговаривайте их вслух.',
    playCta: 'Попробовать в «Буквоше» бесплатно →', playLink: '/bukvosha/',
    seeAlso: 'Смотрите также', taleTitleSuffix: 'Буквоша',
    folkOrigin: 'народная сказка', classicSuffix: 'Буквоша',
    ogTypeArticle: 'article',
    crumbOriginSuffix: '',
  },
  en: {
    lang: 'en', locale: 'en_US', home: '/en/', base: '/en/skazki/', siteName: 'Bukwosha',
    crumbsNav: 'Section navigation', homeName: 'Home', sectionName: 'Tales',
    indexTitle: 'Tales for kids: folk tales and classics by Russian writers',
    indexDescription: 'Tales for kids aged 2–7: Russian and world folk tales, plus tales by Pushkin and Tolstoy. Full texts to read aloud online, free to use.',
    indexKeywords: 'tales for kids, folk tales, Russian folk tales, Pushkin tales, Tolstoy tales, read tales to kids, online tales',
    indexH1: 'Tales for kids',
    indexLead: 'Bedtime tales, nap-time tales and first solo reads: short folk tales, long classics and syllable-by-syllable texts. Pick a section - we will read it aloud.',
    indexOpen: 'Open the section', rightsH: 'Where the texts come from',
    rightsBody: 'Folk tales are given in full from the cited publications: A. N. Afanasyev; the Brothers Grimm translated by P. N. Polevoy and S. I. Snessoreva; The Rooster and the Bean Seed retold by A. N. Tolstoy. Classic works by Russian and foreign authors are in the public domain (their authors died more than 70 years ago); translated by Ivan Turgenev, A. and P. Hansen, and P. N. Polevoy. Wikisource texts are published under CC BY-SA, with a link to the source.',
    sectionTitleSuffix: ': tales for kids - Bukwosha',
    readTale: 'Read the tale', originBy: '',
    taleTextH: 'The text of the tale', otherTales: 'Other tales in this section', allTales: 'All tales in this section',
    playH: 'Play after reading', playBody: 'Make the tale stick with a game: build words and syllables, find letters, and say them aloud.',
    playCta: 'Try Bukwosha for free →', playLink: '/en/bukvosha/',
    seeAlso: 'See also', taleTitleSuffix: 'Bukwosha',
    folkOrigin: 'Russian folk tale', classicSuffix: 'Bukwosha',
    ogTypeArticle: 'article',
    crumbOriginSuffix: '',
  },
};

const head = ({ L, site, url, title, description, keywords, ogType, jsonld }) => `<!DOCTYPE html>
<html lang="${L.lang}">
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
  <meta property="og:type" content="${ogType}">
  <meta property="og:url" content="${site}${url}">
  <meta property="og:image" content="${site}/img/og-cover.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${L.locale}">
  <meta property="og:site_name" content="${L.siteName}">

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
${jsonld.map((o) => `  <script type="application/ld+json">\n  ${JSON.stringify(o, null, 2).split('\n').join('\n  ')}\n  </script>`).join('\n')}
</head>`;

const crumbsHtml = (L, items) =>
  `<nav class="crumbs" aria-label="${L.crumbsNav}">` +
  items.map((it, i) => (i === items.length - 1 ? `<span>${esc(it.name)}</span>` : `<a href="${it.url}">${esc(it.name)}</a><span aria-hidden="true">›</span>`)).join('') +
  `</nav>`;

const breadcrumbLd = (site, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site + it.url })),
});

/* Плитка в стиле хабов /pechat/, /igry/, /poleznoe/ (2026-12-11): обложка - og-thumbs,
   нарезанные из og-мастеров сказок и разделов. Иллюстрации старого стиля владельцем
   оставлены сознательно - только форма карточек приводится к общему языку. */
const taleTile = ({ href, img, title, desc, meta }) => `            <li class="pechat-tile">
              <a class="pechat-tile__link" href="${href}">
                <img class="pechat-tile__cover" src="${img}" width="480" height="252" loading="lazy" decoding="async" alt="">
                <span class="pechat-tile__body">
                  <h2 class="pechat-tile__title">${esc(title)}</h2>
                  <span class="pechat-tile__desc">${esc(desc)}</span>
                  <span class="pechat-tile__meta">${esc(meta)}</span>
                </span>
              </a>
            </li>`;
const thumb = (slug) => `/img/og-thumbs/${slug}.webp`;

const bodyHtml = (inner) => `<body>
  <!--HEADER-->

  <main id="main">
    <div class="page page--narrow">
${inner}
    </div>
  </main>

  <!--FOOTER-->

  <script src="/js/main.js" defer></script>
</body>
</html>
`;

/* Первая буква абзаца/строки сказки: крупная и цветная (2026-12-09).
   Цвет чередуется от абзаца к абзацу: классы drop-1..drop-5, токены в theme.css
   (--drop-*, ночная тема перекрашивает сама). Работает на всех сказках раздела
   (народные, русская классика, зарубежная классика, «по слогам» - у тех своя разметка). */
const DROP_CLASSES = ['drop-1', 'drop-2', 'drop-3', 'drop-4', 'drop-5'];

/* Оборачивает первую букву строки (после кавычек/скобок/дефисов) в цветной span. */
const wrapFirstLetter = (line, cls) => {
  const m = line.match(/[A-Za-z\u0410-\u044F\u0401\u0451]/);
  if (!m) return line;
  const i = m.index;
  return `${line.slice(0, i)}<span class="tale-drop ${cls}">${line[i]}</span>${line.slice(i + 1)}`;
};

/* Связка «сказка - буква» (2026-12-10): первая буква названия ведёт на листы
   и стих этой буквы. Сказка не про букву, поэтому формулировка честная -
   «начинается с буквы». EN-сказки блок не получают: там латинский алфавит. */
const POEM_ANCHOR = {
  'А': 'a', 'Б': 'b', 'В': 'v', 'Г': 'g', 'Д': 'd', 'Е': 'e', 'Ё': 'yo', 'Ж': 'zh',
  'З': 'z', 'И': 'i', 'Й': 'j', 'К': 'k', 'Л': 'l', 'М': 'm', 'Н': 'n', 'О': 'o',
  'П': 'p', 'Р': 'r', 'С': 's', 'Т': 't', 'У': 'u', 'Ф': 'f', 'Х': 'h', 'Ц': 'c',
  'Ч': 'ch', 'Ш': 'sh', 'Щ': 'shch', 'Ъ': 'tverdyj-znak', 'Ы': 'y', 'Ь': 'myagkyj-znak',
  'Э': 'e2', 'Ю': 'yu', 'Я': 'ya',
};
const propisiByLetter = new Map(PROPISI.map((p) => [p.letter, p]));
const labirintSlugs = new Set(LABIRINTY.map((l) => l.slug));
const taleLetterBlock = (tale) => {
  const letter = tale.title.trim().charAt(0).toUpperCase();
  const p = propisiByLetter.get(letter);
  const anchor = POEM_ANCHOR[letter];
  if (!p) return '';
  const items = [];
  items.push(`<li><a href="/pechat/propisi/bukva-${p.slug}/"><b>Пропись «${p.letter}»</b><span>обвести букву и потренировать строчки</span></a></li>`);
  if (p.image) items.push(`<li><a href="/raskraski/bukva-${p.slug}/"><b>Раскраска «${p.letter}»</b><span>${esc(p.word)} - онлайн или на А4</span></a></li>`);
  if (labirintSlugs.has(p.slug)) items.push(`<li><a href="/pechat/labirinty/bukva-${p.slug}/"><b>Лабиринт «${p.letter}»</b><span>провести котёнка и собрать слово</span></a></li>`);
  if (anchor) items.push(`<li><a href="/poleznoe/stihi-dlya-bukv/#letter-${anchor}"><b>Стих и загадка на «${p.letter}»</b><span>короткий стих, который запоминается сам</span></a></li>`);
  return `
      <section class="section-card accent-edge--green" aria-labelledby="letter-task">
        <h2 id="letter-task">Буква этой сказки</h2>
        <p>«${esc(tale.title)}» начинается с буквы ${p.letter}. Если хочется закрепить её руками, возьмите лист на эту же букву.</p>
        <ul class="related-list">
          ${items.join('\n          ')}
        </ul>
      </section>`;
};

/* Текст сказки: абзацы и стихи (verse - строки через перенос).
   Горизонтальный баннер ставится в середину текста (2026-12-04): раньше токен
   стоял внизу, сразу под кнопкой «Попробовать в „Буквоше“» - реклама у тап-зоны.
   В середине текста рядом нет кнопок, а родитель читает сказку дольше. */
const tellText = (tale) => {
  let n = 0; /* один счётчик на абзацы и строки стихов - цвета чередуются по всему тексту */
  const parts = tale.paragraphs
    .map((p) => {
      if (typeof p === 'string') {
        const cls = DROP_CLASSES[n % DROP_CLASSES.length];
        n += 1;
        return `<p>${wrapFirstLetter(esc(p), cls)}</p>`;
      }
      const lines = p.text.split('\n').map((ln) => {
        const cls = DROP_CLASSES[n % DROP_CLASSES.length];
        n += 1;
        return wrapFirstLetter(esc(ln), cls);
      });
      return `<p class="verse">${lines.join('<br>')}</p>`;
    });
  if (parts.length >= 4) {
    parts.splice(Math.floor(parts.length / 2), 0, '<!--AD_SLOT-->');
  }
  return parts.join('\n          ');
};

/* Раздел: RU-оригинал и EN-вариант, объединённые по slug главы/сказки RU.
   EN (2026-12-09): сказки без EN-текста пропускаются, разделы без таких сказок
   не попадают на EN-сайт (иначе на /en/ показали бы русский текст). */
const sectionsFor = (lang) => {
  if (lang === 'ru') {
    return SKAZKI_SECTIONS.map((sec) => ({ ...sec, ruSlug: sec.slug, tales: sec.tales.map((t) => ({ ...t, ruSlug: t.slug })) }));
  }
  return SKAZKI_SECTIONS.map((sec) => {
    const en = SKAZKI_EN[sec.slug];
    if (!en) return null;
    const tales = sec.tales
      .filter((t) => en.tales && en.tales[t.slug])
      .map((t) => ({ ...t, ...en.tales[t.slug], ruSlug: t.slug }));
    if (!tales.length) return null;
    return {
      ...sec,
      ...en,
      slug: en.slug,
      ruSlug: sec.slug,
      tales,
    };
  }).filter(Boolean);
};

/* ── «По слогам» (RU-only, 2026-12-08) ─────────────────────────────
   Шесть коротких народных сказок текстом по слогам. Полные версии живут
   по своим URL (/skazki/narodnye/<slug>/) и не переезжают. */
const PO_SLOGAM = {
  base: '/skazki/po-slogam/',
  name: 'По слогам',
  h1: 'Сказки по слогам для начинающих читать',
  lead: 'Те же сказки, что и в полных версиях, только слова разбиты на слоги, а гласные выделены цветом: ребёнок читает сам, а не пересказывает по памяти.',
  description: 'Сказки для чтения по слогам: Репка, Колобок, Теремок, Курочка Ряба, Маша и медведь, Три поросёнка. Слова разбиты на слоги, гласные выделены - ребёнок читает сам.',
  keywords: 'сказки по слогам, чтение по слогам сказки, сказки для читающих по слогам, репка по слогам, колобок по слогам, тексты для чтения по слогам',
  slugs: ['kurochka-ryaba', 'repka', 'teremok', 'kolobok', 'masha-i-medved', 'tri-porosenka'],
};
const poSlogamTales = () => {
  const folk = SKAZKI_SECTIONS.find((s) => s.slug === 'narodnye');
  return PO_SLOGAM.slugs
    .map((slug) => folk.tales.find((t) => t.slug === slug))
    .filter(Boolean)
    .map((t) => ({ ...t }));
};

const tellSyllText = (tale) => {
  const parts = tale.paragraphs.map((p) => `<p>${paragraphSyllHtml(p)}</p>`);
  if (parts.length >= 3) parts.splice(Math.floor(parts.length / 2), 0, '<!--AD_SLOT-->');
  return parts.join('\n          ');
};

/* Обложки «по слогам»: своя у каждой сказки (2026-12-09) - раньше все шесть
   карточек хаба показывали один og-po-slogam.jpg. Фолбэк - hub-картинка. */
const ogAsset = (slug) => new URL(`../src/assets/og/og-${slug}.webp`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const syllCover = (slug) => (fs.existsSync(ogAsset(slug)) ? `/img/og/og-${slug}.webp` : '/img/og/og-po-slogam.jpg');

const poSlogamIndexPage = (site) => {
  const base = PO_SLOGAM.base;
  const items = [
    { name: 'Главная', url: '/' },
    { name: 'Сказки', url: '/skazki/' },
    { name: PO_SLOGAM.name, url: base },
  ];
  const tales = poSlogamTales();
  const cards = tales.map((t) => taleTile({
    href: `${base}${t.slug}/`,
    img: syllCover(t.slug) === '/img/og/og-po-slogam.jpg' ? thumb('po-slogam') : thumb(t.slug),
    title: `${t.title} - по слогам`,
    desc: t.description,
    meta: 'читать по слогам',
  })).join('\n');
  const inner = `      ${crumbsHtml(LABELS.ru, items)}
      <div class="page-panel hero-panel">
        <h1>${esc(PO_SLOGAM.h1)}</h1>
        <p class="lead">${esc(PO_SLOGAM.lead)}</p>
      </div>

      <!--AD_SLOT-->

      <ul class="pechat-tiles">
${cards}
      </ul>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как читать по слогам</h2>
        <p>Сначала пусть ребёнок прочитает один слог, затем соединит два - «МА-ШУ» прочитал целиком. Длинные слова (ПО-БЕ-ГАЙ-ЧИК) проходите по частям: правильно прочитать слово по слогам - уже победа, скорость придёт сама.</p>
        <p>Гласные выделены цветом: они «прыгают» на глазах, и ребёнок быстро начинает видеть слоги без разметки. Когда сказка прочитана - прочитайте её же в полной версии без слогов: <a href="/skazki/narodnye/">народные сказки</a>.</p>
        <p class="subscribe__note">Первые короткие тексты для чтения по слогам и листы А4 - в статье <a href="/poleznoe/teksty-dlya-chteniya-po-slogam/">«Тексты для чтения по слогам»</a>.</p>
      </section>`;
  return {
    url: base, dist: 'skazki/po-slogam/index.html', lang: 'ru',
    html: head({
      L: LABELS.ru, site, url: base,
      title: 'Сказки по слогам для детей: читать самому | Буквоша',
      description: PO_SLOGAM.description,
      keywords: PO_SLOGAM.keywords,
      ogType: 'website',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'CollectionPage', name: PO_SLOGAM.h1, description: PO_SLOGAM.description, url: site + base, inLanguage: 'ru',
          mainEntity: { '@type': 'ItemList', itemListElement: tales.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: site + base + t.slug + '/', name: `${t.title} - по слогам` })) },
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

const poSlogamTalePage = (site, t, idx, tales) => {
  const base = PO_SLOGAM.base;
  const url = `${base}${t.slug}/`;
  const items = [
    { name: 'Главная', url: '/' },
    { name: 'Сказки', url: '/skazki/' },
    { name: PO_SLOGAM.name, url: base },
    { name: t.title, url },
  ];
  const prev = tales[idx - 1];
  const next = tales[idx + 1];
  const navLinks = [
    prev ? `<a class="btn btn--outline" href="${base}${prev.slug}/">← ${esc(prev.title)} по слогам</a>` : '<span></span>',
    `<a class="btn btn--outline" href="${base}">Все по слогам</a>`,
    next ? `<a class="btn btn--outline" href="${base}${next.slug}/">${esc(next.title)} по слогам →</a>` : '<span></span>',
  ].join('\n        ');
  const title = `${t.title} по слогам: читать самому | Буквоша`;
  const description = `Сказка «${t.title}» по слогам для детей 4-6 лет: слова разбиты на слоги, гласные выделены цветом. Читай сам, потом - полная версия без разметки.`;
  const inner = `      ${crumbsHtml(LABELS.ru, items)}
      <div class="page-panel hero-panel">
        <h1>${esc(t.title)} - по слогам</h1>
        <p class="lead">Слова разбиты на слоги, гласные выделены цветом: <b class="vow">ма</b>-<b class="vow">ша</b> - читается по частям, а целиком узнаётся всё лучше. ${esc(t.origin)}.</p>
      </div>

      <figure class="tale-ill">
        <img src="${syllCover(t.slug)}" alt="${esc(t.title)}" width="1200" height="630" loading="lazy" decoding="async">
      </figure>

      <section class="section-card tale-text tale-syll" aria-labelledby="text">
        <h2 id="text" class="visually-hidden">Сказка по слогам</h2>
          ${tellSyllText(t)}
      </section>

      <nav class="tale-nav" aria-label="Соседние сказки">
        ${navLinks}
      </nav>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как читать эту сказку</h2>
        <p>Читайте в два подхода: первый раз - по слогам, не спеша; второй - предложение целиком. Если слово «не читается», проговорите его слоги сами, а ребёнок повторит: разбор за взрослого - не ошибка.</p>
        <p>Дальше: <a href="/skazki/narodnye/${t.slug}/">полная версия «${esc(t.title)}» без слогов</a>, <a href="/poleznoe/teksty-dlya-chteniya-po-slogam/">короткие тексты для чтения по слогам</a> и <a href="/pechat/slogi/">слоговые таблицы для печати</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/skazki/narodnye/${t.slug}/">Полная версия сказки</a>
          <a class="btn btn--outline" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url, dist: `skazki/po-slogam/${t.slug}/index.html`, lang: 'ru',
    html: head({
      L: LABELS.ru, site, url, title, description, keywords: PO_SLOGAM.keywords, ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Book',
          name: `${t.title} - по слогам`, description, url: site + url, inLanguage: 'ru',
          genre: 'сказка', isAccessibleForFree: true,
          audience: { '@type': 'PeopleAudience', suggestedMinAge: 4, suggestedMaxAge: 7 },
          publisher: { '@type': 'Organization', name: 'Destiny' },
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function skazkiPages(site) {
  const pages = [];

  for (const lang of ['ru', 'en']) {
    const L = LABELS[lang];
    const isEn = lang === 'en';
    const sections = sectionsFor(lang);
    const ruSections = SKAZKI_SECTIONS;
    const base = L.base;
    const homeItem = { name: L.homeName, url: L.home };
    const sectionItem = { name: L.sectionName, url: base };

    /* Главная раздела */
    {
      const url = base;
      const items = [homeItem, sectionItem];
      const talesTotal = sections.reduce((n, s) => n + s.tales.length, 0);
      const tiles = sections.map((sec) => taleTile({
        href: `${base}${sec.slug}/`,
        img: thumb(sec.ruSlug),
        title: sec.h1,
        desc: sec.lead,
        meta: isEn ? `${sec.tales.length} tales` : `${sec.tales.length} сказок`,
      })).join('\n');
      const ruExtraTiles = isEn ? '' : `
${taleTile({
  href: '/skazki/po-slogam/',
  img: thumb('po-slogam'),
  title: 'Сказки по слогам',
  desc: 'Те же сказки, что и в полных версиях: слова разбиты на слоги, гласные выделены цветом.',
  meta: 'для читающих сам',
})}
${taleTile({
  href: '/skazki/s-imenem/',
  img: thumb('s-imenem'),
  title: 'Сказка с именем ребёнка',
  desc: 'Героем становится ваш ребёнок, а помощником - выбранная буква. Текст собирается в браузере.',
  meta: 'персональная',
})}`;
      const heroActions = isEn
        ? `<a class="btn" href="${base}${sections[0].slug}/">${esc(sections[0].h1)}</a>
            <a class="btn btn--outline" href="${base}${sections[1].slug}/">${esc(sections[1].h1)}</a>`
        : `<a class="btn" href="${base}narodnye/">Читать народные сказки</a>
            <a class="btn btn--outline" href="${base}po-slogam/">Читать по слогам</a>`;
      const taleWord = (n) => {
        const d = n % 10, h = n % 100;
        if (d === 1 && h !== 11) return 'сказка';
        if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return 'сказки';
        return 'сказок';
      };
      const chips = isEn
        ? ['Full texts', 'Free, no sign-up']
        : [`${talesTotal} ${taleWord(talesTotal)}`, 'Полные тексты', 'Бесплатно и без регистрации'];
      const chipsHtml = chips.map((c) => `<span>${esc(c)}</span>`).join('\n            ');
      const faqLd = isEn ? [] : [{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: 'Сколько сказок в разделе?', acceptedAnswer: { '@type': 'Answer', text: '44 сказки в трёх разделах: русские и мировые народные (22), сказки русских писателей (12), сказки известных авторов разных стран (10). Плюс шесть коротких народных сказок «по слогам».' } },
          { '@type': 'Question', name: 'Для какого возраста сказки?', acceptedAnswer: { '@type': 'Answer', text: 'Для детей 2–7 лет: малышам сказки читают вслух, а с 4–6 лет можно читать «по слогам» - слова разбиты на части, гласные выделены цветом.' } },
          { '@type': 'Question', name: 'Тексты полные или пересказ?', acceptedAnswer: { '@type': 'Answer', text: 'Полные тексты: народные сказки приведены по публикациям Афанасьева, братьев Гримм и пересказу А. Н. Толстого, классика - в общественном достоянии.' } },
          { '@type': 'Question', name: 'Нужно ли платить или регистрироваться?', acceptedAnswer: { '@type': 'Answer', text: 'Нет. Все сказки, «по слогам» и сказка с именем ребёнка - бесплатно, без регистрации, читать можно прямо в браузере.' } },
        ],
      }];
      const inner = `      ${crumbsHtml(L, items)}
      <div class="page-panel hero-panel pechat-hero" aria-labelledby="skazki-title">
        <div class="pechat-hero__text">
          <h1 id="skazki-title">${L.indexH1}</h1>
          <p class="lead">${esc(L.indexLead)}</p>
          <p class="pechat-hero__chips" aria-label="${isEn ? 'In short' : 'Коротко о разделе'}">
            ${chipsHtml}
          </p>
        </div>
        <div class="pechat-hero__side">
          <img class="pechat-hero__art" src="/img/og/og-skazki.webp" width="1200" height="630" alt="${isEn ? 'A book with fairy-tale characters' : 'Раскрытая книжка со сказкой: герои вылетают со страниц'}" loading="eager" fetchpriority="high" decoding="async">
          <p class="pechat-hero__actions">
            ${heroActions}
          </p>
        </div>
      </div>

      <!--AD_SLOT-->

      <ul class="pechat-tiles">
${tiles}${ruExtraTiles}
      </ul>

      <section class="section-card" aria-labelledby="rights">
        <h2 id="rights">${L.rightsH}</h2>
        <p>${esc(L.rightsBody)}</p>
      </section>`;
      pages.push({
        url, dist: `${url.slice(1)}index.html`, lang, ru: isEn ? '/skazki/' : undefined,
        html: head({
          L, site, url, title: L.indexTitle, description: L.indexDescription, keywords: L.indexKeywords, ogType: 'website',
          jsonld: [
            {
              '@context': 'https://schema.org', '@type': 'CollectionPage', name: L.indexTitle, description: L.indexDescription, url: site + url, inLanguage: L.lang,
              mainEntity: { '@type': 'ItemList', itemListElement: sections.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: site + base + s.slug + '/', name: s.h1 })) },
            },
            ...faqLd,
            breadcrumbLd(site, items),
          ],
        }) + '\n' + bodyHtml(inner),
      });
    }

    /* Подразделы */
    for (const sec of sections) {
      const url = `${base}${sec.slug}/`;
      const ruSec = ruSections.find((s) => s.slug === sec.ruSlug);
      const items = [homeItem, sectionItem, { name: sec.title, url }];
      const list = `      <ul class="pechat-tiles">
${sec.tales.map((t) => taleTile({
  href: `${url}${t.ruSlug}/`,
  img: thumb(t.ruSlug),
  title: t.title,
  desc: t.description,
  meta: t.origin,
})).join('\n')}
      </ul>`;
      const inner = `      ${crumbsHtml(L, items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sec.h1)}</h1>
        <p class="lead">${esc(sec.lead)}</p>
      </div>

      <!--AD_SLOT-->

${list}`;
      const title = isEn ? `${sec.title}${L.sectionTitleSuffix}` : `${sec.title}${L.sectionTitleSuffix}`;
      pages.push({
        url, dist: `${url.slice(1)}index.html`, lang, ru: isEn ? `/skazki/${ruSec.slug}/` : undefined,
        html: head({
          L, site, url, title, description: sec.description, keywords: sec.keywords, ogType: 'website',
          jsonld: [
            {
              '@context': 'https://schema.org', '@type': 'CollectionPage', name: sec.h1, description: sec.description, url: site + url, inLanguage: L.lang,
              mainEntity: { '@type': 'ItemList', itemListElement: sec.tales.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: site + url + t.ruSlug + '/', name: t.title })) },
            },
            breadcrumbLd(site, items),
          ],
        }) + '\n' + bodyHtml(inner),
      });
    }

    /* Сказки */
    for (const sec of sections) {
      const ruSec = ruSections.find((s) => s.slug === sec.ruSlug);
      for (const t of sec.tales) {
        const ruTale = ruSec.tales.find((x) => x.slug === t.ruSlug);
        const url = `${base}${sec.slug}/${t.ruSlug}/`;
        const items = [homeItem, sectionItem, { name: sec.title, url: `${base}${sec.slug}/` }, { name: t.title, url }];
        const idx = sec.tales.indexOf(t);
        const prev = sec.tales[idx - 1];
        const next = sec.tales[idx + 1];
        const navLinks = [
          prev ? `<a class="btn btn--outline" href="${base}${sec.slug}/${prev.ruSlug}/">← ${esc(prev.title)}</a>` : '<span></span>',
          `<a class="btn btn--outline" href="${base}${sec.slug}/">${L.allTales}</a>`,
          next ? `<a class="btn btn--outline" href="${base}${sec.slug}/${next.ruSlug}/">${esc(next.title)} →</a>` : '<span></span>',
        ].join('\n        ');
        const authorName = t.author ? t.author.name : null;
        const surname = authorName ? authorName.split(' ').slice(-1)[0] : null;
        const ruSyllLink = !isEn && PO_SLOGAM.slugs.includes(t.ruSlug)
          ? `\n        <p class="subscribe__note">Эта сказка по слогам для тех, кто учится читать: <a href="/skazki/po-slogam/${t.ruSlug}/">«${esc(t.title)}» по слогам</a>.</p>`
          : '';
        const title = isEn
          ? `${t.title} - ${surname || 'folk tale'} | Bukwosha`
          : `${t.title} - ${surname || 'народная сказка'} | Буквоша`;
        const description = t.description;
        const keywords = t.keywords;
        const sourceNote = t.source ? `\n        <p class="subscribe__note">${esc(t.source)}</p>` : '';
        const yearsPart = t.author ? `, ${esc(t.author.years)}` : '';
        const inner = `      ${crumbsHtml(L, items)}
      <div class="page-panel hero-panel">
        <h1>${esc(t.title)}</h1>
        <p class="lead">${esc(t.origin)}${yearsPart}. ${esc(t.description)}</p>
      </div>

      <figure class="tale-ill">
        <img src="/img/skazki/${t.ruSlug}.webp" alt="${esc(t.title)}" width="1200" height="750" loading="lazy">
      </figure>

      <section class="section-card tale-text" aria-labelledby="text">
        <h2 id="text" class="visually-hidden">${L.taleTextH}</h2>
          ${tellText(t)}${sourceNote}
      </section>${ruSyllLink}

      <nav class="tale-nav" aria-label="${L.otherTales}">
        ${navLinks}
      </nav>
${isEn ? '' : taleLetterBlock(t)}
      <section class="section-card" aria-labelledby="play">
        <h2 id="play">${L.playH}</h2>
        <p>${esc(L.playBody)}</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${L.playLink}">${esc(L.playCta)}</a>
        </div>
      </section>`;
        const book = {
          '@context': 'https://schema.org',
          '@type': 'Book',
          name: t.title,
          description,
          url: site + url,
          inLanguage: L.lang,
          genre: isEn ? 'fairy tale' : 'сказка',
          keywords,
          isAccessibleForFree: true,
          audience: { '@type': 'PeopleAudience', suggestedMinAge: 2, suggestedMaxAge: 7 },
          author: t.author ? { '@type': 'Person', name: t.author.name } : undefined,
          publisher: { '@type': 'Organization', name: 'Destiny' },
        };
        pages.push({
          url, dist: `${url.slice(1)}index.html`, lang, ru: isEn ? `/skazki/${ruSec.slug}/${ruTale.slug}/` : undefined,
          html: head({
            L, site, url, title, description, keywords, ogType: 'article',
            jsonld: [book, breadcrumbLd(site, items)],
          }) + '\n' + bodyHtml(inner),
        });
      }
    }

    /* «По слогам»: RU-only кластер из шести коротких сказок */
    if (lang === 'ru') {
      pages.push(poSlogamIndexPage(site));
      const tales = poSlogamTales();
      tales.forEach((t, idx) => pages.push(poSlogamTalePage(site, t, idx, tales)));
    }
  }

  return pages;
}
