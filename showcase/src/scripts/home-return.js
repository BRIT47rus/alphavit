import {gardenWords,restoreGarden,pushaVisit} from './adventure-plan.js';

const reading='/skazki/moya-kniga/';
const gardenLink='/priklyucheniya/#sad';
const levels={letters:'буквами',syllables:'слогами',reading:'словами'};

// Keep just the kind of last activity in the profile. Always rebuild the link
// and the hint from validated progress, never from a saved URL or name.
export function homeStep({last,reader={},adventure={},recent,level}){
  const garden=restoreGarden(adventure?.garden),n=garden.results.length;
  const visit=pushaVisit(adventure);
  const a=reader?.active;
  const active=a&&Object.hasOwn(levels,a.level)&&Array.isArray(a.tasks)&&a.tasks.length===3&&
    Array.isArray(a.results)&&a.results.length<3;
  const lesson=active?
    ['Читаем','вместе','Закладка на месте! Карточка '+(a.results.length+1)+' из 3.','Продолжить',reading]:
    reader?.round>0?['Почитаем','ещё?','Три карточки для нашей книжки.','К занятию',reading]:null;
  const path=visit.home&&!visit.built?
    ['Пуша','дома!','Поможем зайчонку поставить забор у домика?','К Пуше',visit.href]:
    visit.stage&&!visit.home?['Дорога','домой','Шаг '+(visit.stage+1)+' из 4. Пуша ждёт тебя на тропинке.','Продолжить',visit.href]:null;
  let word;
  if(n||garden.part||garden.helped){
    const next=gardenWords[n];
    if(garden.page>0&&garden.page<4&&!garden.part&&!garden.helped){
      word=['Зелёный','носик','Продолжим сказку про росток со страницы '+garden.page+'?','К сказке','/priklyucheniya/#skazka'];
    }else if(next){
      const resume=garden.part||garden.helped;
      const title=next.parts.join('');
      const task=resume?'Дособерём слово «'+title+'»?':'Следующее слово — '+title+'. Собрано '+n+' из '+gardenWords.length+'.';
      word=['Сад слов','Пуши',task,'Продолжить',resume?'/priklyucheniya/#slovo':gardenLink];
    }else if(garden.found<n-1||!garden.flower){
      word=['Сад','расцвёл!',garden.found<n-1?'Пуша ждёт помощи. Выполнено поручений — '+garden.found+' из '+(n-1)+'.':'Все слова собраны. Откроем сказку про росток?','К Пуше',gardenLink];
    }else if(last==='garden'){
      word=['Сказка','на полке','Загляни к котёнку. На полке тебя ждёт «Зелёный носик».','К полке','/kot/?shelf'];
    }
  }
  const game=recent&&['Ещё','сыграем?','Твоя недавняя игра — «'+recent.title+'».','▶ Играть',recent.url];
  const options={reader:lesson,map:path,garden:word,game};
  const chosen=Object.hasOwn(options,last)&&options[last]||active&&lesson||word||path||game||lesson;
  if(chosen)return {lines:chosen,again:true,game:chosen===game};
  const skill=Object.hasOwn(levels,level)?level:'letters';
  return {lines:['От буквы','к первой сказке','Начни с трёх карточек. Котёнок поможет с '+levels[skill]+'.',
    {letters:'Начать с букв',syllables:'К слогам',reading:'К словам'}[skill],reading+'?level='+skill],again:false};
}
