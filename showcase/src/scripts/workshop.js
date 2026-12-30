import {read,award} from '/kot/src/book.js';
export function start({$,path,node,button,link,panel,hero,note,save,celebrate,pop,today}){
  const grid=$('[data-katalog-grid]'),sheet=$('.sheet');
  if(!grid&&!sheet&&path!=='/pechat/')return;
  const box=panel('Моя тетрадь'),row=node('div','mw-line'),basket=read('basket',[]),fav=read('paperFav',[]),works=read('works'),history=read('paperHistory',[]);
  const list=node('div','mw-line'),heading=node('strong'),cards=[];
  function display(set){
    list.replaceChildren();
    for(const item of set)if(/^\/(pechat|raskraski)\//.test(item.url)){
      const chip=node('div','mw-line');chip.append(link(item.title,item.url));
      if(set===basket){
        const remove=button('×',()=>toggle(basket,'basket',item));remove.setAttribute('aria-label','Убрать · '+item.title);chip.append(remove);
      }
      list.append(chip);
    }
    if(!list.children.length)list.append(note('Пока пусто. Выберите лист в каталоге.'));
  }
  function refresh(){
    heading.textContent='Листов в тетради · '+basket.length;
    for(const {item,b,f} of cards){
      b.textContent=basket.some(x=>x.url===item.url)?'✓ Убрать':'+ В тетрадь';
      f.textContent=fav.some(x=>x.url===item.url)?'♥':'♡';
    }
    display(basket);
  }
  function toggle(set,key,item){
    const i=set.findIndex(x=>x.url===item.url);
    if(i===-1)set.push(item);else set.splice(i,1);
    save(key,set);refresh();
  }
  function controls(item,where){
    const card={item};
    const b=button('',()=>toggle(basket,'basket',card.item)),f=button('',()=>toggle(fav,'paperFav',card.item));
    f.setAttribute('aria-label','В избранное · '+item.title);
    where.append(b,f);
    cards.push(Object.assign(card,{b,f}));
    return card;
  }
  const name=node('input');name.placeholder='Имя для обложки';name.maxLength=24;name.setAttribute('aria-label',name.placeholder);
  const print=button('Печать тетради',async()=>{
    if(!basket.length){display([]);return}
    print.disabled=true;print.textContent='Собираем листы…';
    const book=node('div','mw-notebook'),cover=node('div','mw-coverpage');
    cover.append(node('h1','','Моя тетрадь'),node('h2','',name.value),node('p','','Буквоша'),node('p','',today()));
    const img=node('img');img.src='/img/cast/letter.webp';cover.append(img);
    book.append(cover);
    try{
      const items=basket.slice();
      for(const item of items){
        if(!/^\/(pechat|raskraski)\/[\w/-]+\/(?:#lab-[1-4]-(?:color|outline)|#words|#pendant|#flags)?$/.test(item.url))throw Error();
        const doc=new DOMParser().parseFromString(await (await fetch(item.url)).text(),'text/html');
        let page=doc.querySelector('.sheet');
        if(doc.querySelector('[data-stencil-tabs]')){
          const pane=item.url.endsWith('#flags')?3:item.url.endsWith('#pendant')?2:1;
          page=doc.querySelector('#lab-pane-'+pane+' .sheet');
        }
        if(item.url.endsWith('#words') && doc.querySelector('[data-writing-tabs]')){
          page=doc.querySelector('#lab-pane-2 .sheet');
        }
        const maze=/#lab-([1-4])-(color|outline)$/.exec(item.url);
        if(maze){
          page=doc.querySelector('#lab-pane-'+maze[1]+' .sheet');
          if(!page)throw Error();
          page.classList.toggle('lab-outline',maze[2]==='outline');
          page.querySelectorAll('[data-lab-art]').forEach(img=>img.hidden=img.dataset.labArt!==maze[2]);
        }
        const outline=doc.querySelector('[data-lines]');
        if(outline&&!page){
          page=node('div','mw-coverpage');
          const picture=node('img','mw-coloring');picture.src=outline.getAttribute('src');
          page.append(node('h2','',item.title),picture);
        }
        if(!page){pop('Лист требует настройки').append(note('Откройте отдельно и уберите из тетради перед повторной печатью.'),link(item.title,item.url));return}
        page.querySelectorAll('script,iframe').forEach(el=>el.remove());
        page.querySelectorAll('img').forEach(el=>el.loading='eager');
        book.append(page);
      }
      document.body.append(book);
      await Promise.all([...book.querySelectorAll('img')].map(i=>i.decode()));
      await document.fonts.ready;
      document.body.classList.add('mw-printing');window.print();
      save('paperHistory',[...items,...history.filter(h=>!items.some(i=>i.url===h.url))].slice(0,30));
    }catch{pop('Не удалось собрать листы').append(note('Проверьте подключение и повторите попытку.'))}
    finally{document.body.classList.remove('mw-printing');book.remove();print.disabled=false;print.textContent='Печать тетради'}
  });
  row.append(button('Листы',refresh),button('♥ Избранное',()=>display(fav)),button('К печати ранее',()=>display(read('paperHistory',[]))),link('Каталог','/pechat/katalog/'));
  const pack=node('div','mw-line');pack.append(name,print);
  box.append(heading,row,list,pack);
  if(sheet){
    const fold=node('details','mw-fold'),caption=node('summary','','Моя тетрадь и отметка о выполнении');fold.append(caption,box);hero.after(fold);
  }else hero.after(box);
  if(grid){
    const sets=node('div','mw-line');
    for(const li of grid.children){
      const a=li.querySelector('a'),img=li.querySelector('img');
      if(!a||!img)continue;
      const item={url:a.pathname,title:[li.querySelector('.katalog-card__type')?.textContent,li.dataset.letter,li.querySelector('.pechat-card__title')?.textContent].filter(Boolean).join(' · ')||a.textContent.trim()};
      const bar=node('div','mw mw-controls');
      controls(item,bar);
      bar.append(button('Лупа',()=>{
        const d=pop(item.title),big=img.cloneNode();big.className='mw-preview';big.loading='eager';d.append(big,link('Открыть лист',item.url));
      }));
      li.append(bar);cards.at(-1).li=li;
    }
    for(const n of [5,10,15])sets.append(button(n+' минут',()=>{
      const visible=cards.filter(x=>!x.li.hidden&&x.item.url.includes('/propisi/'));
      const other=cards.filter(x=>!x.li.hidden&&!visible.includes(x));
      for(const {item} of [...visible,...other].filter(c=>!basket.some(i=>i.url===c.item.url)).slice(0,n/5))basket.push(item);
      save('basket',basket);refresh();
    }));
    box.append(note('Добавить набор по текущим фильтрам · один лист на каждые пять минут'),sets);
  }
  if(sheet){
    const styles=$('[data-lab-styles], [data-writing-tabs], [data-stencil-tabs]');
    const currentItem=()=>{
      const title=$('main h1').textContent.trim();
      if(!styles)return {url:path,title};
      const tab=$('[data-lab-tab][aria-selected="true"]');
      const suffix=styles.dataset.selection||'';
      return {url:path+suffix,title:title+' · '+tab.textContent+(suffix.endsWith('-outline')?' · раскраска':'')};
    };
    const card=controls(currentItem(),row);
    if(styles){
      styles.addEventListener('labchange',()=>{
        card.item=currentItem();
        card.f.setAttribute('aria-label','В избранное · '+card.item.title);
        refresh();
      });
    }
    const done=button(works[path]?'✓ Выполнено':'Подтвердить выполнение',()=>{
      if(works[path])return;
      works[path]=today();if(!save('works',works))return;
      done.textContent='✓ Выполнено';celebrate(done);award('task');
    });
    row.append(done,link('К коту','/kot/'));box.append(note('За выполненный лист на столе появится наклейка. За пять разных листов — мольберт.'));
    window.addEventListener('beforeprint',()=>{if(!document.body.classList.contains('mw-printing'))save('paperHistory',[card.item,...read('paperHistory',[]).filter(i=>i.url!==card.item.url)].slice(0,30))});
  }
  refresh();
}
