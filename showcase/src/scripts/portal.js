import {cards as mailCards,cardFor,playUrl,gameCount} from '/kot/src/post.js';
import {deliveries,unopened} from '/kot/src/mailstore.js';
import {progress,gifts,award,read,write} from '/kot/src/book.js';
const $=q=>document.querySelector(q);
const games=[
 ['study','Алфавит','Буквы',2],['game','Найди букву','Буквы',3],['missing-letter','Буква потерялась','Буквы',4],
 ['spot-it','Найди и покажи','Буквы',3],['draw-letter','Нарисуй букву','Рисование',4],['coloring','Раскраски','Рисование',2],
 ['dorozhka','Тянем дорожку','Чтение',4],['parovozik-zvukov','Паровозик звуков','Чтение',4],
 ['bubbles','Шарики','Буквы',2],['match3','Три в ряд','Логика',4],['memory','Мемори','Логика',3],
 ['trace-letter','Рисовалка','Рисование',3],['snake','Змейка','Логика',5],['mosaic','Мозаика','Логика',3],
 ['risuika/','Рисуй-ка','Рисование',3],['zaitsev-cubes','Кубики Зайцева','Чтение',4],
 ['letter-piano','Пианино слогов','Чтение',4],['build-word','Собери слово','Чтение',5],
 ['build-sentence','Собери предложение','Чтение',6],['slovarnye-slova-beta','Словарные слова','Чтение',6],['rebus','Ребусы','Логика',5],
 ['trainer','Тренажёр','Буквы',4],['word-train','Поезд слов','Чтение',5],
 ['typewriter','Печатная машинка','Чтение',5],['skazki-po-slogam','Сказки по слогам','Чтение',5],
 ['find-cats','Найди котика','Логика',3],
 ...mailCards.filter(c=>c.section===3).map(c=>[c.id,c.title,'Логопедия',4])
];
document.querySelectorAll('[data-catalog-total]').forEach(el=>{el.textContent=' · '+games.length;});
const url=id=>cardFor(id)?playUrl(id):id.startsWith('/')?id:'https://game.bukwosha.ru/'+id;
const saved=k=>{const a=read(k,[]);return Array.isArray(a)?a.map(id=>id==='/raskraski/'?'coloring':id).filter(id=>games.some(g=>g[0]===id)):[];};
let fav=saved('petFav'),filter='Все',age=9;
const catalog=$('#all-games');
const home=$('#quick-games');
const mailRoot=home||catalog;
const postLink=document.createElement('a');
if(mailRoot){
  postLink.className='pet-post-link';postLink.href='/kot/?mail';
  postLink.innerHTML='<img alt="" width="58" height="58" src="/img/tropa/tropa-gift-open.webp"><span><strong>Почта котёнка</strong><small></small></span><b>Открыть →</b>';
  if(catalog)catalog.before(postLink);else home.after(postLink);
}
const previous=Array.from(document.querySelectorAll('details[name="igry-cats"]:not(#igry-trenazhery) .pechat-tile__link'));
const cards=games.map(([id,title,category,min],i)=>{
  const old=previous[i], cover=old?.querySelector('img')?.getAttribute('src');
  const item=cardFor(id);
  const img=id==='slovarnye-slova-beta'?'/img/games/slovarnye-slova.webp':item?'/img/game-menu/'+id+'.webp':cover||'/img/games/study.webp';
  const tile=document.createElement('article');
  tile.className='pet-tile';
  tile.dataset.cat=category;tile.dataset.game=id;
  tile.innerHTML='<a class="pet-play" href="'+url(id)+'"><img loading="lazy" src="'+img+'" alt=""><strong>'+title+'</strong><span>▶ Играть · '+min+'+</span></a>'+
   '<button class="pet-like" aria-label="Любимая игра — '+title+'">♡</button>';
  if(old && old.href!==url(id) && old.href!==new URL('https://game.bukwosha.ru/'+id,location.origin).href){
    const info=document.createElement('a');info.className='pet-info';info.textContent=id==='coloring'?'Для печати':'Как играть';info.href=old.href;tile.append(info);
  }
  if(item){
    const stamp=document.createElement('a');stamp.href='/kot/?mail='+id;
    stamp.className='game-stamp';stamp.dataset.mail=id;
    stamp.setAttribute('aria-label','Подарок за игру «'+title+'» — '+item.name);
    tile.querySelector('.pet-play').after(stamp);
  }
  if(home){
    const peek=new Image();peek.alt='';peek.className='pet-curious';peek.loading='lazy';
    peek.src='/img/mascot/cat-peek-top-'+['open-book-10','wink-c2','star-d1','face-1'][i%4]+'.webp';
    tile.append(peek)
  }
  const like=tile.querySelector('button');
  like.onclick=()=>{
    fav=fav.includes(id)?fav.filter(x=>x!==id):[...fav,id];
    write('petFav',fav);refresh();
  };
  return tile;
});
let lastArrival='';
function arrival(id){
  if(!id||lastArrival===id||!mailRoot)return;
  lastArrival=id;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const badge=postLink.querySelector('img');
  const animate=()=>{
    if(!postLink.isConnected)return;
    badge.animate([{transform:'translate(-40px,-52px) rotate(-23deg) scale(.5)',opacity:0},
      {transform:'translate(4px,4px) rotate(9deg) scale(1.14)',opacity:1,offset:.7},
      {transform:'none'}],{duration:710,easing:'ease-out'});
  };
  if('IntersectionObserver' in window){
    const obs=new IntersectionObserver(entries=>{
      if(entries.some(x=>x.isIntersecting)){obs.disconnect();animate()}
    });obs.observe(postLink)
  }else animate()
}
function refresh(){
  const stats=progress();
  const received=new Set(mailRoot?deliveries():[]);
  if(mailRoot){
    const newItems=unopened(),count=mailCards.filter(c=>c.section!==4&&received.has(c.id)).length;
    arrival(newItems.at(-1));
    postLink.querySelector('small').textContent=newItems.length?'Новых посылок — '+newItems.length:count?'Подарки из игр · '+count+' из '+gameCount:'Игры с подарками для дома и сада · '+gameCount;
    postLink.href='/kot/?mail'+(newItems.length?'='+newItems.at(-1):'');
    for(const card of cards){
      const stamp=card.querySelector('.game-stamp');if(!stamp)continue;
      const id=stamp.dataset.mail;
      stamp.dataset.status=newItems.includes(id)?'new':received.has(id)?'owned':'task';
      stamp.textContent=(newItems.includes(id)?'📬 ':received.has(id)?'✓ ':'🎁 ')+cardFor(id).name;
    }
  }
  const recent=saved('petRecent');
  const next=gifts.find(([id])=>!stats.unlocked.includes(id));
  document.querySelectorAll('[data-prize]').forEach(el=>{
    el.textContent=next?next[2]+' · '+stats[next[4]]+'/'+next[5]:'Все подарки открыты!';
  });
  document.querySelectorAll('[data-recent]').forEach(el=>{
    const game=games.find(g=>g[0]===recent[0]);
    el.hidden=!game;
    if(game){el.textContent='Продолжить · '+game[1];el.href=url(game[0]);}
  });
  const selected=games.map(([id,,category,min],i)=>{
    const like=cards[i].querySelector('button');
    like.setAttribute('aria-pressed',String(fav.includes(id)));
    like.textContent=fav.includes(id)?'♥':'♡';
    return min<=age && (filter==='Все'||filter===category||filter==='За подарком'&&!!cardFor(id)&&!received.has(id)||filter==='Любимые'&&fav.includes(id)||filter==='Недавние'&&recent.includes(id));
  });
  if(catalog){
    cards.forEach((card,i)=>card.hidden=!selected[i]);
    $('#none').hidden=selected.some(Boolean);
    $('#none').textContent=filter==='За подарком'?'Все подарки для этого возраста собраны!':'Пока пусто. Выбери «Все» или добавь игру сердечком.';
    if(filter==='Недавние') catalog.replaceChildren(...recent.map(id=>cards[games.findIndex(g=>g[0]===id)]),...cards.filter((_,i)=>!recent.includes(games[i][0])));
    else if(filter!=='Недавние' && cards.some((card,i)=>catalog.children[i]!==card))catalog.replaceChildren(...cards);
  }
  if($('#stamps')){
    $('#stamps').replaceChildren();
    for(const [id,icon,label,task,field,goal,path] of gifts){
      const on=stats.unlocked.includes(id),a=document.createElement('a');
      a.href=on?'/kot/?gifts':path;
      a.className=on?'collected':'';
      a.innerHTML='<span>'+icon+'</span><b>'+label+'</b><small>'+(on?'Открыто ✓':task+' · '+stats[field]+'/'+goal)+'</small>';
      $('#stamps').append(a);
    }
  }
  if($('#pet-report')){
    const hard=Object.entries(stats.miss).filter(([l,n])=>/^[А-ЯЁ]$/.test(l)&&Number.isInteger(n)&&n>0).sort((a,b)=>b[1]-a[1]).slice(0,5);
    $('#pet-report').textContent='Букв в коллекции — '+stats.letters+' из 33. Собрано слов — '+stats.words+'. Мозаик — '+stats.puzzles+'. '+(hard.length?'В «Найди букву» чаще ошибались с буквами '+hard.map(([l,n])=>l+' ('+n+')').join(', ')+'.':'Ошибок в «Найди букву» пока не записано.');
  }
  if($('#quest')){
    const n=stats.dates.filter(day=>day>=new Date(Date.now()-6*86400000).toLocaleDateString('sv-SE')).length;
    $('#quest').textContent='За последние 7 дней · '+n+' из 7';
    $('#quest-map').replaceChildren();
    for(let i=0;i<7;i++){
      const a=document.createElement('a');a.textContent=i<n?'⭐':String(i+1);
      a.href=['/treker-bukv/','/trenazher-chteniya/','/igry/','/parovozik-zvukov/','/trenazher-sliyaniya/','/zadanie-na-segodnya/','/tropa/'][i];
      a.title=['Буквы','Чтение','Игра','Звуки','Слоги','Задание дня','Тропа'][i];
      a.setAttribute('aria-label',a.title);$('#quest-map').append(a);
    }
  }
}
if(catalog){
  catalog.replaceChildren(...cards);
  document.body.classList.add('catalog-ready');
  for(const item of previous)item.closest('.mascot-wrap,details').hidden=true;
  for(const item of previous){const wrap=item.closest('.mascot-wrap');if(wrap)wrap.hidden=true;}
  for(const b of document.querySelectorAll('#pet-filters button')){
    b.onclick=()=>{
      filter=b.textContent;
      document.querySelectorAll('#pet-filters button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      refresh();
    };
  }
  $('#pet-age').onchange=e=>{age=Number(e.target.value);refresh();};
  $('#kids').onclick=()=>{
    const active=document.body.classList.toggle('kid-view');
    $('#kids').textContent=active?'Взрослым':'Детский режим';
    $('#kids').setAttribute('aria-pressed',String(active));window.scrollTo(0,0);
  };
}
if(home){
  home.replaceChildren(...['study','bubbles','memory','build-word'].map(id=>{
    const card=cards[games.findIndex(g=>g[0]===id)];
    card.dataset.game=id;
    const picture=card.querySelector('img');
    picture.src='/img/game-menu/'+id+'.webp';
    picture.width=picture.height=1024;
    return card;
  }));
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a)return;
  const game=games.find(g=>a.href===new URL(url(g[0]),location.origin).href);
  if(game)write('petRecent',[game[0],...saved('petRecent').filter(id=>id!==game[0])].slice(0,6));
},true);
window.addEventListener('pageshow',refresh);
window.addEventListener('pet:update',refresh);
window.addEventListener('focus',refresh);
window.addEventListener('storage',refresh);
document.addEventListener('tropa:change',refresh);
document.addEventListener('pet:earn',e=>award(e.detail.kind,e.detail.letter,!!$('[data-reader],[data-adventure]')));
refresh();

// The first slide is ordinary HTML and stays usable if scripts are disabled.
function mountShowcase(banner){
  const first=banner.querySelector('div'),image=banner.querySelector('img');
  const reader=read('bukwosha_reading_v1');
  const lesson=first.querySelector('.pet-second');
  if(reader.round||reader.active)lesson.textContent='Продолжить занятие';
  const sections=[
    ['ПРИКЛЮЧЕНИЯ','Помоги','Пуше','Найди букву в лесу, почини мост и проведи зайчонка домой.','На карту','/priklyucheniya/','Ещё прогулки','/kot/?adventure=map','adventure/pusha','mint'],
    ['СКАЗКИ','Читаем','вместе','Выбери сказку на вечер или открой книгу с закладки.','К книгам','/skazki/','По слогам','/skazki/po-slogam/','mascot/cat-peek-top-open-book-10','lavender'],
    ['РАСКРАСКИ','Оживи','бабочку','Раскрась крылышки и посмотри, как бабочка летает в саду.','Раскрасить','/raskraski/bukva-b/','Все буквы','/raskraski/','mascot/cat-peek-top-paint-21','rose'],
    ['МИР БУКВОШИ','В гости','к котёнку','Загляни в комнату за подарками или лови бабочек в саду.','К коту','/kot/','В сад','/kot/?garden','tropa/tropa-prop-house','mint'],
    ['ДЛЯ ПЕЧАТИ','Собери','тетрадь','Выбери прописи, лабиринты и раскраски для занятий дома.','Выбрать','/pechat/katalog/','Все листы','/pechat/','tropa/tropa-cat-labyrinth','sky'],
    ['ПОЧТА КОТЁНКА','Письмо','на сегодня','Выполни задание и посади в саду семечко.','Открыть','/zadanie-na-segodnya/','Моя тропа','/tropa/','tropa/tropa-gift-open','lemon']
  ];
  banner.classList.add('rotator');
  banner.setAttribute('aria-roledescription','карусель');
  banner.setAttribute('aria-label','Разделы Буквоши');
  const controls=document.createElement('nav');controls.className='rotator-nav';
  controls.setAttribute('aria-label','Управление слайдами');
  function control(label,icon,action){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
    b.title=label;b.textContent=icon;b.onclick=action;controls.append(b);return b;
  }
  const slides=[],dots=[];
  function append(text,pic,theme,title){
    const frame=document.createElement('section');
    frame.className='rotator-slide';frame.dataset.tone=theme;
    frame.setAttribute('aria-label',title);
    const art=document.createElement('a');
    art.className='rotator-art';art.href=text.querySelector('a').href;
    art.tabIndex=-1;art.setAttribute('aria-hidden','true');pic.draggable=false;
    art.append(pic);frame.append(text,art);banner.append(frame);slides.push(frame);
  }
  append(first,image,'peach','Игры');
  for(const [label,line1,line2,description,cta,url,secondary,more,src,theme] of sections){
    const text=first.cloneNode(true),heading=document.createElement('h2');
    text.querySelector('b').textContent=label;
    heading.append(line1,document.createElement('br'),line2);text.querySelector('h1').replaceWith(heading);
    text.querySelector('p').textContent=description;
    const [main,alt]=text.querySelectorAll('a');main.href=url;main.textContent=cta;alt.href=more;alt.textContent=secondary;
    main.removeAttribute('data-game-link');
    const pic=new Image();pic.alt='';pic.decoding='async';pic.src='/img/'+src+'.webp';
    append(text,pic,theme,label);
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let current=0,timer=0,paused=reduce.matches,hover=false,inView=true,start=null;
  function schedule(){
    clearTimeout(timer);
    if(!paused&&!hover&&inView&&!document.hidden&&!banner.querySelector('.rotator-slide:focus-within')){
      timer=setTimeout(()=>show(current+1),6500);
    }
  }
  function show(i){
    const old=current;current=(i+slides.length)%slides.length;
    slides.forEach((s,j)=>{
      s.inert=j!==current;
      s.setAttribute('aria-hidden',String(j!==current));
      dots[j].setAttribute('aria-current',String(j===current));
    });
    if(!reduce.matches&&old!==current){
      slides[current].animate([{opacity:.5,transform:'translateX('+(i<old?-16:16)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:380,easing:'ease-out'});
    }
    schedule();
  }
  function sync(){
    const label=paused?'Запустить слайдер':'Остановить слайдер';
    play.title=label;play.setAttribute('aria-label',label);play.textContent=paused?'▶':'Ⅱ';
    banner.classList.toggle('is-paused',paused);schedule();
  }
  function manual(i){paused=true;sync();show(i)}
  const play=control('Остановить слайдер','Ⅱ',()=>{paused=!paused;hover=false;sync()});
  control('Предыдущий слайд','‹',()=>manual(current-1));
  slides.forEach((s,i)=>{
    const dot=control(s.getAttribute('aria-label'),'',()=>manual(i));dot.className='rotator-dot';dots.push(dot);
  });
  control('Следующий слайд','›',()=>manual(current+1));
  banner.append(controls);show(0);sync();
  banner.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});
  banner.addEventListener('pointerleave',()=>{hover=false;schedule()});
  banner.addEventListener('focusin',schedule);
  banner.addEventListener('focusout',()=>queueMicrotask(schedule));
  document.addEventListener('visibilitychange',schedule);
  reduce.addEventListener('change',()=>{paused=reduce.matches;sync()});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule()}).observe(banner);
  banner.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();manual(current+(e.key==='ArrowRight'?1:-1));dots[current].focus({preventScroll:true});
    }
  });
  banner.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;clearTimeout(timer)},{passive:true});
  banner.addEventListener('touchend',e=>{
    if(start){
      const end=e.changedTouches[0],x=end.clientX-start.clientX,y=end.clientY-start.clientY;
      if(Math.abs(x)>46&&Math.abs(x)>1.4*Math.abs(y)){if(e.cancelable)e.preventDefault();manual(current+(x<0?1:-1))}
    }
    start=null;schedule();
  },{passive:false});
  banner.addEventListener('touchcancel',()=>{start=null;schedule()});
}
if(home&&$('.pet-hero'))mountShowcase($('.pet-hero'));

