// A drawing is an array of coloured strokes, never a bitmap, URL or pointer trace with timestamps.
const ink='rgb(32 54 87)', paper='rgb(255 255 255)';
const palette=[
  [ink,'Синий'],['rgb(229 62 100)','Малиновый'],['rgb(255 167 26)','Оранжевый'],
  ['rgb(18 155 116)','Зелёный'],['rgb(41 144 241)','Голубой'],['rgb(134 77 219)','Фиолетовый']
];
const sizes=[6,14,27], moves=['walk','jump','dance'];
const maxLines=64, maxPoints=1024, perLine=128;
const count=lines=>lines.reduce((n,line)=>n+line.length/2-1,0);
const between=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit;
const list=(a,min,max)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&Object.keys(a).length===a.length;

export function validDrawing(d) {
  if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).length!==4||
    !['eyes','paws','lines','move'].every(k=>Object.hasOwn(d,k))||
    typeof d.eyes!=='boolean'||typeof d.paws!=='boolean'||!moves.includes(d.move)||!list(d.lines,1,maxLines))return false;
  let points=0;
  for(const l of d.lines){
    if(!list(l,4,2+2*perLine)||l.length%2!==0||!between(l[0],palette.length)||!between(l[1],sizes.length))return false;
    points+=l.length/2-1;
    if(points>maxPoints)return false;
    for(let i=2;i<l.length;i++)if(!between(l[i],256))return false;
  }
  return true;
}

const example={
  lines:[
    [2,1,128,26,137,28,165,83,225,91,231,103,187,148,195,210,187,216,128,189,69,216,61,210,69,148,25,103,31,91,91,83,119,28,128,26],
    [1,1,77,164,85,162],[1,1,171,162,179,164],[4,0,119,70,128,52,137,70]
  ],
  eyes:true,paws:true,move:'walk'
};

function oval(c,x,y,rx,ry,fill,edge,width=2){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke();}
}
function strokes(c,lines,trim=0){
  c.lineCap=c.lineJoin='round';
  for(const l of lines){
    const color=trim?paper:palette[l[0]][0], width=sizes[l[1]]+trim;
    if(l.length===4){oval(c,l[2],l[3],width/2,width/2,color);continue;}
    c.beginPath();c.moveTo(l[2],l[3]);
    for(let i=4;i<l.length-2;i+=2){
      c.quadraticCurveTo(l[i],l[i+1],(l[i]+l[i+2])/2,(l[i+1]+l[i+3])/2);
    }
    c.lineTo(l.at(-2),l.at(-1));
    // Closed drawings are paper cut-outs in the movie. Keep the legs behind the paper.
    if(trim&&l.length>=10&&Math.hypot(l.at(-2)-l[2],l.at(-1)-l[3])<=sizes[l[1]]+5){
      c.fillStyle='rgb(255 246 208)';c.fill();
    }
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
}
function paw(c,side,top,lift,swing){
  const x=side*20+swing*13, y=86-lift;
  c.beginPath();c.moveTo(side*13,top);
  c.quadraticCurveTo(side*19+swing*15,top+(y-top)*.68,x,y);
  c.lineWidth=13;c.strokeStyle=paper;c.stroke();
  c.lineWidth=7;c.strokeStyle=ink;c.stroke();
  oval(c,x+3,y,15,9,paper,paper,8);oval(c,x+3,y,15,9,'rgb(255 193 65)',ink,3);
  oval(c,x+8,y-3,4,1.8,paper);
}
function face(c,t){
  const open=Math.min(1,Math.abs(Math.cos(t*Math.PI/3))*12);
  for(const x of [-18,18]){
    oval(c,x,0,14,4+12*open,paper,paper,4);
    oval(c,x,0,12,2+12*open,paper,ink,2.4);
    if(open>.24){
      oval(c,x+2,1,8,11*open,ink);
      oval(c,x-1,-3*open,3.8,3.8*open,paper);
    }
  }
  c.beginPath();c.moveTo(-8,18);c.quadraticCurveTo(0,29,8,18);
  c.lineWidth=8;c.strokeStyle=paper;c.stroke();c.lineWidth=3.8;c.strokeStyle=ink;c.stroke();
}

// The same pose is used for preview, stage, downloads and the television. Keep time deterministic.
export function drawActor(ctx,d,t,motion=0,facing=1){
  if(!validDrawing(d))return;
  let x0=255,y0=255,x1=0,y1=0;
  for(const l of d.lines){
    const r=sizes[l[1]]/2;
    for(let i=2;i<l.length;i+=2){
      x0=Math.min(x0,l[i]-r);x1=Math.max(x1,l[i]+r);
      y0=Math.min(y0,l[i+1]-r);y1=Math.max(y1,l[i+1]+r);
    }
  }
  const scale=148/Math.max(32,x1-x0,y1-y0);
  const height=(y1-y0)*scale, center=d.paws?-8:0;
  const phase=t*Math.PI*2, stride=Math.sin(phase), weight=Math.min(1,Math.max(0,motion));
  const sway=d.move==='dance'?Math.sin(phase*.5):0;
  const offset=(t+.06)%1, leap=d.move==='jump'?Math.max(0,4*(offset-.14)*(.86-offset)/.52):0;
  const step=d.move==='walk'?stride*weight:sway;
  const lift=leap*25+Math.abs(step)*4;
  ctx.save();
  ctx.scale(facing<0?-1:1,1);ctx.lineCap='round';
  if(d.paws)for(const side of [-1,1]){
    paw(ctx,side,center+Math.min(height*.26,25)-lift,leap*29+Math.max(0,-side*step)*13,side*step);
  }
  ctx.translate(sway*7,center-lift+Math.sin(phase*.5)*1.5);
  ctx.rotate(.055*step+.12*sway);
  ctx.save();
  ctx.scale(scale,scale);ctx.translate(-(x0+x1)/2,-(y0+y1)/2);
  strokes(ctx,d.lines,Math.min(18,9/scale));strokes(ctx,d.lines);
  ctx.restore();
  if(d.eyes)face(ctx,t);
  ctx.restore();
}

function preview(c,d,t){
  c.clearRect(0,0,720,444);
  const x=d.move==='walk'?360+92*Math.sin(t*Math.PI/3):360;
  oval(c,x,380,116,14,'rgba(32,61,96,.14)');
  c.save();c.translate(x,222);c.scale(1.63,1.63);
  drawActor(c,d,t,1,1);c.restore();
}

// Stroke samples are measured on the square paper, independently of device pixels and pen pressure.
function append(line,x,y,limit){
  if(line.length>2&&Math.hypot(line.at(-2)-x,line.at(-1)-y)<2)return;
  if(line.length>=limit*2+2){
    if(limit===1){line[2]=x;line[3]=y;return;}
    // Keep both ends. Discard the point with the smallest contribution to the path.
    let best=4, score=Infinity;
    for(let i=4;i<line.length-2;i+=2){
      const cross=Math.abs((line[i]-line[i-2])*(line[i+3]-line[i-1])-(line[i+1]-line[i-1])*(line[i+2]-line[i-2]));
      if(cross<score){score=cross;best=i;}
    }
    line.splice(best,2);
  }
  line.push(x,y);
}

const icons={
  close:'M6 6 18 18M6 18 18 6',
  undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  clear:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  star:'m12 2 3.2 6.2 6.8 1-5 5 .9 7-5.9-3.1-6 3.1 1-7-5-5 6.8-1Z',
  eyes:'M2 12a5 7 0 1 0 10 0 5 7 0 1 0-10 0m10 0a5 7 0 1 0 10 0 5 7 0 1 0-10 0m-4-1v2m10-2v2',
  paws:'M6 5v8a4 4 0 1 0 4 4c0-3-2-4-4-4Zm10 0v8a4 4 0 1 0 4 4c0-3-2-4-4-4Z',
  walk:'M13 5a2 2 0 1 0 0-4 2 2 0 1 0 0 4M5 12l5-4 4 1 4 5h3M12 9l-2 6 5 2 1 5M10 15l-6 6',
  jump:'M12 18V3m-6 6 6-6 6 6M4 21q8 2 16 0M3 12v4m18-4v4',
  dance:'M8 16V6l12-3v11M8 10l12-3M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m12-3a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  left:'M20 12H4m7-7-7 7 7 7',
  right:'M4 12h16m-7-7 7 7-7 7',
  check:'m4 12 5 5L20 6',
  play:'M6 3v18l15-9Z',
  pause:'M8 5v14m8-14v14'
};
function icon(name){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>';
}
function toolbar(){
  const colorButtons=palette.map(([value,name],i)=>
    '<button data-paint="'+i+'" style="--td-swatch:'+value+'" title="'+name+'" aria-label="'+name+'"><span></span></button>').join('');
  const brushes=['Тонкая','Средняя','Толстая'].map((name,i)=>
    '<button data-brush="'+i+'" title="'+name+' кисть" aria-label="'+name+' кисть"><span style="width:'+sizes[i]+'px"></span></button>').join('');
  return `
    <div class="td-top">
      <h2 id="td-name">Оживи рисунок</h2>
      <button data-td-close aria-label="Закрыть без изменений" autofocus>${icon('close')}</button>
    </div>
    <div class="td-grid">
      <section class="td-editor" aria-label="Нарисуй героя">
        <div class="td-paper">
          <canvas data-td-paper width="640" height="640" tabindex="0" role="application" aria-label="Лист для рисования. Рисуй пальцем или мышью. Стрелки двигают кисть, пробел начинает или заканчивает линию."></canvas>
        </div>
        <div class="td-tools">
          <div class="td-row td-colors" role="group" aria-label="Цвет кисти">${colorButtons}</div>
          <div class="td-row td-brushes" role="group" aria-label="Толщина и правки">
            ${brushes}
            <button data-td-undo aria-label="Отменить последнее действие" title="Отменить">${icon('undo')}</button>
            <button data-td-clear aria-label="Очистить лист" title="Очистить">${icon('clear')}</button>
          </div>
          <div class="td-row">
            <button data-td-sample>${icon('star')} Звёздочка</button>
            <button data-td-next>Оживить ${icon('right')}</button>
          </div>
        </div>
      </section>
      <section class="td-actor" aria-label="Как оживить героя">
        <div class="td-sky">
          <canvas data-td-preview width="720" height="444" role="img" aria-label="Пример движений актёра"></canvas>
          <button data-td-play></button>
        </div>
        <div class="td-options">
          <div class="td-row td-parts" role="group" aria-label="Добавить герою">
            <button data-part="eyes">${icon('eyes')} Глазки</button>
            <button data-part="paws">${icon('paws')} Лапки</button>
          </div>
          <div class="td-row td-moves" role="group" aria-label="Движение">
            <button data-move="walk">${icon('walk')} Шаг</button>
            <button data-move="jump">${icon('jump')} Прыжок</button>
            <button data-move="dance">${icon('dance')} Танец</button>
          </div>
          <div class="td-row td-slots" role="group" aria-label="Место на сцене">
            <button data-slot="0">${icon('left')} Слева</button>
            <button data-slot="1">Справа ${icon('right')}</button>
          </div>
          <div class="td-row">
            <button data-td-back aria-label="Вернуться к рисунку">${icon('left')}</button>
            <button data-td-apply>${icon('check')} На сцену</button>
          </div>
        </div>
      </section>
    </div>
    <div class="td-foot">
      <p role="status"></p>
      <button data-td-remove>Снять со сцены</button>
    </div>`;
}

export function openDrawing({initial=null,slot=0,onApply}){
  if(document.querySelector('.td-workshop[open]'))return;
  const existing=validDrawing(initial), dialog=document.createElement('dialog');
  dialog.className='td-workshop ym-hide-content';
  dialog.setAttribute('aria-labelledby','td-name');
  dialog.innerHTML=toolbar();
  const $=selector=>dialog.querySelector(selector);
  const all=selector=>Array.from(dialog.querySelectorAll(selector));
  const sheet=$('[data-td-paper]'), c=sheet.getContext('2d');
  const scene=$('[data-td-preview]').getContext('2d');
  const start=$('[data-td-play]'), undo=$('[data-td-undo]'), note=$('[role=status]');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const history=[];
  let d=existing?{...initial}:{...example,lines:[]}, side=slot, color=5, width=1;
  let playing=!reduced.matches, raf=0, time=0, last;
  let pen, cursor;
  function paint(){
    c.setTransform(2.5,0,0,2.5,0,0);c.clearRect(0,0,256,256);
    if(!d.lines.length&&!pen){
      c.save();c.globalAlpha=.22;c.setLineDash([6,9]);strokes(c,example.lines);c.restore();
    }
    strokes(c,d.lines);
    if(pen)strokes(c,[pen.line]);
    if(cursor){
      oval(c,...cursor,10,10,'transparent',paper,5);oval(c,...cursor,10,10,'transparent',ink,2);
    }
  }
  function show(){
    const model=d.lines.length?d:{...d,lines:example.lines};
    preview(scene,model,time);
  }
  function tick(now){
    if(!dialog.open||!playing||document.hidden)return;
    if(last===undefined||now-last>=32){
      if(last!==undefined)time+=Math.min(.1,(now-last)/1000);
      last=now;
      if(scene.canvas.clientWidth)show();
    }
    raf=requestAnimationFrame(tick);
  }
  function playback(){
    cancelAnimationFrame(raf);last=undefined;
    start.setAttribute('aria-label',playing?'Приостановить пример':'Посмотреть движение');
    start.innerHTML=icon(playing?'pause':'play');
    if(playing&&!document.hidden)raf=requestAnimationFrame(tick);
  }
  function state(){
    for(const [key,value] of Object.entries({paint:color,brush:width,slot:side,move:d.move})){
      for(const b of all('[data-'+key+']'))b.setAttribute('aria-pressed',String(b.dataset[key]===String(value)));
    }
    for(const b of all('[data-part]'))b.setAttribute('aria-pressed',String(d[b.dataset.part]));
    undo.disabled=!history.length;
    $('[data-td-clear]').disabled=!d.lines.length;
    $('[data-td-apply]').disabled=$('[data-td-next]').disabled=!d.lines.length;
    note.textContent=!d.lines.length?'Нарисуй героя или выбери звёздочку.':
      d.lines.length===maxLines||count(d.lines)===maxPoints?'Лист заполнен. Отмени линию или оживи героя.':'Рисунок останется на этом устройстве.';
    paint();show();
  }
  function remember(lines){
    history.push(d.lines);if(history.length>maxLines)history.shift();
    d={...d,lines};state();
  }
  function point(e){
    const r=sheet.getBoundingClientRect();
    const axis=n=>Math.min(255,Math.max(0,Math.round(n*256)));
    return [axis((e.clientX-r.left)/r.width),axis((e.clientY-r.top)/r.height)];
  }
  function begin(id,pos){
    const limit=Math.min(perLine,maxPoints-count(d.lines));
    if(pen||limit<1||d.lines.length>=maxLines)return;
    pen={id,line:[color,width,...pos],limit};paint();
  }
  function finish(id){
    if(!pen||pen.id!==id)return;
    const line=pen.line;pen=null;
    remember([...d.lines,line]);
  }
  sheet.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();cursor=null;finish('keyboard');
    begin(e.pointerId,point(e));
    if(pen?.id===e.pointerId)sheet.setPointerCapture(e.pointerId);
  };
  sheet.onpointermove=e=>{
    if(pen?.id!==e.pointerId)return;
    append(pen.line,...point(e),pen.limit);paint();
  };
  sheet.onpointerup=e=>{
    if(pen?.id!==e.pointerId)return;
    append(pen.line,...point(e),pen.limit);finish(e.pointerId);
  };
  sheet.onpointercancel=sheet.onlostpointercapture=e=>finish(e.pointerId);
  sheet.onkeydown=e=>{
    const dir={ArrowUp:[0,-8],ArrowDown:[0,8],ArrowLeft:[-8,0],ArrowRight:[8,0]};
    if(pen&&pen.id!=='keyboard')return;
    if(!Object.hasOwn(dir,e.key)&&e.key!==' '&&e.key!=='Enter')return;
    e.preventDefault();
    cursor??=[128,128];
    if(Object.hasOwn(dir,e.key)){
      cursor=cursor.map((n,i)=>Math.min(255,Math.max(0,n+dir[e.key][i])));
      if(pen)append(pen.line,...cursor,pen.limit);
    }else if(!e.repeat){
      if(pen)finish('keyboard');else begin('keyboard',cursor);
    }
    paint();
  };
  sheet.onblur=()=>{cursor=null;finish('keyboard');paint();};
  function select(key,fn){
    for(const b of all('[data-'+key+']'))b.onclick=()=>{
      if(pen)return;
      fn(b.dataset[key]);state();
    };
  }
  select('paint',i=>{color=+i;});
  select('brush',i=>{width=+i;});
  select('part',k=>{d={...d,[k]:!d[k]};});
  select('slot',i=>{side=+i;});
  select('move',move=>{d={...d,move};time=playing?0:.35;});
  start.onclick=()=>{playing=!playing;playback();};
  undo.onclick=()=>{
    if(!history.length||pen)return;
    d={...d,lines:history.pop()};state();
  };
  $('[data-td-clear]').onclick=()=>{if(!pen)remember([]);};
  $('[data-td-sample]').onclick=()=>{if(!pen)remember(example.lines.map(line=>line.slice()));};
  function step(next){
    if(pen)return;
    dialog.classList.toggle('td-next',next);
    dialog.scrollTop=0;
    (next?start:$('[data-td-next]')).focus({preventScroll:true});
  }
  $('[data-td-next]').onclick=()=>step(true);
  $('[data-td-back]').onclick=()=>step(false);
  $('[data-td-remove]').hidden=!existing;
  function done(value,target){
    if(!dialog.open||pen)return;
    dialog.close();onApply(value,target);
  }
  $('[data-td-remove]').onclick=()=>done(null,slot);
  $('[data-td-apply]').onclick=()=>{if(validDrawing(d))done(d,side);};
  $('[data-td-close]').onclick=()=>dialog.close();
  const setMotion=()=>{playing=!reduced.matches;playback();};
  const hide=()=>dialog.close();
  dialog.onclose=()=>{
    cancelAnimationFrame(raf);
    reduced.removeEventListener('change',setMotion);
    document.removeEventListener('visibilitychange',playback);
    window.removeEventListener('pagehide',hide);
    dialog.remove();
  };
  document.body.append(dialog);dialog.showModal();
  reduced.addEventListener('change',setMotion);
  document.addEventListener('visibilitychange',playback);
  window.addEventListener('pagehide',hide);
  state();playback();
  return dialog;
}
