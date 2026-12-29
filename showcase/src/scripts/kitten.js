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

function installWindow(hero,gaze,sceneChanged){
  const template=document.querySelector('#kitten-window');
  if(!template)return;
  const image=hero.querySelector('img'),pose=document.createElement('span');
  pose.className='pet-pose';
  pose.append(image,gaze);
  hero.prepend(template.content.cloneNode(true));
  const face=hero.querySelector('.pet-mimic');
  if(face)pose.append(face);
  hero.querySelector('.pet-scenery').after(pose);

  // Only wake up at the next local hour. No clock ticks in a hidden tab.
  let wake;
  function update(){
    window.clearTimeout(wake);
    if(document.hidden)return;
    const now=new Date(),{sky,weather}=windowScene(now,read('climate'));
    if(hero.dataset.sky!==sky){
      hero.dataset.sky=sky;
      image.alt=sky==='morning'?'Буквоша потягивается':sky==='day'?'Буквоша с буквой А':'Буквоша читает книгу';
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
function playAtWindow(hero,slide,reduce,pause){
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

// Eye positions follow the 360 × 360 illustration used at both sizes.
// Only the two pupils move. No per-frame work while the pointer is at rest.
function eyes(face){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 360 360');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('pet-eyes');
  svg.innerHTML=[[134,131,22],[218,125,21]].map(([x,y,r])=>
    '<g transform="translate('+x+' '+y+')"><circle r="'+r+'" fill="ivory"/>'+
    '<g class="pet-pupil"><circle r="18.5" fill="saddlebrown"/><circle cy="-2" r="16.5" fill="rgb(47 19 14)"/>'+
    '<circle cy="-2" r="13" fill="rgb(20 10 14)"/><circle cx="6" cy="-8" r="5" fill="white"/>'+
    '<circle cx="-8" cy="8" r="2.3" fill="white"/></g></g>').join('');
  face.append(svg);
  return svg;
}

export function playWithKitten(hero,hideout,reduce,pause=()=>{}){
  if(!hero||!hideout)return;
  hideout.hidden=false;
  const cat=hideout.querySelector('.pet-peek'),mini=cat.querySelector('.peek-cat');
  const message=hideout.querySelector('.peek-note');
  const slides=hero.closest('.rotator-slide');
  const targets=[eyes(hero),eyes(mini)];
  installWindow(hero,targets[0],playAtWindow(hero,slides,reduce,pause));
  let frame=0,point=null,taps=0,timer=0,previous='';
  function look(){
    frame=0;
    for(const target of targets){
      if(!point||reduce.matches||document.hidden){
        target.style.removeProperty('--pupil-x');target.style.removeProperty('--pupil-y');continue;
      }
      if(target===targets[0]&&(slides?.getAttribute('aria-hidden')==='true'||
          ['sleep','happy','wonder'].includes(hero.dataset.mood)))continue;
      const r=target.getBoundingClientRect();
      if(!r.width||r.bottom<0||r.top>window.innerHeight)continue;
      const x=point.x-r.left-r.width*.495,y=point.y-r.top-r.height*.355;
      const k=3.6/Math.max(58,Math.hypot(x,y));
      target.style.setProperty('--pupil-x',(x*k).toFixed(2)+'px');
      target.style.setProperty('--pupil-y',(y*k).toFixed(2)+'px');
    }
  }
  function follow(e){
    if(reduce.matches||document.hidden||e.pointerType!=='mouse'||!window.requestAnimationFrame)return;
    point={x:e.clientX,y:e.clientY};
    if(!frame)frame=window.requestAnimationFrame(look);
  }
  function rest(){
    if(frame)window.cancelAnimationFrame(frame);
    point=null;look();
  }
  document.addEventListener('pointermove',follow,{passive:true});
  document.addEventListener('pointerleave',rest);
  document.addEventListener('visibilitychange',rest);
  reduce.addEventListener('change',rest);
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
