/* Генератор раздела «Сказки» (RU и EN): страницы собираются из src/data/skazki.mjs и skazki.en.mjs при сборке.
   Раздел не ссылается с главной и из шапки - только через поиск (sitemap). */
import { SKAZKI_SECTIONS } from '../src/data/skazki.mjs';
import { SKAZKI_EN } from '../src/data/skazki.en.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LABELS = {
  ru: {
    lang: 'ru', locale: 'ru_RU', home: '/', base: '/skazki/', siteName: 'Буквоша',
    crumbsNav: 'Навигация по разделу', homeName: 'Главная', sectionName: 'Сказки',
    indexTitle: 'Сказки для детей: народные и классика русских писателей',
    indexDescription: 'Сказки для детей 2–7 лет: русские и мировые народные сказки, сказки Пушкина и Толстого. Полные тексты для чтения вслух онлайн.',
    indexKeywords: 'сказки для детей, народные сказки, русские сказки, сказки Пушкина, сказки Толстого, читать сказки детям, сказки онлайн',
    indexH1: 'Сказки для детей',
    indexLead: 'Сказки, которые можно читать вслух: короткие народные, большие классические и первые тексты для самостоятельного чтения. Выберите раздел.',
    indexOpen: 'Открыть раздел', rightsH: 'Откуда тексты',
    rightsBody: 'Народные сказки - авторские пересказы сайта «Буквоша». Классические тексты - произведения, перешедшие в общественное достояние (авторы умерли более 70 лет назад). Тексты из Викитеки публикуются с сохранением условий лицензии CC BY-SA и ссылкой на источник.',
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
    indexLead: 'Tales to read aloud: short folk tales, classic stories and first texts for independent reading. Choose a section.',
    indexOpen: 'Open the section', rightsH: 'Where the texts come from',
    rightsBody: 'The folk tales are Bukwosha retellings. The classic texts are works in the public domain (their authors died more than 70 years ago). The English translations of the classics are published under CC BY-SA, with a link to the source.',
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

/* Текст сказки: абзацы и стихи (verse - строки через перенос).
   Горизонтальный баннер ставится в середину текста (2026-12-04): раньше токен
   стоял внизу, сразу под кнопкой «Попробовать в „Буквоше“» - реклама у тап-зоны.
   В середине текста рядом нет кнопок, а родитель читает сказку дольше. */
const tellText = (tale) => {
  const parts = tale.paragraphs
    .map((p) => (typeof p === 'string' ? `<p>${esc(p)}</p>` : `<p class="verse">${p.text.split('\n').map(esc).join('<br>')}</p>`));
  if (parts.length >= 4) {
    parts.splice(Math.floor(parts.length / 2), 0, '<!--AD_SLOT-->');
  }
  return parts.join('\n          ');
};

/* Раздел: RU-оригинал и EN-вариант, объединённые по slug главы/сказки RU. */
const sectionsFor = (lang) => {
  if (lang === 'ru') {
    return SKAZKI_SECTIONS.map((sec) => ({ ...sec, ruSlug: sec.slug, tales: sec.tales.map((t) => ({ ...t, ruSlug: t.slug })) }));
  }
  return SKAZKI_SECTIONS.map((sec) => {
    const en = SKAZKI_EN[sec.slug];
    return {
      ...sec,
      ...en,
      slug: en.slug,
      ruSlug: sec.slug,
      tales: sec.tales.map((t) => ({ ...t, ...en.tales[t.slug], ruSlug: t.slug })),
    };
  });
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
      const cards = sections.map((sec) => `      <section class="section-card accent-edge--blue" aria-labelledby="s-${sec.slug}">
        <div class="card-media"><img class="card-cover" src="/img/og/og-${sec.ruSlug}.webp" width="1200" height="630" loading="lazy" decoding="async" alt="${esc(sec.h1)}"></div>
        <h2 id="s-${sec.slug}"><a href="${base}${sec.slug}/">${esc(sec.h1)}</a></h2>
        <p>${esc(sec.lead)}</p>
        <p><a class="btn btn--outline" href="${base}${sec.slug}/">${L.indexOpen}</a></p>
      </section>`).join('\n');
      const inner = `      ${crumbsHtml(L, items)}
      <div class="page-panel hero-panel">
        <h1>${L.indexH1}</h1>
        <p class="lead">${esc(L.indexLead)}</p>
      </div>

      <!--AD_SLOT-->

${cards}

      <section class="section-card" aria-labelledby="rights">
        <h2 id="rights">${L.rightsH}</h2>
        <p>${esc(L.rightsBody)}</p>
      </section>`;
      pages.push({
        url, dist: `${url.slice(1)}index.html`, lang, ru: isEn ? '/skazki/' : undefined,
        html: head({
          L, site, url, title: L.indexTitle, description: L.indexDescription, keywords: L.indexKeywords, ogType: 'website',
          jsonld: [
            { '@context': 'https://schema.org', '@type': 'CollectionPage', name: L.indexTitle, description: L.indexDescription, url: site + url, inLanguage: L.lang },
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
      const list = sec.tales.map((t) => `      <article class="section-card accent-edge--purple">
        <div class="card-media"><img class="card-cover" src="/img/og/og-${t.ruSlug}.webp" width="1200" height="630" loading="lazy" decoding="async" alt="${esc(t.title)}"></div>
        <h2><a href="${url}${t.ruSlug}/">${esc(t.title)}</a></h2>
        <p>${esc(t.description)}</p>
        <p class="subscribe__note">${esc(t.origin)}</p>
        <p><a class="btn btn--outline" href="${url}${t.ruSlug}/">${L.readTale}</a></p>
      </article>`).join('\n');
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
      </section>

      <nav class="tale-nav" aria-label="${L.otherTales}">
        ${navLinks}
      </nav>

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
  }

  return pages;
}
