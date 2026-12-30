import { openDirector } from './theatre-director.js';
import { readCareer,updateCareer,profileSuffix,brandOf } from './theatre-career.js';
import { logo } from './theatre-name.js';
import { openDrawing } from './theatre-drawing.js';
import { adaptBook,asBook,sendBook,getBook } from './theatre-adaptation.js';
import { places,cast,finales,maxScenes,roleLabel,outfits,premiere,story,otherActor,dist,point,track } from './theatre-film.js';
import { frame,paint,thumb,premiereTicket } from './theatre-render.js';

import { openAlbum } from './theatre-album.js';
import { shot,totalTime,soundtrack,takeVoice,videoType,createVideo } from './theatre-media.js';

const root=document.querySelector('[data-theatre]');
if(root) startTheatre(root);

function startTheatre(root) {
  const $=q=>root.querySelector(q);
  const all=q=>[...root.querySelectorAll(q)];
  const stage=$('[data-stage]'), play=$('[data-play]'), screen=$('[data-cinema]');
  const info=$('[data-info]'), meter=$('.th-meter i');
  const undo=[], editing={active:0,drag:null};
  let film=premiere(), take=0, playing=false, raf=0, keyboard=false, exporting, download;
  const say=text=>{info.textContent=text;};
  const paintFrame=(canvas,t,edit)=>paint(canvas,ctx=>frame(ctx,film,t,edit));
  const redraw=()=>paintFrame(stage,0,editing);

  const suffix=profileSuffix();
  let movieBrand=readCareer(suffix).brand;
  const params=new URLSearchParams(location.search);
  const embedded=params.get('embed')==='1'&&params.get('cinema')==='1';
  const muted=embedded&&params.get('muted')==='1';
  const tv=$('[data-tv]'), tvCanvas=tv.querySelector('canvas'), tvPlay=$('[data-tv-play]');
  const title=$('[data-title]'), credits=$('[data-credits]'), transition=$('[data-transition]');
  const music=$('[data-music]'), sfx=$('[data-sfx]'), voiceLabel=$('[data-voice-label]');
  const record=$('[data-record]'), clearVoice=$('[data-clear-voice]'), mic=$('[data-mic-status]');
  const video=$('[data-video]');
  const shelf=params.get('shelf');
  const requested=shelf!==null&&/^[0-3]$/.test(shelf)?Number(shelf):0;
  let collection=[], reel=requested, index=0, tracks=[{film,voice:null}], live, recording, stopTake;
  let access={actors:['cat','bunny','fox','owl'],scenes:['forest','sea','night'],costumes:['none']};
  function project(){
    return {...(movieBrand?{brand:movieBrand}:{}),scenes:tracks.map(x=>x.film),title:title.value.trim(),credits:credits.value.trim(),
      transition:transition.value,music:music.checked,sfx:sfx.checked};
  }
  function roomEvent(event){
    if(embedded&&window.parent!==window&&location.origin!=='null'){
      window.parent.postMessage({type:'bukwosha-cinema',event,index:reel},location.origin);
    }
  }
  function stop(event){
    if(playing)roomEvent(event==='end'?'end':'stop');
    live?.abort();live=null;
    cancelAnimationFrame(raf);
    playing=false;
    play.classList.remove('is-playing');
    play.querySelector('span').textContent='Смотреть';
    meter.style.transform='scaleX(0)';
    tvPlay.textContent='▶ Смотреть';
    if(!screen.open&&!embedded)redraw();
  }
  async function show(canvas){
    if(editing.drag||recording||exporting)return;
    const movie=embedded?collection[reel]:project();
    if(!movie)return;
    keyboard=false;
    stop();
    const job=live=new AbortController();
    playing=true;
    const large=canvas!==stage;
    if(!large){
      play.classList.add('is-playing');
      play.querySelector('span').textContent='Стоп';
    }
    if(embedded)tvPlay.textContent='■ Стоп';
    let mix;
    if(!muted){
      try{mix=await soundtrack(movie,embedded?[]:tracks.map(x=>x.voice),false,job.signal);}
      catch{if(!job.signal.aborted)say('Звук недоступен. Показываем мультик без звука.');}
    }
    if(job.signal.aborted)return;
    mix?.start();
    roomEvent('play');
    const start=performance.now(),total=totalTime(movie);
    function draw(now){
      const t=Math.max(0,now-start)/1000;
      if(t>=total){
        stop('end');
        if(large)shot(canvas,movie,0);
        album.event('play');
        return;
      }
      shot(canvas,movie,t);
      meter.style.transform='scaleX('+(t/total)+')';
      raf=requestAnimationFrame(draw);
    }
    draw(start);
  }
  function tvList(){
    stop();
    reel=Math.max(0,Math.min(collection.length-1,reel));
    for(const b of tv.querySelectorAll('button'))b.disabled=!collection.length;
    $('[data-tv-next]').disabled=$('[data-tv-back]').disabled=collection.length<2;
    const item=collection[reel];
    if(item)shot(tvCanvas,item,0);
    $('[data-tv-title]').textContent=item?(reel+1)+' / '+collection.length+' · '+(item.title||story(item.scenes[0])[0]):'Сохраните мультик в киностудии';
  }
  tvPlay.onclick=()=>playing?tvList():show(tvCanvas);
  $('[data-tv-next]').onclick=()=>{stop();reel=(reel+1)%collection.length;tvList();};
  $('[data-tv-back]').onclick=()=>{stop();reel=(reel+collection.length-1)%collection.length;tvList();};
  if(embedded){
    document.documentElement.classList.add('theatre-embed');
    tv.hidden=false;
  }
  function refreshStrip(){
    const row=$('[data-strip]');
    const length=totalTime(project()).toLocaleString('ru-RU',{maximumFractionDigits:1});
    $('[data-scene-info]').textContent=(index+1)+' из '+tracks.length+' · '+length+' сек';
    play.querySelector('small').textContent=length+' сек';
    row.classList.toggle('ts-long',tracks.length>=4);
    row.replaceChildren();
    tracks.forEach(({film:f,voice},i)=>{
      const b=document.createElement('button'),c=document.createElement('canvas');
      b.type='button';b.dataset.take=i;
      c.width=160;c.height=100;
      paint(c,ctx=>frame(ctx,f,0));
      b.setAttribute('aria-pressed',String(i===index));
      b.setAttribute('aria-label','Сцена '+(i+1)+' · '+(f.style?'Сказочная сцена':places[f.scene])+(voice?' с голосом':''));
      b.append(c,document.createTextNode((i+1)+(voice?' ♪':'')));
      b.onclick=()=>{if(!recording&&!editing.drag){index=i;film=tracks[i].film;changed();}};
      row.append(b);
    });
    if(tracks.length<maxScenes){
      const b=document.createElement('button');
      b.type='button';b.textContent='＋';b.dataset.add='';b.setAttribute('aria-label','Добавить сцену');
      b.onclick=()=>insert(false);
      row.append(b);
    }
    $('[data-prev]').disabled=index===0;
    $('[data-next]').disabled=index===tracks.length-1;
    $('[data-copy]').disabled=tracks.length>=maxScenes;
    $('[data-remove]').disabled=tracks.length===1;
    voiceLabel.textContent='· сцена '+(index+1)+(tracks[index].voice?' ✓':'');
    clearVoice.hidden=!tracks[index].voice;
    if(!recording)mic.textContent=tracks[index].voice?'Запись готова. Послушайте её кнопкой «Смотреть».':'';
    const book=$('[data-first-book]');
    const base=book.getAttribute('href').split('?')[0];
    const pages=asBook(tracks.map(x=>x.film));
    book.href=base+'?'+new URLSearchParams({scene:film.scene,left:film.actors[0],right:film.actors[1]});
    const drawn=tracks.some(x=>x.film.drawing);
    const special=tracks.some(x=>x.film.friend||x.film.style);
    book.textContent=pages?(special?'К исходным страницам книги ↗':drawn?'К книге без рисунка ↗':'К страницам книги ↗'):
      film.drawing||film.friend||film.style?'Открыть мастерскую книг ↗':'Сделать книгу с героями ↗';
    book.onclick=event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey)return;
      if(tracks.some(t=>t.voice)&&!window.confirm('Перейти к книге? Записи голоса останутся только в скачанном видео.')){
        event.preventDefault();return;
      }
      if(!pages)return;
      event.preventDefault();
      if(!sendBook(base,pages,music.checked))say('Браузер запретил перенос страниц. Сохраните фильм перед переходом.');
    };
  }
  function remember(){
    undo.push({tracks,index});
    if(undo.length>24)undo.shift();
  }
  function commitTrack(next,i){
    if(editing.drag||recording)return;
    remember();tracks=next;index=i;film=tracks[i].film;changed();
  }
  function available(f){
    const scenes=access.scenes,actors=access.actors;
    const first=actors.includes(f.actors[0])?f.actors[0]:actors[0];
    const second=actors.includes(f.actors[1])&&f.actors[1]!==first?f.actors[1]:actors.find(id=>id!==first);
    return {...f,scene:scenes.includes(f.scene)?f.scene:scenes[0],actors:[first,second]};
  }
  function insert(copy){
    if(tracks.length>=maxScenes)return;
    const next=access.scenes[(access.scenes.indexOf(film.scene)+1)%access.scenes.length];
    const actor=film.drawing?{drawSlot:film.drawSlot,drawing:film.drawing}:{};
    if(film.friend)Object.assign(actor,{friend:film.friend,friendSlot:film.friendSlot});
    const newScene=copy?film:{...premiere((index+1)%6),scene:next,actors:[...film.actors],
      costumes:film.costumes||['none','none'],...actor};
    const list=tracks.slice();
    list.splice(index+1,0,{film:newScene,voice:copy?tracks[index].voice:null});
    commitTrack(list,index+1);
  }
  function shift(step){
    const list=tracks.slice(), i=index+step;
    if(i<0||i>=list.length)return;
    [list[index],list[i]]=[list[i],list[index]];
    commitTrack(list,i);
  }
  $('[data-prev]').onclick=()=>shift(-1);
  $('[data-next]').onclick=()=>shift(1);
  $('[data-copy]').onclick=()=>insert(true);
  $('[data-remove]').onclick=()=>{
    if(tracks.length>1)commitTrack(tracks.filter((_,i)=>i!==index),Math.min(index,tracks.length-2));
  };
  function editSetting(){
    if(playing)stop();
    exporting?.abort();
    removeDownload();
  }
  for(const field of [title,credits,transition,music,sfx])field.oninput=editSetting;
  function showOptions(){
    showStudio();
    all('[data-scene]').forEach(b=>b.hidden=!access.scenes.includes(b.dataset.scene)&&film.scene!==b.dataset.scene);
    all('[data-outfit]').forEach((select,i)=>{
      const current=film.costumes?.[i]||'none';
      select.replaceChildren();
      for(const id of Object.keys(outfits)){
        if(access.costumes.includes(id)||id===current)select.add(new Option(outfits[id],id));
      }
      select.value=current;
      select.disabled=select.options.length<2||film.drawSlot===i||film.friendSlot===i;
      if(film.friendSlot===i)select.replaceChildren(new Option('Искорка','none'));
      if(film.drawSlot===i)select.replaceChildren(new Option('Мой герой','none'));
      select.setAttribute('aria-label','Костюм · '+roleLabel(film,i));
      select.onchange=()=>{
        const costumes=[...(film.costumes||['none','none'])];costumes[i]=select.value;
        commit({...film,costumes});
      };
    });
    $('[data-locked]').textContent=access.preview?'Все наряды открыты для пробы.':
      access.costumes.length<4?'Больше нарядов за занятия. Подробности в достижениях.':'Все наряды открыты!';
  }
  play.onclick=()=>playing?stop():show(stage);
  $('[data-show]').onclick=()=>{
    if(editing.drag) return;
    screen.showModal();
    show(screen.querySelector('canvas'));
  };
  $('[data-again]').onclick=()=>show(screen.querySelector('canvas'));
  $('[data-close]').onclick=()=>screen.close();
  screen.onclose=stop;

  function removeDownload(){
    if(download)URL.revokeObjectURL(download);
    download=null;
    const a=$('[data-download]');
    a.hidden=true;
    a.removeAttribute('href');
  }
  function changed(){
    exporting?.abort();
    removeDownload();
    say('');
    keyboard=false;
    stop();
    refreshStrip();showOptions();
    const [title,prompt]=story(film);
    $('[data-book-line]').hidden=film.phrase===undefined;
    $('[data-finales]').hidden=film.phrase!==undefined;
    $('[data-scene-sentence]').textContent=film.phrase!==undefined?prompt:'';
    $('[data-open-drawing] span').textContent=film.drawing?'Изменить рисунок':'Оживить рисунок';
    $('[data-every-scene]').hidden=!film.drawing||!tracks.some(x=>x.film.drawSlot!==film.drawSlot||
      JSON.stringify(x.film.drawing)!==JSON.stringify(film.drawing));
    $('[data-subject]').textContent=title;
    $('[data-story]').textContent=film.phrase===undefined?prompt:'Озвучьте фразу из книги или придумайте свою реплику.';
    $('[data-idea]').hidden=film.phrase!==undefined;
    for(const b of all('[data-scene]')) b.setAttribute('aria-pressed',String(!film.style&&b.dataset.scene===film.scene));
    for(const b of all('[data-effect]')) b.setAttribute('aria-pressed',String(b.dataset.effect===film.effect));
    all('[data-role]').forEach((b,i)=>{
      const actor=film.actors[i];
      const drawn=film.drawSlot===i;
      thumb(b.querySelector('canvas'),'actor',film.friendSlot===i?'spark':actor,film.costumes?.[i],drawn?film.drawing:null);
      b.querySelector('span').textContent=roleLabel(film,i);
      const next=drawn||film.friendSlot===i?actor:otherActor(film.actors,i,access.actors);
      b.setAttribute('aria-label',(i?'Справа':'Слева')+' — '+roleLabel(film,i)+'. Заменить на персонажа «'+cast[next]+'»');
    });
    $('[data-undo]').disabled=!undo.length;
    stage.setAttribute('aria-label','Сцена. '+(film.style?'Сказочная сцена':places[film.scene])+'. Выбран герой '+roleLabel(film,editing.active));
  }
  function commit(next){
    if (editing.drag || JSON.stringify(next)===JSON.stringify(film)) return;
    commitTrack(tracks.map((x,i)=>i===index?{...x,film:next}:x),index);
  }
  function choose(container,options,kind,field) {
    for(const [id,title] of Object.entries(options)){
      const b=document.createElement('button'), c=document.createElement('canvas');
      b.type='button';
      b.dataset[field]=id;
      c.width=192;c.height=120;c.setAttribute('aria-hidden','true');
      thumb(c,kind,id);
      b.append(c,document.createTextNode(title));
      b.onclick=()=>commit({...(field==='scene'?removeStyle(film):film),[field]:id});
      $(container).append(b);
    }
  }
  choose('[data-places]',places,'scene','scene');
  choose('[data-effects]',finales,'effect','effect');
  function removeDrawing(f){
    const {drawing,drawSlot,...rest}=f;
    return rest;
  }
  $('[data-open-drawing]').onclick=()=>drawNew(film.drawing||null);
  function drawNew(initial){
    if(recording||exporting||editing.drag)return;
    stop();
    openDrawing({initial,slot:film.drawSlot??editing.active,onApply:(drawing,slot)=>{
      editing.active=slot;
      commit(withDrawing(film,drawing,slot));
      if(drawing){
        updateCareer(suffix,{event:'drawing'});
        album.event('drawing');album.refresh();
      }
      stage.scrollIntoView({block:'center'});
    }});
  }
  $('[data-every-scene]').onclick=()=>{
    if(!film.drawing||recording||exporting||editing.drag)return;
    const {drawing,drawSlot}=film;
    commitTrack(tracks.map(x=>({...x,film:withDrawing(x.film,drawing,drawSlot)})),index);
    say('Герой во всех сценах. Чтобы вернуть прежний состав, нажмите «Отменить».');
  };
  $('[data-plain]').onclick=()=>{
    const {phrase,...plain}=film;
    commit(plain);
  };
  all('[data-role]').forEach((b,i)=>b.onclick=()=>{
    if(film.friendSlot===i){commit(removeFriend(film));return;}
    if(film.drawSlot===i){commit(removeDrawing(film));return;}
    const actors=[...film.actors];
    actors[i]=otherActor(actors,i,access.actors);
    editing.active=i;
    commit({...film,actors});
  });
  $('[data-shuffle]').onclick=()=>{
    take=(take+1)%6;
    editing.active=0;
    commit(available(premiere(take)));
  };
  $('[data-idea]').onclick=()=>commit({...film,idea:1-film.idea});
  $('[data-undo]').onclick=()=>{
    if(!undo.length||editing.drag) return;
    ({index,tracks}=undo.pop());film=tracks[index].film;
    changed();
  };

  function position(e) {
    const rect=stage.getBoundingClientRect();
    return point((e.clientX-rect.x)*960/rect.width,(e.clientY-rect.y)*600/rect.height);
  }
  function move(index,path) {
    const paths=[...film.paths];
    paths[index]=track(path);
    commit({...film,paths});
  }
  function pick(index) {
    editing.active=index;
    keyboard=false;
    stage.setAttribute('aria-label','Сцена. '+places[film.scene]+'. Выбран герой '+roleLabel(film,index));
    redraw();
  }
  stage.onpointerdown=e=>{
    if(exporting||recording||editing.drag || e.button!==0) return;
    if(playing) {stop();return;}
    stage.setPointerCapture(e.pointerId);
    const p=position(e);
    const hit=film.paths.findIndex(path=>dist(path[0],p)<=114);
    if(hit>=0)pick(hit);
    const index=editing.active;
    const path=[film.paths[index][0]];
    if(hit<0)path.push(p);
    editing.drag={id:e.pointerId,index,path,from:p,hit};
    redraw();
  };
  stage.onpointermove=e=>{
    const d=editing.drag;
    if (d?.id!==e.pointerId) return;
    const p=position(e);
    if(dist(p,d.path.at(-1))<10 || (d.path.length===1 && dist(p,d.from)<14)) return;
    if(d.path.length>240) d.path=track(d.path);
    d.path.push(p);
    redraw();
  };
  stage.onpointerup=e=>{
    const d=editing.drag;
    if(d?.id!==e.pointerId)return;
    const p=position(e);
    editing.drag=null;
    if(dist(p,d.from)>12 && dist(d.path.at(-1),p)>5) d.path.push(p);
    if(d.path.length>1)move(d.index,d.path);
    else if(d.hit>=0)pick(d.hit);
    redraw();
  };
  function abortDrag(){
    if(!editing.drag)return;
    editing.drag=null;
    redraw();
  }
  stage.onpointercancel=stage.onlostpointercapture=abortDrag;
  stage.onkeydown=e=>{
    if(editing.drag||e.altKey||e.ctrlKey||e.metaKey)return;
    const arrows={ArrowDown:[0,34],ArrowUp:[0,-34],ArrowLeft:[-34,0],ArrowRight:[34,0]};
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)play.click();return;}
    if(e.key==='1'||e.key==='2'){stop();pick(+e.key-1);return;}
    if(!Object.hasOwn(arrows,e.key))return;
    e.preventDefault();
    stop();
    const i=editing.active;
    const path=keyboard?[...film.paths[i]]:[film.paths[i][0]];
    const [x,y]=path.at(-1), [dx,dy]=arrows[e.key], next=point(x+dx,y+dy);
    if(!dist(path.at(-1),next))return;
    move(i,[...path,next]);
    keyboard=true;
  };
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!screen.open){
      abortDrag();stop();exporting?.abort();cancelRecording();
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){abortDrag();stop();cancelRecording();exporting?.abort();}
  });
  window.addEventListener('pagehide',()=>{abortDrag();stop();removeDownload();exporting?.abort();cancelRecording();});

  const gif=$('[data-gif]'), progress=$('progress'), file=$('[data-download]');
  $('[data-ticket]').onclick=()=>{
    if(recording||editing.drag||exporting)return;
    try {
      const ticket=premiereTicket(film,title.value.trim()||story(film)[0],totalTime(project()));
      const link=document.createElement('a');
      link.href=ticket.toDataURL('image/png');
      link.download='bukwosha-premiere.png';
      link.click();
      say('Билет готов! Время показа можно вписать от руки.');
    }catch{say('Не удалось создать билет. Попробуйте ещё раз.');}
  };
  gif.onclick=async()=>{
    if(exporting){exporting.abort();return;}
    if(editing.drag) return;
    stop();
    removeDownload();
    const snapshot=film, job=new AbortController();
    exporting=job;video.disabled=true;
    $('[data-save]').disabled=true;
    progress.hidden=false;
    progress.value=0;
    gif.querySelector('span').textContent='Отменить';
    say('Собираем мультик…');
    try {
      const {movieGif}=await import('./theatre-gif.js');
      const movie=await movieGif((ctx,t)=>frame(ctx,snapshot,t),{
        signal:job.signal, onProgress:value=>{progress.value=value;}
      });
      if(job.signal.aborted) return;
      download=URL.createObjectURL(movie);
      file.download='bukwosha-'+snapshot.scene+'.gif';
      file.href=download;
      file.hidden=false;
      say('Мультик готов. Если загрузка не началась, нажмите ссылку.');
      file.click();album.event('gif');
    } catch {
      say(job.signal.aborted?'Создание GIF отменено.':'Не удалось собрать GIF. Попробуйте ещё раз или сохраните постановку в браузере.');
    } finally {
      exporting=null;video.disabled=false;
      $('[data-save]').disabled=false;
      gif.querySelector('span').textContent='Скачать GIF';
      progress.hidden=true;
    }
  };

  function cancelRecording(){recording?.abort();}
  record.onclick=async()=>{
    if(recording){
      if(stopTake)stopTake();
      else cancelRecording();
      return;
    }
    if(editing.drag||exporting)return;
    stop();removeDownload();
    const job=recording=new AbortController();
    const current=index;
    let timer;
    function freeze(value){
      for(const q of ['[data-ready]','.th-head','[data-movie-album]','.ts-week','.th-idea','[data-director]','.ts-links'])$(q).inert=value;
    }
    freeze(true);
    clearVoice.disabled=true;
    mic.textContent='Ожидаем разрешения на микрофон…';
    record.textContent='Отменить';
    try{
      const voice=await takeVoice(job.signal,end=>{
        stopTake=end;
        let left=6;
        record.textContent='Остановить';
        const tick=()=>{mic.textContent='Идёт запись · осталось '+left+' сек';left--;};
        tick();timer=setInterval(tick,1000);
      });
      if(!job.signal.aborted&&index===current){
        tracks=tracks.map((x,i)=>i===index?{...x,voice}:x);
        undo.length=0;changed();
        mic.textContent='Голос записан для сцены '+(index+1)+'. Нажмите «Смотреть».';
      }
    } catch(e) {
      mic.textContent=job.signal.aborted?'Запись отменена.':'Не удалось записать голос. Проверьте доступ к микрофону и попробуйте снова.';
    } finally{
      clearInterval(timer);recording=stopTake=null;
      freeze(false);clearVoice.disabled=false;
      record.textContent='Начать запись';
    }
  };
  clearVoice.onclick=()=>{
    tracks=tracks.map((x,i)=>i===index?{...x,voice:null}:x);
    undo.length=0;changed();
    mic.textContent='Запись этой сцены удалена.';
  };
  $('[data-narrate]').ontoggle=()=>{if(!$('[data-narrate]').open)cancelRecording();};
  video.onclick=async()=>{
    if(exporting){exporting.abort();return;}
    if(editing.drag||recording)return;
    if(!videoType()){say('Здесь недоступна запись видео. Откройте студию в Chrome или скачайте сцену как GIF.');return;}
    stop();removeDownload();
    const job=exporting=new AbortController();
    gif.disabled=true;play.disabled=true;
    $('[data-show]').disabled=true;
    video.querySelector('span').textContent='Отменить';
    progress.hidden=false;progress.value=0;
    say('Снимаем фильм… Не сворачивайте вкладку до конца показа.');
    const movie=project();
    try{
      const result=await createVideo(movie,tracks.map(x=>x.voice),job.signal,p=>{
        progress.value=p;
        shot(stage,movie,totalTime(movie)*p);
        meter.style.transform='scaleX('+p+')';
      });
      if(job.signal.aborted)return;
      download=URL.createObjectURL(result.blob);
      file.download='bukwosha-movie.'+result.ext;
      file.href=download;file.hidden=false;
      say('Готово! Ваш фильм — '+result.ext.toUpperCase()+', '+totalTime(movie)+' сек.');
      file.click();album.event('video');
    }catch{
      say(job.signal.aborted?'Запись видео остановлена.':'Видео не сохранилось. Проверьте звук и поддержку записи видео в браузере.');
    }finally{
      exporting=null;progress.hidden=true;gif.disabled=false;play.disabled=false;
      $('[data-show]').disabled=false;
      video.querySelector('span').textContent='Снять видео';
      stop();
    }
  };
  function loadMovie(movie){
    if(recording||editing.drag||exporting)return;
    if(tracks.some(t=>t.voice)&&!window.confirm('Открыть другой фильм? Записи голоса в текущем проекте будут потеряны.'))return;
    movieBrand=brandOf(movie.brand)||readCareer(suffix).brand;
    tracks=movie.scenes.map(s=>({film:s,voice:null}));
    index=0;film=tracks[0].film;undo.length=0;
    title.value=movie.title||'';credits.value=movie.credits||'';
    music.checked=movie.music;sfx.checked=movie.sfx;
    transition.value=movie.transition;
    changed();
    stage.scrollIntoView({block:'center'});
  }
  function favoriteIndex(favorites){
    const current=JSON.stringify(film.drawing);
    return favorites.findIndex(d=>JSON.stringify(d)===current);
  }
  function showStudio(){
    if(embedded)return;
    const d=access.director||readCareer(suffix);
    $('.dr-entry').hidden=false;
    const badge=$('[data-my-studio] canvas').getContext('2d');
    badge.clearRect(0,0,90,90);
    logo(badge,d.brand||{mark:'star',tone:'sky'},45,45,88);
    $('[data-my-studio] span').textContent=d.brand?.title||'Моя студия';
    $('[data-career]').textContent='Награды · '+d.level+' из 6';
    $('[data-name-film]').hidden=access.features?.name===false;
    $('[data-open-drawing]').hidden=access.features?.drawing===false&&!film.drawing;
    const fave=$('[data-fave]');
    fave.hidden=!film.drawing;
    if(film.drawing){
      const on=favoriteIndex(d.favorites)>=0;
      fave.setAttribute('aria-pressed',String(on));
      fave.textContent=on?'♥ В любимых':'♡ В любимые';
    }
    const scenery=$('[data-stage-set]'),spark=$('[data-spark]');
    scenery.hidden=d.level<3&&access.bonus!=='stage'&&!film.style;
    spark.hidden=d.level<4&&access.bonus!=='friend'&&!film.friend;
    $('.dr-perks').hidden=scenery.hidden&&spark.hidden;
    scenery.setAttribute('aria-pressed',String(!!film.style));
    spark.setAttribute('aria-pressed',String(!!film.friend));
  }
  function removeFriend(f){
    const {friend,friendSlot,...rest}=f;
    return rest;
  }
  function removeStyle(f){
    const {style,...rest}=f;
    return rest;
  }
  function withDrawing(f,drawing,slot){
    const base=removeDrawing(f);
    if(!drawing)return base;
    return {...(base.friendSlot===slot?removeFriend(base):base),drawing,drawSlot:slot};
  }
  thumb($('[data-stage-set] canvas'),'scene','stage');
  thumb($('[data-spark] canvas'),'actor','spark');
  $('[data-stage-set]').onclick=()=>commit(film.style?removeStyle(film):{...film,style:'stage'});
  $('[data-spark]').onclick=()=>commit(film.friend?removeFriend(film):
    {...film,friend:'spark',friendSlot:film.drawing?1-film.drawSlot:1});
  $('[data-fave]').onclick=()=>{
    if(!film.drawing)return;
    const {favorites}=readCareer(suffix);
    const i=favoriteIndex(favorites);
    if(i<0&&favorites.length>=6){say('Уже шесть героев. Освободите место в разделе «Работы».');return;}
    const next=i<0?[film.drawing,...favorites]:favorites.filter((_,n)=>n!==i);
    if(!updateCareer(suffix,{favorites:next}).ok){say('Не удалось сохранить. Проверьте профиль и хранилище браузера.');return;}
    album.refresh();
    say(i<0?'Герой в студии. Теперь его можно позвать в другой фильм.':'Герой убран из любимых. В фильме он остался.');
  };
  function studio(tab){
    if(embedded||recording||exporting||editing.drag||document.querySelector('dialog[open]'))return;
    stop();
    openDirector(tab,{
      read:album.read,refresh:album.refresh,load:loadMovie,event:album.event,
      name:access.features?.name!==false,drawing:access.features?.drawing!==false,
      currentBrand:()=>movieBrand,
      brand(next){movieBrand=next;changed();},
      book:$('[data-first-book]').getAttribute('href'),
      leave(url){
        if(tracks.some(t=>t.voice)&&!window.confirm('Перейти? Несохранённые записи голоса пропадут.'))return;
        location.assign(url);
      },
      apply(d){
        commit(withDrawing(film,d,film.drawSlot??editing.active));
        stage.scrollIntoView({block:'center'});
      },
      draw(){queueMicrotask(()=>drawNew(null));}
    });
  }
  $('[data-my-studio]').onclick=()=>studio('studio');
  $('[data-name-film]').onclick=()=>studio('name');
  $('[data-career]').onclick=()=>studio('career');
  function openLink(){
    const tab=location.hash.slice(1);
    if(/^(studio|career|name|brand)$/.test(tab))studio(tab);
  }
  window.addEventListener('hashchange',openLink);
  let linkChecked=false;
  const album=openAlbum($('[data-movie-album]'),'movies',{
    workshop:!embedded,
    onOpen:loadMovie,
    onAccess(opts){
      access=opts;
      if(opts.ready&&!linkChecked){
        linkChecked=true;queueMicrotask(openLink);
      }
      if(!undo.length&&tracks.length===1&&film.phrase===undefined&&!film.drawing&&!film.friend&&!film.style&&film.scene==='forest'&&film.actors.join(',')==='cat,bunny'&&!tracks[0].voice&&!embedded&&!playing&&!exporting){
        const f=available(film);
        if(JSON.stringify(f)!==JSON.stringify(film)){film=f;tracks=[{film,voice:null}];changed();}
      }
      showOptions();
      $('[data-week-title]').textContent=opts.task.join(' · ');
    },
    onCollection(a,cloud){
      collection=[...a.movies,...(cloud?.movies||[])];
      if(embedded&&!playing)tvList();
    }
  });
  $('[data-week-open]').onclick=()=>{
    commit(available({...removeStyle(film),scene:access.weekly,idea:0}));
    stage.scrollIntoView({block:'center'});
  };
  $('[data-save]').onclick=()=>{
    if(recording||editing.drag||exporting)return;
    if(album.save(project()))say('Сохранено в альбом.'+(tracks.some(x=>x.voice)?' Голос останется в этой вкладке. Скачайте видео с озвучкой.':''));
    else $('[data-movie-album]').scrollIntoView({block:'center'});
  };
  changed();
  $('[data-boot]').hidden=true;
  $('[data-ready]').hidden=false;
  $('[data-prompt]').hidden=false;
  if(!embedded){
    const draft=getBook();
    if(draft){
      loadMovie(adaptBook(draft.book,draft.music));
      say('Страницы стали сценами. Нажмите «Смотреть» или добавьте свой голос.');
    }else if(params.get('cinema')==='1'&&collection.length)loadMovie(collection[requested]||collection[0]);
  }
}
