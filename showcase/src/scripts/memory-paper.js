// Five units per millimetre. Screen and A5 share one layout.
export const pageWidth=740, pageHeight=1050;
export const pictures={
  kitten:'/img/logo-360.webp', pusha:'/img/adventure/photo.webp',
  brush:'/img/mascot/cat-peek-top-brushes-e3.webp', reading:'/img/mascot/cat-peek-top-open-book-10.webp'
};

export function bookPages(data,name,color,art){
  const who=name.trim().replace(/\s+/g,' ');
  const pages=[
    {type:'cover',title:'Моя первая книга с Буквошей',items:who?[who]:[],color},
    {type:'hello',title:'Звезда в траве',items:[
      'У крыльца Пуша нашёл звёздочку.',
      who?'— '+who+', смотри!':'— Смотри, как она блестит!',
    '— Где же её дом?',
      'Пуша раскрыл волшебную книгу.',
    'Внутри сиял золотой след…'
    ]}
  ];
  if(data.letters.length)pages.push({type:'letters',title:'Мои буквы',items:data.letters});
  if(data.flowers.length)pages.push({type:'garden',title:'Мой сад',items:data.flowers});
  for(let i=0;i<data.words.length;i+=10)pages.push({type:'words',title:'Мои слова',items:data.words.slice(i,i+10)});
  if(data.stories.length)pages.push({type:'stories',title:'На моей полке',items:data.stories.slice(0,5)});
  for(const drawing of art)pages.push({type:'art',title:'Мой рисунок',items:[drawing.title],image:drawing.image});
  pages.push({type:'home',title:'Звезда нашла дом',items:[
    'А вот и котёнок!',
    'Буквоша поднял мордочку.',
    'Звёздочка прыгнула ему на лоб.',
    who?'— Спасибо, '+who+'!':'— Спасибо за помощь!',
    'И оба тихонько замурлыкали.'
  ]});
  pages.push({type:'draw',title:'А что было дальше?',items:['Здесь можно нарисовать продолжение.']});
  return pages;
}

export function paperPalette(style){
  const colors={};
  for(const key of ['bg','alt','ink','sky','mint','peach','teal','berry','petal','yellow','leaf','meadow']){
    colors[key]=style.getPropertyValue('--paper-'+key).trim();
  }
  return colors;
}

export function paintPage(canvas,page,number,images,c){
  const ctx=canvas.getContext('2d',{alpha:false});
  const w=pageWidth,h=pageHeight,mid=w/2;
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  ctx.fillStyle=c.bg;
  ctx.fillRect(0,0,w,h);
  function shape(fill,stroke='',line=3){
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
  }
  function box(x,y,a,b,r,fill,stroke){
    ctx.beginPath();ctx.roundRect(x,y,a,b,r);shape(fill,stroke);
  }
  function oval(x,y,a,b,fill,rotation=0){
    ctx.beginPath();ctx.ellipse(x,y,a,b,rotation,0,Math.PI*2);shape(fill);
  }
  function text(value,y,size,max=605,color=c.ink,x=mid,weight=900){
    const font=n=>weight+' '+n+'px Nunito, sans-serif';
    ctx.font=font(size);
    const full=ctx.measureText(value).width;
    if(full>max)ctx.font=font(Math.max(size*.67,size*max/full));
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.fillText(value,x,y,max);
  }
  function star(x,y,r,tilt=0){
    ctx.beginPath();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5-Math.PI/2+tilt,b=i%2?r*.51:r;
      ctx.lineTo(x+b*Math.cos(a),y+b*Math.sin(a));
    }
    ctx.closePath();ctx.lineJoin='round';shape(c.yellow,c.bg,Math.max(2,r*.1));
  }
  function picture(key,x,y,a,b){
    const img=images.get(key);
    if(!img){star(x,y,Math.min(a,b)*.34);return}
    const scale=Math.min(a/img.naturalWidth,b/img.naturalHeight);
    const width=img.naturalWidth*scale,height=img.naturalHeight*scale;
    ctx.drawImage(img,x-width/2,y-height/2,width,height);
  }
  function flower(x,y,rose){
    box(x-6,y,12,226,6,c.teal);
    oval(x-33,y+145,44,19,c.leaf,.68);
    oval(x+32,y+98,46,19,c.teal,-.65);
    const petals=rose?8:5;
    for(let i=0;i<petals;i++){
      const a=i*Math.PI*2/petals;
      oval(x+Math.cos(a)*48,y+Math.sin(a)*48,53,59,rose?c.berry:c.petal,a);
    }
    if(rose){
      oval(x,y,72,72,c.petal);
      oval(x+9,y-7,48,53,c.berry);
      oval(x,y,35,40,c.petal);oval(x+11,y-6,21,24,c.berry);
    }else{
      oval(x,y,35,35,c.ink);oval(x,y,20,20,c.yellow);
    }
  }
  function cloud(x,y,r){
    oval(x,y,r,r*.29,c.bg);oval(x-r*.28,y-r*.22,r*.34,r*.34,c.bg);oval(x+r*.16,y-r*.26,r*.45,r*.45,c.bg);
  }
  const {type,title,items}=page;
  if(type==='cover'){
    const sky=ctx.createLinearGradient(0,0,0,840);
    sky.addColorStop(0,c[page.color]);sky.addColorStop(1,c.alt);
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    cloud(60,369,118);cloud(690,466,130);
    oval(115,1004,750,299,c.meadow,.19);
    oval(652,1050,760,291,c.leaf,-.24);
    oval(354,803,193,25,c.teal);
    text('Моя первая',141,88,594);
    text('книга',243,129,586);
    box(172,321,396,76,38,c.bg);
    text('с Буквошей',363,49,360,c.berry);
    picture('kitten',mid,607,444,444);
    for(const [x,y,r] of [[115,473,34],[594,579,24],[607,337,32],[120,678,18],[555,724,12]])star(x,y,r,.21);
    box(95,853,550,111,52,c.bg);
    text(items[0]||'Книга на память',912,51,491,c.ink);
    ctx.setLineDash([12,10]);box(30,30,680,990,36,'',c.bg);ctx.setLineDash([]);
    return;
  }
  box(29,29,682,992,32,'',c[type==='garden'?'mint':'peach']);
  star(79,78,25,.22);star(660,119,15,-.4);
  text(title,125,59,565);
  if(type==='hello'||type==='home'){
    if(type==='hello'){
      ctx.save();
      ctx.beginPath();ctx.roundRect(122,195,496,397,54);ctx.clip();
      picture('pusha',mid,393,496,397);ctx.restore();
      star(195,528,50,-.22);
    }else{
      oval(mid,388,200,200,c.sky);picture('kitten',mid,384,394,394);
    }
    items.forEach((s,i)=>text(s,662+i*64,34,626,c.ink,mid,700));
  }else if(type==='garden'){
    box(80,233,580,528,88,c.sky);
    cloud(209,338,96);oval(547,332,58,58,c.yellow);
    box(80,651,580,110,52,c.meadow);
    items.forEach((s,i)=>{
      const x=items.length===1?mid:227+i*286;
      flower(x,495,s==='РОЗА');
      text(s,851,58,270,c.teal,x);
    });
  }else if(type==='art'||type==='draw'){
    picture('brush',mid,251,181,137);
    box(75,309,590,554,32,c.bg,c.mint);
    if(type==='art')picture(page.image,mid,585,552,527);
    text(items[0],919,34,612,c.teal);
  }else if(type==='stories'){
    picture('reading',mid,301,238,238);
    items.forEach((s,i)=>{
      const y=471+i*101;
      box(75,y-42,590,84,18,[c.peach,c.mint,c.sky,c.alt,c.yellow][i]);
      text(s,y+3,35,540);
    });
  }else{
    const letters=type==='letters',cols=letters?6:2,rows=Math.ceil(items.length/cols);
    const cell=letters?99:298,dy=letters?106:124;
    items.forEach((s,i)=>{
      const row=Math.floor(i/cols),n=Math.min(cols,items.length-row*cols);
      const x=mid+cell*(i%cols-(n-1)/2),y=563+(row-(rows-1)/2)*dy;
      box(x-cell/2+6,y-44,cell-12,90,20,[c.sky,c.mint,c.peach,c.alt,c.yellow][i%5]);
      text(s,y+4,letters?56:46,cell-38,c.ink,x);
    });
    star(185,205,20);star(536,916,28,.26);
  }
  text(String(number),984,24,90,c.teal);
}
