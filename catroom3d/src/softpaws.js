import * as T from 'three';

// Additive poses over the exported kitten clips. Restore the exact pose before
// the next mixer tick, including frames where a channel has a constant value.
export function makePaws(model){
  const bone=name=>{
    const node=model.getObjectByName(name);
    return node&&{node,base:node.quaternion.clone()}
  };
  const arms=['L','R'].map((side,i)=>({
    side:i?-1:1,upper:bone('UpperArm'+side),lower:bone('LowerArm'+side),ear:bone('Ear'+side)
  }));
  const bones=arms.flatMap(({upper,lower,ear})=>[upper,lower,ear]).filter(Boolean);
  if(!bones.length)return;
  const forward=new T.Quaternion(),space=new T.Quaternion(),turn=new T.Quaternion(),target=new T.Quaternion();
  const axis=new T.Vector3(),aim=new T.Vector3();
  let blend=0,visiting=0,applied=false;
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
      for(const a of arms)out.add(a.lower.node.localToWorld(aim.set(0,.204,0)));
      out.multiplyScalar(.5);return true
    },
    pose(dt,t,idle,playTime,twitch,hug=0,reach=0){
      const playing=Number.isFinite(playTime)&&playTime<5.7&&!gentle.matches;
      blend=T.MathUtils.damp(blend,idle?1:0,idle?6:15,dt);
      visiting=T.MathUtils.damp(visiting,playing?1:0,6,dt);
      if(blend<.002&&hug<.002)return;
      for(const {node,base} of bones)base.copy(node.quaternion);
      applied=true;
      model.getWorldQuaternion(forward);
      for(const {upper,lower,ear,side:s} of arms){
        const phase=(playTime||0)*3.95+(s>0?0:Math.PI);
        const lift=visiting*Math.pow(Math.max(0,Math.sin(phase)),2);
        const reach=visiting*Math.pow(Math.max(0,Math.sin(phase-.48)),2);
        const breath=gentle.matches?0:Math.sin(t*2.35+s*.53);
        direct(upper,s*(.13+.03*breath),-.91+lift*.86,.31+.045*breath+lift*.58,blend*.89);
        direct(lower,s*(-.39-.06*breath+reach*.22),-.61+.044*breath+reach*.93,.69+reach*.25,blend*.89);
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
