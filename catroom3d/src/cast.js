import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {clone} from '../vendor/addons/utils/SkeletonUtils.js';

// V5 is centred between the feet, faces +Z and is about 2 units tall.
// The smaller room figures and their portraits use the same floor pivot.
const cast={
  cat:['Bukwosha',.85], hare:['Pusha',.91], pup:['Bublik',.81], owl:['Umka',.79],
  squirrel:['Ryzhulya',.80], penguin:['Lyodik',.79]
};
export const friendPortrait=kind=>new URL('../assets/reader/cast/'+cast[kind][0]+'.webp',import.meta.url).href;
const models=new Map(),portraits=new Map();
const loader=new GLTFLoader();

// Keep at most two recently used rigs. Each visitor owns its mixer and bones,
// but shares geometry, materials and textures with the cached template.
function release(scene){
  const resources=new Set();
  scene.traverse(n=>{
    for(const m of [n.material].flat())if(m){
      for(const value of Object.values(m))if(value?.isTexture)resources.add(value);
      resources.add(m);
    }
    if(n.geometry)resources.add(n.geometry);
    if(n.skeleton)resources.add(n.skeleton);
  });
  for(const item of resources){
    item.dispose();
    if(item.isTexture)item.source?.data?.close?.();
  }
}
function trim(){
  for(const [name,entry] of models){
    if(entry.users)continue;
    if(!entry.data)entry.controller.abort();
    else if(models.size<=2)continue;
    else release(entry.data.scene);
    models.delete(name);
  }
}
function acquire(name){
  let entry=models.get(name);
  if(!entry){
    const controller=new AbortController();
    entry={users:0,controller};
    const url=new URL('../assets/models/cast/'+name+'.glb',import.meta.url);
    entry.ready=fetch(url,{signal:controller.signal}).then(response=>{
      if(!response.ok)throw new Error('HTTP '+response.status);
      return response.arrayBuffer();
    }).then(data=>loader.parseAsync(data,'')).then(data=>{
      if(controller.signal.aborted){release(data.scene);return null}
      return entry.data=data;
    }).catch(error=>{
      if(models.get(name)===entry)models.delete(name);
      if(!controller.signal.aborted)console.warn('Оставляем портрет '+name,error);
      return null;
    });
  }
  models.delete(name);models.set(name,entry);
  entry.users++;trim();
  return entry;
}

const hitShape=new T.BoxGeometry(1,1,1),hitPaint=new T.MeshBasicMaterial({visible:false});
const shade=new T.PlaneGeometry(1.14,.72);
const shadowPaint=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.19,.12,.19,.25*pow(max(0.,1.-dot(p,p)),2.));}'
});
function portrait(kind){
  if(!portraits.has(kind)&&typeof Image!=='undefined'){
    const tex=new T.TextureLoader().load(friendPortrait(kind));
    tex.colorSpace=T.SRGBColorSpace;
    portraits.set(kind,tex);
  }
  return new T.Sprite(new T.SpriteMaterial({
    map:portraits.get(kind)||null,transparent:true,depthWrite:false,toneMapped:false
  }));
}

export function friend(kind,{flat=false}={}){
  const [name,scale]=cast[kind],root=new T.Group();
  root.name=name;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const picture=portrait(kind),shadow=new T.Mesh(shade,shadowPaint),hit=new T.Mesh(hitShape,hitPaint);
  // Ryzhulya's large tail fills the right half of her portrait.
  picture.center.set(kind==='squirrel'?.27:.5,.05);
  picture.scale.setScalar(scale*2.24);
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;
  hit.scale.set(kind==='squirrel'?1.26:1.04,scale*2.03,.72);
  hit.position.set(kind==='squirrel'?.13:0,scale,0);
  shadow.raycast=picture.raycast=()=>{};
  root.add(shadow,picture,hit);
  let lease,model,ball,mixer,active,previous,remaining=0,age=0,motion='Idle',disposed=false,still=false;
  function play(clip){
    motion=clip;age=0;
    if(!model)return;
    const next=mixer.clipAction(lease.data.animations.find(c=>c.name===clip));
    previous?.stop();previous=null;
    if(active&&active!==next&&!reduced?.matches){
      previous=active;remaining=.18;
      previous.stopFading().setEffectiveWeight(1).fadeOut(remaining);
    }else active?.stop();
    active=next.reset().setEffectiveWeight(1).play();
    if(previous)active.fadeIn(remaining);
    if(ball)ball.visible=clip==='Catch'&&!previous;
    // At reduced motion show a still pose for each response, including the ball.
    still=!!reduced?.matches;
    if(still)active.time=clip==='Idle'?0:clip==='Catch'?.37:clip==='Jump'?.71:1.14;
    mixer.update(0);
  }
  async function promote(){
    if(disposed||lease||typeof Image==='undefined')return;
    const here=lease=acquire(name),data=await here.ready;
    if(lease!==here||disposed||model)return;
    if(!data){demote();return}
    model=clone(data.scene);
    model.scale.setScalar(scale);
    model.traverse(n=>{
      if(n.isMesh){n.frustumCulled=false;n.raycast=()=>{}}
      if(/Ball$/.test(n.name))ball=n;
    });
    mixer=new T.AnimationMixer(model);
    play(motion);
    picture.visible=false;root.add(model);
  }
  function demote(){
    if(!lease)return;
    if(model){
      mixer.stopAllAction();mixer.uncacheRoot(model);
      model.traverse(n=>n.skeleton?.dispose());
      root.remove(model);picture.visible=true;
      model=mixer=ball=active=previous=null;
    }
    lease.users--;lease=null;trim();
  }
  function pose(dt){
    age+=dt;
    if(motion!=='Idle'&&age>=2.94)play('Idle');
    if(model){
      if(still!==!!reduced?.matches)play(motion);
      if(still)return;
      mixer.update(dt);
      if(previous&&(remaining-=dt)<=0){
        previous.stop();previous=null;
        if(ball)ball.visible=motion==='Catch';
      }
    }else{
      const t=reduced?.matches?0:age;
      const lift=motion==='Idle'?0:Math.max(0,Math.sin(t*5.2))*Math.max(0,1-t*.58);
      picture.position.y=.135*lift;
      picture.material.rotation=.076*lift+.022*Math.sin(t*2.14);
    }
  }
  if(!flat&&!globalThis.navigator?.connection?.saveData)promote();
  return {root,play,pose,promote,demote,hit,get live(){return !!model},
    dispose(){disposed=true;demote();picture.material.dispose();root.removeFromParent()}
  };
}
