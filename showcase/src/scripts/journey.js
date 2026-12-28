// The site, Pusha's map and the 3D shelf all use the family profile from book.js.
(()=>{
  function profile(){
    try{return ['1','2','3'].find(p=>localStorage.getItem('bukwosha_family')===p)||'';}catch{return '';}
  }
  const child=profile();
  const key=name=>name+(child?'_'+child:'');
  const fallback=new Map();
  function get(name){
    if(fallback.has(name))return fallback.get(name);
    try{return localStorage.getItem(key(name));}catch{return null;}
  }
  function put(name,value){
    try{localStorage.setItem(key(name),value);fallback.delete(name);return true;}catch{fallback.set(name,String(value));return false;}
  }
  const ids=['letters','voice','key','syllables','magic','circles','houses','first','soft','mosaic','dz'];
  function progress(pendingSticker){
    let plan;
    try{plan=JSON.parse(get('bukwosha_adventure_v1'));}catch{}
    const stage=[1,2,3,4].includes(plan?.stage)?plan.stage:0;
    const visited=[4,5,6,7].filter(n=>Array.isArray(plan?.done)&&plan.done.includes(n)).length;
    const places=Math.min(3,stage)+visited;
    const friends=Number(stage===4)+visited;
    const stars=ids.filter(id=>id!==pendingSticker&&get('bukwosha:logogames:sticker:'+id)==='1').length;
    const lamp=get('bukwosha:trip:lamp')==='1';
    const rounds=Math.max(stars,parseInt(get('bukwosha:trip:total'),10)||0);
    return {places,friends,stars,lamp,rounds,count:Math.min(105,rounds+places+Number(lamp))};
  }
  const room='/poleznoe/komnata-bukvoshi/';
  const story='/poleznoe/zvezda-dlya-pushi/';
  const island='/poleznoe/karta-priklyucheniy/';
  function passport(){
    const node=document.querySelector('[data-passport]');
    if(!node)return;
    const {places,friends,stars,lamp,count}=progress();
    node.className='mw jq-pass';
    node.innerHTML=`<a href="/priklyucheniya/">Места · ${places}/7</a><a href="${island}">Острова · ${stars}/11</a>
      <a href="/kot/?adventure=friends">Друзья · ${friends}/5</a><a href="${room}#collection">Фигурки · ${count}/105</a>
      <a href="/kot/?shelf">3D-комната</a>${lamp?`<a href="${room}#nightlight">⭐ Ночник</a>`:''}`;
  }
  function shelf(add){
    const {count,lamp}=progress();
    const b=add('Мои фигурки · '+count+'/105',()=>location.assign(room+'#collection'));
    const img=new Image(74,74);
    const chosen=Number(get('bukwosha:trip:toy'));
    const index=Number.isInteger(chosen)&&chosen>=0&&chosen<count?chosen:0;
    img.src=count?miniatures[index].src:'/img/logogames/play/treasure.webp';
    img.alt='';b.prepend(img);
    add(lamp?'⭐ Ночник Пуши':'Сказка «Звезда для Пуши»',()=>location.assign(lamp?room+'#nightlight':story));
  }
  const miniatures=[];
  for(let i=0;i<33;i++)[33,20,15,12,10,15].forEach((n,k)=>{
    if(i<n)miniatures.push({k,i,src:`/img/logogames/trip/mini-${k}-${i}.webp`});
  });
  const pet=location.pathname.startsWith('/kot/');
  const pusha=location.pathname==='/priklyucheniya/';
  const J=window.BukwoshaJourney={key,get,put,progress,passport,shelf,miniatures};
  if(pet)return;
  passport();
  function refresh(){
    if(profile()!==child){location.reload();return;}
    passport();
  }
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',refresh);
  if(pusha)return;
  const book=document.querySelector('[data-mission],#star-story,[data-scene]')?import('/kot/src/book.js').catch(()=>null):Promise.resolve(null);
  J.credit=()=>book.then(module=>{
    if(module && profile()===child)module.award('task','',true);
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  J.still=()=>reduced.matches||get('adventureStill')==='true';
  J.muted=()=>get('readerMuted')==='true';
  const face=`<span class="jq-cat" aria-hidden="true"><img src="/img/logogames/story/guide.webp" alt="">
    <svg viewBox="0 0 320 320"><g class="jq-eyes" fill="peru"><ellipse cx="121" cy="119" rx="26" ry="23"/><ellipse cx="197" cy="119" rx="26" ry="23"/>
      <path d="M101 118q20 16 39 0M178 118q19 16 39 0" fill="none" stroke="rgb(71 34 32)" stroke-width="6" stroke-linecap="round"/></g>
      <g class="jq-mouth"><path d="M142 155q9 7 18-3q9 10 18 3Q160 191 142 155" fill="rgb(83 31 37)"/><path d="M151 167q9-8 18 0q-9 10-18 0" fill="salmon"/></g>
    </svg></span>`;
  J.face=face;
  let voice,sound,frame;
  function hush(){
    voice?.pause();sound?.pause();
    cancelAnimationFrame(frame);
    document.querySelectorAll('.jq-cat[data-open]').forEach(node=>delete node.dataset.open);
  }
  function track(audio,scope){
    voice?.pause();
    voice=audio;
    const node=scope?.querySelector('.jq-cat');
    if(!node)return;
    const cue=window.questCues?.[audio.src.split('/').pop().split('.')[0]];
    function move(){
      if(voice!==audio||audio.paused||!node.isConnected||J.still()){delete node.dataset.open;return;}
      const val=cue?.[Math.floor(audio.currentTime*20)]??'0';
      if(node.dataset.open!==val)node.dataset.open=val;
      frame=requestAnimationFrame(move);
    }
    audio.addEventListener('playing',()=>{cancelAnimationFrame(frame);move();});
    audio.addEventListener('pause',()=>{delete node.dataset.open;});
  }
  function effect(name){
    if(J.muted()||document.hidden)return;
    sound?.pause();
    sound=new Audio('/audio/trip/'+name+'.mp3');
    sound.volume=.24;
    sound.play().catch(()=>{});
  }
  // Alternate recorded reactions across pages, without a repeat on the next round.
  const compliments=['frazy/quest-joy','frazy/quest-right','frazy/quest-clever','frazy/quest-shine','frazy/quest-quick','frazy/quest-found','frazy/quest-best','frazy/quest-bravo','frazy/quest-great','frazy/quest-yes','frazy/quest-win','frazy/quest-again','frazy/quest-success',
    'actions/molodec','actions/kakzdorovo','actions/otlichno','actions/super','actions/umniza','actions/ura','actions/votetoda','actions/zdorovo','actions/zdorovopoluchilos','actions/uhhty','actions/pobeda'];
  function praise(){
    const last=get('bukwosha:trip:praise');
    const options=compliments.filter(s=>s!==last);
    const chosen=options[Math.floor(Math.random()*options.length)];
    put('bukwosha:trip:praise',chosen);
    return '/audio/'+chosen+'.mp3';
  }
  Object.assign(J,{effect,hush,track,praise});
  function controls(){
    document.documentElement.classList.toggle('jq-still',J.still());
    for(const b of document.querySelectorAll('[data-trip-rule],[data-story="listen"],[data-story="word"]'))b.disabled=J.muted();
    for(const b of document.querySelectorAll('[data-jq-mute]')){
      b.setAttribute('aria-pressed',String(J.muted()));
      b.textContent=J.muted()?'🔇 Включить звук':'🔊 Выключить звук';
    }
    for(const b of document.querySelectorAll('[data-jq-still]')){
      b.setAttribute('aria-pressed',String(J.still()));
      b.hidden=reduced.matches;
      b.setAttribute('aria-label',J.still()?'Возобновить анимацию':'Пауза анимации');
      b.textContent=J.still()?'▷ Оживить':'Ⅱ Пауза';
    }
  }
  J.controls=controls;
  function decorate(){
    for(const b of document.querySelectorAll('[data-trip-rule]')){
      if(b.closest('.ap-game')||b.previousElementSibling?.classList.contains('jq-cat'))continue;
      b.insertAdjacentHTML('beforebegin',face);
    }
    for(const root of document.querySelectorAll('.ap-game,.xp-game,.xp-map,.ap-room,#star-story')){
      if(root.querySelector('.jq-sound'))continue;
      root.insertAdjacentHTML('beforeend',`<div class="jq-sound"><button type="button" data-jq-mute></button><button type="button" data-jq-still aria-label="Пауза анимации"></button></div>`);
    }
    controls();
  }
  document.addEventListener('DOMContentLoaded',decorate);
  reduced.addEventListener('change',controls);
  window.addEventListener('storage',()=>{if(J.muted())hush();controls();});
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-jq-mute]')){hush();put('readerMuted',!J.muted());controls();}
    if(e.target.closest('[data-jq-still]')){put('adventureStill',!J.still());controls();}
    if(e.target.closest('[data-mini],[data-wear]'))effect('pop');
    if(e.target.closest('[data-act=magic],[data-act=key]'))effect('magic');
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();});
  for(const event of ['pagehide','hashchange'])window.addEventListener(event,hush);
})();
