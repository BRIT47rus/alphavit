// Advance on idle frames only. No timer or move callback can take control
// back from the child, even if a dialog or a trip interrupts the welcome.
const goals={
  hello:{x:.97,z:1.55,yaw:.68,speed:2.9},
  window:{x:-.56,z:-1.66,yaw:2.87,speed:2.54},
  post:{x:-2.09,z:.1,yaw:-2.06,speed:2.54}
};

function directedEntry(search){
  const q=new URLSearchParams(search);
  return ['shelf','tree','garden','pond','gifts','mail','adventure','drawing','art','cinema'].some(key=>q.has(key));
}

// Ставим у двери до первого кадра. Если проход закрыт, встречаем на ковре.
export function enterByDoor(cat,walk,search,reduced){
  if(reduced||directedEntry(search))return [];
  const door={x:-1.64,z:-3.18};
  if(!walk.visitPath(door,door).length)return [];
  const path=walk.visitPath(cat.group.position,door);
  if(!path.length)return [];
  cat.group.position.x=door.x;
  cat.group.position.z=door.z;
  return path.map(p=>({...p,speed:2.68,yaw:.56}));
}

export function welcomeSteps({search,familiar,garden,parcel,reduced}){
  if(directedEntry(search))return [];
  if(reduced)return ['notice'];
  const steps=familiar?['hello']:[];
  if(garden||parcel){
    if(familiar)steps.push('hug');
    steps.push(garden?'window':'post');
  }
  steps.push('notice');
  return steps;
}

export function takeStep(steps,cat,walk,reduced){
  if(cat.state!=='idle')return;
  while(steps.length){
    const action=steps.shift();
    if(action==='notice')return action;
    if(reduced)continue;
    if(action==='hug')return action;
    const goal=typeof action==='string'?goals[action]:action;
    if(typeof action==='string'&&!walk.canVisit(goal))continue;
    cat.moveTo(goal.x,goal.z,{speed:goal.speed,faceYaw:goal.yaw,autonomous:true});
    return;
  }
}

// Wait only for transitions on the curtain itself. The decorative kitten
// inside it has an infinite animation.
export function curtainGone(loader){
  const transitions=loader.getAnimations?.().filter(a=>a.transitionProperty)??[];
  return Promise.allSettled(transitions.map(a=>a.finished));
}
