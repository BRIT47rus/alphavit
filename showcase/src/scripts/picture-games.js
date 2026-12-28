// На экране можно играть, при печати цвет и подсказки скрываются стилями.
(function(){
  'use strict';
  const tabs = Array.from(document.querySelectorAll('[data-lp-tab]'));
  if (!tabs.length) return;
  const pages = tabs.map(btn=>document.getElementById(btn.getAttribute('aria-controls')));
  const hashes = ['#find','#colors','#brush'];
  const top = tabs[0].closest('.hero-panel');
  let audio;
  function say(url) {
    if (audio) audio.pause();
    if (!url || !window.Audio) return;
    audio = new Audio(url);
    audio.play().catch(()=>{});
  }
  function select(index, save) {
    if (audio) audio.pause();
    tabs.forEach((tab,i)=>{
      tab.tabIndex = i===index ? 0 : -1;
      tab.setAttribute('aria-selected',String(i===index));
      pages[i].hidden = i!==index;
    });
    document.body.classList.toggle('lp-print-game',index!==2);
    if (save) history.replaceState(null,'',hashes[index]);
  }
  function restore(){
    const i=hashes.indexOf(location.hash);
    select(location.hash==='#paint'?2:Math.max(0,i),false);
  }
  tabs.forEach((btn,i)=>{
    btn.addEventListener('click',()=>select(i,true));
    btn.addEventListener('keydown',e=>{
      const to={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
      if (to===undefined) return;
      e.preventDefault();
      tabs[to].focus();
      select(to,true);
    });
  });
  window.addEventListener('hashchange',restore);
  window.addEventListener('pagehide',()=>say());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)say();});
  restore();

  pages.slice(0,2).forEach((root,mode)=>{
    const get=selector=>root.querySelector(selector);
    const status=get('.lp-feedback');
    const score=get('.lp-score');
    const victory=get('.lp-win');
    const samples=new Map(Array.from(root.querySelectorAll('[data-sample]'),el=>[el.dataset.sample,el]));
    const parts=Array.from(root.querySelectorAll(mode?'[data-zone]':'[data-toy]'));
    const pieces=parts.filter(el=>mode||samples.has(el.dataset.toy));
    const pencils=Array.from(root.querySelectorAll('[data-key]'));
    const isDone=el=>el.getAttribute('aria-pressed')==='true';
    let current=pencils[0];
    const choose=pencil=>{
      current=pencil;
      pencils.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===pencil)));
    };
    function refresh(){
      const left=pieces.filter(el=>!isDone(el));
      score.textContent=(pieces.length-left.length)+' / '+pieces.length;
      victory.hidden=left.length>0;
      get('[data-lp-hint]').disabled=!left.length;
      if(!left.length){
        status.textContent=mode?'Все части раскрашены!':'Все шесть картинок найдены!';
        say('/audio/frazy/molodec.mp3');
        if (typeof window.ym==='function') window.ym(114364041,'reachGoal',mode?'letter_colors_done':'letter_find_done');
        victory.scrollIntoView({block:'nearest'});
      }
    }
    const clearHint=()=>root.querySelectorAll('.lp-hint').forEach(el=>el.classList.remove('lp-hint'));
    function play(el){
      if(isDone(el))return;
      clearHint();
      if(mode && el.dataset.zone!==current.dataset.key){
        const wanted=pencils.find(p=>p.dataset.key===el.dataset.zone);
        status.textContent='Букве '+el.dataset.zone+' нужен '+wanted.dataset.name+' карандаш.';
        wanted.classList.add('lp-hint');
        return;
      }
      if(!mode){
        const sample=samples.get(el.dataset.toy);
        if(!sample){
          status.textContent='Это '+el.dataset.toy+'. Поищи картинку из кружка.';
          return;
        }
        sample.classList.add('ph-found');
      }
      el.setAttribute('aria-pressed','true');
      status.textContent=mode?'Верно! Буква '+el.dataset.zone+'.':'Нашли! '+el.dataset.toy.toUpperCase();
      refresh();
    }
    parts.forEach(el=>{
      el.addEventListener('click',()=>play(el));
      el.addEventListener('keydown',e=>{
        if(e.key==='Enter'||e.key===' '){ e.preventDefault(); play(el); }
      });
    });
    pencils.forEach(pencil=>pencil.addEventListener('click',()=>{
      clearHint();
      choose(pencil);
      status.textContent='Раскрась все части с буквой '+pencil.dataset.key+'.';
      say(pencil.dataset.say);
    }));
    get('[data-lp-sound]').addEventListener('click',e=>say(e.currentTarget.dataset.say));
    get('[data-lp-reset]').addEventListener('click',()=>{
      clearHint();
      say();
      parts.forEach(el=>el.setAttribute('aria-pressed','false'));
      samples.forEach(el=>el.classList.remove('ph-found'));
      if(mode)choose(pencils[0]);
      status.textContent='';
      refresh();
    });
    get('[data-lp-hint]').addEventListener('click',()=>{
      clearHint();
      const left=pieces.filter(el=>!isDone(el));
      const next=left.find(el=>mode && el.dataset.zone===current.dataset.key)||left[0];
      if(!next)return;
      next.classList.add('lp-hint');
      if(mode){
        choose(pencils.find(p=>p.dataset.key===next.dataset.zone));
        status.textContent='Нажми на букву '+current.dataset.key+' в рамке.';
      }else{
        samples.get(next.dataset.toy).classList.add('lp-hint');
        status.textContent='Здесь прячется '+next.dataset.toy+'.';
      }
      next.scrollIntoView({block:'center'});
    });
    get('[data-lp-print]').addEventListener('click',()=>{
      say();
      if(typeof window.ym==='function')window.ym(114364041,'reachGoal','raskraski_print');
      window.showFullscreenAd(()=>{select(mode,false);window.print();});
    });
    get('[data-play-colors]')?.addEventListener('click',()=>{
      select(1,true);
      tabs[1].focus({preventScroll:true});
      top.scrollIntoView({block:'start'});
    });
    refresh();
  });
})();
