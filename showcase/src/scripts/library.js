import {read,award} from '/kot/src/book.js';
export async function start({$,path,node,button,link,panel,hero,note,save,celebrate}){
  const shelf=read('shelf'),resume=read('resume',null);
  if(path==='/skazki/'){
    const box=panel('Выбери книгу'),tabs=node('div','mw-line'),grid=node('div','mw-covers');
    if(resume?.path?.startsWith('/skazki/'))box.append(link('📖 Продолжить · '+resume.title,resume.path+'#read'));
    box.append(tabs,grid);hero.before(box);
    const stories=await fetch('/js/tales.json').then(r=>r.json()).catch(()=>[]);
    if(!stories.length){box.remove();return}
    const draw=(minutes,btn)=>{
      for(const b of tabs.children)b.setAttribute('aria-pressed',String(btn===b));
      const list=stories.filter(s=>minutes===-1?shelf[s.path]:minutes===0||s.time<=minutes);
      grid.replaceChildren();
      for(const s of list){
        const a=link('',s.path+'#read');a.className='mw-cover';
        const img=node('img','mw-jacket');
        img.alt='';img.loading='lazy';img.decoding='async';img.src=s.cover;
        img.onerror=()=>{img.onerror=null;img.src=s.thumb};
        a.append(img,node('strong','',s.title),node('small','',(shelf[s.path]?'✓ ':'')+'≈ '+s.time+' мин'));
        grid.append(a);
      }
      if(!list.length)grid.append(note('Пока пусто. Попробуй другую подборку.'));
    };
    for(const n of [0,3,5,10,15,-1]){
      const b=button(n===0?'Все':n===-1?'Моя полка':'До '+n+' мин',()=>draw(n,b));tabs.append(b);
    }
    draw(0,tabs.firstChild);
    return;
  }
  const story=$('.tale-text');
  if(!story)return;
  const quiz=path.match(/^\/skazki\/po-slogam\/(repka|teremok|kolobok|kurochka-ryaba)\/$/);
  if(quiz){
    const row=node('div','mw mw-line');
    row.append(link('Кто в сказке? Игра с картинками','/skazki/moya-kniga/?tale='+quiz[1]));
    story.after(row);
    hero.append(row.cloneNode(true));
  }
  const title=$('main h1').textContent.trim(),paras=[...story.querySelectorAll(':scope > p:not([class]), :scope > p.fsent')];
  let index=resume?.path===path?Math.min(resume.index||0,Math.max(0,paras.length-1)):0;
  const top=node('div','mw mw-line'), bottom=node('div','mw mw-line'),cat=node('img','mw-cat');
  cat.src='/img/logo-360.webp';cat.alt='Буквоша слушает';
  const night=button('🌙 Вечер',()=>{
    const on=story.classList.toggle('mw-night');night.setAttribute('aria-pressed',String(on));night.textContent=on?'☀ День':'🌙 Вечер';
  });
  const bookmark=button('🔖 Закладка',()=>{
    if(!paged){const near=paras.findIndex(p=>p.getBoundingClientRect().bottom>=100);index=near<0?paras.length-1:near}
    if(save('resume',{path,title,index}))bookmark.textContent='✓ Закладка сохранена';
  });
  let paged=false;
  const prev=button('← Назад',()=>turn(-1)),next=button('Дальше →',()=>turn(1)),indicator=node('span');
  const mode=button('По страницам',()=>{paged=!paged;index=Math.floor(index/4)*4;render()});
  const done=button(shelf[path]?'✓ На полке':'Прочитали вместе',()=>{
    if(!shelf[path]){
      const firstStory=!Object.keys(shelf).length;
      shelf[path]=title;
      if(!save('shelf',shelf)){delete shelf[path];return}
      award('read',firstStory?'firstStory':'');celebrate(done);done.textContent='✓ На полке';
    }
    if(read('resume')?.path===path)save('resume',null);
    cat.src='/img/mascot/cat-peek-top-sleep-q2.webp';cat.alt='Буквоша уснул';
    const n=Object.keys(shelf).length;
    if(!bottom.querySelector('[data-castle]')){
      const castle=link('🏰 В замок сказок','/kot/?adventure=castle');
      castle.dataset.castle='';bottom.append(castle)
    }
    status.textContent=n>=10?'В комнате появились кресло и ночник!':n>=5?'Ночник уже в комнате! До кресла ещё '+(10-n)+'.':'До ночника ещё '+(5-n)+'.';
  });
  const status=note('');
  function render(){
    mode.textContent=paged?'Весь текст':'По страницам';
    paras.forEach((p,i)=>p.classList.toggle('mw-off',paged&&(i<index||i>=index+4)));
    for(const child of story.children){
      if(child.matches('figure,.ad-slot,.subscribe__note'))child.classList.toggle('mw-off',paged&&index+4<paras.length);
    }
    prev.hidden=next.hidden=indicator.hidden=!paged;
    prev.disabled=index===0;next.disabled=index+4>=paras.length;
    indicator.textContent=(1+Math.floor(index/4))+' / '+Math.ceil(paras.length/4);
    done.hidden=paged&&!next.disabled;
  }
  function turn(delta){
    index=Math.max(0,index+delta*4);render();save('resume',{path,title,index});
    bookmark.textContent='🔖 Закладка';story.scrollIntoView({block:'start'});
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const edge=delta>0?'left center':'right center';
      story.animate([{transformOrigin:edge,transform:'perspective(1100px) rotateY('+delta*13+'deg)',opacity:.65},
        {transformOrigin:edge,transform:'perspective(1100px) rotateY(0deg)',opacity:1}],{duration:430,easing:'ease-out'});
      const fold=node('div','mw-fold');story.append(fold);fold.setAttribute('aria-hidden','true');
      const fx=fold.animate([{left:delta>0?'95%':'0%',opacity:0},{opacity:.64,offset:.3},{left:delta>0?'0%':'95%',opacity:0}],{duration:440});
      fx.onfinish=fx.oncancel=()=>fold.remove()
    }
  }
  story.addEventListener('click',event=>{
    if(paged&&event.target.closest('.karaoke-toggle,.flash-toggle')){paged=false;render()}
  },true);
  top.append(cat,night);
  if(paras.length>4)top.append(mode);if(paras.length)top.append(bookmark);
  if(resume?.path===path&&paras[index])top.append(button('Продолжить',()=>{paged=false;render();paras[index].scrollIntoView({block:'center'})}));
  bottom.append(prev,indicator,next,done,status,link('К полке','/kot/?shelf'));
  story.prepend(top);story.append(bottom);story.id='read';story.classList.add('mw-page-turn');render();
  if(location.hash==='#read')(resume?.path===path&&paras[index]||story).scrollIntoView({block:'start'});
}
