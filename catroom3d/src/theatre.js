// The poster and six small portraits work even if WebGL is unavailable.
// No GPU context, Three.js download or GLB request before the first gesture.
const host=document.querySelector('.theatre');
if(host)mount(host);

function mount(host){
  const button=host.querySelector('.theatre-hero'),poster=button.querySelector('img');
  const label=host.querySelector('.theatre-name');
  const instructions=host.querySelector('.theatre-panel p'),turnHint=instructions.textContent;
  const sprite=document.createElement('span');
  sprite.className='theatre-sprite';sprite.hidden=true;
  button.append(sprite);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const buttons=[...host.querySelectorAll('[data-friend]')];
  let view,loading,visible=true,gesture,sequence=0,selection=buttons[0];
  let suppress=false,paused=false,requestedAngle,animation;
  let flat=!!navigator.connection?.saveData;
  const refresh=()=>view?.resume(visible&&!document.hidden&&!paused);
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;refresh();
  }).observe(button);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pagehide',()=>{paused=true;refresh()});
  window.addEventListener('pageshow',()=>{paused=false;refresh()});
  function resetSprite(){
    animation?.cancel();animation=null;sprite.hidden=true;
    sprite.style.backgroundImage='';
  }
  reduce.addEventListener('change',()=>{
    if(!sprite.hidden){resetSprite();poster.hidden=false}
  });
  async function fallback(clip,ticket){
    instructions.textContent='Выбери героя и нажми на него или на кнопку с движением.';
    poster.hidden=false;
    const row=['Hello','Catch','Jump','Joy'].indexOf(clip);
    if(row<0)return;
    const sheet=new Image();
    sheet.src=selection.querySelector('img').src.replace('.webp','-play.webp');
    try{await sheet.decode()}catch{return}
    if(ticket!==sequence)return;
    sprite.style.backgroundImage='url("'+sheet.src+'")';
    sprite.style.backgroundPosition='45.454545% '+(row*100/3)+'%';
    sprite.hidden=false;poster.hidden=true;
    if(!reduce.matches&&sprite.animate){
      animation=sprite.animate([{backgroundPositionX:'0%'},{backgroundPositionX:'109.090909%'}],
        {duration:2220,easing:'steps(12,end)'});
      animation.onfinish=()=>{if(ticket===sequence){resetSprite();poster.hidden=false}};
    }
  }
  async function play(clip){
    const ticket=++sequence;
    resetSprite();
    if(!view?.ready)poster.hidden=false;
    requestedAngle=undefined;
    const id=selection.dataset.friend;
    button.setAttribute('aria-busy','true');
    try{
      if(flat){await fallback(clip,ticket);return}
      if(!loading){
        // Avoid downloading Three.js on browsers with hardware 3D disabled.
        // Pass this exact context to Three so the probe doesn't cost a second canvas.
        const canvas=document.createElement('canvas');
        const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
        if(!context){flat=true;await fallback(clip,ticket);return}
        loading=Promise.all([import('three'),import('./cast.js')])
          .then(([T,cast])=>createStage(T,cast,button,reduce,canvas,context));
      }
      view=await loading;
      if(ticket!==sequence)return;
      refresh();
      const request=view.select(id,clip);
      if(requestedAngle!==undefined)view.turn(requestedAngle);
      const model=await request;
      if(ticket!==sequence)return;
      if(!model){await fallback(clip,ticket);return}
      instructions.textContent=turnHint;
      poster.hidden=true;
    }catch{
      if(ticket===sequence){
        view?.clear();flat=true;
        await fallback(clip,ticket);
      }
    }finally{
      if(ticket===sequence)button.removeAttribute('aria-busy');
    }
  }
  for(const item of buttons)item.onclick=()=>{
    if(selection!==item){
      selection.setAttribute('aria-pressed','false');
      selection=item;
      selection.setAttribute('aria-pressed','true');
      label.textContent=item.textContent;
      poster.src=item.querySelector('img').src;
      poster.hidden=false;
      view?.clear();
    }
    play('Hello');
  };
  for(const item of host.querySelectorAll('[data-clip]'))item.onclick=()=>play(item.dataset.clip);
  button.onclick=e=>{
    if(e.detail&&suppress){suppress=false;return}
    play('Joy');
  };
  button.onpointerdown=e=>{
    if(flat||!e.isPrimary||e.button!==0)return;
    suppress=false;
    gesture={x:e.clientX,angle:view?.angle||0};
    button.setPointerCapture(e.pointerId);
  };
  button.onpointermove=e=>{
    if(!e.isPrimary||!gesture)return;
    const dx=e.clientX-gesture.x;
    if(Math.abs(dx)<6&&!suppress)return;
    if(!suppress&&!view?.ready)play('Idle');
    suppress=true;
    requestedAngle=gesture.angle+dx*5/button.clientWidth;
    view?.turn(requestedAngle);
  };
  button.onlostpointercapture=()=>{gesture=null};
  button.onkeydown=e=>{
    if(flat||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    if(!view?.ready)play('Idle');
    requestedAngle=(view?.angle||0)+(e.key==='ArrowLeft'?-.42:.42);
    view?.turn(requestedAngle);
  };
}

function createStage(T,cast,button,reduce,canvas,context){
  const r=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  r.toneMapping=T.NeutralToneMapping;
  r.toneMappingExposure=1.09;
  canvas.setAttribute('aria-hidden','true');
  canvas.hidden=true;button.append(canvas);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,18);
  camera.position.set(0,1.08,6);
  scene.add(new T.HemisphereLight(0xfffcfa,0xffdbc1,1.50));
  for(const [x,y,z,c,p] of [[-4,5,5,0xfff0e2,2.2],[3,1,4,0xc0e2ff,.85],[2,2,-4,0xffdfb2,3.8]]){
    const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light);
  }
  let actor,key,pending,frame,last=0,enabled=false,yaw=0;
  function draw(now){
    frame=0;
    if(!enabled||!actor?.live)return;
    const dt=last?Math.min(.075,(now-last)/1000):0;
    last=now;actor.pose(dt);actor.root.rotation.y=yaw;
    // Keep the tail inside the frame even after a half turn.
    camera.position.x=key==='squirrel'?.43*Math.cos(yaw)-.10*Math.sin(yaw):0;
    r.render(scene,camera);
    if(!reduce.matches)frame=requestAnimationFrame(draw);
  }
  function paint(){
    if(!frame&&enabled)frame=requestAnimationFrame(draw);
  }
  function resize(){
    const w=button.clientWidth,h=button.clientHeight;
    if(!w||!h)return;
    r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));r.setSize(w,h,false);
    const half=Math.max(1.235,1.22*h/w);
    camera.top=half;camera.bottom=-half;camera.right=half*w/h;camera.left=-camera.right;
    camera.updateProjectionMatrix();paint();
  }
  new ResizeObserver(resize).observe(button);
  resize();
  reduce.addEventListener('change',paint);
  function clear(){
    actor?.dispose();actor=null;key=null;pending=null;canvas.hidden=true;
  }
  return {
    clear,
    get ready(){return actor?.live},
    get angle(){return yaw},
    turn(angle){yaw=angle;paint()},
    resume(on){
      enabled=on;
      if(on)paint();else{cancelAnimationFrame(frame);frame=0;last=0}
    },
    async select(id,clip){
      if(key!==id){
        clear();key=id;actor=cast.friend(id,{flat:true});
        scene.add(actor.root);pending=actor.promote();
      }
      yaw=clip==='Catch'?-.58:id==='squirrel'?-.19:0;
      const selected=actor;
      actor.play(clip);
      await pending;
      if(selected!==actor)return false;
      if(!actor.live){clear();return false}
      canvas.hidden=false;last=0;paint();
      return true;
    }
  };
}
