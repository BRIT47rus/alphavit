/* По-буквенные лендинги «Буква А» (2026-12-10): хаб /bukva/ + 33 страницы
   /bukva/<slug>/. Одна буква - всё в одном месте: стих и загадка, слова,
   пропись, раскраска, лабиринт, игра и сказка (если название сказки
   начинается с этой буквы). Данные не дублируются: PROPISI/LABIRINTY,
   LETTER_NOTES, стихи из poleznoe/stihi-dlya-bukv.html, сказки из skazki.mjs. */
import {
  esc, HOME, head, bodyHtml, crumbsHtml, breadcrumbLd, audienceLd,
} from './pechat-pages.mjs';
import { PROPISI, LABIRINTY, DRAW_LETTERS } from '../src/data/pechat.mjs';
import { SLOGI_CONSONANT_ORDER, SLOGI_CONSONANT_WORDS } from '../src/data/slogiWords.mjs';
/* Имена файлов озвучки фактов (/audio/fakty/<slug><n>.mp3): уникальные на каждую букву.
   Й и Ы, Е и Э не должны совпадать; Ъ и Ь получают свои имена, иначе вышло бы «1.mp3». */
const FACT_AUDIO_SLUG = {
  'А': 'a', 'Б': 'b', 'В': 'v', 'Г': 'g', 'Д': 'd', 'Е': 'e', 'Ё': 'yo', 'Ж': 'zh',
  'З': 'z', 'И': 'i', 'Й': 'ij', 'К': 'k', 'Л': 'l', 'М': 'm', 'Н': 'n', 'О': 'o',
  'П': 'p', 'Р': 'r', 'С': 's', 'Т': 't', 'У': 'u', 'Ф': 'f', 'Х': 'kh', 'Ц': 'ts',
  'Ч': 'ch', 'Ш': 'sh', 'Щ': 'shch', 'Ъ': 'tz', 'Ы': 'yy', 'Ь': 'mz', 'Э': 'eh',
  'Ю': 'yu', 'Я': 'ya',
};
/* Ссылки на посадочные «Слоги с буквой …»: карта буква -> URL
   (согласные и знаки - из slogi-pages.mjs; у гласных свои таблицы
   tablitsa-a и далее по списку). */
const SLOGI_URLS = Object.fromEntries(
  SLOGI_CONSONANT_ORDER.map((c) => [c, `/pechat/slogi/slogi-${SLOGI_CONSONANT_WORDS[c].slug}/`]),
);
Object.assign(SLOGI_URLS, {
  'Ь': '/pechat/slogi/slogi-myagkij-znak/',
  'Ъ': '/pechat/slogi/slogi-tvyordyj-znak/',
});
import { LETTER_NOTES } from '../src/data/letterNotes.mjs';
import { LETTER_FACTS } from '../src/data/letterFacts.mjs';
import { BUKVY_BY_LETTER } from '../src/data/bukvyZadaniya.mjs';
import { SKAZKI_SECTIONS } from '../src/data/skazki.mjs';
import { DUET_SLUGS } from './skazki-pages.mjs';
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
    if (tale) return { title: tale.title, slug: tale.slug, url: `/skazki/${sec.slug}/${tale.slug}/` };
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
  const facts = LETTER_FACTS[p.letter];
  if (!facts || facts.length !== 3) throw new Error(`bukva: нет 3 фактов «Почемучка» для ${p.letter}`);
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
    ? `Буква ${p.letter} для детей 2–7 лет: стих и загадка, слова на «${p.letter}», 3 факта для почемучек с озвучкой, пропись${lab ? ', раскраска, лабиринт' : ', раскраска'} и игра. Всё о букве - бесплатно.`
    : `Буква ${p.letter} для детей 2–7 лет: стих и загадка, слова на «${p.letter}», 3 факта для почемучек с озвучкой, пропись и игра с этой буквой. Всё о букве - бесплатно.`;
  const keywords = [
    `буква ${p.letter.toLowerCase()} для детей`,
    `стих про букву ${p.letter.toLowerCase()}`,
    `пропись буквы ${p.letter.toLowerCase()}`,
    hasImage ? `раскраска буквы ${p.letter.toLowerCase()}` : null,
    `игра буква ${p.letter.toLowerCase()}`,
    /* Первый вопрос «Почемучки» - уникальный низкочастотный ключ страницы:
       трафик по детским «почему» (2026-12-14). */
    facts[0].q.toLowerCase().replace(/\?+$/, ''),
  ].filter(Boolean).join(', ');

  const paper = [];
  paper.push(`<li><a href="${PROPISI_BASE}bukva-${p.slug}/"><b>Пропись «${p.letter}»</b><span>обвести по контуру, потренировать строчки и раскрасить ${esc(p.word.toLowerCase())}</span></a></li>`);
  const bz = BUKVY_BY_LETTER[p.letter];
  if (bz) paper.push(`<li><a href="/pechat/logopediya/bukvy/${bz.slug}/"><b>Задания «Буква ${p.letter}»</b><span>рабочие листы и онлайн-игры: характеристика звука, место в слове, слоги и слова</span></a></li>`);
  paper.push(`<li><a href="/raskraski/bukva-${p.slug}/"><b>Раскраска «${p.letter}»</b><span>${esc(p.word)} - раскрасить онлайн или распечатать на А4</span></a></li>`);
  if (lab) paper.push(`<li><a href="${LABIRINTY_BASE}bukva-${p.slug}/"><b>Лабиринт «${p.letter}»</b><span>4 листа: собрать слово по буквам и пройти лабиринты внутри буквы</span></a></li>`);
  /* Посадочные слогов (2026-12-14): согласные и знаки - отдельная страница
     со складами и словами; гласные уже ведут на слоговые таблицы. */
  if (SLOGI_URLS[p.letter]) paper.push(`<li><a href="${SLOGI_URLS[p.letter]}"><b>Слоги с буквой ${p.letter}</b><span>склады со всеми гласными и слова по позициям звука</span></a></li>`);
  paper.push(`<li><a href="/poleznoe/stihi-dlya-bukv/"><b>Стихи и загадки для букв</b><span>стих на «${p.letter}» и все остальные буквы</span></a></li>`);

  /* Словарь «Почемучка» (2026-12-14): 3 факта для малыша с озвучкой.
     Тексты - LETTER_FACTS; вопрос первого факта уходит в keywords,
     все три - в JSON-LD FAQPage ниже. Эмодзи факта вне текста (e поле) -
     озвучка читает только вопрос и ответ. */
  const factsItems = facts.map((f, i) => `        <li class="fact" data-audio="${FACT_AUDIO_SLUG[p.letter]}${i + 1}">
          <div class="fact__head">
            <span class="fact__emoji" aria-hidden="true">${f.e}</span>
            <h3 class="fact__q">${esc(f.q)}</h3>
            <button class="fact__say js-only" type="button" data-fact-say aria-label="Послушать: ${esc(f.q)}">🔊</button>
          </div>
          <p class="fact__a">${esc(f.a)}</p>
        </li>`).join('\n');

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

  /* Сказка на букву (2026-12-14): у сказок теперь есть режимы - «Читаем
     вдвоём» (только у шести коротких, список DUET_SLUGS) и запись своим
     голосом (на любой сказке). Ссылка ведёт на полную страницу сказки. */
  const taleDuet = Boolean(tale) && DUET_SLUGS.includes(tale.slug);
  const taleBlock = tale ? `

      <section class="section-card accent-edge--green" aria-labelledby="tale">
        <h2 id="tale">Сказка на букву ${p.letter}</h2>
        <p>«${esc(tale.title)}» начинается с буквы ${p.letter} - прочитайте её вслух${taleDuet ? ', а потом включите «Читаем вдвоём»: простые слова там крупно, со слогами и ударением' : ''}. На странице сказки можно и записать её своим голосом.</p>
        <p><a class="btn btn--outline" href="${tale.url}">Читать «${esc(tale.title)}»</a></p>
      </section>` : '';

  const art = p.image
    ? `/img/raskraski/${p.image}.webp`
    : (p.art ? `/img/words/${p.art}.webp` : null);
  const illBlock = art ? `
      <figure class="bukva-ill">
        <img src="${art}" alt="Буква ${p.letter} и картинка-ассоциация: ${esc(p.word)}" width="1024" height="1024" loading="lazy" decoding="async">
      </figure>` : '';

  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <p class="letter-hero__big" aria-hidden="true">${p.letter}</p>
        <h1>${hasImage ? `Буква ${p.letter}: игра, пропись и раскраска` : `Буква ${p.letter}: игра и пропись`}</h1>
        <p class="lead">${p.letter} - ${idx + 1}-я буква алфавита. Слова на эту букву: ${notes.words.map((w) => esc(w.toLowerCase())).join(', ')}. Ниже - всё для одной буквы: послушать, найти в игре, обвести, ${actions ? `раскрасить или пройти лабиринт` : 'потренировать руку'} и прочитать стих.</p>
        <div class="btn-row btn-row--spaced">
          <a class="btn btn-cta" href="${gameLink(p)}" target="_blank" rel="noopener" data-game-link>▶ Играть с буквой ${p.letter}</a>
          <a class="btn btn--outline" href="${PROPISI_BASE}bukva-${p.slug}/">Пропись «${p.letter}»</a>
        </div>
      </div>${illBlock}

      <!--AD_SLOT-->

      <section class="section-card accent-edge--blue" aria-labelledby="about">
        <h2 id="about">Как выглядит и звучит</h2>
        <p>${notes.focus}</p>
        <p><strong>Слова на букву ${p.letter}:</strong> ${notes.words.map((w) => esc(w.toLowerCase())).join(', ')}.</p>
        <p class="subscribe__note">В игре буква звучит своим звуком, а не названием: так ребёнку проще соединить её со слогом.</p>
      </section>

      <section class="section-card accent-edge--red" aria-labelledby="facts">
        <h2 id="facts">Словарь «Почемучка»: 3 факта для малыша</h2>
        <p>Первая энциклопедия на каждую букву: маленькие «почему» про слова на «${p.letter}» - с большими ответами. Нажмите 🔊 - Буквоша прочитает вопрос и ответ вслух.</p>
        <ul class="facts-list" data-facts>
${factsItems}
        </ul>
        <div class="facts-actions js-only">
          <button class="btn btn--outline" type="button" data-facts-all>🔊 Послушать все 3 факта</button>
        </div>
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
        <p>Если ребёнок уверенно узнаёт букву ${p.letter}, взрослый может отметить её в коллекции.</p>
        <div class="letter-actions">
          <button type="button" class="btn" data-collect-letter="${p.letter}" hidden>Добавить <span>${p.letter}</span></button>
          <a class="letter-case" data-letter-case href="/treker-bukv/#collection">
            <span class="letter-sticker" data-letter-sticker aria-hidden="true">★</span>
            <span><strong>Мои буквы →</strong><span data-treker-count role="status"></span></span>
          </a>
        </div>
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
    ...(bz ? [{ name: `Задания «Буква ${p.letter}»`, url: `/pechat/logopediya/bukvy/${bz.slug}/` }] : []),
    { name: `Раскраска «${p.letter}»`, url: `/raskraski/bukva-${p.slug}/` },
    ...(lab ? [{ name: `Лабиринт «${p.letter}»`, url: `${LABIRINTY_BASE}bukva-${p.slug}/` }] : []),
    { name: `Стихи и загадки для букв`, url: '/poleznoe/stihi-dlya-bukv/' },
    ...(tale ? [{ name: `Сказка «${tale.title}»`, url: tale.url }] : []),
  ];

  /* Озвучка «Почемучки»: /js/facts.js только на страницах букв (хабу не нужен).
     Cache-bust (?v=) добавит сборка через ASSET_SOURCES. */
  const extraScript = '  <script src="/js/facts.js" defer></script>\n  <script type="module" src="/js/treker.js"></script>\n';

  return {
    url,
    dist: `${url.slice(1)}index.html`,
    html: head({
      site, url, title, description, keywords,
      links: '  <link rel="stylesheet" href="/css/letter-magic.css">\n',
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
        /* «Почемучка»: детские вопросы страницы уходят в FAQPage - шанс на
           расширенный сниппет в выдаче по запросам «почему ...» (2026-12-14). */
        {
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: facts.map((f) => ({
            '@type': 'Question', name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, extraScript),
  };
};

const hubPage = (site) => {
  const url = BASE;
  const items = [HOME, HUB_CRUMB];
  const cards = PROPISI.map((p) => `          <li><a href="${BASE}${p.slug}/"><span class="alphabet-grid__letter">${p.letter}</span><span class="alphabet-grid__word">${esc(p.word)}</span></a></li>`).join('\n');
  const title = 'Буквы русского алфавита: 33 буквы, игры и факты | Буквоша';
  const description = '33 буквы русского алфавита для детей 2–7 лет: стих и загадка, слова, 3 факта «Почемучки» с озвучкой, пропись, раскраска, лабиринт, игра и сказка. Выберите букву.';
  /* FAQ хаба (2026-12-14): один массив - видимые вопросы и JSON-LD.
     Запросы «сколько букв в алфавите», «с какого возраста учить буквы»,
     «что такое почемучка» - массовые детские и родительские. */
  const faq = [
    { q: 'Сколько букв в русском алфавите?', a: '33 буквы: 10 гласных, 21 согласная и две буквы без звука - мягкий и твёрдый знаки. На сайте у каждой буквы своя страница.' },
    { q: 'С какого возраста учить буквы?', a: 'Знакомство с буквами - с 2–3 лет по 5–10 минут в игре, а уверенно читать слоги дети начинают к 5–6 годам. Начинать лучше с А, О, М, К, Т: из них легко складываются первые слоги.' },
    { q: 'Что такое «Почемучка» на странице буквы?', a: 'Это три детских вопроса с ответами про слова на эту букву - например, «Почему арбуз полосатый?» на букву А. Вопрос и ответ можно послушать: Буквоша прочитает их вслух.' },
    { q: 'Нужно ли платить или регистрироваться?', a: 'Нет. Все страницы букв, прописи, раскраски и игры - бесплатно, без регистрации. Печатные листы можно скачать и распечатать на А4.' },
  ];
  const faqLd = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel hero-panel--art">
        <div class="hero-panel__body">
        <h1>Буквы русского алфавита</h1>
        <p class="lead">У каждой буквы своя страница: стих и загадка, слова, три факта для почемучек с озвучкой, пропись, раскраска, лабиринт, игра и сказка, которая начинается с этой буквы. Выберите букву, с которой сегодня работаете, - и не нужно искать листы по всему сайту.</p>
        </div>
        <img class="hero-art" src="/img/og/og-bukva.webp" srcset="/img/og/og-bukva-640.webp 640w, /img/og/og-bukva.webp 1200w" sizes="(min-width: 900px) 300px, 320px" width="1200" height="630"
          alt="Девочка ловит разноцветные буквы" loading="lazy" decoding="async">
      </div>

      <!--AD_SLOT-->

      <section class="section-card accent-edge--blue" aria-labelledby="letters">
        <h2 id="letters">Выберите букву</h2>
        <ul class="alphabet-grid">
${cards}
        </ul>
      </section>

      <section class="section-card accent-edge--red" aria-labelledby="what">
        <h2 id="what">Что есть на странице каждой буквы</h2>
        <p><b>Стих и загадка.</b> Короткий стих про букву и загадка с отгадкой - чтобы буква запомнилась на слух.</p>
        <p><b>Слова на букву.</b> Простые слова, в которых буква слышится в начале: их легко проговорить и найти вокруг.</p>
        <p><b>«Почемучка»: 3 факта с озвучкой.</b> Маленькие «почему» про эти слова и большие ответы - первая энциклопедия малыша. Нажмите 🔊 - Буквоша прочитает вопрос и ответ вслух.</p>
        <p><b>Пропись, раскраска, лабиринт.</b> Обвести по контуру, раскрасить, провести по лабиринту - одна буква четырьмя способами «потрогать руками». Всё печатается на А4.</p>
        <p><b>Игра.</b> Кнопка «Играть с буквой» открывает игру «Буквошу»: буква звучит своим звуком, а не названием - так проще соединить её со слогом.</p>
        <p><b>Сказка на букву.</b> Если название сказки начинается с этой буквы, со страницы можно сразу перейти к тексту: прочитать вслух, записать своим голосом, а короткую - включить <a href="/skazki/">«Читаем вдвоём»</a>.</p>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">С чего начать</h2>
        <p>Не обязательно идти по алфавиту: сначала буквы, которые легко складываются в слоги, - А, О, М, К, Т. Почему так - в статье <a href="/poleznoe/s-kakih-bukv-nachinat/">«С каких букв начинать»</a>.</p>
        <p>Нужен готовый маршрут на неделю? Откройте <a href="/plan-na-nedelyu/">план занятий</a> или <a href="/zadanie-na-segodnya/">задание на сегодня</a>. Если ребёнок путает похожие буквы, начните с <a href="/chto-delat-esli/">навигатора по трудностям</a>.</p>
      </section>

      <section class="section-card" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <details class="disclosure">
          <summary>${esc(f.q)}</summary>
          <div class="disclosure__body"><p>${esc(f.a)}</p></div>
        </details>`).join('\n')}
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
      keywords: 'буквы русского алфавита для детей, буква для дошкольника, прописи и раскраски по буквам, стихи про буквы, игры с буквами, факты для детей, почемучка, почему арбуз полосатый, зачем ёжику иголки',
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
        faqLd,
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
