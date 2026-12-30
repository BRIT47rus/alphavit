import { head,bodyHtml,crumbsHtml,breadcrumbLd,HOME,SECTION } from './pechat-pages.mjs';
import { roomUrl,paperUrl,themes,firstRoute,rounds } from './adventure-data.mjs';
import { paperSets,printKit } from './adventure-paper.mjs';

const go=(id,path)=>firstRoute(id,path)+(id==='dz'?'':'#adventure');
const schema=(site,url,name,description,type)=>({
  '@context':'https://schema.org','@type':type,name,description,url:site+url,
  inLanguage:'ru',isAccessibleForFree:true,
});

function room(activities) {
  const order=['dz','letters','voice','key','syllables','magic','houses','kitten','first','mosaic','soft','circles'];
  return `<section class="section-card ap-room" aria-label="Коллекция наград">
    <div class="ap-corner">
      <img src="/img/logogames/play/room.webp" width="960" height="824" alt="Комната с окном и лежанкой">
      ${order.map(id=>id==='kitten'
        ? '<img data-wardrobe-cat src="/img/logogames/trip/wardrobe-awake.webp" width="960" height="824" alt="Котёнок Буквоша">'
        : `<img src="/img/logogames/play/${themes[id][2]}.webp" width="960" height="824" alt="" data-furniture="${id}" hidden>`).join('')}
    </div>
    <h2 data-room-count>Подарки для Буквоши</h2>
    <p>Пройди игру, чтобы получить подарок. Нажми на открытый предмет, чтобы убрать его или вернуть. Коллекция сохраняется в этом браузере.</p>
    <ul class="ap-furniture">${activities.map(([id,path,,,title])=>`<li>
      <button type="button" data-place="${id}" disabled>${themes[id][3]}</button>
      <a href="${go(id,path)}">${title} →</a></li>`).join('')}</ul>
    <a class="btn" href="${paperUrl}#paper-stickers">Наклейки для печати</a>
  </section>`;
}
export function activityPages(site,activities) {
  const count=paperSets.reduce((n,set)=>n+set.pages.length,0);
  return [roomUrl,paperUrl].map(url=>{
    const paper=url===paperUrl;
    const name=paper?'Логопедические игры для печати':'Комната Буквоши';
    const title=paper?'Логопедические игры для детей — распечатать А4 | Буквоша':'Комната Буквоши — игры с буквами и звуками для детей';
    const description=paper?
      `${count} листов для занятий дома. Вырежьте буквы, соберите поезд со слогами, найдите пары в мемори и сыграйте в ходилку. Печать А4 или сохранение в PDF.`:
      'Игры на развитие речи и изучение букв для детей. Решайте задания со звуками, слогами и словами, собирайте подарки и обустраивайте комнату Буквоши.';
    const crumbs=[HOME,paper?SECTION:{name:'Полезное',url:'/poleznoe/'},{name,url}];
    const list=paper?paperSets.map(s=>[s.name,url+'#paper-'+s.id]):activities.map(([id,path,,,label])=>[label,go(id,path)]);
    const structured=schema(site,url,name,description,'CollectionPage');
    structured.mainEntity={'@type':'ItemList',numberOfItems:list.length,itemListElement:list.map(([label,href],i)=>({'@type':'ListItem',name:label,url:site+href,position:i+1}))};
    const content=`${crumbsHtml(crumbs)}
      <div class="page-panel hero-panel">
        <h1>${name}</h1>
        <p class="lead">${description}</p>
        <div class="btn-row"><a href="/poleznoe/#poleznoe-logopediya">Все игры с буквами</a>
        <a href="${paper?roomUrl:paperUrl}">${paper?'Комната наград':'Игры для печати'}</a></div>
      </div>
      ${paper?`<section class="section-card"><h2>Выберите игру</h2><p>Откройте набор и нажмите кнопку печати под листом. Для объёмных букв и дипломов выберите нужную букву или звук. Вырезайте детали вместе со взрослым.</p>
      ${printKit(activities,themes)}</section>`:room(activities)}`;
    return {url,dist:url.slice(1)+'index.html',html:head({site,url,title,description,keywords:'логопедические игры, буквы и звуки, задания для детей',ogType:'website',jsonld:[structured,breadcrumbLd(site,crumbs)]})+'\n'+bodyHtml(content)};
  });
}
function panel(id,tasks){
  const cfg=JSON.stringify({id,tasks,prize:themes[id][3]}).replace(/</g,'\\u003c');
  return `<div class="ap-game js-only" id="adventure" data-scene="${id}">
    <script type="application/json" data-adventure>${cfg}</script>
    <div class="ap-heading"><h2>${themes[id][0]}</h2><a href="#${id==='voice'?'ap-original':'game'}">К упражнениям ↓</a></div>
    <p class="ap-guide">${themes[id][1]}</p>
    <div class="ap-level" role="group" aria-label="Уровень сложности">
      ${['Знакомство','Исследователь','Знаток'].map((l,i)=>`<button type="button" aria-pressed="${i===0}" data-level="${i}"><span>${l}</span><i aria-hidden="true">${'★'.repeat(i+1)}</i><small>${['2–4','4–5','5–7'][i]} лет</small></button>`).join('')}
    </div>
    <div class="ap-canvas"></div>
    <div class="ap-actions">
      <button type="button" data-tip>Подсказка</button>
      <button type="button" data-reset aria-label="Начать заново">↻ Заново</button>
    </div>
    <div class="ap-status" role="status" aria-live="polite"></div>
  </div>`;
}
export function enhanceActivity(html,url,activity,activities,site) {
  const css='<link rel="stylesheet" href="/css/adventures.css">\n';
  if(url==='/poleznoe/') return html.replace('<ul class="lg-cards">',`<nav class="ap-links" aria-label="Игры и награды"><a href="${roomUrl}">Комната Буквоши</a><a href="${paperUrl}">Игры из бумаги · А4</a></nav><ul class="lg-cards">`).replace('</head>',css+'</head>');
  if(activity){
    const [id,path]=activity;
    const [name,desc,,,kit,...related]=themes[id];
    const parts=url.slice(path.length).split('/').filter(Boolean);
    const playable=id!=='dz' && parts.length===(id==='voice'?2:1);
    const suggest=related.map(key=>activities.find(a=>a[0]===key));
    const links=`<nav class="ap-links" aria-label="Продолжить занятие">
      <a href="${roomUrl}">Комната Буквоши</a><a href="${paperUrl}#paper-${kit}">${paperSets.find(s=>s.id===kit).name} · А4</a>
      ${suggest.map(([,link,,,label])=>`<a href="${link}">${label}</a>`).join('')}
    </nav>`;
    const jump=id==='voice' && parts.length ? url+'vypusk-1/#adventure':go(id,path);
    if(!playable) html=html.replace(/(<div class="page-panel hero-panel[^>]*>[\s\S]*?<\/h1>)/,m=>m+`<div class="ap-info">
      <strong>${name}</strong> · ${desc} ${id!=='dz'?`<a href="${jump}">Играть →</a>`:''}
    </div>`);
    if(id==='dz'){
      html=html.replace(/(<div class="azbuka-out dz-output"[^>]*>)/,`$1<div class="ap-route" aria-label="Карта домашних заданий" data-route></div>`);
    } else if(playable){
      const tasks=rounds(id,parts[0],Number(parts[1]?.split('-')[1]));
      const anchor=id==='voice'?'<nav class="section-card az-block-nav"':html.match(/<section class="section-card[^>]+(?:aria-labelledby="game"|id="game")/)?.[0];
      if (!anchor || !html.includes(anchor)) throw Error('Нет места для игры '+url);
      html=html.replace(anchor,()=>panel(id,tasks)+(id==='voice'?'<nav id="ap-original" class="section-card az-block-nav"':anchor));
      const title=html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1] || activity[4];
      const game=schema(site,url+'#adventure',name+' · '+title,desc,'Game');
      game.isPartOf={'@type':'CollectionPage',url:site+path};
      html=html.replace('</head>',()=>`<script type="application/ld+json">${JSON.stringify(game)}</script>\n</head>`);
    }
    html=html.replace(/(<\/div>\s*<!--AD_SLOT-->\s*<\/main>)/,m=>links+m);
    if(!html.includes('aria-label="Продолжить занятие"'))html=html.replace('</main>',links+'</main>');
  }
  return html.replace('</head>',css+'<script defer src="/js/adventures.js"></script>\n</head>');
}
