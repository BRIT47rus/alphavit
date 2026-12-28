// Вторая игра каждого острова и игротека. Все задания подготовлены при сборке.
(()=>{
  const J=window.BukwoshaJourney;
  const root=document.querySelector('[data-mission]');
  if(!root)return;
  const read=sel=>JSON.parse(document.querySelector(sel)?.textContent||'null');
  const game=read('[data-adventure]');
  const words=read('[data-words]')||[];
  const games=read('[data-extras]');
  const tasks=game?.tasks;
  const canvas=root.querySelector('.xp-play'),notice=root.querySelector('.xp-status');
  const hint=root.querySelector('[data-hint]');
  const guide=window.Workshop.watch(root,hint);
  let assisted=false;
  function help(){
    guide.help();assisted=true;
    if(!games)window.Workshop.record(owner,{name:root.querySelector('h2').textContent},false,true);
  }
  const shuffle=items=>{
    const list=[...items];
    for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
    return list;
  };
  const pick=a=>shuffle(a)[0];
  const word=n=>words.find(w=>w.name===n);
  const picture=t=>t.img?`<img src="${t.img}" alt="${t.name}" draggable="false">`:t.icon||'';
  const model=n=>`<img src="/img/logogames/trip/${n}.webp" alt="">`;
  const opts=(value,list,n=3)=>shuffle([value,...shuffle([...new Set(list)].filter(v=>v!==value)).slice(0,n-1)]);
  const alphabet=[...'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЭЮЯ'];
  const ABC={
    А:'15 88L50 12L85 88|29 60H71',Б:'78 14H24V86|24 48H57C87 48 87 86 57 86H24',
    В:'23 14V86|23 14H54C83 14 83 49 54 49H23|23 49H57C88 49 88 86 57 86H23',
    Г:'24 86V14|24 14H80',Д:'12 94V78H88V94|23 78L34 14H72V78',
    Е:'25 14V86|25 14H78|25 50H68|25 86H78',Ё:'25 23V86H78|25 23H78|25 54H68|37 9h1M65 9h1',
    Ж:'50 14V86|12 14L50 50L12 86|88 14L50 50L88 86',З:'20 26C26 3 98 13 61 48H43|52 48C99 44 82 106 20 77',
    И:'20 14V86|20 86L80 14|80 14V86',Й:'20 27V86L80 27V86|34 9Q50 28 66 9',
    К:'23 14V86|78 14L24 50L79 86',Л:'14 86L44 14|44 14H60L86 86',
    М:'15 86V14|15 14L50 69L85 14|85 14V86',Н:'21 14V86|79 14V86|21 50H79',
    О:'50 13C5 13 5 87 50 87|50 13C95 13 95 87 50 87',П:'22 86V14|22 14H78|78 14V86',
    Р:'23 14V86|23 14H56C87 14 87 54 56 54H23',С:'80 25C60 3 16 12 16 50|16 50C16 88 60 97 80 75',
    Т:'13 14H87|50 14V86',У:'15 14L50 65|83 14L40 86H25',
    Ф:'50 9V91|50 23C1 23 1 77 50 77|50 23C99 23 99 77 50 77',Х:'17 14L83 86|83 14L17 86',
    Ц:'20 14V79H84|73 14V79|84 79V94',Ч:'21 14V41Q21 63 77 50|77 14V86',
    Ш:'14 14V86H86V14|50 14V86',Щ:'13 14V79H87V94|47 14V79|79 14V79',
    Ъ:'9 14H31V86|31 47H62C91 47 91 86 62 86H31',Ь:'23 14V86|23 47H57C86 47 86 86 57 86H23',
    Ы:'16 14V86|16 47H41C68 47 68 86 41 86H16|82 14V86',
    Э:'20 24C45 0 85 15 85 50S45 100 20 76|44 50H85',
    Ю:'12 14V86|12 50H40|65 14C31 14 31 86 65 86C99 86 99 14 65 14',
    Я:'77 14V86|77 14H45C13 14 13 55 45 55H77|48 55L20 86'
  };
  function stroke(parts,blank=-1){
    return `<svg viewBox="0 0 100 100" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${parts.map((p,i)=>`<path d="M${p}" stroke="currentColor" ${blank===i?'opacity=".18" stroke-dasharray="3 11"':''}/>`).join('')}</svg>`;
  }
  let id,owner,queue,index,locked,timer,clip,flipped,found;
  function stop(){clip?.pause();clip=null;}
  function speak(src){
    stop();if(!src||document.hidden||J.muted())return;
    clip=new Audio(src);J.track(clip,root);clip.play().catch(()=>{});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  document.addEventListener('click',e=>{if(!root.contains(e.target))stop();},true);
  const q=(text,art,answer,choices,format=v=>v,audio='',result=answer)=>({text,art,answer,choices,format,audio,result});
  const selectWords=(text,t,list,art='',audio='')=>q(text,art,t.name,shuffle(list.map(w=>w.name)),v=>{
    const item=list.find(w=>w.name===v);return picture(item)+'<b>'+v+'</b>';
  },audio);
  const sample=(a,n=3)=>shuffle(a).slice(0,n);
  function original(){
    if(id==='letters'){
      const t=tasks[0],parts=ABC[t.name].split('|');
      return shuffle(parts.map((p,i)=>q('Собери '+t.name,stroke(parts,i),p,opts(p,parts.concat(['50 14V86','13 14H87','17 14L83 86'])),v=>stroke([v]),t.audio,t.name)));
    }
    if(id==='voice'){
      const letter=({f:'Ф',k:'К',v:'В',z:'З',t:'Т',l:'Л',sh:'Ш',r:'Р',s:'С'})[location.pathname.split('/').at(-3).slice(5)];
      return sample(tasks.filter(t=>t.img&&t.name.includes(letter)&&!t.name.includes(' '))).map((t,i)=>
        selectWords('Найди слово с буквой '+letter,t,[t,...sample(words.filter(v=>!v.name.includes(letter)),2)],model('mini-1-'+i),t.audio));
    }
    if(id==='key'||id==='syllables'){
      const puzzle=pick(tasks);
      return puzzle.clues.map((t,i)=>{
        const parts=puzzle.clues.map(x=>x.parts?.at(-1)||x.name[0]);
        const answer=parts[i];
        const prefix=parts.slice(0,i).join('');
        const fish=id==='syllables';
        return q((fish?'🎣 ':'🛸 ')+prefix+'…',picture(t)+'<b>'+t.name+'</b>',answer,
          opts(answer,fish?[...t.parts,'МА','СА']:alphabet),v=>(fish?window.Workshop.toy('bluefish'):'')+v,t.audio,prefix+answer);
      });
    }
    if(id==='magic')return sample(tasks).map(t=>{
      const r=pick(t.spells);
      return q('🪄 '+r.name,picture(r),t.name,opts(t.name,tasks.map(w=>w.name)),v=>picture(tasks.find(w=>w.name===v))+v,r.audio,t.name);
    });
    if(id==='circles')return sample(tasks).map((t,i)=>selectWords('Найди слово на '+t.answer,t,
      [t,...sample(tasks.filter(x=>x.answer!==t.answer),2)],['🌱','🌿','🌷'][i],t.audio));
    if(id==='houses')return sample(tasks,4).map(t=>{
      const vowel=t.answer==='vowel';
      return q(vowel?'Гласная':'Согласная',model('port-10'),t.name,opts(t.name,[...(vowel?'БВГДКЛПРС':'АЕЁИОУЫЭЮЯ')]),v=>'✉️ '+v,t.audio);
    });
    if(id==='first')return sample(tasks).map(t=>{
      const initials=[...new Set(words.map(x=>x.name[0]))].filter(l=>l!==t.name[0]&&words.filter(x=>x.name[0]===l).length>=3);
      const l=pick(initials);
      return selectWords('Найди лишнее слово',t,[t,...sample(words.filter(w=>w.name[0]===l))],'🔎');
    });
    if(id==='soft')return sample(tasks,4).map(t=>q(t.answer==='T'?'Твёрдый согласный':'Мягкий согласный','🧊'.repeat(2),t.name,
      opts(t.name,tasks.filter(x=>x.answer!==t.answer).map(x=>x.name)),v=>'🧊 '+v,t.audio));
    if(id==='mosaic')return shuffle(tasks).map(t=>q('Цвет буквы '+t.name,'',t.label,shuffle(tasks.map(x=>x.label)),
      v=>`<b data-paint="${tasks.find(x=>x.label===v).color}">${v}</b>`,'',t.label));
  }
  function arcade(){
    const zoo='БЕЛКА КИТ ТИГР ЗАЯЦ ЕНОТ ДЕЛЬФИН ПИНГВИН ЩЕНОК ЛИСА СЛОН'.split(' ').map(word);
    if(id==='zoo')return sample(zoo,4).map(t=>q('Первая буква',picture(t),t.name[0],opts(t.name[0],alphabet),v=>v,t.audio,t.name));
    if(id==='cafe')return sample(['БА-НАН','АР-БУЗ','ЛИ-МОН','ГРУ-ША','ДЫ-НЯ','ПИ-РОГ'],4).map(s=>{
      const [p,a]=s.split('-'),t=word(p+a);
      return q(p+'…',picture(t),a,opts(a,['РОГ','НАН','БУЗ','ША','НЯ']),v=>'🍽️ '+v,t.audio,t.name);
    });
    if(id==='catch')return sample(words,4).map(t=>selectWords('Нажми на динамик',t,[t,...sample(words.filter(x=>x!==t),2)],'🎧',t.audio));
    if(id==='where')return sample(['РАК','РУКА','ГОРА','ПИРОГ','ШАР','ТОПОР'],4).map(name=>{
      const all=['В начале','В середине','В конце'];
      const t=word(name);return q('Где звук Р?',picture(t)+name,all[name.startsWith('Р')?0:name.endsWith('Р')?2:1],all,v=>v,t.audio);
    });
    if(id==='rhyme')return sample([['КОТ','РОТ'],['РАК','МАК'],['ШАР','ДАР'],['КИТ','ЩИТ'],['ЛИСА','КОСА'],['ДОМ','СОМ']],4)
      .map(([n,r])=>q('Рифма к слову '+n,picture(word(n)),r,opts(r,['КРАН','ЛУНА','ДУБ','МЯЧ']),v=>v,word(n).audio,n+' — '+r));
    if(id==='robot'){
      const t=word(pick(['ДОМ','КОТ','ГРУША','УТКА','РАК','БЕЛКА']));
      return [...t.name].map((c,i)=>q('🤖 '+t.name.slice(0,i)+'…',picture(t),c,shuffle([...t.name.slice(i)]),v=>v,t.audio,t.name.slice(0,i+1)));
    }
    if(id==='shop')return sample(words,4).map(t=>selectWords('В корзину на '+t.name[0],t,[t,...sample(words.filter(x=>x.name[0]!==t.name[0]),2)],'🧺'));
    if(id==='story'){
      const [title,...steps]=pick([['Как вырос цветок','🌰 Семечко','🌱 Росток','🌻 Цветок'],['Пирог','🥣 Замесили тесто','🥧 Испекли пирог','🍽️ Угостили друзей'],['Снеговик','❄️ Выпал снег','⚪ Скатали ком','⛄ Слепили снеговика']]);
      return steps.map((s,i)=>q(title,['Сначала','Потом','В конце'][i],s,shuffle(steps.slice(i)),v=>v,'',s));
    }
    const cards=sample(words);
    return shuffle([...cards,...cards]);
  }
  function pixels(n){
    const colors=new Map(queue.slice(0,n).map(t=>[tasks.find(x=>x.label===t.answer).name,t.answer]));
    return `<div class="ap-pixels">${[...tasks[0].rows.join('')].map(c=>`<i data-paint="${tasks.find(t=>t.label===colors.get(c.toUpperCase()))?.color||''}"></i>`).join('')}</div>
      <div class="ap-legend">${tasks.map(t=>`<b data-paint="${t.color}">${t.name}</b>`).join('')}</div>`;
  }
  function draw(){
    guide.arm();delete canvas.dataset.finale;
    locked=false;hint.disabled=false;notice.textContent='';
    const t=queue[index];
    const memory=id==='memory';
    canvas.innerHTML=`<div class="xp-progress">${memory?'Пары · '+found+' / 3':(index+1)+' / '+queue.length}</div>
      <div class="xp-stage">${memory?'':`<div class="xp-art">${id==='mosaic'?pixels(index):t.art}</div>
      <b>${t.text}</b>${t.audio?'<button data-listen aria-label="Послушать">🔊</button>':''}`}</div>
      <div class="xp-options">${(memory?queue:t.choices).map((v,i)=>`<button type="button" data-xp-answer="${i}" ${id==='letters'?'aria-label="Деталь '+(i+1)+'"':''}>${memory?'★ '+(i+1):t.format(v)}</button>`).join('')}</div>`;
  }
  function finish(){
    guide.cancel();
    if(!games&&!assisted)window.Workshop.record(owner,{name:root.querySelector('h2').textContent},true,true);
    hint.disabled=true;locked=true;
    canvas.innerHTML=`<div class="xp-stage">${id==='circles'?'🌻':model('port-'+['letters','voice','syllables','magic','circles','houses','first','soft','mosaic','key'].indexOf(owner))}<b>${id==='story'?'Расскажи историю целиком':id==='mosaic'?tasks[0].word:'Задание выполнено!'}</b></div>`;
    notice.textContent=id==='story'?queue.map(t=>t.answer).join(' → '):'Отличная работа!';
    canvas.dispatchEvent(new CustomEvent('trip-win',{bubbles:true,detail:{id:owner}}));
    speak(J.praise());
  }
  function flip(b,i){
    if(b.disabled||flipped===b)return;
    speak(queue[i].audio);
    b.innerHTML=picture(queue[i]);b.setAttribute('aria-label',queue[i].name);
    if(!flipped){flipped=b;return;}
    const prev=flipped;flipped=null;
    if(queue[i]===queue[prev.dataset.xpAnswer]){
      b.disabled=prev.disabled=true;found++;
      canvas.querySelector('.xp-progress').textContent='Пары · '+found+' / 3';
      if(found===3){locked=true;timer=setTimeout(finish,1250);}
    }else{
      locked=true;timer=setTimeout(()=>{
        for(const btn of [prev,b]){btn.textContent='★ '+(+btn.dataset.xpAnswer+1);btn.removeAttribute('aria-label');}
        locked=false;
      },1350);
    }
  }
  function reveal(){
    if(locked)return;
    const buttons=[...canvas.querySelectorAll('[data-xp-answer]')];
    if(id==='memory'){
      const b=flipped||buttons.find(b=>!b.disabled);
      buttons.filter(x=>queue[x.dataset.xpAnswer]===queue[b.dataset.xpAnswer]).forEach(x=>x.classList.add('xp-help'));
      speak(queue[b.dataset.xpAnswer].audio);
    }else{
      const t=queue[index];buttons[t.choices.indexOf(t.answer)].classList.add('xp-help');
      speak(t.audio);
    }
    notice.textContent='Посмотри на золотую рамку';
  }
  function start(){
    guide.reset();assisted=false;
    stop();clearTimeout(timer);index=found=0;flipped=null;
    if(games){
      const selected=games.find(g=>'#play-'+g[0]===location.hash)||games[0];
      id=selected[0];owner=selected[3];
      root.querySelector('h2').textContent=selected[1];root.querySelector('p').textContent=selected[2];
      queue=arcade();
    }else{id=owner=game.id;queue=original();}
    root.dataset.kind=id;
    root.querySelector('[data-trip-rule]').dataset.tripRule=id;
    draw();
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-trip-rule')){stop();return;}
    if(b.hasAttribute('data-restart')){start();return;}
    if(locked)return;
    if(b===hint){help();reveal();return;}
    const t=queue[index];
    if(b.hasAttribute('data-listen')){speak(t.audio);return;}
    const i=Number(b.dataset.xpAnswer);
    if(!Number.isInteger(i))return;
    if(id==='memory'){flip(b,i);return;}
    if(t.choices[i]!==t.answer){
      help();notice.textContent='Попробуй ещё раз';speak('/audio/frazy/horoshaya-popytka.mp3');
      b.classList.add('xp-try');return;
    }
    locked=true;hint.disabled=true;b.classList.add('xp-right');
    if(id==='mosaic')canvas.querySelector('.xp-art').innerHTML=pixels(index+1);
    if(id==='letters')canvas.querySelector('.xp-art').innerHTML=stroke(ABC[t.result].split('|'));
    notice.textContent='Верно! '+t.result;
    guide.pass();
    speak(t.audio||'/audio/frazy/verno.mp3');
    timer=setTimeout(()=>{
      if(++index>=queue.length){finish();return;}
      const keyboard=canvas.contains(document.activeElement);
      draw();if(keyboard)canvas.querySelector('[data-xp-answer]').focus({preventScroll:true});
    },1350);
  });
  function route(){
    stop();clearTimeout(timer);
    if(games){
      start();
      if(location.hash==='#play-'+id)root.scrollIntoView({block:'start'});
      return;
    }
    const active=location.hash==='#mission';
    root.hidden=!active;
    const originalPanel=document.querySelector('[data-scene]');
    originalPanel.hidden=active;
    document.querySelectorAll('.xp-switch a').forEach(a=>a.setAttribute('aria-pressed',String(active===(a.hash==='#mission'))));
    if(active)start();else guide.cancel();
    if(active||location.hash==='#adventure')(active?root:originalPanel).scrollIntoView({block:'start'});
  }
  for(const a of document.querySelectorAll('[data-pick]'))a.addEventListener('click',e=>{
    if(a.hash===location.hash){e.preventDefault();route();}
  });
  window.addEventListener('hashchange',route);route();
})();
