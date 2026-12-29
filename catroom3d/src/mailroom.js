import {echoes} from './passport.js';
import * as T from 'three';
import {read,write,profile,currentProfile} from './book.js';
import {gameCount,cards,sections,zones} from './post.js';
import {cardFor,playUrl,deliveries,unopened,openMail,gardenCard} from './site-post.js';
import {createToy,giftBox,makePreviews,makeEffects} from './toymaker.js';

const by=id=>document.getElementById(id);
const elm=(tag,text,cls='')=>{
  const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
};
const button=(text,action)=>{
  const b=elm('button',text);b.type='button';b.onclick=action;return b;
};
const link=(text,id)=>{
  const a=elm('a',text);a.href=playUrl(id);return a;
};
const image=(src)=>{const img=new Image();img.src=src;img.alt='';return img};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export function createPost({world,cat,audio,places,shadow,stage,canStart,travel,roomNow,rest,remember,stars,bubble,hideBubble,layout}){
  const dialog=by('postOffice'),show=by('toyShow'),preview=makePreviews(world.renderer);
  const dock=new T.Group();dock.userData.interactive='playPost';
  dock.rotation.y=.68;world.scene.add(dock);
  const box=giftBox(),effects=makeEffects(dock);dock.add(box.g);box.g.visible=false;
  const point=new T.Vector3(),saved=read('postPlaces');
  const presents=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};
  let chosen,tab=0,displayed,model,performance=null,turn=0;
  let owned=new Set(),pending=new Set();
  // The shelves show only opened parcels. Reuse the same thumbnails as the catalogue,
  // so displaying a full collection adds at most 15 textured planes to the scene.
  const prints=new Map(),board=new T.PlaneGeometry(.74,.74);
  const items=places.gems.map((gem,i)=>{
    const stamp=new T.Mesh(board,new T.MeshBasicMaterial({transparent:true,depthWrite:false,alphaTest:.02}));
    stamp.position.copy(gem.position);stamp.position.z=-2.68;stamp.visible=false;
    stamp.rotation.y=.23;
    places.areas.attic.add(stamp);
    return stamp
  });
  function stock(){
    if(roomNow()!=='attic')return;
    const ids=read('petPostSeen',[]);
    const opened=Array.isArray(ids)?ids.filter(id=>owned.has(id)&&id!==gardenCard.id):[];
    if(owned.has(gardenCard.id)&&!pending.has(gardenCard.id))opened.push(gardenCard.id);
    const shown=opened.slice(-items.length);
    items.forEach((stamp,i)=>{
      const card=cardFor(shown[i]);
      places.gems[i].visible=!card;
      stamp.visible=!!card;
      if(!card)return;
      if(!prints.has(card.model)){
        const tex=new T.TextureLoader().load(preview(card.model));
        tex.colorSpace=T.SRGBColorSpace;
        prints.set(card.model,tex)
      }
      stamp.material.map=prints.get(card.model);
      stamp.userData.interactive='collect:'+card.id;
    });
  }

  const baseShadow=new T.Mesh(new T.PlaneGeometry(3.2,2.4),shadow.clone());
  baseShadow.material.opacity=.56;baseShadow.rotation.x=-Math.PI/2;
  baseShadow.position.y=-.018;baseShadow.userData.noHit=true;dock.add(baseShadow);
  function sync(){
    owned=new Set(deliveries());pending=new Set(unopened());
    stock();places.details.letterBox.visible=pending.size>0;
    if(pending.size)by('postButton').dataset.new=pending.size;
    else delete by('postButton').dataset.new;
    const count=cards.filter(c=>c.section!==4&&owned.has(c.id)).length;
    by('mailCount').textContent='Подарки из игр · '+count+' из '+gameCount+(pending.size?' · К открытию — '+pending.size:'');
  }
  function display(card){
    if(model)dock.remove(model.root);
    displayed=card;model=null;dock.visible=!!card;
    if(!card)return;
    const outside=card.zone==='garden';
    dock.position.set(outside?1.06:1.33,.05,outside?.54:-.15);
    model=createToy(card.model);dock.add(model.root);dock.scale.setScalar(.68);
    model.pose(0,0,turn)
  }
  function place(){
    stock();
    const zone=roomNow(),id=presents[zone];
    const c=cardFor(id);
    display(owned.has(id)&&!pending.has(id)&&c?.zone===zone?c:null)
  }
  function open(id,section){
    if(!canStart())return;
    if(performance)finish();
    sync();
    const card=cardFor(id)||cardFor([...pending].at(-1))||chosen||cardFor('word-train');
    tab=section??(pending.has(card.id)?-1:card.section);
    choose(card);
    if(!dialog.open)dialog.showModal();
  }
  function choose(card){
    chosen=card;
    const {id,zone,title,name,model:type,task,effect}=card;
    const have=owned.has(id),fresh=pending.has(id),active=presents[zone]===id;
    by('mailStatus').textContent=fresh?'Посылка':have?(active?'На месте':'Получено'):'За игру';
    by('mailArt').src=preview(type);
    by('mailSource').textContent=card.section===4?'Путь Буквоши · '+title:title;
    by('mailArea').textContent='📍 '+zones[zone];
    by('mailName').textContent=name;
    by('mailDesc').textContent=have?effect:task;
    const actions=by('mailActions');
    actions.replaceChildren();
    if(have){
      actions.append(button(fresh?'🎁 Открыть':active?'▶ Поиграть':'Поставить и играть',()=>perform(card,false)));
      if(active)actions.append(button('Убрать',()=>{
        delete presents[zone];write('postPlaces',presents);place();choose(card);
      }));
      actions.append(link('К заданию',id));
      if(echoes().some(x=>x.id===id))actions.append(button('✨ Оживить',()=>{
        dialog.close();window.dispatchEvent(new CustomEvent('pet:show',{detail:id}))
      }));
    }else actions.append(link('▶ К заданию',id),button('Посмотреть в 3D',()=>perform(card,true)));
    const nav=by('mailTabs'),list=by('mailCards');nav.replaceChildren();list.replaceChildren();
    ['Мои',...sections].forEach((txt,i)=>{
      const idx=i-1;
      const b=button(txt,()=>{
        tab=idx;
        const next=idx===-1?cardFor([...pending].at(-1)??[...owned].at(-1)):cards.find(c=>c.section===idx);
        choose(next||chosen);
        by('mailTabs').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      });
      b.setAttribute('aria-pressed',String(tab===idx));nav.append(b);
    });
    const batch=tab<0?[...owned].reverse().map(cardFor).sort((a,b)=>Number(pending.has(b.id))-Number(pending.has(a.id))):cards.filter(c=>c.section===tab);
    if(!batch.length)list.append(elm('p','Здесь будут твои подарки. Выбери игру в соседнем разделе.','mail-empty'));
    for(const entry of batch){
      const b=button('',()=>{
        choose(entry);
        by('mailActions').firstElementChild?.focus({preventScroll:true});
      });
      b.setAttribute('aria-pressed',String(id===entry.id));
      const state=pending.has(entry.id)?'Посылка':owned.has(entry.id)?'Получено':'Задание';
      b.setAttribute('aria-label',entry.name+' · '+entry.title+' · '+state);
      const art=elm('div','','art');
      art.append(image(preview(entry.model)),elm('span',pending.has(entry.id)?'🎁':owned.has(entry.id)?'✓':'🔒'));
      b.append(art,elm('strong',entry.name),elm('small',entry.title,'mail-game'));list.append(b)
    }
    by('mailBody').scrollTop=0;
  }
  function startScene(fresh){
    box.g.visible=fresh;model.root.visible=!fresh;
    box.lid.position.y=1;box.lid.rotation.z=0;box.g.scale.setScalar(1);
    performance={time:0,unpacking:fresh,elapsed:0,ready:false,sound:0,trial:!owned.has(displayed.id)};
    by('toyLabel').textContent=fresh?'Посылка из игры «'+displayed.title+'»':(performance.trial?'Примерка · ':'')+displayed.name;
    by('toyFinish').textContent=performance.trial?'Закрыть':'Готово';
    by('toyReplay').disabled=fresh;show.hidden=false;
    turn++;hideBubble();cat.playTime=null;
    cat.moveTo(dock.position.x-1.54,dock.position.z+1.23,{speed:2.9,faceYaw:1.61});
    world.focusMail(dock.position,reduced.matches)
  }
  function perform(card,trial){
    if(!canStart()||(!trial&&!owned.has(card.id)))return;
    dialog.close();
    if(performance)finish();
    rest();travel(card.zone);
    if(roomNow()!==card.zone)return;
    stage(true);
    if(!trial&&!pending.has(card.id)){presents[card.zone]=card.id;write('postPlaces',presents)}
    display(card);dock.scale.setScalar(.88);
    document.body.classList.add('show-post');
    layout();startScene(!trial&&pending.has(card.id));
  }
  function finish(){
    if(!performance)return;
    const trial=performance.trial||performance.unpacking;
    stage(false);cat.gaze=null;cat.playTime=null;
    performance=null;box.g.visible=false;effects('',0,0);
    hideBubble();show.hidden=true;
    document.body.classList.remove('show-post');
    layout();world.resetCamera(reduced.matches);
    if(trial)place();
    else{model.root.visible=true;model.root.scale.setScalar(1);model.pose(0,0,turn);dock.scale.setScalar(.68)}
    cat.idleTime=0;cat.faceYaw(.68)
  }
  function reveal(){
    const c=displayed;
    if(performance.unpacking){
      if(openMail(c.id)){
        presents[c.zone]=c.id;write('postPlaces',presents);
        sync();remember(c.name+' · '+c.title)
      }
      performance.unpacking=false;by('toyReplay').disabled=false;
      box.g.visible=false;model.root.visible=true;
      by('toyLabel').textContent=c.name+' · '+zones[c.zone];
    }
    performance.ready=true;performance.elapsed=0;audio.chime(false);
    if(!reduced.matches){stars(dock.getWorldPosition(point).setY(1.05),10);cat.celebrate(.72)}
    bubble(c.say,2200)
  }
  function again(){
    if(!performance||performance.unpacking)return;
    effects('',0,0);model.pose();startScene(false)
  }
  function touch(kind,ray){
    const a=performance;
    if(!a)return;
    if(kind==='cat'){
      if(!cat.sleeping&&!cat.habit)cat.celebrate(.53);
      audio.purr();bubble('Мур-р!',1100);return;
    }
    if(kind!=='playPost')return;
    if(a.unpacking){a.time=Math.max(a.time,1.42);return}
    if(!a.ready)return;
    if(displayed.model==='piano'){
      const hit=ray.intersectObject(model.root,true).find(h=>h.object.userData.note!==undefined);
      if(!hit){if(a.ended)again();return}
      const note=hit.object.userData.note;
      audio.key(note);
      hit.object.userData.until=a.elapsed+.31;
      if(reduced.matches)model.pose(a.elapsed,0,turn);
      else stars(hit.point,3);
      if(!a.trial||!a.ended)by('toyLabel').textContent='♫ '+['До','До ♯','Ре','Ре ♯','Ми','Фа','Фа ♯','Соль','Соль ♯','Ля','Ля ♯','Си','До'][note];
      return;
    }
    if(a.ended){again();return}
    if(displayed.model==='train'){
      a.faster=1.28;audio.squeak(757)
    }else if(displayed.model==='mice')audio.squeak(1010);
    else if(displayed.model==='bell')audio.chime(true);
    else audio.pop(620);
    if(!reduced.matches){
      stars(dock.getWorldPosition(point).setY(.85),4);
      cat.celebrate(.45)
    }
  }

  function update(dt){
    if(!performance||document.hidden)return;
    const a=performance;
    a.time+=dt;
    const motion=!reduced.matches;
    const wait=motion?(a.unpacking?2.08:.8):.1;
    if(!a.ready){
      if(a.unpacking&&motion){
        cat.gaze={x:-.7,y:.9};
        cat.playTime=a.time;
        const k=Math.min(1,Math.max(0,(a.time-1.41)/.67));
        box.lid.position.y=1+k*1.52;
        box.lid.rotation.z=.09*Math.sin(20*a.time)+k*.65;
        box.g.scale.setScalar(1-.94*k*k);
      }
      if(a.time<wait)return;
      reveal()
    }
    if(a.faster>0){a.faster-=dt;a.elapsed+=dt*1.76}
    a.elapsed+=dt;
    const t=a.elapsed,c=displayed;
    const p=Math.min(1,t/5.6);
    if(motion){
      cat.playTime=t;
      const soaring=['rocket','cup','firefly','wand','projector'].includes(c.model);
      cat.gaze={x:-.67+.26*Math.cos(t*2.7),y:soaring?-.77*Math.sin(Math.PI*p):.64+.23*Math.sin(t*3.1)};
      const k=Math.min(1,t*3.4);
      model.root.scale.setScalar(.3+.7*k+.19*Math.sin(Math.PI*k));
      model.pose(t,p===1?0:p,turn);effects(c.model,p===1?0:p,t);
    }
    if(!motion&&c.model==='piano')model.pose(t,0,turn);
    if(t>1.6&&!a.gesture){
      a.gesture=true;
      if(c.model==='cookies')cat.gesture('Wash');
      else if(c.model==='cup'||c.model==='rocket'||c.model==='piano')cat.gesture('Stretch');
      else if(c.model==='mice'||c.model==='snake')cat.gesture('Scratch');
      else if(c.model==='book')audio.purr()
    }
    if(t>a.sound&&p<1){
      a.sound=t+1.3;
      if(['soap','fish','stamp'].includes(c.model))audio.pop(505+90*Math.sin(t));
      if(c.model==='mice')audio.squeak(816);
      if(c.model==='bell'&&t>1&&t<2)audio.chime(true);
      if(c.model==='train')audio.thud()
    }
    if(p===1&&!a.ended){
      a.ended=true;
      if(motion)stars(dock.getWorldPosition(point).setY(.85),5);
      if(a.trial)by('toyLabel').textContent='Задание · '+c.task;
      else if(c.model==='piano')by('toyLabel').textContent='Нажимай на клавиши!';
      else if(c.model==='train')by('toyLabel').textContent='Нажми на поезд · Ещё слово';
      else by('toyLabel').textContent=c.name+' · Нажми ещё раз';
    }
  }
  by('postButton').onclick=()=>open();by('mailClose').onclick=()=>dialog.close();
  by('toyFinish').onclick=()=>{const trial=performance?.trial,id=displayed?.id;finish();if(trial)open(id)};
  by('toyReturn').onclick=()=>{const id=displayed?.id;finish();open(id)};
  by('toyReplay').onclick=again;
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&performance)finish()});
  function resume(){
    if(currentProfile()!==profile){location.reload();return}
    sync();if(dialog.open)choose(chosen);
  }
  window.addEventListener('focus',resume);
  window.addEventListener('pageshow',resume);
  sync();place();
  return {dock,open,update,place,touch,
    get displayed(){return displayed},
    playId(id){const c=cardFor(id);if(c&&owned.has(id))perform(c,false)},
    get pending(){return pending.size},get active(){return !!performance},play(){if(displayed&&!performance)perform(displayed,false)}}
}
