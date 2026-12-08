/* Книжки-малышки (/pechat/knizhki/, 2026-12-08): мини-книжка на 8 страниц из одного
   листа А4. Лист = 4 горизонтальные полоски, в каждой две страницы (страница спереди
   и её оборот после сгиба). Разрезали по пунктиру, сложили каждую полоску пополам,
   вложили по номерам страниц и сшили степлером у левого края. Картинки - трафареты
   из src/data/trafarety.mjs (их же можно раскрасить). */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions,
} from './pechat-pages.mjs';
import { STENCILS, stencilSvg } from '../src/data/trafarety.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/knizhki/';
const HUB_CRUMB = { name: 'Книжки-малышки', url: BASE };

const stencilWord = (slug) => STENCILS.find((s) => s.slug === slug)?.word ?? slug.toUpperCase();

const BOOKS = [
  { slug: 'osen', name: 'Осень', pages: ['grib', 'list', 'zholyd', 'ryabina', 'tykva', 'ezhik'] },
  { slug: 'kosmos', name: 'Космос', pages: ['raketa', 'sputnik', 'planeta', 'kometa', 'luna', 'zvezda'] },
  { slug: 'zima', name: 'Зима', pages: ['snegovik', 'elka', 'snezhinka', 'shar', 'kolokolchik', 'olen'] },
];

/* Одна страница полоски: картинка + слово + номер страницы */
const pageHtml = (content, pageNo) => `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;position:relative;padding:1mm 2mm 0">
          <span style="position:absolute;top:1mm;left:3mm;font-size:0.62em;color:#7d6352">стр. ${pageNo}</span>
          ${content}
        </div>`;

/* фигуры трафаретов квадратные (viewBox 0 0 100 100) - задаём явный размер,
   иначе svg в flex-контейнере схлопывается в ноль */
const sizedStencil = (slug, size = '38mm') =>
  stencilSvg(slug).replace('<svg ', `<svg style="height:${size};width:${size};display:block" `);

const shapePage = (slug, pageNo) => {
  const word = stencilWord(slug);
  return pageHtml(`
          <div style="height:38mm;display:flex;align-items:center;justify-content:center">${sizedStencil(slug)}</div>
          <div style="font-size:1.9em;font-weight:700;line-height:1.15;text-align:center">${esc(word)}</div>`, pageNo);
};

const coverPage = (book, pageNo) => pageHtml(`
          <div style="height:30mm;display:flex;align-items:center;justify-content:center;margin-top:2mm">${sizedStencil(book.cover, '30mm')}</div>
          <div style="font-size:1.35em;font-weight:700;line-height:1.2;text-align:center">Книжка: ${esc(book.name)}</div>`, pageNo);

const backPage = (pageNo) => pageHtml(`
          <div style="height:38mm;display:flex;align-items:center;justify-content:center">${sizedStencil('zvezda6')}</div>
          <div style="font-size:1.25em;font-weight:700;line-height:1.2;text-align:center">Ты прочитал книжку!<br>Прочитай слова маме</div>`, pageNo);

/* Лист: 4 полоски × 2 страницы */
const bookSheet = (book) => {
  /* страницы: 1 обложка, 2-7 слова, 8 финал */
  const seq = [];
  seq.push(['cover', null]);
  book.pages.forEach((slug) => seq.push(['word', slug]));
  seq.push(['back', null]);
  const bands = [];
  for (let b = 0; b < 4; b++) {
    const [t1, s1] = seq[b * 2];
    const [t2, s2] = seq[b * 2 + 1];
    const left = t1 === 'cover' ? coverPage(book, b * 2 + 1) : t1 === 'back' ? backPage(b * 2 + 1) : shapePage(s1, b * 2 + 1);
    const right = t2 === 'cover' ? coverPage(book, b * 2 + 2) : t2 === 'back' ? backPage(b * 2 + 2) : shapePage(s2, b * 2 + 2);
    bands.push(`      <div style="display:flex;height:57mm;${b > 0 ? 'border-top:2px dashed #b3a79b;' : ''}">
${left}
${right}
      </div>`);
  }
  const body = `      <p class="sheet__title">Книжка-малышка: ${esc(book.name)}</p>
      <p class="sheet__sub">✂ Разрежьте по пунктиру на 4 полоски, каждую сложите пополам</p>
${bands.join('\n')}`;
  return sheetFrame('Книжка-малышка', body, GAME_ROOT, `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`);
};

const bookPage = (site, book) => {
  const url = `${BASE}knizhka-${book.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: `Книжка «${book.name}»`, url }];
  const title = `Книжка-малышка «${book.name}»: распечатать и сложить из А4 | Буквоша`;
  const description = `Мини-книжка на 8 страниц из одного листа А4: ${book.pages.slice(0, 3).map((p) => stencilWord(p).toLowerCase()).join(', ')} и другие слова с картинками. Разрежьте, сложите и сшейте - ребёнок читает свою первую книжку.`;
  const wordsList = book.pages.map((p) => `<a href="/pechat/trafarety/${p}/">${esc(stencilWord(p).toLowerCase())}</a>`).join(', ');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Книжка-малышка «${esc(book.name)}»</h1>
        <p class="lead">Свои первые 8 страниц из одного листа: обложка, шесть картинок со словами и финал. Ребёнок раскрашивает, складывает и «читает свою книжку».</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${bookSheet(book)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как сложить книжку</h2>
        <ol>
          <li>Распечатайте лист и дайте ребёнку раскрасить картинки - на каждой странице слово, которое называет картинку.</li>
          <li>Разрежьте лист по пунктиру на 4 полоски.</li>
          <li>Каждую полоску сложите пополам по вертикальной точечной линии - слово окажется снаружи.</li>
          <li>Вложите полоски друг на друга по номерам страниц: 1-2 сверху, 7-8 снизу.</li>
          <li>Скрепите стопку степлером у левого края - книжка готова. Читайте слова по очереди: «ГРИБ! ЛИСТ! ЖЁЛУДЬ!»</li>
        </ol>
        <p>Слова книжки - из раздела трафаретов: ${wordsList}. Картинки на страницах и в трафаретах совпадают, так что книжка продолжается вырезанием и аппликацией.</p>
      </section>`;
  return {
    url,
    dist: `pechat/knizhki/knizhka-${book.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `книжка малышка своими руками, мини книжка из листа а4, книжка для ребёнка распечатать, первые книжки для детей 4-6 лет`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, `Книжка-малышка «${book.name}»`, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Книжки-малышки из одного листа А4 | Буквоша';
  const description = 'Мини-книжки на 8 страниц из одного листа А4: раскрасьте, разрежьте на полоски, сложите и сшейте. Ребёнок читает свою первую книжку - Осень, Космос и Зима.';
  const cards = BOOKS.map((book, idx) => `
      <section class="section-card accent-edge--${['gold', 'blue', 'green'][idx % 3]}" aria-labelledby="k-${book.slug}">
        <h2 id="k-${book.slug}"><a href="${BASE}knizhka-${book.slug}/">Книжка «${esc(book.name)}»</a></h2>
        <p>8 страниц: обложка и шесть картинок со словами - ${book.pages.map((p) => esc(stencilWord(p).toLowerCase())).join(', ')}. Раскрасить, сложить, сшить.</p>
        <p><a class="btn btn--outline" href="${BASE}knizhka-${book.slug}/">Распечатать</a></p>
      </section>`).join('\n\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Книжки-малышки из одного листа</h1>
        <p class="lead">Первая книжка, которую ребёнок делает сам: распечатать, раскрасить, разрезать на полоски, сложить пополам и сшить. Восемь страниц, каждое слово с картинкой.</p>
      </div>

${cards}

      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Почему книжка работает</h2>
        <p>Книжка, которую ребёнок сделал сам, читается иначе: каждое слово «его», каждую картинку он раскрашивал. Слова повторяются по три раза - при раскрашивании, при складывании и при чтении вслух, - и запоминаются без зубрёжки.</p>
        <p>После книжки продолжайте словами из слогов: соберите те же слова в игре <a href="${GAME_ROOT}/build-word">«Собери слово»</a>.</p>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/knizhki/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'книжка малышка из листа а4, мини книжка своими руками для детей, книжка для дошкольника распечатать, первые книжки для чтения',
      ogType: 'website',
      jsonld: [
        creativeLd(site, BASE, 'Книжки-малышки из одного листа А4', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* обложкам нужны свои фигуры */
BOOKS[0].cover = 'list2';
BOOKS[1].cover = 'raketa2';
BOOKS[2].cover = 'snegovik2';

export function knizhkiPages(site) {
  return [hubPage(site), ...BOOKS.map((b) => bookPage(site, b))];
}
