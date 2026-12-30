import {distance} from './footpath.js';

const front=.56;
const ease=n=>n<=0?0:n>=1?1:n*n*(3-2*n);

// Один круг до прогулки к окну и сна. После касания продолжаем с другого
// занятия, а не просим ребёнка снова откликнуться на то же приглашение.
export function createCuriosity(cat,walk,{rolling,offer,offerDistance,peek,hidingPlaces,invite}){
  let wait=5,remaining=3,next=0,preferred='bunny',visit=null;
  let borrowed=false,invitation=0;

  function putAway(){
    invitation=0;
    if(!borrowed)return;
    rolling.stop();
    rolling.ball.visible=false;
    rolling.ball.scale.setScalar(1);
    borrowed=false;
  }

  function finish(){
    if(!visit)return;
    const v=visit;
    visit=null;
    if(v.move&&cat._move===v.move)cat.cancelWalk();
    if(v.look&&cat.gaze===v.look)cat.gaze=v.previous;
    v.hold?.cancel();
    if(v.kind==='peek')peek.cancel();
    if(v.kind==='ball'){
      offer.cancel();
      if(!invitation)putAway();
    }
    if(!cat._move&&cat.state==='idle'&&!cat.sleeping)cat.faceYaw(front);
    wait=2.8;
  }

  function travel(v,path,yaw,speed,arrive){
    const advance=()=>{
      if(visit!==v)return;
      if(!path.length){
        v.move=null;
        v.time=0;
        arrive();
        return;
      }
      const p=path.shift();
      const moving=cat.moveTo(p.x,p.z,{speed,faceYaw:path.length?undefined:yaw,autonomous:true});
      v.move=cat._move;
      moving.then(ok=>{
        if(visit!==v)return;
        if(ok)advance();
        else finish();
      });
    };
    visit=v;
    advance();
    return true;
  }

  function approach(obj){
    const p=obj.position,here=cat.group.position;
    const angle=Math.atan2(here.x-p.x,here.z-p.z);
    for(const delta of [0,.9,-.9,1.8,-1.8,Math.PI]){
      const a=angle+delta;
      const goal={x:p.x+.76*Math.sin(a),z:p.z+.76*Math.cos(a)};
      const path=walk.visitPath(goal,here,obj);
      if(path.length)return {goal,path,yaw:a+Math.PI};
    }
  }

  function plush(){
    const toys=walk.starters();
    for(const type of [preferred,preferred==='bunny'?'fish':'bunny']){
      const item=toys.find(it=>it.type===type);
      if(!item?.obj.visible)continue;
      const at=approach(item.obj);
      if(!at)continue;
      preferred=type==='bunny'?'fish':'bunny';
      const v={kind:'plush',yaw:at.yaw};
      return travel(v,at.path,at.yaw,1.9,()=>{
        v.hold=walk.cuddle(item);
        v.previous=cat.gaze;
        cat.gaze=v.look={x:0,y:1};
      });
    }
  }

  function fetch(){
    const {ball}=rolling;
    // Мяч из игровой можно один раз покатить в гостиной. Содержимое
    // гардероба и заработанные подарки при этом не меняются.
    borrowed=!ball.visible;
    if(borrowed){
      rolling.reset('ball');
      if(!walk.visitPath(ball.position,ball.position,ball).length){
        putAway();
        return;
      }
    }
    const at=approach(ball);
    if(at)for(const goal of [{x:-.27,z:.35},{x:-.84,z:1.04},{x:.54,z:-.27}]){
      if(distance(goal,at.goal)<.65)continue;
      const end={x:goal.x+Math.sin(front)*offerDistance,z:goal.z+Math.cos(front)*offerDistance};
      if(walk.visitPath(end,goal,ball).length!==1)continue;
      const back=walk.visitPath(goal,at.goal,ball);
      if(!back.length)continue;
      const v={kind:'ball',back,appear:0};
      rolling.stop();
      return travel(v,at.path,at.yaw,2.25,()=>{
        if(borrowed)ball.scale.setScalar(1);
        if(!offer.begin())return finish();
        v.lifting=true;
      });
    }
    putAway();
  }

  function hide(){
    for(const place of hidingPlaces){
      const path=walk.visitPath(place);
      if(!path.length)continue;
      const back=walk.visitPath({x:-.05,z:.48},place);
      if(!back.length)continue;
      const v={kind:'peek',back};
      return travel(v,path,place.yaw,2.65,()=>peek.begin(place));
    }
  }

  function play(dt){
    const v=visit;
    cat.idleTime=0;
    if(v.kind==='ball'){
      if(borrowed&&v.appear<1&&v.move&&!offer.active){
        v.appear=Math.min(1,v.appear+dt/.36);
        rolling.ball.scale.setScalar(ease(v.appear));
      }
      offer.update(dt);
    }
    if(v.move)return;
    v.time+=dt;
    const t=v.time;
    if(v.kind==='peek'){
      peek.update(dt);
      if(!peek.active)travel(v,v.back,front,2.24,finish);
    }else if(v.kind==='plush'){
      if(!v.hold)return;
      v.hold.pose(ease((t-.18)/.68)*ease((3.7-t)/.72));
      if(t>=.88&&t-dt<.88)cat.faceYaw(front);
      if(t>=2.45&&t-dt<2.45)cat.faceYaw(v.yaw);
      v.look.y=1-1.3*ease((t-1)/.4)*ease((2.9-t)/.6);
      if(t>=3.75)finish();
    }else if(v.lifting&&t>=.66){
      v.lifting=false;
      travel(v,v.back,front,1.85,()=>{v.show=true});
    }else if(v.show&&t>=.48){
      v.show=false;
      if(!offer.present(front))finish();
    }else if(offer.delivered){
      invitation=6;
      finish();
      invite();
    }
  }

  function update(dt,reduced){
    if(reduced||cat.night){
      finish();putAway();
      return false;
    }
    if(visit){play(dt);return true}
    if(invitation>0){
      cat.idleTime=0;
      invitation-=dt;
      if(borrowed)rolling.ball.scale.setScalar(ease(invitation/.42));
      if(invitation<=0)putAway();
      return true;
    }
    if(!remaining||cat._outing||cat.jump||cat.happyTime||cat.idleTime>=11)return false;
    wait-=dt;
    if(wait>0)return false;
    while(remaining>0){
      const activity=[plush,fetch,hide][next];
      next=(next+1)%3;
      remaining--;
      if(activity())return true;
    }
    return false;
  }
  return {
    update,
    cancel(keepBall=false){
      // Тап по мячу, пока котёнок ещё несёт его. После отмены захвата
      // мяч должен упасть из лап, а не перенестись в исходную точку.
      if(keepBall&&visit?.kind==='ball'){
        const p=rolling.ball.position.clone();
        offer.cancel();
        rolling.ball.position.copy(p);
        invitation=6;
      }
      finish();
      if(!keepBall)putAway();
      else if(invitation>0){
        if(borrowed)rolling.ball.scale.setScalar(1);
        invitation=6;
      }
      wait=5;remaining=3;
    },
    get active(){return !!visit||invitation>0},
    get fetching(){return visit?.kind==='ball'},
    get offered(){return invitation>0},
    get carrying(){return !!offer.active},
  };
}
