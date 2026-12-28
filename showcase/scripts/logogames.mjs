import { related } from './workshop-pages.mjs';
import { extraSheet } from './logogames-sheets.mjs';
import { roomUrl, paperUrl } from './adventure-data.mjs';
import { activityPages, enhanceActivity } from './adventure-pages.mjs';
import { tripPages, connectTrip, isTrip } from './trip-pages.mjs';
import { kitUrl } from './trip-content.mjs';

// Общий каталог «Полезного» и оформление только его игровых страниц.
const activities = [
  ['dz', '/dz/', 'в', 'звуки буквы слова', 'Домашнее задание от логопеда', 'Соберите занятия и отправьте родителям одну ссылку.', 'Конструктор'],
  ['letters', '/pechat/logopediya/bukvy/', 'к', 'буквы', 'Рабочие листы по буквам', 'Ищите букву в словах, обводите и пишите её сами.', '31 буква'],
  ['voice', '/pechat/avtomatizatsiya-zvukov/', 'о', 'звуки', 'Автоматизация звуков', 'Повторяйте за диктором слоги, слова и целые фразы.', '9 звуков'],
  ['key', '/pechat/parol-iz-pervyh-bukv/', 'а', 'буквы слова', 'Секретный пароль из первых букв', 'Назовите картинки и соберите из первых букв тайное слово.', '9 выпусков'],
  ['syllables', '/pechat/parol-iz-slogov/', 'б', 'слова', 'Секретный пароль из слогов', 'Сложите последние слоги двух слов. Лиса и халат дадут салат!', '9 выпусков'],
  ['magic', '/pechat/volshebnaya-bukva/', 'в', 'буквы слова', 'Волшебная буква', 'Добавьте букву в начале. Как превратить рот в крота?', '9 выпусков'],
  ['circles', '/pechat/kruzhochki/', 'у', 'звуки', 'Логопедические кружочки', 'Произнесите слог и закрасьте кружок. Дойдите до картинки!', '4 звука'],
  ['houses', '/pechat/glasnye-i-soglasnye/', 'к', 'буквы звуки', 'Гласные и согласные: домики', 'Расселите гласные и согласные буквы по двум домикам.', '5 наборов'],
  ['first', '/pechat/pervyj-zvuk/', 'а', 'звуки буквы', 'Определи первый звук', 'Назовите картинку. С какого звука начинается слово?', '6 наборов'],
  ['soft', '/pechat/tverdye-i-myagkie/', 'б', 'звуки', 'Твёрдый или мягкий?', 'Сравните первые звуки в словах и слогах. Чем отличаются МА и МЯ?', '6 наборов'],
  ['mosaic', '/pechat/volshebnaya-mozaika/', 'о', 'буквы', 'Волшебная мозаика', 'Закрасьте клетки с нужными буквами и откройте рисунок.', '4 картинки'],
];

const art = (id) => `<img src="/img/logogames/${id}.webp" width="720" height="432" alt="" loading="lazy" decoding="async">`;
const cover = (id, url) => {
  const name = id === 'letters' ? 'bukvy-zadaniya' : url.split('/').at(-2);
  return `<img class="pechat-tile__cover" src="/img/og-thumbs/${name}.webp" width="480" height="252" loading="lazy" decoding="async" alt="">`;
};
const favorite = (id, title) => `<button class="lg-star js-only" type="button" data-lg-save="${id}" aria-label="В избранном — ${title}" aria-pressed="false" title="Добавить в избранное">
  <svg width="25" height="25" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 15.1 8.3 22 9.3 17 14.2 18.2 21 12 17.8 5.8 21 7 14.2 2 9.3 8.9 8.3Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>
</button>`;

const catalog = () => `
  <div class="lg-album" id="lg-album" hidden>
    <b>Мои наклейки · <span data-lg-count></span></b>
    <p>Выполни задание в каждой игре, чтобы собрать все наклейки.</p>
    <div>${activities.map(([id,url,,,title]) =>
      `<a href="${url}" data-lg-sticker="${id}" title="${title}">${art(id)}</a>`).join('')}</div>
  </div>
  <div class="lg-filters js-only" role="group" aria-label="Выбрать тему">
    ${['Все','Звуки','Буквы','Слова','★ Избранное'].map((label,i) =>
      `<button type="button" data-lg-filter="${i === 4 ? 'saved' : label.toLowerCase()}" aria-pressed="${i === 0}">${label}</button>`).join('')}
  </div>
  <ul class="lg-cards">
    ${activities.map(([id,url,tone,topics,title,desc,meta]) => `
    <li class="lg-card" data-lg-topics="${topics}" style="--lg-tone:var(--letter-${tone})">
      <a href="${url}">
        <span class="lg-stage">${cover(id,url)}</span>
        <h3>${title}</h3>
        <span class="lg-desc">${desc}</span>
        <span class="lg-meta">${meta}<span aria-hidden="true">→</span></span>
      </a>
      ${favorite(id,title)}
    </li>`).join('')}
  </ul>
  <p class="lg-empty" hidden>Нажмите на звёздочку у задания, чтобы сохранить его здесь.</p>
  <span class="visually-hidden" role="status" data-lg-status></span>`;

export const gameExtras = site => [...activityPages(site,activities),...tripPages(site,activities)];

// Дополнительные источники lastmod для страниц, которые дополняет withLogoGames.
export function logoGameSources(url) {
  const files = ['logogames'];
  if (url === '/skazki/' || url.startsWith('/raskraski/') || url.startsWith('/pechat/propisi/')) {
    files.push('workshop-pages');
  } else if (url !== '/priklyucheniya/') {
    files.push('trip-pages', 'trip-content', 'workshop-pages', 'adventure-data');
    if (url === kitUrl) files.push('trip-print');
    if (url === paperUrl) files.push('adventure-paper');
    if (!isTrip(url)) files.push('adventure-pages', 'logogames-sheets');
  }
  return files.map(name => `showcase/scripts/${name}.mjs`);
}

export function withLogoGames(url, html, site) {
  const shared='<link rel="stylesheet" href="/css/journey.css"><script defer src="/js/journey.js"></script>';
  if(url==='/priklyucheniya/')return html.replace('</head>',shared+'</head>').replace('<div class="mw journey" data-adventure>',`<details class="mw jq-menu"><summary>Острова, сказка и награды</summary><nav class="mw jq-links" aria-label="Другие приключения">
    <a href="/poleznoe/karta-priklyucheniy/">11 островов</a><a href="/poleznoe/zvezda-dlya-pushi/">Звезда для Пуши</a><a href="/poleznoe/komnata-bukvoshi/#collection">Мои фигурки</a></nav>
    <div data-passport></div></details><div class="mw journey" data-adventure>`);
  const activity = activities.find(([,path]) => url.startsWith(path));
  if (url === '/poleznoe/') {
    html = html.replace('<!--LOGOGAMES-->', catalog);
  } else if (activity) {
    const [id,path,tone,,title] = activity;
    if (id === 'dz') html = html.replace('<div class="sheet-wrap">', () => extraSheet('dz') + '<div class="sheet-wrap">');
    const hub = url === path;
    const back = hub ? '/poleznoe/#poleznoe-logopediya' : path;
    const bonus = html.includes('class="lg-bonus"');
    const actions = bonus && id !== 'dz'
      ? '<a class="lg-action" href="#lg-extra">Ещё лист А4 ↓</a>'
      : id !== 'dz' ? '<button type="button" class="lg-action js-only" data-lg-pick>Наугад ↗</button>' : '';
    const bar = `<div class="lg-bar">
      <a href="${back}">← ${hub ? 'Все занятия' : title}</a>
      ${id === 'dz' ? `<span class="lg-dz-toy">${art(id)}</span>` : actions}${favorite(id,title)}
    </div>`;
    html = html.replace('<body>', `<body class="lg-page" style="--lg-tone:var(--letter-${tone})">`)
      .replace(/<div class="page-panel hero-panel[^"]*"[^>]*>/, (open) =>
        bar + open + (id === 'dz' ? '' : `<span class="lg-toy">${art(id)}</span>`));
  } else if (url !== roomUrl && url !== paperUrl && !isTrip(url)) return related(url,html);
  html=html.replace('</head>',shared+'<link rel="stylesheet" href="/css/workshop.css"><script defer src="/js/quest-cues.js"></script><script defer src="/js/island-workshop.js"></script></head>');
  html = enhanceActivity(html,url,activity,activities,site);
  html = connectTrip(html,url,activity,activities);
  return html.replace('</head>', '  <link rel="stylesheet" href="/css/logogames.css">\n  <script defer src="/js/logogames.js"></script>\n</head>');
}
