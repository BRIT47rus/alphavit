import {read,write,currentProfile,profile} from '/kot/src/book.js';

const moving=el=>!!el.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const svgTag=name=>document.createElementNS('http://www.w3.org/2000/svg',name);

// Use the garden's own flower drawing, in its original 800 × 440 coordinates.
// The destination is the downstairs window of the little house.
export function toWindow(scene,id,arriving){
  if(id!=='mak'&&id!=='roza')return;
  const svg=scene.querySelector('svg');
  const plant=svgTag('g'),flower=svgTag('g');
  plant.setAttribute('transform','translate(683 245)');
  plant.setAttribute('class','wg-keepsake');
  flower.innerHTML='<g transform="scale(.54)"><use href="#wg-'+(id==='mak'?'poppy':'rose')+'"/></g>'+
    '<path d="M-17 30H17L13 48H-13Z" stroke="sienna" stroke-width="2" fill="coral"/>'+
    '<rect x="-20" y="27" width="40" height="8" rx="4" fill="lightsalmon" stroke="sienna" stroke-width="2"/>';
  plant.append(flower);svg.append(plant);
  if(!arriving||!moving(flower))return;
  const [dx,dy]=id==='mak'?[-528,67]:[-207,103];
  flower.animate([
    {transform:'translate('+dx+'px,'+dy+'px) scale(.3)',opacity:0},
    {transform:'translate('+dx+'px,'+(dy-40)+'px) rotate(-13deg) scale(1.7)',opacity:1,offset:.21},
    {transform:'translate('+dx*.58+'px,-121px) rotate(8deg) scale(2)',offset:.52},
    {transform:'translate('+dx*.15+'px,-69px) rotate(18deg) scale(1.35)',offset:.78},
    {transform:'translate(0,0) scale(1)'}
  ],{delay:360,duration:1520,easing:'ease-in-out',fill:'backwards'});
}

// An open page closes into a book and settles on the shelf link. The actual
// save precedes this purely decorative step, even if the child leaves early.
export function toShelf(source,target){
  if(!target||!source||currentProfile()!==profile)return;
  if(Object.keys(read('shelf')).length){
    const d=new Date();
    write('petShelfDay',new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10));
  }
  if(target.querySelector('.shelf-arrival'))return;
  const book=svgTag('svg');
  book.classList.add('shelf-arrival');
  book.setAttribute('aria-hidden','true');
  book.setAttribute('viewBox','0 0 64 58');
  book.setAttribute('width','36');book.setAttribute('height','33');
  book.innerHTML=`
    <g fill="none" stroke="midnightblue" stroke-linejoin="round" stroke-width="2.4">
      <path d="M7 50H57" stroke="saddlebrown" stroke-width="6" stroke-linecap="round"/>
      <rect x="17" y="7" width="33" height="40" rx="5" fill="teal"/>
      <rect x="17" y="40" width="33" height="7" rx="3" fill="cornsilk"/>
      <path d="M23 8V39" stroke="turquoise"/>
      <path d="M36 14L39 21L46 22L41 27L42 34L36 31L30 34L31 27L26 22L33 21Z" stroke="goldenrod" fill="gold"/>
      <path class="shelf-page" d="M19 11Q9 5 1 11V43Q10 38 19 43Z" fill="ivory"/>
    </g>`;
  target.prepend(book);
  const page=book.querySelector('.shelf-page');
  page.style.transformOrigin='19px 24px';
  page.style.transform='scaleX(0)';
  if(!moving(book)||!page.animate)return;
  const a=source.getBoundingClientRect(),b=book.getBoundingClientRect();
  if(!b.width)return;
  const dx=Math.max(-155,Math.min(155,a.left+a.width/2-b.left-b.width/2));
  const dy=Math.max(-175,Math.min(-58,a.top+a.height/2-b.top));
  page.animate([{transform:'scaleX(1)'},{transform:'scaleX(1)',offset:.34},{transform:'scaleX(0)'}],{duration:900});
  book.animate([
    {transform:'translate('+dx+'px,'+dy+'px) rotate(-7deg) scale(1.3)',opacity:0},
    {transform:'translate('+dx*.7+'px,'+(dy-22)+'px) rotate(-12deg) scale(2.1)',opacity:1,offset:.28},
    {transform:'translate('+dx*.22+'px,'+(dy*.74)+'px) rotate(10deg) scale(1.84)',offset:.63},
    {transform:'translateY(2px) scale(.96)',offset:.93},
    {transform:'none'}
  ],{duration:1280,easing:'ease-in-out'});
}
