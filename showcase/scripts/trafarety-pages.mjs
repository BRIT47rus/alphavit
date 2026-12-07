/* Раздел «Трафареты» (/pechat/trafarety/, 2026-12-07): фигуры для вырезания
   двух сезонов - Новый год (снежинки, снеговики…) и 23 февраля (флаги, звёзды,
   танки…). Хаб + листы А4 (один трафарет на лист, как у остальных листов
   раздела: печать скрывает всё, кроме одного .sheet) + две SEO-статьи
   «Полезного»: новогодняя и к 23 февраля. Шаблоны - общие с
   scripts/pechat-pages.mjs; фигуры - src/data/trafarety.mjs. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions,
} from './pechat-pages.mjs';
import { STENCILS, STENCIL_GROUPS, stencilSvg } from '../src/data/trafarety.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/trafarety/';
const TRAF_HUB = { name: 'Трафареты для вырезания', url: BASE };
/* Статья и название сезона (для ссылок с листов и хаба) */
const SEASON_ARTICLES = {
  feb: '/poleznoe/trafarety-k-23-fevralya/',
  mart: '/poleznoe/trafarety-k-8-marta/',
  ng: '/poleznoe/novogodnie-trafarety/',
};
const SEASON_NAMES = { feb: '23 февраля', mart: '8 марта', ng: 'Новый год' };
const seasonArticle = (season) => SEASON_ARTICLES[season] ?? SEASON_ARTICLES.ng;
const seasonLabel = (season) => SEASON_NAMES[season] ?? SEASON_NAMES.ng;
const seasonOf = (s) => s.season ?? 'ng';

/* ── Хаб раздела ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, TRAF_HUB];
  const title = 'Трафареты для вырезания: 71 шаблон А4 | Буквоша';
  const description = 'Трафареты для детей 3–7 лет: к Новому году - снежинки и олени, к 23 февраля - танки, к 8 марта - цветы и сердечки. 71 лист А4. Бесплатно.';
  const HUB_SEASONS = [
    { key: 'ng', h2: '🎄 К Новому году' },
    { key: 'feb', h2: '🎖 К 23 февраля' },
    { key: 'mart', h2: '🌷 К 8 марта' },
  ];
  const card = (slug, name, desc) => `        <li class="stencil-card">
          <a href="${BASE}${slug}/">
            ${stencilSvg(slug, 'stencil-card__svg')}
            <span class="stencil-card__name">${name}</span>
            <span class="stencil-card__desc">${desc}</span>
          </a>
        </li>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Трафареты для вырезания</h1>
        <p class="lead">Семьдесят одна фигура на листах А4 - три праздника: Новый год (снежинки, снеговики, олени), 23 февраля (флаги, звёзды, танки) и 8 марта (цветы, сердца, бабочки). Большая фигура для обводки и вырезания, три маленькие рядом - для гирлянды. Всё бесплатно.</p>
      </div>

${HUB_SEASONS.map((season) => `      <section class="section-card" aria-labelledby="shablony-${season.key}">
        <h2 id="shablony-${season.key}">${season.h2}</h2>
        <ul class="stencil-grid">
${STENCILS.filter((s) => seasonOf(s) === season.key).map((s) => card(s.slug, s.name, s.desc)).join('\n')}
        </ul>
      </section>`).join('\n\n')}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как пользоваться трафаретами</h2>
        <p>Распечатайте лист, и пусть ребёнок обведёт фигуру карандашом на цветной бумаге - а потом вырежет по линии. Ножницы - по возрасту: малышам 3–4 лет доверяют только прямые линии по внешнему контуру, взрослые помогают на поворотах.</p>
        <p>Из фигур собирается целый праздник: окно со снежинками, гирлянда из трёх маленьких копий, парад из танка и кораблика, букет цветов и сердечко на открытку для мамы.</p>
      </section>

      <section class="section-card" aria-labelledby="more">
        <h2 id="more">Ещё к празднику</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="/poleznoe/novogodnie-trafarety/"><b>Статья про новогодние трафареты</b><span>чем полезно вырезание и идеи для поделок</span></a></li>
          <li class="pechat-link"><a href="/poleznoe/trafarety-k-23-fevralya/"><b>Статья про трафареты к 23 февраля</b><span>флаг, звезда, танки - статья с идеями</span></a></li>
          <li class="pechat-link"><a href="/poleznoe/trafarety-k-8-marta/"><b>Статья про трафареты к 8 марта</b><span>цветы, сердечки и подарки - статья с идеями</span></a></li>
          <li class="pechat-link"><a href="/pechat/novogodnie/"><b>Новогодние листы</b><span>прописи, лабиринт «Дорога к Деду Морозу», карточки слов</span></a></li>
          <li class="pechat-link"><a href="/pechat/23-fevralya/"><b>Листы к 23 февраля</b><span>открытка папе, прописи, карточки слов</span></a></li>
          <li class="pechat-link"><a href="/pechat/8-marta/"><b>Листы к 8 марта</b><span>открытка маме, прописи, карточки слов</span></a></li>
          <li class="pechat-link"><a href="/novogodniy-advent/"><b>Новогодний адвент</b><span>24 задания по пять минут в день</span></a></li>
        </ul>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/trafarety/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'трафареты для вырезания, трафареты для детей распечатать, новогодние трафареты а4, трафареты к 23 февраля, трафареты к 8 марта, шаблоны фигур из бумаги',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: { '@type': 'PeopleAudience', suggestedMinAge: 3, suggestedMaxAge: 7 } },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};

/* ── Лист: один трафарет на А4 ──
   Большая фигура занимает остаточную высоту листа, под ней три мини-копии
   для гирлянды и слово для проговаривания. */
const sheetPage = (site, s) => {
  const url = `${BASE}${s.slug}/`;
  const items = [HOME, SECTION, TRAF_HUB, { name: `Трафарет «${s.name}»`, url }];
  const body = `      <p class="sheet__title">Трафарет: ${s.name}</p>
      <p class="sheet__sub">✂ Вырежьте по линии или обведите контур на цветной бумаге</p>
      <div class="sheet__stencil">
        ${stencilSvg(s.slug)}
      </div>
      <div class="sheet__minis" aria-label="Три маленькие копии для гирлянды">
        ${stencilSvg(s.slug)}${stencilSvg(s.slug)}${stencilSvg(s.slug)}
      </div>
      <p class="sheet__task">Слово: <b>${esc(s.word)}</b></p>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Трафарет «${s.name}»</h1>
        <p class="lead">${s.desc}</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame(`Трафарет · ${seasonLabel(s.season)}`, body, GAME_ROOT, 'Больше трафаретов: <b>bukwosha.ru</b>', { header: false })}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        ${s.how}
        <p class="subscribe__note">Все фигуры - в разделе <a href="${BASE}">«Трафареты для вырезания»</a>, а идея поделок - в <a href="${seasonArticle(s.season)}">${seasonOf(s) === 'ng' ? 'статье про трафареты' : `статье про трафареты к ${seasonLabel(s.season).toLowerCase()}`}</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/trafarety/${s.slug}/index.html`,
    html: head({
      site, url, title: `Трафарет «${s.tname ?? s.name}» для вырезания: лист А4 | Буквоша`,
      description: s.descSeo ?? `Трафарет «${s.name}» для детей 3–7 лет: вырежьте по контуру или обведите на цветной бумаге. Большая фигура и три мини-копии на листе А4. Печать бесплатно.`,
      keywords: `трафарет ${s.name.toLowerCase()} для вырезания, ${s.name.toLowerCase()} из бумаги шаблон, ${seasonOf(s) === 'ng' ? 'новогодние трафареты' : `трафареты к ${seasonLabel(s.season).toLowerCase()}`} для детей, трафареты распечатать а4`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, `Трафарет «${s.name}»: шаблон для вырезания`, `Контурная фигура «${s.name}» на листе А4: вырежьте по линии или обведите на цветной бумаге.`, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

export function trafaretyPages(site) {
  return [
    hubPage(site),
    ...STENCILS.map((s) => sheetPage(site, s)),
    articlePage(site),
    febArticlePage(site),
    martArticlePage(site),
  ];
}

const bySlug = Object.fromEntries(STENCILS.map((s) => [s.slug, s]));
const groupSections = (groups) => groups.map((g) => {
  const cards = g.slugs.map((slug) => {
    const s = bySlug[slug];
    return `          <li class="stencil-card">
            <a href="${BASE}${s.slug}/">
              ${stencilSvg(s.slug, 'stencil-card__svg')}
              <span class="stencil-card__name">${s.name}</span>
              <span class="stencil-card__desc">${s.desc}</span>
            </a>
          </li>`;
  }).join('\n');
  return `      <section class="section-card" aria-labelledby="g-${g.id}">
        <h2 id="g-${g.id}">${g.title}</h2>
        <ul class="stencil-grid">
${cards}
        </ul>
      </section>`;
}).join('\n\n');

/* ── SEO-статья «Полезного»: /poleznoe/novogodnie-trafarety/ ──
   Ведёт на все 8 листов и на новогодний кластер; с категории
   /poleznoe/zanyatiya/ (карточка + ItemList) и с хаба /pechat/trafarety/. */
const articlePage = (site) => {
  const url = '/poleznoe/novogodnie-trafarety/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Новогодние трафареты', url }];
  const title = 'Новогодние трафареты для детей: распечатать и вырезать | Буквоша';
  const description = 'Трафареты на Новый год для детей 3–7 лет: снежинки, снеговики, олени, ёлочки, варежки, звёзды, шары и колокольчики - 29 фигур. Обведите и вырежьте.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Новогодние трафареты для детей: снежинки, олень, звёзды, шары</h1>
        <p><time datetime="2026-12-07">7 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> двадцать девять фигур на листах А4, у каждой - свой набор вариаций: снежинки (в том числе «вырезалки с формой» - тёмная снежинка с белыми дырочками, как у настоящей бумажной), снеговики, олени с телом, ёлочки, варежки, звёзды, шары и колокольчики. На каждом листе - большая фигура и три мини-копии для гирлянды. ❄️</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card" aria-labelledby="shablony">
        <h2 id="shablony">Выбирайте фигуру</h2>
        <p>Каждый трафарет - отдельный лист А4 с большой фигурой, мини-копиями и словом для проговаривания. Контурные фигуры удобно обводить, «форменные» (тёмные с дырочками) - вырезать как настоящую снежинку из бумаги.</p>
      </section>

${groupSections(STENCIL_GROUPS.filter((g) => (g.season ?? 'ng') === 'ng'))}

      <section class="section-card accent-edge--blue" aria-labelledby="kak">
        <h2 id="kak">Как вырезать и обводить по возрасту</h2>
        <ul>
          <li>✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок обводит фигуру карандашом и раскрашивает. Доверяйте малышу только прямые участки внешнего контура - например, пенёк ёлочки.</li>
          <li>✂️ <strong>5–6 лет:</strong> ребёнок режет по внешнему контуру сам; повороты (рога оленя, лучи снежинки) - вместе со взрослым.</li>
          <li>🎨 <strong>6–7 лет:</strong> трафарет как шаблон - обведите на цветной бумаге несколько раз и соберите композицию: ёлочка со звездой, снеговик с варежками.</li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="polza">
        <h2 id="polza">Чем полезно вырезание</h2>
        <p>Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой: кисть учится менять силу нажима и вести линию на повороте. А фигуры сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:</p>
        <ul>
          <li>🔊 проговорите слово по слогам, прохлопайте: С-НЕ-ЖИН-КА, Ё-ЛОЧ-КА, ВА-РЕЖ-КА;</li>
          <li>🔢 посчитайте детали: шесть лучей у снежинки, пять углов у звезды, три кома у снеговика;</li>
          <li>🔤 назовите первый звук: звонкое С у снежинки, тянущееся О у оленя, шуршащее Ш у шара.</li>
        </ul>
        <p>То же слово дальше озвучивается в <a href="/bukvosha/">игре «Буквоша»</a> - так бумажная поделка продолжается на экране.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="idei">
        <h2 id="idei">Шесть идей, куда деть вырезанные фигуры</h2>
        <ul>
          <li>🪟 <strong>Окно:</strong> снежинки на стекле - классика. Приклейте на мыльный раствор или скотч-крючки, вечером подсветите гирляндой.</li>
          <li>🧵 <strong>Гирлянда:</strong> три мини-копии с каждого листа нанижите на нитку через отверстие дыроколом - гирлянда на всю комнату из одного вечера.</li>
          <li>🎁 <strong>Подарочные бирки:</strong> уменьшите фигуру при печати (2–4 на страницу) или обведите на картоне - подписанное имя на обратной стороне.</li>
          <li>🎄 <strong>Верхушка ёлки:</strong> звезда из жёлтой бумаги - на самодельную ёлочку или на настоящую маленькую «ёлочку» в детской.</li>
          <li>🦌 <strong>Маска:</strong> оленя приклейте на ободок из полоски картона - готовый образ для утренника.</li>
          <li>💌 <strong>Открытка:</strong> снеговик или колокольчик на сложенном пополам листе, пожелание внутри - бабушкам и воспитателям.</li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="eshe">
        <h2 id="eshe">Что ещё распечатать к празднику</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="/poleznoe/trafarety-k-23-fevralya/"><b>Трафареты к 23 февраля</b><span>флаги, звёзды, георгиевская лента, танки и самолёты</span></a></li>
          <li class="pechat-link"><a href="/poleznoe/trafarety-k-8-marta/"><b>Трафареты к 8 марта</b><span>цветы, сердечки, бабочки и подарки</span></a></li>
          <li class="pechat-link"><a href="/pechat/novogodnie/"><b>Новогодние листы</b><span>прописи ЁЛКА и СНЕГ, лабиринт «Дорога к Деду Морозу», карточки слов</span></a></li>
          <li class="pechat-link"><a href="/novogodniy-advent/"><b>Новогодний адвент</b><span>24 задания по пять минут - обратный отсчёт до праздника</span></a></li>
          <li class="pechat-link"><a href="/poleznoe/novogodnie-stihi-dlya-detey/"><b>Новогодние стихи</b><span>12 коротких стихов к утреннику для 3–7 лет</span></a></li>
          <li class="pechat-link"><a href="/pismo-dedu-morozu/"><b>Письмо Деду Морозу</b><span>заполните три поля - лист А4 соберётся сам</span></a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/novogodnie-trafarety/index.html',
    html: head({
      site, url, title, description,
      keywords: 'новогодние трафареты для детей, трафарет снежинки распечатать, трафарет снеговика, трафарет оленя, трафарет ёлочки шаблон, вырезание из бумаги новый год',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Новогодние трафареты для детей: снежинки, олень, звёзды, шары',
          description,
          inLanguage: 'ru',
          datePublished: '2026-12-07',
          dateModified: '2026-12-07',
          author: { '@type': 'Organization', name: 'Destiny' },
          publisher: { '@type': 'Organization', name: 'Destiny' },
          mainEntityOfPage: `${site}${url}`,
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

/* ── SEO-статья «Полезного» к 23 февраля: /poleznoe/trafarety-k-23-fevralya/ ──
   Структура - зеркало новогодней статьи, группы - season: 'feb'.
   Перелинковка: кластер /pechat/23-fevralya/ (хаб), хаб /pechat/trafarety/,
   категория /poleznoe/zanyatiya/ (карточка + ItemList). */
const febArticlePage = (site) => {
  const url = '/poleznoe/trafarety-k-23-fevralya/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Трафареты к 23 февраля', url }];
  const title = 'Трафареты к 23 февраля: флаг, звезда, танк — А4 | Буквоша';
  const description = 'Трафареты к 23 февраля для детей 3–7 лет: флаг, звезда, георгиевская ленточка, танк, самолёт и солдатик - 21 фигура. Обведите и вырежьте.';
  const bySlug = Object.fromEntries(STENCILS.map((s) => [s.slug, s]));
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Трафареты к 23 февраля для детей: флаг, звезда, танк</h1>
        <p><time datetime="2026-12-07">7 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> двадцать одна фигура к папиному празднику: флаги, звёзды, георгиевская ленточка, танки, самолёты, солдатики и кораблики. На каждом листе - большая фигура, три мини-копии для гирлянды и слово для проговаривания по слогам. 🎖️</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card" aria-labelledby="shablony">
        <h2 id="shablony">Выбирайте фигуру</h2>
        <p>Каждый трафарет - отдельный лист А4 с большой фигурой и мини-копиями. Контурные фигуры удобно обводить на цветной бумаге, «форменные» (тёмные с белыми дырочками) - вырезать целиком, как настоящую бумажную вырезалку.</p>
      </section>

${groupSections(STENCIL_GROUPS.filter((g) => g.season === 'feb'))}

      <section class="section-card accent-edge--blue" aria-labelledby="kak">
        <h2 id="kak">Как вырезать и обводить по возрасту</h2>
        <ul>
          <li>✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Ленты с полосками» и «Флага России» - там только прямые линии.</li>
          <li>✂️ <strong>5–6 лет:</strong> ребёнок режет сам: флажок-вымпел, танк, кораблик. Волны флага «на ветру» и лучи звезды - вместе со взрослым.</li>
          <li>🎨 <strong>6–7 лет:</strong> солдатик с деталями, биплан, силуэты - и композиция-поделка: парад из танка, самолёта и кораблика на одном листе.</li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="polza">
        <h2 id="polza">Чем полезно вырезание к празднику</h2>
        <p>Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры 23 февраля сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:</p>
        <ul>
          <li>🔊 проговорите слово по слогам, прохлопайте: ФЛАГ (один слог!), ЛЕН-ТА, СА-МО-ЛЁТ, СОЛ-ДА-ТИК;</li>
          <li>🔢 посчитайте детали: три полосы у флага, пять колёс у танка, пять полос у георгиевской ленточки;</li>
          <li>🔤 назовите первый звук: весёлый Ф у флага, твёрдый Т у танка, звонкое К у кораблика.</li>
        </ul>
        <p>Те же слова - ФЛАГ, САМОЛЁТ, ПАПА - озвучиваются в <a href="/bukvosha/">игре «Буквоша»</a>: бумажная поделка продолжается на экране.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="idei">
        <h2 id="idei">Шесть идей для поделок к 23 февраля</h2>
        <ul>
          <li>💌 <strong>Открытка папе:</strong> звезда или солдатик с флажком на сложенном пополам листе - а внутрь впишите пожелание.</li>
          <li>🧵 <strong>Гирлянда флажков:</strong> три мини-копии с листа «Флажок-вымпел» нанижите на нитку - украсьте комнату к празднику.</li>
          <li>🪟 <strong>Окно:</strong> звёзды в круге и танк-силуэт на стекле - «ночной парад», вечером подсветите гирляндой.</li>
          <li>🎀 <strong>Подарок:</strong> лента-бантик на коробке или пакете с подарком папе - подписанный и украшенный ребёнком.</li>
          <li>🎖 <strong>Награда:</strong> звезда в лучах на самодельной пилотке из картона - «медаль» за добрые дела в этот день.</li>
          <li>🚛 <strong>Парад на столе:</strong> вырежьте танк, самолёт и кораблик, расставьте по «площади» из синей ткани - и устройте обзор техники с папой.</li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="eshe">
        <h2 id="eshe">Что ещё распечатать к празднику</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="/pechat/23-fevralya/"><b>Листы к 23 февраля</b><span>открытка папе из трёх полей, прописи ПАПА и ФЛАГ, карточки слов</span></a></li>
          <li class="pechat-link"><a href="/poleznoe/novogodnie-trafarety/"><b>Новогодние трафареты</b><span>снежинки, снеговики, олени и ёлочки - 29 фигур</span></a></li>
          <li class="pechat-link"><a href="/poleznoe/trafarety-k-8-marta/"><b>Трафареты к 8 марта</b><span>цветы, сердечки, бабочки и подарки - 21 фигура</span></a></li>
          <li class="pechat-link"><a href="${BASE}"><b>Все трафареты</b><span>71 фигура трёх праздников в одном разделе</span></a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/trafarety-k-23-fevralya/index.html',
    html: head({
      site, url, title, description,
      keywords: 'трафареты к 23 февраля, трафарет флага распечатать, георгиевская лента шаблон, трафарет танка для детей, трафарет самолета, звезда шаблон а4, поделки к 23 февраля',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Трафареты к 23 февраля для детей: флаг, звезда, танк',
          description,
          inLanguage: 'ru',
          datePublished: '2026-12-07',
          dateModified: '2026-12-07',
          author: { '@type': 'Organization', name: 'Destiny' },
          publisher: { '@type': 'Organization', name: 'Destiny' },
          mainEntityOfPage: `${site}${url}`,
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

/* ── SEO-статья «Полезного» к 8 марта: /poleznoe/trafarety-k-8-marta/ ──
   Структура - зеркало февральской статьи, группы - season: 'mart'.
   Перелинковка: кластер /pechat/8-marta/ (хаб), хаб /pechat/trafarety/,
   категория /poleznoe/zanyatiya/ (карточка + ItemList). */
const martArticlePage = (site) => {
  const url = '/poleznoe/trafarety-k-8-marta/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Трафареты к 8 марта', url }];
  const title = 'Трафареты к 8 марта: цветок, сердце, бабочка — А4 | Буквоша';
  const description = 'Трафареты к 8 марта для детей 3–7 лет: ромашки, тюльпаны, мимоза, сердце, бабочка, чашка и подарок - 21 фигура. Обведите и вырежьте.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Трафареты к 8 марта для детей: цветок, сердце, бабочка</h1>
        <p><time datetime="2026-12-07">7 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> двадцать одна фигура к маминому празднику: ромашки, тюльпаны, мимоза, сердца, бабочки, чашка чая и подарки. На каждом листе - большая фигура, три мини-копии для гирлянды и слово для проговаривания по слогам. 🌷</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card" aria-labelledby="shablony">
        <h2 id="shablony">Выбирайте фигуру</h2>
        <p>Каждый трафарет - отдельный лист А4 с большой фигурой и мини-копиями. Контурные фигуры удобно обводить на цветной бумаге, «форменные» (тёмные с белыми дырочками) - вырезать целиком, как настоящую бумажную вырезалку.</p>
      </section>

${groupSections(STENCIL_GROUPS.filter((g) => g.season === 'mart'))}

      <section class="section-card accent-edge--blue" aria-labelledby="kak">
        <h2 id="kak">Как вырезать и обводить по возрасту</h2>
        <ul>
          <li>✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Подарка» и «Цветка в круге» - там просто: круг и прямые линии.</li>
          <li>✂️ <strong>5–6 лет:</strong> ребёнок режет сам: сердце, чашку, тюльпан. Лепестки ромашки и крылья бабочки - вместе со взрослым.</li>
          <li>🎨 <strong>6–7 лет:</strong> мимоза с шариками-гроздьями, бабочка-силуэт - и композиция: букет из вырезанных цветов в «вазе» на цветной бумаге.</li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="polza">
        <h2 id="polza">Чем полезно вырезание к празднику</h2>
        <p>Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры 8 марта сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:</p>
        <ul>
          <li>🔊 проговорите слово по слогам, прохлопайте: РО-МАШ-КА, ТЮЛЬ-ПАН, МИ-МО-ЗА, СЕРД-ЦЕ;</li>
          <li>🔢 посчитайте детали: восемь лепестков у ромашки, три шарика в грозди мимозы, четыре крыла у бабочки;</li>
          <li>🔤 назовите первый звук: мягкое Р у ромашки, тянущееся Т у тюльпана, звенящее М у мимозы.</li>
        </ul>
        <p>Те же слова дальше озвучиваются в <a href="/bukvosha/">игре «Буквоша»</a>: бумажная поделка продолжается на экране.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="idei">
        <h2 id="idei">Шесть идей для поделок к 8 марта</h2>
        <ul>
          <li>💌 <strong>Открытка маме:</strong> тюльпан или сердце на сложенном пополам листе - и пара добрых слов, записанных со слов ребёнка.</li>
          <li>🧵 <strong>Гирлянда сердец:</strong> три мини-копии с листа «Сердце» нанижите на нитку - украсьте мамин дверной проём.</li>
          <li>🪟 <strong>Окно:</strong> бабочка-силуэт и цветок в круге на стекле - «весна» на подоконнике в разгар зимы.</li>
          <li>💐 <strong>Букет в вазу:</strong> вырежьте мимозу в вазе и приклейте на синюю бумагу - букет, который не завянет никогда.</li>
          <li>🍵 <strong>Чаепитие:</strong> чашка с сердечком на столе во время настоящего чая - и «подарок» рядом, загаданный сюрприз.</li>
          <li>🎀 <strong>Подарочная бирка:</strong> ромашка или сердечко в круге на картонной бирке - подписанный подарок бабушке или воспитателю.</li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="eshe">
        <h2 id="eshe">Что ещё распечатать к празднику</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="/pechat/8-marta/"><b>Листы к 8 марта</b><span>открытка маме из трёх полей, прописи МАМА и БАБУШКА, карточки слов</span></a></li>
          <li class="pechat-link"><a href="/poleznoe/trafarety-k-23-fevralya/"><b>Трафареты к 23 февраля</b><span>флаги, звёзды, танки и самолёты - 21 фигура</span></a></li>
          <li class="pechat-link"><a href="${BASE}"><b>Все трафареты</b><span>71 фигура трёх праздников в одном разделе</span></a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/trafarety-k-8-marta/index.html',
    html: head({
      site, url, title, description,
      keywords: 'трафареты к 8 марта, трафарет цветка распечатать, шаблон тюльпана а4, трафарет бабочки для детей, шаблон сердца из бумаги, поделки к 8 марта',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Трафареты к 8 марта для детей: цветок, сердце, бабочка',
          description,
          inLanguage: 'ru',
          datePublished: '2026-12-07',
          dateModified: '2026-12-07',
          author: { '@type': 'Organization', name: 'Destiny' },
          publisher: { '@type': 'Organization', name: 'Destiny' },
          mainEntityOfPage: `${site}${url}`,
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

