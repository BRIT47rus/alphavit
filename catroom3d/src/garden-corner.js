import {read,write,currentProfile,profile} from './book.js';
import {gardenKeepsakes,gardenUrl,sproutUrl,sproutTitle} from './garden-keepsakes.js';
import {gardenCard,openMail,unopened} from './site-post.js';
import {dayCycle} from './day-cycle.js';

// The same controls remain available if the browser cannot create a WebGL context.
export function gardenCorner({onFlower,weather,post}={}){
  const box=document.createElement('section');
  box.className='garden-corner';
  const title=document.createElement('strong');
  title.textContent='Из сада Пуши';
  const caption=document.createElement('p');
  caption.setAttribute('role','status');
  const pane=document.createElement('div');
  pane.className='garden-pane';
  pane.setAttribute('aria-hidden','true');
  const items=gardenKeepsakes();
  const buttons=document.createElement('div');
  box.append(title,pane,caption,buttons);
  const add=(name,action)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;
    b.onclick=()=>{
      if(currentProfile()!==profile){location.reload();return}
      action();
    };
    buttons.append(b);return b;
  };
  const flowers=new Map();
  function display(){
    const {flower,owl}=gardenKeepsakes(),prefs=read('climate');
    const month=new Date().getMonth();
    const season=prefs.season&&prefs.season!=='auto'?prefs.season:['winter','spring','summer','autumn'][Math.floor(((month+1)%12)/3)];
    const night=dayCycle(prefs.time).phase==='night';
    const sky=prefs.weather&&prefs.weather!=='auto'?prefs.weather:season==='winter'?'snow':season==='autumn'?'rain':'clear';
    pane.classList.toggle('dark',night);
    pane.replaceChildren();
    for(const text of [sky==='rain'?'🌧️':sky==='snow'?'❄️':night?'✨':'☁️',night?'🌙':'☀️',flower==='mak'?'🌺':flower==='roza'?'🌹':'🪴',owl?'🦉':'']){
      const span=document.createElement('span');span.textContent=text;pane.append(span);
    }
    for(const [id,b] of flowers)b.setAttribute('aria-pressed',String(flower===id));
    caption.textContent=!flower?'Собери слово МАК для подоконника.':
      (flower==='roza'?'Роза':'Мак')+' на окне.'+(owl?' Сова в гостях!':'');
  }
  if(items.book)add('📖 '+sproutTitle,()=>location.assign(sproutUrl));
  if(items.parcel){
    const fresh=unopened().includes('garden-quest');
    const gift=add(fresh?'🎁 Открыть посылку':'🎁 Мой подарок',()=>{
      if(post)return post();
      if(openMail('garden-quest')){
        gift.textContent='✨ '+gardenCard.name;
        pane.classList.add('glowing');
        caption.textContent=gardenCard.name+' светится у окна!';
      }
    });
  }
  if(items.count>=2){
    for(const [id,name] of [['mak','🌺 Мак'],['roza','🌹 Роза']]){
      flowers.set(id,add(name,()=>{write('gardenWindow',id);display();onFlower?.()}));
    }
  }
  if(weather)add('☀️ Погода',weather);
  else{
    for(const [field,value,name] of [['time','morning','🌅 Утро'],['time','day','☀️ День'],['time','evening','🌇 Вечер'],['time','night','🌙 Ночь'],['weather','rain','🌧️ Дождь'],['weather','snow','❄️ Снег'],['weather','clear','🌤 Ясно']]){
      add(name,()=>{write('climate',{...read('climate'),[field]:value});display()});
    }
    add('По календарю',()=>{write('climate',{});display()});
  }
  add('🌱 Сад слов',()=>location.assign(gardenUrl));
  display();
  return box;
}
