/* Вырезание из бумаги. Один адрес на фигуру, три варианта печати и
   тематические статьи, связанные с каталогом. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, labPane,
} from './pechat-pages.mjs';
import { STENCILS, STENCIL_GROUPS } from '../src/data/trafarety.mjs';
import { PROPISI } from '../src/data/pechat.mjs';
import { LETTER_NOTES } from '../src/data/letterNotes.mjs';
import { formats, stencilPageArt } from './stencil-art.mjs';

const BASE = '/pechat/trafarety/';
const TRAF_HUB = { name: 'Трафареты для вырезания', url: BASE };
/* Статьи и названия сезонов (для ссылок с листов и хаба).
   Статья сезона появляется в сборке вместе с фигурами того же сезона
   (одна волна = один сезон = один коммит). */
const SEASON_ARTICLES = {
  ng: '/poleznoe/novogodnie-trafarety/',
  feb: '/poleznoe/trafarety-k-23-fevralya/',
  mart: '/poleznoe/trafarety-k-8-marta/',
  masl: '/poleznoe/trafarety-na-maslenitsu/',
  kosm: '/poleznoe/trafarety-k-dnyu-kosmonavtiki/',
  pash: '/poleznoe/trafarety-na-paskhu/',
  may9: '/poleznoe/trafarety-k-9-maya/',
  bday: '/poleznoe/trafarety-na-den-rozhdeniya/',
  sept: '/poleznoe/trafarety-k-dnyu-znaniy/',
  autumn: '/poleznoe/trafarety-osenyu/',
  animals: '/poleznoe/trafarety-zhivotnye/',
};
const SEASON_NAMES = {
  ng: 'Новый год', feb: '23 февраля', mart: '8 марта', masl: 'Масленица',
  kosm: 'День космонавтики', pash: 'Пасха', may9: '9 мая', bday: 'День рождения',
  sept: '1 сентября', autumn: 'Осень', animals: 'Животные',
};
const SEASON_EMOJI = { ng: '🎄', feb: '🎖', mart: '🌷', masl: '🥞', kosm: '🚀', pash: '🐣', may9: '🎖', bday: '🎂', sept: '🎒', autumn: '🍂', animals: '🐾' };
const SEASON_KEYWORDS = {
  ng: 'новогодние трафареты', feb: 'трафареты к 23 февраля', mart: 'трафареты к 8 марта',
  masl: 'трафареты на масленицу', kosm: 'трафареты к дню космонавтики', pash: 'трафареты на пасху',
  may9: 'трафареты к 9 мая', bday: 'трафареты на день рождения', sept: 'трафареты к 1 сентября',
  autumn: 'осенние трафареты', animals: 'трафареты животных',
};
const preview = slug => `/img/trafarety/${slug}.webp`;
const thumbnail = (s) => `<img class="stencil-card__svg" width="100" height="100" src="${preview(s.slug)}" alt="Трафарет «${esc(s.name)}» для вырезания из бумаги" loading="lazy" decoding="async">`;
/* Сезоны, для которых статья уже существует (список растёт по волнам). */
const BUILT_ARTICLE_SEASONS = ['ng', 'feb', 'mart', 'masl', 'kosm', 'pash', 'may9', 'bday', 'sept', 'autumn', 'animals'];
const seasonArticle = (season) => SEASON_ARTICLES[season] ?? SEASON_ARTICLES.ng;
const seasonLabel = (season) => SEASON_NAMES[season] ?? SEASON_NAMES.ng;
const seasonOf = (s) => s.season ?? 'ng';
/* ── Хаб раздела ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, TRAF_HUB];
  const n = STENCILS.length;
  const title = `Трафареты для вырезания из бумаги — ${n} фигур А4 | Буквоша`;
  const description = `Распечатайте бесплатно ${n} трафаретов для детей на А4. Животные, снежинки, цветы и космос. Для каждой фигуры есть контур, подвеска и гирлянда из флажков.`;
  const card = s => `        <li class="stencil-card">
          <a href="${BASE}${s.slug}/">
            ${thumbnail(s)}
            <span class="stencil-card__name">${esc(s.name)}</span>
            <span class="stencil-card__desc">${esc(s.desc)}</span>
          </a>
        </li>`;
  const seasonKeys = [...new Set(STENCILS.map(seasonOf))];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Трафареты для вырезания</h1>
        <p class="lead">Выберите одну из ${n} фигур для поделки из бумаги. У каждой есть три варианта на А4. Можно вырезать по контуру, сделать подвеску или собрать гирлянду. Все ${n*formats.length} листов можно бесплатно распечатать или сохранить в PDF.</p>
        <nav class="cut-topics" id="topics" aria-label="Темы трафаретов">
          ${seasonKeys.map(key=>`<a href="#shablony-${key}"><span aria-hidden="true">${SEASON_EMOJI[key]}</span> ${SEASON_NAMES[key]}</a>`).join('')}
        </nav>
      </div>

${seasonKeys.map((key) => `      <section class="section-card" aria-labelledby="shablony-${key}">
        <h2 id="shablony-${key}">${SEASON_EMOJI[key]} ${SEASON_NAMES[key]}</h2>
        <ul class="stencil-grid">
${STENCILS.filter(s => seasonOf(s) === key).map(card).join('\n')}
        </ul>
        <nav class="cut-topics"><a href="${seasonArticle(key)}">Идеи для поделок</a><a href="#topics">Все темы ↑</a></nav>
      </section>`).join('\n\n')}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как пользоваться трафаретами</h2>
        <p>Выберите вкладку над рисунком и нажмите «Распечатать / сохранить PDF». Чтобы сохранить шаблон на устройстве, в окне печати выберите «Сохранить как PDF». Для печати подойдёт обычный белый лист А4.</p>
        <p>Для первого занятия попробуйте прямые стороны флажков. Покажите ребёнку, как поворачивать бумагу на изгибах. Вырезайте вместе, а отверстия в подвесках сделайте сами. Готовую фигуру можно обводить на цветной бумаге сколько угодно раз.</p>
      </section>

      <section class="section-card" aria-labelledby="more">
        <h2 id="more">Ещё к празднику</h2>
        <ul class="pechat-links">
${BUILT_ARTICLE_SEASONS.map((key) => `          <li class="pechat-link"><a href="${SEASON_ARTICLES[key]}"><b>Трафареты: ${SEASON_NAMES[key]}</b><span>статья с идеями для поделок</span></a></li>`).join('\n')}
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
      keywords: 'трафареты для вырезания, трафареты для детей распечатать, новогодние трафареты а4, трафареты к 23 февраля, трафареты к 8 марта, трафареты на масленицу, трафареты животных, шаблоны фигур из бумаги',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru',
          mainEntity: { '@type': 'ItemList', numberOfItems: n, itemListElement: STENCILS.map((s,i)=>({
            '@type': 'ListItem', position:i+1, name:s.name, url:site+BASE+s.slug+'/',
          })) } },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};

const mittens = {
  varezhka: {
    label: 'Со снежинкой', name: 'Варежка со снежинкой для вырезания',
    title: 'Варежка со снежинкой — распечатать шаблон А4 | Буквоша',
    description: 'Распечатайте варежку со снежинкой для зимней поделки. На листе А4 есть большая варежка и три маленькие. Вырежьте пару и раскрасьте снежинки.',
  },
  varezhka2: {
    label: 'С зигзагом', name: 'Трафарет варежки с зигзагом и горошинами',
    title: 'Трафарет варежки с узором для раскрашивания А4 | Буквоша',
    description: 'Шаблон варежки с зигзагом и горошинами для раскрашивания. Распечатайте на А4 и предложите ребёнку повторить узор на второй варежке.',
  },
  varezhka3: {
    label: 'Силуэт', name: 'Силуэт варежки для украшения окна',
    title: 'Силуэт варежки на окно — трафарет для печати А4 | Буквоша',
    description: 'Тёмный силуэт варежки с белой снежинкой и светлой манжетой. Распечатайте на А4, вырежьте по краю и сделайте зимнее украшение для окна.',
  },
  varezhka4: {
    label: 'С ёлочкой', name: 'Новогодняя варежка с ёлочкой из бумаги',
    title: 'Шаблон варежки с ёлочкой для гирлянды А4 | Буквоша',
    description: 'Варежка с ёлочкой для новогодней гирлянды. Выберите лист с шестью флажками на А4 или распечатайте три подвески и украсьте ёлку вместе с ребёнком.',
  },
};

function letterActivity(s) {
  const first = s.word[0];
  const letter = PROPISI.find(p => p.letter === first);
  const match = LETTER_NOTES[first].words.find(w => w.startsWith(first) && w !== s.word);
  if (!letter || !match) throw new Error('Проверьте задание к трафарету ' + s.slug);
  return `<div class="stencil-word">
          <div>
            <h3>Игра после вырезания</h3>
            <p>Напишите на двух полосках бумаги «${esc(s.word)}» и «${esc(match)}». Попросите ребёнка найти одинаковую букву в начале обоих слов и обвести её.</p>
          </div>
          <a class="btn btn--outline" href="/bukva/${letter.slug}/#word-puzzle"><!--ICON:play-->Загадка с «${first}»</a>
        </div>`;
}

const sheetPage = (site, s) => {
  const url = `${BASE}${s.slug}/`;
  const mitten = mittens[s.slug];
  const name = mitten?.name ?? `Трафарет «${s.name}» для вырезания`;
  const intro = `Трафарет «${s.name}» на А4. ${s.desc}`;
  const description = mitten?.description ?? intro + (intro.length > 82
    ? ' Распечатайте контур, подвеску и флажки для гирлянды бесплатно.'
    : ' Три бесплатных шаблона для вырезания из бумаги — контур, подвеска и гирлянда.');
  const title = mitten?.title ?? `Трафарет «${s.tname ?? s.name}» для вырезания — А4 | Буквоша`;
  const items = [HOME, SECTION, TRAF_HUB, { name: s.name, url }];
  const group = STENCIL_GROUPS.find(g=>g.slugs.includes(s.slug));
  const other = group.slugs.filter(slug=>slug!==s.slug).map(slug=>bySlug[slug]);
  const tabs = formats.map((label,i)=>`<button type="button" class="btn btn--outline${i?'':' is-active'}" role="tab" data-lab-tab="${i+1}" aria-selected="${!i}" id="lab-tab-${i+1}" aria-controls="lab-pane-${i+1}">${label}</button>`);
  const pages = formats.map((label,i)=>{
    const frame = sheetFrame(label,stencilPageArt(s,i),site+url,
      `<b>${esc(s.word)}</b> · ${label} · Буквоша · bukwosha.ru`,{header:false});
    return labPane(frame,i+1,i!==0);
  });
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(name)}</h1>
        <p class="lead">${esc(mitten?.description ?? s.desc + ' Выберите один из трёх листов А4 для печати.')}</p>
        ${mitten ? `<nav class="cut-topics mitten-patterns" aria-label="Узор на варежке">
          ${group.slugs.map(slug => slug === s.slug
            ? `<span aria-current="page">${mittens[slug].label}</span>`
            : `<a href="${BASE}${slug}/">${mittens[slug].label}</a>`).join('')}
        </nav>` : ''}
      </div>
      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Шаблоны для печати на А4</h2>
        <div class="lab-sheet-tabs js-only" role="tablist" data-stencil-tabs aria-label="Вариант трафарета">${tabs.join('')}</div>
        ${pages.join('\n        ')}
        ${printActions(BASE+'#shablony-'+seasonOf(s),'Все трафареты · '+seasonLabel(s.season))}
      </section>
      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Что сделать из бумаги</h2>
        ${s.how}
        ${letterActivity(s)}
        <p><b>Подвеска.</b> Раскрасьте узор по краю. Вырежьте три украшения по пунктиру. Пусть взрослый сделает отверстия в верхних кружках и проденет нитки.</p>
        <p><b>Гирлянда.</b> Вырежьте шесть флажков. Разложите их в ряд, подогните верх каждой детали по серой линии и приклейте отворот с обратной стороны вокруг нити.</p>
      </section>
      <section class="section-card" aria-labelledby="more">
        <h2 id="more">${group.title} из бумаги</h2>
        <ul class="stencil-grid">
          ${other.map(t=>`<li class="stencil-card"><a href="${BASE}${t.slug}/">${thumbnail(t)}<span class="stencil-card__name">${esc(t.name)}</span></a></li>`).join('')}
        </ul>
        <nav class="cut-topics"><a href="${seasonArticle(s.season)}">Поделки · ${seasonLabel(s.season)}</a><a href="${BASE}">Все трафареты для вырезания</a></nav>
      </section>`;
  return {
    url, dist: `pechat/trafarety/${s.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `трафарет ${s.name.toLowerCase()} для вырезания, ${SEASON_KEYWORDS[seasonOf(s)]} для детей, распечатать на А4`,
      ogType: 'article',
      jsonld: [
        { ...creativeLd(site,url,name,description,null), image:site+preview(s.slug),
          learningResourceType:'Трафарет для вырезания из бумаги', about:s.name },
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
    MASL_ARTICLE(site),
    KOSM_ARTICLE(site),
    PASH_ARTICLE(site),
    MAY9_ARTICLE(site),
    BDAY_ARTICLE(site),
    SEPT_ARTICLE(site),
    AUTUMN_ARTICLE(site),
    ANIMALS_ARTICLE(site),
  ];
}

const bySlug = Object.fromEntries(STENCILS.map((s) => [s.slug, s]));
const groupSections = (groups) => groups.map((g) => {
  const cards = g.slugs.map((slug) => {
    const s = bySlug[slug];
    return `          <li class="stencil-card">
            <a href="${BASE}${s.slug}/">
              ${thumbnail(s)}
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
        <p class="lead"><strong>Коротко:</strong> двадцать девять фигур на листах А4, у каждой - свой набор вариаций: снежинки (в том числе «вырезалки с формой» - тёмная снежинка с белыми дырочками, как у настоящей бумажной), снеговики, олени с телом, ёлочки, варежки, звёзды, шары и колокольчики. Для каждой фигуры есть контур, подвеска и флажки. ❄️</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card" aria-labelledby="shablony">
        <h2 id="shablony">Выбирайте фигуру</h2>
        <p>Выберите фигуру и один из трёх листов А4. На первом есть большая фигура и три маленькие для обводки. На втором — подвески с узорами, на третьем — шесть флажков для гирлянды.</p>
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
        <p class="lead"><strong>Коротко:</strong> двадцать одна фигура к папиному празднику: флаги, звёзды, георгиевская ленточка, танки, самолёты, солдатики и кораблики. Для каждой фигуры есть контур, подвеска и флажки. 🎖️</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card" aria-labelledby="shablony">
        <h2 id="shablony">Выбирайте фигуру</h2>
        <p>Выберите фигуру и один из трёх листов А4. На первом есть большая фигура и три маленькие для обводки. На втором — подвески с узорами, на третьем — шесть флажков для гирлянды.</p>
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
          <li class="pechat-link"><a href="${BASE}"><b>Все трафареты</b><span>${STENCILS.length} фигур для вырезания из бумаги</span></a></li>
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
        <p class="lead"><strong>Коротко:</strong> двадцать одна фигура к маминому празднику: ромашки, тюльпаны, мимоза, сердца, бабочки, чашка чая и подарки. Для каждой фигуры есть контур, подвеска и флажки. 🌷</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card" aria-labelledby="shablony">
        <h2 id="shablony">Выбирайте фигуру</h2>
        <p>Выберите контур с тремя мини-копиями, подвеску с узорами или лист с шестью флажками для гирлянды.</p>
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
          <li class="pechat-link"><a href="${BASE}"><b>Все трафареты</b><span>${STENCILS.length} фигур для вырезания из бумаги</span></a></li>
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

/* ── Фабрика SEO-статей для остальных сезонов (Масленица, Космонавтика, …) ──
   Единый шаблон, различия - в конфиге: группы берутся по season,
   «по возрасту»/«чем полезно»/«идеи»/«что ещё» - свои у каждого праздника. */
const seasonArticleFactory = (cfg) => (site) => {
  const url = cfg.url;
  const dateISO = cfg.dateISO ?? '2026-12-07';
  const dateHuman = cfg.dateHuman ?? '7 декабря 2026';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: cfg.crumb, url }];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${cfg.h1}</h1>
        <p><time datetime="${dateISO}">${dateHuman}</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> ${cfg.lead}</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card" aria-labelledby="shablony">
        <h2 id="shablony">Выбирайте фигуру</h2>
        <p>Выберите контур с тремя мини-копиями, подвеску с узорами или лист с шестью флажками для гирлянды.</p>
      </section>

${groupSections(STENCIL_GROUPS.filter((g) => g.season === cfg.season))}

      <section class="section-card accent-edge--blue" aria-labelledby="kak">
        <h2 id="kak">Как вырезать и обводить по возрасту</h2>
        <ul>
${cfg.kak.map((li) => `          <li>${li}</li>`).join('\n')}
        </ul>
      </section>

      <section class="section-card" aria-labelledby="polza">
        <h2 id="polza">Чем полезно вырезание к празднику</h2>
        <p>${cfg.polzaIntro}</p>
        <ul>
          <li>🔊 ${cfg.slogi}</li>
          <li>🔢 ${cfg.schet}</li>
          <li>🔤 ${cfg.zvuki}</li>
        </ul>
        <p>Те же слова дальше озвучиваются в <a href="/bukvosha/">игре «Буквоша»</a>: бумажная поделка продолжается на экране.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="idei">
        <h2 id="idei">${cfg.ideiTitle}</h2>
        <ul>
${cfg.idei.map((li) => `          <li>${li}</li>`).join('\n')}
        </ul>
      </section>

      <section class="section-card" aria-labelledby="eshe">
        <h2 id="eshe">Что ещё распечатать к празднику</h2>
        <ul class="pechat-links">
${cfg.eshe.map((m) => `          <li class="pechat-link"><a href="${m.href}"><b>${m.name}</b><span>${m.note}</span></a></li>`).join('\n')}
        </ul>
      </section>`;
  return {
    url,
    dist: url.replace(/^\//, '').replace(/\/$/, '') + '/index.html',
    html: head({
      site, url, title: cfg.title, description: cfg.description,
      keywords: cfg.keywords,
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: cfg.h1,
          description: cfg.description,
          inLanguage: 'ru',
          datePublished: dateISO,
          dateModified: dateISO,
          author: { '@type': 'Organization', name: 'Destiny' },
          publisher: { '@type': 'Organization', name: 'Destiny' },
          mainEntityOfPage: `${site}${url}`,
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

const MASL_ARTICLE = seasonArticleFactory({
  season: 'masl',
  url: SEASON_ARTICLES.masl,
  crumb: 'Трафареты на Масленицу',
  title: 'Трафареты на Масленицу: блин, солнце, чучело — А4 | Буквоша',
  description: 'Трафареты на Масленицу для детей 3–7 лет: блин, солнце, чучело, самовар, платок, баранки и балалайка - 21 фигура. Обведите и вырежьте.',
  keywords: 'трафареты на масленицу, шаблон блина распечатать, трафарет солнца для детей, чучело масленицы шаблон, самовар трафарет, балалайка из бумаги',
  h1: 'Трафареты на Масленицу для детей: блин, солнце, чучело',
  lead: 'двадцать одна фигура к проводам зимы: блины, солнце, чучело Масленицы, самовар, платки, баранки и балалайка. Для каждой фигуры есть контур, подвеска и флажки. 🥞',
  kak: [
    '✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Блина» и «Баранки» - там простые круги и прямые линии.',
    '✂️ <strong>5–6 лет:</strong> ребёнок режет сам: солнце с лучами, самовар, платок. Кудрявые лучи и струны балалайки - вместе со взрослым.',
    '🎨 <strong>6–7 лет:</strong> чучело с деталями, силуэты - и сценка: чучело, самовар и стопка блинов на одном «столе» из цветной бумаги.',
  ],
  polzaIntro: 'Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры Масленицы сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:',
  slogi: 'проговорите слово по слогам, прохлопайте: БЛИН (один слог!), СОЛН-ЦЕ, СА-МО-ВАР, БА-ЛА-ЛАЙ-КА;',
  schet: 'посчитайте детали: восемь лучей у солнца, три блина в стопке, три баранки на нитке;',
  zvuki: 'назовите первый звук: звонкое Б у блина, свистящее С у солнца, твёрдое П у платка.',
  ideiTitle: 'Шесть идей для поделок на Масленицу',
  idei: [
    '🥞 <strong>Чаепитие:</strong> стопка блинов и самовар на столе во время настоящих блинов - «накрыли стол» из бумаги.',
    '🪟 <strong>Окно:</strong> солнце с кудрями на стекле - «весна идёт», в разгар зимы на подоконнике будет светло.',
    '🎭 <strong>Гулянье на столе:</strong> чучело, платок и балалайка в ряд - вся Масленица на листе картона.',
    '🧵 <strong>Гирлянда баранок:</strong> три мини-копии баранок нанижите на нитку - «свежие баранки» повесьте в детской.',
    '🎀 <strong>Кукла-оберег:</strong> платок из трафарета - заготовка для самодельной куколки из ниток и лоскутков.',
    '💌 <strong>Приглашение:</strong> блин или солнце в круге на открытке-приглашении к бабушке на блины.',
  ],
  eshe: [
    { href: '/pechat/8-marta/', name: 'Листы к 8 марта', note: 'открытка маме из трёх полей, прописи МАМА и БАБУШКА, карточки слов' },
    { href: '/poleznoe/trafarety-k-8-marta/', name: 'Трафареты к 8 марта', note: 'цветы, сердечки, бабочки и подарки - 21 фигура' },
    { href: BASE, name: 'Все трафареты', note: 'фигуры всех праздников в одном разделе' },
  ],
});

const KOSM_ARTICLE = seasonArticleFactory({
  season: 'kosm',
  url: SEASON_ARTICLES.kosm,
  crumb: 'Трафареты ко Дню космонавтики',
  title: 'Трафареты ко Дню космонавтики: ракета — А4 | Буквоша',
  description: 'Трафареты ко Дню космонавтики для детей 3–7 лет: ракета, спутник, планеты, комета, космонавт, месяц и телескоп - 21 фигура. Обведите и вырежьте.',
  keywords: 'трафареты ко дню космонавтики, трафарет ракеты распечатать, шаблон ракеты а4, трафарет космонавта для детей, планета шаблон из бумаги, аппликация космос',
  h1: 'Трафареты ко Дню космонавтики для детей',
  lead: 'двадцать одна фигура к 12 апреля: ракеты, спутник, планеты, комета, космонавт, месяц и телескоп. Для каждой фигуры есть контур, подвеска и флажки. 🚀',
  kak: [
    '✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Луны с кратерами» и «Ракеты» - там простые круги.',
    '✂️ <strong>5–6 лет:</strong> ребёнок режет сам: спутник, телескоп, комету. Кольцо планеты и дуги месяца - вместе со взрослым.',
    '🎨 <strong>6–7 лет:</strong> космонавт с деталями, силуэты - и композиция: «космодром» из ракеты, спутника и космонавта на тёмно-синем листе.',
  ],
  polzaIntro: 'Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры Дня космонавтики сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:',
  slogi: 'проговорите слово по слогам, прохлопайте: РА-КЕ-ТА, СПУТ-НИК, ПЛА-НЕ-ТА, КО-СМО-НАВТ;',
  schet: 'посчитайте детали: два крыла у ракеты, три панели у спутника, четыре кратера у Луны;',
  zvuki: 'назовите первый звук: рычащее Р у ракеты, звонкое К у кометы, твёрдое Т у телескопа.',
  ideiTitle: 'Шесть идей для поделок ко Дню космонавтики',
  idei: [
    '🚀 <strong>Старт на окне:</strong> ракета и месяц-силуэты на стекле - «ночной старт», вечером подсветите гирляндой.',
    '🧵 <strong>Космическая гирлянда:</strong> мини-копии ракет и звёзд нанижите на нитку - повесьте поперёк детской.',
    '🌌 <strong>Солнечная система:</strong> планеты вырежьте и разложите по порядку на синем листе - первая знакомство с космосом.',
    '💌 <strong>Открытка папе-космонавту:</strong> космонавт с флажком на сложенном листе и подпись «С Днём космонавтики!».',
    '🔭 <strong>Наблюдение:</strong> телескоп на подоконник - придумайте, что он увидел сегодня.',
    '🎭 <strong>Сюжетная игра:</strong> ракета, космонавт и спутник на столе - «экипаж готовится к полёту».',
  ],
  eshe: [
    { href: BASE, name: 'Все трафареты', note: 'фигуры всех праздников в одном разделе' },
    { href: '/poleznoe/trafarety-na-maslenitsu/', name: 'Трафареты на Масленицу', note: 'блины, солнце, чучело и балалайка - 21 фигура' },
    { href: '/poleznoe/novogodnie-trafarety/', name: 'Новогодние трафареты', note: 'снежинки, снеговики, олени и звёзды - 29 фигур' },
  ],
});

const PASH_ARTICLE = seasonArticleFactory({
  season: 'pash',
  url: SEASON_ARTICLES.pash,
  crumb: 'Трафареты на Пасху',
  title: 'Трафареты на Пасху: яйцо, кулич, цыплёнок — А4 | Буквоша',
  description: 'Трафареты на Пасху для детей 3–7 лет: яйца, кулич, цыплята, корзинка, верба, кролик и колокол - 21 фигура. Обведите и вырежьте.',
  keywords: 'трафареты на пасху, шаблон пасхального яйца распечатать, трафарет кулича а4, цыплёнок шаблон для детей, аппликация пасха, пасхальные поделки',
  h1: 'Трафареты на Пасху для детей',
  lead: 'двадцать одна фигура к светлому празднику: яйца-писанки, куличи, цыплята, корзинка, верба, кролик и колокол. Для каждой фигуры есть контур, подвеска и флажки. 🐣',
  kak: [
    '✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Яйца» и «Яйца в горошек» - там один овал и точки.',
    '✂️ <strong>5–6 лет:</strong> ребёнок режет сам: кулич, цыплёнка, корзинку. Зубчики скорлупы и дуги колокола - вместе со взрослым.',
    '🎨 <strong>6–7 лет:</strong> яйцо-писанка, кролик, силуэты - и композиция: кулич, яйца и корзинка на одном «пасхальном столе».',
  ],
  polzaIntro: 'Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры Пасхи сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:',
  slogi: 'проговорите слово по слогам, прохлопайте: ЯЙ-ЦО, КУ-ЛИЧ, ЦЫП-ЛЁ-НОК, КОР-ЗИ-НА;',
  schet: 'посчитайте детали: пять горошинок у яйца, семь почек у вербы, два яйца в корзинке;',
  zvuki: 'назовите первый звук: цокающее Ц у цыплёнка, звонкое К у кулича и кролика, мягкое Я у яйца.',
  ideiTitle: 'Шесть идей для поделок на Пасху',
  idei: [
    '🥚 <strong>Пасхальное дерево:</strong> яйца вырежьте, проденьте нитку через дырочку и повесьте на настоящую ветку в вазе.',
    '🧺 <strong>Настоящая охота:</strong> корзинку приклейте на картон с кармашком - в неё можно класть маленькие «найденные» яйца.',
    '🪟 <strong>Окно:</strong> яйцо-писанка и цыплёнок на стекле - «весна пришла», солнце просветит сквозь белые узоры.',
    '💌 <strong>Открытка бабушке:</strong> кулич или кролик с яйцом на сложенном пополам листе и подпись «Христос воскрес!».',
    '🧵 <strong>Гирлянда:</strong> мини-копии яиц и цыплят нанижите на нитку - гирлянда над праздничным столом.',
    '🔔 <strong>Звон:</strong> колокол вырежьте и «позвоните» им в игру - колокольный звон звучит всю пасхальную неделю.',
  ],
  eshe: [
    { href: BASE, name: 'Все трафареты', note: 'фигуры всех праздников в одном разделе' },
    { href: '/poleznoe/trafarety-k-dnyu-kosmonavtiki/', name: 'Трафареты ко Дню космонавтики', note: 'ракеты, спутники и космонавты - 21 фигура' },
    { href: '/poleznoe/trafarety-k-8-marta/', name: 'Трафареты к 8 марта', note: 'цветы, сердечки и подарки - 21 фигура' },
  ],
});

const MAY9_ARTICLE = seasonArticleFactory({
  season: 'may9',
  url: SEASON_ARTICLES.may9,
  crumb: 'Трафареты к 9 мая',
  title: 'Трафареты к 9 мая: гвоздика, голубь, салют — А4 | Буквоша',
  description: 'Трафареты к 9 мая для детей 3–7 лет: гвоздика, голубь, вечный огонь, салют, пилотка, медаль и башня - 21 фигура. Обведите и вырежьте.',
  keywords: 'трафареты к 9 мая, гвоздика шаблон распечатать, голубь мира шаблон а4, вечный огонь трафарет, аппликация 9 мая, поделки к дню победы',
  h1: 'Трафареты к 9 мая для детей',
  lead: 'двадцать одна фигура ко Дню Победы: гвоздики, голуби мира, вечный огонь, салют, пилотка, медаль и кремлёвская башня. Для каждой фигуры есть контур, подвеска и флажки. 🎖',
  kak: [
    '✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Салюта» и «Медали» - круги, звёзды и прямые линии.',
    '✂️ <strong>5–6 лет:</strong> ребёнок режет сам: гвоздику, пилотку, башню. Лепестки-зубчики и лучи звезды - вместе со взрослым.',
    '🎨 <strong>6–7 лет:</strong> голубь с веточкой, вечный огонь, силуэты - и открытка: гвоздика и голубь на сложенном листе «С Днём Победы!».',
  ],
  polzaIntro: 'Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры Дня Победы сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:',
  slogi: 'проговорите слово по слогам, прохлопайте: ГВОЗ-ДИ-КА, ГО-ЛУБЬ, СА-ЛЮТ, ПИ-ЛОТ-КА;',
  schet: 'посчитайте детали: восемь острых лепестков у гвоздики, три звезды у салюта, пять домов в городе;',
  zvuki: 'назовите первый звук: звонкое Г у гвоздики, ласковое Л у голубя, свистящее С у салюта.',
  ideiTitle: 'Шесть идей для поделок к 9 мая',
  idei: [
    '💌 <strong>Открытка ветерану:</strong> гвоздика и голубь на сложенном листе - самый тёплый подарок для дедушки или бабушки.',
    '🪟 <strong>Окно:</strong> салют и вечный огонь на стекле - «праздничный вечер», вечером подсветите гирляндой.',
    '🧵 <strong>Гирлянда голубей:</strong> три мини-копии нанижите на нитку - голуби «летят» по всей комнате.',
    '🎖 <strong>Награда:</strong> медаль вырежьте и вручите её «за добрые дела» - своя церемония с аплодисментами.',
    '🧢 <strong>Пилотка на ободок:</strong> пилотку приклейте на полоску картона - «наденьте» на игрушечного солдатика.',
    '🏙 <strong>Парад на подоконнике:</strong> башня, пилотка и гвоздика в ряд - праздничная улица из бумаги.',
  ],
  eshe: [
    { href: BASE, name: 'Все трафареты', note: 'фигуры всех праздников в одном разделе' },
    { href: '/poleznoe/trafarety-na-paskhu/', name: 'Трафареты на Пасху', note: 'яйца, куличи и цыплята - 21 фигура' },
    { href: '/poleznoe/trafarety-k-23-fevralya/', name: 'Трафареты к 23 февраля', note: 'флаги, звёзды, танки и самолёты - 21 фигура' },
  ],
});

const BDAY_ARTICLE = seasonArticleFactory({
  season: 'bday',
  url: SEASON_ARTICLES.bday,
  crumb: 'Трафареты на День рождения',
  title: 'Трафареты на День рождения: шарик, торт, корона — А4 | Буквоша',
  description: 'Трафареты на День рождения для детей 3–7 лет: воздушные шары, торт, гирлянды, колпаки, мороженое, корона и конфетти - 21 фигура. Вырежьте.',
  keywords: 'трафареты на день рождения, шаблон торта распечатать, трафарет воздушного шара, колпак из бумаги шаблон, конфетти из бумаги, день рождения поделки',
  h1: 'Трафареты на День рождения для детей',
  lead: 'двадцать одна фигура для самого любимого праздника: воздушные шары, торты, гирлянды флажков, колпаки, мороженое, корона и конфетти. Для каждой фигуры есть контур, подвеска и флажки. 🎂',
  kak: [
    '✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Эскимо» и «Воздушного шара» - овалы и прямые линии.',
    '✂️ <strong>5–6 лет:</strong> ребёнок режет сам: торт, гирлянду, колпак. Волны глазури и серпантина - вместе со взрослым.',
    '🎨 <strong>6–7 лет:</strong> конфетти из мелких фигурок, силуэты - и сервировка: торт, шарики и колпак на одном «столе».',
  ],
  polzaIntro: 'Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры Дня рождения сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:',
  slogi: 'проговорите слово по слогам, прохлопайте: ША-РИК, ТОРТ (один слог!), КОЛ-ПАК, МО-РО-ЖЕ-НО-Е (целых пять!);',
  schet: 'посчитайте детали: пять флажков в гирлянде, два яруса у торта, три камня в короне;',
  zvuki: 'назовите первый звук: шуршащее Ш у шарика, твёрдое Т у торта, звонкое К у колпака и короны.',
  ideiTitle: 'Шесть идей для поделок на День рождения',
  idei: [
    '🎂 <strong>Украшение стола:</strong> гирлянда флажков над настоящим тортом - вырезанная и раскрашенная накануне.',
    '🎈 <strong>Шарики повсюду:</strong> шарики-силуэты на тёмно-синем картоне - «вечеринка после заката».',
    '👑 <strong>Корона именинника:</strong> корона склеивается в кольцо по размеру головы - надеть при гостях!',
    '🧵 <strong>Верёвка с флажками:</strong> настоящая верёвка + вырезанные флажки = гирлянда через всю комнату.',
    '🎩 <strong>Колпаки для всех:</strong> колпаки вырежьте по числу гостей - у каждого свой цвет.',
    '🎉 <strong>Конфетти-сюрприз:</strong> конфетти насыпьте в самодельный конверт - «взрыв радости» при открытии.',
  ],
  eshe: [
    { href: BASE, name: 'Все трафареты', note: 'фигуры всех праздников в одном разделе' },
    { href: '/poleznoe/trafarety-k-9-maya/', name: 'Трафареты к 9 мая', note: 'гвоздики, голуби и салют - 21 фигура' },
    { href: '/poleznoe/trafarety-na-paskhu/', name: 'Трафареты на Пасху', note: 'яйца, куличи и цыплята - 21 фигура' },
  ],
});

const SEPT_ARTICLE = seasonArticleFactory({
  season: 'sept',
  url: SEASON_ARTICLES.sept,
  crumb: 'Трафареты к 1 сентября',
  title: 'Трафареты к 1 сентября: портфель, карандаш, сова — А4 | Буквоша',
  description: 'Трафареты к 1 сентября для детей 3–7 лет: портфель, карандаш, линейки, пенал, книги, будильник и сова - 21 фигура. Обведите и вырежьте.',
  keywords: 'трафареты к 1 сентября, шаблон портфеля распечатать, трафарет карандаша а4, шаблон совы для детей, аппликация школа, поделки к дню знаний',
  h1: 'Трафареты к 1 сентября для детей',
  lead: 'двадцать одна фигура ко Дню знаний: портфель, карандаши, линейки, пенал, книги, будильник и умные совы. Для каждой фигуры есть контур, подвеска и флажки. 🎒',
  kak: [
    '✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Линейки» и «Пенала» - там только прямые линии.',
    '✂️ <strong>5–6 лет:</strong> ребёнок режет сам: портфель, карандаш, открытую книгу. Конус заточки и дуги совы - вместе со взрослым.',
    '🎨 <strong>6–7 лет:</strong> сова с шапочкой, силуэты - и сценка: портфель, пенал и будильник «собираются в школу».',
  ],
  polzaIntro: 'Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры Дня знаний сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:',
  slogi: 'проговорите слово по слогам, прохлопайте: КА-РАН-ДАШ, ЛИ-НЕЙ-КА, БУ-ДИЛЬ-НИК, СО-ВА;',
  schet: 'посчитайте детали: семь рисков у линейки, три карандаша в пенале, две стрелки у будильника;',
  zvuki: 'назовите первый звук: твёрдое П у портфеля и пенала, шуршащее Ш у карандаша, свистящее С у совы.',
  ideiTitle: 'Шесть идей для поделок к 1 сентября',
  idei: [
    '🎒 <strong>Украшение портфеля:</strong> вырезанные карандаши и сову приклейте на настоящий рюкзак - школа встретит яркими наклейками.',
    '🪟 <strong>Окно:</strong> открытая книга и линейка на стекле - «первое сентября» встречают с улицы.',
    '🧵 <strong>Гирлянда букв и фигур:</strong> мини-копии книг и карандашей нанижите на нитку - гирлянда к празднику знаний.',
    '💌 <strong>Открытка учителю:</strong> сова в шапочке или портфель с букетом - подписанный подарок в первый день.',
    '⏰ <strong>Режим дня:</strong> будильник приклейте на лист с расписанием - стрелки показывают, когда вставать.',
    '📚 <strong>Книжные метки:</strong> закладки из вырезанных книг и сов - подарите каждой домашней книге свою.',
  ],
  eshe: [
    { href: BASE, name: 'Все трафареты', note: 'фигуры всех праздников в одном разделе' },
    { href: '/poleznoe/trafarety-na-den-rozhdeniya/', name: 'Трафареты на День рождения', note: 'шарики, торты и конфетти - 21 фигура' },
    { href: '/poleznoe/trafarety-k-9-maya/', name: 'Трафареты к 9 мая', note: 'гвоздики, голуби и салют - 21 фигура' },
  ],
});

const AUTUMN_ARTICLE = seasonArticleFactory({
  season: 'autumn',
  url: SEASON_ARTICLES.autumn,
  crumb: 'Осенние трафареты',
  title: 'Осенние трафареты: лист, гриб, ёжик — А4 | Буквоша',
  description: 'Осенние трафареты для детей 3–7 лет: листья, грибы, жёлуди, ёжики, рябина, тыквы и тучки с дождём - 21 фигура. Обведите и вырежьте.',
  keywords: 'осенние трафареты, шаблон кленового листа распечатать, трафарет гриба а4, ёжик из бумаги шаблон, аппликация осень, поделки осень для детей',
  h1: 'Осенние трафареты для детей: лист, гриб, ёжик',
  lead: 'двадцать одна фигура золотой осени: кленовые листья, грибы, жёлуди, ёжики, рябина, тыквы и тучки с дождём. Для каждой фигуры есть контур, подвеска и флажки. 🍂',
  kak: [
    '✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Листа в круге» и «Тыквы» - круг и прямые линии.',
    '✂️ <strong>5–6 лет:</strong> ребёнок режет сам: гриб, тыкву, рябину. Зубцы клёна и зигзаг ёжика - вместе со взрослым.',
    '🎨 <strong>6–7 лет:</strong> ёжик с яблоком, силуэты - и композиция: «осенний лес» из ёжика, грибов и листопада на одном листе.',
  ],
  polzaIntro: 'Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А осенние фигуры сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:',
  slogi: 'проговорите слово по слогам, прохлопайте: ЛИСТ (один слог!), ГРИБ (тоже один), РЯ-БИ-НА, ТЫК-ВА;',
  schet: 'посчитайте детали: пять зубцов у клёна, шесть ягод у рябины, три капли у тучки;',
  zvuki: 'назовите первый звук: рычащее Р у рябины, звонкое Ж у жёлудя, твёрдое Т у тыквы.',
  ideiTitle: 'Шесть идей для осенних поделок',
  idei: [
    '🍂 <strong>Осеннее окно:</strong> листья и листопад на стекле - «золотая осень» дома, даже когда за окном слякоть.',
    '🌰 <strong>Запасы белочки:</strong> жёлуди и ёжик с яблоком расставьте по комнате - сюжетная игра «собираем запасы».',
    '🧵 <strong>Гирлянда листьев:</strong> мини-копии клёнов нанижите на нитку в порядке «светофор»: жёлтый, оранжевый, красный.',
    '🎨 <strong>Осенний букет:</strong> рябину и листы приклейте на лист в вазе из цветной бумаги - букет, который не завянет.',
    '🕯 <strong>Тыквенный вечер:</strong> тыква-силуэт на тёмном картоне - «фонарь» для вечерней сказки.',
    '🌧 <strong>Погода по трафарету:</strong> тучку с дождём или солнышко из Масленицы выбирайте каждое утро - «какая сегодня погода?».',
  ],
  eshe: [
    { href: BASE, name: 'Все трафареты', note: 'фигуры всех праздников в одном разделе' },
    { href: '/poleznoe/trafarety-k-dnyu-znaniy/', name: 'Трафареты к 1 сентября', note: 'портфель, карандаши и совы - 21 фигура' },
    { href: '/poleznoe/trafarety-na-den-rozhdeniya/', name: 'Трафареты на День рождения', note: 'шарики, торты и конфетти - 21 фигура' },
  ],
});

const ANIMALS_ARTICLE = seasonArticleFactory({
  season: 'animals',
  url: SEASON_ARTICLES.animals,
  dateISO: '2026-12-08',
  dateHuman: '8 декабря 2026',
  crumb: 'Трафареты животных',
  title: 'Трафареты животных для детей: кошка, мишка, заяц — А4 | Буквоша',
  description: 'Трафареты животных для детей 3–7 лет: кошка, собака, заяц, лошадка, рыбка, мишка и мышка - 21 фигура. Обведите и вырежьте.',
  keywords: 'трафареты животных для детей, трафарет кошки распечатать, трафарет собаки а4, шаблон зайца из бумаги, трафарет мышки для детей, аппликация животные',
  h1: 'Трафареты животных для детей: кошка, собака, заяц',
  lead: 'двадцать одна фигура-зверюшка: кошка с клубком, собака с косточкой, заяц с морковкой, лошадка-качалка, рыбка в аквариуме, мишка с бочонком мёда и мышка с сыром. Для каждой фигуры есть контур, подвеска и флажки. 🐾',
  kak: [
    '✏️ <strong>3–4 года:</strong> взрослый вырезает, ребёнок раскрашивает. Начните с «Рыбки» и «Мышки» - там простые овалы, круги и прямые.',
    '✂️ <strong>5–6 лет:</strong> ребёнок режет сам: кошку, зайца, мишку. Ушки, хвост-завиток и грива лошадки - вместе со взрослым.',
    '🎨 <strong>6–7 лет:</strong> силуэты и композиция: «домашний уголок» - кошка, собака и мышка на одном листе картона.',
  ],
  polzaIntro: 'Вырезание по контуру - одно из лучших упражнений на мелкую моторику перед школой. А фигуры-зверюшки сами превращаются в занятие со звуками и слогами - слово на каждом листе не случайное:',
  slogi: 'проговорите слово по слогам, прохлопайте: КОШ-КА, СО-БА-КА, ЗА-ЯЦ, МЕД-ВЕДЬ, АК-ВА-РИ-УМ;',
  schet: 'посчитайте детали: два уха и четыре лапы у каждого зверя, четыре бугорка у косточки, три дырочки в сыре;',
  zvuki: 'назовите первый звук: мягкое К у кошки, свистящее С у собаки, звонкое З у зайца, рычащее Р у рыбки.',
  ideiTitle: 'Шесть идей для поделок с фигурами-зверюшками',
  idei: [
    '🐱 <strong>Зоопарк на столе:</strong> расставьте вырезанных зверей рядами - мишка к мишке, мышка к мышке. Кто где живёт?',
    '🪟 <strong>Окно:</strong> рыбка-силуэт на стекле - «аквариум на просвет», днём светит солнце сквозь плавники.',
    '🧵 <strong>Гирлянда зверят:</strong> три мини-копии с листа нанижите на нитку - попрыгунчики по всей комнате.',
    '🎭 <strong>Театр на палочке:</strong> приклейте фигуру на палочку от мороженого - мышка «говорит» писклявым голосом, мишка - басом.',
    '💌 <strong>Открытка:</strong> кошка с клубком на сложенном листе - «мяу и поздравляю» бабушке.',
    '🎨 <strong>Раскрась по образцу:</strong> обведите трафарет на белой бумаге и раскрасьте: кошку - рыжей, собаку - пятнистой, лошадку - в яблоках.',
  ],
  eshe: [
    { href: BASE, name: 'Все трафареты', note: 'фигуры всех праздников в одном разделе' },
    { href: '/poleznoe/trafarety-osenyu/', name: 'Осенние трафареты', note: 'листья, грибы, жёлуди и ёжики - 21 фигура' },
    { href: '/poleznoe/trafarety-na-den-rozhdeniya/', name: 'Трафареты на День рождения', note: 'шарики, торты и колпаки - 21 фигура' },
  ],
});

