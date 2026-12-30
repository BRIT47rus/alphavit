import {read,write,progress,profile,currentProfile,suffix} from '/kot/src/book.js';
import {adventureKey as key,adventureGuests,metOnMap} from '/kot/src/map-friends.js';
import {readingPet} from '/kot/src/reader-pet.js';
import {putOnShelf,gardenKeepsakes} from '/kot/src/garden-keepsakes.js';
import {unopened} from '/kot/src/site-post.js';
import {tales,pictures,audioOf,alphabet} from './reading-plan.js';
import {today,lessonAward} from './reading-diary.js';
import {places,restore,finish,daily,path,neighbors,hint,pushaVisit,gardenWords,magicWords} from './adventure-plan.js';
import {gardenScene} from './word-garden.js';
import {gardenVisit} from './garden-visit.js';
import {toWindow} from './keepsake-flight.js';
import {animateMap} from './adventure-motion.js';
import {practiceLetters,practiceTarget} from './lesson-practice.js';
import {beginMagic} from './garden-magic.js';

const root=document.querySelector('[data-adventure]');
const practiceEntry=location.hash.startsWith('#povtor-');
document.addEventListener('pet:earn',lessonAward);
let plan=restore(read(key));
const names=['Пуша','Бублик','Рыжуля','Лёдик','Умка'];
function guest(i){
  const photo=new Image();
  photo.src='/kot/assets/reader/cast/'+['Pusha','Bublik','Ryzhulya','Lyodik','Umka'][i]+'.webp';
  photo.alt=names[i];
  return photo;
}
const prompts=['Найди букву З','Собери слог ЗА','Собери слово ЗАЯЦ','Проведи Пушу домой',
  'Собери предложение','Узнай героя сказки','Раскрась воздушного змея','Зажги три звезды'];
const captions=['Пуша заблудился в лесу. С какой буквы начинается слово «заяц»?',
  'Речка унесла доски. Положи по букве на каждую дощечку.',
  'В деревне потерялась табличка на домике. Верни буквы на место.',
  'Нажимай на соседнюю плитку, чтобы Пуша дошёл до домика.',
  'Бублик везёт слова. Поставь вагончики по порядку.',
  'Рыжуля читает «Репку». Послушай и выбери картинку.',
  'Лёдик запускает змея. Выбери краску и закрась четыре лоскутка.',
  'Умка ищет буквы на небе. Слушай и нажимай на звёзды.'];
const victories=['Лес подрос! Теперь Пуша видит речку.','Мост готов! На том берегу виднеется деревня.',
  'На домике снова есть табличка! Осталось пройти по тропинке.','Пуша дома! В окнах зажёгся свет.',
  'Бублик привёз слова на станцию!','Рыжуля узнала героя!','Змей Лёдика взлетел!','Все звёзды Умки светятся!'];
const loc=id=>id<3?id:id-1;
const node=(tag,cls='',...children)=>{
  const n=document.createElement(tag);n.className=cls;n.append(...children);return n;
};
const div=(cls,...children)=>node('div',cls,...children);
const row=(...children)=>div('aj-row',...children);
const note=text=>node('p','',text);
function button(text,action,cls=''){
  const b=node('button','mw-btn '+cls,text);b.type='button';b.onclick=action;return b;
}
function link(text,href){
  const a=node('a','mw-btn',text);a.href=href;return a;
}
function image(file,alt=''){
  const img=new Image();img.src='/img/'+file+'.webp';img.alt=alt;return img;
}
function shuffle(items){
  const a=[...items];
  for(let i=a.length-1;i>0;i--){
    const k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]];
  }
  return a;
}
const status=note(''),warning=note(''),content=div('aj-content');
status.setAttribute('role','status');warning.setAttribute('role','alert');
function save(activity='map'){
  if(currentProfile()!==profile){location.reload();return}
  write(key,plan);
  document.dispatchEvent(new window.Event('family:progress'));
  write('petLast',activity);
  if(plan.garden.flower)putOnShelf();
  warning.textContent=JSON.stringify(read(key))===JSON.stringify(plan)?'':'Память браузера недоступна. После закрытия страницы прогресс может потеряться.';
}
const voice=new Audio();
let muted=read('readerMuted',false),ticket=0,repeat,move;
function stop(){
  ticket++;voice.onended=voice.onerror=null;voice.pause();
}
function say(...files){
  stop();
  if(muted)return;
  const id=ticket;
  function fail(){if(id===ticket)status.textContent='Не слышно запись? Нажми на подсказку.'}
  function next(){
    if(id!==ticket||!files.length)return;
    voice.src='/audio/'+files.shift()+'.mp3';voice.onended=next;voice.onerror=fail;
    voice.play().catch(fail);
  }
  next();
}
const sound=button('',()=>{
  stop();muted=!muted;write('readerMuted',muted);audioLabel();
  repeat?.();
});
function audioLabel(){
  sound.textContent=muted?'🔇':'🔊';
  sound.setAttribute('aria-label',muted?'Включить звук':'Выключить звук');
}
audioLabel();
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('storage',e=>{
  if(!e.key||e.key===key+suffix||currentProfile()!==profile)location.reload();
});
window.addEventListener('keydown',e=>{
  if(move&&e.key.startsWith('Arrow')&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();move(e.key);
  }
});
const nav=row(),head=node('h1');
let leaveMap;
head.tabIndex=-1;
root.replaceChildren(nav,warning,content);
function screen(title,home,...items){
  leaveMap?.();leaveMap=null;
  stop();repeat=move=null;status.textContent='';
  head.textContent=title;
  nav.replaceChildren(home?link('← Главная','/'):button('← Карта',()=>map()),sound);
  if(practiceEntry)nav.insertBefore(link('К подборке','/podbor/#lesson'),sound);
  nav.className='aj-row aj-nav';
  content.replaceChildren(head,...items,status);
  if(!home||root.getBoundingClientRect().top<0){
    head.focus({preventScroll:true});root.scrollIntoView({block:'start'});
  }
}
function landscape(next){
  const scene=div('aj-map');
  scene.dataset.stage=plan.stage;
  if(plan.stage>0&&plan.stage<4)scene.append(div('aj-grown'));
  const wide=[[2.15,6.9],[6.05,6.55],[10,6.83],[14,6.5],[13,2.45],[8,2.38],[3,2.57]];
  const tall=[[2.12,11.75],[6.4,11.65],[6.5,8.46],[2.05,8.4],[2,5.13],[6.5,5.15],[4.6,1.95]];
  places.forEach((name,i)=>{
    const id=i===2&&plan.stage>=3?3:i>2?i+1:i;
    const active=i===loc(next),done=id<4?plan.stage>id:plan.done.includes(id);
    const short=['Лес букв','Мост слогов','Деревня','Поезд','Замок','Остров','Звёзды'][i];
    const b=button('',()=>launch(id),'aj-place');
    b.setAttribute('aria-label',name);
    for(const [k,n] of Object.entries({x:wide[i][0]/16,y:wide[i][1]/10,u:tall[i][0]/9,v:tall[i][1]/15}))b.style.setProperty('--'+k,n*100+'%');
    b.append(node('span','',done?'✓ ':'',node('b','aj-long',name),node('b','aj-short',short)));
    if(active)b.classList.add('aj-active');
    scene.append(b);
  });
  return scene;
}
function map(message=''){
  const day=today(),bonus=daily(day),stage=plan.stage,home=stage===4,next=home?bonus:stage;
  const count=adventureGuests.filter(id=>metOnMap(id,plan)).length;
  const intro=div('aj-intro',image('adventure/'+(home?'photo':'pusha'),home?'Пуша у дома':'Пуша'),
    div('aj-copy',node('strong','',home?'Сегодня · '+places[loc(next)]:'Дорога домой · '+(stage+1)+' из 4'),
      note(message||(home?(plan.daily===day?'Сегодня уже сыграли. Можно ещё раз!':captions[next]):stage?captions[stage]:'Пуша заблудился в лесу. Поможем зайчонку?'))),
    button(home?prompts[next]:stage?'Дальше →':'Помочь Пуше →',()=>launch(next),'aj-go'));
  const bottom=row(link('Друзья в комнате','/kot/?adventure=friends'),link('Другие прогулки','/kot/?adventure=map'),link('Читать с котёнком','/skazki/moya-kniga/'));
  const links=row();
  if(home)links.append(button(pushaVisit(plan).title,()=>pushaHouse()),button('Повторить главу',()=>launch(0,true)));
  else links.append(button((plan.daily===day?'✓ ':'')+'Сегодня · '+places[loc(bonus)],()=>launch(bonus)));
  links.append(button('🌱 Сад слов',()=>gardenHome()));
  links.append(button('✨ Оживи слово',()=>magic()));
  const scene=landscape(next),toggle=button('',null);
  screen('Приключения Буквоши',true,intro,scene,links,note('Друзья на карте · '+count+' из 5'),bottom);
  nav.insertBefore(toggle,sound);
  leaveMap=animateMap(scene,stage,toggle,read('adventureStill',false),still=>write('adventureStill',still));
}
const starStory='/poleznoe/zvezda-dlya-pushi/#star-story';
function housePicture(built){
  const picture=div('aj-house',image('adventure/photo','Пуша у домика'));
  if(built){
    const fence=div('aj-fence');
    fence.setAttribute('aria-hidden','true');
    for(let i=0;i<7;i++){
      const plank=node('i');
      plank.style.animationDelay=i*85+'ms';
      fence.append(plank);
    }
    const star=link('★',starStory);
    star.className='aj-star';star.setAttribute('aria-label','Открыть сказку «Звезда для Пуши»');
    picture.append(fence,star);
  }
  return picture;
}
function printHouse(){
  const sheet=node('section','aj-print',node('h2','','Домик Пуши'),image('adventure/photo','Пуша у дома'),
    note('Обведи одинаковое начало двух слов.'),node('strong','','ЗАЯЦ　ЗАБОР'),
    note('Дорисуй забор и звезду для Пуши.'),div('aj-sketch'));
  document.body.append(sheet);
  try{window.print()}finally{sheet.remove()}
}
function pushaHouse(){
  const {home,built}=pushaVisit(plan);
  if(!home)return map();
  if(!built){
    screen('Письмо от Пуши',false,housePicture(false),
      note('Помнишь наш мост? Давай из тех же букв построим забор для моего сада.'),
      button('Построить забор',()=>buildFence(),'aj-go'));
    return;
  }
  const story=link('Читать «Звезду для Пуши»',starStory);
  story.classList.add('aj-go');
  screen('ЗА + БОР = ЗАБОР',false,housePicture(true),note('Спасибо! Морковка под защитой. А в небе что-то блестит…'),
    row(story,button('🌱 Сад слов',()=>gardenHome(),'aj-go')),
    row(button('Сыграть ещё',()=>buildFence()),button('Распечатать открытку',printHouse),link('Итоги для родителей','/otchet/')));
}
function printGarden(scene,title,items){
  // Keep the loaded illustration and its SVG definitions together while printing.
  const marker=document.createComment('garden');
  scene.replaceWith(marker);
  const sheet=node('section','aj-print',node('h2','',title),scene,...items);
  document.body.append(sheet);
  try{window.print()}finally{marker.replaceWith(scene);sheet.remove()}
}
function openGardenPage(title,listen,...items){
  screen(title,false,...items);
  nav.firstChild.replaceWith(button('← В сад',()=>gardenHome()));
  repeat=listen;listen?.();
}
function magic(word,quiet=false){
  beginMagic(plan,word,quiet,{
    node,row,button,link,say,shuffle,today,save:()=>save('garden'),home:()=>gardenHome(),
    still:()=>read('adventureStill',false),
    open:(title,listen,silent,view)=>{
      openGardenPage(title,silent?null:listen,view);
      repeat=listen;
    }
  });
}
function gardenHome(fresh,entry='',firstTime=false){
  const garden=plan.garden,count=garden.results.length,total=gardenWords.length;
  const known=gardenWords.slice(0,count);
  const caption=note(fresh?.message||(count?'Коснись картинки. Кто оживёт?':'Погладь Пушу и собери слово МАК. На полянке распустится цветок!'));
  caption.setAttribute('role','status');
  const scene=gardenScene(garden,fresh?.id,id=>{
    const word=known.find(w=>w.id===id);
    caption.textContent=word?word.parts.join('')+' · '+word.message:'Пуша рад тебе! ♥';
    say('words/'+(word?id:'zajka'));
  });
  for(const tap of scene.querySelectorAll('.wg-touch')){
    tap.setAttribute('aria-label','Оживить · '+tap.getAttribute('aria-label'));
  }
  const items=[scene,caption],actions=row();
  if(count<total){
    const label=garden.part||garden.helped?'Продолжить':count?'Дальше →':'Собрать слово';
    actions.append(button(label,()=>gardenPlay(count),'aj-go'));
  }
  actions.append(button('✨ Оживи слово',()=>magic()));
  if(known.some(w=>w.id==='luna')){
    actions.append(button(garden.night?'☀️ День':'🌙 Ночь',()=>{
      garden.night=!garden.night;save('garden');gardenHome();
    }));
  }
  const {actions:visit,readBook,resumeBook}=gardenVisit(garden,{node,row,note,button,link,open:openGardenPage,home:()=>gardenHome(),save:()=>save('garden'),say,print:printGarden});
  if(entry==='#rostok'&&gardenKeepsakes(garden).book)return readBook();
  if(entry==='#skazka'&&garden.page>0&&garden.page<4)return resumeBook();
  if(count===total)items.push(visit,actions);
  else if(count>=2)items.push(actions,visit);
  else items.push(actions);
  if(count){
    const rewards=gardenKeepsakes(garden);
    const arriving=firstTime&&fresh?.id===rewards.flower;
    toWindow(scene,rewards.flower,arriving);
    if(arriving)caption.textContent+=' Посмотри на окно котёнка!';
    const waiting=rewards.parcel&&unopened().includes('garden-quest');
    const roomLink=waiting?link('🎁 Открыть посылку','/kot/?mail=garden-quest'):
      link('🏠 К котёнку','/kot/');
    actions.append(roomLink);
    const album=row(...known.map((w,i)=>button(w.parts.join(''),()=>gardenPlay(i))));
    album.classList.add('wg-album');
    const print=()=>printGarden(scene,'Мой сад слов',[
      note('Найди на рисунке всё, что сможешь прочитать.'),
      node('strong','',known.map(w=>w.parts.join('')).join('  ·  ')),
      note('Нарисуй, что ещё могло бы появиться в саду Пуши.'),div('aj-sketch')]);
    const extra=node('details','wg-extras',node('summary','','Повторить слова и распечатать'),album,
      row(button('Распечатать сад',print),link('Итоги для родителей','/otchet/')));
    items.push(extra);
  }
  screen((count===total?'Сад расцвёл!':'Сад слов')+' · '+count+' из '+total,false,...items);
  if(fresh){
    repeat=()=>say('words/'+fresh.id,'frazy/verno');
    repeat();
  }
}
function gardenPlay(index,quietStart=false){
  const word=gardenWords[index],{parts}=word,garden=plan.garden;
  const replay=index<garden.results.length;
  // During practice keep the unfinished new word and the original results intact.
  const round=replay?{part:0,helped:false}:garden;
  const tiles=shuffle(parts);
  if(tiles.every((x,i)=>parts[i]===x))tiles.reverse();
  const slots=row(...parts.map((x,i)=>node('b','aj-slot'+(i<round.part?' aj-filled':''),i<round.part?x:'·')));
  const choices=row(),listen=()=>say('actions/soberislovo','words/'+word.id);
  function help(){
    round.helped=true;
    if(!replay)save('garden');
    const next=parts[round.part];
    practiceTarget(next,true,word.id);
    for(const tile of choices.children)tile.classList.toggle('aj-hint',tile.textContent===next);
    status.textContent='Нажми на «'+next+'».';
    say(audioOf(next));
  }
  for(const x of tiles){
    const tile=button(x,()=>{
      if(x!==parts[round.part])return help();
      const slot=slots.children[round.part++];
      slot.textContent=x;slot.classList.add('aj-filled');
      tile.disabled=true;tile.classList.remove('aj-hint');
      status.textContent='';
      if(round.part<parts.length){
        if(!replay)save('garden');
        say(audioOf(x));return;
      }
      if(!round.helped)practiceTarget(x,false,word.id);
      if(!replay){
        garden.results.push(round.helped?'helped':'solo');
        garden.dates.push(today());
        garden.part=0;garden.helped=false;
      }
      if(word.id==='luna')garden.night=true;
      save('garden');
      if(word.id==='mak')document.dispatchEvent(new window.CustomEvent('lesson:solved',{detail:'mak'}));
      gardenHome(word,'',!replay);
    },'aj-letter');
    tile.disabled=parts.slice(0,round.part).includes(x);
    choices.append(tile);
  }
  openGardenPage('Собери слово',quietStart?null:listen,node('strong','wg-word',parts.join('')),slots,choices,
    row(button(quietStart?'▶ Слушать':'Повторить',listen),button('💡 Подсказка',help)));
  repeat=listen;
}
function buildFence(){
  const choices=row(),target=node('strong','aj-word','… БОР');
  let correct;
  function help(){
    if(!plan.fence){plan.fence='hint';save()}
    status.textContent='З и А вместе дают ЗА.';
    correct.classList.add('aj-hint');
    say('slogi/za');
  }
  for(const syllable of shuffle(['ЗО','АЗ','ЗА'])){
    const choice=button(syllable,()=>{
      if(syllable!=='ЗА'){choice.disabled=true;help();return}
      // Replaying the chapter must not overwrite the first result.
      if(!pushaVisit(plan).built){
        plan.fence=plan.fence==='hint'?'helped':'solo';
        save();
      }
      pushaHouse();
      say('slogi/za','words/zabor','frazy/verno');
    },'aj-letter');
    if(syllable==='ЗА')correct=choice;
    choices.append(choice);
  }
  const listen=()=>say('actions/soberislovo','words/zabor');
  screen('Забор для Пуши',false,housePicture(false),note('Выбери первый слог.'),target,choices,
    row(button('Повторить',listen),button('💡 Подсказка',help)));
  repeat=listen;
  listen();
}
function win(id,replay=false){
  const day=today(),first=plan.date!==day,advance=id===plan.stage&&id<4;
  plan=finish(plan,id,day);save();
  window.BukwoshaJourney?.passport();
  if(first)window.BukwoshaTropa?.step('play');
  const actions=row(button('На карту',()=>map(),id<3?'':'aj-go'));
  const gift=div('aj-gift');
  if(id===3){
    actions.append(button(pushaVisit(plan).title,pushaHouse),link('Сказка «Звезда для Пуши»',starStory));
    gift.append(housePicture(pushaVisit(plan).built),note('Фотография Пуши теперь в комнате Буквоши.'));
    actions.prepend(link('Посмотреть фото','/kot/?shelf'));
  }else{
    if(id===0||id===1){
      const view=div('aj-change aj-change-'+id,readingPet('wave'));
      if(id===1)view.append(row(node('b','aj-slot','З'),node('b','aj-slot','А')));
      gift.append(view);
    }else if(id>=4)gift.append(div('aj-reunion',readingPet('wave'),guest(id-3)));
    else gift.append(readingPet('wave'));
    if(id<3&&(advance||replay))actions.prepend(button('Дальше →',()=>launch(id+1,replay),'aj-go'));
    else actions.append(button('Ещё раз',()=>launch(id)));
  }
  if(id>=3){
    gift.append(note(names[id-3]+' теперь может прийти в гости.'));
    actions.append(link('Позвать в гости','/kot/?adventure=friends'));
  }
  screen(victories[id],false,gift,actions);
  say(...(id===1?['slogi/za']:id===2?['words/zayaz']:id===4?['actions/kot_pet_moloko']:[]),'frazy/verno');
}
function launch(id,replay=false,quietStart=false){
  if(id<4&&id>plan.stage){
    screen(places[loc(id)],false,image('adventure/pusha'),note('Сначала поможем Пуше. '+captions[plan.stage]),
      row(button(prompts[plan.stage],()=>launch(plan.stage),'aj-go')));
    return;
  }
  const board=div('aj-board'),tools=row(),pet=readingPet('think');
  const line=note(captions[id]);
  const scene=div('aj-scene',pet,line);
  scene.append(id<4?image('adventure/pusha'):guest(id-3));
  screen(prompts[id],false,scene,board,tools);
  const solved=()=>win(id,replay);
  let answer,hinted=false;
  const letterRound=[0,1,2,7].includes(id);
  function reveal(){
    if(!answer)return;
    if(letterRound&&!hinted){
      hinted=true;
      practiceTarget(answer.textContent,true);
    }
    answer.classList.add('aj-hint');
    status.textContent='Вот сюда!';
  }
  function accepted(target){
    if(letterRound&&!hinted)practiceTarget(target,false);
    hinted=false;
  }
  function wrong(){
    status.textContent='Попробуй ещё раз';pet.react('think');
    say('frazy/logopediya-gs-podumaj-ewyo');reveal();
  }
  function controls(play,show=reveal,quiet=false){
    repeat=play;
    tools.append(button(quiet?'▶ Слушать':'Повторить',play),button('💡 Подсказка',show));
    if(!quiet)play();
  }
  const main=id<4&&id===plan.stage;
  if(id===3){
    let pos=main?plan.pos:0;
    const grid=div('aj-maze');board.append(grid);
    function go(i){
      if(!neighbors(pos).includes(i))return;
      if(i===24)return solved();
      pos=i;
      if(main){plan.pos=pos;save()}
      draw();status.textContent='';
      grid.children[pos].focus({preventScroll:true});
    }
    function draw(){
      grid.replaceChildren();
      const near=neighbors(pos);
      for(let i=0;i<25;i++){
        if(!path.includes(i)){grid.append(div('aj-tree','🌲'));continue}
        const here=i===pos;
        const b=button(here?image('adventure/pusha'):i===24?'🏡':near.includes(i)?'●':'',()=>go(i),'aj-cell');
        const dir=({'1':'вправо','-1':'влево','5':'вниз','-5':'вверх'})[i-pos];
        b.setAttribute('aria-label',here?'Пуша':near.includes(i)?'Шаг '+dir:i===24?'Дом':'Тропинка');
        b.disabled=!near.includes(i)&&!here;
        if(here)b.classList.add('aj-here');
        if(i===hint(pos))answer=b;
        grid.append(b);
      }
    }
    draw();
    move=key=>go(pos+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[key]||0));
    controls(()=>{say('actions/nazhmisyuda');reveal()});
    tools.append(button('↺ Сначала',()=>{if(main){plan.pos=0;save()}launch(id,replay)}));
    return;
  }
  if(id===6){
    const colors=['Синий','Зелёный','Жёлтый','Оранжевый'];
    const kite=div('aj-kite'),paints=row(),filled=new Set();
    let color=0;
    function select(i){
      color=i;
      [...paints.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
    }
    colors.forEach((name,i)=>{
      const b=button('',()=>select(i),'aj-paint aj-c'+i);
      b.setAttribute('aria-label',name);paints.append(b);
      const tile=button('',()=>{
        filled.add(i);tile.className='mw-btn aj-tile aj-c'+color;
        tile.textContent='✓';status.textContent='Лоскутки · '+filled.size+' из 4';
        if(filled.size===4){
          stop();pet.react('wave');kite.classList.add('aj-fly');
          tools.replaceChildren(button('Готово →',solved,'aj-go'));
        }
      },'aj-tile');
      tile.setAttribute('aria-label','Лоскуток '+(i+1));kite.append(tile);
    });
    select(0);board.append(kite,paints);
    controls(()=>say('actions/narisui'),()=>{answer=[...kite.children].find((_,i)=>!filled.has(i));reveal()});
    return;
  }
  if(id===0||id===5||id===7){
    const miss=progress().miss;
    const stars=[...new Set([...practiceLetters(),...Object.keys(miss).filter(x=>x.length===1&&alphabet.includes(x)&&miss[x]>0)
      .sort((a,b)=>miss[b]-miss[a]),...'МАО'])].slice(0,3);
    const rounds=id===7?stars:id===5?tales.repka[1].map(t=>t[3]):['З'];
    let index=0;
    function ask(){
      const target=rounds[index],choices=row();
      const clips=['actions/naidibukvu',audioOf(target)];
      if(id===5){
        const [n,text,q]=tales.repka[1][index];
        line.textContent=text+' '+q;
        clips.splice(0,2,'skazki/repka/'+String(n).padStart(2,'0'),'actions/najminakartinu');
      }
      const label=node('strong','aj-word',id===5?'«Репка» · '+(index+1)+' из 3':'З · ЗАЯЦ');
      board.replaceChildren(label,choices);
      for(const x of shuffle(id===0?'СЗЭ':rounds)){
        const b=button(id===5?image('words/'+pictures[x],x):x,()=>{
          if(x!==target)return wrong();
          accepted(target);
          if(++index===rounds.length)return solved();
          status.textContent='Верно!';pet.react('wave');ask();
        },'aj-letter'+(id===7?' aj-star':''));
        if(x===target)answer=b;
        choices.append(b);
      }
      tools.replaceChildren();
      const quiet=quietStart&&index===0;
      if(quiet)label.textContent='1 из 3 · Найди '+target;
      controls(()=>{
        if(id===7)label.textContent=(index+1)+' из 3 · '+(muted?'Найди '+target:'Послушай букву');
        say(...clips);
      },reveal,quiet);
    }
    ask();return;
  }
  const train=id===4;
  const word=train?['КОТ','ПЬЁТ','МОЛОКО']:[...(id===1?'ЗА':'ЗАЯЦ')];
  const clips=train?['actions/soberipredlozhenie','actions/kot_pet_moloko']:
    id===1?['actions/poprobuietotslog','slogi/za']:['actions/soberislovo','words/zayaz'];
  const slots=row(),choices=row();
  slots.classList.add('aj-slots');
  if(id===1)slots.classList.add('aj-bridge');
  let part=main?plan.part:0;
  const options=shuffle(id===1?[...word,'О']:word);
  if(options.every((x,i)=>word[i]===x))options.reverse();
  board.append(node('strong','aj-word',word.join(train?' ':'')),slots,choices);
  function draw(){
    choices.replaceChildren();slots.replaceChildren();
    word.forEach((x,i)=>slots.append(node('b','aj-slot'+(i<part?' aj-filled':''),i<part?x:'·')));
    for(const x of options){
      const b=button(x,()=>{
        if(x!==word[part])return wrong();
        if(choices.querySelectorAll('button:enabled').length>1)accepted(x);
        if(++part===word.length)return solved();
        if(main){plan.part=part;save()}
        if(!train)say(audioOf(x));
        status.textContent='Верно!';pet.react('wave');draw();
      },train?'aj-wagon':'aj-letter');
      b.disabled=word.slice(0,part).includes(x);
      if(x===word[part])answer=b;
      choices.append(b);
    }
  }
  draw();controls(()=>say(...clips));
}
if(plan.garden.flower)putOnShelf();
// A direct link from the book or the diary can replay an unlocked word or
// resume the next one. It cannot skip a word or overwrite an earlier result.
const requestedWord=gardenWords.findIndex(w=>location.hash===(practiceEntry?'#povtor-':'#slovo-')+w.id);
const requestedMagic=magicWords.find(w=>location.hash===(practiceEntry?'#povtor-':'#')+w.id);
if(requestedMagic||location.hash==='#chudo')magic(requestedMagic,true);
else if(location.hash==='#povtor-zvezdy')launch(7,false,true);
else if(requestedWord>=0&&requestedWord<=plan.garden.results.length)gardenPlay(requestedWord,true);
else if(location.hash.startsWith('#slovo-'))gardenHome();
else if(location.hash==='#slovo'&&(plan.garden.part||plan.garden.helped))gardenPlay(plan.garden.results.length,true);
else if(['#rostok','#sad','#skazka','#slovo'].includes(location.hash))gardenHome(null,location.hash);
else if(location.hash==='#pusha')pushaHouse();
else map();
