import {read} from '/kot/src/book.js';
import {adventureKey} from '/kot/src/map-friends.js';
import {gardenWords,restoreGarden} from './adventure-plan.js';

const seasons=[
  ['❄','Снежинки на усах!','☃️','Снеговик!'],
  ['🌸','Лепестки на лапках!','🐣','Цыплёнок!'],
  ['🌼','Ромашка за ушком!','🐝','Ж-ж-ж!'],
  ['🍁','Шуршим в листве!','🍄','Гриб под листом!']
];

export function seasonFor(month,setting){
  const preferred=['winter','spring','summer','autumn'].indexOf(setting);
  return seasons[preferred<0?Math.floor(((month+1)%12)/3):preferred];
}

// Keep the window in sync with the garden, including the family's weather choice.
export function windowScene(now,prefs={}){
  const hour=now.getHours(),season=seasonFor(now.getMonth(),prefs.season);
  const night=prefs.time==='night'||(prefs.time!=='day'&&(hour<7||hour>=20));
  const sky=night?'night':hour>=7&&hour<12?'morning':prefs.time!=='day'&&hour>=18?'evening':'day';
  const weather=['snow','rain','clear'].includes(prefs.weather)?prefs.weather:
    season===seasons[0]?'snow':season===seasons[3]?'rain':'clear';
  return {sky,weather};
}

function installWindow(hero,sceneChanged){
  const template=document.querySelector('#kitten-window');
  if(!template)return;
  const image=hero.querySelector('img'),pose=document.createElement('span');
  pose.className='pet-pose';
  const film=document.createElement('span');
  film.className='pet-film';film.setAttribute('aria-hidden','true');
  pose.append(film,image);
  hero.prepend(template.content.cloneNode(true));
  hero.querySelector('.pet-scenery').after(pose);

  // Only wake up at the next local hour. No clock ticks in a hidden tab.
  let wake;
  function update(){
    window.clearTimeout(wake);
    if(document.hidden)return;
    const now=new Date(),{sky,weather}=windowScene(now,read('climate'));
    if(hero.dataset.sky!==sky){
      hero.dataset.sky=sky;
      const reading=sky==='evening'||sky==='night';
      image.src=reading?'/kot/assets/reader/frame00.webp':'/img/cast/letter.webp';
      image.alt=reading?'Буквоша читает книгу':'Буквоша с буквой А';
      sceneChanged?.();
    }
    if(hero.dataset.weather!==weather)hero.dataset.weather=weather;
    const next=new Date(now);
    next.setMinutes(60,0,0);
    wake=window.setTimeout(update,next-now);
  }
  document.addEventListener('visibilitychange',update);
  for(const event of ['pageshow','storage','focus'])window.addEventListener(event,update);
  update();
}

// The insect lands on the kitten. The whole cat remains the target for
// the second tap, even if a child taps before the flight ends.
function playAtWindow(hero,slide,reduce,pause,perform){
  const cat=hero.closest('.pet-friend'),reply=hero.querySelector('.pet-reply');
  if(!cat||!slide||!reply)return;
  const guest=document.querySelector('#kitten-visitor')?.content.firstElementChild.cloneNode(true);
  if(!guest)return;
  const bug=guest.querySelector('svg');
  const trail=document.createElement('span'),prize=document.createElement('span');
  trail.className='pet-tracks';prize.className='pet-surprise';
  trail.setAttribute('aria-hidden','true');prize.setAttribute('aria-hidden','true');
  for(let i=0;i<3;i++)trail.append(document.createElement('i'));
  hero.append(prize);
  slide.append(trail,guest);
  let timer=0,flight,visible=true;
  const active=()=>visible&&!document.hidden&&slide.getAttribute('aria-hidden')!=='true';
  function mood(value,text='',label='Погладить Буквошу'){
    window.clearTimeout(timer);
    hero.dataset.mood=value;
    perform(value);
    reply.textContent=text;
    cat.setAttribute('aria-label',label);
  }
  function idle(){
    mood('idle');
    if(active()&&['evening','night'].includes(hero.dataset.sky)){
      timer=window.setTimeout(()=>mood('sleep','','Разбудить Буквошу'),4500);
    }
  }
  function reset(){
    const awake=active();
    hero.classList.toggle('pet-resting',!awake);
    if(!awake)flight?.cancel();
    if(!guest.hidden)idle();
  }
  document.addEventListener('visibilitychange',reset);
  new window.MutationObserver(reset).observe(slide,{attributes:true,attributeFilter:['aria-hidden']});
  if(window.IntersectionObserver)new window.IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;reset();
  }).observe(hero);
  reduce.addEventListener('change',()=>flight?.cancel());

  guest.onclick=()=>{
    pause();
    const start=!reduce.matches&&bug.animate&&bug.getBoundingClientRect();
    prize.textContent='';
    prize.classList.remove('pet-letter-badge');
    slide.classList.add('pet-seeking');
    mood('wonder','Ой!','Погладить Буквошу и открыть сюрприз');
    guest.hidden=true;
    bug.classList.add('pet-perch');hero.append(bug);
    cat.focus({preventScroll:true});
    if(!start)return;
    const end=bug.getBoundingClientRect();
    const dx=start.left+start.width/2-end.left-end.width/2;
    const dy=start.top+start.height/2-end.top-end.height/2;
    flight=bug.animate([
      {transform:'translate('+dx+'px,'+dy+'px) rotate(-25deg)'},
      {transform:'translate('+dx*.35+'px,'+(dy-4)+'px) rotate(25deg) scaleX(.67)',offset:.42},
      {transform:'translate(-22%,-47%) rotate(-12deg)',offset:.78},
      {transform:'none'}
    ],{duration:940,easing:'ease-in-out'});
  };
  cat.onclick=e=>{
    if(guest.hidden){
      flight?.cancel();
      bug.classList.remove('pet-perch');guest.append(bug);
      guest.hidden=false;slide.classList.remove('pet-seeking');
      const night=document.documentElement.classList.contains('theme-night');
      prize.textContent=night?'🌟':'🌺';
      mood('happy',night?'Звёздочка!':'Цветочек!');
    }else if(hero.dataset.mood==='sleep')mood('wink','Я тут!');
    else{
      const r=hero.getBoundingClientRect(),y=e.detail?(e.clientY-r.top)/r.height:.4;
      if(y<.27)mood('happy','Мур-р!');
      else if(y>.58)mood('five','Дай пять!');
      else mood('wink','Мяу! ♥');
    }
    timer=window.setTimeout(idle,1900);
  };
  return reset;
}

// Use the family's dated activity, including on the first day of a new year.
// Do not guess when an old save without dates was earned.
export function memoryFor({garden,marks,reader,story},now=new Date()){
  const day=offset=>{
    const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const saved=restoreGarden(garden);
  for(const [date,when] of [[day(0),'Сегодня'],[day(-1),'Вчера']]){
    if(story===date)return {text:when+' мы пополнили полку!',icon:'📖'};
    const word=gardenWords[saved.dates.lastIndexOf(date)];
    if(word)return {text:when+' мы собрали «'+word.parts.join('')+'»!',
      icon:{mak:'🌺',roza:'🌹',luna:'🌙',raduga:'🌈',sova:'🦉',oblako:'☁️'}[word.id]};
    const letter=!Array.isArray(marks)&&Object.keys(marks||{}).reverse().find(x=>/^[А-ЯЁ]$/.test(x)&&marks[x]===date);
    if(letter)return {text:when+' мы учили букву '+letter+'!',icon:letter,letter:true};
    if(Array.isArray(reader?.history)&&reader.history.some(entry=>entry?.day===date&&entry.results?.length))
      return {text:when+' мы читали вместе!',icon:'📖'};
  }
  return {text:'',icon:''};
}

// All poses are renders of the same rig. Wait for decoding before covering
// the poster, and ignore stale loads after a fast tap or a slide change.
function windowActor(hero,reduce){
  const clips={happy:'Joy',wink:'Shy',five:'Hello',wonder:'Surprise',sleep:'sleep'};
  let ticket=0,animation,previous='',morning=false;
  const film=()=>hero.querySelector('.pet-film');
  function stop(){
    ++ticket;
    animation?.cancel();animation=null;
    const target=film();
    if(target){target.style.cssText='';target.classList.remove('has-pose')}
    previous='';
  }
  async function show(name){
    if(previous===name)return;
    stop();
    const target=film();
    if(!name||!target||hero.classList.contains('pet-resting'))return;
    if(window.navigator.connection?.saveData&&name!=='sleep')return;
    const token=ticket;
    previous=name;
    const plate=new window.Image();
    plate.src='/img/cast/'+name+'.webp';
    try{await plate.decode()}catch{return}
    if(token!==ticket||!target.isConnected)return;
    target.style.backgroundImage='url("'+plate.src+'")';
    target.classList.add('has-pose');
    if(name==='gaze'||name==='sleep'){
      target.style.backgroundSize=name==='gaze'?'300% 300%':'100%';
    }else if(reduce.matches||!target.animate){
      target.style.backgroundPosition='45.454545% 0';
    }else{
      animation=target.animate([{backgroundPosition:'0% 0%'},{backgroundPosition:'109.090909% 0%'}],
        {duration:1850,easing:'steps(12,end)'});
      animation.onfinish=()=>{if(token===ticket)stop()};
    }
  }
  function perform(mood){
    if(!morning&&hero.dataset.sky==='morning'&&mood==='idle'&&!reduce.matches){
      morning=true;show('Stretch');return;
    }
    show(clips[mood]||'');
  }
  let frame=0;
  function follow(e){
    if(reduce.matches||document.hidden||e.pointerType!=='mouse'||!window.requestAnimationFrame)return;
    if(frame)window.cancelAnimationFrame(frame);
    frame=window.requestAnimationFrame(()=>{
      frame=0;
      if(hero.dataset.mood!=='idle'||hero.classList.contains('pet-resting')||
          !['morning','day'].includes(hero.dataset.sky)||previous==='Stretch')return;
      const r=hero.getBoundingClientRect();
      if(!r.width||r.bottom<0||r.top>window.innerHeight)return;
      const offset=x=>x<-.17?0:x>.17?100:50;
      const x=offset((e.clientX-r.left)/r.width-.54),y=offset((e.clientY-r.top)/r.height-.30);
      show('gaze');
      film().style.backgroundPosition=x+'% '+y+'%';
    });
  }
  document.addEventListener('pointermove',follow,{passive:true});
  document.addEventListener('pointerleave',()=>{if(previous==='gaze')stop()});
  reduce.addEventListener('change',()=>{stop();perform(hero.dataset.mood)});
  return perform;
}

export function playWithKitten(hero,hideout,reduce,pause=()=>{}){
  if(!hero||!hideout)return;
  hideout.hidden=false;
  const cat=hideout.querySelector('.pet-peek'),mini=cat.querySelector('.peek-cat');
  const message=hideout.querySelector('.peek-note');
  const slides=hero.closest('.rotator-slide');
  const perform=windowActor(hero,reduce);
  installWindow(hero,playAtWindow(hero,slides,reduce,pause,perform));
  let taps=0,timer=0,previous='';
  function refresh(){
    const {text:memory,letter,icon}=memoryFor({garden:read(adventureKey)?.garden,marks:read('bukwosha_treker'),
      reader:read('bukwosha_reading_v1'),story:read('petShelfDay','')});
    if(memory!==previous||!message.textContent){
      previous=memory;
      message.textContent=memory||'Ку-ку! Найдёшь меня?';
      const badge=hero.querySelector('.pet-surprise');
      if(badge&&!slides.classList.contains('pet-seeking')){
        badge.textContent=icon;
        badge.classList.toggle('pet-letter-badge',!!letter);
      }
      if(memory&&!reduce.matches)mini.animate?.([{transform:'translateY(45%)'},{transform:'translateY(-3%)'},{transform:'none'}],{duration:570,easing:'ease-out'});
    }
  }
  function answer(text,symbol){
    clearTimeout(timer);
    message.textContent=text;
    cat.dataset.token=symbol;
    if(!reduce.matches){
      mini.getAnimations?.().forEach(a=>a.cancel());
      mini.animate?.([{transform:'translateY(52%) rotate(-12deg)'},{transform:'translateY(-3%) rotate(5deg)'},{transform:'none'}],{duration:510,easing:'ease-out'});
      for(const old of hideout.querySelectorAll('.peek-flake'))old.remove();
      for(const i of [-2,-1,1,2]){
        const flake=document.createElement('i');
        flake.className='peek-flake';flake.textContent=symbol;flake.setAttribute('aria-hidden','true');
        cat.append(flake);
        const a=flake.animate?.([{opacity:0,transform:'scale(.45)'},{opacity:1,offset:.3},
          {opacity:0,transform:'translate('+i*24+'px,'+(-50+Math.abs(i)*8)+'px) rotate('+i*40+'deg)'}],
          {duration:1050,easing:'ease-out'});
        if(a)a.onfinish=a.oncancel=()=>flake.remove();else flake.remove();
      }
    }
    timer=setTimeout(()=>{message.textContent=previous||'Ку-ку! Найдёшь меня?';delete cat.dataset.token},3300);
  }
  cat.onclick=()=>{
    taps++;
    const [item,hello,prize,surprise]=seasonFor(new Date().getMonth(),read('climate').season);
    const secret=taps%3===0;
    hideout.classList.toggle('peek-other',taps%2===1);
    mini.classList.toggle('peek-hare',secret);
    cat.setAttribute('aria-label',secret?'Пуша в гостях. Найти Буквошу':'Поиграть с Буквошей в прятки');
    answer(secret?surprise:hello,secret?prize:item);
  };
  document.querySelector('#quick-games')?.addEventListener('click',e=>{
    if(e.target.closest('.pet-like[aria-pressed=true]'))answer('И мне нравится!','♥');
  });
  for(const event of ['pageshow','storage','focus'])window.addEventListener(event,refresh);
  refresh();
}
