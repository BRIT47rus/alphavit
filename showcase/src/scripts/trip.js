// Достижения, ежедневный маршрут и интерактивная комната витрины.
(()=>{
  const $=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const J=window.BukwoshaJourney;
  const reduce={get matches(){return J.still();}};
  const get=(key,fallback='')=>J.get('bukwosha:'+key)??fallback;
  const set=(key,v)=>J.put('bukwosha:'+key,v);
  const owned=id=>get('logogames:sticker:'+id)==='1';
  const base='/img/logogames/trip/';
  const room='/poleznoe/komnata-bukvoshi/';
  const map='/poleznoe/karta-priklyucheniy/';
  const names=['Буквы','Зверята','Динозавры','Домики','Ракеты','Кристаллы'];
  const collection=J.miniatures.map(({k,i})=>[k,i]);
  const counts=names.map((_,k)=>collection.filter(c=>c[0]===k).length);
  const src=c=>J.miniatures[collection.indexOf(c)].src;
  const label=([k,i])=>names[k]+' · '+(k===0?'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'[i]:i+1);
  const today=()=>new Date().toDateString();
  function burst(el){
    if(reduce.matches)return;
    for(let i=0;i<12;i++){
      const p=new Image();
      p.src='/img/logogames/play/'+(i%3?'star':'coin')+'.webp';
      p.alt='';p.className='xp-spark';
      el.append(p);
      const t=Math.PI*i/6;
      p.animate([{transform:'scale(.3)'},{transform:`translate(${Math.cos(t)*98}px,${Math.sin(t)*85}px) rotateY(330deg)`,opacity:1,offset:.76},{opacity:0,transform:`translate(${Math.cos(t)*122}px,${Math.sin(t)*112}px) rotateY(460deg)`}],{duration:900,fill:'forwards'}).onfinish=()=>p.remove();
    }
  }
  function award(id,host,newSticker=false){
    if(!host || host.querySelector('.xp-gift'))return;
    const {rounds,count:n}=J.progress(newSticker?id:undefined);
    set('logogames:sticker:'+id,'1');
    set('trip:day:'+id,today());
    const saved=set('trip:total',Math.min(rounds+1,collection.length));
    J.passport();
    if(id!=='dz'){J.credit();J.effect('star');}
    const gift=document.createElement('div');
    gift.className='xp-gift';
    gift.innerHTML=`<div>${saved && n<collection.length?`<img src="${src(collection[n])}" alt=""><b>Новая фигурка! ${label(collection[n])}</b>`:'<b>Остров пройден!</b>'}</div>
      <a href="${map}">На карту</a> <a href="${room}#collection">К коллекции</a>
      ${id!=='dz' && get('trip:mission')===today()?'<a href="/dz/#mission">Миссия дня</a>':''}`;
    host.append(gift);burst(gift.firstElementChild);
    if(n<collection.length&&saved){
      const chest=document.createElement('button');
      chest.type='button';chest.className='jq-chest';
      chest.innerHTML='<img alt="" src="/img/logogames/play/treasure.webp"> Открыть сундук';
      window.Workshop.chest(chest,()=>{
        if(!chest.isConnected)return;
        burst(gift.firstElementChild);
        window.Workshop.fly(gift.querySelector('div>img'),gift.querySelector('a[href*="collection"]'));
        chest.replaceWith(document.createElement('a'));
        gift.lastElementChild.href=room+'#collection';
        gift.lastElementChild.textContent='Поставить фигурку';
        set('trip:toy',n);set('trip:shelf',collection[n][0]);
        gift.lastElementChild.focus({preventScroll:true});
      });
      gift.append(chest);
    }
  }
  document.addEventListener('trip-win',e=>award(e.detail.id,e.target,e.detail.newSticker));
  const daily=$('[data-route-links]');
  if(daily){
    const paths=JSON.parse(daily.dataset.routeLinks);
    const titles={letters:'Замок букв',voice:'Железная дорога',key:'Банк',syllables:'Рыбалка',magic:'Лаборатория',circles:'Сад',houses:'Почта',first:'Сыщики',soft:'Льдинки',mosaic:'Кубики'};
    const update=()=>{
      const d=new Date();
      const start=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
      const ids=[0,3,7].map(i=>Object.keys(titles)[(start+i)%10]);
      const done=k=>get('trip:day:'+k)===today();
      if(daily.querySelector('.xp-gift')&&done('dz'))return;
      daily.innerHTML=`<div class="ws-daily">${ids.map((k,i)=>`<span class="${done(k)?'ws-done':''}">${window.Workshop.port(k)}<b>${done(k)?'★':i+1}</b></span>`).join('')}</div><nav class="ap-links">${ids.map(k=>`<a href="${paths[k]}#mission">${done(k)?'★ ':''}${titles[k]}</a>`).join('')}</nav>`;
      if(ids.every(done)){
        if(!done('dz')){
          award('dz',daily);
          window.Workshop.completed('dz');
          const gift=daily.querySelector('.xp-gift');
          if(gift)gift.insertAdjacentHTML('beforeend','<a href="/pechat/puteshestvie-bukvoshi/#sheet-diploma-dz">Диплом дня</a>');
        }
        else daily.insertAdjacentHTML('beforeend',`<a href="${room}">Все три игры пройдены! К наградам →</a>`);
      }
    };
    daily.addEventListener('click',()=>set('trip:mission',today()));
    update();window.addEventListener('pageshow',update);window.addEventListener('storage',update);
  }
  const sea=$('.xp-sea');
  if(sea){
    const ports=all('[data-port]');
    const cat=new Image();cat.className='xp-traveller';cat.alt='';cat.src='/img/adventure/idle00.webp';
    sea.append(cat);
    function move(port){
      cat.style.left=port.offsetLeft+port.offsetWidth*.17+'px';
      cat.style.top=port.offsetTop+port.offsetHeight*.3+'px';
    }
    const refresh=()=>{
      let total=0;
      ports.forEach(port=>{
        const ok=owned(port.dataset.port);
        port.classList.toggle('xp-earned',ok);
        total+=Number(ok);
      });
      $('[data-trip-count]').textContent=total+' из 11 островов';
      const next=ports.find(p=>!owned(p.dataset.port))||$('.xp-home');
      move(next);
      if(total===11){
        const end=$('[data-finale]');
        end.innerHTML='<img width="105" height="105" src="/img/logogames/play/medal.webp" alt=""><p>Все острова открыты! Буквоша нашёл сокровище.</p><a class="btn" href="/pechat/puteshestvie-bukvoshi/#sheet-award">Мой диплом</a>';
        burst(end);
      }
    };
    for(const port of ports){
      port.addEventListener('focus',()=>move(port));
      port.addEventListener('pointerenter',()=>move(port));
      port.addEventListener('click',e=>{
        if(reduce.matches||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;
        e.preventDefault();move(port);
        setTimeout(()=>location.assign(port.href),360);
      });
    }
    if(!reduce.matches)sea.addEventListener('pointermove',e=>{
      const r=sea.getBoundingClientRect();
      sea.style.backgroundPosition=`${(e.clientX-r.left)/r.width*14}px ${(e.clientY-r.top)/r.height*10}px,center`;
    });
    refresh();for(const ev of ['pageshow','storage','resize'])window.addEventListener(ev,refresh);
  }
  function reveal(){
    if(!location.hash.startsWith('#sheet-'))return;
    const target=document.getElementById(location.hash.slice(1));
    if(target?.matches('details'))target.open=true;
  }
  reveal();window.addEventListener('hashchange',reveal);
  const name=$('[data-diploma-name]');
  if(name)name.addEventListener('input',()=>{for(const r of all('[data-recipient]'))r.textContent=name.value.trim()||'__________________';});
  for(const field of all('[data-winner]'))field.oninput=()=>{
    field.closest('details').querySelector('[data-child]').textContent=field.value.trim()||'__________________';
  };

  const life=$('.xp-life');
  if(!life)return;
  const scene=$('.ap-corner');
  const pet=scene.querySelector('[data-wardrobe-cat], [src$="/kitten.webp"]');
  const pose=sleep=>base+(sleep?'wardrobe-asleep':'wardrobe-awake')+'.webp';
  if(!pet.hasAttribute('data-wardrobe-cat'))pet.src=pose(false);
  const meow=new Audio();
  const hush=()=>meow.pause();
  window.addEventListener('pagehide',hush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();});
  pet.classList.add('xp-pet');
  const actions=[
    ['pet','Погладить',50,42],['sky','Погода',66,27],['key','Ночник',82,58],['voice','Покормить рыбок',67,45],
    ['magic','Полить',22,51],['soft','Мяч',55,70],['letters','Книжка',43,30],['mosaic','Башня',45,77],
    ['circles','Обнять мишку',42,61],['first','Листать',29,66],['houses','Цветок',25,34],
    ['syllables','Отдохнуть',67,66],['dz','Узор',35,59]
  ];
  const clothes=['Очки','Корона','Шляпа','Шарф','Бабочка','Цветок'];
  // Высота глаз, ушей и шеи в двух позах V5 совпадает. Смещения в пикселях
  // исходной комнаты 960×824. Центр поворота остаётся у лап при засыпании.
  const lift=[78,80,88,68,69,70];
  scene.insertAdjacentHTML('beforeend',`<img class="xp-wear" alt="" hidden><img class="xp-toy" alt="" hidden>
    <div class="xp-sky"></div><div class="xp-props"></div>
    ${actions.map(([k,title,x,y])=>`<button class="xp-spot" data-act="${k}" aria-label="${title}" style="left:${x}%;top:${y}%"></button>`).join('')}`);
  life.innerHTML=`<p role="status">Нажми на котёнка, окно или подарок в комнате.</p>
    <div class="xp-buttons">${actions.map(([k,title])=>`<button data-act="${k}">${title}</button>`).join('')}</div>
    <div class="xp-book" hidden></div>
    <h3>Гардероб</h3><div class="xp-buttons">${clothes.map((n,i)=>`<button data-wear="${i}">${n}</button>`).join('')}</div>
    <h3 id="collection">Мои фигурки</h3><p>За каждый пройденный раунд открывается фигурка. Нажми на неё, чтобы поставить рядом с Буквошей.</p>
    <div class="xp-buttons" data-albums></div><div class="xp-lineup"></div>`;
  scene.insertAdjacentHTML('beforeend','<img class="jq-lamp" src="/img/logogames/play/star.webp" alt="Ночник Пуши" hidden>');
  life.querySelector('.xp-buttons').insertAdjacentHTML('afterbegin','<button id="nightlight" hidden>⭐ Ночник Пуши</button>');
  $('#nightlight').onclick=()=>{
    set('trip:glow',get('trip:glow')==='off'?'on':'off');
    decorate();J.effect('magic');
  };
  const wear=$('.xp-wear'), toy=$('.xp-toy'), props=$('.xp-props');
  function decorate(){
    const {lamp,count:n}=J.progress();
    const light=$('#nightlight');
    light.hidden=!lamp;
    light.setAttribute('aria-pressed',String(get('trip:glow')!=='off'));
    $('.jq-lamp').hidden=!lamp||get('trip:glow')==='off';
    for(const b of all('[data-act]')){
      const layer=scene.querySelector('[data-furniture="'+b.dataset.act+'"]');
      b.hidden=!!layer?.hidden;
    }
    for(const b of all('[data-wear]')){
      b.disabled=Number(b.dataset.wear)>n;
      b.setAttribute('aria-pressed',String(b.dataset.wear===get('trip:wear')));
      b.textContent=clothes[b.dataset.wear]+(b.disabled?' · '+b.dataset.wear+' ★':'');
    }
    const w=get('trip:wear');
    wear.hidden=!clothes[w]||Number(w)>n;
    if(!wear.hidden){
      const shift=lift[w]*100/824;
      wear.style.top=-shift+'%';
      wear.style.transformOrigin='50% '+(59+shift)+'%';
      wear.src=base+'wear-'+w+'.webp';
    }
    const chosen=get('trip:toy');
    toy.hidden=!chosen||!collection[chosen]||Number(chosen)>=n;
    if(!toy.hidden)toy.src=src(collection[chosen]);
    const k=Number(get('trip:shelf',collection[chosen]?.[0]??0));
    $('[data-albums]').innerHTML=names.map((title,i)=>`<button data-shelf="${i}" aria-pressed="${k===i}">${title} · ${collection.slice(0,n).filter(c=>c[0]===i).length}/${counts[i]}</button>`).join('');
    $('.xp-lineup').innerHTML=collection.map((c,i)=>c[0]!==k?'':i<n?`<button data-mini="${i}" aria-label="${label(c)}" aria-pressed="${chosen===String(i)}"><img src="${src(c)}" alt=""></button>`:'<span aria-label="Пока закрыто">☆</span>').join('');
    props.replaceChildren();
    const plant=scene.querySelector('[data-furniture=magic]');
    plant.style.transformOrigin='22% 60%';
    plant.style.transform='scale('+(1+Number(get('trip:growth'))*.06)+')';
    scene.classList.toggle('xp-night',get('trip:night')==='1' && !scene.querySelector('[data-furniture=key]').hidden);
  }
  let weather=0,book=0;
  const pages=['Котёнок нашёл у окна семечко. Что из него вырастет?','Буквоша поливал землю. Однажды показался маленький росток.','На подоконнике расцвёл цветок. К кому прилетела бабочка?'];
  const status=$('.xp-life p');
  function act(k){
    const layer=scene.querySelector('[data-furniture="'+k+'"]');
    props.replaceChildren();
    status.textContent=actions.find(a=>a[0]===k)[1];
    function pop(txt,x,y){
      props.insertAdjacentHTML('beforeend',`<span style="left:${x}%;top:${y}%">${txt}</span>`);
    }
    if(k==='sky'){
      weather=(weather+1)%4;
      $('.xp-sky').textContent=['','🌦️','🌨️','🌈'][weather];
      status.textContent=['Солнечно','Дождик','Снежинки','Радуга'][weather];
    }else if(k==='key'){
      set('trip:night',scene.classList.toggle('xp-night')?'1':'0');
      status.textContent=scene.classList.contains('xp-night')?'Ночник горит':'Доброе утро!';
    }else if(k==='pet'||k==='syllables'){
      const sleep=scene.classList.toggle('xp-sleep');
      pet.src=pose(sleep);
      if(!sleep && !document.hidden && !J.muted()){
        meow.src='/audio/actions/myau.mp3';
        J.track(meow,null);meow.play().catch(()=>{});
      }
      status.textContent=sleep?'Тише, Буквоша спит…':'Мур-мур! Буквоша проснулся.';
      pop(sleep?'💤':'💕',60,28);
    }else if(k==='letters'||k==='first'){
      const panel=$('.xp-book');panel.hidden=false;
      panel.innerHTML=`<b>Семечко · ${book+1}/3</b><p>${pages[book]}</p><button data-act="letters">Дальше →</button> <button data-close>Закрыть</button>`;
      book=(book+1)%pages.length;
    }else if(k==='voice'){
      pop('🫧',63,37);pop('🐠',66,43);props.lastElementChild.className='xp-swim';status.textContent='Рыбки плывут на обед!';
    }else if(k==='magic'){
      const n=(Number(get('trip:growth'))%3)+1;
      set('trip:growth',n);layer.style.transformOrigin='22% 60%';layer.style.transform='scale('+(1+n*.06)+')';
      pop(['','💧','🌱','🌸'][n],21,35);status.textContent=['','Капелька воды','Новый листочек','Растение зацвело!'][n];
    }else if(k==='mosaic'){
      const n=Number(get('trip:blocks'))%4+1;
      set('trip:blocks',n);
      for(let i=0;i<n;i++)pop('🧊',47,70-i*5);
      status.textContent='Кубиков в башне · '+n;
    }else if(k==='soft'&&!reduce.matches){
      layer.animate([{transform:'none'},{transform:'translateY(-18%)',offset:.35},{transform:'none',offset:.6},{transform:'translateY(-7%)',offset:.78},{transform:'none'}],{duration:1040});
    }else if(k==='circles')pop('💗',43,49);
    else if(k==='soft')pop('⚽',55,61);
    else layer.style.filter='hue-rotate('+(Number(layer.dataset.hue=(Number(layer.dataset.hue)||0)+65))+'deg)';
  }
  $('.ap-room').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-trip-rule')){hush();return;}
    const d=b.dataset;
    if(d.act){act(d.act);return;}
    if('close' in d){$('.xp-book').hidden=true;return;}
    for(const key of ['wear','mini','shelf'])if(key in d){
      const field=key==='mini'?'trip:toy':'trip:'+key;
      set(field,get(field)===d[key]&&key!=='shelf'?'':d[key]);
    }
    decorate();
  });
  decorate();window.addEventListener('pageshow',decorate);window.addEventListener('storage',decorate);
})();
