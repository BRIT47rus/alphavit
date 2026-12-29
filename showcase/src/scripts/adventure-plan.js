export const places=['Лес букв','Мост слогов','Деревня слов','Железная дорога','Замок сказок','Остров творчества','Звёздная обсерватория'];
export const path=[0,1,6,10,11,12,13,15,20,21,8,3,4,18,19,24];
// Порядок задаёт, какие части рисунка уже открыты. Новые слова добавляем в конец.
export const gardenWords=[
  {id:'mak',parts:['М','А','К'],message:'На полянке расцвёл мак!'},
  {id:'roza',parts:['РО','ЗА'],message:'У калитки выросла роза!'},
  {id:'oblako',parts:['ОБ','ЛА','КО'],message:'Облако полило цветы!'},
  {id:'raduga',parts:['РА','ДУ','ГА'],message:'После дождя засияла радуга!'},
  {id:'luna',parts:['ЛУ','НА'],message:'Взошла луна. В домике зажёгся свет!'},
  {id:'sova',parts:['СО','ВА'],message:'Сова прилетела в твой сад!'}
];
// Bonus words can be played in any order. They do not unlock story chapters.
export const magicWords=[
  {id:'chudo-kot',parts:['К','О','Т'],icon:'🐱',message:'Буквоша побежал домой!'},
  {id:'chudo-dojd',parts:['Д','О','Ж','Д','Ь'],icon:'🌧️',message:'Кап-кап! Дождик поливает сад.'},
  {id:'chudo-luna',parts:['ЛУ','НА'],icon:'🌙',message:'В окне зажёгся свет. Луна вышла из-за туч!'},
  {id:'chudo-babochka',parts:['БА','БОЧ','КА'],icon:'🦋',message:'Бабочка села Буквоше на нос!'}
];
export function restoreMagic(raw){
  const kept={};
  for(const {id,parts} of magicWords){
    const record=raw?.[id];
    if(!record)continue;
    const first=['helped','solo'].includes(record.first)?record.first:'';
    const part=Number.isInteger(record.part)&&record.part>0&&record.part<parts.length?record.part:0;
    const helped=record.helped===true;
    const date=first&&typeof record.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(record.date)?record.date:'';
    if(first||part||helped)kept[id]={first,date,part,helped};
  }
  return kept;
}
export function restoreGarden(raw){
  const results=[];
  if(Array.isArray(raw?.results)){
    for(const result of raw.results.slice(0,gardenWords.length)){
      if(result!=='solo'&&result!=='helped')break;
      results.push(result);
    }
  }
  const next=gardenWords[results.length];
  const part=next&&Number.isInteger(raw?.part)&&raw.part>0&&raw.part<next.parts.length?raw.part:0;
  const found=Number.isInteger(raw?.found)&&raw.found>0&&raw.found<results.length?raw.found:0;
  const flower=results.length>=3&&['mak','roza'].includes(raw?.flower)?raw.flower:'';
  const page=results.length>=3&&[1,2,3].includes(raw?.page)?raw.page:flower?4:0;
  // An older word without a completion date belongs in the album only.
  const dates=results.map((_,i)=>{
    const date=raw.dates?.[i];
    return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?date:'';
  });
  return {results,dates,part,helped:!!next&&raw?.helped===true,night:results.length>=5&&raw?.night!==false,
    found,page,flower};
}
export function neighbors(pos){
  return path.filter(i=>Math.abs(i%5-pos%5)+Math.abs(Math.floor(i/5)-Math.floor(pos/5))===1);
}
export function hint(pos){
  const queue=[24],visited=new Set(queue);
  for(const p of queue){
    for(const i of neighbors(p)){
      if(i===pos)return p;
      if(!visited.has(i)){visited.add(i);queue.push(i)}
    }
  }
}
export function restore(raw={}){
  const stage=[0,1,2,3,4].includes(raw?.stage)?raw.stage:0;
  const done=Array.isArray(raw?.done)?[...new Set(raw.done.filter(i=>[4,5,6,7].includes(i)))]:[];
  const part=raw?.part;
  const fence=stage===4&&['hint','solo','helped'].includes(raw.fence)?raw.fence:'';
  return {stage,done,fence,magic:restoreMagic(raw?.magic),garden:restoreGarden(raw?.garden),part:(stage===1||stage===2)&&Number.isInteger(part)&&part>0&&part<(stage===1?2:4)?part:0,
    pos:stage===3&&path.includes(raw.pos)&&raw.pos!==24?raw.pos:0,
    date:typeof raw?.date==='string'?raw.date.slice(0,10):'',
    daily:typeof raw?.daily==='string'?raw.daily.slice(0,10):''};
}
export function pushaVisit(raw){
  const {stage,fence}=restore(raw);
  const home=stage===4,built=fence==='solo'||fence==='helped';
  const title=built?'Домик Пуши':home?'Письмо от Пуши':stage?'Продолжить путь с Пушей':'Помоги Пуше добраться домой';
  return {stage,home,built,title,href:'/priklyucheniya/'+(home?'#pusha':'')};
}
export function daily(day){
  return 4+Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%4;
}
export function finish(plan,id,day){
  const next=restore(plan);
  if(id===next.stage&&id<4){
    next.stage++;next.part=0;next.pos=0;
  }
  if([4,5,6,7].includes(id)&&!next.done.includes(id))next.done.push(id);
  if(id===daily(day))next.daily=day;
  next.date=day;
  return next;
}
