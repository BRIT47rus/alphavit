import {read,profile,currentProfile} from '/kot/src/book.js';
import {adventureKey} from '/kot/src/map-friends.js';
import {shelfTitles} from '/kot/src/garden-keepsakes.js';
import {restore,gardenWords,magicWords} from './adventure-plan.js';

const isLetter=x=>typeof x==='string'&&/^[А-ЯЁ]$/.test(x);

function album(){
  const art=read('artwork'),frame=read('frame','');
  // Первым покажем рисунок со стены. Дат у раскрасок нет.
  const ids=new Set([frame,...Object.keys(art).reverse()]);
  const drawings=[];
  for(const id of ids){
    if(id!=='★'&&!isLetter(id))continue;
    const image=art[id]?.image;
    // Как и в saveArt, принимаем только локальные растровые изображения.
    if(typeof image!=='string'||image.length>420000||!/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(image))continue;
    drawings.push({image,title:id==='★'?'Мой рисунок':'Раскраска «'+id+'»'});
  }
  return drawings;
}

// Снимок для просмотра и печати. Ни открытие книги, ни её повторная
// сборка не выдают призы и не записывают новые отметки в профиль.
export function readMemoryPages(){
  if(currentProfile()!==profile)return null;
  const marks=read('bukwosha_treker');
  const letters=[...new Set((Array.isArray(marks)?marks:Object.keys(marks)).filter(isLetter))];
  const {stage,fence,garden,magic}=restore(read(adventureKey));
  const grown=gardenWords.slice(0,garden.results.length);
  const text=word=>word.parts.join('');
  const flowers=grown.filter(w=>w.id==='mak'||w.id==='roza').map(text);
  const words=new Set(grown.map(text));
  for(const word of magicWords)if(magic[word.id]?.first)words.add(text(word));
  if(stage>=3)words.add('ЗАЯЦ');
  if(fence==='solo'||fence==='helped')words.add('ЗАБОР');
  const stories=new Set();
  for(const [,title] of shelfTitles()){
    if(typeof title==='string'&&title.length<=120&&title.trim()&&!/[<>]/.test(title))stories.add(title.trim());
  }
  // У интерактивных сказок остаётся приз за финал даже при повторном
  // прохождении. Обычная закладка главы не означает, что сказка пройдена.
  if(read('bukwosha:trip:chapter-pond-won')===1){
    stories.add('Как рыбка искала маму');
    words.add('МАМА');
  }
  if(read('bukwosha:trip:chapter-seed-won')===1)stories.add('Пуша и маленькое семечко');
  if(read('bukwosha:trip:lamp')===1){
    stories.add('Звезда для Пуши');
    words.add('ЛУНА');
  }
  const drawings=album();
  return currentProfile()===profile?{letters,words:[...words],flowers,stories:[...stories],drawings}:null;
}
