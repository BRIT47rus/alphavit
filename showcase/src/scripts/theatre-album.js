import {cast,places,outfits,maxScenes,validFilm,readLibrary,story} from './theatre-film.js';
import {updateCareer} from './theatre-career.js';
import {familyDays} from './family-milestones.js';
import {frame,paint} from './theatre-render.js';

const endpoint='/auth/theatre.php';
const allConfig={actors:Object.keys(cast),scenes:Object.keys(places),weekly:'forest',gift:'none'};
const weekly={
  forest:['Встреча в лесу','Покажите, как друзья находят друг друга на полянке.'],
  sea:['Привет с маяка','Пусть друзья помашут проплывающему кораблику.'],
  night:['Поймай звезду','Кто первым дотянется до звезды?'],
  winter:['Снежный танец','Нарисуйте две дорожки для танца на снегу.']
};
const validPage=p=>p&&typeof p.scene==='string'&&Object.hasOwn(places,p.scene)&&Array.isArray(p.actors)&&p.actors.length===2&&
  p.actors[0]!==p.actors[1]&&p.actors.every(a=>typeof a==='string'&&Object.hasOwn(cast,a))&&Number.isInteger(p.phrase)&&p.phrase>=0&&p.phrase<12;
export function validAlbum(data){
  return data&&Array.isArray(data.movies)&&data.movies.length<=4&&Array.isArray(data.books)&&data.books.length<=4&&
    data.movies.every(m=>m&&['fade','cut'].includes(m.transition)&&typeof m.sfx==='boolean'&&typeof m.music==='boolean'&&
      Array.isArray(m.scenes)&&m.scenes.length>0&&m.scenes.length<=maxScenes&&m.scenes.every(validFilm))&&
    data.books.every(b=>b&&Array.isArray(b.pages)&&b.pages.length>0&&b.pages.length<=6&&b.pages.every(validPage));
}

function hasDrawing(movie){return movie.scenes.some(s=>s.drawing!==undefined);}
// The drawing and the movie containing it stay together on the device.
// Only story choices, stock actors and bounded motion paths can travel to the cloud.
export function cloudAlbum({movies,books}){
  return {movies:movies.filter(movie=>!hasDrawing(movie)).map(({scenes,transition,sfx,music})=>({transition,sfx,music,
    scenes:scenes.map(({scene,actors,paths,idea,effect,phrase,costumes,style,friend,friendSlot})=>({scene,actors,paths,idea,effect,
      ...(style==='stage'?{style}:{}),...(friend==='spark'?{friend,friendSlot}:{}),
      ...(phrase===undefined?{}:{phrase}),...(costumes?{costumes}:{})}))})),
    books:books.map(({pages})=>({pages:pages.map(({scene,actors,phrase})=>({scene,actors,phrase}))}))};
}
export function accessFor(config,days,signed,preview=false){
  const unlock=id=>preview||signed||!['bear','panda'].includes(id);
  const actors=config.actors.filter(unlock);
  const scenes=config.scenes.filter(id=>preview||days>=2||id!=='winter'||config.weekly==='winter');
  const costumes=Object.keys(outfits).filter((id,i)=>preview||i===0||days>=[0,1,3,5][i]||id===config.gift);
  return {scenes,actors,costumes,weekly:config.weekly};
}
function activeProfile(){
  try {const id=localStorage.getItem('bukwosha_family');return /^[123]$/.test(id)?+id:0;}catch{return 0;}
}
export function readLocal(storage,suffix) {
  try {
    const raw=storage.getItem('bukwosha_album_v1'+suffix);
    if(raw===null){
      const old=readLibrary(storage,'bukwosha_theatre_v1'+suffix);
      return old && {movies:old.map(f=>({scenes:[f],transition:'fade',sfx:false,music:false})),books:[]};
    }
    const a=JSON.parse(raw);
    return validAlbum(a)?a:null;
  }catch{return null;}
}
function profileDays(suffix){
  const data={};
  try {
    for(const k of ['treker','daily','weekplan','adventure_v1','tropa']){
      const key='bukwosha_'+k;
      data[key]=localStorage.getItem(key+suffix);
    }
    return familyDays(data);
  }catch{return 0;}
}

export function openAlbum(root,kind,{onOpen,onAccess,onCollection,workshop=false}){
  const books=kind==='books', current=activeProfile(), suffix=current?'_'+current:'';
  const key='bukwosha_album_v1'+suffix;
  const preview=location.protocol==='file:'&&document.documentElement.hasAttribute('data-preview');
  const local=()=>{try{return readLocal(localStorage,suffix);}catch{return null;}};
  const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const button=(title,fn)=>{
    const b=el('button',title);b.type='button';b.onclick=fn;return b;
  };
  root.classList.add('ta','ym-hide-content');
  root.innerHTML=`
    <details class="ta-awards">
      <summary>Мои достижения <span data-ta-earned></span></summary>
      <p data-ta-rewards></p><p data-ta-unlock></p>
      <a href="/roditelyam/#login">К занятиям</a>
    </details>
    <details data-ta-shelf>
      <summary>Семейный альбом <span data-ta-count></span></summary>
      <div class="ta-other"><a href="${books?'/teatr/':'/pervaya-kniga/'}">${books?'К моим мультикам':'К моим книгам'} ↗</a></div>
      <p>На этом устройстве · до четырёх ${books?'книг':'мультиков'} на профиль</p>
      <div class="ta-grid" data-ta-local></div>
      <p data-ta-account></p>
      <div class="ta-grid" data-ta-cloud></div>
    </details>
    <p role="status" data-ta-note></p>`;
  const $=q=>root.querySelector(q);
  const shelf=$('[data-ta-shelf]'), note=$('[data-ta-note]'), account=$('[data-ta-account]');
  let policy=allConfig, signed=false, enabled=false, auth, cloud, busy=false;
  const speak=s=>{note.textContent=s;};
  const check=()=>activeProfile()===current;
  const empty={movies:[],books:[]};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const isSame=(a,b)=>same(cloudAlbum({...empty,[kind]:[a]}),cloudAlbum({...empty,[kind]:[b]}));
  const readOnly='Не получилось открыть хранилище браузера. Готовую работу можно скачать.';
  function write(album){
    if(!check()||!validAlbum(album))return false;
    try{localStorage.setItem(key,JSON.stringify(album));return true;}catch{return false;}
  }
  function options(){
    const days=profileDays(suffix), opts=accessFor(policy,days,signed,preview);
    const a=local()||empty;
    const movies=[...a.movies,...(cloud?.album.movies||[])];
    const library=[...a.books,...(cloud?.album.books||[])];
    const badges=[
      ['Режиссёр',movies.length],['Монтажёр',movies.some(m=>m.scenes.length>=2)],
      ['Путешественник',new Set(movies.flatMap(m=>m.scenes.map(s=>s.scene))).size>=3],
      ['Сказочник',library.length],['Дружная премьера',movies.some(m=>m.scenes.some(s=>s.scene===policy.weekly))]
    ];
    const earned=badges.filter(([,ok])=>ok).map(([title])=>title);
    $('[data-ta-earned]').textContent=earned.length+' из '+badges.length;
    $('[data-ta-rewards]').textContent=(earned.length?'Уже есть награды — '+earned.join(', ')+'. ':'')+
      'Сохраните первый мультик, фильм из двух сцен, истории в трёх декорациях и книгу. За сюжет недели есть отдельная награда.';
    $('[data-ta-unlock]').textContent=preview?'В предпросмотре открыты все костюмы, герои и декорации.':
      'Дней с занятиями в профиле — '+days+'. За первый день откроется цилиндр, за два — зима, за три — бант, за пять — корона. Мишка и Панда доступны после входа.'+
      (policy.gift!=='none'?' Подарок от Буквоши — '+outfits[policy.gift]+'.':'');
    const director=updateCareer(suffix,{album:a}).state;
    const prompt=weekly[opts.weekly];
    const task=[prompt[0],policy.taskLabel||prompt[1]];
    if(policy.eventLabel)task[0]=policy.eventLabel+' · '+task[0];
    const features={name:true,drawing:true,adapt:true,...policy.features};
    onAccess?.({...opts,task,days,signed,preview,features,bonus:policy.bonus||'none',director,ready:preview||auth!==undefined});
    onCollection?.(a,cloud?.album);
  }
  function localSave(item){
    const a=local();
    if(!a){speak(readOnly);return false;}
    if(a[kind].some(existing=>same(existing,item))){speak('Уже есть в альбоме.');shelf.open=true;return false;}
    if(a[kind].length>=4){speak('Все места заняты. Освободите одно место в альбоме.');shelf.open=true;return false;}
    a[kind].unshift(item);
    if(!write(a)){speak(readOnly);return false;}
    shelf.open=true;render();speak('Сохранено в этом браузере.');
    if(workshop)event(books?'savebook':'savefilm');
    return true;
  }
  async function request(action,data={}){
    const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json','X-Bukwosha-CSRF':auth.csrf},
      body:JSON.stringify({action,profile:current,...data}),signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Object.assign(Error(),{status:response.status});
    const result=await response.json();
    if(!validAlbum(result.album)||!Number.isInteger(result.revision)||!check())throw Error();
    return result;
  }
  async function sync(next,upload=false){
    if(busy||!check())return;
    busy=true;
    try {
      if(next){
        speak('Сохраняем в облаке…');
        cloud=await request('save',{revision:cloud.revision,album:cloudAlbum(next)});
        speak('Облачный альбом обновлён.');
        if(upload&&workshop)event('cloud');
      }else cloud=await request('load');
    }catch(error){
      cloud=null;
      if(error.status===401||error.status===403){signed=false;auth=null;}
      if(error.status===409){
        try{cloud=await request('load');}catch{}
        speak('На другом устройстве есть изменения. Проверьте обновлённый альбом и повторите действие.');
      }else speak('Облако недоступно. Локальные работы остаются здесь.');
    }finally{busy=false;render();}
  }
  function cards(selector,a,remote){
    const grid=$(selector);grid.replaceChildren();
    if(!a)return;
    for(const [index,item] of a[kind].entries()){
      const card=el('div'), pic=el('canvas'), name=books?'Книга №'+(index+1):item.title||story(item.scenes[0])[0];
      const shot=books?{...item.pages[0],effect:'stars',paths:[[[198,404],[380,404]],[[762,404],[600,404]]]}:item.scenes[0];
      pic.width=240;pic.height=150;pic.setAttribute('aria-hidden','true');
      paint(pic,ctx=>frame(ctx,shot,0));
      const open=button(name,()=>{onOpen(item);shelf.open=false;});
      open.className='ta-open';open.prepend(pic);
      open.setAttribute('aria-label','Открыть '+name);
      card.append(open);
      if(remote)card.append(button('На устройство',()=>localSave(item)));
      else if(!books&&hasDrawing(item)){
        card.append(el('small','С рисунком · только на этом устройстве. Скачайте видео, чтобы посмотреть его на другом.'));
      }else if(cloud){
        const copy=button('В облако',()=>{
          if(busy)return;
          if(cloud.album[kind].length>=4){speak('В облаке нет свободных мест.');return;}
          if(cloud.album[kind].some(x=>isSame(x,item))){speak('Такая работа уже в облаке.');return;}
          sync({...cloud.album,[kind]:[item,...cloud.album[kind]]},true);
        });
        copy.dataset.upload='';
        card.append(copy);
      }
      const del=button('Удалить',()=>{
        if(busy)return;
        if(!del.dataset.confirm){del.dataset.confirm='1';del.textContent='Точно удалить?';return;}
        const next={...a,[kind]:a[kind].filter((_,i)=>i!==index)};
        if(remote){sync(next);return;}
        if(!same(a,local())){render();speak('Список изменился. Проверьте альбом.');return;}
        if(!write(next)){speak(readOnly);return;}
        render();speak('Удалено с устройства.');
      });
      del.onblur=()=>{delete del.dataset.confirm;del.textContent='Удалить';};
      del.className='ta-remove';
      card.append(del);grid.append(card);
    }
  }
  function render(){
    const a=local();
    const counts=collection=>(collection?.[kind]?.length||0);
    $('[data-ta-count]').textContent=counts(a)+' из 4'+(cloud?' · в облаке '+counts(cloud.album):'');
    cards('[data-ta-local]',a,false);
    cards('[data-ta-cloud]',cloud?.album,true);
    if(!a)speak(readOnly);
    if(preview)account.textContent='Предпросмотр без подключения к аккаунту. Работы остаются в браузере.';
    else if(!signed){
      const link=el('a','Войти через Яндекс ID');
      link.href='/roditelyam/#login';
      if(workshop)link.onclick=()=>event('login');
      account.replaceChildren(link,' · больше героев и семейный альбом на разных устройствах');
    }else if(!enabled)account.textContent='Облачный альбом пока не подключён.';
    else{
      account.textContent=cloud?'В облаке · профилю №'+(current+1)+' доступны только сцены и страницы. Голос и личные титры не загружаются. ':'';
      account.append(button(cloud?'Обновить облако':'Загрузить из облака',()=>sync()));
    }
    options();
  }
  async function connect(){
    let config;
    const get=path=>fetch(path,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(9000)})
      .then(r=>r.ok?r.json():null).catch(()=>null);
    [auth,config]=await Promise.all([get('/auth/status.php'),get(endpoint)]);
    signed=!!(auth?.authenticated&&auth?.csrf);
    enabled=config?.enabled===true;
    if(enabled&&Array.isArray(config.config?.actors)&&config.config.actors.length>=2&&config.config.scenes?.length)policy=config.config;
    render();
    if(workshop&&auth)event(signed?'member':'guest');
    if(signed&&enabled)await sync();
  }
  function event(name){
    if(!enabled||navigator.doNotTrack==='1'||navigator.globalPrivacyControl||auth?.presence!==true)return;
    try{if(localStorage.getItem('bukwosha_presence_off')==='1')return;}catch{return;}
    fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'count',event:name}),keepalive:true}).catch(()=>{});
  }
  window.addEventListener('storage',e=>{
    if(!check()||e.key==='bukwosha_account_changed')location.reload();
    else if(e.key===key||!e.key)render();
  });
  render();
  if(location.protocol!=='file:')connect().catch(()=>speak('Доступно сохранение на устройстве.'));
  return {save:localSave,event,read:()=>local()||empty,refresh:options};
}
