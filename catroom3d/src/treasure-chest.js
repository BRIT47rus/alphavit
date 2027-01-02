import * as T from 'three';
import {joinPieces} from './soft-decor.js';

// Деревянный сундук. Карта и стрелка компаса крепятся к петле вместе с крышкой.
export function treasureChest(attic){
  const root=new T.Group(),lid=new T.Group();
  root.position.set(-2.8,0,0);
  root.userData.interactive='treasure';
  lid.name='TreasureLid';lid.position.set(-.72,.8,0);
  root.add(lid);attic.add(root);
  const wood=0xb46241,oak=0xd68948,gold=0xffc043,ink=0x613442;
  const cube=new T.BoxGeometry(),jewel=new T.OctahedronGeometry(),parts=new T.Group();
  function put(color,x,y,z,w,h,d,geo=cube){
    const item=new T.Mesh(geo,new T.MeshLambertMaterial({color}));
    item.position.set(x,y,z);item.scale.set(w,h,d);parts.add(item);
    return item;
  }
  function finish(parent){
    const mesh=joinPieces(parts);
    mesh.castShadow=true;mesh.receiveShadow=true;
    parent.add(mesh);parts.clear();
    return mesh;
  }
  put(wood,0,.37,0,1.43,.74,1.88);
  put(ink,0,.744,0,1.4,.02,1.84);
  for(const s of [-1,1]){
    put(oak,s*.67,.76,0,.1,.08,1.88);
    put(oak,0,.76,s*.88,1.34,.08,.12);
    put(gold,0,.4,s*.66,1.49,.8,.14);
    for(const y of [.15,.61])put(wood,.75,y,s*.66,.02,.055,.055);
    put(oak,0,.38+s*.24,0,1.445,.042,1.9);
  }
  put(gold,.75,.66,0,.1,.3,.34);
  put(ink,.807,.7,0,.021,.12,.12,jewel);
  put(ink,.81,.62,0,.025,.1,.055);
  finish(root);
  put(oak,.72,.126,0,1.46,.25,1.93);
  put(wood,.72,.24,0,1.37,.085,1.86);
  for(const z of [-.66,.66])put(gold,.72,.15,z,1.51,.3,.14);
  put(gold,1.46,.067,0,.09,.175,.34);
  finish(lid);
  for(const [color,x,z,height] of [
    [0x42cfa7,.19,-.54,.35],[0xff7897,-.08,-.28,.49],[gold,.19,.12,.32],
    [0x77bafe,-.13,.37,.45],[0xc684ff,.23,.58,.31]
  ])put(color,x,0,z,.23,height,.24,jewel).rotation.x=z*.48;
  const jewels=finish(root);
  jewels.visible=false;
  let elapsed=0,active=false;
  function close(){
    active=false;lid.rotation.z=0;jewels.visible=false;
  }
  return {
    close,
    open(){if(!active){elapsed=0;active=true}},
    update(dt,reduced){
      if(!active)return;
      elapsed+=dt;
      if(elapsed>=3.6)return close();
      const u=reduced?1:T.MathUtils.smoothstep(Math.min(elapsed,3.6-elapsed),0,.68);
      lid.rotation.z=1.28*u;
      jewels.visible=u>.11;
      jewels.position.y=.38+.49*u;
    }
  };
}
