// Coordinates are in the garden's 800 × 440 viewBox. The flower symbols and
// the warm light are shared with the garden, so a chosen flower stays familiar.
const pot=`
  <defs>
    <linearGradient id="wg-clay">
      <stop stop-color="indianred"/><stop offset=".35" stop-color="lightsalmon"/>
      <stop offset=".72" stop-color="coral"/><stop offset="1" stop-color="sienna"/>
    </linearGradient>
    <path id="wg-drop" d="M0 -12 Q-15 9 0 9 Q15 9 0 -12Z" fill="deepskyblue" stroke="aliceblue" stroke-width="2"/>
  </defs>
  <ellipse cx="198" cy="391" rx="93" ry="15" fill="darkslategray" opacity=".22"/>
  <path d="M131 310 H265 L248 377 Q245 393 198 393 Q151 393 148 377Z"
    fill="url(#wg-clay)" stroke="sienna" stroke-width="4" stroke-linejoin="round"/>
  <path d="M148 364 Q198 378 248 364" fill="none" stroke="lemonchiffon" stroke-width="8"/>
  <path d="M123 304 V325 C123 345 273 345 273 325 V304Z" fill="url(#wg-clay)" stroke="sienna" stroke-width="4"/>
  <ellipse cx="198" cy="304" rx="75" ry="15" fill="saddlebrown" stroke="peachpuff" stroke-width="7"/>
  <path d="M174 318 l-9 13 14 6 -14 14 6 8" stroke="saddlebrown" stroke-width="5" stroke-linejoin="round" fill="none"/>`;

const shoot=`
  <path d="M198 304 Q187 263 204 232" fill="none" stroke="darkgreen" stroke-width="9" stroke-linecap="round"/>
  <path d="M196 280 Q148 286 138 243 Q180 230 196 280 M199 258 Q203 209 255 214 Q249 256 199 258"
    fill="url(#wg-leaf)" stroke="seagreen" stroke-width="4"/>
  <path d="M196 280 L159 254 M199 258 L235 228" stroke="yellowgreen" stroke-width="5" stroke-linecap="round"/>`;

const bud=`
  <path d="M203 241 C160 228 179 192 208 178 C232 203 237 232 203 241Z"
    fill="lemonchiffon" stroke="goldenrod" stroke-width="4"/>
  <path d="M204 249 Q177 244 171 211 Q197 215 204 235 Q210 212 235 215 Q229 241 204 249" fill="seagreen"/>`;

const butterfly=`
  <g transform="translate(239 170) rotate(24)">
    <g class="wg-landing">
      <g class="wg-wings">
        <path id="wg-wing" d="M0 0 C-11 -53 -58 -54 -45 -19 Q-42 -9 -28 -3 C-58 17 -17 44 0 8Z"
          fill="turquoise" stroke="midnightblue" stroke-width="5"/>
        <use href="#wg-wing" transform="scale(-1 1)"/>
        <g fill="royalblue"><circle cx="-28" cy="-20" r="10"/><circle cx="28" cy="-20" r="10"/></g>
        <g fill="gold"><circle cx="-20" cy="9" r="7"/><circle cx="20" cy="9" r="7"/></g>
      </g>
      <ellipse rx="6" ry="20" fill="midnightblue"/>
      <path d="M0 -14 q-1 -13 -10 -15 M0 -14 q1 -13 10 -15" fill="none" stroke="midnightblue" stroke-width="4" stroke-linecap="round"/>
    </g>
  </g>`;

function animate(el,frames,duration,iterations=1){
  if(!el?.animate||!window.matchMedia?.('screen and (prefers-reduced-motion: no-preference)').matches)return;
  el.dataset.motion='';
  el.style.transformBox='fill-box';
  el.style.transformOrigin='center';
  el.animate({transform:frames},{duration,iterations,easing:'ease-in-out'});
}

export function illustrateTale(scene,page,flower){
  const svg=scene.querySelector('svg');
  svg.querySelectorAll('[data-word="mak"],[data-word="roza"]').forEach(el=>el.remove());
  const rose=flower==='roza';
  const description=[
    'Из треснувшего горшочка выглянул зелёный носик.',
    'Капли дождя падают на листочки ростка.',
    'На солнце греется бутон.',
    'В горшочке '+(rose?'роза':'мак')+', на цветке сидит бабочка.'
  ];
  scene.setAttribute('aria-label','Пуша в саду. '+description[page-1]);
  // Keep the entire picture in its final pose for printing and reduced motion.
  let plant=shoot;
  if(page===1)plant='<g transform="translate(74 136) scale(.5 .58)">'+shoot+'</g>';
  if(page===3)plant+=bud;
  if(page===4)plant='<use href="#wg-'+(rose?'rose':'poppy')+'" transform="translate(199 214) scale(1.47 1.28)"/>'+butterfly;
  svg.insertAdjacentHTML('beforeend',pot+plant);
  if(page===2){
    svg.insertAdjacentHTML('beforeend',`
      <g class="wg-drizzle">
        <use href="#wg-drop" x="257" y="130"/><use href="#wg-drop" x="309" y="140"/>
        <use href="#wg-drop" x="243" y="168"/><use href="#wg-drop" x="279" y="188"/>
        <use href="#wg-drop" x="212" y="203"/>
      </g>`);
    animate(svg.querySelector('.wg-drizzle'),['translate(10px,-10px)','translate(-21px,33px)'],740,4);
  }
  if(page===3){
    const sun=svg.querySelector('.wg-day');
    sun.insertAdjacentHTML('beforeend',`
      <path d="M651 10v17 M651 137v17 M579 82h17 M706 82h17 M600 31l12 12 M690 121l12 12 M600 133l12-12 M690 43l12-12"
        fill="none" stroke="gold" stroke-width="8" stroke-linecap="round"/>`);
    animate(sun,['none','scale(1.12)','none'],1500,2);
  }
  if(page===4){
    animate(svg.querySelector('.wg-landing'),['translate(99px,-182px)','translate(50px,-56px)','translate(14px,-40px)','none'],1900);
    animate(svg.querySelector('.wg-wings'),['none','scaleX(.4)','none'],400,6);
  }
  return scene;
}
