export const places=['Лес букв','Мост слогов','Деревня слов','Железная дорога','Замок сказок','Остров творчества','Звёздная обсерватория'];
export const path=[0,1,6,10,11,12,13,15,20,21,8,3,4,18,19,24];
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
  return {stage,done,part:(stage===1||stage===2)&&Number.isInteger(part)&&part>0&&part<(stage===1?2:4)?part:0,
    pos:stage===3&&path.includes(raw.pos)&&raw.pos!==24?raw.pos:0,
    date:typeof raw?.date==='string'?raw.date.slice(0,10):'',
    daily:typeof raw?.daily==='string'?raw.daily.slice(0,10):''};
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
