// Advance on idle frames only. No timer or move callback can take control
// back from the child, even if a dialog or a trip interrupts the welcome.
const goals={
  hello:{x:.97,z:1.55,yaw:.68,speed:2.9},
  window:{x:-.56,z:-1.66,yaw:2.87,speed:2.54},
  post:{x:-2.09,z:.1,yaw:-2.06,speed:2.54}
};

export function welcomeSteps({search,familiar,garden,parcel,reduced}){
  const q=new URLSearchParams(search);
  if(['shelf','tree','garden','pond','gifts','mail','adventure','drawing','art'].some(key=>q.has(key)))return [];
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
    const goal=goals[action];
    if(!walk.canVisit(goal))continue;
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
