import {currentProfile,profile} from '/kot/src/book.js';
import {readMemoryPages} from './memory-pages.js';
import {bookPages,pictures,paintPage,paperPalette,pageWidth,pageHeight} from './memory-paper.js';
import {makeBookPdf} from './memory-pdf.js';

const $=q=>document.querySelector(q);
const canvas=$('#book-page'),prev=$('#book-prev'),next=$('#book-next');
const form=$('.keepsake__editor'),nameInput=$('#book-name'),status=$('#book-status');
const data=readMemoryPages(),images=new Map(),drawingInputs=[];
const colors=paperPalette(getComputedStyle(canvas));
let pages=[],index=0,busy=false;

function sameFamily(){
  if(data&&currentProfile()===profile)return true;
  form.reset();
  $('.keepsake__desk').hidden=true;
  location.reload();
  return false;
}
function preload(key,img){
  return img.decode().then(()=>{
    images.set(key,img);
    return true;
  }).catch(()=>false);
}
function show(to,turn=false){
  if(!sameFamily())return;
  index=to;
  const page=pages[index];
  paintPage(canvas,page,index+1,images,colors);
  canvas.setAttribute('aria-label',[page.title,...page.items].join('. '));
  const story=$('.keepsake__story');
  story.hidden=!['hello','home','stories'].includes(page.type);
  story.querySelector('p').textContent=story.hidden?'':page.items.join('\n');
  $('#book-number').textContent=(index+1)+' из '+pages.length;
  prev.disabled=index===0;
  next.disabled=index===pages.length-1;
  if(turn&&canvas.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    canvas.animate([{transform:'perspective(800px) rotateY(-7deg)',opacity:.78},{transform:'none',opacity:1}],{duration:240});
  }
}
function compose(picture){
  const chosen=drawingInputs.filter(({input})=>input.checked).map(({drawing})=>drawing);
  pages=bookPages(data,nameInput.value,form.elements.color.value,chosen);
  const target=pages.findIndex(p=>p.image===picture?.image&&p.type==='art');
  show(target<0?0:target,target>=0||index!==0);
}
async function artChoices(){
  const strip=$('.keepsake__pictures');
  let missing=0;
  for(const drawing of data.drawings){
    const img=new Image();
    img.alt='';img.src=drawing.image;
    if(!await preload(drawing.image,img)){missing++;continue}
    const label=document.createElement('label'),input=document.createElement('input'),check=document.createElement('b');
    input.type='checkbox';input.checked=drawingInputs.length<3;
    input.setAttribute('aria-label',drawing.title);
    check.textContent='✓';check.setAttribute('aria-hidden','true');
    label.append(input,img,check);
    strip.append(label);
    drawingInputs.push({input,drawing});
    input.onchange=()=>{
      if(drawingInputs.filter(i=>i.input.checked).length>3){
        input.checked=false;
        status.textContent='Выбраны три рисунка. Сначала снимите одну галочку.';
        return;
      }
      status.textContent='';
      compose(input.checked?drawing:null);
    };
  }
  $('#book-art').hidden=!drawingInputs.length;
  if(missing)status.textContent='Часть рисунков не удалось открыть. Показаны доступные работы.';
}

function download(pdf){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(pdf);
  a.download='bukwosha-kniga.pdf';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

async function printBook(sheets){
  const print=document.createElement('div'),urls=sheets.map(s=>URL.createObjectURL(s));
  print.id='book-sheets';
  const clear=()=>{
    print.remove();
    urls.forEach(url=>URL.revokeObjectURL(url));
  };
  try{
    await Promise.all(urls.map(url=>{
      const img=new Image();img.src=url;img.alt='';print.append(img);
      return img.decode();
    }));
    if(!sameFamily()){clear();return}
    document.body.append(print);
    window.addEventListener('afterprint',clear,{once:true});
    window.print();
  }catch(error){clear();throw error}
}
async function exportBook(print){
  if(busy||!sameFamily())return;
  busy=true;
  const paper=document.createElement('canvas'),sheets=[];
  paper.width=pageWidth*2;paper.height=pageHeight*2;
  const controls=Array.from(form.elements);
  controls.forEach(el=>el.disabled=true);
  try{
    // Only one high-resolution canvas, even when the book has many pages.
    for(const [i,page] of pages.entries()){
      status.textContent='Готовим страницу '+(i+1)+' из '+pages.length+'…';
      paintPage(paper,page,i+1,images,colors);
      const jpeg=await new Promise(resolve=>paper.toBlob(resolve,'image/jpeg',.93));
      if(!jpeg||jpeg.type!=='image/jpeg')throw new Error('JPEG');
      sheets.push(jpeg);
    }
    if(!sameFamily())return;
    if(print)await printBook(sheets);
    else download(makeBookPdf(sheets,paper.width,paper.height));
    status.textContent=print?'':'PDF готов. Если файл открылся в новой вкладке, сохраните его оттуда.';
  }catch{
    status.textContent=print?'Печать недоступна. Скачайте PDF и распечатайте его из файла.':'Не удалось собрать PDF. Попробуйте ещё раз или выберите «Распечатать».';
  }finally{
    paper.width=paper.height=1;
    controls.forEach(el=>el.disabled=false);
    busy=false;
  }
}
async function start(){
  if(!sameFamily())return;
  form.reset();
  window.addEventListener('storage',sameFamily);
  window.addEventListener('pageshow',event=>{
    if(event.persisted&&sameFamily())location.reload();
  });
  const artwork=Object.entries(pictures).map(([key,src])=>{
    const img=new Image();img.src=src;return preload(key,img);
  });
  await Promise.all([...artwork,artChoices(),...[700,900].map(weight=>document.fonts.load(weight+' 40px Nunito','Буквоша').catch(()=>{}))]);
  if(!sameFamily())return;
  const facts=[[data.letters.length,'буква','буквы','букв'],[data.words.length,'слово','слова','слов'],
    [data.flowers.length,'цветок','цветка','цветов'],[Math.min(5,data.stories.length),'сказка','сказки','сказок']];
  const plurals=new Intl.PluralRules('ru');
  const summary=facts.filter(([n])=>n).map(([n,one,few,many])=>n+' '+({one,few,many}[plurals.select(n)]||many)).join(', ');
  $('#book-summary').textContent=summary?'На страницах книги '+summary+'.':
    drawingInputs.length?'Выберите рисунки, которые украсят сказку о звезде.':'Прочитайте сказку о пропавшей звезде. После игр здесь появятся свои слова и рисунки.';
  prev.onclick=()=>show(index-1,true);
  next.onclick=()=>show(index+1,true);
  form.onsubmit=e=>e.preventDefault();
  nameInput.oninput=()=>compose();
  $('#book-colors').onchange=()=>compose();
  $('#book-pdf').onclick=()=>exportBook(false);
  $('#book-print').onclick=()=>exportBook(true);
  form.hidden=false;$('.keepsake__reader').hidden=false;
  compose(location.hash==='#risunok'?drawingInputs[0]?.drawing:null);
}
start().catch(()=>{status.textContent='Не удалось открыть книгу. Обновите страницу или попробуйте другой браузер.'});
