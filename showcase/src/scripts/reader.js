import {read,write,progress,currentProfile,profile,suffix} from '/kot/src/book.js';
import {readingPet as cat,prizeIcon,readerPrizes} from '/kot/src/reader-pet.js';
import {greeting,meet,bond,memoryLine} from '/kot/src/pet-memory.js';
import {route,groups,levels,stories,tales,pictures,kindOf,audioOf,worksheet,
  begin,answer,nextLevel,pick,bookWords,badges,pendingRound,learnedAgain} from './reading-plan.js';
import {key,loadPlan,savePlan,today,recommendation,lessonAward} from './reading-diary.js';
import {adventureKey} from '/kot/src/map-friends.js';
import {pushaVisit} from './adventure-plan.js';
import {toShelf} from './keepsake-flight.js';

const root=document.querySelector('[data-reader]');
document.addEventListener('pet:earn',lessonAward);
const params=new URLSearchParams(location.search);
const has=(obj,k)=>Object.hasOwn(obj,k);
const plan=loadPlan();
const order=['letters','syllables','reading'];
const requested=params.get('level');
const practice=[...new Set((params.get('practice')||'').split(',').filter(x=>groups.syllables.includes(x)))].slice(0,3);
let level=practice.length===3?'syllables':has(levels,requested)?requested:plan.active?.level||nextLevel(plan);
const perks=['Эхо · котёнок повторит карточки занятия','Лупа · увеличит текст книжки','Звёздный след · подсветит знакомые части слов'];
const node=(tag,text='',cls='')=>{
  const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
};
function append(tag,cls,...children){
  const n=node(tag,'',cls);n.append(...children);return n;
}
const row=(...items)=>append('div','rd-row',...items);
function img(src,alt=''){
  const n=node('img'); n.src='/img/'+src+'.webp';n.alt=alt;return n;
}
const picture=x=>img('words/'+pictures[x],x);
function btn(text,fn,cls=''){
  const b=node('button',text,'mw-btn '+cls);b.type='button';b.onclick=fn;return b;
}
function link(text,href,cls=''){
  const a=node('a',text,'mw-btn '+cls);a.href=href;return a;
}
const note=text=>node('p',text,'mw-note');
const main=(label,fn)=>btn(label,fn,'rd-go');
function ability(i,fn){
  const b=btn(readerPrizes[i].name,fn,'rd-ability');
  b.prepend(prizeIcon(i));
  return b;
}
const status=node('p','','mw-note');
status.setAttribute('role','status');
const warning=node('p','','mw-note');
warning.setAttribute('role','alert');
function persist(){
  const ok=savePlan(plan);
  if(ok)write('petLast','reader');
  warning.textContent=ok?'':'Не получилось сохранить занятие. Проверьте профиль и доступ к памяти браузера.';
  return ok;
}
function emit(event){
  if(typeof window.ym==='function')window.ym(114364041,'reachGoal',event);
}
const voice=new Audio();
let muted=read('readerMuted',false),token=0;
function stop(){
  token++;voice.onended=voice.onerror=null;voice.pause();
}
function play(...files){
  stop();
  if(muted)return;
  const id=token;
  function failed(){
    if(id===token)status.textContent='Не удалось включить запись. Попробуйте ещё раз или нажмите «Подсказка».';
  }
  function advance(){
    if(id!==token||!files.length)return;
    voice.src='/audio/'+files.shift()+'.mp3';
    voice.onended=advance;voice.onerror=failed;
    voice.play().catch(failed);
  }
  advance();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
function checkProfile(){
  if(currentProfile()!==profile)location.replace(route);
}
window.addEventListener('storage',e=>{
  if(e.key==='bukwosha_family')checkProfile();
  if(e.key===key+suffix||e.key===null)location.reload();
});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
let updatePrompt;
const sound=btn('',()=>{
  muted=!muted;
  stop();soundState();
  save('readerMuted',muted);
  updatePrompt?.();
});
function soundState(){
  sound.textContent=muted?'🔇':'🔊';
  sound.setAttribute('aria-label',muted?'Включить звук':'Выключить звук');
}
soundState();
const content=node('section','','rd-content');
const top=row(link('← Домой','/'),link('Занятия',route),sound);
top.classList.add('rd-top');
root.replaceChildren(top,warning,content,status);
function render(title,...children){
  stop();status.textContent='';updatePrompt=null;
  const heading=node('h1',title);
  heading.tabIndex=-1;
  content.replaceChildren(heading,...children);
  heading.focus({preventScroll:true});
  if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start'});
}
function save(key,value){
  write(key,value);
  const ok=JSON.stringify(read(key,null))===JSON.stringify(value);
  if(!ok)warning.textContent='Не удалось сохранить. Проверьте доступ к памяти браузера.';
  return ok;
}
function shuffled(items){
  const list=[...items];
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function choicesFor(x,quiz){
  const pool=quiz?['КОШКА','СОБАКА','БАБУШКА','МЕДВЕДЬ','КУРИЦА','ЛИСА']:groups[kindOf(x)];
  const others=shuffled(pool.filter(s=>s!==x));
  if(kindOf(x)==='syllables')others.sort((a,b)=>Number(b[0]===x[0])-Number(a[0]===x[0]));
  return shuffled([x,...others.slice(0,2)]);
}
function intro(){
  const welcome=greeting(plan);
  const pet=cat(welcome.pose);
  const speech=node('div','','rd-hello');
  speech.setAttribute('role','status');
  const preview=node('div','','rd-preview rd-meet');
  const message=()=>{
    const line=pendingRound(plan,level)?'Закладка на месте!':welcome.recall;
    speech.replaceChildren(node('strong',welcome.hello),node('span',line||'Почитаем вместе?'));
  };
  pet.addEventListener('click',()=>speech.replaceChildren(node('strong',welcome.reply)));
  const levelsRow=row();
  levelsRow.setAttribute('role','group');levelsRow.setAttribute('aria-label','Что будем изучать?');
  const controls=order.map(k=>btn(levels[k],()=>{level=k;refresh()}));
  levelsRow.append(...controls);
  function refresh(){
    controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(level===order[i])));
    const resume=pendingRound(plan,level);
    const tasks=resume?resume.tasks:practice.length===3&&level==='syllables'?practice:pick(plan,level,progress().miss);
    const launch=main(resume?'Продолжить →':'Начать →',()=>{
      begin(plan,level,progress().miss,practice);
      persist();emit('reading_start');question();
    });
    const info=node('div','','rd-invite');
    const shown=resume?tasks.slice(resume.results.length):tasks;
    info.append(node('strong',resume?'Осталось заданий · '+shown.length:'Занятие '+(plan.round+1)),
      node('p',shown.join(' · '),'rd-samples'),launch);
    message();
    preview.replaceChildren(speech,info,pet);
  }
  refresh();
  const n=badges(plan);
  const talents=node('details','','rd-perks');
  const prizes=append('span','rd-prizes');
  perks.forEach((_,i)=>{
    const icon=prizeIcon(i);
    if(i>=n)icon.classList.add('bk-locked');
    prizes.append(icon);
  });
  talents.append(append('summary','',prizes,node('span','Умения котёнка · '+n+' из 3')));
  perks.forEach((p,i)=>talents.append(note((i<n?'✓ ':((i+1)*3)+' карточек без помощи · ')+p)));
  talents.append(link('На полку котёнка','/kot/?shelf'));
  const books=plan.round ? row(link('📖 Моя книжка',route+'#read'),link('🖨 Тетрадь',route+'#paper'),link('Дневник','/otchet/'))
    : note('Собери три карточки, чтобы открыть книжку и лист для рисования.');
  const games=append('div','rd-shelf');
  for(const [slug,[title]] of Object.entries(tales)){
    const a=link((plan.quizzes[slug]?'✓ ':'')+title,route+'?tale='+slug);
    const cover=img('skazki/'+(['teremok','kolobok'].includes(slug)?'scena-':'')+slug);
    a.prepend(cover);games.append(a);
  }
  const visit=pushaVisit(read(adventureKey));
  render('Читаем с котёнком',levelsRow,preview,books,talents,link('🐰 '+visit.title,visit.href),node('h2','Кто в сказке?'),games,
    note('Выберите сказку, послушайте отрывок и найдите героя на картинке.'),
    link('Сменить семейный профиль','/roditelyam/'));
}

// Подсказка и ошибки не исчезают при повторной попытке или перезагрузке.
function challenge({x,title,index,total,quiz,line,clips,attempt,onChange,onFinish}){
  const pet=cat();
  const kind=kindOf(x),tiles=append('div','rd-tiles');
  const prompt=node('div','','rd-prompt');
  if(line)prompt.append(node('p',line));
  const say=()=>{pet.react('read');play(...clips)};
  const repeat=btn(quiz?'🔊 Ещё раз':kind==='reading'?'🔊 Прочитать слово':'🔊',()=>{
    if(!quiz&&kind==='reading'){attempt.hint=true;onChange()}
    say();
  },kind==='reading'?'':'rd-speaker');
  if(kind!=='reading')repeat.setAttribute('aria-label','Повторить задание');
  const label=node('p','','rd-result');
  label.setAttribute('role','status');
  const actions=row();
  const reveal=()=>{
    pet.react('think');
    attempt.hint=true;onChange();
    correct.classList.add('rd-highlight');
    label.textContent='Вот подсказка · '+x;
    play(audioOf(x));
  };
  const hint=btn('💡 Подсказка',reveal);
  const helper=kind==='reading'?row(repeat,hint):row(hint);
  let correct,done=false;
  for(const option of choicesFor(x,quiz)){
    const b=btn('',()=>{
      if(done)return;
      if(option!==x){
        pet.react('think');
        attempt.wrong++;onChange();
        b.disabled=true;label.textContent='Попробуй ещё!';
        if(attempt.wrong>=2)reveal();
        else play('frazy/logopediya-gs-podumaj-ewyo',...clips);
        return;
      }
      done=true;
      const again=!quiz&&learnedAgain(plan,x,attempt);
      pet.react(again?'cuddle':'wave');
      updatePrompt=null;
      for(const tile of tiles.children)tile.disabled=true;
      b.classList.add('rd-correct');
      label.textContent=again?'«'+x+'» без подсказки!':'Верно! '+x;
      play(audioOf(x),'frazy/verno');
      helper.hidden=true;
      repeat.disabled=true;
      if(kind!=='reading')prompt.textContent=x;
      onFinish(actions);
      actions.querySelector('button')?.focus({preventScroll:true});
    },'rd-choice');
    b.setAttribute('aria-label',option);
    if(kind==='reading')b.append(picture(option));else b.textContent=option;
    tiles.append(b);
    if(option===x)correct=b;
  }
  const count=row(node('strong',index+1+' из '+total),...Array.from({length:total},(_,i)=>node('span',i<index?'★':'●',i<=index?'rd-star':'')));
  count.classList.add('rd-count');
  render(title,count,append('div','rd-scene',pet,prompt),tiles,label,helper,actions);
  if(attempt.hint){correct.classList.add('rd-highlight');label.textContent='Подсказка · '+x}
  updatePrompt=()=>{
    repeat.hidden=muted;
    if(kind!=='reading'){
      if(muted){
        if(!attempt.visual){attempt.visual=true;onChange()}
        prompt.replaceChildren(node('p','Найди такую же карточку'),x);
      }else prompt.replaceChildren(repeat);
    }else if(!quiz)prompt.textContent=x;
    if(!quiz&&kind==='reading')play('actions/najminakartinu');
    else say();
  };
  updatePrompt();
}
function question(){
  const a=plan.active;
  const i=a.results.length,x=a.tasks[i],k=kindOf(x);
  const texts={letters:'Найди букву',syllables:'Найди слог',reading:'Найди картинку'};
  const clips=k==='reading'?[audioOf(x)]:[k==='letters'?'actions/naidibukvu':'actions/poprobuietotslog',audioOf(x)];
  challenge({x,title:texts[k],index:i,total:3,clips,attempt:a,onChange:persist,onFinish:actions=>{
    const before=plan.unlocked||0;
    if(answer(plan,today())){
      persist();
      document.dispatchEvent(new window.CustomEvent('lesson:solved',{detail:a.level}));
      window.BukwoshaTropa?.step('play');emit('reading_complete');
      actions.append(main('Готово →',()=>finish(before)));
    }else{
      persist();actions.append(main('Дальше →',question));
    }
  }});
}
function finish(before){
  const n=badges(plan),last=plan.history[0];
  const proud=last.results.some(r=>r.again);
  const pet=cat(proud||bond(plan)>=2?'cuddle':'wave');
  const art=append('div','rd-preview',append('div','rd-invite',
    n>before?append('strong','rd-unlock',prizeIcon(n-1),'Новое умение! '+perks[n-1]):node('strong',proud?memoryLine(plan):'Три карточки собраны!'),
    node('p',last.results.map(r=>r.x).join(' · '),'rd-samples'),
    main('К книжке →',()=>book(0,bookWords(plan)))),pet);
  const actions=row(link('Моя тетрадь',route+'#paper'),link('Дневник','/otchet/'));
  if(n)actions.prepend(ability(0,()=>{pet.react('read');play(...last.results.map(r=>audioOf(r.x)))}));
  render('Молодец!',art,actions,note(recommendation(plan)),
    row(link('Следующее занятие',route),link('К котёнку','/kot/')));
}

function quiz(slug){
  const [title,list]=tales[slug];
  const full=link('Читать целиком','/skazki/po-slogam/'+slug+'/');
  let index=0,clean=0;
  function ask(){
    const [num,line,label,x]=list[index];
    const attempt={hint:false,wrong:0};
    challenge({x,title:label,index,total:list.length,quiz:true,line,attempt,
      clips:['skazki/'+slug+'/'+String(num).padStart(2,'0'),'actions/najminakartinu'],onChange:()=>{},
      onFinish:actions=>{
        if(!attempt.wrong&&!attempt.hint)clean++;
        if(++index<list.length){actions.append(main('Дальше →',ask));return}
        plan.quizzes[slug]={day:today(),clean,total:index};
        plan.shared={type:'story',title};
        persist();window.BukwoshaTropa?.step('read');emit('reading_story_done');
        actions.append(main('Все герои найдены!',()=>render(title,cat('wave'),note('Ты помог котёнку найти всех героев!'),row(full,link('Ещё сказки',route)))));
      }});
  }
  render(title,append('div','rd-preview',append('div','rd-invite',note('Послушай сказку и покажи, о ком она.'),main('Начать →',ask)),cat()),row(full));
}

let zoom=false,shine=false;
function book(i=0,words=plan.book){
  if(!words.length){
    if(!plan.history.length)return empty();
    words=bookWords(plan);
  }
  const x=words[i],[slug,start,end]=stories[x];
  const pet=cat();
  const page=append('div','rd-book',append('div','rd-picture',pet,img('words/'+slug)));
  const cards=words===plan.book?plan.bookCards||[]:plan.history[0].results.map(r=>r.x);
  const say=()=>{pet.react('read');play(audioOf(x))};
  const word=btn('',say,'rd-word');
  word.setAttribute('aria-label','Послушать слово '+x);
  const known=new Set([...cards,...plan.history.flatMap(h=>h.results.map(r=>r.x))]);
  const opening=node('p',start);
  if(start.startsWith('Ну ')&&known.has('НУ')){
    const syllable=node('span','Ну');
    opening.replaceChildren(syllable,start.slice(2));
  }
  const refresh=()=>{
    word.replaceChildren();
    for(let j=0;j<x.length;){
      const part=[x,x.slice(j,j+2),x[j]].find(t=>known.has(t)&&x.startsWith(t,j));
      word.append(node('span',part||x[j],part&&shine?'rd-known':''));
      j+=part?.length||1;
    }
    page.classList.toggle('rd-large',zoom);
    opening.firstElementChild?.classList.toggle('rd-known',shine);
  };
  refresh();
  page.append(opening,word,node('p',end));
  const controls=row(btn('🔊 Слово',say));
  function toggle(index,value,change){
    const b=ability(index,()=>{
      value=!value;change(value);b.setAttribute('aria-pressed',String(value));
      refresh();pet.react(value?'wave':'read');
    });
    b.setAttribute('aria-pressed',String(value));controls.append(b);
  }
  if(badges(plan)>=2)toggle(1,zoom,v=>zoom=v);
  if(badges(plan)>=3)toggle(2,shine,v=>shine=v);
  const nav=row();
  if(i)nav.append(btn('← Назад',()=>book(i-1,words)));
  nav.append(node('strong',(i+1)+' / '+words.length));
  if(i<words.length-1)nav.append(main('Дальше →',()=>book(i+1,words)));
  else nav.append(main('На полку →',()=>{
    plan.book=words;
    plan.bookCards=cards;
    plan.shared={type:'book'};
    if(!persist())return;
    const shelf=read('shelf');
    const first=!shelf[route];
    shelf[route]='Моя первая книжка';
    if(!save('shelf',shelf))return;
    window.BukwoshaTropa?.step('read');
    emit('reading_book_done');
    const shelfLink=link('К полке в комнате','/kot/?shelf'),pet=cat('cuddle');
    render('Книжка на полке!',pet,row(shelfLink,link('Ещё занятие',route),btn('Печать книжки',()=>printBook(words,cards))));
    if(first)toShelf(pet,shelfLink);
  }));
  const extra=row(btn('Печать книжки',()=>printBook(words,cards)));
  if(plan.book.length&&plan.history.length&&words.join()!==bookWords(plan).join())extra.append(btn('По новым карточкам',()=>book(0,bookWords(plan))));
  render('Поход котёнка',page,nav,controls,note('Взрослый читает строчки, ребёнок ищет знакомые буквы и слоги. Нажмите на крупное слово, чтобы его послушать.'),row(...cards.map(c=>btn(c,()=>play(audioOf(c))))),extra);
}
function empty(){
  render('Соберём первую книжку?',cat(),note('Пройди три карточки. Котёнок подберёт историю и лист для печати.'),link('Начать занятие',route,'rd-go'));
}
async function printPage(page){
  const paper=append('div','rd-print',page);
  document.body.append(paper);
  try{
    await Promise.all([...paper.querySelectorAll('img')].map(e=>e.decode()));
    await document.fonts.ready;
    document.body.classList.add('rd-printing');
    window.print();
  }catch{status.textContent='Не удалось загрузить картинки для печати.'}
  finally{document.body.classList.remove('rd-printing');paper.remove()}
}
function printBook(words,cards){
  const sheets=append('div','rd-cuts',append('section','',img('tropa/tropa-prop-book'),node('h2','Поход котёнка'),note('Моя первая книжка · Буквоша'),node('p',cards.join(' · '))));
  for(const x of words){
    const [slug,first,last]=stories[x];
    sheets.append(append('section','',img('words/'+slug),node('p',first),node('strong',x),node('p',last)));
  }
  printPage(sheets);
}
function paper(){
  const entry=plan.history[0];
  if(!entry)return empty();
  const page=append('div','rd-sheet',node('h2','Мои карточки · '+entry.day.split('-').reverse().join('.')),
    note('Обведи образец. Найди такой же справа и обведи в кружок.'));
  const set=new Map();
  for(const {x} of entry.results){
    const item=worksheet(x);set.set(item.url,item);
    const line=append('div','rd-line',node('strong',x));
    for(const option of choicesFor(x,false))line.append(node('span',option));
    page.append(line);
  }
  const missed=entry.results.filter(r=>r.wrong||r.hint).map(r=>r.x);
  page.append(note(missed.length?'Завтра повторим · '+missed.join(', '):'Закрой образцы слева и прочитай карточки ещё раз.'),note('Нарисуй свою картинку к любой карточке.'),node('div','','rd-draw'));
  const add=btn('Добавить в «Мою тетрадь»',()=>{
    const basket=read('basket',[]);
    for(const item of set.values())if(!basket.some(b=>b.url===item.url))basket.push(item);
    if(save('basket',basket))add.textContent='✓ Листы добавлены';
  });
  render('Тетрадь занятия',row(main('Печать листа А4',()=>printPage(page.cloneNode(true)))),page,
    node('h2','Ещё по этой теме'),row(...[...set.values()].map(s=>link(s.title,s.url))),row(add,link('Моя тетрадь','/pechat/')));
}
if(has(tales,params.get('tale')))quiz(params.get('tale'));
else if(location.hash==='#read')book();
else if(location.hash==='#paper')paper();
else intro();
if(location.hash!=='#paper'){
  if(!document.hidden)meet();
  else document.addEventListener('visibilitychange',()=>{if(!document.hidden)meet()},{once:true});
}
window.addEventListener('hashchange',()=>location.reload());
