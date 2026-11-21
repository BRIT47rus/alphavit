/* Генератор раздела «Сказки»: страницы собираются из src/data/skazki.mjs при сборке.
   Раздел не ссылается с главной и из шапки — только через поиск (sitemap). */
import { SKAZKI_SECTIONS } from '../src/data/skazki.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* Ночная тема: с 21:00 до 08:00 по местному времени читателя. Класс на <html> ставится до первого кадра. */
const NIGHT_SCRIPT = `<script>(function(){var h=new Date().getHours();if(h>=21||h<8){document.documentElement.classList.add('theme-night');}})();</script>`;

const head = ({ site, url, title, description, keywords, ogType, jsonld }) => `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${NIGHT_SCRIPT}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="keywords" content="${esc(keywords)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${site}${url}">
  <meta name="theme-color" content="#a8d8ff">

  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="${ogType}">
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
${jsonld.map((o) => `  <script type="application/ld+json">\n  ${JSON.stringify(o, null, 2).split('\n').join('\n  ')}\n  </script>`).join('\n')}
</head>`;

const crumbsHtml = (items) =>
  `<nav class="crumbs" aria-label="Навигация по разделу">` +
  items.map((it, i) => (i === items.length - 1 ? `<span>${esc(it.name)}</span>` : `<a href="${it.url}">${esc(it.name)}</a><span aria-hidden="true">›</span>`)).join('') +
  `</nav>`;

const breadcrumbLd = (site, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site + it.url })),
});

const trail = (sec) => ({ name: sec.title, url: `/skazki/${sec.slug}/` });
const HOME = { name: 'Главная', url: '/' };
const SKAZKI = { name: 'Сказки', url: '/skazki/' };

const body = (inner) => `<body>
  <!--HEADER-->

  <main id="main">
    <div class="page page--narrow">
${inner}
    </div>
    <!--AD_SLOT-->
  </main>

  <!--FOOTER-->

  <script src="/js/main.js" defer></script>
</body>
</html>
`;

/* Текст сказки: абзацы и стихи (verse — строки через перенос). */
const tellText = (tale) =>
  tale.paragraphs
    .map((p) => (typeof p === 'string' ? `<p>${esc(p)}</p>` : `<p class="verse">${p.text.split('\n').map(esc).join('<br>')}</p>`))
    .join('\n          ');

export function skazkiPages(site) {
  const pages = [];
  const allTales = SKAZKI_SECTIONS.flatMap((sec) => sec.tales.map((t) => ({ sec, t })));

  /* Главная раздела /skazki/ */
  {
    const url = '/skazki/';
    const title = 'Сказки для детей: народные и классика русских писателей';
    const description = 'Сказки для детей 2–7 лет: русские и мировые народные сказки, сказки Пушкина и Толстого. Полные тексты для чтения вслух онлайн.';
    const keywords = 'сказки для детей, народные сказки, русские сказки, сказки Пушкина, сказки Толстого, читать сказки детям, сказки онлайн';
    const items = [HOME, SKAZKI];
    const cards = SKAZKI_SECTIONS.map((sec) => `      <section class="section-card accent-edge--blue" aria-labelledby="s-${sec.slug}">
        <h2 id="s-${sec.slug}"><a href="/skazki/${sec.slug}/">${esc(sec.h1)}</a></h2>
        <p>${esc(sec.lead)}</p>
        <p><a class="btn btn--outline" href="/skazki/${sec.slug}/">Открыть раздел</a></p>
      </section>`).join('\n');
    const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Сказки для детей</h1>
        <p class="lead">Сказки, которые можно читать вслух: короткие народные, большие классические и первые тексты для самостоятельного чтения. Выберите раздел.</p>
      </div>

${cards}

      <section class="section-card" aria-labelledby="rights">
        <h2 id="rights">Откуда тексты</h2>
        <p>Народные сказки — авторские пересказы сайта «Буквоша». Классические тексты — произведения, перешедшие в общественное достояние (авторы умерли более 70 лет назад). Тексты из Викитеки публикуются с сохранением условий лицензии CC BY-SA и ссылкой на источник.</p>
      </section>`;
    pages.push({
      url, dist: 'skazki/index.html',
      html: head({
        site, url, title, description, keywords, ogType: 'website',
        jsonld: [
          { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + url, inLanguage: 'ru' },
          breadcrumbLd(site, items),
        ],
      }) + '\n<body>' + body(inner).slice('<body>'.length),
    });
  }

  for (const sec of SKAZKI_SECTIONS) {
    const url = `/skazki/${sec.slug}/`;
    const items = [HOME, SKAZKI, trail(sec)];
    const list = sec.tales.map((t) => `      <article class="section-card accent-edge--purple">
        <h2><a href="${url}${t.slug}/">${esc(t.title)}</a></h2>
        <p>${esc(t.description)}</p>
        <p class="subscribe__note">${esc(t.origin)}</p>
        <p><a class="btn btn--outline" href="${url}${t.slug}/">Читать сказку</a></p>
      </article>`).join('\n');
    const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sec.h1)}</h1>
        <p class="lead">${esc(sec.lead)}</p>
      </div>

${list}`;
    pages.push({
      url, dist: `skazki/${sec.slug}/index.html`,
      html: head({
        site, url, title: `${sec.title}: сказки для детей — Буквоша`, description: sec.description, keywords: sec.keywords, ogType: 'website',
        jsonld: [
          {
            '@context': 'https://schema.org', '@type': 'CollectionPage', name: sec.h1, description: sec.description, url: site + url, inLanguage: 'ru',
            mainEntity: { '@type': 'ItemList', itemListElement: sec.tales.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: site + url + t.slug + '/', name: t.title })) },
          },
          breadcrumbLd(site, items),
        ],
      }) + '\n<body>' + body(inner).slice('<body>'.length),
    });
  }

  for (const { sec, t } of allTales) {
    const url = `/skazki/${sec.slug}/${t.slug}/`;
    const items = [HOME, SKAZKI, trail(sec), { name: t.title, url }];
    const idx = sec.tales.indexOf(t);
    const prev = sec.tales[idx - 1];
    const next = sec.tales[idx + 1];
    const navLinks = [
      prev ? `<a class="btn btn--outline" href="/skazki/${sec.slug}/${prev.slug}/">← ${esc(prev.title)}</a>` : '<span></span>',
      `<a class="btn btn--outline" href="/skazki/${sec.slug}/">Все сказки раздела</a>`,
      next ? `<a class="btn btn--outline" href="/skazki/${sec.slug}/${next.slug}/">${esc(next.title)} →</a>` : '<span></span>',
    ].join('\n        ');
    const author = t.author ? { '@type': 'Person', name: t.author.name } : undefined;
    const keywords = t.keywords;
    const title = `${t.title} — ${t.author ? t.author.name.split(' ').slice(-1)[0] : 'народная сказка'} | Буквоша`;
    const description = t.description;
    const sourceNote = t.source ? `\n        <p class="subscribe__note">${esc(t.source)}</p>` : '';
    const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(t.title)}</h1>
        <p class="lead">${esc(t.origin)}${t.author ? `, ${esc(t.author.years)}` : ''}. ${esc(t.description)}</p>
      </div>

      <section class="section-card tale-text" aria-labelledby="text">
        <h2 id="text" class="visually-hidden">Текст сказки</h2>
          ${tellText(t)}${sourceNote}
      </section>

      <nav class="tale-nav" aria-label="Другие сказки раздела">
        ${navLinks}
      </nav>

      <section class="section-card" aria-labelledby="play">
        <h2 id="play">Поиграть после чтения</h2>
        <p>Сказка закрепляется в игре: собирайте слова и слоги, находите буквы, проговаривайте их вслух.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Попробовать в «Буквоше» бесплатно →</a>
        </div>
      </section>`;
    const tale = {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: t.title,
      description,
      url: site + url,
      inLanguage: 'ru',
      genre: 'сказка',
      keywords,
      isAccessibleForFree: true,
      audience: { '@type': 'PeopleAudience', suggestedMinAge: 2, suggestedMaxAge: 7 },
      author,
      publisher: { '@type': 'Organization', name: 'Destiny' },
    };
    pages.push({
      url, dist: `skazki/${sec.slug}/${t.slug}/index.html`,
      html: head({
        site, url, title, description, keywords, ogType: 'article',
        jsonld: [tale, breadcrumbLd(site, items)],
      }) + '\n<body>' + body(inner).slice('<body>'.length),
    });
  }

  return pages;
}
