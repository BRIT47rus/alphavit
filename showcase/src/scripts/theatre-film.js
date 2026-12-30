import { validDrawing } from './theatre-drawing.js';
import { titles,sentence } from './theatre-book-model.js';

export const maxScenes = 6;
export function roleLabel(film,index) {
  return film.drawSlot===index?'Мой герой':film.friendSlot===index?'Искорка':cast[film.actors[index]];
}

// Coordinates belong to the paper stage. No touch times, pressure or device details are stored.
export const places = { forest:'Лес', sea:'Море', night:'Ночь', winter:'Зима' };
export const cast = { cat:'Буквоша', bunny:'Зайка', fox:'Лисёнок', owl:'Совёнок', bear:'Мишка', panda:'Панда' };
export const outfits = { none:'Без костюма', hat:'Цилиндр', bow:'Бант', crown:'Корона' };
export const finales = { stars:'Звёзды', hearts:'Сердца', bubbles:'Пузыри' };
export const stories = [
  ['Лесная встреча', 'Кто оставил следы на полянке? Покажите, как друзья нашли друг друга.'],
  ['Маяк зовёт', 'Из-за волны показался кораблик. Как друзья поприветствуют капитана?'],
  ['Звезда на двоих', 'Куда упала звезда? Придумайте, как друзья отправились за ней.'],
  ['Воздушный бал', 'Друзья решили устроить танец. Пусть один покажет движение, а другой повторит.'],
  ['Остров сокровищ', 'На песке нашлась карта. Покажите, по какой дорожке друзья пойдут за кладом.'],
  ['Шёпот луны', 'Что рассказала луна друзьям перед сном? Придумайте каждому по реплике.']
];
export const duration = 6;
export const maxFilms = 4;
const clamp = (n,l,h) => Math.min(h, Math.max(l,n));
export const point = (x,y) => [clamp(Math.round(x),120,840),clamp(Math.round(y),122,478)];
export const dist = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);

// Storyboard starting positions double as the two large hit targets.
const pairs = [['cat','bunny'],['fox','cat'],['owl','bunny'],['bunny','fox'],['cat','bear'],['panda','owl']];
const steps = [
  [[198,404],[246,395],[293,352],[315,359],[366,402]],
  [[198,404],[265,364],[304,237],[349,193],[409,235],[445,302],[401,357],[358,364]],
  [[198,404],[257,370],[314,267],[323,182],[368,150],[397,176],[419,253]],
  [[198,404],[170,308],[195,227],[268,202],[356,262],[337,339],[272,361],[244,279],[364,259]],
  [[198,404],[234,257],[303,356],[371,235],[403,371]],
  [[198,404],[191,338],[232,271],[348,269],[427,197],[405,139]]
];

export function premiere(n=0) {
  const phase = n % 6;
  return {scene:Object.keys(places)[n%3], actors:[...pairs[phase]], effect:Object.keys(finales)[(n+Math.floor(n/3))%3],
    paths:[steps[phase].map(p=>[...p]),steps[(phase+3)%6].map(([x,y])=>[960-x,y])], idea:Math.floor(phase/3)};
}

export function story(film) {
  if(film.phrase!==undefined)return [titles[Math.floor(film.phrase/3)],sentence(film)];
  if(film.style==='stage')return film.idea
    ? ['Танец на бис','Друзья вышли на поклон. Кто первым покажет танец зрителям?']
    : ['На сказочной сцене','Занавес открылся! Покажите, как герои здороваются с залом.'];
  if(film.scene==='winter') return film.idea
    ? ['Тёплый подарок','Что друзья принесли в заснеженный домик? Придумайте, кто открыл им дверь.']
    : ['Снежный танец','Нарисуйте две дорожки на снегу. Как друзья закружатся в такт снежинкам?'];
  return stories[Object.keys(places).indexOf(film.scene) + film.idea*3];
}

export function otherActor(actors,index,ids=Object.keys(cast)) {
  const next = ids.filter(id=>id!==actors[1-index]);
  return next[(next.indexOf(actors[index])+1)%next.length] || actors[index];
}

// Sample by distance, keeping both ends. Playback speed does not depend on device input frequency.
export function sample(path, count) {
  let total = 0;
  const at = path.map((p,i)=> i===0 ? 0 : (total+=dist(path[i-1],p)));
  let index = 1;
  return Array.from({length:count},(_,i)=>{
    if (!i || !total) return [...path[0]];
    if (i===count-1) return [...path.at(-1)];
    const s = i*total/(count-1);
    while (index<path.length-1 && at[index]<s) index++;
    const a=path[index-1], b=path[index];
    const u=(s-at[index-1])/(at[index]-at[index-1] || 1);
    return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
  });
}
export function track(path) {
  const n = Math.min(42,path.length);
  return sample(path,n).map(([x,y])=>point(x,y));
}
export function movement(path,role,t) {
  // A small head start lets the second actor answer the first. Both arrive home before the loop.
  const begin = role ? .65 : .16;
  const f = clamp((t-begin)/(2.68-begin),0,1)-clamp((t-3.54)/(5.82-3.54),0,1);
  const step = (1-Math.cos(f*Math.PI))*.5*(path.length-1);
  const i = Math.floor(step);
  const a = path[i], b = path[i+1] || a;
  const motion = Math.max(0, Math.sin(Math.PI*f));
  const x = a[0]+(b[0]-a[0])*(step-i);
  const y = a[1]+(b[1]-a[1])*(step-i);
  return {x, y:y-10*motion*Math.abs(Math.sin(t*7)), motion, facing:role ? -1:1};
}
export function validFilm(f) {
  return !!f && typeof f.scene==='string' && Object.hasOwn(places,f.scene)
    && typeof f.effect==='string' && Object.hasOwn(finales,f.effect) && (f.idea===1||f.idea===0)
    && Array.isArray(f.actors) && f.actors.length===2 && f.actors[0]!==f.actors[1]
    && f.actors.every(id=>typeof id==='string' && Object.hasOwn(cast,id))
    && (f.costumes===undefined || (Array.isArray(f.costumes) && f.costumes.length===2 &&
      f.costumes.every(id=>typeof id==='string' && Object.hasOwn(outfits,id))))
    && (f.style===undefined||f.style==='stage')
    && (f.friend===undefined?f.friendSlot===undefined:(f.friend==='spark'&&
      (f.friendSlot===0||f.friendSlot===1)&&f.drawSlot!==f.friendSlot))
    && (f.phrase===undefined || (Number.isInteger(f.phrase)&&f.phrase>=0&&f.phrase<12))
    && (f.drawing===undefined ? f.drawSlot===undefined : ((f.drawSlot===0||f.drawSlot===1)&&validDrawing(f.drawing)))
    && Array.isArray(f.paths) && f.paths.length===2 && f.paths.every((path,i)=>
      Array.isArray(path) && path.length>1 && path.length<=42
      && path.every(p=> Array.isArray(p) && p.length===2 && p.every(Number.isInteger) && !dist(point(...p),p))
      && path[0][0]===(i?762:198) && path[0][1]===404);
}
export function readLibrary(storage,key) {
  try {
    const raw=storage.getItem(key);
    if (!raw) return [];
    const films=JSON.parse(raw);
    if(Array.isArray(films) && films.length<=maxFilms && films.every(validFilm)) return films;
  } catch { /* local storage might be blocked */ }
  return null;
}
