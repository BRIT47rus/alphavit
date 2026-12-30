// Приглашение можно проигнорировать. Только после выбора истории
// прячем обычные действия и ведём ребёнка по одному шагу за раз.
const $=id=>document.getElementById(id);
const prompts={
  rabbit:['Где зайка?','Найти зайку','Дать зайку Буквоше'],
  bed:['Пора спать','Подсказать, где лежанка','Уложить зайку на лежанку'],
  lights:['Гасим свет?','Подсказать, где огоньки','Погасить гирлянду'],
  food:['Хочу кушать','Выбрать угощение','Открыть миску','🥣'],
  pet:['Обнимемся?','Погладить Буквошу','','🧡'],
};

function place(element,x,y){
  element.style.left=Math.round(x)+'px';
  element.style.top=Math.round(y)+'px';
}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));

export function createWishes(ctx){
  const {world,cat,room,walk,bulbs,life,reduced,project,audio}=ctx;
  const layer=$('wishes'),cloud=$('wishCloud'),mark=$('wishTarget'),trail=$('wishTrail');
  const exit=$('storyExit'),again=$('storyAgain'),sky=$('starBunny');
  const point=cat.group.position.clone(),head=point.clone();
  const lights=bulbs.map((mesh,i)=>{
    const glow=document.createElement('i');
    glow.className='bulb-glow';glow.hidden=true;glow.style.setProperty('--delay',(-i*.23)+'s');
    layer.append(glow);
    return {mesh,glow};
  });
  let stage='',wish='',origin=null,wait=0,offered=false,reminder=0;
  let keyboard=false;
  const bunny=()=>walk.starters().find(it=>it.type==='bunny').obj;
  const bed=room.bed.position;
  function display(next){
    if(wish===next&&layer.dataset.stage===stage)return;
    wish=next;
    layer.dataset.stage=stage;
    layer.hidden=!stage&&!next;
    layer.dataset.wish=next;
    cloud.hidden=!next;
    trail.hidden=true;
    exit.hidden=!stage;
    again.hidden=sky.hidden=stage!=='sleep';
    const prompt=prompts[next];
    mark.hidden=!prompt?.[2];
    for(const light of lights)light.glow.hidden=next!=='lights';
    if(prompt){
      $('wishText').textContent=prompt[0];
      $('wishIcon').textContent=prompt[3]||'';
      cloud.setAttribute('aria-label',stage?prompt[0]+'. Показать следы':prompt[1]);
      mark.setAttribute('aria-label',prompt[2]);
    }
    if(stage&&keyboard)(stage==='sleep'?again:mark.hidden?exit:mark).focus({preventScroll:true});
  }
  function transition(next){
    stage=next;
    // У переходов с движением нет доступной цели до прибытия котёнка.
    display(prompts[stage]?stage:'');
    const from=cat.group.position.clone().setY(.96);
    if(stage==='rabbit')world.storyView(from,bunny().position.clone().setY(.87),1.74,reduced.matches);
    if(stage==='bed')world.storyView(from,bed.clone().setY(.86),1.82,reduced.matches);
    if(stage==='lights')world.storyView(from,bulbs[4].getWorldPosition(point),1.64,reduced.matches);
    if(stage==='sleep'){
      document.body.classList.add('bunny-dream');
      const pillow=bed.clone().setY(.95);
      world.storyView(pillow,pillow,2.95,reduced.matches);
    }
    position();
  }
  function stop(){
    if(!stage)return;
    stage='';
    walk.cancel();cat.cancelWalk();cat.bedtime=false;cat.wake();
    cat.group.position.copy(origin);
    cat.faceYaw(.64);
    life.setDreaming(false);
    document.body.classList.remove('bedtime-story','bunny-dream');
    world.controls.enabled=true;
    display('');
    ctx.layout();world.resetCamera(reduced.matches);
    if(keyboard)$('menuBtn').focus({preventScroll:true});
  }
  function start(action='rabbit',byKeyboard=false){
    if(stage||!ctx.ready())return;
    keyboard=byKeyboard;
    const carrying=action==='tucking';
    ctx.prepare(carrying);
    origin=cat.group.position.clone();
    offered=true;
    document.body.classList.add('bedtime-story');
    world.controls.enabled=false;
    stage=action;
    ctx.layout();
    if(carrying){tuck();return}
    transition('rabbit');
    if(action==='getting')advance();
  }
  function tuck(){
    transition('tucking');
    walk.tuckBunny(()=>{
      if(stage!=='tucking')return;
      cat.faceYaw(.34);
      transition('lights');
    });
  }
  function advance(){
    if(!stage){
      if(wish==='rabbit')start('getting',keyboard);
      else if(wish==='bed')start('tucking',keyboard);
      else if(wish==='food')ctx.respond('food');
    }else if(stage==='rabbit'){
      transition('getting');
      walk.pickBunny(()=>{if(stage==='getting')transition('bed')});
    }else if(stage==='bed')tuck();
    else if(stage==='lights'){
      transition('curl');
      audio.pop(390);life.setDreaming(true);
      cat.bedtime=true;
      cat.moveTo(bed.x+.09,bed.z-.36,{speed:1.75,faceYaw:.51}).then(ok=>{
        if(stage!=='curl')return;
        if(!ok){stop();return}
        cat.bedtime=false;cat.sleeping=true;audio.purr();
        transition('sleep');
      });
    }
  }
  function hint(){
    if(!mark.hidden){trail.hidden=false;position()}
  }
  function love(){
    if(!reduced.matches)ctx.hearts(cat.getHeadWorldPosition(point),5);
    audio.purr();
  }
  function touch(kind,x,y){
    if(!stage){
      if(wish==='rabbit'&&kind==='take:starter:bunny')start('getting');
      else if(walk.holdingBunny()&&kind==='nap')start('tucking');
      else return false;
    }else if((stage==='rabbit'&&kind==='take:starter:bunny')||(stage==='bed'&&kind==='nap'))advance();
    else if(stage==='lights'&&lights.some(({mesh})=>{
      const p=project(mesh.getWorldPosition(point));
      return Math.hypot(p.x-x,p.y-y)<28;
    }))advance();
    else if(stage==='sleep')love();
    else hint();
    return true;
  }

  function position(){
    if(!wish)return;
    const px=ctx.unit(),w=innerWidth,h=innerHeight;
    cat.getHeadWorldPosition(head);
    head.y+=.36;
    const p=project(head),bw=cloud.offsetWidth/2;
    const ceiling=stage?8:ctx.top()+5;
    let cx=clamp(p.x,bw+6,w-bw-6);
    const cy=clamp(p.y-23,ceiling+cloud.offsetHeight,h-80);
    if(stage&&cx-bw<64&&cy-cloud.offsetHeight<68)cx=bw+69;
    if(!mark.hidden){
      const light=wish==='lights',sleep=wish==='bed';
      if(light)bulbs[4].getWorldPosition(point);
      else if(wish==='food')point.copy(room.bowlGroup.position).setY(.42);
      else{point.copy(sleep?bed:bunny().position);point.y=sleep ? .42 : .57}
      const at=project(point);
      const size=Math.max(44,Math.round(px*(sleep?2.16:light?1.32:1.05)));
      const height=Math.max(44,Math.round(px*(sleep?1.49:1.24)));
      mark.style.width=size+'px';mark.style.height=height+'px';
      const mx=clamp(at.x,size/2+3,w-size/2-3),my=clamp(at.y,height/2+2,h-height/2-2);
      place(mark,mx,my);
      if(light)for(const {mesh,glow} of lights){
        const lamp=project(mesh.getWorldPosition(point));
        place(glow,lamp.x,lamp.y);
      }
      if(Math.abs(cx-mx)<bw+size/2+5&&cy>my-height/2-5&&cy-cloud.offsetHeight<my+height/2+6){
        const right=mx+size/2+bw+7;
        cx=right+bw<w?right:Math.max(bw+5,mx-size/2-bw-7);
      }
      if(!trail.hidden){
        const dx=mx-p.x,dy=my-p.y-px*.63;
        trail.style.setProperty('--angle',Math.atan2(dx,-dy)+'rad');
        [...trail.children].forEach((paw,i)=>{
          const t=(i+1)/5;
          place(paw,p.x+dx*t,p.y+px*.63+dy*t+Math.sin(t*Math.PI)*23);
          paw.style.setProperty('--delay',i*.18+'s');
        });
      }
    }
    place(cloud,cx,cy);
  }
  function update(dt,free,need){
    if(stage){
      if(stage!=='rabbit'&&!walk.busy){stop();return}
      cat.idleTime=0;
    }else if(walk.holdingBunny()){
      display('bed');
    }else if(!free){
      wait=0;display('');
    }else{
      wait+=dt;
      reminder=Math.max(0,reminder-dt);
      if(wish&&wait>8){display('');wait=0}
      else if(!wish&&need&&!reminder&&wait>.6){
        reminder=45;wait=0;display(need);
      }else if(!wish&&wait>.6&&!offered){
        offered=true;display('rabbit');
      }
    }
    position();
  }
  cloud.onclick=e=>{
    if(stage)hint();
    else if(wish==='rabbit')start('rabbit',!e.detail);
    else if(wish==='bed')hint();
    else ctx.respond(wish);
  };
  mark.onclick=e=>{keyboard=!e.detail;advance()};
  sky.onclick=love;
  exit.onclick=stop;
  again.onclick=e=>{stop();start('rabbit',!e.detail)};
  $('bunnyStory').onclick=e=>start('rabbit',!e.detail);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage)stop()});
  return {update,touch,stop,get active(){return !!stage}};
}
