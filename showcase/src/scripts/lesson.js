// На обычных страницах не загружаем код подборки и дополнительные стили.
if(new URLSearchParams(location.search).get('lesson')==='1'){
  const {loadLesson,lessonProgress,bookmark,lessonKey,solvedTask}=await import('./lesson-plan.js');
  const {routeSteps}=await import('./lesson-route.js');
  const slot=document.querySelector('[data-adventure], [data-reader], [data-sliyanie-score], #star-story');
  const nav=document.createElement('nav');
  nav.className='lesson-nav';
  nav.setAttribute('aria-label','Моё занятие');
  const back=document.createElement('a'),next=document.createElement('a');
  back.href='/podbor/#lesson';
  back.setAttribute('aria-label','Вернуться к подборке');
  nav.append(back,next);
  const css=document.createElement('link');
  css.rel='stylesheet';
  css.href='/css/lesson.css';

  const root=document.documentElement.dataset;
  function reset(){
    delete root.lessonTask;
    delete root.lessonDone;
  }
  function update(){
    nav.remove();
    const data=loadLesson();
    if(!slot||!data?.started||data.finished){reset();return;}
    const {steps,done}=lessonProgress(data);
    const i=steps.findIndex(({url})=>{
      const target=new URL(url,location.origin);
      return location.pathname===target.pathname&&
        target.searchParams.get('level')===new URLSearchParams(location.search).get('level');
    });
    if(i<0){reset();return;}
    const task=routeSteps(data)[i];
    if(i!==data.step||done[i])reset();
    else if(root.lessonTask!==task||root.lessonDone){
      reset();
      root.lessonTask=task;
      document.dispatchEvent(new window.Event('lesson:attempt'));
    }
    const nextIndex=done.findIndex((ok,j)=>j>i&&!ok);
    const step=steps[nextIndex];
    back.textContent='← План · '+(i+1)+'/'+steps.length;
    next.textContent=step?step.icon+' '+step.action:'✓ Закончить';
    next.setAttribute('aria-label',step?step.action+' · '+step.title:'Закончить занятие');
    next.title=step?.title||'К моей подборке';
    bookmark(next,data,nextIndex<0?steps.length:nextIndex);
    if(!css.isConnected)document.head.append(css);
    // В потоке под самим заданием, не поверх кнопок или сказки.
    slot.after(nav);
  }
  update();
  document.addEventListener('lesson:solved',e=>{
    if(!solvedTask(e.detail)||!root.lessonTask)return;
    root.lessonDone='1';
    document.dispatchEvent(new window.Event('lesson:credited'));
  });
  document.addEventListener('lesson:restored',update);
  window.addEventListener('pageshow',e=>{if(e.persisted)update()});
  window.addEventListener('storage',e=>{
    if(!e.key||e.key==='bukwosha_family'||e.key.startsWith(lessonKey))update();
  });
}
