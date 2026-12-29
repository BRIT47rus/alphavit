// Запоминаем только то, что стоит повторить. Без истории нажатий и оценок.
import {currentProfile,profile,read,write} from '/kot/src/book.js';
import {adventureKey} from '/kot/src/map-friends.js';
import {gardenWords,magicWords,restoreGarden,restoreMagic} from './adventure-plan.js';

export const practiceKey='bukwosha_practice';
const limit=5;
const gardenById=id=>gardenWords.find(word=>word.id===id)||magicWords.find(word=>word.id===id);
function queue(){
  if(currentProfile()!==profile)return [];
  const saved=read(practiceKey,[]);
  if(!Array.isArray(saved))return [];
  const valid=[];
  for(const entry of saved.slice(0,limit)){
    const {word,target}=entry||{};
    if(typeof target!=='string')continue;
    if(word===''?/^[А-ЯЁ]$/.test(target):gardenById(word)?.parts.includes(target)){
      valid.push({word,target});
    }
  }
  return valid;
}

// Один маркер на слово или отдельную букву. После подсказки ответ уже
// виден, поэтому только новая самостоятельная попытка снимает маркер.
export function practiceTarget(target,helped,word=''){
  if(currentProfile()!==profile)return;
  const before=queue();
  const rest=before.filter(item=>word?item.word!==word:item.word||item.target!==target);
  if(helped)rest.unshift({word,target});
  else if(rest.length===before.length)return;
  write(practiceKey,rest.slice(0,limit));
}

export function practiceLetters(){
  return queue().filter(item=>!item.word).map(item=>item.target);
}

export function suggestion(){
  const saved=read(adventureKey);
  const garden=restoreGarden(saved.garden);
  for(const {word,target} of queue()){
    if(!word)return {target,hint:'Найдём букву «'+target+'» среди звёзд?',action:'Зажечь три звезды',hash:'#povtor-zvezdy'};
    if(word.startsWith('chudo-')){
      const state=restoreMagic(saved.magic)[word];
      if(!state)continue;
      const name=gardenById(word).parts.join('');
      return {target,hint:'Где прячется «'+target+'»? Давай оживим слово!',action:(state.part?'Закончить ':'Собрать ')+name,hash:'#povtor-'+word};
    }
    const index=gardenWords.findIndex(w=>w.id===word);
    const done=index<garden.results.length;
    if(!done&&(index!==garden.results.length||!garden.helped))continue;
    const name=gardenWords[index].parts.join('');
    const hint=done?'В прошлый раз Пуша подсказал «'+target+'». Попробуем ещё раз?':'Пуша ждёт в саду. Продолжим с того же места?';
    return {target,hint,action:(done?'Собрать ':'Закончить ')+name,hash:'#povtor-'+word};
  }
  return null;
}
