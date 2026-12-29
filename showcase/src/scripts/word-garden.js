import {gardenWords} from './adventure-plan.js';

// One illustration for the playing field, album and printed page.
// The outer data-word groups keep the reward animation separate from a child's taps.
const drawing=`<svg viewBox="0 0 800 440" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="wg-sky" x2="0" y2="1">
      <stop stop-color="var(--zenith)"/><stop offset=".65" stop-color="var(--horizon)"/>
    </linearGradient>
    <linearGradient id="wg-grass" x2="0" y2="1">
      <stop stop-color="rgb(205 234 132)"/><stop offset="1" stop-color="rgb(103 191 125)"/>
    </linearGradient>
    <radialGradient id="wg-leaf" cx=".35" cy=".2" r=".8">
      <stop stop-color="rgb(181 228 100)"/><stop offset="1" stop-color="rgb(41 144 108)"/>
    </radialGradient>
    <linearGradient id="wg-roof" x2=".3" y2="1">
      <stop stop-color="lightsalmon"/><stop offset="1" stop-color="indianred"/>
    </linearGradient>
    <radialGradient id="wg-light"><stop stop-color="lemonchiffon"/><stop offset="1" stop-color="gold" stop-opacity="0"/></radialGradient>
    <path id="wg-spark" d="M0 -9 Q1 0 7 0 Q1 0 0 9 Q-1 0 -7 0 Q-1 0 0 -9" fill="lemonchiffon"/>
    <g id="wg-blade" fill="seagreen" opacity=".56">
      <path d="M0 0 q-2 -15 -10 -15 q-1 10 10 15 q8 -17 14 -14 q-3 10 -14 14"/>
    </g>
    <g id="wg-stem">
      <path d="M0 0 q-7 32 0 71" stroke="seagreen" stroke-width="7" fill="none"/>
      <path d="M-1 61 Q-39 60 -38 31 Q-7 32 -1 61 M-3 48 Q0 21 29 20 Q24 44 -3 48" fill="url(#wg-leaf)"/>
    </g>
    <g id="wg-poppy">
      <use href="#wg-stem"/>
      <g fill="tomato"><circle cy="-12" r="20"/><circle cx="-16" r="19"/><circle cx="16" r="19"/></g>
      <ellipse cy="9" rx="26" ry="17" fill="orangered"/>
      <circle r="13" fill="gold"/><circle r="8" fill="maroon"/>
    </g>
    <g id="wg-rose">
      <use href="#wg-stem"/>
      <path d="M-31 -16 Q-7 -31 17 -18 Q30 -22 33 -10 C36 34 -35 40 -31 -16" fill="palevioletred"/>
      <ellipse cy="-13" rx="27" ry="13" fill="lightpink"/>
      <path d="M0 -8 C-27 -12 -6 -27 13 -17 C26 -9 5 -4 -3 -12" fill="none" stroke="crimson" stroke-width="5" stroke-linecap="round"/>
      <path d="M-31 -16 Q-21 4 25 7 Q-27 44 -31 -16" fill="hotpink"/>
    </g>
  </defs>
  <rect width="800" height="440" fill="url(#wg-sky)"/>
  <g class="wg-day">
    <circle cx="651" cy="82" r="85" fill="url(#wg-light)"/>
    <circle cx="651" cy="82" r="39" fill="moccasin" stroke="lemonchiffon" stroke-width="6"/>
  </g>
  <g data-word="luna" class="wg-night">
    <g class="wg-moon">
      <circle cx="651" cy="82" r="83" fill="url(#wg-light)" opacity=".55"/>
      <path d="M669 35 A49 49 0 1 0 697 108 A50 50 0 0 1 669 35" fill="lemonchiffon"/>
    </g>
    <use href="#wg-spark" x="115" y="33"/><use href="#wg-spark" x="186" y="78"/>
    <use href="#wg-spark" x="398" y="36"/><use href="#wg-spark" x="489" y="140"/>
    <use href="#wg-spark" x="569" y="63"/><use href="#wg-spark" x="738" y="44"/>
    <use href="#wg-spark" x="708" y="161"/><use href="#wg-spark" x="353" y="155"/>
  </g>
  <g data-word="raduga" fill="none" stroke-width="15" stroke-linecap="round" opacity=".88">
    <path stroke="lightcoral" d="M167 267 A218 218 0 0 1 603 267"/>
    <path stroke="sandybrown" d="M181 267 A204 204 0 0 1 589 267"/>
    <path stroke="khaki" d="M195 267 A190 190 0 0 1 575 267"/>
    <path stroke="mediumaquamarine" d="M209 267 A176 176 0 0 1 561 267"/>
    <path stroke="lightskyblue" d="M223 267 A162 162 0 0 1 547 267"/>
    <path stroke="plum" d="M237 267 A148 148 0 0 1 533 267"/>
  </g>
  <g data-word="oblako">
    <g transform="translate(35 5)">
    <path d="M205 102 C161 101 167 55 207 59 C211 15 278 9 294 50 C350 37 367 99 322 102Z" fill="aliceblue"/>
    <path d="M184 94 Q231 104 260 91 Q310 99 340 88 Q332 107 302 106 H205Z" fill="powderblue"/>
    <path class="wg-rain" d="M214 120 l-4 14 m33 -8 l-4 14 m36 -23 l-4 14 m37 -9 l-4 14" stroke="deepskyblue" stroke-linecap="round" stroke-width="7" fill="none"/>
    </g>
  </g>
  <g class="wg-ground">
    <path d="M0 213 Q155 133 370 234 Q637 123 800 197 V440 H0Z" fill="darkseagreen"/>
    <path d="M0 245 Q155 157 437 254 Q678 186 800 234 V440 H0Z" fill="mediumaquamarine"/>
    <path d="M0 277 Q238 218 517 277 Q711 234 800 272 V440 H0Z" fill="url(#wg-grass)"/>
    <path d="M523 440 C709 383 488 367 578 309 L602 309 C547 365 818 383 678 440Z" fill="wheat"/>
    <g fill="seagreen" opacity=".34">
      <ellipse cx="93" cy="315" rx="116" ry="18"/><ellipse cx="632" cy="313" rx="145" ry="18"/>
      <ellipse cx="361" cy="373" rx="85" ry="12"/>
    </g>
    <path d="M39 319 Q97 258 71 134 H120 Q104 245 200 200 Q178 221 123 230 Q114 297 146 319Z" fill="sienna"/>
    <path d="M81 299 Q103 258 89 146" stroke="peru" stroke-width="12" stroke-linecap="round" fill="none"/>
    <g fill="url(#wg-leaf)">
      <circle cx="62" cy="127" r="86"/><circle cx="134" cy="119" r="59"/>
      <circle cx="13" cy="184" r="54"/><circle cx="750" cy="221" r="52"/><circle cx="800" cy="209" r="77"/>
    </g>
    <g fill="salmon"><circle cx="50" cy="122" r="10"/><circle cx="118" cy="144" r="10"/><circle cx="76" cy="78" r="10"/></g>
    <rect x="532" y="208" width="189" height="105" rx="9" fill="sandybrown"/>
    <path d="M525 218 L588 157 L650 218 V314 H525Z" fill="moccasin"/>
    <rect x="662" y="147" width="27" height="44" rx="5" fill="indianred"/>
    <path d="M508 222 L586 141 H676 L741 222 H651 L587 163 L526 222Z" fill="url(#wg-roof)" stroke="firebrick" stroke-width="5" stroke-linejoin="round"/>
    <path d="M511 222 L586 142 L654 222" stroke="lightsalmon" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M564 314 V264 a24 24 0 0 1 48 0 V314Z" fill="teal"/>
    <circle cx="601" cy="278" r="4" fill="gold"/>
    <g fill="var(--pane)" stroke="sienna" stroke-width="5">
      <circle cx="587" cy="207" r="16"/><rect x="663" y="246" width="40" height="40" rx="6"/>
      <path d="M683 246 V286 M663 266 H703"/>
    </g>
    <g fill="url(#wg-leaf)"><ellipse cx="488" cy="295" rx="56" ry="30"/><circle cx="747" cy="284" r="37"/>
    <circle cx="36" cy="306" r="40"/><circle cx="3" cy="314" r="53"/></g>
    <g stroke="bisque" stroke-width="10" stroke-linecap="round">
      <path d="M636 323 H809"/><path d="M649 302 V341 M683 302 V341 M717 302 V341 M751 302 V341 M785 302 V341" stroke-width="19"/>
    </g>
    <use href="#wg-blade" x="167" y="271"/><use href="#wg-blade" x="275" y="327"/><use href="#wg-blade" x="413" y="414"/>
    <use href="#wg-blade" x="35" y="374"/><use href="#wg-blade" x="775" y="401"/>
    <path d="M0 404 Q140 370 307 440 H0Z M649 440 Q711 410 800 400 V440Z" fill="url(#wg-leaf)"/>
  </g>
  <g data-word="mak">
    <g><use href="#wg-poppy" transform="translate(95 334) scale(.8)"/></g>
    <g><use href="#wg-poppy" transform="translate(155 312) scale(1.3)"/></g>
    <g><use href="#wg-poppy" transform="translate(210 358) scale(.66)"/></g>
  </g>
  <g data-word="roza">
    <g><use href="#wg-rose" transform="translate(476 348) scale(.94)"/></g>
    <g><use href="#wg-rose" transform="translate(541 324) scale(.81)"/></g>
  </g>
  <g data-word="sova">
    <g transform="translate(-22 2)">
    <g class="wg-owl">
    <path d="M145 162 L144 130 L168 142 Q182 138 195 143 L218 128 L217 179 C218 223 142 224 145 162" fill="saddlebrown"/>
    <ellipse cx="181" cy="186" rx="28" ry="23" fill="burlywood"/>
    <g class="wg-eyes">
      <g fill="cornsilk"><circle cx="165" cy="164" r="17"/><circle cx="197" cy="164" r="17"/></g>
      <g fill="midnightblue"><circle cx="168" cy="164" r="9"/><circle cx="194" cy="164" r="9"/></g>
      <g fill="white"><circle cx="165" cy="161" r="3"/><circle cx="191" cy="161" r="3"/></g>
    </g>
    <path d="M173 176 H189 L181 187Z" fill="orange"/>
    </g>
    <path d="M166 208 v5 m6 -5 v5 m17 -5 v5 m6 -5 v5" stroke="orange" stroke-width="5" stroke-linecap="round"/>
    </g>
  </g>
  <path class="wg-heart" opacity="0" fill="deeppink" stroke="white" stroke-width="3"
    d="M426 203 C366 170 411 139 426 161 C441 139 486 170 426 203Z"/>
</svg>`;

// Percentages leave room for separate 44px targets even on a 240 × 132 scene.
const centers={
  sova:[18,41], oblako:[38,18], raduga:[58,21], luna:[81,19],
  mak:[19,77], pusha:[44,65], roza:[64,77]
};

function gardenMotion(scene){
  const allowed=window.matchMedia?.('screen and (prefers-reduced-motion: no-preference)');
  const active=new WeakMap();
  function play(el,frames,duration,delay=0,origin='center bottom',iterations=1){
    if(!allowed?.matches||!el?.animate)return;
    active.get(el)?.cancel();
    el.dataset.motion='';
    el.style.transformBox='fill-box';
    el.style.transformOrigin=origin;
    active.set(el,el.animate(frames,{duration,delay,iterations,easing:'ease-in-out'}));
  }
  function flowers(kind,pressed){
    scene.querySelectorAll('[data-word="'+kind+'"] > g').forEach((flower,i)=>{
      const turns=pressed?['none','rotate(-11deg) scale(1.16)','rotate(8deg) scale(1.1)','none']:
        ['none','rotate(5deg)','rotate(-4deg)','rotate(3deg)','none'];
      play(flower,{transform:turns},pressed?780:3850,i*115);
    });
  }
  const blink=delay=>play(scene.querySelector('.wg-eyes'),
    {transform:['none','scaleY(.08)','none']},270,delay,'center');
  // A single short breeze on arrival, no timer or perpetual animation.
  flowers('mak',false);
  flowers('roza',false);
  blink(2100);
  return id=>{
    if(id==='pusha'){
      play(scene.querySelector('.wg-hare'),{
        transform:['none','scale(1.04,.92)','translateY(-21%) rotate(5deg)','scale(1.05,.94)','none']
      },740);
      play(scene.querySelector('.wg-heart'),{
        transform:['scale(.4)','translateY(-30px)','translateY(-72px) scale(1.2)'],opacity:[0,1,1,0]
      },1150);
    }else if(id==='mak'||id==='roza'){
      flowers(id,true);
    }else if(id==='sova'){
      play(scene.querySelector('.wg-owl'),{transform:['none','rotate(13deg)','rotate(-9deg)','none']},920);
      blink(260);
    }else if(id==='oblako'){
      play(scene.querySelector('.wg-rain'),{
        transform:['none','translateY(103px)'],opacity:[0,1,1,0]
      },650,0,'center',3);
    }else if(id==='raduga'){
      scene.querySelectorAll('[data-word="raduga"] path').forEach((arc,i)=>{
        play(arc,{strokeWidth:[15,26,15],opacity:[1,.62,1]},640,i*95);
      });
    }else if(id==='luna'){
      play(scene.querySelector('.wg-moon'),{
        transform:['none','rotate(-16deg) scale(1.16)','none']
      },1050,0,'center');
      scene.querySelectorAll('.wg-night use').forEach((star,i)=>{
        play(star,{transform:['none','scale(1.85)','none']},730,i*85,'center');
      });
    }
  };
}

export function gardenScene(garden,fresh='',onTap=null,decorations=[]){
  const scene=document.createElement('div');
  scene.className='wg-scene';
  scene.classList.toggle('is-night',garden.night);
  const known=gardenWords.slice(0,garden.results.length);
  const description=known.map(w=>w.parts.join('')).join(', ');
  const interactive=typeof onTap==='function';
  scene.setAttribute('role',interactive?'group':'img');
  scene.setAttribute('aria-label',(garden.night?'Ночь':'День')+' в саду Пуши'+(description?'. Открыто — '+description:''));
  scene.innerHTML=drawing;
  for(const item of scene.querySelectorAll('[data-word]')){
    if(!known.some(w=>w.id===item.dataset.word)&&!decorations.includes(item.dataset.word))item.remove();
    else if(item.dataset.word===fresh)item.classList.add('wg-new');
  }
  const hare=new Image();
  hare.src='/img/adventure/pusha.webp';hare.alt='';hare.className='wg-hare';
  scene.append(hare);
  if(interactive){
    const react=gardenMotion(scene);
    function target(id,name){
      const [x,y]=centers[id];
      const b=document.createElement('button');
      b.type='button';
      b.className='wg-touch';
      b.setAttribute('aria-label',name);
      b.dataset.target=id;
      b.style.setProperty('--x',x+'%');
      b.style.setProperty('--y',y+'%');
      b.onclick=()=>{react(id);onTap(id)};
      scene.append(b);
    }
    target('pusha','Пуша');
    for(const word of known){
      if(word.id!=='luna'||garden.night)target(word.id,word.parts.join(''));
    }
  }
  return scene;
}
