// The last chapter is a keepsake. Replay never grants a second nightlight.
(()=>{
  const root=document.querySelector('#star-story');
  if(!root)return;
  const J=window.BukwoshaJourney;
  const tale=root.dataset.tale;
  const chapters=tale&&JSON.parse(document.querySelector('[data-chapters]').textContent);
  const script=tale?chapters.map(([text],i)=>[tale+i,text]):[
  [
    "intro",
    "Однажды с неба упала звезда. Зайчонок Пуша нашёл её в траве."
  ],
  [
    "train",
    "До горы нас довезёт поезд. Найди билет с паровозом."
  ],
  [
    "cave",
    "В пещере темно. Собери слово «луна»."
  ],
  [
    "garden",
    "На поляне спят цветы. Разбуди их."
  ],
  [
    "home",
    "Мы на вершине! Помоги звезде вернуться на небо."
  ],
  [
    "gift",
    "Открой сундук. Там тебя ждёт сюрприз!"
  ],
  [
    "end",
    "Звезда снова сияет! А у Пуши дома теперь горит маленький ночник."
  ]
];
  const mark='bukwosha:trip:chapter'+(tale?'-'+tale:'');
  const picture=src=>`<img src="/img/${src}.webp" alt="">`;
  const star=picture('logogames/play/star');
  const chest=picture('logogames/play/treasure');
  const flower=['🌷','🌻','🌸'];
  const sketch=k=>k==='cloud'?picture('logogames/play/cloud'):/^[a-z]+$/.test(k)?picture('logogames/workshop/'+k):k;
  const labels={flower:'Цветок',fish:'Рыбка',sun:'Солнце',boat:'Лодка',cloud:'Облако'};
  const options=tale?chapters.map(c=>(c[3]||[]).map(k=>[labels[k]||k,sketch(k)])):[
    [['Листочек','🍃'],['Звезда',star],['Гриб','🍄']],
    [['Парусник','⛵'],['Ракета','🚀'],['Паровоз',picture('logogames/trip/express')]],
    [['НА','НА'],['ЛУ','ЛУ'],['МА','МА']],
    flower.map((v,i)=>['Цветок '+(i+1),'🌱']),
    [['Море','🌊'],['Небо','☁️'],['Лес','🌲']],
    [['Открыть сундук',chest]]
  ];
  const prompts=tale?chapters.map(c=>c[1]):['Найди звезду в траве','Выбери билет','ЛУ + НА','Коснись каждого ростка','Куда отпустить звезду?','Открой сундук','Зажги ночник в комнате'];
  const targets=tale?chapters.map(c=>c[4]):[[1],[2],[1,0],[0,1,2],[1],[0]];
  let chapter=Number(J.get(mark))||0;
  if(!Number.isInteger(chapter)||chapter<0||chapter>=script.length)chapter=0;
  let clip,waiting=false,picked=[],timer;
  const captions={listen:'🔊 Послушать',word:'🔉 Слово'};
  let active;
  const room='/poleznoe/komnata-bukvoshi/#nightlight';
  const button=(action,label)=>`<button type="button" data-story="${action}">${label}</button>`;
  const action=name=>root.querySelector('[data-story="'+name+'"]');
  function stop(){
    const previous=clip;
    clip=null;
    previous?.pause();
    const b=active&&action(active);
    if(b){b.textContent=captions[active];b.setAttribute('aria-pressed','false');}
    active=null;
  }
  function narrate(kind='listen'){
    if(J.muted()||document.hidden)return;
    const repeat=clip&&active===kind;
    stop();
    if(repeat)return;
    active=kind;
    const src=kind==='word' ? 'words/'+chapters[chapter][2]
      : tale ? 'frazy/tale-'+tale+(chapter+1) : 'frazy/quest-'+script[chapter][0];
    const audio=clip=new Audio('/audio/'+src+'.mp3');
    const b=action(kind);
    b.textContent='⏹ Стоп';b.setAttribute('aria-pressed','true');
    J.track(audio,root);
    audio.onpause=audio.onended=()=>{if(audio===clip)stop();};
    audio.play().catch(()=>{if(audio===clip){stop();b.textContent='🔊 Повторить';}});
  }
  function draw(say){
    clearTimeout(timer);stop();waiting=false;picked=[];
    const [scene,title]=script[chapter];
    const end=chapter===script.length-1;
    const cast=tale==='pond'
      ?[picture('adventure/pusha'),sketch('fish'),sketch('boat')+sketch('fish'),sketch('fish')+sketch('bluefish')][chapter]
      :tale==='seed'?[sketch('sprout'),sketch('sprout')+sketch('cloud'),sketch('sun'),sketch('flower')+picture('logogames/play/butterfly')][chapter]:null;
    const link=tale?'<a href="/poleznoe/karta-priklyucheniy/#family">★ Мой путь</a>':'<a href="'+room+'">⭐ К ночнику</a>';
    root.dataset.chapter=scene;
    root.innerHTML=`<div class="jq-steps" aria-label="Глава ${chapter+1} из ${script.length}">${script.map((s,i)=>`<i class="${i<=chapter?'lit':''}"></i>`).join('')}</div>
      <div class="jq-dialog">${J.face}<p>${title}</p></div>
      <div class="jq-scene">
        <div class="jq-cast">${tale?cast:picture(end?'adventure/photo':'adventure/pusha')}${tale?'':chapter===2?'<strong>＿ ＿</strong>':chapter===1?picture('logogames/trip/port-1'):chapter===4||end?star:''}</div>
        <h2 tabindex="-1">${prompts[chapter]}</h2>
        <div class="jq-options">${end?link:options[chapter].map(([label,art],i)=>`<button type="button" data-pick="${i}" aria-label="${label}">${art}</button>`).join('')}</div>
      </div>
      <div class="jq-tools">${button('listen',captions.listen)}${tale?button('word',captions.word):''}${end?'':button('help','💡 Подсказка')}${button('again','↻ Сначала')}</div>
      <div role="status" class="jq-message"></div>
      <div class="jq-sound"><button type="button" data-jq-mute></button><button type="button" data-jq-still aria-label="Пауза анимации"></button></div>`;
    J.controls();
    if(say){
      root.querySelector('h2').focus({preventScroll:true});
      narrate();
    }
  }
  function tip(){
    const next=targets[chapter].find(n=>!picked.includes(n));
    const b=root.querySelector('[data-pick="'+next+'"]');
    b?.classList.add('jq-lit');
    root.querySelector('.jq-message').textContent='Попробуй ещё раз · '+(b?.getAttribute('aria-label')||'');
  }
  function choose(b){
    const i=Number(b.dataset.pick);
    stop();
    if(tale?!targets[chapter].includes(i):chapter!==3&&targets[chapter][picked.length]!==i){
      root.querySelector('.jq-cat').dataset.mood='think';
      tip();return;
    }
    b.disabled=true;b.classList.add('jq-picked');picked.push(i);
    if(tale==='pond'&&chapter===2)root.querySelector('h2').textContent=picked.length===1?'МА …':'МАМА';
    if(!tale&&chapter===2)root.querySelector('.jq-cast strong').textContent=picked.length===1?'ЛУ ＿':'ЛУНА';
    if(chapter===3)b.textContent=flower[i];
    if(chapter===4)root.querySelector('h2').textContent='Лети, звезда!';
    J.effect(['star','pop','star','magic','magic','bonus'][chapter]);
    if(picked.length<targets[chapter].length)return;
    waiting=true;
    root.classList.add('jq-won');
    root.querySelector('.jq-cat').dataset.mood='joy';
    root.querySelector('.jq-message').textContent='Отлично!';
    timer=setTimeout(()=>{
      root.classList.remove('jq-won');
      chapter++;
      if(tale&&chapter===script.length-1)document.dispatchEvent(new window.CustomEvent('lesson:solved',{detail:'story'}));
      if(tale&&chapter===script.length-1&&!J.get(mark+'-won')){
        J.put(mark+'-won','1');J.credit();
      }
      if(!tale&&chapter===6&&!J.progress().lamp){
        if(J.put('bukwosha:trip:lamp','1')){J.credit();J.put('bukwosha:trip:glow','on');}
        J.passport();
      }
      const saved=J.put(mark,chapter);
      draw(true);
      if(!saved)root.querySelector('.jq-message').textContent='Браузер не смог сохранить эту главу.';
    },J.still()?350:1050);
  }
  root.addEventListener('click',e=>{
    if(e.target.closest('[data-jq-mute]'))stop();
    if(waiting)return;
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.pick!==undefined){choose(b);return;}
    if(b.dataset.story==='listen'||b.dataset.story==='word')narrate(b.dataset.story);
    if(b.dataset.story==='help')tip();
    if(b.dataset.story==='again'){chapter=0;J.put(mark,0);draw(true);}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  for(const event of ['pagehide','hashchange'])window.addEventListener(event,stop);
  draw(false);
})();
