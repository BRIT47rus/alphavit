/* Книжки-малышки (/pechat/knizhki/, 2026-12-08): мини-книжка на 8 страниц из одного
   листа А4. Лист = 4 горизонтальные полоски, в каждой две страницы (страница спереди
   и её оборот после сгиба). Разрезали по пунктиру, сложили каждую полоску пополам,
   вложили по номерам страниц и сшили степлером у левого края. Картинки - трафареты
   из src/data/trafarety.mjs (их же можно раскрасить). */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions,
} from './pechat-pages.mjs';
import { syllabifyChunk } from './syllables.mjs';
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
  return sheetFrame('Книжка-малышка', body, null, '');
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
        <p>Слова книжки - из раздела трафаретов: ${wordsList}. Картинки на страницах и в трафаретах совпадают, так что книжка продолжается вырезанием и аппликацией. Именную книжку - с именем ребёнка на обложке - можно собрать в <a href="${BASE}svoe-imya/">конструкторе книжек с именем</a>.</p>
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

/* ── Именная книжка-конструктор (/pechat/knizhki/svoe-imya/, 2026-12-14) ──
   Сборка та же: 4 полоски × 2 страницы, печать на одной стороне (дуплекс не нужен).
   Отличия от готовых книжек: имя ребёнка на обложке («ЭТО — МИША!») и на финальной
   странице («Эту книжку прочитал МИША»), слова - по слогам с выделенными гласными.
   Три темы вшиты целиком (лист работает без JS с именем-заглушкой «МИША»),
   две из них скрыты (hidden) и показываются клиентом /js/knizhka-imya.js.
   Имя - спаны data-kn-name: клиент подставляет текстом, разметку сломать нельзя. */

const THEMES = [
  { slug: 'zveri', name: 'Мои звери', cover: 'koshka2', pages: ['koshka', 'sobaka', 'zayats', 'medved', 'rybka', 'loshadka'] },
  { slug: 'prazdnik', name: 'Праздник', cover: 'tort2', pages: ['sharik', 'tort', 'kolpak', 'morozhenoe', 'korona', 'girlyanda'] },
  { slug: 'vesna', name: 'Для мамы', cover: 'serdce2', pages: ['romashka', 'tyulpan', 'serdce', 'babochka', 'chashka', 'podarok'] },
  { slug: 'shkola', name: 'Скоро в школу', cover: 'kniga2', pages: ['portfel', 'karandash', 'lineika', 'penal', 'kniga', 'budilnik'] },
  { slug: 'fevralya', name: '23 февраля', cover: 'samolet2', pages: ['samolet', 'tank', 'korablik', 'soldatik', 'flag', 'zvezdakrug'] },
  { slug: 'pasha', name: 'Пасха', cover: 'tsiplenok2', pages: ['yaytso', 'kulich', 'tsiplenok', 'korzinka', 'krolik', 'pasbell'] },
  { slug: 'maslenitsa', name: 'Масленица', cover: 'blin2', pages: ['blin', 'solnce', 'samovar', 'baranka', 'balalayka', 'platok'] },
];

const VOWELS_UP = 'АЕЁИОУЫЭЮЯ';

/* Слово по слогам, гласные - <b class="vow"> (токен перекрашивается ночной темой). */
const wordSyllHtml = (word) => {
  const syl = syllabifyChunk(word.toLowerCase()).toUpperCase();
  return syl.split('').map((ch) => (VOWELS_UP.includes(ch) ? `<b class="vow">${ch}</b>` : ch)).join('');
};

/* Длинные слова (МО-РО-ЖЕ-НО-Е) не должны переноситься на две строки - кегль по длине. */
const wordFontEm = (word) => {
  const n = syllabifyChunk(word.toLowerCase()).length;
  return n <= 6 ? '1.9em' : n <= 8 ? '1.6em' : n <= 10 ? '1.35em' : '1.15em';
};

/* Страница полоски именной книжки: контент по центру страницы (полосы
   подстраиваются под лист, картинка не «уезжает» к краю). */
const knPageHtml = (content, pageNo) => `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;padding:0.12em 0.25em 0">
          <span style="position:absolute;top:0.12em;left:0.37em;font-size:0.62em;color:#7d6352">стр. ${pageNo}</span>
          ${content}
        </div>`;

const knCover = (theme, pageNo) => knPageHtml(`
          <div style="height:2.5em;display:flex;align-items:center;justify-content:center">${sizedStencil(theme.cover, '2.5em')}</div>
          <div style="font-size:1.3em;font-weight:800;line-height:1.2;text-align:center">ЭТО — <span data-kn-name>МИША</span>!</div>
          <div style="font-size:0.9em;font-weight:700;color:#7d6352;text-align:center"><span data-kn-syl>МИ-ША</span></div>`, pageNo);

const knWord = (slug, pageNo) => {
  const word = stencilWord(slug);
  return knPageHtml(`
          <div style="height:3.7em;display:flex;align-items:center;justify-content:center">${sizedStencil(slug, '3.7em')}</div>
          <div style="font-size:${wordFontEm(word)};font-weight:800;line-height:1.25;text-align:center">${wordSyllHtml(word)}</div>`, pageNo);
};

const knBack = (pageNo) => knPageHtml(`
          <div style="height:1.3em;display:flex;align-items:center;justify-content:center">${sizedStencil('zvezda6', '1.3em')}</div>
          <div style="font-size:0.85em;font-weight:800;line-height:1.2;text-align:center;white-space:nowrap">Эту книжку <span data-kn-verb>прочитал</span></div>
          <div style="font-size:0.85em;font-weight:800;line-height:1.2;text-align:center"><span data-kn-name>МИША</span>!</div>
          <div style="font-size:0.65em;color:#7d6352;text-align:center;margin-top:0.2em">Дата: ____________</div>
          <div style="font-size:0.6em;color:#7d6352;text-align:center">bukvosha.ru</div>`, pageNo);

/* Лист темы: страницы 1 обложка, 2-7 слова, 8 финал.
   Полосы - flex-эйтемы колонки с flex:1 1 auto: они точно заполняют лист
   (растут и сжимаются), на экране ничего не обрезается, в печати лист ровно А4. */
const knThemeHtml = (theme, idx) => {
  const seq = [];
  seq.push(['cover', null]);
  theme.pages.forEach((slug) => seq.push(['word', slug]));
  seq.push(['back', null]);
  const bands = [];
  for (let b = 0; b < 4; b++) {
    const [t1, s1] = seq[b * 2];
    const [t2, s2] = seq[b * 2 + 1];
    const left = t1 === 'cover' ? knCover(theme, b * 2 + 1) : t1 === 'back' ? knBack(b * 2 + 1) : knWord(s1, b * 2 + 1);
    const right = t2 === 'cover' ? knCover(theme, b * 2 + 2) : t2 === 'back' ? knBack(b * 2 + 2) : knWord(s2, b * 2 + 2);
    bands.push(`      <div style="display:flex;flex:1;min-height:0;${b > 0 ? 'border-top:2px dashed #b3a79b;' : ''}">
${left}
${right}
      </div>`);
  }
  return `      <div data-kn-theme="${theme.slug}"${idx > 0 ? ' hidden' : ''} class="kn-theme">
        <p class="sheet__title">Моя книжка: ${esc(theme.name)}</p>
        <p class="sheet__sub">✂ Разрежьте по пунктиру на 4 полоски, каждую сложите пополам</p>
${bands.join('\n')}
      </div>`;
};

const personalPage = (site) => {
  const url = `${BASE}svoe-imya/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Книжка с именем', url }];
  const title = 'Книжка-малышка с именем ребёнка: распечатать | Буквоша';
  const description = 'Впишите имя и выберите одну из 7 тем - соберите первую книжку ребёнка по слогам из листа А4: обложка «ЭТО — МИША!», шесть картинок и финальная страница.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Именная книжка-малышка</h1>
        <p class="lead">Книжка, в которой ребёнок - главный герой: впишите имя, выберите одну из семи тем, и на обложке появится «ЭТО — МИША!», а на последней странице - «Эту книжку прочитал МИША». Слова - по слогам, гласные выделены цветом.</p>
      </div>

      <section class="section-card" aria-labelledby="form">
        <h2 id="form">Собрать книжку</h2>
        <form class="sheet-form" data-kn-form novalidate>
          <label for="kn-name">Имя ребёнка (2-12 русских букв)</label>
          <input id="kn-name" name="name" data-kn-name-input value="Миша" maxlength="12" autocomplete="off" spellcheck="false">
          <label for="kn-gender">Кто читает книжку</label>
          <select id="kn-gender" name="gender" data-kn-gender>
            <option value="m">Мальчик - «прочитал»</option>
            <option value="f">Девочка - «прочитала»</option>
          </select>
          <label for="kn-theme">Тема книжки</label>
          <select id="kn-theme" name="theme" data-kn-theme-input>
            <option value="zveri">Мои звери - кошка, собака, заяц…</option>
            <option value="prazdnik">Праздник - торт, шарик, корона…</option>
            <option value="vesna">Для мамы - ромашка, сердце, подарок…</option>
            <option value="shkola">Скоро в школу - портфель, карандаш, книга…</option>
            <option value="fevralya">23 февраля - самолёт, танк, кораблик…</option>
            <option value="pasha">Пасха - яйцо, кулич, цыплёнок…</option>
            <option value="maslenitsa">Масленица - блин, солнце, самовар…</option>
          </select>
          <p class="subscribe__note subscribe__note--error" data-kn-error hidden></p>
          <div class="sheet-form__row">
            <button class="btn btn--outline js-only" type="submit">Собрать книжку</button>
          </div>
        </form>
        <p class="subscribe__note">Имя остаётся в вашем браузере: лист собирается на устройстве. Выбор запоминается - в следующий раз книжка будет уже с нужным именем. Без JS на странице остаётся готовый лист «Миша».</p>
      </section>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Книжка-малышка · своё имя', THEMES.map(knThemeHtml).join('\n'), null, '')}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <!--AD_SLOT-->

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как сложить книжку</h2>
        <ol>
          <li>Распечатайте лист и дайте ребёнку раскрасить картинки - на каждой странице слово, разделённое на слоги, гласные выделены.</li>
          <li>Разрежьте лист по пунктиру на 4 полоски.</li>
          <li>Каждую полоску сложите пополам по вертикальной точечной линии - картинка окажется снаружи.</li>
          <li>Вложите полоски друг на друга по номерам страниц: 1-2 сверху, 7-8 снизу.</li>
          <li>Скрепите стопку степлером у левого края - книжка готова. Читайте: «КОШ-КА! СО-БА-КА!», прохлопывая слоги.</li>
        </ol>
        <p>На обложке имя тоже делится на слоги (МИ-ША): имя - самое интересное слово ребёнка, его читают первым. Печать на одной стороне листа, двусторонняя не нужна.</p>
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что рядом</h2>
        <ul class="related-list">
          <li><a href="${BASE}"><b>Готовые книжки-малышки</b><span>Осень, Космос и Зима - без конструктора, распечатать сразу</span></a></li>
          <li><a href="/pechat/teksty/"><b>Тексты по слогам</b><span>первые тексты, которые ребёнок читает сам</span></a></li>
          <li><a href="/trenazher-chteniya/"><b>Тренажёр чтения</b><span>слова трёх уровней с подсветкой слогов</span></a></li>
        </ul>
      </section>`;
  /* Баннер «между листом и инструкцией» - токен в inner. Штатный хвостовой
     токен bodyHtml у этой страницы убираем: иначе внизу два баннера подряд
     (хвостовой + авто-«в конце»). */
  const body = bodyHtml(inner, '  <script src="/js/knizhka-imya.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n')
    .replace('    <!--AD_SLOT-->\n  </main>', '  </main>');
  return {
    url,
    dist: `pechat/knizhki/svoe-imya/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'книжка малышка с именем, именная книжка для ребёнка своими руками, книжка по слогам распечатать, первая книжка ребёнка из листа а4, конструктор книжки для детей',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, 'Именная книжка-малышка: конструктор', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + body,
  };
};

/* ── Хаб ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Книжки-малышки из одного листа А4 | Буквоша';
  const description = 'Мини-книжки на 8 страниц из одного листа А4: раскрасьте, разрежьте на полоски, сложите и сшейте. Ребёнок читает свою первую книжку - Осень, Космос и Зима.';
  const imyaCard = `
      <section class="section-card accent-edge--gold" aria-labelledby="k-imya">
        <h2 id="k-imya"><a href="${BASE}svoe-imya/">Книжка с именем ребёнка</a></h2>
        <p>Конструктор: впишите имя - и книжка станет именной. Обложка «ЭТО — МИША!», финал «Эту книжку прочитал МИША», слова по слогам с выделенными гласными. Семь тем: звери, праздник, «для мамы», школа, 23 февраля, Пасха и Масленица.</p>
        <p><a class="btn btn--outline" href="${BASE}svoe-imya/">Собрать книжку</a></p>
      </section>`;
  const cards = imyaCard + BOOKS.map((book, idx) => `
      <section class="section-card accent-edge--${['gold', 'blue', 'green'][idx % 3]}" aria-labelledby="k-${book.slug}">
        <h2 id="k-${book.slug}"><a href="${BASE}knizhka-${book.slug}/">Книжка «${esc(book.name)}»</a></h2>
        <p>8 страниц: обложка и шесть картинок со словами - ${book.pages.map((p) => esc(stencilWord(p).toLowerCase())).join(', ')}. Раскрасить, сложить, сшить.</p>
        <p><a class="btn btn--outline" href="${BASE}knizhka-${book.slug}/">Распечатать</a></p>
      </section>`).join('\n\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Книжки-малышки из одного листа</h1>
        <p class="lead">Первая книжка, которую ребёнок делает сам: распечатать, раскрасить, разрезать на полоски, сложить пополам и сшить. Восемь страниц, каждое слово с картинкой. А конструктор соберёт именную книжку - с именем ребёнка на обложке.</p>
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
  return [personalPage(site), hubPage(site), ...BOOKS.map((b) => bookPage(site, b))];
}
