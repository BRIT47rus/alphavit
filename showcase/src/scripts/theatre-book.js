import { actors,locations,maxPages,titles,bookAccess,firstBook,editBook,validBook,copyBook,sentence,cover,newStory } from './theatre-book-model.js';
import { paintStory,bookInk,storyOutput } from './theatre-book-pdf.js';
import { scenery } from './theatre-scenery.js';
import { puppet } from './theatre-cast.js';
import { openAlbum } from './theatre-album.js';

function startFirstBook(root) {
  const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
  const ink=bookInk(root), undo=[];
  const dialog=$('[data-book-reader]'), note=$('[data-book-note]'), link=$('[data-book-link]');
  const choices=$('[data-book-sentence]');
  const ideas=$('.fb-ideas');
  let access=bookAccess(), modified=false;
  let state={book:firstBook(location.search,access),index:0};
  let reading=0, busy=false, file=null;
  function clearLink() {
    if(file)URL.revokeObjectURL(file);
    file=null;link.hidden=true;link.removeAttribute('href');
  }
  function showPicture(selector,page,turn) {
    const canvas=$(selector);
    paintStory(canvas.getContext('2d'),page,ink);
    canvas.setAttribute('aria-label',locations[page.scene]+'. '+page.actors.map(x=>actors[x]).join(' и '));
    if(turn && canvas.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      canvas.animate([{transform:'perspective(850px) rotateY(-5deg)',opacity:.78},{transform:'none',opacity:1}],{duration:220});
    }
  }
  function paintScenes(page) {
    const places=$('[data-book-scenes]');
    const ids=access.scenes.includes(page.scene)?access.scenes:[...access.scenes,page.scene];
    if(places.dataset.list!==ids.join(',')){
      places.dataset.list=ids.join(',');
      const picture=document.createElement('canvas');
      picture.width=192;picture.height=120;
      const ctx=picture.getContext('2d');
      ctx.scale(.2,.2);
      places.replaceChildren(...ids.map(id=>{
        const button=document.createElement('button'), thumb=picture.cloneNode();
        button.type='button';
        button.dataset.location=id;
        button.disabled=!access.scenes.includes(id);
        scenery(ctx,id,0);
        thumb.getContext('2d').drawImage(picture,0,0);
        thumb.setAttribute('aria-hidden','true');
        button.append(thumb,document.createTextNode(locations[id]));
        button.onclick=()=>edit('scene',id);
        return button;
      }));
      picture.width=picture.height=1;
    }
    for(const button of places.children)button.setAttribute('aria-pressed',String(button.dataset.location===page.scene));
  }
  function showIdeas() {
    if(!ideas.open)return;
    const active=state.book.pages[state.index];
    const preview=document.createElement('canvas');
    preview.width=320;preview.height=200;
    const ctx=preview.getContext('2d');
    ctx.scale(1/3,1/3);
    $('[data-book-ideas]').replaceChildren(...titles.map((title,i)=>{
      const story=newStory(active,i,access);
      paintStory(ctx,story.pages[0],ink);
      const button=document.createElement('button'), thumb=preview.cloneNode();
      thumb.setAttribute('aria-hidden','true');
      thumb.getContext('2d').drawImage(preview,0,0);
      button.type='button';
      button.dataset.topic=String(i);
      button.append(thumb,document.createTextNode(title));
      button.onclick=()=>{
        update({book:story,index:0});
        ideas.open=false;
        $('[data-book-read]').focus({preventScroll:true});
        $('.fb-head').scrollIntoView?.({block:'start'});
      };
      return button;
    }));
    preview.width=preview.height=1;
  }
  ideas.ontoggle=showIdeas;
  function refresh(turn=false) {
    const {book,index}=state, p=book.pages[index], end=index===book.pages.length-1;
    showPicture('[data-book-picture]',p,turn);
    $('[data-book-caption]').textContent=sentence(p);
    $('[data-book-page]').textContent=(index+1)+' из '+book.pages.length;
    $('[data-add-page]').disabled=book.pages.length>=maxPages;
    $('[data-delete-page]').disabled=book.pages.length===1;
    $('[data-back-edit]').disabled=!undo.length;
    for(const b of all('[data-turn],[data-slide]'))b.disabled=(b.dataset.turn||b.dataset.slide)==='1'?end:index===0;
    paintScenes(p);
    all('[data-book-role]').forEach((b,i)=>{
      const actor=p.actors[i], next=editBook(state,'actor',i,access);
      const canvas=b.querySelector('canvas'), ctx=canvas.getContext('2d');
      ctx.save();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.translate(63,63);ctx.scale(.56,.56);
      puppet(ctx,actor,0,0,i?-1:1);
      ctx.restore();
      b.querySelector('span').textContent=actors[actor];
      b.disabled=next===state;
      const after=next===state?'':'. Заменить на персонажа «'+actors[next.book.pages[index].actors[i]]+'»';
      b.setAttribute('aria-label',(i?'Справа':'Слева')+' — '+actors[actor]+after);
    });
    [...choices.options].forEach((o,i)=>{o.textContent=sentence({...p,phrase:i});});
    choices.value=String(p.phrase);
    showIdeas();
  }
  function update(next,remember=true) {
    if(next===state)return;
    if(remember) {
      undo.push(state);
      if(undo.length>24)undo.shift();
    }
    modified=true;
    clearLink();
    note.textContent='';
    state=next;
    refresh();
  }
  function edit(action,arg) {
    update(editBook(state,action,arg,access));
  }
  for(const [i,name] of titles.entries()) {
    const group=document.createElement('optgroup');
    group.label=name;
    for(let n=i*3;n<i*3+3;n++)group.append(new Option('',String(n)));
    choices.append(group);
  }
  choices.onchange=()=>edit('phrase',+choices.value);
  for(const button of all('[data-saying]')){
    button.onclick=()=>edit('phrase',(state.book.pages[state.index].phrase+Number(button.dataset.saying)+12)%12);
  }
  for(const button of all('[data-turn]')){
    button.onclick=()=>{
      state={...state,index:state.index+Number(button.dataset.turn)};
      refresh(true);
    };
  }
  for(const button of all('[data-slide]'))button.onclick=()=>edit('move',Number(button.dataset.slide));
  for(const button of all('[data-book-role]'))button.onclick=()=>edit('actor',Number(button.dataset.bookRole));
  $('[data-add-page]').onclick=()=>edit('add');
  $('[data-delete-page]').onclick=()=>edit('remove');
  $('[data-back-edit]').onclick=()=>{if(undo.length)update(undo.pop(),false);};

  function read(to,turn=true) {
    const {book}=state;
    reading=Math.max(0,Math.min(to,book.pages.length));
    const page=book.pages[Math.max(0,reading-1)];
    const heading=cover(book);
    $('[data-reader-number]').textContent=reading?reading+' из '+book.pages.length:'Обложка';
    $('[data-reader-title]').textContent=heading.title;
    $('[data-reader-title]').hidden=reading!==0;
    $('[data-reader-caption]').textContent=reading?sentence(page):heading.duo;
    $('[data-read-prev]').disabled=reading===0;
    $('[data-read-next] span').textContent=!reading?'Открыть':reading===book.pages.length?'Сначала':'Дальше';
    showPicture('[data-reader-picture]',page,turn);
  }
  $('[data-book-read]').onclick=()=>{
    read(0,false);
    dialog.showModal();
  };
  $('[data-read-close]').onclick=()=>dialog.close();
  $('[data-read-prev]').onclick=()=>read(reading-1);
  $('[data-read-next]').onclick=()=>read(reading===state.book.pages.length?0:reading+1);
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft') {
      e.preventDefault();
      read(reading+(e.key==='ArrowLeft'?-1:1));
    }
  });
  const album=openAlbum($('[data-book-album]'),'books',{
    onOpen(book) {
      if(!validBook(book)){note.textContent='Не удалось открыть эту книгу.';return;}
      update({book:copyBook(book),index:0});
      $('.fb-head').scrollIntoView?.({block:'start'});
    },
    onAccess(options) {
      access=bookAccess(options);
      if(!modified) {
        const book=firstBook(location.search,access);
        if(JSON.stringify(book)!==JSON.stringify(state.book))clearLink();
        state={index:state.index,book};
      }
      refresh();
    }
  });
  $('[data-book-save]').onclick=()=>{
    if(album.save(copyBook(state.book)))note.textContent='Книга сохранена. Найдите её в альбоме ниже.';
    else note.textContent='Проверьте подсказку в альбоме ниже.';
  };
  async function output(print) {
    if(busy)return;
    busy=true;
    clearLink();
    const snapshot=state.book;
    const controls=$('[data-book-ready]'),actions=$('[data-book-actions]');
    controls.inert=true;
    for(const b of actions.querySelectorAll('button'))b.disabled=true;
    try {
      const pdf=await storyOutput(snapshot,ink,print,(n,total)=>{
        note.textContent='Готовим страницу '+n+' из '+total+'…';
      });
      if(print){note.textContent='';return;}
      if(state.book!==snapshot){
        note.textContent='Книга изменилась. Скачайте обновлённый PDF ещё раз.';
        return;
      }
      file=URL.createObjectURL(pdf);link.href=file;
      link.hidden=false;
      note.textContent='PDF готов. Если загрузка не началась, нажмите ссылку.';
      link.click();
      album.event('book');
    }catch{
      note.textContent=print?'Печать недоступна. Скачайте PDF и распечатайте его из файла.':'Не удалось собрать PDF. Попробуйте ещё раз или нажмите «Печать».';
    }finally{
      busy=false;controls.inert=false;
      for(const b of actions.querySelectorAll('button'))b.disabled=false;
    }
  }
  $('[data-book-print]').onclick=()=>output(true);
  $('[data-book-pdf]').onclick=()=>output(false);
  window.addEventListener('pagehide',clearLink);
  refresh();
  $('[data-book-start]').hidden=true;
  $('[data-book-ready]').hidden=false;
  $('[data-book-actions]').hidden=false;
  ideas.hidden=false;
  $('[data-book-read]').disabled=false;
}

const firstBookRoot=document.querySelector('[data-first-book]');
if(firstBookRoot)startFirstBook(firstBookRoot);
