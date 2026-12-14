/* Посадочные «Слоги с буквой …» (2026-12-14, программное SEO):
 * 20 согласных + страницы Ь и Ъ - /pechat/slogi/slogi-<slug>/.
 * У раздела /pechat/slogi/ уже были таблицы с гласными (tablitsa-a…),
 * с согласными страниц не было - а ищут именно «слоги с буквой Ш»,
 * «слоги с буквой Р». Лист на странице = склады согласной со всеми
 * 10 гласными + слова по позициям звука; кнопки - сразу в «Слоговое
 * пианино» и «Кубики Зайцева». Данные - src/data/slogiWords.mjs.
 * Формат страницы повторяет sylTablePage (pechat-pages.mjs). */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, relatedList,
} from './pechat-pages.mjs';
import { SYL_HARD_VOWELS, SYL_SOFT_VOWELS } from '../src/data/pechat.mjs';
import { SLOGI_CONSONANT_WORDS, SLOGI_SIGN_WORDS, SLOGI_CONSONANT_ORDER, SLOGI_SIGN_SLUGS } from '../src/data/slogiWords.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const SLOGI_BASE = '/pechat/slogi/';
const PIANO = `${GAME_ROOT}/letter-piano`;
const CUBES = `${GAME_ROOT}/zaitsev-cubes`;
const ALL_VOWELS = [...SYL_HARD_VOWELS, ...SYL_SOFT_VOWELS];
/* Звуки, у которых в «Печати и логопедии» есть лист «слова со звуком». */
const SOUND_SLUGS = { 'Р': 'r', 'Л': 'l', 'Ш': 'sh', 'Ж': 'zh', 'С': 's', 'Щ': 'shch', 'Ч': 'ch' };
const slugOf = (c) => SLOGI_CONSONANT_WORDS[c].slug;
export const slogiUrl = (letter) => `/pechat/slogi/slogi-${slugOf(letter)}/`;

/* Подсветить букву в слове (как highlightLetter в pechat-pages, но простая). */
const mark = (word, letter) => esc(word).replace(letter, `<b>${letter}</b>`);

/* ── Страница согласной ─────────────────────────────────────── */
const consonantPage = (site, letter, idx) => {
  const c = SLOGI_CONSONANT_WORDS[letter];
  const url = slogiUrl(letter);
  const always = c.always === 'hard' ? 'Звук всегда твёрдый' : c.always === 'soft' ? 'Звук всегда мягкий' : null;
  const title = `Слоги с буквой ${letter}: таблица и слова — А4 | Буквоша`;
  const description = `Слоги с буквой ${letter} для чтения: склады ${letter}${ALL_VOWELS[0]}-${letter}${ALL_VOWELS[1]}-${letter}${ALL_VOWELS[2]}… на листе А4 и ${c.words.start.length + c.words.mid.length + c.words.end.length} слов по позициям звука. Кнопка сразу в «Слоговое пианино» - слог звучит вслух.`;
  const items = [HOME, SECTION, { name: 'Слоги', url: SLOGI_BASE }, { name: `Слоги с буквой ${letter}`, url }];
  const prev = SLOGI_CONSONANT_ORDER[idx - 1];
  const next = SLOGI_CONSONANT_ORDER[idx + 1];
  const sylCells = ALL_VOWELS.map((v) => `<span class="syl">${letter}${v}</span>`).join('');
  const wordRow = (list) => list.map((w) => mark(w, letter)).join(', ');
  /* Столбики слов: выводим только непустые позиции. */
  const cols = [
    ['Звук в начале', c.words.start],
    ['Звук в середине', c.words.mid],
    ['Звук в конце', c.words.end],
  ].filter(([, list]) => list.length);
  const wordsHtml = cols.map(([label, list]) => `<li><b>${label}</b> - ${wordRow(list)}.</li>`).join('\n          ');
  const alwaysNote = c.always === 'hard'
    ? `<p><strong>Важно.</strong> ${letter} - всегда твёрдый звук, даже перед И и Е. Прочитайте строчки ${letter}И и ${letter}Е «по-сердитому»: «${letter}Ы».</p>`
    : c.always === 'soft'
      ? `<p><strong>Важно.</strong> ${letter} - всегда мягкий звук, даже перед А и У. Строчки ${letter}А и ${letter}У читаются ласково, «в улыбку».</p>`
      : `<p><strong>Пара звуков.</strong> Прочитайте столбик дважды: сначала тихо (глухой вариант), потом с голосом - так понятнее, чем отличается ${letter} от парной буквы.</p>`;
  const faq = [
    { q: `С какого возраста читать слоги с буквой ${letter}?`, a: `Когда ребёнок знает буквы и умеет читать склады с гласными (МА-МО-МУ), слоги с ${letter} вводятся без подготовки - обычно это 4-5 лет. Главный ориентир - интерес, а не возраст.` },
    { q: 'Почему сначала слоги, а не слова?', a: 'Слог (склад) - минимальная единица чтения: ребёнок произносит его одним выдохом и не «складывает» буквы по одной. Слова из слогов идут следующим шагом - списком ниже на странице.' },
    { q: `Как закрепить звук ${letter} в речи?`, a: 'После таблицы проговорите слова из списков по три раза и включите игру: в «Слоговом пианино» слоги звучат вслух - ребёнок слышит правильное произношение с каждого нажатия.' },
  ];
  const faqLd = [{
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }];
  const faqHtml = `
      <section class="section-card" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <details class="disclosure">
          <summary>${esc(f.q)}</summary>
          <div class="disclosure__body"><p>${esc(f.a)}</p></div>
        </details>`).join('\n')}
      </section>`;
  const rel = [
    [`/bukva/${c.slug}/`, `Страница буквы ${letter}`, 'стих, загадка, пропись и игра с этой буквой'],
    [`${SLOGI_BASE}sklady-zayceva/`, 'Склады по Зайцеву', 'вся таблица на одном листе: 20 согласных × 10 гласных'],
  ];
  if (SOUND_SLUGS[letter]) {
    rel.push([`/pechat/logopediya/slova-zvuk-${SOUND_SLUGS[letter]}/`, 'Слова для автоматизации', 'столбики слов - если звук «есть», но не закреплён']);
  }
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Слоги с буквой ${letter}</h1>
        <p class="lead">Десять складов «${letter} + гласная» и слова по позициям звука. Читайте по строчкам и столбикам, затем откройте «Слоговое пианино» - слоги зазвучат вслух.${always ? ` ${always}.` : ''}</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${PIANO}" target="_blank" rel="noopener" data-game-link>▶ Слоговое пианино</a>
          <a class="btn btn--outline" href="${CUBES}" target="_blank" rel="noopener" data-game-link>🧊 Кубики Зайцева</a>
        </div>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame(`Слоги · буква ${esc(letter)}`, `      <p class="sheet__title">Слоги с буквой ${esc(letter)}</p>
      <p class="sheet__sub">Читай по строчкам и по столбикам: ${esc(ALL_VOWELS.join(' '))}</p>
      <div class="sheet__syl" aria-label="Склады: ${esc(letter)} с десятью гласными">
${sylCells}
      </div>`, PIANO, `Слоги звучат в игре: <b>bukwosha.ru</b>`)}
        ${printActions(PIANO, 'Играть со слогами')}
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Как читать слоги с буквой ${letter}</h2>
        <p>${esc(c.note)}</p>
        ${alwaysNote}
        <p><strong>Слова для чтения.</strong> Звук ${letter} в разных местах слова:</p>
        <ul class="slogi-words">
          ${wordsHtml}
        </ul>
      </section>

${relatedList(rel)}

      <nav class="tale-nav" aria-label="Соседние буквы">
        ${prev ? `<a class="btn btn--outline" href="${slogiUrl(prev)}">← Слоги с ${prev}</a>` : '<span></span>'}
        <a class="btn btn--outline" href="${SLOGI_BASE}">Все слоги</a>
        ${next ? `<a class="btn btn--outline" href="${slogiUrl(next)}" data-next>Слоги с ${next} →</a>` : '<span></span>'}
      </nav>
${faqHtml}`;
  return {
    url,
    dist: `pechat/slogi/slogi-${c.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `слоги с буквой ${letter.toLowerCase()}, слоги ${letter.toLowerCase()}а ${letter.toLowerCase()}о ${letter.toLowerCase()}у, слова с буквой ${letter.toLowerCase()} для детей, чтение по слогам распечатать, склады ${letter.toLowerCase()}`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, `Слоги с буквой ${letter}`, description, null),
        breadcrumbLd(site, items),
        ...faqLd,
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Страницы Ь и Ъ ─────────────────────────────────────────── */
const signPage = (site, sign) => {
  const s = SLOGI_SIGN_WORDS[sign];
  const url = `/pechat/slogi/slogi-${s.slug}/`;
  const name = sign === 'Ь' ? 'мягким знаком' : 'твёрдым знаком';
  const title = `Слова с ${name} (${sign}) — читать по слогам, А4 | Буквоша`;
  const description = sign === 'Ь'
    ? `Слова с мягким знаком для чтения: КОНЬ, ДЕНЬ, СОЛЬ, ПАЛЬТО. Объясняем, зачем нужен Ь, пары слов МЕЛ - МЕЛЬ и лист А4 с крупными словами. Бесплатно.`
    : `Слова с твёрдым знаком: ПОДЪЕЗД, ОБЪЁМ, ОБЪЯВЛЕНИЕ. Зачем нужен Ъ, как читать слова по частям и лист А4 для печати. Бесплатно, для детей 5-7 лет.`;
  const items = [HOME, SECTION, { name: 'Слоги', url: SLOGI_BASE }, { name: `Слова с ${sign}`, url }];
  const other = sign === 'Ь' ? 'Ъ' : 'Ь';
  const wordsHtml = s.words.map((w) => `<span class="syl">${esc(w)}</span>`).join('');
  const faq = sign === 'Ь' ? [
    { q: 'Зачем нужен мягкий знак в словах?', a: 'Ь не звучит сам и не даёт слога. Он делает предыдущую согласную мягкой (КОНЬ, СОЛЬ) или разделяет мягкую согласную и гласную (СЕМЬЯ, ПЛАТЬЕ).' },
    { q: 'Когда ребёнок встречает Ь при чтении?', a: 'Сразу после первых слов: КОНЬ, ДЕНЬ, СОЛЬ - частые слова из детских книжек. Поэтому слова с Ь дают вместе с чтением по слогам, а не «после».' },
    { q: 'Как проверить, что ребёнок понял Ь?', a: 'Прочитайте пары: МЕЛ - МЕЛЬ, УГОЛ - УГОЛЬ, БАНК - БАНЬКА. Если смысл меняется и ребёнок слышит мягкость - урок удался.' },
  ] : [
    { q: 'Зачем нужен твёрдый знак в словах?', a: 'Ъ стоит после приставки перед Е, Ё, Ю, Я и отделяет согласную от гласной: ПОДЪЕЗД, ОБЪЁМ. Без него слово читалось бы «подезт».' },
    { q: 'С какого возраста читать слова с Ъ?', a: 'Твёрдый знак встречается в длинных словах, поэтому обычно это 5-7 лет, когда ребёнок уже читает слова целиком и знает приставки ПОД-, ОБ-, В-, РАЗ-.' },
    { q: 'Чем Ъ отличается от Ь?', a: 'Оба знака не звучат и не дают слога. Ь делает согласную мягкой или разделяет её с гласной, а Ъ всегда только разделяет - и стоит только после приставки.' },
  ];
  const faqLd = [{
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }];
  const faqHtml = `
      <section class="section-card" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <details class="disclosure">
          <summary>${esc(f.q)}</summary>
          <div class="disclosure__body"><p>${esc(f.a)}</p></div>
        </details>`).join('\n')}
      </section>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Слова с ${name}: ${sign}</h1>
        <p class="lead">${sign === 'Ь' ? 'Мягкий знак не звучит сам - он командует согласной: делает её мягкой или отрезает её от гласной. Читайте слова списком и парами - так роль Ь слышна сразу.' : 'Твёрдый знак - разделитель: он стоит после приставки перед Е, Ё, Ю, Я и не даёт слову «склеиться». Читайте длинные слова по частям: ПОД-ЪЕЗД, ОБ-ЪЁМ.'}</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${PIANO}" target="_blank" rel="noopener" data-game-link>▶ Слоговое пианино</a>
          <a class="btn btn--outline" href="${CUBES}" target="_blank" rel="noopener" data-game-link>🧊 Кубики Зайцева</a>
        </div>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame(`Знаки · ${esc(sign)}`, `      <p class="sheet__title">Слова с ${esc(sign === 'Ь' ? 'мягким' : 'твёрдым')} знаком</p>
      <p class="sheet__sub">${esc(sign === 'Ь' ? 'Ь не звучит сам - он делает согласную мягкой' : 'Ъ разделяет приставку и корень: ПОД-ЪЕЗД')}</p>
      <div class="sheet__syl sheet__syl--words" aria-label="Слова с ${esc(sign)}">
${wordsHtml}
      </div>`, PIANO, `Слова звучат в игре: <b>bukwosha.ru</b>`)}
        ${printActions(PIANO, 'Играть со слогами')}
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Как читать слова с ${esc(sign)}</h2>
        <p>${esc(s.note)}</p>
        <p>${esc(s.how)}</p>
      </section>

${relatedList([
    [`/pechat/slogi/slogi-${SLOGI_SIGN_SLUGS[other]}/`, `Слова с ${other === 'Ь' ? 'мягким' : 'твёрдым'} знаком`, `страница-пара: слова с ${other}`],
    [`/bukva/${s.slug}/`, `Страница буквы ${sign}`, 'стих, загадка, пропись и игра'],
    [`${SLOGI_BASE}kartochki-2-sloga/`, 'Карточки слов из 2 слогов', 'АР-БУЗ, РЫ-БА, ЛУ-НА - следующий шаг'],
  ])}

      <nav class="tale-nav" aria-label="Между знаками">
        <a class="btn btn--outline" href="/pechat/slogi/slogi-${SLOGI_SIGN_SLUGS[other]}/">← Слова с ${other}</a>
        <a class="btn btn--outline" href="${SLOGI_BASE}">Все слоги</a>
        <span></span>
      </nav>
${faqHtml}`;
  return {
    url,
    dist: `pechat/slogi/slogi-${s.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: sign === 'Ь'
        ? 'слова с мягким знаком для детей, слова с ь списком, мягкий знак 1 класс читать, слоги с мягким знаком, карточки с ь распечатать'
        : 'слова с твёрдым знаком, слова с ъ для детей, твёрдый знак правило просто, слова с ъ списком, карточки с ъ распечатать',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, `Слова с ${name}`, description, null),
        breadcrumbLd(site, items),
        ...faqLd,
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

export const slogiSeoPages = (site) => [
  ...SLOGI_CONSONANT_ORDER.map((letter, idx) => consonantPage(site, letter, idx)),
  ...Object.keys(SLOGI_SIGN_WORDS).map((sign) => signPage(site, sign)),
];
