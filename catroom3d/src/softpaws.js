import * as T from 'three';

// Additive poses over the exported kitten clips. Restore the exact pose before
// the next mixer tick, including frames where a channel has a constant value.
export function makePaws(model){
  const bone=name=>{
    const node=model.getObjectByName(name);
    return node&&{node,base:node.quaternion.clone()}
  };
  const arms=['L','R'].map((side,i)=>({
    side:i?-1:1,upper:bone('UpperArm'+side),lower:bone('LowerArm'+side),ear:bone('Ear'+side),
    wrist:bone('Wrist'+side),toes:[1,2,3].map(n=>bone('Toe'+n+side))
  }));
  const spine=bone('Spine'),chest=bone('Chest');
  const bones=[spine,chest,...arms.flatMap(({upper,lower,ear,wrist,toes})=>[upper,lower,ear,wrist,...toes])].filter(Boolean);
  if(!bones.length)return;
  const forward=new T.Quaternion(),space=new T.Quaternion(),turn=new T.Quaternion(),target=new T.Quaternion();
  const axis=new T.Vector3(),aim=new T.Vector3();
  let blend=0,visiting=0,joy=0,stride=0,stepPhase=0,applied=false;
  const gentle=matchMedia('(prefers-reduced-motion: reduce)');
  function direct(part,x,y,z,weight){
    if(!part)return;
    const {node,base}=part;
    // The exported upper arm and forearm both point down their local +Y.
    node.parent.getWorldQuaternion(space).invert().multiply(forward);
    aim.set(x,y,z).normalize().applyQuaternion(space);
    axis.set(0,1,0).applyQuaternion(base);
    turn.setFromUnitVectors(axis,aim);
    target.multiplyQuaternions(turn,base);
    node.quaternion.slerp(target,weight)
  }
  return {
    restore(){
      if(applied)for(const {node,base} of bones)node.quaternion.copy(base);
      applied=false
    },
    contact(out){
      if(!applied||!arms.every(a=>a.lower))return false;
      out.set(0,0,0);
      for(const a of arms){
        const part=a.wrist||a.lower;
        out.add(part.node.localToWorld(aim.set(0,a.wrist ? .113 : .204,0)));
      }
      out.multiplyScalar(.5);return true
    },
    pose(dt,t,idle,playTime,twitch,hug=0,reach=0,happy=false,walkPhase=null,jump=0){
      const playing=Number.isFinite(playTime)&&playTime<5.7&&!gentle.matches;
      blend=T.MathUtils.damp(blend,idle?1:0,idle?6:15,dt);
      visiting=T.MathUtils.damp(visiting,playing?1:0,6,dt);
      joy=T.MathUtils.damp(joy,happy?1:0,9,dt);
      stride=T.MathUtils.damp(stride,walkPhase!=null?1:0,12,dt);
      const motion=gentle.matches?0:1;
      if(blend<.002&&hug<.002&&motion*Math.max(joy,stride,jump)<.002)return;
      for(const {node,base} of bones)base.copy(node.quaternion);
      applied=true;
      model.getWorldQuaternion(forward);
      // Shift weight through the torso. Legs and the root keep the clip's contacts.
      const step=motion*stride;
      if(Number.isFinite(walkPhase))stepPhase=walkPhase*2*Math.PI;
      const tilt=motion*(.038*blend*Math.sin(1.71*t)+.06*joy*Math.sin(5.3*t));
      const breathe=motion*.025*blend*Math.sin(2.35*t);
      spine?.node.rotateZ(tilt+.046*step*Math.sin(stepPhase));
      spine?.node.rotateX(breathe-.061*jump*motion);
      chest?.node.rotateZ(-.46*tilt);
      chest?.node.rotateY(.083*step*Math.sin(stepPhase-.32)+.041*visiting*blend*Math.sin((playTime||0)*3.95));
      chest?.node.rotateX(.64*breathe+.078*hug*reach+.044*joy*motion*Math.sin(5.3*t-.42));
      for(const {upper,lower,ear,wrist,toes,side:s} of arms){
        const phase=(playTime||0)*3.95+(s>0?0:Math.PI);
        const lift=visiting*Math.pow(Math.max(0,Math.sin(phase)),2);
        const follow=visiting*Math.pow(Math.max(0,Math.sin(phase-.48)),2);
        const breath=gentle.matches?0:Math.sin(t*2.35+s*.53);
        direct(upper,s*(.13+.03*breath),-.91+lift*.86,.31+.045*breath+lift*.58,blend*.89);
        direct(lower,s*(-.39-.06*breath+follow*.22),-.61+.044*breath+follow*.93,.69+follow*.25,blend*.89);
        const swing=5.3*t+s*.53;
        const free=motion*(1-hug);
        upper?.node.rotateZ(free*s*(.106*joy*Math.sin(swing)+.114*jump));
        lower?.node.rotateZ(free*s*(.164*joy*Math.sin(swing-.63)+.088*jump));
        lower?.node.rotateY(free*s*(.08*blend*Math.sin(2.35*t-.6+s*.53)+.13*joy*Math.cos(swing-.63)));
        // The wrist follows the elbow. Close the toes only as the toy reaches the paws.
        const flick=visiting*blend*Math.max(0,Math.sin(phase-.91));
        wrist?.node.rotateX(.21*hug*(1-reach)+free*(.18*flick+.13*joy*Math.sin(swing-1.11)));
        wrist?.node.rotateZ(s*free*(.09*step*Math.sin(stepPhase-.52)+.07*blend*Math.sin(2.35*t-1+s)));
        toes.forEach((toe,j)=>{
          const grip=.26*hug*(1-.79*reach)+free*(.16*flick+.05*blend*(1+Math.sin(2.35*t+j*.47)));
          toe?.node.rotateX(grip);
          toe?.node.rotateZ(s*(1-j)*.27*grip);
        });
        if(hug>.002){
          const bob=gentle.matches?0:.036*Math.sin(t*7.7+s*.4);
          direct(upper,-s*.13,-.65-.54*reach+bob,.815,hug);
          direct(lower,-s*.535,.182-.76*reach+bob,.82,hug)
        }
        if(ear&&!gentle.matches)ear.node.rotateZ(blend*(.026*Math.sin(t*1.74+s)+twitch*(s>0?1:-.37)))
      }
    }
  }
}
