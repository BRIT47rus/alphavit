/* Разрезные пазлы «Картинка + слово» (/pechat/pazly-slova/, 2026-12-08).
   Лист = 1 слово: картинка-трафарет (src/data/trafarety.mjs) разрезана на вертикальные
   полоски, под каждой полоской - буква слова. Ребёнок собирает картинку и читает слово.
   Кроп картинки - вложенный SVG с viewBox на вертикальный срез исходной фигуры. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions,
} from './pechat-pages.mjs';
import { STENCILS, stencilSvg } from '../src/data/trafarety.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/pazly-slova/';
const HUB_CRUMB = { name: 'Пазлы «Картинка + слово»', url: BASE };

const stencilWord = (slug) => STENCILS.find((s) => s.slug === slug)?.word ?? slug.toUpperCase();

/* Внутренняя разметка фигуры (без корневого <svg>) для вложенного кропа */
const stencilInner = (slug) => {
  const raw = stencilSvg(slug);
  return raw.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
};

/* Одна полоска: вертикальный срез картинки + буква */
const stripHtml = (slug, letter, index, total) => {
  const step = 100 / total;
  const x = index * step;
  const inner = stencilInner(slug);
  const last = index === total - 1;
  return `<div style="display:inline-block;vertical-align:top;padding:6px ${last ? '8px' : '8px'} 10px;border-right:${last ? 'none' : '2px dashed #b3a79b'}">
          <svg viewBox="${x} 0 ${step} 100" preserveAspectRatio="xMidYMid meet" style="height:105mm;width:auto;display:block;margin:0 auto" aria-hidden="true">${inner}</svg>
          <div style="text-align:center;font-size:2.4em;font-weight:700;line-height:1.1;margin-top:2mm">${esc(letter)}</div>
        </div>`;
};

const puzzleSheet = (slug) => {
  const word = stencilWord(slug);
  const letters = [...word];
  const strips = letters.map((ch, i) => stripHtml(slug, ch, i, letters.length)).join('\n');
  const body = `      <p class="sheet__title">Пазл: ${esc(word)}</p>
      <p class="sheet__sub">✂ Разрежьте по пунктиру, перемешайте полоски и соберите картинку</p>
      <div style="display:flex;justify-content:center">
${strips}
      </div>
      <div class="hodilka-rules">
        <p><b>Как собрать</b></p>
        <p>Разрежьте лист на полоски и перемешайте. Ребёнок собирает картинку по кусочкам, а буквы под полосками подсказывают порядок: получилось слово ${esc(word)}!</p>
      </div>`;
  return sheetFrame('Пазл «Картинка + слово»', body, `${GAME_ROOT}/build-word`, `Собери слово в игре бесплатно: <b>bukwosha.ru</b>`);
};

const puzzlePage = (site, slug) => {
  const word = stencilWord(slug);
  const url = `${BASE}pazl-${slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: word, url }];
  const title = `Пазл «${word}»: разрезать и собрать слово - А4 | Буквоша`;
  const description = `Разрезной пазл для детей 4-7 лет: картинка ${word.toLowerCase()} из полосок и буквы под ними. Распечатайте А4, разрежьте по пунктиру - соберите картинку и прочитайте слово.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Пазл «${esc(word)}»</h1>
        <p class="lead">Разрежьте лист на вертикальные полоски и перемешайте. Ребёнок собирает картинку и вместе с ней складывает слово ${esc(word)}: каждая полоска - одна буква.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${puzzleSheet(slug)}
        ${printActions(`${GAME_ROOT}/build-word`, 'Собрать слово в игре')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <p>Для первого раза соберите пазл вместе: взрослый держит полоски, ребёнок командует «эта - в начало». Со второго раза малыш собирает сам, ориентируясь на кусочки картинки и на буквы внизу.</p>
        <p>Когда пазл собран, прочитайте слово по слогам и спросите, где живёт ${esc(word.toLowerCase())}: отгадайте загадку или найдите предмет в комнате. Собрать то же слово из слогов можно в игре <a href="${GAME_ROOT}/build-word">«Собери слово»</a> - QR-код на листе.</p>
        <p>Другие пазлы: ${[...['flag', 'tort', 'grib', 'sova', 'luna', 'rybka']]
          .filter((s) => s !== slug)
          .map((s) => `<a href="${BASE}pazl-${s}/">${esc(stencilWord(s).toLowerCase())}</a>`)
          .join(', ')}. Все пазлы - <a href="${BASE}">в списке</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/pazly-slova/pazl-${slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `пазлы распечатать, пазл ${word.toLowerCase()} для детей, разрезные картинки слова, пазлы для чтения, игры со словами а4`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, `Пазл «${word}»`, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб ── */
const PUZZLES = ['flag', 'tort', 'grib', 'sova', 'luna', 'rybka'];

const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Пазлы «Картинка + слово» для печати А4 | Буквоша';
  const description = 'Разрезные пазлы для детей 4-7 лет: картинка из полосок, под каждой - буква слова. Соберите картинку и прочитайте слово. Листы А4 бесплатно.';
  const gameLink = `${GAME_ROOT}/build-word`;
  const cards = PUZZLES.map((slug) => {
    const word = stencilWord(slug);
    return `<section class="section-card accent-edge--${['blue', 'green', 'gold', 'purple'][PUZZLES.indexOf(slug) % 4]}" aria-labelledby="p-${slug}">
        <h2 id="p-${slug}"><a href="${BASE}pazl-${slug}/">Пазл «${esc(word)}»</a></h2>
        <p>${esc(word.length)} полосок с кусочками картинки и буквами: соберите ${esc(word.toLowerCase())} и прочитайте слово целиком.</p>
        <p><a class="btn btn--outline" href="${BASE}pazl-${slug}/">Распечатать</a></p>
      </section>`;
  }).join('\n\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Пазлы «Картинка + слово»</h1>
        <p class="lead">Разрезной пазл и чтение в одном листе: картинка режется на полоски, под каждой полоской - буква. Собрал картинку - прочитал слово.</p>
      </div>

${cards}

      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <p>Разрежьте лист на полоски по пунктиру и перемешайте. Ребёнок собирает картинку по кусочкам, а буквы внизу подсказывают порядок полосок. Собрали - прочитайте слово по слогам и спросите, где живёт этот предмет в доме.</p>
        <p>Первый пазл собирайте вместе: пусть ребёнок командует «эта - в начало», а вы складываете. Через пару листов пазл пойдёт сам - и слово за ним.</p>
        <p>Собрать те же слова из слогов можно в игре <a href="${gameLink}">«Собери слово»</a>.</p>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/pazly-slova/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'пазлы для детей распечатать, разрезные пазлы слова, пазлы для чтения а4, игры со словами для дошкольников, картинки из полосок',
      ogType: 'website',
      jsonld: [
        creativeLd(site, BASE, 'Пазлы «Картинка + слово»', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

export function pazlyPages(site) {
  return [hubPage(site), ...PUZZLES.map((slug) => puzzlePage(site, slug))];
}
