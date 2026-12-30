// Игровые сцены витрины. Данные берутся из текущего листа при сборке.
(() => {
  const root = document.querySelector('[data-scene]');
  const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
  const base = '/img/logogames/play/';
  const album = 'bukwosha:logogames:sticker:';
  const room = '/poleznoe/komnata-bukvoshi/';
  const J=window.BukwoshaJourney;
  const read=J.get,save=J.put;
  const toy = (name,cls='') => `<img class="ap-toy ${cls}" alt="" draggable="false" src="${base}${name}.webp">`;
  const cat = (face='face-1') => `<img class="ap-cat" alt="" src="/img/cast/${face==='star-d1'?'finish':'peek'}.webp">`;
  const reduced = {get matches(){return J.still();}};
  // Все записи правил запускаются только по кнопке. У отдельного слова свой динамик.
  const leads={letters:'puzzle',voice:'train',houses:'gs',key:'parol-first',syllables:'parol-syllables',magic:'vb',circles:'kz',mosaic:'mz',first:'pz',soft:'tm'};
  let rule=null;
  function stopRule(){
    if(!rule)return;
    const {audio,button,caption}=rule;
    rule=null;
    audio.pause();
    button.textContent=caption;
    button.setAttribute('aria-pressed','false');
    button.setAttribute('aria-label','Послушать инструкцию');
  }
  function playRule(button){
    const key=button.dataset.tripRule;
    const file=button.closest('[data-scene]')&&!button.hasAttribute('data-next-rule')?'logopediya-'+leads[key]+'-lead':
      key==='where'?'gde-spryatalsya-zvuk':'trip-'+key+'-lead';
    const audio=new Audio('/audio/frazy/'+file+'.mp3');
    if(J.muted())return;
    J.track(audio,button.closest('[data-scene],.xp-game,.ap-room,.xp-map'));
    rule={audio,button,caption:button.textContent};
    button.setAttribute('aria-pressed','true');
    button.setAttribute('aria-label','Остановить инструкцию');
    button.textContent='⏹ Стоп';
    const failed=()=>{
      if(rule?.audio!==audio)return;
      stopRule();
      const error=document.createElement('span');
      error.className='xp-play-error';
      error.setAttribute('role','status');
      error.textContent='Не удалось включить звук. Нажми ещё раз.';
      button.after(error);
    };
    audio.onended=()=>{if(rule?.audio===audio)stopRule();};
    audio.onerror=failed;
    audio.play().catch(failed);
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-trip-rule]');
    const repeat=rule?.button===button;
    stopRule();
    document.querySelector('.xp-play-error')?.remove();
    if(button&&!repeat&&!document.hidden)playRule(button);
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRule();});
  document.addEventListener('trip-win',stopRule);
  window.addEventListener('hashchange',stopRule);
  window.addEventListener('pagehide',stopRule);
  const furniture = [...document.querySelectorAll('[data-place]')];
  function decorate() {
    let count=0;
    for(const button of furniture) {
      const key=button.dataset.place;
      const owned=read(album+key)==='1';
      const placed=owned && read('bukwosha:room:off:'+key)!=='1';
      button.disabled=!owned;
      button.setAttribute('aria-pressed',String(placed));
      document.querySelector(`[data-furniture="${key}"]`).hidden=!placed;
      if(owned) count++;
    }
    document.querySelector('[data-room-count]').textContent=`Мои подарки · ${count} из ${furniture.length}`;
  }
  if(furniture.length){
    for(const b of furniture) b.addEventListener('click',()=>{
      save('bukwosha:room:off:'+b.dataset.place,b.getAttribute('aria-pressed')==='true'?'1':'0');
      decorate();
    });
    decorate();
    window.addEventListener('pageshow',decorate);
    window.addEventListener('storage',decorate);
  }
  function showPaper(){
    if(!location.hash.startsWith('#paper-')) return;
    const set=document.getElementById(location.hash.slice(1));
    if(set?.matches('.ap-kit')) set.open=true;
  }
  showPaper();
  window.addEventListener('hashchange',showPaper);

  const map=document.querySelector('[data-route]');
  if(map){
    const list=document.querySelector('[data-dz-sheet-list]');
    let previous=-1;
    const update=()=>{
      const stops=[...list.children];
      const active=stops.findIndex(li=>!li.querySelector('input')?.checked);
      const pos=active<0?stops.length:active;
      const old=map.querySelector('.ap-cat')?.getBoundingClientRect();
      map.innerHTML=`<h2>Путь к сокровищам</h2><div class="ap-islands">${stops.map((li,i)=>{
        li.id='stop-'+i;
        const done=li.querySelector('input')?.checked;
        return `<a href="#stop-${i}" aria-label="Задание ${i+1}">${toy('island')}${done?toy('star','ap-flag'):''}<b>${i+1}</b></a>`;
      }).join('')}<span>${toy(active<0?'treasure':'chest')}</span></div>`;
      const here=map.querySelector('.ap-islands').children[pos];
      here.insertAdjacentHTML('beforeend',cat(active<0?'star-d1':'wink-c2'));
      if(old && old.width && pos!==previous && !reduced.matches){
        const kitten=here.querySelector('img.ap-cat');
        const rect=kitten.getBoundingClientRect();
        kitten.animate([{transform:`translate(${old.left-rect.left}px,${old.top-rect.top}px)`},{transform:'translateY(-13px)'},{transform:'none'}],{duration:680});
      }
      previous=pos;
      if(active<0)map.insertAdjacentHTML('beforeend',`<a href="${room}">Забрать коврик для Буквоши →</a>`);
    };
    new MutationObserver(update).observe(list,{childList:true});
    list.addEventListener('change',update);
    if(list.children.length)update();
  }
  if(!root) return;

  const {id,tasks,prize}=JSON.parse(root.querySelector('[data-adventure]').textContent);
  const canvas=root.querySelector('.ap-canvas');
  const status=root.querySelector('.ap-status');
  const tip=root.querySelector('[data-tip]');
  const W=window.Workshop;
  const guide=W.watch(root,tip);
  let assisted=false;
  const levels=[...root.querySelectorAll('[data-level]')];
  const nextLink=document.querySelector('link[rel="next"]');
  const next=nextLink && new URL(nextLink.href).pathname;
  const nextGame=next && next.startsWith(new URL('../',location.href).pathname);
  let playing;
  function stop(){
    if(playing)playing.pause();
    playing=null;
  }
  function play(src){
    stopRule();
    stop();
    if(!src || document.hidden || J.muted()) return;
    playing=new Audio(src);
    J.track(playing,canvas);
    playing.play().catch(()=>{});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  document.addEventListener('click',e=>{if(!root.contains(e.target))stop();},true);
  if(leads[id]){
    const listen=document.createElement('button');
    listen.type='button';
    listen.textContent='🔊 Задание';
    listen.dataset.tripRule=id;
    listen.setAttribute('aria-pressed','false');
    listen.setAttribute('aria-label','Послушать инструкцию');
    listen.addEventListener('click',stop);
    tip.before(listen);
  }

  const shuffle = values => {
    const a=values.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  };
  const unique = values => [...new Set(values)];
  const glyph = c => toy('abc-'+alphabet.indexOf(c),'ap-glyph');
  const picture = item => item.img ? `<img class="ap-picture" src="${item.img}" alt="${item.name}" draggable="false">` : `<span class="ap-icon">${item.icon||item.name}</span>`;
  const sound = item => item.audio ? `<button type="button" class="ap-audio" data-play aria-label="Послушать">🔊</button>`:'';
  let mode=0, queue, index, step, answer, choices, busy, timer, drag, current, solved, hint;
  const count=()=>id==='letters'?mode+2:queue[index].clues?.length||1;
  function start(nextMode){
    clearTimeout(timer);
    drag=null;
    stop();
    mode=nextMode;
    guide.reset();assisted=false;
    levels.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
    queue=id==='mosaic'?shuffle(tasks):shuffle(tasks).slice(0,[3,5,8][mode]);
    if(location.hash==='#repeat')queue=W.review(id,tasks);
    index=step=0;
    busy=solved=false;
    tip.disabled=false;
    status.textContent='';
    draw();
  }
  function options(target,pool){
    const others=shuffle(unique(pool.filter(c=>c!==target)));
    return shuffle([target,...others.slice(0,mode+1)]);
  }
  function piece(n,dim=false){
    return `<span class="ap-piece${dim?' is-faint':''}" style="--row:${n};--rows:${count()}">${glyph(current.name)}</span>`;
  }
  function question(item){
    current=item.clues?.[step]||item;
    let pool=[...alphabet].filter(x=>x!=='Ь' && x!=='Ъ');
    answer=item.answer;
    if(id==='letters'){
      answer=step;
      choices=shuffle(Array.from({length:count()-step},(_,i)=>step+i));
      hint='Собирай сверху вниз. Найди выделенную часть.';
      return;
    }
    if(id==='key')answer=item.name[step];
    if(id==='syllables'){
      answer=current.parts.at(-1);
      pool=[...current.parts,...tasks.flatMap(it=>it.clues.map(c=>c.parts.at(-1)))];
    }
    if(id==='circles')pool=tasks.map(t=>t.answer);
    if(id==='voice'){
      answer=current.name;
      pool=tasks.map(t=>t.name);
    }
    if(id==='magic')answer=item.spells[0].add;
    if(id==='mosaic'){
      answer=item.name;
      pool=[...new Set(item.rows.join('').toUpperCase())];
    }
    choices=options(answer,pool);
    if(id==='magic' && mode>0 && item.spells.length>1){
      choices=shuffle(unique([answer,item.spells[1].add,...choices]).slice(0,mode+2));
    }
    if(id==='syllables' && mode===0)choices=shuffle(unique([answer,current.parts[0],...choices]).slice(0,2));
    if(id==='houses')choices=['vowel','consonant'];
    if(id==='soft')choices=['T','M'];
    hint=({vowel:'Красный домик',consonant:'Синий домик',T:'Твёрдый — камень',M:'Мягкий — облако'})[answer];
    if(!['houses','soft'].includes(id))hint='Попробуй «'+answer+'»';
  }
  function mosaic(won){
    const item=queue[index];
    const colors=new Map(queue.slice(0,index+Number(won)).map(t=>[t.name,t.color]));
    return `<div class="ap-pixels">${[...item.rows.join('')].map(c=>`<i data-paint="${colors.get(c.toUpperCase())||''}"></i>`).join('')}</div>
      <div class="ap-legend">${tasks.map(t=>`<b data-paint="${t.color}">${t.name}</b>`).join('')}</div>`;
  }
  function scene(item){
    switch(id){
      case 'letters':return `<div class="ap-jigsaw">${Array.from({length:count()},(_,i)=>piece(i,i>=step)).join('')}</div>`;
      case 'voice':return `<div class="ap-train">${toy('engine')}${Array.from({length:index},()=>toy('car')).join('')}</div>${picture(item)}`;
      case 'key':return `<div class="ap-safe">${toy('safe')}<span>${toy('door')}${toy('dial','ap-wheel')}</span></div>${picture(current)}`;
      case 'syllables':return `<div class="ap-gems">${toy('gem-cyan')}${toy('gem-rose')}</div>${picture(current)}`;
      case 'magic':return `<div class="ap-lab">${toy('pot')}${toy('potion')+toy('wand')}</div>${picture(item)}`;
      case 'circles':return `<div class="ap-bug">${Array.from({length:index+1},()=>'<i></i>').join('')}${toy('bug')}</div>${picture(item)}`;
      case 'first':return `<div class="ap-lens">${picture(item)}${toy('lens')}</div>`;
      case 'houses':return glyph(item.name);
      case 'soft':return item.img?picture(item):glyph(item.name[0]);
      case 'mosaic':return mosaic(false);
    }
  }
  function prompt(item){
    if(id==='letters')return `Буква ${item.name} · часть ${step+1}`;
    if(id==='voice')return mode===0 || !item.img&&!item.icon ? item.name : 'Какое слово?';
    if(id==='key')return `${item.name.slice(0,step)}${'·'.repeat(count()-step)}　${mode===2?'':current.name}`;
    if(id==='syllables')return (step?item.clues[0].parts.at(-1)+' + ':'')+(mode===2?current.name:current.parts.join('·'));
    if(id==='magic')return '+ '+item.name;
    if(id==='circles')return mode===0?item.answer+' · '+item.name:item.name;
    if(id==='first')return mode===0?item.name:'?'+(mode===1?item.name.slice(1):'');
    if(id==='houses')return mode===0?(answer==='vowel'?'Гласная':'Согласная'):'Выбери домик';
    if(id==='soft')return item.name;
    return item.label.toUpperCase();
  }
  function choiceHTML(value){
    if(id==='letters')return piece(value);
    if(id==='houses')return value==='vowel'?toy('house-coral')+'Гласные':toy('house-blue')+'Согласные';
    if(id==='soft')return value==='T'?toy('stone')+'Твёрдый':toy('cloud')+'Мягкий';
    if(id==='syllables')return toy(step?'gem-rose':'gem-cyan')+'<b>'+value+'</b>';
    if(id==='voice' && mode===0){
      const stop=tasks.find(t=>t.name===value);
      if(stop.img)return picture(stop)+value;
    }
    if(id==='circles'||id==='voice')return value;
    return glyph(value);
  }
  function draw(){
    const item=queue[index];
    question(item);
    if(!step)assisted=false;
    const label=v=>id==='letters'?'Деталь '+(v+1):({vowel:'Гласные',consonant:'Согласные',T:'Твёрдый',M:'Мягкий'})[v] || v;
    canvas.className='ap-canvas';
    delete canvas.dataset.finale;
    canvas.innerHTML=`<div class="ap-progress">${queue.map((_,i)=>`<span class="${i<index?'done':i===index?'now':''}"></span>`).join('')}<b>${index+1} / ${queue.length}</b></div>
      <div class="ap-world">
        ${J.face}
        <div class="ap-target">${scene(item)}</div>
        <div class="ap-prompt"><b>${prompt(item)}</b>${sound(current)}</div>
      </div>
      <div class="ap-choices">${choices.map((v,i)=>`<button type="button" data-choice="${i}" aria-label="${label(v)}">${choiceHTML(v)}</button>`).join('')}</div>`;
    if(mode===0 && ['soft','letters','mosaic'].includes(id))highlight();
    status.textContent='';
    W.setup(root,id,index,step,queue);
    guide.arm();
  }
  function highlight(){
    const correct=canvas.querySelector(`[data-choice="${choices.indexOf(answer)}"]`);
    correct?.classList.add('ap-help');
  }
  function mood(face){
    const kitten=canvas.querySelector('.jq-cat');
    if(kitten)kitten.dataset.mood=face==='wink-c2'?'joy':'think';
  }
  function particle(x,y){
    if(reduced.matches)return;
    const dot=document.createElement('span');
    dot.className='ap-spark';
    dot.style.left=x+'px';
    dot.style.top=y+'px';
    dot.textContent='✦';
    document.body.append(dot);
    setTimeout(()=>dot.remove(),520);
  }
  function move(button,to){
    if(reduced.matches)return;
    const box=button.getBoundingClientRect();
    const target=to.getBoundingClientRect();
    const flying=button.cloneNode(true);
    flying.removeAttribute('data-choice');
    flying.setAttribute('aria-hidden','true');
    flying.disabled=true;
    flying.className='ap-flight';
    Object.assign(flying.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    document.body.append(flying);
    const dx=target.left+target.width/2-box.left-box.width/2;
    const dy=target.top+target.height/2-box.top-box.height/2;
    flying.animate([{transform:'scale(1)'},{transform:`translate(${dx*.66}px,${dy*.66-25}px) scale(.93)`},
      {transform:`translate(${dx}px,${dy}px) scale(.34)`,opacity:0}],{duration:500,easing:'ease-in-out'}).onfinish=()=>flying.remove();
  }
  function result(item){
    if(id==='magic')return item.spells.find(s=>s.add===answer).name;
    if(id==='letters')return item.name+' · '+item.example;
    if(id==='mosaic')return index===queue.length-1 ? item.word.toUpperCase() : item.name+' · '+item.label;
    if(id==='first'||id==='circles')return answer+' · '+item.name;
    return item.name;
  }
  function finish(){
    solved=true;
    const newSticker=read(album+id)!=='1';
    const stored=save(album+id,'1');
    const special=id==='circles'?toy('butterfly','ap-wings'):id==='mosaic'?mosaic(true):id==='letters'?glyph(current.name):toy('treasure');
    canvas.className='ap-canvas ap-finish';
    canvas.innerHTML=`<div class="ap-world">
      ${J.face}<div class="ap-target">${special}${toy('medal','ap-medal')}</div>
      <strong>${stored?'Твой подарок — '+prize.toLowerCase()+'!':'Отличная работа!'}</strong>
      </div>
      <div class="ap-prize">
        ${stored?`<a class="btn" href="${room}">В комнату →</a>`:''}
        <button type="button" data-again>Играть ещё</button>
        ${nextGame?`<a class="btn" href="${next}#adventure">Следующее задание →</a>`:''}
      </div>`;
    tip.disabled=true;
    status.textContent='Все задания выполнены!';
    canvas.dispatchEvent(new CustomEvent('trip-win',{bubbles:true,detail:{id,newSticker}}));
    play(J.praise());
    canvas.querySelector('[data-again]').focus({preventScroll:true});
  }
  function accept(button){
    if(busy||solved||!button)return;
    const value=choices[Number(button.dataset.choice)];
    if(id==='magic' && current.spells.some(spell=>spell.add===value))answer=value;
    if(value!==answer){
      guide.help();assisted=true;
      W.record(id,queue[index],false);
      mood('book-glasses-8');
      status.textContent='Попробуй ещё раз';
      button.classList.add('ap-try');
      setTimeout(()=>button.classList.remove('ap-try'),450);
      if(mode!==2)highlight();
      play('/audio/frazy/horoshaya-popytka.mp3');
      return;
    }
    const item=queue[index];
    const last=step+1===count();
    const won=last && index===queue.length-1;
    busy=true;
    tip.disabled=true;
    const target=canvas.querySelector('.ap-target');
    if(!['houses','soft'].includes(id))move(button,target);
    else move(target,button);
    button.classList.add('ap-yes');
    mood('wink-c2');
    canvas.classList.add('ap-ok');
    if(last)canvas.classList.add('ap-complete');
    if(won)canvas.classList.add('ap-won');
    if(id==='houses'){
      const house=button.querySelector('img');
      house.src=house.src.replace('.webp','-open.webp');
    }
    if(id==='letters')target.querySelectorAll('.ap-piece')[step].classList.remove('is-faint');
    if(id==='circles')target.querySelector('.ap-bug').insertAdjacentHTML('afterbegin','<i></i>');
    if(id==='mosaic')target.innerHTML=mosaic(true);
    if(id==='first')target.querySelector('.ap-lens').insertAdjacentHTML('beforeend',glyph(answer));
    const spell=item.spells?.find(s=>s.add===answer);
    if(spell){
      target.querySelector('.ap-picture, .ap-icon')?.remove();
      target.insertAdjacentHTML('beforeend',picture(spell));
    }
    W.react(id,target,answer,item);
    if(won && id==='circles')target.innerHTML=toy('cocoon','ap-cocoon');
    const text=last?result(item):id==='letters'?'Верно!':String(value);
    canvas.querySelector('.ap-prompt').textContent=text;
    status.textContent=assisted?'Получилось!':'Верно!';
    if(assisted)canvas.classList.add('ws-corrected');
    guide.pass();
    if(last&&!assisted)W.record(id,item,true);
    play((spell || current).audio || '/audio/frazy/verno.mp3');
    const rect=target.getBoundingClientRect();
    for(let i=0;i<8;i++)particle(rect.left+rect.width*Math.random(),rect.top+rect.height*Math.random());
    timer=setTimeout(()=>{
      if(won){finish();return;}
      if(last){index++;step=0;}else step++;
      busy=false;
      tip.disabled=false;
      const keyboard=canvas.contains(document.activeElement);
      draw();
      if(keyboard) canvas.querySelector('button[data-choice]').focus({preventScroll:true});
    },reduced.matches?550:won?1650:last?1250:720);
  }
  tip.addEventListener('click',()=>{
    if(busy||solved)return;
    guide.help();assisted=true;
    W.record(id,queue[index],false);
    highlight();
    mood('letter-a-12');
    status.textContent=hint;
    play(current.audio);
  });
  root.querySelector('[data-reset]').addEventListener('click',()=>start(mode));
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#mission'){
      stop();
      if(busy&&!solved)start(mode);
    }
  });
  for(const [i,b] of levels.entries())b.addEventListener('click',()=>start(i));
  canvas.addEventListener('click',e=>{
    if(e.target.closest('[data-again]')){start(mode);return;}
    if(e.target.closest('[data-play]')){play(current.audio);return;}
    accept(e.target.closest('[data-choice]'));
  });
  const dragFromPrompt=['houses','soft'].includes(id);
  if(dragFromPrompt)root.classList.add('ap-reverse');
  canvas.addEventListener('pointerdown',e=>{
    if(busy||solved||drag||e.button!==0)return;
    const el=e.target.closest(dragFromPrompt?'.ap-target':'[data-choice]');
    if(!el)return;
    el.setPointerCapture(e.pointerId);
    drag={el,x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.active && Math.hypot(dx,dy)<9)return;
    drag.active=true;
    drag.el.classList.add('ap-dragging');
    drag.el.style.transform=`translate(${dx}px,${dy}px)`;
    const x=e.clientX,y=e.clientY;
    const to=[...canvas.querySelectorAll(dragFromPrompt?'[data-choice]':'.ap-target')].find(t=>{
      const r=t.getBoundingClientRect();
      return x>=r.left-10 && x<=r.right+10 && y>=r.top-15 && y<=r.bottom+15;
    });
    if(to&&id==='letters'&&!J.still()){
      const slot=to.querySelectorAll('.ap-piece')[step].getBoundingClientRect();
      const bounds=drag.el.getBoundingClientRect();
      drag.el.style.transform=`translate(${dx+slot.left+slot.width/2-bounds.left-bounds.width/2}px,${dy+slot.top+slot.height/2-bounds.top-bounds.height/2}px)`;
    }
    if(to!==drag.to){
      drag.to?.classList.remove('ap-magnet');
      to?.classList.add('ap-magnet');
      drag.to=to;
    }
    if(!drag.time||e.timeStamp-drag.time>65){particle(x,y);drag.time=e.timeStamp;}
  });
  function end(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {el,to,active}=drag;
    drag=null;
    el.classList.remove('ap-dragging');
    el.style.transform='';
    to?.classList.remove('ap-magnet');
    if(active && e.type==='pointerup'){
      el.addEventListener('click',cancelClick,{once:true});
      setTimeout(()=>el.removeEventListener('click',cancelClick),300);
      if(to)accept(dragFromPrompt?to:el);
    }
  }
  function cancelClick(event){if(event.detail)event.stopPropagation();}
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
  start(0);
  const repeat=()=>{if(location.hash==='#repeat'){start(0);root.scrollIntoView({block:'start'});}};
  window.addEventListener('hashchange',repeat);
  if(location.hash==='#repeat')root.scrollIntoView({block:'start'});
})();
