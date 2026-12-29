import {read,write,currentProfile,profile} from './book.js';
import {adventureKey} from './map-friends.js';

export const sproutUrl='/priklyucheniya/#rostok';
export const sproutTitle='Зелёный носик';
export const gardenUrl='/priklyucheniya/#sad';

// All rewards come from the current child's game. No second progress counter.
export function gardenKeepsakes(garden=read(adventureKey)?.garden){
  let count=0;
  if(Array.isArray(garden?.results)){
    for(const result of garden.results.slice(0,6)){
      if(result!=='solo'&&result!=='helped')break;
      count++;
    }
  }
  const book=count>=3&&['mak','roza'].includes(garden.flower);
  const found=Number.isInteger(garden?.found)&&garden.found>0&&garden.found<count?garden.found:0;
  const preferred=read('gardenWindow','');
  const flower=count<1?'':count===1?'mak':['mak','roza'].includes(preferred)?preferred:book?garden.flower:'roza';
  return {count,flower,book,found,owl:found===5,parcel:found===5};
}

export function putOnShelf(){
  if(currentProfile()!==profile||!gardenKeepsakes().book)return;
  const shelf=read('shelf');
  if(shelf&&typeof shelf==='object'&&!Array.isArray(shelf)&&!shelf[sproutUrl]){
    write('shelf',{...shelf,[sproutUrl]:sproutTitle});
  }
}

export function shelfTitles(){
  const titles=Object.entries(read('shelf')).filter(([url])=>/^\/skazki\/[\w/-]+\/$/.test(url));
  if(gardenKeepsakes().book)titles.push([sproutUrl,sproutTitle]);
  return titles;
}

export function newGardenMoment(items){
  const seen=read('gardenMoments');
  if(items.owl&&!seen.owl)return 'Сова прилетела к нам в гости! 🦉';
  if(items.book&&!seen.book)return 'Почитаем «Зелёный носик»? 📖';
  if(items.count>0&&!(seen.count>=items.count)){
    return ['Какой красивый мак!','Роза на окошке!','Ты собрал облако!','Ура, радуга!','Луна заглянула в сад!','Поможем Пуше найти сову?'][items.count-1];
  }
  return '';
}
