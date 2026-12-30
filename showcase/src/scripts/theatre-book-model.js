// The only saved state is an ordered list of choices. Covers and text are derived.
export const actors = {cat:'Буквоша',bunny:'Зайка',fox:'Лисёнок',owl:'Совёнок',panda:'Панда',bear:'Мишка'};
export const locations = {forest:'Лес',sea:'Море',night:'Ночь',winter:'Зима'};
export const maxPages = 6;
export const titles = ['Дом для звезды','Воздушный шарик','Письмо с картинкой','Секретный подарок'];
export const themes = ['star','balloon','letter','gift'];

export function sentence(page) {
  const who = page.actors.map((id,i)=>page.drawSlot===i?(i?'мой герой':'Мой герой'):page.friendSlot===i?'Искорка':actors[id]).join(' и ');
  return [
    who+' нашли звёздочку.',
    '— Как же вернуть её на небо?',
    'Друзья подули. Звезда взлетела домой!',
    who+' поймали красный шарик.',
    '— А что, если нарисовать на нём улыбку?',
    'Шарик улыбнулся. И друзья тоже!',
    who+' раскрыли конверт.',
    '— Здесь целая сказка в картинках!',
    'В ответ друзья нарисовали радугу.',
    who+' спрятали подарок.',
    '— Угадай, что лежит в коробке!',
    'А там звёздочка. Для тебя!'
  ][page.phrase];
}

export function cover(book) {
  const n = Math.floor(book.pages[0].phrase/3);
  const title = book.pages.every(p=>Math.floor(p.phrase/3)===n) ? titles[n] : 'Наши приключения';
  return {title,duo:book.pages[0].actors.map(id=>actors[id]).join(' и ')};
}

function choices(selected,names,defaults,min) {
  const available=Array.isArray(selected)?[...new Set(selected.filter(s=>typeof s==='string' && Object.hasOwn(names,s)))]:[];
  return available.length>=min?available:defaults;
}
export function bookAccess(options={}) {
  return {
    scenes:choices(options.scenes,locations,['forest','sea','night'],1),
    actors:choices(options.actors,actors,['cat','bunny','fox','owl'],2)
  };
}

export function firstBook(query='',options=bookAccess()) {
  const params=new URLSearchParams(query);
  const requested=params.get('scene'), left=params.get('left'), right=params.get('right');
  const scene=options.scenes.includes(requested)?requested:options.scenes[0];
  const a=options.actors.includes(left)?left:options.actors.find(id=>id!==right);
  const b=options.actors.includes(right)&&right!==a?right:options.actors.find(id=>id!==a);
  return {pages:[0,1,2].map(phrase=>({scene,actors:[a,b],phrase}))};
}

export function validBook(book) {
  return Array.isArray(book?.pages) && book.pages.length>0 && book.pages.length<=maxPages &&
    book.pages.every(p=>typeof p?.scene==='string' && Object.hasOwn(locations,p.scene) &&
      Array.isArray(p.actors) && p.actors.length===2 && p.actors[0]!==p.actors[1] &&
      p.actors.every(id=>typeof id==='string' && Object.hasOwn(actors,id)) &&
      Number.isInteger(p.phrase) && p.phrase>=0 && p.phrase<12);
}

export function copyBook(book) {
  return {pages:book.pages.map(({scene,actors,phrase})=>({scene,actors:[...actors],phrase}))};
}

export function newStory(page,topic,access) {
  const [left,right]=page.actors;
  const story=firstBook(new URLSearchParams({scene:page.scene,left,right}),access);
  for(const p of story.pages)p.phrase+=topic*3;
  return story;
}

export function editBook(state,action,arg,options=bookAccess()) {
  const {book,index}=state;
  const {pages}=copyBook(book);
  const p=pages[index];
  let at=index;
  if(action==='add' && pages.length<maxPages) {
    // Following an old story should not unlock a disabled character in new pages.
    const [a,b]=p.actors;
    const left=options.actors.includes(a)?a:options.actors.find(id=>id!==b);
    const right=options.actors.includes(b)&&left!==b?b:options.actors.find(id=>id!==left);
    pages.splice(++at,0,{scene:options.scenes.includes(p.scene)?p.scene:options.scenes[0],
      actors:[left,right],phrase:(p.phrase+1)%12});
  } else if(action==='remove' && pages.length>1) {
    pages.splice(index,1);
    at=Math.min(index,pages.length-1);
  } else if(action==='move' && (arg===1 || arg===-1) && pages[index+arg]) {
    at=index+arg;
    [pages[at],pages[index]]=[pages[index],pages[at]];
  } else if(action==='phrase' && Number.isInteger(arg) && arg>=0 && arg<12 && p.phrase!==arg) {
    p.phrase=arg;
  } else if(action==='scene' && options.scenes.includes(arg) && p.scene!==arg) {
    p.scene=arg;
  } else if(action==='actor' && (arg===0 || arg===1)) {
    const ids=options.actors.filter(id=>id!==p.actors[1-arg]);
    const next=ids[(ids.indexOf(p.actors[arg])+1)%ids.length];
    if(!next || next===p.actors[arg])return state;
    p.actors[arg]=next;
  } else return state;
  return {book:{pages},index:at};
}
