import {read,write,progress,profile,currentProfile,suffix} from '/kot/src/book.js';
import {adventureKey as key,adventureGuests,metOnMap} from '/kot/src/map-friends.js';
import {readingPet} from '/kot/src/reader-pet.js';
import {tales,pictures,audioOf,alphabet} from './reading-plan.js';
import {today} from './reading-diary.js';
import {places,restore,finish,daily,path,neighbors,hint} from './adventure-plan.js';
import {animateMap} from './adventure-motion.js';

const root=document.querySelector('[data-adventure]');
let plan=restore(read(key));
const names=['Пуша','Бублик','Рыжуля','Лёдик','Умка'];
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
function save(){
  if(currentProfile()!==profile){location.reload();return}
  write(key,plan);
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
  if(home)links.append(button('Повторить главу',()=>launch(0,true)));
  else links.append(button((plan.daily===day?'✓ ':'')+'Сегодня · '+places[loc(bonus)],()=>launch(bonus)));
  const scene=landscape(next),toggle=button('',null);
  screen('Приключения Буквоши',true,intro,scene,links,note('Друзья на карте · '+count+' из 5'),bottom);
  nav.insertBefore(toggle,sound);
  leaveMap=animateMap(scene,stage,toggle,read('adventureStill',false),still=>write('adventureStill',still));
}
function win(id,replay=false){
  const day=today(),first=plan.date!==day,advance=id===plan.stage&&id<4;
  plan=finish(plan,id,day);save();
  window.BukwoshaJourney?.passport();
  if(first)window.BukwoshaTropa?.step('play');
  const actions=row(button('На карту',()=>map(),id<3?'':'aj-go'));
  const gift=div('aj-gift');
  if(id===3){
    actions.append(link('Сказка «Звезда для Пуши»','/poleznoe/zvezda-dlya-pushi/'));
    gift.append(image('adventure/photo','Пуша у своего дома'),note('Фотография Пуши теперь в комнате Буквоши.'));
    actions.prepend(link('Посмотреть фото','/kot/?shelf'));
  }else{
    if(id===0||id===1){
      const view=div('aj-change aj-change-'+id,readingPet('wave'));
      gift.append(view);
    }else gift.append(readingPet('wave'));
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
function launch(id,replay=false){
  if(id<4&&id>plan.stage){
    screen(places[loc(id)],false,image('adventure/pusha'),note('Сначала поможем Пуше. '+captions[plan.stage]),
      row(button(prompts[plan.stage],()=>launch(plan.stage),'aj-go')));
    return;
  }
  const board=div('aj-board'),tools=row(),pet=readingPet('think');
  const line=note(captions[id]);
  const scene=div('aj-scene',pet,line);
  if(id<4)scene.append(image('adventure/pusha'));
  screen(prompts[id],false,scene,board,tools);
  const solved=()=>win(id,replay);
  let answer;
  function reveal(){
    if(!answer)return;
    answer.classList.add('aj-hint');
    status.textContent='Вот сюда!';
  }
  function wrong(){
    status.textContent='Попробуй ещё раз';pet.react('think');
    say('frazy/logopediya-gs-podumaj-ewyo');reveal();
  }
  function controls(play,show=reveal){
    repeat=play;
    tools.append(button('Повторить',play),button('💡 Подсказка',show));
    play();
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
    const stars=[...new Set([...Object.keys(miss).filter(x=>x.length===1&&alphabet.includes(x)&&miss[x]>0)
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
          if(++index===rounds.length)return solved();
          status.textContent='Верно!';pet.react('wave');ask();
        },'aj-letter'+(id===7?' aj-star':''));
        if(x===target)answer=b;
        choices.append(b);
      }
      tools.replaceChildren();
      controls(()=>{
        if(id===7)label.textContent=(index+1)+' из 3 · '+(muted?'Найди '+target:'Послушай букву');
        say(...clips);
      });
    }
    ask();return;
  }
  const train=id===4;
  const word=train?['КОТ','ПЬЁТ','МОЛОКО']:[...(id===1?'ЗА':'ЗАЯЦ')];
  const clips=train?['actions/soberipredlozhenie','actions/kot_pet_moloko']:
    id===1?['actions/poprobuietotslog','slogi/za']:['actions/soberislovo','words/zayaz'];
  const slots=row(),choices=row();
  slots.classList.add('aj-slots');
  let part=main?plan.part:0;
  const options=shuffle(id===1?[...word,'О']:word);
  if(options.every((x,i)=>word[i]===x))options.reverse();
  board.append(node('strong','aj-word',word.join(train?' ':'')),slots,choices);
  function draw(){
    choices.replaceChildren();slots.replaceChildren();
    word.forEach((x,i)=>slots.append(node('b','aj-slot',i<part?x:'·')));
    for(const x of options){
      const b=button(x,()=>{
        if(x!==word[part])return wrong();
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
map();
