import { tales,talePages,shelf,report,practice,workshopData } from './workshop-pages.mjs';
import { head,bodyHtml,crumbsHtml,breadcrumbLd,HOME,SECTION,esc } from './pechat-pages.mjs';
import { roomUrl,paperUrl } from './adventure-data.mjs';
import { mapUrl,gamesUrl,kitUrl,routes,ports,extras,topics,guideUrl,dictionary,sounds } from './trip-content.mjs';
import { travelKit } from './trip-print.mjs';

const a=(href,title)=>`<a href="${href}">${esc(title)}</a>`;
const nav=links=>`<nav class="ap-links xp-links" aria-label="Путешествие Буквоши">${links.map(t=>a(...t)).join('')}</nav>`;
const storyUrl='/poleznoe/zvezda-dlya-pushi/';
const stories=[storyUrl,...tales.map(t=>t[1])];
const hubs=[[mapUrl+'#family','Дневник занятий'],...tales.map(t=>[t[1],t[2]]),['/priklyucheniya/','Дорога Пуши'],[storyUrl,'Звезда для Пуши'],[mapUrl,'Карта приключений'],[gamesUrl,'9 речевых игр'],[roomUrl,'Моя комната'],[kitUrl,'Игры с QR-кодами'],[paperUrl,'Бумажные игры']];
const menu=url=>{
  const links=nav(hubs.filter(([u])=>url!==u));
  return [mapUrl,roomUrl,...stories].includes(url)
    ?`<details class="jq-menu"><summary>Мой путь и другие игры</summary><div data-passport></div>${links}</details>`:links;
};
const json=data=>JSON.stringify(data).replaceAll('<','\\u003c');
const listen=(id,label='Задание')=>`<button class="xp-listen js-only" type="button" data-trip-rule="${id}" aria-pressed="false" aria-label="Послушать инструкцию"><span aria-hidden="true">🔊</span> ${label}</button>`;
const play=(id,title,desc)=>`<section class="xp-game js-only" data-mission="${id}" id="mission">
  <h2>${title}</h2><p>${desc}</p>${listen(id==='arcade'?extras[0][0]:id)}<div class="xp-play"></div>
  <div class="xp-buttons"><button data-hint>Подсказка</button><button data-restart>↻ Заново</button></div>
  <p class="xp-status" role="status" aria-live="polite"></p></section>`;
const library=`<script type="application/json" data-words>${json(dictionary)}</script>`;
const linkIndex=()=>`<section class="section-card xp-guides"><h2>Как выбрать занятие</h2>
  ${nav(topics.map(([slug,n],i)=>[guideUrl(slug),i<5?(i+3)+(i<2?' года':' лет'):n]))}
  <h3>Автоматизация звуков</h3>
  ${nav(sounds.map(s=>['/pechat/avtomatizatsiya-zvukov/'+s.slug+'/','Звук '+s.letter]))}</section>`;
const map=paths=>`<section class="section-card xp-map"><h2>Острова Буквоши</h2>
  <p>Нажми на остров, чтобы отправиться в путь. Звезда означает, что ты уже получил подарок.</p>
  ${listen('map','Как играть')}
  <div class="xp-sea">
    ${ports.map(([id,name,label],i)=>`<a class="xp-port" data-port="${id}" href="${paths[id]}#mission">
      <span class="jq-isle"><img src="/img/logogames/trip/${i===1?'rails':'port-'+i}.webp" width="420" height="420" alt="">
        ${i===1?'<span class="jq-train"><i></i><i></i><i></i></span>':[4,5].includes(i)?'<span class="jq-wing"></span>':[2,7,10].includes(i)?'<span class="jq-glint" aria-hidden="true">✦</span>':''}</span>
      <b>${name}</b><small>${label}</small></a>`).join('')}
    <a class="xp-port xp-home" href="${roomUrl}"><img src="/img/logogames/play/treasure.webp" width="360" height="360" alt=""><b>Моя комната</b><small data-trip-count>Мои сокровища</small></a>
  </div><div role="status" data-finale></div></section>`;
const arcade=()=>`<section class="section-card"><h2>Выбери игру</h2>
  <div class="xp-list">${extras.map(([id,title,desc],i)=>`<a data-pick="${id}" href="#play-${id}" id="play-${id}"><img loading="lazy" src="/img/logogames/trip/mini-${[1,3,5,4,2,0,1,3,4][i]}-${i}.webp" alt=""><b>${title}</b><small>${desc}</small></a>`).join('')}</div>
  ${play('arcade',extras[0][1],extras[0][2])}${library}
  <script type="application/json" data-extras>${json(extras)}</script></section>`;
function guide(topic,paths){
  const [,,,how,...ids]=topic;
  return `<section class="section-card"><h2>Игры для этого занятия</h2>
    <div class="xp-list">${ids.map(id=>{
      const original=ports.find(([k])=>k===id);
      const [,title,desc]=original?original.slice(1):extras.find(([k])=>k===id);
      return `<a href="${original?paths[id]+'#mission':gamesUrl+'#play-'+id}"><b>${title}</b><small>${desc}</small></a>`;
    }).join('')}</div><h2>Продолжение без экрана</h2><p>${how}</p>
    ${nav(ids.slice(0,2).map(id=>[kitUrl+'#sheet-'+id,'А4 · '+ports.find(([k])=>k===id)[1]]))}</section>`;
}
export function tripPages(site,activities){
  const paths=routes(activities);
  const pages=[
    ...talePages(paths),
    [storyUrl,'Звезда для Пуши — интерактивная сказка','Послушайте сказку о зайчонке и упавшей звезде. Найдите билет на поезд, соберите слово из слогов и зажгите ночник в комнате Буквоши.',
      `<section class="section-card" id="star-story" aria-label="Сказка с заданиями">
        <h2>Пять шагов до звезды</h2>
        <p>Однажды Пуша нашёл в траве звезду. Чтобы вернуть её на небо, друзья отправились к вершине горы.</p>
        <a href="${mapUrl}">Исследовать острова</a>
      </section>
      <section class="section-card"><h2>После сказки</h2><p>Спросите ребёнка, как Пуша добрался до горы и что осветило пещеру. Придумайте вместе, кому ещё мог бы пригодиться ночник.</p>
        ${nav([[paths.voice+'#mission','Прокатиться на поезде'],[paths.syllables+'#mission','Поиграть со слогами'],[kitUrl+'#sheet-voice','Задание с поездом на А4'],['/kot/?shelf','Полка в 3D-комнате']])}
      </section>`],
    [mapUrl,'Карта приключений Буквоши','Отправляйтесь в путешествие по 11 островам. Играйте с буквами, звуками и слогами, собирайте фигурки и обустраивайте комнату котёнка.',map(paths)+report],
    [gamesUrl,'Игры со словами и звуками для детей','Девять бесплатных речевых игр онлайн. Слушайте слова, находите пары и рифмы, собирайте слоги и придумывайте истории по картинкам.',arcade()],
    [kitUrl,'Путешествие Буквоши на бумаге','Распечатайте задания для 11 островов, настольную игру, календарь и именной диплом. На каждом из 28 листов А4 есть QR-код для перехода к игре по теме.',travelKit(paths)],
    ...topics.map(t=>[guideUrl(t[0]),t[1],t[2]+(t[2].length<116?' Игры онлайн и листы А4 для занятий с ребёнком.':' Игры онлайн и листы А4.'),guide(t,paths)])
  ];
  return pages.map(([url,name,description,part])=>{
    const crumbs=[HOME,url===kitUrl?SECTION:{name:'Полезное',url:'/poleznoe/'},{name,url}];
    const lead=`<p class="lead">${description}</p>`;
    const content=crumbsHtml(crumbs)+`<div class="page-panel hero-panel"><h1>${name}</h1>${stories.includes(url)?'':lead}${menu(url)}</div>`+
      part+(stories.includes(url)?lead+shelf:url===mapUrl?shelf:'')+linkIndex()+nav([['/poleznoe/#poleznoe-logopediya','Все занятия с буквами']]);
    const list=url===mapUrl?ports.map(([id,title])=>[title,paths[id]+'#mission']):url===gamesUrl?
      extras.map(([id,title])=>[title,gamesUrl+'#play-'+id]):[];
    const ld={'@context':'https://schema.org','@type':stories.includes(url)?'Game':'CollectionPage',url:site+url,name,description,inLanguage:'ru',isAccessibleForFree:true};
    if(list.length)ld.mainEntity={'@type':'ItemList',numberOfItems:list.length,itemListElement:list.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,url:site+path}))};
    const title=name+(url===mapUrl?' — игры с буквами и звуками':url===kitUrl?' — распечатать игры А4':' | Буквоша');
    const html=head({site,url,title,description,ogType:'website',keywords:'речевые игры, буквы и слоги',jsonld:[ld,breadcrumbLd(site,crumbs)]})+bodyHtml(content);
    return {url,dist:url.slice(1)+'index.html',html};
  });
}
export const isTrip=url=>[...stories,mapUrl,gamesUrl,kitUrl,...topics.map(t=>guideUrl(t[0]))].includes(url);
export function connectTrip(html,url,activity,activities){
  if(stories.includes(url))html=html.replace('</head>','<script defer src="/js/star-story.js"></script></head>');
  if(url==='/poleznoe/')html=html.replace('<nav class="ap-links" aria-label="Игры и награды">',`<nav class="ap-links" aria-label="Игры и награды">${a(mapUrl,'Карта приключений')+a(storyUrl,'Сказка про Пушу')+a(gamesUrl,'9 речевых игр')+a(kitUrl,'Задания с QR')+a(guideUrl('doma'),'Игры по возрасту')}`);
  if([roomUrl,paperUrl].includes(url)) html=html.replace('</h1>','</h1>'+menu(url));
  if(url===roomUrl)html=html.replace('<div class="ap-corner">',listen('room','Как играть')+'<div class="ap-corner">').replace('<h2 data-room-count>',`<div class="xp-life"></div><h2 data-room-count>`);
  if(activity){
    const [id,path]=activity;
    const [,,title,desc]=ports.find(([k])=>k===id);
    const page=html.includes('data-adventure>');
    const dest=page||id==='dz'?'#mission':(id==='voice' && url!==path?url+'vypusk-1/':routes(activities)[id])+'#mission';
    const index=topics.filter(t=>t.includes(id)).slice(0,2).map(t=>[guideUrl(t[0]),t[1]]);
    html=html.replace('<nav class="ap-links" aria-label="Продолжить занятие">',nav([[mapUrl,'Карта приключений'],[gamesUrl,'Речевые игры'],[kitUrl+'#sheet-'+id,'Задание острова · А4'],...index,...practice(id,url)])+'<nav class="ap-links" aria-label="Продолжить занятие">');
    if(page){
      const placeholder='<div class="ap-game js-only"';
      html=html.replace(placeholder,`<nav class="ap-links xp-switch js-only" aria-label="Выбор режима">${a('#adventure','Основная игра')+a(dest,title)}</nav>${play(id,title,desc)}
        ${['first','voice'].includes(id)?library:''}${placeholder}`);
    }else{
      const missions=id==='dz'?`<section class="xp-game js-only" id="mission" data-daily><h2>${title}</h2><p>${desc}</p>${listen('dz')}<div data-route-links='${json(routes(activities))}'></div></section>`:'';
      html=html.replace(/(<div class="ap-info">[\s\S]*?)<\/div>/,`$1 ${a(dest,title+' →')}</div>`);
      if(missions)html=html.replace('</main>',missions+'</main>');
    }
  }
  html=html.replace('</body>',workshopData(activities)+'</body>');
  const engine=html.includes('data-mission=')?'<script defer src="/js/missions.js"></script>':'';
  return html.replace('</head>','<link rel="stylesheet" href="/css/trip.css"><script defer src="/js/trip.js"></script>'+engine+'</head>');
}
