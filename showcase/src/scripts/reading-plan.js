// Одно занятие — три карточки. Срок повторения измеряем в занятиях,
// чтобы можно было спокойно пропустить несколько дней.
export const route = '/skazki/moya-kniga/';
export const levels = {letters:'Буквы', syllables:'Слоги', reading:'Слова'};
export const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
const map = names => Object.fromEntries(names.split(' ').map((name,i)=>[alphabet[i],name]));
const letterAudio = map('a b v g d e yo je ze i iii ka l m n o pe r s t u f kh ts ch sha sh tvznak iu soft eu yu ya');
const paper = map('a b v g d e yo zh z i j k l m n o p r s t u f kh ts ch sh shch tvyordyj-znak y myagkij-znak eh yu ya');
const syllables = {
  МА:'ma',МО:'mo',МИ:'mii',НА:'na',НО:'no',НУ:'nu',НИ:'ni',
  ЛА:'la',ЛО:'lo',ЛУ:'lu',ЛИ:'li',СА:'sa',СО:'so',СЫ:'syi',СИ:'si',
  КО:'ko',КИ:'ki',КА:'ka',ВА:'va',ВО:'vo',ПА:'pa',ПО:'po',ТА:'ta',ТО:'to',
  ДО:'do',РА:'ra',РО:'ro',ША:'sha',ЗИ:'zi',ЗА:'za',БУ:'bu',МУ:'mu',ЛЕ:'le'
};
// Взрослый читает связку. Слово в именительном падеже ребёнок читает
// сам или слушает в записи. На бумаге роли остаются теми же.
export const stories = {
  КОТ:['kot','Из домика выглянул рыжий','Он тоже хочет в поход!'],
  ДОМ:['dom','За поворотом показался','В окне горит огонёк. Постучим?'],
  СЫР:['syr','В корзинке лежал','Оставим кусочек мышке.'],
  КИТ:['kit','Из моря вынырнул','Он подарил нам фонтан брызг!'],
  МАМА:['mama','У калитки нас ждала','Она обняла котёнка.'],
  ЛУНА:['luna','За облако спряталась','А вот и она! Теперь тропинка видна.'],
  ЛИСА:['lisa','Нам помахала хвостом','Она показала короткую дорогу.'],
  СОВА:['sova','На ветку села','Она умеет летать совсем бесшумно.'],
  ПАПА:['papa','На полянке нас встретил','Он научил котёнка пускать кораблики.'],
  РАК:['rak','Из ручья выбрался','Он прошёл задом наперёд!'],
  ЛЕВ:['lev','Под деревом дремал','Пойдём на цыпочках.'],
  РОЗА:['roza','У тропинки расцвела','Котёнок понюхал её и чихнул.'],
  ЗИМА:['zima','И тут в сказку пришла','Лапки оставили следы на снегу.'],
  РЫБА:['ryba','Из воды выпрыгнула','На нос котёнку упала капля.'],
  МЯЧ:['myach','К нам прикатился','Котёнок ловко поймал его лапками.'],
  СЛОН:['slon','Ну и длинный хобот! Да это же','Он полил цветы.'],
  ТОРТ:['tort','На столе нас ждал','Загадаем желание и задуем свечи!'],
  МОЛОКО:['moloko','В миске заблестело','У котёнка теперь белые усы!'],
  ШАРИКИ:['shariki','В небо взлетели','Один зацепился за ветку. Котёнок помог ему взлететь.'],
  РАКЕТА:['raketa','На лугу приземлилась','Три, два, один! Летим к звёздам!'],
  СОБАКА:['sobaka','На дорожку выбежала','С ней веселее играть в догонялки.'],
  КОРОВА:['korova','В траве зазвенел колокольчик. Это','Она угостила нас молоком.'],
  МАШИНА:['mashina','На остановке нас ждала','Садимся у окна. Поехали!'],
  ПОДАРОК:['podarok','В траве блестел','Внутри оказалась маленькая книжка.'],
  БАБУШКА:['babushka','Навстречу вышла','Она рассказала нам сказку.'],
  МИСКА:['miska','У крыльца стояла','Котёнок попил водички.'],
  ОКНО:['okno','На чердаке открылось','Кто там машет нам лапкой?'],
  НИТЬ:['nit','От клубка потянулась','Пойдём за ней по тропинке!'],
  ФЛАГ:['flag','На башне развевался','Ветер играл с его краешком.'],
  ТАКСИ:['taksi','К домику подъехало','Котёнок занял место у окна.'],
  ВОРОБЕЙ:['vorobey','На забор вспорхнул','Чик-чирик! Пора в путь!'],
  МУХА:['muha','Над ухом зажужжала','Ухо дёрнулось, и она улетела.'],
  ЁЖ:['ezh','В траве зашуршал','Котёнок тихонько поздоровался.'],
  ЩЕНОК:['shchenok','Из-за калитки выбежал','Вот и друг для догонялок!'],
  ЭХО:['ekho','В горах нам ответило','Мяу! Мяу! Кто это повторяет?'],
  СОЛНЦЕ:['solnce','Из-за туч выглянуло','Можно сложить зонтик.'],
  ТЮЛЬПАН:['tyulpan','На клумбе раскрылся','К нему прилетел шмель.'],
  ПОДЪЕЗД:['podezd','Вот и наш','Котёнок узнал знакомую дверь.']
};
// Иллюстрация и запись из азбуки иногда используют разный транслит.
export const readingAssets = {miska:'miska',okno:'okno',nit:'nit',taksi:'taksi',vorobey:'vorobey',
  muha:'mukha',ezh:'ezh',shchenok:'shenok',ekho:'ekho'};
export const tales = {
  repka:['Репка',[
    [5,'Позвал дед бабку.','Кого позвал дед?', 'БАБУШКА'],
    [11,'Позвала внучка собачку Жучку.','Кого позвала внучка?', 'СОБАКА'],
    [14,'Позвала Жучка кошку.','Кого позвала Жучка?', 'КОШКА']
  ]],
  teremok:['Теремок',[
    [17,'Пришла к теремку лисичка и спрашивает: «Кто в теремке живёт?»','Кто пришёл к теремку?', 'ЛИСА'],
    [33,'Полез медведь на крышу.','Кто полез на крышу?', 'МЕДВЕДЬ']
  ]],
  kolobok:['Колобок',[
    [24,'Катится Колобок, а навстречу ему медведь: «Колобок, Колобок, я тебя съем!»','Кто хотел съесть Колобка?', 'МЕДВЕДЬ'],
    [32,'Катится Колобок, а навстречу ему лиса: «Здравствуй, Колобок, какой ты румяный и красивый!»','Кто похвалил Колобка?', 'ЛИСА']
  ]],
  'kurochka-ryaba':['Курочка Ряба',[
    [2,'И была у них курочка Ряба.','Кто жил у бабушки и дедушки?', 'КУРИЦА'],
    [7,'Стала бабушка яичко бить: била-била, не разбила.','Кто попробовал разбить яичко?', 'БАБУШКА']
  ]]
};
export const pictures = {...Object.fromEntries(Object.entries(stories).map(([w,s])=>[w,s[0]])),
  КОШКА:'koshka', МЕДВЕДЬ:'medved', КУРИЦА:'kurica'};
export const groups = {
  letters:[...'АМОУНСЛИРКТВПЕЫБДГЗЯЁЖШЧЩЙФХЦЭЮЬЪ'],
  syllables:Object.keys(syllables), reading:Object.keys(stories)
};
export const kindOf = x => letterAudio[x] ? 'letters' : syllables[x] ? 'syllables' : 'reading';
const spokenSyllables={...syllables,ОБ:'ob',ДУ:'du',ГА:'ga',БА:'ba',БОЧ:'boch'};
export function audioOf(x) {
  if (letterAudio[x]) return 'bukvi/'+letterAudio[x];
  if (spokenSyllables[x]) return 'slogi/'+spokenSyllables[x];
  return 'words/'+pictures[x];
}
export function worksheet(x) {
  const slug=paper[x[0]];
  if (syllables[x]) return {url:'/pechat/slogi/slogi-'+slug+'/',title:'Слоги с буквой '+x[0]};
  if (letterAudio[x]) return {url:'/pechat/propisi/bukva-'+slug+'/',title:'Пропись «'+x+'»'};
  const type=x.length<5?'3-4-bukvy':(x.match(/[АЕЁИОУЫЭЮЯ]/g)||[]).length<=2?'2-sloga':'3-sloga';
  return {url:'/pechat/slogi/kartochki-'+type+'/',title:type==='3-4-bukvy'?'Короткие слова':type==='2-sloga'?'Два слога':'Три слога'};
}
export function newPlan() {
  return {round:0,level:null,skills:{},missSeen:{},history:[],active:null,book:[],quizzes:{}};
}
export function nextLevel(plan) {
  const level=plan.level||'letters';
  if(level==='reading')return level;
  const ready=groups[level].slice(0,9).every(x=>plan.skills[x]?.streak>0);
  return ready ? (level==='letters'?'syllables':'reading') : level;
}
export function pick(plan,level,miss={}) {
  const pool=groups[level];
  const chosen=new Set();
  // Счётчики «Найди букву» накопительные. Повторяем только новые ошибки.
  const errors=groups.letters.filter(x=>miss[x]>(plan.missSeen[x]||0)).sort((a,b)=>miss[b]-miss[a]);
  const due=Object.keys(plan.skills).filter(x=>plan.skills[x].due<=plan.round)
    .sort((a,b)=>plan.skills[a].due-plan.skills[b].due);
  // При выборе более простого уровня не выдаём более сложные задания.
  const pending=due.filter(x=>!plan.skills[x].streak &&
    Object.keys(levels).indexOf(kindOf(x))<=Object.keys(levels).indexOf(level));
  for(const x of [...pending,...errors]) {
    if(chosen.size>=2)break;
    chosen.add(x);
  }
  if(chosen.size<2)for(const x of due) {
    if(chosen.size>=2)break;
    if(pool.includes(x))chosen.add(x);
  }
  for(const x of [...pool.filter(x=>!plan.skills[x]),...pool.slice().sort((a,b)=>(plan.skills[a]?.due||0)-(plan.skills[b]?.due||0))]) {
    if(chosen.size===3)break;
    chosen.add(x);
  }
  return [...chosen];
}
export function pendingRound(plan,level) {
  return plan.active?.level===level ? plan.active : plan.paused?.[level];
}
export function begin(plan,level,miss={},practice=[]) {
  if(plan.active?.level===level)return;
  plan.paused??={};
  if(plan.active)plan.paused[plan.active.level]=plan.active;
  plan.level=level;
  if(plan.paused[level]){
    plan.active=plan.paused[level];
    delete plan.paused[level];
    return;
  }
  const tasks=practice.length===3&&level==='syllables'?practice:pick(plan,level,miss);
  plan.active={level,tasks,results:[],hint:false,wrong:0,miss:Object.fromEntries(tasks.map(x=>[x,miss[x]||0]))};
}
export function learnedAgain(plan,x,attempt){
  return !attempt.hint&&!attempt.wrong&&plan.skills[x]?.streak===0;
}
export function answer(plan,day) {
  const a=plan.active, x=a.tasks[a.results.length];
  const again=learnedAgain(plan,x,a);
  const helped=a.hint||a.wrong>0;
  const streak=helped?0:(plan.skills[x]?.streak||0)+1;
  plan.skills[x]={streak,due:plan.round+(helped?1:streak===1?3:7)};
  if(a.miss[x])plan.missSeen[x]=a.miss[x];
  a.results.push({x,hint:a.hint,wrong:a.wrong,visual:!!a.visual,again});
  a.hint=false;a.wrong=0;a.visual=false;
  if(a.results.length<a.tasks.length)return false;
  plan.history.unshift({day,level:a.level,results:a.results});
  plan.history.length=Math.min(28,plan.history.length);
  plan.round++;
  plan.shared={type:'lesson'};
  plan.unlocked=badges(plan);
  plan.active=Object.values(plan.paused||{}).at(-1)||null;
  if(plan.active)delete plan.paused[plan.active.level];
  return true;
}
export function bookWords(plan) {
  const recent=plan.history.flatMap(h=>h.results.map(r=>r.x));
  const cards=recent.slice(0,3);
  const words=new Set(cards.filter(x=>stories[x]));
  // Сначала ищем отдельную иллюстрацию для каждой карточки. НУ
  // встречается как отдельное слово в начале истории про слона.
  const seen=[...new Set(recent)];
  const sorted=groups.reading.map((word,index)=>{
    const tokens=seen.filter(x=>word.includes(x));
    const covered=[...word].filter(c=>tokens.some(t=>t.includes(c))).length;
    return {word,index,score:covered/word.length*5+tokens.reduce((n,t)=>n+t.length/(1+recent.indexOf(t)),0)};
  }).sort((a,b)=>b.score-a.score||a.index-b.index);
  for(const x of cards){
    const match=sorted.find(item=>(item.word.includes(x)||
      (x==='НУ'&&stories[item.word][1].startsWith('Ну ')))&&!words.has(item.word));
    if(match)words.add(match.word);
  }
  for(const item of sorted)words.add(item.word);
  return [...words].slice(0,3);
}
export function badges(plan) {
  const n=Object.values(plan.skills).filter(s=>s.streak>0).length;
  return Math.max(plan.unlocked||0,n>=9?3:n>=6?2:n>=3?1:0);
}
