import { marks,tones,steps,profileSuffix,updateCareer,currentGoal,brandOf } from './theatre-career.js';
import { cleanName,logo,nameFrame,studioIntro } from './theatre-name.js';
import { shot,totalTime,soundtrack,videoType,createVideo } from './theatre-media.js';
import { paint,frame } from './theatre-render.js';
import { drawActor } from './theatre-drawing.js';
import { cover } from './theatre-book-model.js';
import { story } from './theatre-film.js';

const labels={studio:'Работы',brand:'Заставка',career:'Награды',name:'Моё имя'};
const seed={title:'Моя студия',mark:'star',tone:'sky'};
const el=(tag,title,cls)=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(title)n.textContent=title;
  return n;
};
function button(text,action,cls=''){
  const b=el('button',text,cls);
  b.type='button'; b.onclick=action; return b;
}
function picture(w,h,description){
  const c=el('canvas');c.width=w;c.height=h;
  c.setAttribute('role','img');c.setAttribute('aria-label',description);
  return c;
}
function field(name,hint,max){
  const label=el('label',name,'dr-label');
  const input=el('input',null,'ym-disable-keys');
  input.type='text';input.maxLength=max;input.placeholder=hint;input.autocomplete='off';
  input.spellcheck=false;label.append(input);
  return [label,input];
}

function diploma(name,brand){
  const sheet=picture(1600,1132,'Диплом мастера Буквоши');
  const c=sheet.getContext('2d');
  const ink='rgb(31 48 90)',gold='rgb(251 188 63)',cream='rgb(255 249 228)';
  function panel(x,y,w,h,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function line(text,y,size,color=ink,width=1320){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
    c.font='900 '+size+'px Nunito, sans-serif';c.fillText(text,800,y,width);
  }
  panel(0,0,1600,1132,0,ink);
  panel(27,27,1546,1078,58,gold);panel(45,45,1510,1042,47,cream);
  for(let i=0;i<13;i++){
    const dx=76+120*i;
    panel(dx,77,32,28,8,ink);panel(dx,1026,32,28,8,ink);
  }
  for(const x of [190,1410])for(let i=0;i<5;i++){
    const y=275+i*147;
    c.save();c.translate(x,y);c.rotate(i*.42);c.beginPath();
    for(let n=0;n<10;n++){
      const a=n*Math.PI/5-Math.PI/2,r=n%2?18:41;
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    c.fillStyle=i%2?'rgb(87 174 203)':gold;c.fill();c.restore();
  }
  logo(c,brand,800,230,200);
  line('Д И П Л О М',408,86);
  line('Мастер Буквоши',516,76);
  panel(290,596,1020,150,70,ink);line(name,676,90,cream,904);
  line('За свои истории, рисунки и мультфильмы',813,42);
  line(brand.title,932,46,ink,1130);
  return sheet;
}

export function openDirector(start,api){
  const suffix=profileSuffix();
  const panel=el('dialog',null,'dr-panel ym-hide-content');
  panel.setAttribute('aria-label','Моя творческая студия');
  const top=el('header'),badge=picture(96,96,'Эмблема студии'),heading=el('h2'),rank=el('small');
  const line=el('div'),tabs=el('div',null,'dr-tabs'),content=el('section'),note=el('p',null,'dr-note');
  note.setAttribute('role','status');
  const close=button('×',()=>panel.close(),'dr-close');
  close.setAttribute('aria-label','Закрыть студию');
  close.autofocus=true;
  line.append(heading,rank);top.append(badge,line,close);
  panel.append(top,tabs,content,note);document.body.append(panel);
  const local=api.read();
  let job,raf=0,download='',complete;
  let state=updateCareer(suffix,{album:local}).state;
  const brand=()=>state.brand||seed;
  function refresh(){
    heading.textContent=brand().title;
    rank.textContent=(state.level?steps[state.level-1][0]:'Первая премьера')+' · '+state.level+' из 6';
    const c=badge.getContext('2d');c.clearRect(0,0,96,96);logo(c,brand(),48,48,90);
  }
  function save(changes){
    const data=updateCareer(suffix,changes);
    if(!data.ok){note.textContent='Не удалось сохранить. Проверьте профиль и доступ к хранилищу браузера.';return false;}
    state=data.state;
    refresh();api.refresh();return true;
  }
  function stop(){
    cancelAnimationFrame(raf);job?.abort();job=null;
    const fn=complete;complete=null;fn?.();
  }
  function reset(){
    stop();note.textContent='';
    if(download)URL.revokeObjectURL(download);
    download='';
  }
  function show(tab){
    reset();
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.panel===tab));
    content.replaceChildren();panel.scrollTop=0;
    ({studio:gallery,brand:branding,career:careerPanel,name:nameMovie})[tab]();
  }
  function play(control,seconds,draw,movie,onEnd){
    if(job){stop();return;}
    const task=job=new AbortController(),label=control.textContent;
    control.textContent='Стоп';
    complete=()=>{control.textContent=label;};
    const run=async()=>{
      let mix;
      if(movie){
        try{mix=await soundtrack(movie,[],false,task.signal);}
        catch{if(!task.signal.aborted)note.textContent='Звук недоступен. Показываем без музыки.';}
      }
      if(task.signal.aborted)return;
      mix?.start();
      const begin=performance.now();
      function tick(now){
        if(task.signal.aborted)return;
        const t=Math.max(0,(now-begin)/1000);
        draw(Math.min(seconds,t));
        if(t>=seconds){stop();onEnd?.();return;}
        raf=requestAnimationFrame(tick);
      }
      tick(begin);
    };
    run().catch(()=>{if(!task.signal.aborted){stop();note.textContent='Не удалось запустить показ.';}});
  }
  function careerPanel(){
    content.append(el('h3',currentGoal(state)));
    const list=el('ol',null,'dr-steps');
    for(const [i,[name,prize,task]] of steps.entries()){
      const li=el('li',null,i<state.level?'is-earned':i===state.level?'is-next':'');
      const body=el('div');
      body.append(el('strong',name),el('span',i<state.level?'Получено · '+prize:task+' · '+prize));
      li.append(el('b',i<state.level?'✓':String(i+1)),body);
      list.append(li);
    }
    content.append(list);
    if(state.level===6){
      const [label,input]=field('Имя для диплома','Например, Лёва',15);
      const get=button('Скачать диплом',()=>{
        const name=cleanName(input.value);
        if(!name){note.textContent='Введите только имя русскими буквами, до 14 букв.';input.focus();return;}
        const a=el('a');a.download='bukwosha-diplom.png';a.href=diploma(name,brand()).toDataURL('image/png');a.click();
        input.value='';note.textContent='Диплом готов к печати. Имя не сохранено на сайте.';
      },'dr-action');
      get.dataset.diploma='';content.append(label,get);
    }
    if(location.protocol!=='file:'){
      const room=el('a','Посмотреть призы у котёнка ↗');room.href='/kot/?shelf=awards';room.onclick=e=>{e.preventDefault();api.leave(room.href);};content.append(room);
    }
  }
  function gallery(){
    const intro=el('div',null,'dr-goal');
    intro.append(el('strong',currentGoal(state)),button('Все награды',()=>show('career')));
    content.append(intro);
    function grid(title){
      const row=el('div',null,'dr-gallery');content.append(el('h3',title),row);return row;
    }
    function card(row,title,draw,fn){
      const c=picture(320,200,title);
      paint(c,draw);
      const b=button('',fn);b.append(c,el('span',title));row.append(b);
      return b;
    }
    const movies=grid('Мои фильмы');
    for(const m of local.movies){
      card(movies,m.title||story(m.scenes[0])[0],c=>frame(c,m.scenes[0],.1),()=>{panel.close();api.load(m);});
    }
    movies.append(button('＋ Снять мультик',()=>panel.close(),'dr-create'));
    const books=grid('Мои книги');
    const page=api.book.split('?')[0];
    local.books.forEach((b,i)=>{
      const f={...b.pages[0],effect:'stars',paths:[[[198,404],[380,404]],[[762,404],[592,370]]]};
      card(books,cover(b).title,c=>frame(c,f,0),()=>api.leave(page+'?shelf='+i));
    });
    books.append(button('＋ Создать книгу',()=>api.leave(page),'dr-create'));
    const heroes=grid('Любимые герои · '+state.favorites.length+' из 6');
    state.favorites.forEach((d,i)=>{
      const item=el('div');
      const choose=card(item,'На сцену',c=>{c.translate(480,295);c.scale(2.4,2.4);drawActor(c,d,0,0,1);},()=>{panel.close();api.apply(d);});
      choose.setAttribute('aria-label','На сцену · мой герой '+(i+1));
      const remove=button('Удалить',()=>{
        if(!remove.dataset.ask){remove.dataset.ask='1';remove.textContent='Точно удалить?';return;}
        if(save({favorites:state.favorites.filter((_,n)=>n!==i)}))show('studio');
      },'dr-remove');
      remove.onblur=()=>{delete remove.dataset.ask;remove.textContent='Удалить';};
      item.append(remove);heroes.append(item);
    });
    if(api.drawing)heroes.append(button('＋ Нарисовать героя',()=>{panel.close();api.draw();},'dr-create'));
    content.append(el('p','Работы этого профиля в данном браузере. Чтобы добавить героя в избранное, оживите рисунок и нажмите «В любимые». Книги и фильмы с других устройств можно перенести из семейного альбома.','dr-help'));
  }
  function branding(){
    const updates=[],draft={...(api.currentBrand()||brand())};
    const [label,input]=field('Название студии','Моя студия',24);
    input.value=draft.title;input.dataset.brandTitle='';
    const view=picture(960,600,'Заставка вашей студии');
    const draw=t=>studioIntro(view.getContext('2d'),draft,t);
    const update=()=>{stop();draft.title=brandOf({...draft,title:input.value})?.title||seed.title;draw(1.8);};
    input.oninput=update;
    const layout=el('div',null,'dr-compose'),left=el('div'),right=el('div');
    left.append(view,button('Показать заставку',e=>play(e.currentTarget,2.4,draw)));
    right.append(label);
    for(const [field,title,options] of [['mark','Знак',marks],['tone','Цвет',tones]]){
      const list=el('div',null,'dr-options');right.append(el('h3',title),list);
      function refreshOptions(){
        for(const b of list.children){
          b.setAttribute('aria-pressed',String(b.dataset.choice===draft[field]));
          const c=b.firstChild.getContext('2d');c.clearRect(0,0,90,90);
          logo(c,{...draft,[field]:b.dataset.choice},45,45,84);
        }
      }
      for(const [value,name] of Object.entries(options)){
        const b=button('',()=>{draft[field]=value;update();for(const f of updates)f();});
        b.dataset.choice=value;b.setAttribute('aria-label',name);b.title=name;
        const icon=picture(90,90,name);b.append(icon);list.append(b);
      }
      updates.push(refreshOptions);refreshOptions();
    }
    layout.append(left,right);
    const row=el('div',null,'dr-tools');
    const keep=button('Сохранить заставку',()=>{
      const next=brandOf({...draft,title:input.value});
      if(!next){note.textContent='Укажите название до 24 знаков. Подойдут буквы, цифры и пробелы.';input.focus();return;}
      if(save({brand:next})){api.brand(next);show('studio');note.textContent='Заставка добавлена. Она появится в начале фильма.';}
    },'dr-action');
    keep.dataset.brandSave='';row.append(keep);
    if(state.brand||api.currentBrand())row.append(button('Убрать заставку',()=>{if(save({brand:null})){api.brand(null);show('studio');}}));
    content.append(layout,row,el('p','Название видно в видео и сохраняется в этом браузере. Не указывайте фамилию или контакты. Сохранённые ранее фильмы останутся прежними.','dr-help'));
    draw(1.8);
  }
  function nameMovie(){
    const [label,input]=field('Имя или выдуманный герой','Например, Соня',15);
    input.dataset.nameInput='';
    const canvas=picture(960,600,'Мультфильм из букв имени');
    const box=el('div',null,'dr-film');
    const sound=el('label',null,'dr-sound'),check=el('input');
    check.type='checkbox';sound.append(check,document.createTextNode('Музыка'));
    const tools=el('div',null,'dr-tools');
    const retry=el('a','Скачать ещё раз');retry.hidden=true;
    const movie=()=>{
      const nameFilm=cleanName(input.value);
      if(!nameFilm){note.textContent='Напишите имя русскими буквами, до 14 букв. Можно с дефисом.';input.focus();return null;}
      return {nameFilm,scenes:[],music:check.checked,sfx:check.checked,brand:state.brand};
    };
    const resetScreen=()=>{
      reset();retry.hidden=true;retry.removeAttribute('href');
      nameFrame(canvas.getContext('2d'),cleanName(input.value)||'Соня',10.6);
    };
    input.oninput=resetScreen;check.onchange=resetScreen;
    let counted=false;
    function earned(){
      if(counted)return;
      counted=true;
      save({event:'namefilm'});api.event('namefilm');
    }
    const run=button('Смотреть',()=>{
      if(job){stop();return;}
      const film=movie();if(!film)return;
      note.textContent='';play(run,totalTime(film),t=>shot(canvas,film,t),film,earned);
    },'dr-action');
    const downloadFilm=button('Скачать видео',async()=>{
      if(downloadFilm.dataset.cancel){stop();note.textContent='Запись видео остановлена.';return;}
      const film=movie();if(!film)return;
      if(!videoType()){note.textContent='Браузер не поддерживает запись видео. Попробуйте Chrome.';return;}
      reset();retry.hidden=true;
      const task=job=new AbortController();
      run.disabled=input.disabled=check.disabled=true;
      downloadFilm.textContent='Отменить';downloadFilm.dataset.cancel='1';
      complete=()=>{
        run.disabled=input.disabled=check.disabled=false;
        downloadFilm.textContent='Скачать видео';delete downloadFilm.dataset.cancel;
      };
      try{
        const result=await createVideo(film,[],task.signal,p=>{
          shot(canvas,film,totalTime(film)*p);
          note.textContent='Готовим видео · '+Math.floor(p*100)+' %';
        });
        if(task.signal.aborted)return;
        retry.download='bukwosha-name.'+result.ext;
        retry.href=download=URL.createObjectURL(result.blob);retry.hidden=false;retry.click();
        earned();api.event('video');note.textContent='Готово! Имя осталось в видео на вашем устройстве.';
      }catch{if(!task.signal.aborted)note.textContent='Не удалось записать видео. Попробуйте снова.';}
      finally{if(job===task)stop();}
    });
    run.dataset.namePlay='';downloadFilm.dataset.nameVideo='';
    const row=el('div',null,'dr-name');row.append(label,sound);
    box.append(canvas);tools.append(run,downloadFilm,retry);
    content.append(box,row,tools,el('p','На экране пример. Введите своё имя и нажмите «Смотреть». Имя не попадает в альбом или на сервер. Его увидят те, кому вы передадите видео.','dr-help'));
    resetScreen();
  }
  const pause=()=>{if(document.hidden){stop();note.textContent='Показ остановлен.';}};
  document.addEventListener('visibilitychange',pause);
  const finish=()=>{reset();document.removeEventListener('visibilitychange',pause);window.removeEventListener('pagehide',finish);panel.remove();};
  window.addEventListener('pagehide',finish);
  panel.addEventListener('close',finish,{once:true});
  for(const [id,title] of Object.entries(labels)){
    if(id==='name'&&!api.name)continue;
    const b=button(title,()=>show(id));b.dataset.panel=id;tabs.append(b);
  }
  refresh();
  show(Object.hasOwn(labels,start)&&(start!=='name'||api.name)?start:'studio');
  panel.showModal();
}
