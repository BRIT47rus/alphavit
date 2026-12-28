// Дневник островов хранится на этом устройстве в выбранном семейном профиле.
(()=>{
  const J=window.BukwoshaJourney;
  const script=document.querySelector('[data-workshop]');
  if(!script)return;
  const routes=JSON.parse(script.textContent);
  const keys=Object.keys(routes);
  const base='/img/logogames/';
  const picture=(file,cls='')=>`<img src="${base}${file}.webp" class="${cls}" alt="" draggable="false">`;
  const toy=n=>picture('workshop/'+n);
  const model=n=>picture('play/'+n);
  const animal=i=>picture('trip/mini-1-'+(i%20));
  const map='/poleznoe/karta-priklyucheniy/';
  const kit='/pechat/puteshestvie-bukvoshi/';
  const memory='bukwosha:trip:notebook';
  const page=location.pathname;
  function load(){
    let data;
    try{data=JSON.parse(J.get(memory));}catch{}
    return data&&typeof data==='object'&&Array.isArray(data.review)&&Array.isArray(data.played)?data:{review:[],played:[],letters:[],sounds:[],rounds:0};
  }
  function report(){
    const node=document.querySelector('[data-ws-report]');
    if(!node)return;
    const d=load();
    node.replaceChildren();
    function line(tag,txt,parent=node){
      const el=document.createElement(tag);el.textContent=txt;parent.append(el);return el;
    }
    line('p',`Завершено раундов · ${d.rounds}   /   Игр на островах · ${d.played.length} из 11`);
    line('p','Буквы в заданиях · '+(d.letters.join('   ')||'пока нет'));
    line('p','Занятия по звукам · '+(d.sounds.join('   ')||'пока нет'));
    line('h3','Что повторить');
    const list=line('nav','');
    list.className='ap-links';
    for(const entry of d.review){
      if(!keys.includes(entry.id)||typeof entry.path!=='string'||!/^\/pechat\/[a-z0-9\/-]+\/$/.test(entry.path))continue;
      line('a',routes[entry.id][0]+' · '+entry.label,list).href=entry.path+(entry.mission?'#mission':'#repeat');
    }
    if(!list.children.length)line('p','После игры здесь появятся задания, в которых пригодилась помощь.');
    const next=keys.find(k=>!d.played.includes(k))||'letters';
    line('a','Следующая остановка · '+routes[next][0]).href=routes[next][1]+'#mission';
  }
  report();for(const name of ['storage','pageshow'])window.addEventListener(name,report);
  const voiceLabel=({f:'Ф',k:'К',v:'В',z:'З',t:'Т',l:'Л',sh:'Ш',r:'Р',s:'С'})[page.match(/zvuk-([a-z]+)\//)?.[1]];
  function record(id,item,passed,mission=false){
    if(!item||!page.startsWith('/pechat/'))return;
    const d=load();
    const label=String(item.name||'').slice(0,42);
    const same=x=>x.path===page&&x.mission===mission&&(mission||x.label===label);
    d.review=d.review.filter(x=>!same(x));
    if(!passed)d.review.unshift({id,path:page,label,mission});
    d.review=d.review.slice(0,10);
    if(passed){
      const letter=mission?null:['letters','houses','mosaic'].includes(id)?label:id==='first'?label[0]:null;
      if(letter&&!d.letters.includes(letter))d.letters.push(letter);
      const sound=id==='voice'?voiceLabel:id==='soft'&&!mission?label[0]+(item.answer==='M'?' (мягкий)':' (твёрдый)'):null;
      if(sound&&!d.sounds.includes(sound))d.sounds.push(sound);
    }
    J.put(memory,JSON.stringify(d));
  }
  function review(id,tasks){
    const labels=load().review.filter(x=>x.path===page&&!x.mission).map(x=>x.label);
    const chosen=tasks.filter(t=>labels.includes(t.name));
    if(id==='mosaic')return [...chosen,...tasks.filter(t=>!chosen.includes(t))];
    return chosen.length?chosen:tasks.slice(0,3);
  }
  function watch(root,button){
    let timer,streak=0,used=false;
    const cancel=()=>{clearTimeout(timer);button.classList.remove('ws-call');};
    const arm=()=>{
      cancel();used=false;
      timer=setTimeout(()=>{
        if(document.hidden||root.hidden||button.disabled||!button.getClientRects().length)return;
        button.classList.add('ws-call');
        const cat=root.querySelector('.jq-cat');
        if(cat)cat.dataset.mood='think';
        const message=root.querySelector('.ap-status,.xp-status');
        if(message)message.textContent='Нужна помощь? Нажми «Подсказка».';
      },14000);
    };
    return {
      arm,cancel,reset(){cancel();streak=0;},
      help(){cancel();used=true;streak=0;},
      pass(){
        cancel();if(!used)streak++;
        if(streak&&streak%3===0){
          const message=root.querySelector('.ap-status,.xp-status');
          if(message)message.textContent='★ '+streak+' подряд! Вот это да!';
          const cat=root.querySelector('.jq-cat');
          if(cat)cat.dataset.mood='joy';
        }
        return !used;
      }
    };
  }
  function backdrop(world){
    if(!world)return;
    world.insertAdjacentHTML('afterbegin','<span aria-hidden="true" class="ws-scenery"><i></i><i></i></span>');
    world.onpointermove=e=>{
      if(J.still()||e.pointerType==='touch')return;
      const r=world.getBoundingClientRect();
      world.style.setProperty('--shift',Math.round((e.clientX-r.left)/r.width*16-8)+'px');
    };
    world.onpointerleave=()=>world.style.removeProperty('--shift');
  }
  function setup(root,id,index,step,queue){
    const world=root.querySelector('.ap-world'),target=world.querySelector('.ap-target');
    backdrop(world);
    if(id==='key'){
      const dial=document.createElement('div');
      dial.className='ws-lock';
      dial.innerHTML='<button type="button" aria-label="Предыдущая буква">◀</button><button type="button" aria-label="Ввести букву"></button><button type="button" aria-label="Следующая буква">▶</button>';
      const options=[...root.querySelectorAll('[data-choice]')];
      const [left,enter,right]=dial.children;
      let pos=0,angle=0;
      function turn(dir){
        pos=(pos+options.length+dir)%options.length;
        angle+=dir*360/options.length;
        const letter=options[pos].getAttribute('aria-label');
        enter.textContent=letter;
        enter.setAttribute('aria-label','Ввести букву '+letter);
        target.querySelector('.ap-wheel').style.rotate=angle+'deg';
        if(dir)J.effect('pop');
      }
      turn(0);left.onclick=()=>turn(-1);right.onclick=()=>turn(1);
      enter.onclick=()=>options[pos].click();
      world.after(dial);
    }
    if(id==='houses'){
      const town=document.createElement('div');
      town.className='ws-town';
      town.innerHTML=queue.slice(0,index).map(t=>model(t.answer==='vowel'?'house-coral':'house-blue')).join('');
      target.prepend(town);
    }
    if(id==='soft'){
      target.insertAdjacentHTML('afterbegin',`<span class="ws-frozen">${animal(index)}</span>`);
    }
    if(id==='first'){
      const lens=target.querySelector('.ap-lens');
      const glass=lens.lastElementChild;
      glass.classList.add('ws-glass');
      const inspect=(x,y)=>{
        glass.style.translate=x+'px '+y+'px';
        lens.firstElementChild.style.scale='1.12';
      };
      lens.onpointermove=e=>{
        if(J.still())return;
        const box=lens.getBoundingClientRect();
        inspect((e.clientX-box.left-box.width/2)*.54,(e.clientY-box.top-box.height/2)*.54);
      };
      lens.onpointerleave=()=>{glass.style.translate='';lens.firstElementChild.style.scale='';};
      lens.tabIndex=0;lens.setAttribute('role','button');lens.setAttribute('aria-label','Рассмотреть картинку и послушать');
      lens.onclick=()=>{root.querySelector('[data-play]')?.click();if(!J.still())inspect(13,-6);};
      lens.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();lens.click();}};
    }
    if(id==='syllables'){
      const fish=['fish','bluefish','berryfish'];
      root.querySelectorAll('[data-choice]').forEach((b,i)=>{
        b.firstElementChild.outerHTML=toy(fish[i%3]);
        b.style.setProperty('--delay',-i*.67+'s');
      });
      target.querySelector('.ap-gems').innerHTML=toy('boat')+'<i class="ws-rod"></i>';
    }
    if(id==='magic')target.querySelector('.ap-lab').insertAdjacentHTML('beforeend','<span class="ws-fizz" aria-hidden="true">° ◦ ○ °</span>');
    if(id==='voice')target.querySelector('.ap-train').innerHTML=model('engine')+queue.slice(0,index).map(t=>car(t)).join('');
    if(id==='circles')target.querySelector('.ap-bug').insertAdjacentHTML('beforeend',`<small>${index+1}/${queue.length}</small>`);
  }
  function car(t){
    return `<span class="ws-car">${model('car')}${t.img?`<img alt="" src="${t.img}">`:`<b>${t.name.slice(0,3)}</b>`}</span>`;
  }
  function react(id,target,answer,item){
    if(id==='voice')target.querySelector('.ap-train').insertAdjacentHTML('beforeend',car(item));
    if(id==='houses')target.querySelector('.ws-town').insertAdjacentHTML('beforeend',model(answer==='vowel'?'house-coral-open':'house-blue-open'));
    if(id==='syllables')target.querySelector('.ap-gems').insertAdjacentHTML('beforeend',`<strong>${answer}</strong>`);
    if(id==='mosaic')target.querySelectorAll('.ap-pixels i').forEach((el,i)=>{el.style.animationDelay=(i%15)*.024+'s';});
    if(id==='magic')J.effect('magic');
    if(id==='letters')J.effect('pop');
  }
  function chest(b,open){
    b.classList.add('ws-chest');
    b.querySelector('img').src=base+'workshop/box-0.webp';
    const frames=[1,2,3,4].map(i=>{const img=new Image();img.src=base+'workshop/box-'+i+'.webp';return img;});
    b.addEventListener('click',()=>{
      J.effect('bonus');b.disabled=true;
      const show=i=>{
        if(!b.isConnected)return;
        b.firstElementChild.src=frames[i].src;
        if(i<3)setTimeout(()=>show(i+1),105);
        else if(J.still())open();
        else setTimeout(open,280);
      };
      show(J.still()?3:0);
    },{once:true});
  }
  function fly(from,to){
    if(J.still()||!from||!to)return;
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    const img=from.cloneNode();img.className='ws-flight';img.alt='';
    Object.assign(img.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px'});
    document.body.append(img);
    const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2;
    img.animate([{transform:'scale(1)'},{transform:`translate(${dx*.5}px,-60px) scale(1.13)`},{transform:`translate(${dx}px,${dy}px) scale(.2)`,opacity:.1}],{duration:940,easing:'ease-in-out'}).onfinish=()=>img.remove();
  }
  function completed(id){
    const d=load();
    d.rounds++;
    if(!d.played.includes(id))d.played.push(id);
    J.put(memory,JSON.stringify(d));
    return d;
  }
  document.addEventListener('trip-win',e=>{
    const id=e.detail.id,d=completed(id);
    const host=e.target;
    host.dataset.finale=id;
    const i=keys.indexOf(id);
    const daily=J.get('bukwosha:trip:mission')===new Date().toDateString();
    const order=keys.slice(i+1).concat(keys.slice(0,i)).filter(k=>k!=='dz'||!daily);
    const next=order.find(k=>!d.played.includes(k))||order[0];
    const [label,url]=routes[next];
    const nav=document.createElement('nav');
    nav.className='ws-next ap-links';
    nav.innerHTML=`<a href="${url}#mission">Дальше · ${label}</a><button type="button" data-trip-rule="${next}" data-next-rule aria-pressed="false" aria-label="Послушать следующее задание">🔊 Что дальше?</button><a href="${kit}#sheet-diploma-${id}">Диплом</a>`;
    host.append(nav);J.controls();
    const celebration=document.createElement('div');
    celebration.className='ws-celebrate';celebration.setAttribute('aria-hidden','true');
    const prizes={letters:model('abc-0'),voice:model('engine'),syllables:toy('fish'),magic:model('wand'),circles:model('butterfly'),houses:model('house-coral-open'),first:model('lens'),soft:animal(0),mosaic:model('blocks'),key:model('coin')};
    celebration.innerHTML=prizes[id]||model('star');
    host.querySelector('.ap-world,.xp-stage')?.append(celebration);
  });
  window.Workshop={setup,react,watch,record,review,picture,toy,chest,fly,completed,port:id=>picture('trip/port-'+keys.indexOf(id))};
})();
