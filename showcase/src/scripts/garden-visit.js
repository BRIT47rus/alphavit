import {gardenWords} from './adventure-plan.js';
import {gardenScene} from './word-garden.js';
import {illustrateTale} from './garden-tale.js';
import {toShelf} from './keepsake-flight.js';

const tale=[
  'Из щели в старом горшке выглянул зелёный носик. «Мне бы капельку воды», — прошептал он. Кто принесёт дождь?',
  'Дождь умыл листочки. Теперь росток дрожал от холода. Пуша попросил небо согреть малыша. Найди солнце.',
  'Наутро Пуша увидел бутон. Ветерок шепнул ему доброе слово, и лепестки раскрылись. Что выросло?',
  'На цветок опустилась бабочка. Пуша совсем тихо сел рядом. Так у маленького ростка появилось сразу два друга.'
];
const icons={mak:'🌺',roza:'🌹',oblako:'☁️',raduga:'🌈',luna:'🌙',sova:'🦉',solnce:'☀️'};
const names=Object.fromEntries(gardenWords.map(w=>[w.id,w.parts.join('')]));
names.solnce='СОЛНЦЕ';

export function gardenVisit(garden,{node,row,note,button,link,open,home,save,say,print}){
  const count=garden.results.length;
  const available=count-1;
  const resume=()=>story(garden.page||1);
  function quest(index){
    // Both flowers share one mission. Later missions match the next unlocked word.
    const word=gardenWords[index+1],flowers=index===0;
    const pending=new Set(flowers?['mak','roza']:[word.id]);
    const listen=()=>flowers?say('frazy/quest-garden'):say('frazy/trip-catch-lead','words/'+word.id);
    const prompt=note(flowers?'Разбуди оба цветка!':'Найди на картинке');
    prompt.setAttribute('role','status');
    const caption=node('strong','wg-prompt',flowers?'🌺  🌹':icons[word.id]+' '+names[word.id]);
    const controls=row(button('Повторить',listen),button('💡 Подсказка',hint));
    const scene=gardenScene({...garden,night:index>=3},'',pick);
    const tile=id=>scene.querySelector('[data-target="'+id+'"]');
    if(flowers)scene.classList.add('wg-sleep');
    function hint(){
      const id=pending.values().next().value;
      if(!id)return;
      tile(id).classList.add('wg-point');
      prompt.textContent='Вот где '+names[id].toLowerCase()+'!';
      say('words/'+id);
    }
    function pick(id){
      if(!pending.size||tile(id).disabled)return;
      if(!pending.has(id))return hint();
      pending.delete(id);
      const hit=tile(id);
      hit.classList.remove('wg-point');
      hit.classList.add('wg-done');
      hit.disabled=true;
      if(pending.size){
        prompt.textContent='Ещё один цветок!';
        say('words/'+id);
        return;
      }
      if(garden.found<index+1){
        garden.found=index+1;
        save();
      }
      const last=index+1===available;
      prompt.textContent=flowers?'Оба цветка проснулись!':word.message;
      caption.textContent='⭐ '+(index+1)+' из '+available;
      const next=!last?button('Дальше →',()=>quest(index+1),'aj-go'):
        count>=3?button('📖 Открыть сказку',resume,'aj-go'):button('🌱 В сад',home,'aj-go');
      controls.replaceChildren(next);
      if(last&&garden.found===5){
        prompt.textContent='Сова у окна! В комнате тебя ждёт посылка.';
        controls.append(link('🎁 Посылка Пуши','/kot/?mail=garden-quest'));
      }
      next.focus({preventScroll:true});
      say('words/'+id,last?'frazy/quest-win':'frazy/verno');
    }
    open('Поручение · '+(index+1)+' из '+available,listen,caption,scene,prompt,controls);
  }

  function story(page,fromShelf=false,firstBook=false){
    if(!fromShelf&&garden.page!==page){garden.page=page;save()}
    // A picture book has its own time of day. Leave the child's garden as it was.
    const view={results:garden.results.slice(0,page<3?3:page===3?4:count),night:page===4&&garden.night};
    const scene=illustrateTale(gardenScene(view),page,garden.flower);
    const text=note(tale[page-1]);
    text.className='wg-text';
    const choices=row(),controls=row();
    const listen=()=>say('frazy/tale-seed'+page);
    if(page>1)controls.append(button('← Назад',()=>story(page-1)));
    controls.append(button(fromShelf?'▶ Слушать':'Повторить',listen));
    if(page<4){
      const ids=page===3?['mak','roza']:['oblako','solnce'];
      const expected=page===1?'oblako':page===2?'solnce':null;
      const hint=()=>{
        choices.children[page-1].classList.add('aj-hint');
        say('words/'+expected);
      };
      if(expected)controls.append(button('💡 Подсказка',hint));
      for(const id of ids){
        const choice=button(icons[id]+' '+names[id],event=>{
          if(event.detail>1)return;
          if(expected&&id!==expected)return hint();
          const first=page===3&&!garden.flower;
          if(page===3)garden.flower=id;
          story(page+1,false,first);
        },'wg-choice');
        choices.append(choice);
      }
    }else{
      const title='Зелёный носик';
      const ending=garden.flower==='mak'?'У меня вырос мак!':'У меня выросла роза!';
      choices.append(node('strong','wg-ending',ending),link(firstBook?'На полку':'📚 На полку','/kot/?shelf'));
      controls.append(button('Сначала',()=>story(1)),button('Печать сказки',()=>{
        print(scene,title,[...tale,ending].map(note));
      }),button('🌱 В сад',home,'aj-go'));
    }
    open('Зелёный носик · '+page+' из 4',fromShelf?()=>{}:listen,scene,text,choices,controls);
    if(firstBook)toShelf(scene,choices.querySelector('a'));
  }
  const actions=row();
  if(count>=2){
    const start=garden.found===available?0:garden.found;
    actions.append(button('🔎 Поручения Пуши',()=>quest(start),count===gardenWords.length&&garden.found<available?'aj-go':''));
  }
  if(count>=3){
    actions.append(button(garden.page===4?'📖 Моя сказка':garden.page?'📖 Продолжить сказку':'📖 Зелёный носик',resume,
      count===gardenWords.length&&garden.found===available?'aj-go':''));
  }
  return {actions,readBook:()=>story(1,true),resumeBook:()=>story(garden.page,true)};
}
