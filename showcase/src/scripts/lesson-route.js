// Indices are durable family save codes. Append new routes, never reorder these.
// The server stores only [route, current step, state, solved bitmask].
const routes=[
  ['letters','seed'],['join','fish'],['garden','seed'],['words','seed'],
  ['letters','join','seed'],['letters','garden','seed'],['letters','join','fish'],
  ['join','garden','seed'],['garden','words','seed']
];

export function routeId(data){
  if(data?.route!==undefined)return Number.isInteger(data.route)&&data.route>=0&&data.route<routes.length?data.route:-1;
  if(!['2-3','4-5','6-7'].includes(data?.age)||!['no','some','all'].includes(data.letters)
    ||!['no','syl','words'].includes(data.reads))return -1;
  const tiny=data.age==='2-3';
  if(data.reads==='words')return tiny?3:8;
  if(data.reads==='syl')return tiny?2:7;
  if(data.letters==='all')return tiny?1:6;
  return tiny?0:data.letters==='some'?5:4;
}

export const routeSteps=data=>routes[routeId(data)]||[];

export function routeState(tuple){
  if(!Array.isArray(tuple)||tuple.length!==4||!tuple.every(Number.isInteger))return null;
  const [route,step,state,solved]=tuple;
  const total=routes[route]?.length;
  if(!total||step<0||step>=total||state<0||state>2||solved<0||solved>=(1<<total))return null;
  if(!state&&(solved||step))return null;
  return {route,step,total,started:state>0,finished:state===2,solved};
}

export function routeTuple(data){
  if(typeof data?.started!=='boolean'||typeof data.finished!=='boolean'||(data.finished&&!data.started))return null;
  const tuple=[routeId(data),data.step,data.finished?2:data.started?1:0,data.solved===undefined?0:data.solved];
  const restored=routeState(tuple);
  return restored&&restored.total===data.total?tuple:null;
}
