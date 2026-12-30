import {read, write, suffix, currentProfile, profile} from './book.js';
import {readingPet} from './reader-pet.js';
import {prizes,shelfPrizes} from './career-prizes.js';

const albumKey='bukwosha_album_v1', oldKey='bukwosha_theatre_v1';
const careerKey='bukwosha_director_v1', shelfKey='cinemaPrizes';
const scenes=['forest','sea','night','winter'];
const actors=['cat','bunny','owl','fox','panda','bear'];
const titles=['Дом для звезды','Воздушный шарик','Письмо с картинкой','Секретный подарок'];
const pair=f=>scenes.includes(f?.scene)&&Array.isArray(f.actors)&&
  f.actors.length===2&&f.actors[0]!==f.actors[1]&&f.actors.every(a=>actors.includes(a));
const shortList=a=>Array.isArray(a)?a.slice(0,4):[];

// Read only the small storyboard, not voices, credits or private family titles.
// Once the new album exists, an empty movie shelf must stay empty.
export function listing(album, legacy){
  const reels=album==null?shortList(legacy).map(scene=>({scenes:[scene]})):shortList(album.movies);
  const movies=[],books=[];
  for(const [index,movie] of reels.entries()){
    const shots=movie?.scenes;
    if(!Array.isArray(shots)||!shots.length||shots.length>6||!shots.every(pair))continue;
    const item={index,scene:shots[0].scene,length:shots.length};
    if(movie.brand?.title)item.intro=true;
    movies.push(item);
  }
  for(const [index,book] of shortList(album?.books).entries()){
    const pages=book?.pages;
    if(!Array.isArray(pages)||!pages.length||pages.length>6||
      !pages.every(p=>pair(p)&&Number.isInteger(p.phrase)&&p.phrase>=0&&p.phrase<12))continue;
    const theme=Math.floor(pages[0].phrase/3);
    const title=pages.every(p=>Math.floor(p.phrase/3)===theme)?titles[theme]:'Наши приключения';
    books.push({index,scene:pages[0].scene,length:pages.length,title});
  }
  const first=reels[movies[0]?.index]?.scenes[0];
  const ticket=first?[movies.length,movies[0].length,first.scene,...first.actors,
    ['stars','hearts','bubbles'].indexOf(first.effect),
    ...(first.style==='stage'?['stage']:[]),...(first.friend==='spark'?['spark']:[])].join('-'):'';
  return {count:movies.length,scene:first?.scene||'night',ticket,movies,books};
}

function poster(canvas,scene){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const dark=scene==='night', winter=scene==='winter', sea=scene==='sea';
  const sky=ctx.createLinearGradient(0,0,0,180);
  sky.addColorStop(0,dark?'#352773':winter?'#647ed8':sea?'#ef8080':'#238ab7');
  sky.addColorStop(1,dark?'#8278d8':winter?'#d7f0ff':sea?'#ffd890':'#b0f3ff');
  ctx.fillStyle=sky;ctx.fillRect(0,0,320,180);
  function circle(x,y,r,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  circle(250,48,27,'#fff4a8');
  if(dark)circle(261,36,22,'#4e408f');
  for(const [x,y] of [[37,40],[70,72],[143,26],[203,52],[290,65],[79,21],[280,19],[15,85]]){
    if(dark||winter)circle(x,y,4,'#fff9d6');
  }
  if(!dark){
    for(const [x,y,r] of [[50,53,18],[71,46,22],[92,57,14]])circle(x,y,r,'#fff6eb');
  }
  for(const [x,y,r,c] of [[70,268,172,winter?'#fff':sea?'#53c7fd':dark?'#4c468a':'#64c986'],
      [287,298,191,winter?'#c2e6ff':sea?'#2d8bd9':dark?'#342f68':'#3eae6b']])circle(x,y,r,c);
  circle(160,93,64,'#211d6888');
  circle(160,89,61,'#fff9e8');
  ctx.fillStyle='#be3b61';ctx.beginPath();ctx.moveTo(143,52);ctx.lineTo(198,89);ctx.lineTo(143,126);ctx.fill();
}

// A 320 × 200 texture per work doubles as its accessible shelf preview. Nothing
// is persisted. The optional module is the same local renderer used for export.
async function covers(list,album,legacy,display,current){
  if(!list.movies.length&&!list.books.length){display(list);return}
  const items=[...list.movies,...list.books];
  for(const item of items){
    item.cover=document.createElement('canvas');
    item.cover.width=320;item.cover.height=180;
    poster(item.cover,item.scene);
  }
  display(list);
  let renderer;
  try {renderer=await import('/js/theatre-render.js')} catch {return}
  if(!renderer.validScene||!current())return;
  const render=(item,shot)=>{
    if(!renderer.validScene(shot)||!item.cover.getContext('2d'))return;
    item.cover.height=200;
    renderer.paint(item.cover,ctx=>renderer.frame(ctx,shot,0));
  };
  for(const item of list.movies){
    render(item,album?.movies[item.index].scenes[0]??legacy[item.index]);
  }
  for(const item of list.books){
    const {scene,actors,phrase}=album.books[item.index].pages[0];
    render(item,{scene,actors,phrase,idea:0,effect:'stars',paths:[[[198,404],[380,404]],[[762,404],[600,404]]]});
  }
  display(list);
}

export function homeCinema({screen,ready,openRoom,closeRoom,invite,muted,display}){
  const dialog=document.getElementById('homeCinema');
  const box=dialog.querySelector('.tv-set');
  const title=dialog.querySelector('h2'), caption=dialog.querySelector('p');
  let list,watcher,playing=-1,finished=false;
  function updateButton(b){
    b.textContent=list.count?'📺 Мои мультики · '+list.count:'📺 Домашний кинотеатр';
  }
  function refresh(prizesOnly=false){
    if(currentProfile()!==profile)return;
    if(prizesOnly){
      // Other tabs can edit the studio name or drawing library without
      // promoting the director. Leave the live poster and shelf untouched.
      const next=shelfPrizes(list,read(careerKey),read(shelfKey));
      if(next.level===list.level&&next.onDisplay.join()===list.onDisplay.join())return;
      Object.assign(list,next);
      display?.(list);
      const shelf=document.querySelector('#album .premiere-shelf');
      if(shelf)fillShelf(shelf);
      return;
    }
    const album=read(albumKey,null);
    const legacy=album==null?read(oldKey,[]):null;
    const updated=listing(album,legacy);
    Object.assign(updated,shelfPrizes(updated,read(careerKey),read(shelfKey)));
    if(!list||list.scene!==updated.scene){
      poster(screen.image,updated.scene);
      screen.needsUpdate=true;
    }
    list=updated;
    if(display)void covers(updated,album,legacy,display,()=>list===updated&&currentProfile()===profile);
    for(const b of document.querySelectorAll('#album .tv-ticket'))updateButton(b);
    const shelf=document.querySelector('#album .premiere-shelf');
    if(shelf)fillShelf(shelf);
  }
  refresh();
  function close(){
    if(dialog.open)return;
    box.replaceChildren();
    watcher?.remove();watcher=null;
    closeRoom(finished);
    playing=-1;finished=false;
  }
  dialog.addEventListener('close',close);
  window.addEventListener('message',e=>{
    const frame=box.querySelector('iframe');
    if(!dialog.open||!frame||e.source!==frame.contentWindow||e.origin!==window.location.origin||currentProfile()!==profile)return;
    const msg=e.data;
    if(msg?.type!=='bukwosha-cinema'||!Number.isInteger(msg.index)||msg.index<0||msg.index>7)return;
    if(msg.event==='play'){
      playing=msg.index;watcher?.react('think');
      caption.textContent='Тс-с… Смотрим вместе!';
    }else if(msg.index===playing&&msg.event==='end'){
      playing=-1;finished=true;watcher?.react('cuddle');
      caption.textContent='Браво! Мур-р, ещё раз?';
    }else if(msg.event==='stop'&&playing!==-1){
      playing=-1;watcher?.react('wave');
      caption.textContent='Посмотрим ещё?';
    }
  });
  // The room handles pointerup. Suppress the following synthetic touch click
  // before it can activate the poster or player underneath the same finger.
  document.getElementById('scene-canvas')?.addEventListener('touchend',e=>{
    if(dialog.open&&e.cancelable)e.preventDefault();
  },{passive:false});
  window.addEventListener('pagehide',()=>{
    if(dialog.open){box.replaceChildren();dialog.close()}
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  window.addEventListener('storage',e=>{
    if([careerKey+suffix,shelfKey+suffix].includes(e.key)){refresh(true);return}
    if(![null,albumKey+suffix,oldKey+suffix].includes(e.key))return;
    if(dialog.open)dialog.close();
    refresh();
  });
  function premiere(){
    if(!list.ticket||read('cinemaInvite','')===list.ticket||currentProfile()!==profile)return false;
    write('cinemaInvite',list.ticket);
    invite();
    return true;
  }
  function show(index){
    if(!ready()||dialog.open||currentProfile()!==profile)return;
    box.replaceChildren();
    title.textContent=list.count?'Домашняя премьера':'Домашний кинотеатр';
    caption.textContent=list.count?'Мур! Посмотрим твой мультик вместе?':'Сохрани мультик в театре и возвращайся на премьеру!';
    dialog.querySelector('footer a').hidden=!list.count;
    if(list.count){
      if(typeof matchMedia==='function'){
        watcher=readingPet('wave');
        dialog.querySelector('header').prepend(watcher);
      }
      const frame=document.createElement('iframe');
      frame.title='Мои мультики';
      frame.className='ym-hide-content';
      frame.setAttribute('allow','microphone \'none\'; camera \'none\'');
      frame.referrerPolicy='no-referrer';
      const selected=list.movies.some(movie=>movie.index===index);
      frame.src='/teatr/?cinema=1&embed=1'+(muted()?'&muted=1':'')+(selected?'&shelf='+index:'');
      frame.addEventListener('load',()=>{
        // Escape still returns to the room after tapping the embedded controls.
        try {
          frame.contentDocument?.addEventListener('keydown',e=>{
            if(e.key==='Escape'&&!e.defaultPrevented)dialog.close();
          });
        } catch { /* The outer close button is always available. */ }
      });
      box.append(frame);
      write('cinemaInvite',list.ticket);
    }else{
      const cover=document.createElement('a');
      cover.href='/teatr/';
      const kitten=document.createElement('img');
      kitten.src='./assets/reader/frame00.webp';kitten.alt='';
      const label=document.createElement('span');
      label.textContent='▶  Снять мультик';
      cover.append(kitten,label);
      box.append(cover);
    }
    dialog.showModal();
    openRoom();
    dialog.scrollTop=0;
  }
  function button(parent,menu){
    const b=document.createElement('button');
    b.type='button'; b.className='tv-ticket'; b.setAttribute('aria-haspopup','dialog');
    updateButton(b);
    b.onclick=()=>{menu.close();show()};
    parent.append(b);
  }
  function readBook(index){
    if(currentProfile()===profile&&list.books.some(book=>book.index===index)){
      window.location.assign('/pervaya-kniga/?shelf='+index);
    }
  }
  function fillShelf(section){
    section.replaceChildren();
    section.hidden=!list.earned.length;
    if(section.hidden)return;
    if(list.movies.length||list.books.length){
      const heading=document.createElement('h3');
      heading.textContent='Мои премьеры';
      section.append(heading);
    }
    for(const [items,books] of [[list.movies,false],[list.books,true]]){
      if(!items.length)continue;
      const row=document.createElement('div');
      row.className=books?'personal-books':'personal-movies';
      for(const item of items){
        const b=document.createElement('button');
        b.type='button';
        const label=document.createElement('span');
        const seconds=Math.round(item.length*6+(item.intro?2.4:0));
        label.textContent=books?item.title:'▶ Мультик '+(item.index+1)+' · '+seconds+' с';
        if(books)b.setAttribute('aria-label','Читать «'+item.title+'», книга '+(item.index+1));
        else b.setAttribute('aria-haspopup','dialog');
        if(item.cover){item.cover.setAttribute('aria-hidden','true');b.append(item.cover)}
        b.append(label);
        b.onclick=()=>{
          if(books)readBook(item.index);
          else{section.closest('dialog').close();show(item.index)}
        };
        row.append(b);
      }
      section.append(row);
    }
    const title=document.createElement('h3');
    title.textContent='Награды в гостиной';
    const hint=document.createElement('p');
    hint.textContent=list.earned.length>3?'Выбери до трёх наград. Четвёртая заменит первую.':
      list.earned.length>1?'Выбери, что поставить на полку.':'На полке уже стоит твоя первая награда!';
    const row=document.createElement('div');
    row.className='career-prizes';
    const sync=()=>{
      for(const b of row.children){
        const index=list.onDisplay.indexOf(b.value);
        b.setAttribute('aria-pressed',String(index!==-1));
        if(index!==-1)b.dataset.place=String(index+1);
        else delete b.dataset.place;
        b.disabled=index!==-1&&list.onDisplay.length===1;
      }
    };
    for(const [id,icon,label] of prizes){
      if(!list.earned.includes(id))continue;
      const b=document.createElement('button');
      b.type='button';b.value=id;
      const symbol=document.createElement('span');
      symbol.setAttribute('aria-hidden','true');
      symbol.textContent=icon;
      b.append(symbol,label);
      b.onclick=()=>{
        if(currentProfile()!==profile)return;
        const selected=list.onDisplay;
        list.onDisplay=selected.includes(id)?selected.filter(item=>item!==id):[...selected,id].slice(-3);
        write(shelfKey,{level:list.level,items:list.onDisplay});
        sync();
        display?.(list);
      };
      row.append(b);
    }
    sync();
    const link=document.createElement('a');
    link.href='/teatr/#career';
    link.textContent='Моя карьера в киностудии →';
    section.append(title,hint,row,link);
  }
  function shelf(parent){
    const section=document.createElement('section');
    section.className='premiere-shelf ym-hide-content';
    parent.append(section);
    fillShelf(section);
  }
  return {show,button,premiere,shelf,readBook};
}
