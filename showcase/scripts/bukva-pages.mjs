/* По-буквенные лендинги «Буква А» (2026-12-10): хаб /bukva/ + 33 страницы
   /bukva/<slug>/. Одна буква - всё в одном месте: стих и загадка, слова,
   пропись, раскраска, лабиринт, игра и сказка (если название сказки
   начинается с этой буквы). Данные не дублируются: PROPISI/LABIRINTY,
   LETTER_NOTES, стихи из poleznoe/stihi-dlya-bukv.html, сказки из skazki.mjs. */
import {
  esc, HOME, head, bodyHtml, crumbsHtml, breadcrumbLd, audienceLd,
} from './pechat-pages.mjs';
import { PROPISI, LABIRINTY, DRAW_LETTERS } from '../src/data/pechat.mjs';
import { LETTER_NOTES } from '../src/data/letterNotes.mjs';
import { SKAZKI_SECTIONS } from '../src/data/skazki.mjs';
import { readPoems } from './stihi.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/bukva/';
const HUB_CRUMB = { name: 'Буквы', url: BASE };
const PROPISI_BASE = '/pechat/propisi/';
const LABIRINTY_BASE = '/pechat/labirinty/';

const labirintBySlug = new Map(LABIRINTY.map((l) => [l.slug, l]));

const taleFor = (letter) => {
  for (const sec of SKAZKI_SECTIONS) {
    const tale = sec.tales.find((t) => t.title.trim().charAt(0).toUpperCase() === letter);
    if (tale) return { title: tale.title, url: `/skazki/${sec.slug}/${tale.slug}/` };
  }
  return null;
};

const gameLink = (p) => (DRAW_LETTERS.includes(p.letter)
  ? `${GAME_ROOT}/draw-letter?letter=${encodeURIComponent(p.letter)}`
  : `${GAME_ROOT}/game?letter=${encodeURIComponent(p.letter)}`);

const letterPage = (site, p, idx, poemsMap) => {
  const url = `${BASE}${p.slug}/`;
  const items = [HOME, HUB_CRUMB, { name: `Буква ${p.letter}`, url }];
  const notes = LETTER_NOTES[p.letter];
  if (!notes) throw new Error(`bukva: нет letterNotes для ${p.letter}`);
  const poem = poemsMap.get(p.letter);
  const lab = labirintBySlug.get(p.slug);
  const tale = taleFor(p.letter);
  const prev = PROPISI[idx - 1];
  const next = PROPISI[idx + 1];
  const hasImage = Boolean(p.image);
  const actions = [hasImage ? 'раскраска' : null, lab ? 'лабиринт' : null].filter(Boolean).join(', ');

  const title = hasImage
    ? `Буква ${p.letter}: игра, пропись, раскраска | Буквоша`
    : `Буква ${p.letter}: игра и пропись | Буквоша`;
  const description = hasImage
    ? `Буква ${p.letter} для детей 2–7 лет: стих и загадка, слова на «${p.letter}», пропись${lab ? ', раскраска, лабиринт' : ', раскраска'} и игра. Всё о букве в одном месте - бесплатно.`
    : `Буква ${p.letter} для детей 2–7 лет: стих и загадка, слова на «${p.letter}», пропись и игра с этой буквой. Всё о букве в одном месте - бесплатно.`;
  const keywords = [
    `буква ${p.letter.toLowerCase()} для детей`,
    `стих про букву ${p.letter.toLowerCase()}`,
    `пропись буквы ${p.letter.toLowerCase()}`,
    hasImage ? `раскраска буквы ${p.letter.toLowerCase()}` : null,
    `игра буква ${p.letter.toLowerCase()}`,
  ].filter(Boolean).join(', ');

  const paper = [];
  paper.push(`<li><a href="${PROPISI_BASE}bukva-${p.slug}/"><b>Пропись «${p.letter}»</b><span>обвести по контуру, потренировать строчки и раскрасить ${esc(p.word.toLowerCase())}</span></a></li>`);
  if (hasImage) paper.push(`<li><a href="/raskraski/bukva-${p.slug}/"><b>Раскраска «${p.letter}»</b><span>${esc(p.word)} - раскрасить онлайн или распечатать на А4</span></a></li>`);
  if (lab) paper.push(`<li><a href="${LABIRINTY_BASE}bukva-${p.slug}/"><b>Лабиринт «${p.letter}»</b><span>провести котёнка к звёздочке и собрать слово по буквам</span></a></li>`);
  paper.push(`<li><a href="/poleznoe/stihi-dlya-bukv/"><b>Стихи и загадки для букв</b><span>стих на «${p.letter}» и все остальные буквы</span></a></li>`);

  const poemBlock = poem ? `
      <p class="poem">${poem.poems[0]}</p>
      ${poem.poems[1] ? `<p class="poem">${poem.poems[1]}</p>` : ''}
      <details class="disclosure">
        <summary>Загадка на букву ${p.letter}</summary>
        <div class="disclosure__body">
          <p class="poem">${poem.riddle || ''}</p>
          <p><strong>Отгадка:</strong> ${esc(poem.answer || '')}</p>
        </div>
      </details>` : '';

  const taleBlock = tale ? `

      <section class="section-card accent-edge--green" aria-labelledby="tale">
        <h2 id="tale">Сказка на букву ${p.letter}</h2>
        <p>«${esc(tale.title)}» начинается с буквы ${p.letter} - можно прочитать её вслух, а потом вернуться к листу.</p>
        <p><a class="btn btn--outline" href="${tale.url}">Читать «${esc(tale.title)}»</a></p>
      </section>` : '';

  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <p class="letter-hero__big" aria-hidden="true">${p.letter}</p>
        <h1>${hasImage ? `Буква ${p.letter}: игра, пропись и раскраска` : `Буква ${p.letter}: игра и пропись`}</h1>
        <p class="lead">${p.letter} - ${idx + 1}-я буква алфавита. Слова на эту букву: ${notes.words.map((w) => esc(w.toLowerCase())).join(', ')}. Ниже - всё для одной буквы: послушать, найти в игре, обвести, ${actions ? `раскрасить или пройти лабиринт` : 'потренировать руку'} и прочитать стих.</p>
        <div class="btn-row btn-row--spaced">
          <a class="btn btn-cta" href="${gameLink(p)}" target="_blank" rel="noopener" data-game-link>▶ Играть с буквой ${p.letter}</a>
          <a class="btn btn--outline" href="${PROPISI_BASE}bukva-${p.slug}/">Пропись «${p.letter}»</a>
        </div>
      </div>

      <section class="section-card accent-edge--blue" aria-labelledby="about">
        <h2 id="about">Как выглядит и звучит</h2>
        <p>${notes.focus}</p>
        <p><strong>Слова на букву ${p.letter}:</strong> ${notes.words.map((w) => esc(w.toLowerCase())).join(', ')}.</p>
        <p class="subscribe__note">В игре буква звучит своим звуком, а не названием: так ребёнку проще соединить её со слогом.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="poem">
        <h2 id="poem">Стих и загадка на букву ${p.letter}</h2>${poemBlock}
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="paper">
        <h2 id="paper">Пропись, раскраска и лабиринт</h2>
        <p>Одна буква - четыре способа потрогать её руками: обвести, раскрасить, провести по лабиринту и услышать в игре.</p>
        <ul class="related-list">
          ${paper.join('\n          ')}
        </ul>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p><strong>Частая ошибка.</strong> ${notes.mistake}</p>
        <p><strong>Как проверить.</strong> ${notes.check}</p>
        <details class="disclosure">
          <summary>Если ребёнок пишет левой рукой</summary>
          <div class="disclosure__body"><p>${notes.lefty}</p></div>
        </details>
      </section>${taleBlock}

      <section class="section-card" aria-labelledby="more">
        <h2 id="more">Другие буквы</h2>
        <p><a href="${BASE}">Все 33 буквы</a> - выберите следующую. Если не знаете, с какой начать, поможет статья <a href="/poleznoe/s-kakih-bukv-nachinat/">«С каких букв начинать»</a>.</p>
        <nav class="tale-nav" aria-label="Соседние буквы">
          ${prev ? `<a class="btn btn--outline" href="${BASE}${prev.slug}/">← ${prev.letter}, ${esc(prev.word)}</a>` : '<span></span>'}
          <a class="btn btn--outline" href="${BASE}">Все буквы</a>
          ${next ? `<a class="btn btn--outline" href="${BASE}${next.slug}/">${next.letter}, ${esc(next.word)} →</a>` : '<span></span>'}
        </nav>
      </section>`;

  const resources = [
    { name: `Пропись «${p.letter}»`, url: `${PROPISI_BASE}bukva-${p.slug}/` },
    ...(hasImage ? [{ name: `Раскраска «${p.letter}»`, url: `/raskraski/bukva-${p.slug}/` }] : []),
    ...(lab ? [{ name: `Лабиринт «${p.letter}»`, url: `${LABIRINTY_BASE}bukva-${p.slug}/` }] : []),
    { name: `Стихи и загадки для букв`, url: '/poleznoe/stihi-dlya-bukv/' },
    ...(tale ? [{ name: `Сказка «${tale.title}»`, url: tale.url }] : []),
  ];

  return {
    url,
    dist: `${url.slice(1)}index.html`,
    html: head({
      site, url, title, description, keywords,
      ogType: 'website',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'WebPage',
          name: title, description, url: site + url, inLanguage: 'ru',
          isFamilyFriendly: true, audience: audienceLd,
          about: { '@type': 'Thing', name: `Буква ${p.letter}` },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: resources.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: site + r.url })),
          },
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

const hubPage = (site) => {
  const url = BASE;
  const items = [HOME, HUB_CRUMB];
  const cards = PROPISI.map((p) => `          <li><a href="${BASE}${p.slug}/"><span class="alphabet-grid__letter">${p.letter}</span><span class="alphabet-grid__word">${esc(p.word)}</span></a></li>`).join('\n');
  const title = 'Буквы русского алфавита: занятия по буквам | Буквоша';
  const description = '33 буквы русского алфавита: у каждой - стих и загадка, слова, пропись, раскраска, лабиринт и игра. Выберите букву и занимайтесь 5-10 минут.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Буквы русского алфавита</h1>
        <p class="lead">У каждой буквы своя страница: стих и загадка, слова, пропись, раскраска, лабиринт и игра. Выберите букву, с которой сегодня работаете, - и не нужно искать листы по всему сайту.</p>
      </div>

      <section class="section-card accent-edge--blue" aria-labelledby="letters">
        <h2 id="letters">Выберите букву</h2>
        <ul class="alphabet-grid">
${cards}
        </ul>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">С чего начать</h2>
        <p>Не обязательно идти по алфавиту: сначала буквы, которые легко складываются в слоги, - А, О, М, К, Т. Почему так - в статье <a href="/poleznoe/s-kakih-bukv-nachinat/">«С каких букв начинать»</a>.</p>
        <p>Нужен готовый маршрут на неделю? Откройте <a href="/plan-na-nedelyu/">план занятий</a> или <a href="/zadanie-na-segodnya/">задание на сегодня</a>. Если ребёнок путает похожие буквы, начните с <a href="/chto-delat-esli/">навигатора по трудностям</a>.</p>
      </section>

      <section class="section-card section-card--dark" aria-labelledby="play">
        <h2 id="play">Буква в игре</h2>
        <p>Игра «Буквоша» озвучивает задание и даёт ребёнку потрогать букву: найти, обвести, собрать слово.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url,
    dist: `${url.slice(1)}index.html`,
    html: head({
      site, url, title, description,
      keywords: 'буквы русского алфавита для детей, буква для дошкольника, прописи и раскраски по буквам, стихи про буквы, игры с буквами',
      ogType: 'website',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'CollectionPage',
          name: title, description, url: site + url, inLanguage: 'ru', audience: audienceLd,
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: PROPISI.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: `Буква ${p.letter}`, url: `${site}${BASE}${p.slug}/` })),
          },
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function bukvaPages(site) {
  const poems = readPoems();
  const pages = [hubPage(site)];
  PROPISI.forEach((p, idx) => pages.push(letterPage(site, p, idx, poems)));
  return pages;
}
