// Shared by the game, portal and 3D module. Only game results cross subdomains.
const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
const key = 'bukwosha_pet_v1';
const gameHost = typeof location !== 'undefined' && location.hostname === 'game.bukwosha.ru';
export function currentProfile(){
  try {
    const n=Number(gameHost?document.cookie.match(/(?:^|; *)bukwosha_family=([1-3])(?:;|$)/)?.[1]:localStorage.getItem('bukwosha_family'));
    return [1,2,3].includes(n)?n:0;
  }catch{return 0}
}
export let profile=currentProfile();
export let suffix=profile?'_'+profile:'';
// A game tab can outlive a profile switch in the portal.
export function syncGameProfile(){
  profile=currentProfile();
  suffix=profile?'_'+profile:'';
}
export const gifts = [
  ['redbow','🎀','Алый бантик','Открой букву','letters',1,'/treker-bukv/'],
  ['yarn','🧶','Клубок','Изучи 5 букв','letters',5,'/treker-bukv/'],
  ['rod','🎣','Звёздная удочка','Выполни задание','tasks',1,'/zadanie-na-segodnya/'],
  ['ball','⚽','Мяч','Изучи 5 букв','letters',5,'/treker-bukv/'],
  ['scarf','🧣','Морской платок','Сыграй 3 раза','tasks',3,'/igry/'],
  ['books','📚','Книжная полка','Почитай с котом','read',1,'/trenazher-chteniya/'],
  ['lamp','💡','Ночник','Прочитай сказку','stories',1,'/skazki/'],
  ['pond','🐠','Пруд с рыбками','Собери 5 мозаик','puzzles',5,'https://game.bukwosha.ru/mosaic'],
  ['bed','🛏️','Лежанка «Лаванда»','Собери 10 слов','words',10,'https://game.bukwosha.ru/build-word'],
  ['space','🚀','Шлем космонавта','Занимайся 7 дней','days',7,'/tropa/'],
  ['royal','👑','Корона азбуки','Изучи все буквы','letters',33,'/treker-bukv/'],
  ['cape','🦸','Праздничная мантия','Изучи все буквы','letters',33,'/treker-bukv/'],
  ['house','🏡','Домик в саду','Пройди 10 раундов','rounds',10,'/igry/'],
  ['lights','🏮','Фонарики','Поймай 5 бабочек','flies',5,'/kot/?garden']
];
export function read(key, fallback={}) {
  try {return JSON.parse(localStorage.getItem(key+suffix)) || fallback;} catch {return fallback;}
}
export function write(key,value) {
  try {localStorage.setItem(key+suffix,JSON.stringify(value));} catch { /* private browsing */ }
}
const date = () => new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const unique = items => [...new Set(items)];
const safe = n => Number.isInteger(n) && n>0 ? Math.min(n,9999) : 0;
const lettersOf = s => unique(Array.from(typeof s==='string'?s:'').filter(c=>alphabet.includes(c)));
const dates = a => Array.isArray(a) ? a.filter(d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
export function progress() {
  const local=read(key);
  let game={};
  if (!gameHost) {
    try {game=JSON.parse(decodeURIComponent(document.cookie.match(new RegExp('(?:^|; *)bukwosha_pet'+suffix+'=([^;]+)'))?.[1]||'{}'))||{};} catch {}
  }
  const tracker=read('bukwosha_treker'), trail=read('bukwosha_tropa');
  const letters=lettersOf([local.letters,game.letters,...(Array.isArray(tracker)?tracker:Object.keys(tracker))].join(''));
  const days=unique([...dates(local.days),...dates(game.days),...dates(trail.completedDays),...dates(Object.keys(read('bukwosha_daily').days||{}))]);
  const result={letters:letters.length,known:letters,days:days.length,dates:days,trail:safe(trail.totalBumps),miss:game.miss||local.miss||{}};
  for(const field of ['tasks','read','words','puzzles','flies']) result[field]=safe(local[field])+safe(game[field]);
  result.stories=Math.max(safe(local.stories),Object.keys(read('shelf')).length);
  result.rounds=safe(game.rounds)+safe(local.rounds);
  result.tasks=Math.max(result.tasks,days.length);
  
  if(trail.items?.includes?.('book')) result.read=Math.max(1,result.read);
  result.unlocked=gifts.filter(([id,,,,field,goal])=>result[field]>=goal || (id==='house'&&result.trail>=7) || (id==='yarn' && trail.items?.includes?.('yarn')) || local.earned?.includes?.(id)).map(g=>g[0]);
  // Keep unlocked items locally even after the game cookie expires.
  if (!gameHost && result.unlocked.some(id=>!local.earned?.includes?.(id))) {
    write(key,{...local,earned:result.unlocked});
  }
  return result;
}
function cookie(name,value,age) {
  document.cookie=name+suffix+'='+encodeURIComponent(value)+'; Domain=bukwosha.ru; Path=/; Max-Age='+age+'; Secure; SameSite=Lax';
}
export function award(type,value='',quiet=false) {
  if(typeof window==='undefined'||typeof document==='undefined') return;
  if(!['localhost','127.0.0.1','bukwosha.ru','www.bukwosha.ru','game.bukwosha.ru'].includes(location.hostname)) return;
  const before=progress(), data=read(key), today=date();
  if(!data || typeof data!=='object')return;
  if(type==='miss'){
    if(!lettersOf(value).length)return;
    data.miss={...data.miss,[value]:safe(data.miss?.[value])+1};
  } else {
    if(['task','puzzles','words'].includes(type)||(quiet&&type==='letter'))data.rounds=safe(data.rounds)+1;
    if(type==='letter')data.letters=lettersOf((data.letters||'')+value).join('');
    if(['words','puzzles','read','flies'].includes(type)) data[type]=safe(data[type])+1;
    if(type!=='flies' && type!=='sync'){
      data.tasks=safe(data.tasks)+1;
      data.days=unique([...dates(data.days),today]).slice(-28);
    }
  }
  write(key,data);
  const after=progress();
  data.earned=after.unlocked;
  write(key,data);
  if(gameHost) {
    try {
      cookie('bukwosha_pet',JSON.stringify(data),31536000);
      if(type!=='miss' && type!=='sync') cookie('bukwosha_tropa_game',today,86400);
    }catch{}
  }
  const found=gifts.filter(([id])=>after.unlocked.includes(id)&&(!before.unlocked.includes(id)||(id==='lamp'&&value==='firstStory')));
  if(!quiet&&found.length&&type!=='sync'){
    if(location.pathname.startsWith('/kot/'))window.dispatchEvent(new CustomEvent('pet:parcel',{detail:found}));
    else parcel(found);
  }
  window.dispatchEvent(new Event('pet:update'));
  return found.length>0;
}

// Show a single parcel for simultaneous unlocks, scoped to this child's profile.
export function parcel(items,onOpen,onVisit){
  if(!items.length||!document.body)return;
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label','Подарок от Буквоши');
  dialog.style.cssText='max-width:min(82vw,345px);padding:24px;border:3px solid white;border-radius:32px;background:linear-gradient(155deg,#fff9cf,#ffe2c7);color:#4b3154;font:800 19px/1.35 system-ui;text-align:center;box-shadow:0 12px 64px #47386855';
  const button=(label,fn)=>{
    const b=document.createElement('button');b.textContent=label;b.onclick=fn;
    b.style.cssText='display:block;margin:12px auto 0;background:#087d70;color:white;font:inherit;border:0;border-radius:22px;padding:12px 20px;cursor:pointer';dialog.append(b);return b
  };
  const art=document.createElement('div'),caption=document.createElement('div');
  art.textContent='🎁';art.style.fontSize='80px';caption.textContent='Для тебя подарок!';
  dialog.append(art,caption);
  const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(!reduce)art.animate?.([{transform:'rotate(-7deg)'},{transform:'rotate(7deg)'}],{iterations:6,direction:'alternate',duration:260});
  const open=button('Открыть',()=>{
    art.getAnimations?.().forEach(a=>a.cancel());
    art.textContent=items.map(g=>g[1]).join(' ');art.style.fontSize='50px';
    caption.textContent=items.map(g=>g[2]).join(' · ');
    open.textContent=onVisit?'В шкаф':'К котёнку';
    open.onclick=()=>{dialog.close();if(onVisit)onVisit();else location.assign(gameHost?'https://bukwosha.ru/kot/?gifts':'/kot/?gifts')};
    if(!reduce)for(let i=0;i<14;i++){
      const star=document.createElement('span');star.textContent='⭐';star.style.cssText='position:absolute;top:40%;left:45%;pointer-events:none';
      dialog.append(star);const a=i*Math.PI/7;
      star.animate?.([{transform:'scale(.3)'},{transform:'translate('+120*Math.cos(a)+'px,'+110*Math.sin(a)+'px) rotate(140deg)',opacity:0}],{duration:850,fill:'forwards'});
    }
    onOpen?.();
  });
  const close=button('Закрыть',()=>dialog.close());close.style.cssText+=';background:transparent;color:#59415e;font-size:15px;margin-top:3px';
  dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
}

export function saveArt(image){
  if(typeof image!=='string'||image.length>420000||!/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(image))return false;
  write('artwork',{...read('artwork'),'★':{image}});
  if(read('artwork')['★']?.image!==image)return false;
  write('frame','★');return true;
}
