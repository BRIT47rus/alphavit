import {read, write, suffix, currentProfile, profile} from './book.js';

const albumKey='bukwosha_album_v1', oldKey='bukwosha_theatre_v1';
const scenes=['forest','sea','night','winter'];
const actors=['cat','bunny','owl','fox','panda','bear'];

// Read only the small storyboard, not voices, credits or private family titles.
// Once the new album exists, an empty movie shelf must stay empty.
export function listing(album, legacy){
  const movies=Array.isArray(album?.movies)?album.movies:
    album==null&&Array.isArray(legacy)?legacy.slice(0,4).map(scene=>({scenes:[scene]})):[];
  const usable=movies.slice(0,4).filter(movie=>{
    if(!Array.isArray(movie?.scenes)||movie.scenes.length<1||movie.scenes.length>4)return false;
    return movie.scenes.every(f=>scenes.includes(f?.scene)&&Array.isArray(f.actors)&&
      f.actors.length===2&&f.actors[0]!==f.actors[1]&&f.actors.every(a=>actors.includes(a)));
  });
  const first=usable[0]?.scenes[0];
  const ticket=first?[usable.length,usable[0].scenes.length,first.scene,...first.actors,
    ['stars','hearts','bubbles'].indexOf(first.effect)].join('-'):'';
  return {count:usable.length,scene:first?.scene||'night',ticket};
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

export function homeCinema({screen,ready,openRoom,closeRoom,invite,muted}){
  const dialog=document.getElementById('homeCinema');
  const box=dialog.querySelector('.tv-set');
  const title=dialog.querySelector('h2'), caption=dialog.querySelector('p');
  let list;
  function updateButton(b){
    b.textContent=list.count?'📺 Мои мультики · '+list.count:'📺 Домашний кинотеатр';
  }
  function refresh(){
    if(currentProfile()!==profile)return;
    const album=read(albumKey,null);
    const updated=listing(album,album==null?read(oldKey,[]):null);
    if(!list||list.scene!==updated.scene){
      poster(screen.image,updated.scene);
      screen.needsUpdate=true;
    }
    list=updated;
    for(const b of document.querySelectorAll('#album .tv-ticket'))updateButton(b);
  }
  refresh();
  function close(){
    if(dialog.open)return;
    box.replaceChildren();
    closeRoom();
  }
  dialog.addEventListener('close',close);
  // The room handles pointerup. Suppress the following synthetic touch click
  // before it can activate the poster or player underneath the same finger.
  document.getElementById('scene-canvas')?.addEventListener('touchend',e=>{
    if(dialog.open&&e.cancelable)e.preventDefault();
  },{passive:false});
  window.addEventListener('pagehide',()=>{
    if(dialog.open){box.replaceChildren();dialog.close()}
  });
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',e=>{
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
  function show(){
    if(!ready()||dialog.open||currentProfile()!==profile)return;
    refresh();
    box.replaceChildren();
    title.textContent=list.count?'Домашняя премьера':'Домашний кинотеатр';
    caption.textContent=list.count?'Мур! Посмотрим твой мультик вместе?':'Сохрани мультик в театре и возвращайся на премьеру!';
    dialog.querySelector('footer a').hidden=!list.count;
    if(list.count){
      const frame=document.createElement('iframe');
      frame.title='Мои мультики';
      frame.className='ym-hide-content';
      frame.setAttribute('allow','microphone \'none\'; camera \'none\'');
      frame.referrerPolicy='no-referrer';
      frame.src='/teatr/?cinema=1&embed=1'+(muted()?'&muted=1':'');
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
  return {show,button,premiere};
}
