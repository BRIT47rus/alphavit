// Coordinates are in the same orthographic projection as story_map.py.
// Each leg ends at a safe place to stop. The broken bridge is never crossed.
const wide=[
  [[2.88,7.05],[3.8,7.1],[4.63,7.02],[5.28,6.81]],
  [[5.28,6.81],[6.06,6.47],[6.97,6.77],[7.8,7],[8.65,7.04]],
  [[8.65,7.04],[9.55,7.26],[10.61,7.29],[11.74,7.06],[12.72,6.96]],
  [[12.72,6.96],[13.62,6.7],[13.33,5.25],[13.1,4.14],[13,3.04]],
  [[13,3.04],[11.83,2.77],[10.37,2.79],[9,2.78],[8,2.74]],
  [[8,2.74],[6.84,2.67],[5.66,2.75],[4.36,2.85],[3.17,2.89]]
];
const tall=[
  [[2.9,11.98],[3.99,12.08],[4.95,12.06],[5.64,11.86]],
  [[5.64,11.86],[6.4,11.55],[6.39,10.64],[6.21,9.81],[6.31,8.96]],
  [[6.31,8.96],[5.26,8.84],[4.45,8.79],[3.27,8.8],[2.12,8.74]],
  [[2.12,8.74],[1.84,7.86],[1.73,7.14],[1.89,6.07],[2.03,5.59]],
  [[2.03,5.59],[3.28,5.53],[4.22,5.55],[5.38,5.45],[6.38,5.46]],
  [[6.38,5.46],[5.73,4.45],[5.35,3.8],[4.86,2.81],[4.65,2.32]]
];
export function trail(stage,phone){
  const legs=phone?tall:wide;
  const open=stage<2?1:stage<4?2:legs.length;
  const route=legs.slice(0,open);
  const loop=[...route,...route.slice().reverse().map(leg=>leg.slice().reverse())];
  const start=Math.min(stage,2);
  return [...loop.slice(start),...loop.slice(0,start)];
}

function layer(parent,cls){
  const el=document.createElement('div');
  el.className='aj-'+cls;parent.append(el);return el;
}
function steam(parent,cls){
  const plume=layer(parent,cls);
  for(let i=0;i<3;i++)layer(plume,'puff');
}
function river(parent,phone){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox',phone?'0 0 900 1500':'0 0 1600 1000');
  svg.setAttribute('class',phone?'aj-current aj-tall':'aj-current aj-wide');
  const stretches=phone?
    ['M932 397 Q870 393 797 425','M437 595 C399 692 389 777 424 855','M453 902 Q477 941 594 990','M632 1230 Q525 1396 512 1540']:
    ['M628 -28 Q641 56 684 117','M874 351 C839 440 605 423 601 567','M593 726 C504 823 488 900 479 1040'];
  for(const d of stretches){
    for(const offset of [-21,18]){
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d',d);path.setAttribute('transform','translate('+offset+' 0)');
      svg.append(path);
    }
  }
  parent.append(svg);
}

// Cancel each walk on exit. Only the map observes visibility, never the games.
export function animateMap(scene,stage,toggle,still,save){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(max-width: 600px)');
  const scenery=layer(scene,'scenery');
  scenery.setAttribute('aria-hidden','true');
  river(scenery,false);river(scenery,true);
  const train=layer(scenery,'train');
  steam(train,'steam');
  for(const x of [14.77,35.23,54.83,75.28]){
    const hub=layer(train,'hub');hub.style.left=x+'%';
  }
  if(stage===4){steam(scenery,'chimney');steam(scenery,'cottage')}
  for(const cls of ['meadow','hill']){
    const fly=layer(scenery,cls);
    layer(fly,'wings');
  }
  const moving=layer(scenery,'walker'),cat=layer(moving,'cat');
  let active,visible=true,cancelled=false;
  function walk(legs,index){
    const points=legs[index];
    const phone=mobile.matches;
    const frames=points.map(([x,y])=>({
      transform:'translate('+(x*100/(phone?9:16))+'%,'+(y*100/(phone?15:10))+'%)'
    }));
    moving.style.transform=frames[0].transform;
    if(reduce.matches||!moving.animate)return;
    const distance=points.slice(1).reduce((d,[x,y],i)=>d+Math.hypot(x-points[i][0],y-points[i][1]),0);
    const duration=Math.round(distance*880);
    const left=points.at(-1)[0]<points[0][0];
    const pause=1450;
    const animation=active=moving.animate(frames,{duration,delay:pause,fill:'both'});
    cat.style.setProperty('--wait',pause+'ms');
    cat.classList.toggle('aj-left',left);
    cat.classList.add('aj-walk');
    sync();
    animation.finished.then(()=>{
      if(cancelled||active!==animation)return;
      animation.cancel();
      cat.classList.remove('aj-walk');
      // Restart the stride only after the next rest, including on a turn.
      void cat.offsetWidth;
      walk(legs,(index+1)%legs.length);
    },()=>{ /* cancelled on exit or layout change */ });
  }
  function sync(){
    const paused=still||reduce.matches||!visible||document.hidden;
    scenery.classList.toggle('aj-paused',paused);
    if(active){
      if(paused)active.pause();
      else if(active.playState==='paused')active.play();
    }
    toggle.hidden=reduce.matches;
    toggle.textContent=still?'▶ Оживить':'Ⅱ Пауза';
    toggle.setAttribute('aria-label',still?'Оживить карту':'Остановить движение на карте');
  }
  function restart(){
    active?.cancel();active=null;
    cat.classList.remove('aj-walk','aj-left');
    walk(trail(stage,mobile.matches),0);sync();
  }
  toggle.onclick=()=>{still=!still;save(still);sync()};
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting;sync();
  }):null;
  observer?.observe(scene);
  mobile.addEventListener?.('change',restart);
  reduce.addEventListener?.('change',restart);
  document.addEventListener('visibilitychange',sync);
  restart();
  return ()=>{
    cancelled=true;active?.cancel();observer?.disconnect();
    mobile.removeEventListener?.('change',restart);
    reduce.removeEventListener?.('change',restart);
    document.removeEventListener('visibilitychange',sync);
  };
}
