// A missing optional migration or an offline reader must not hide static stories.
async function published(query = '', timeout = 5500) {
  try {
    const response = await fetch('/auth/tales.php'+query,{
      cache:'no-store', credentials:'omit', signal:window.AbortSignal?.timeout?.(timeout),
    });
    if (response.ok) return await response.json();
  } catch { /* Keep the static library. */ }
  return null;
}

const validBody = text => typeof text === 'string' && text.trim() && text.length <= 140000;
const validNew = item => item?.path === '' && Number.isSafeInteger(item.id) && item.id > 0
  && typeof item.title === 'string' && item.title.trim();

// Keep the site's coloured first letter, including on lines of verse.
// Everything received from the server is text, never markup.
function paragraphs(body) {
  let colour = 0;
  return body.trim().split(/\n(?:[ \t]*\n)+/).map(block => {
    const p = document.createElement('p');
    if (block.includes('\n')) p.className = 'verse';
    block.split('\n').forEach((line,i) => {
      if (i) p.append(document.createElement('br'));
      const start = line.search(/[А-ЯЁа-яёA-Za-z]/);
      if (start < 0) return p.append(line);
      const first = document.createElement('span');
      first.className = 'tale-drop drop-'+(1+colour++%5);
      first.textContent = line[start];
      p.append(line.slice(0,start),first,line.slice(start+1));
    });
    return p;
  });
}

export async function applyTaleEdits(story,path,title) {
  if (!/^\/skazki\/(narodnye|avtorskie|zarubezh)\/[a-z0-9-]+\/$/.test(path)
      || story.matches('[data-duet],[data-karaoke],[data-flash],.tale-syll,.tale-duet')) return;
  const original = [...story.querySelectorAll(':scope > p:not([class]), :scope > p.verse')];
  if (!original.length) return;
  const item = (await published('?path='+encodeURIComponent(path),2400))?.item;
  if (item?.path !== path || item.title !== title || !validBody(item.body) || !story.isConnected) return;

  const next = paragraphs(item.body);
  const middle = Math.ceil(next.length/2);
  // Mid-story art/ad blocks, source credit and audio controls are independent.
  original[0].before(...next.slice(0,middle));
  original.at(-1).after(...next.slice(middle));
  for (const p of original) p.remove();
  story.classList.add('pt-edited');
}

export async function newTales({hero,node,button,link,panel,note}) {
  const data = await published();
  const items = Array.isArray(data?.items) ? data.items.filter(validNew) : [];
  if (!hero.isConnected || (!items.length && !/^#tale-\d+$/.test(location.hash))) return;
  const box = panel('Новые сказки');
  box.id = 'tale-library';
  const list = node('div','mw-line');
  for (const item of items) {
    const a = link('', '#tale-'+item.id);
    const book = node('span','','📖');
    book.setAttribute('aria-hidden','true');
    a.append(book,node('span','',item.title));
    list.append(a);
  }
  const reader = node('article','pt-reader tale-text');
  reader.setAttribute('aria-label','Читалка');
  reader.hidden = true;
  box.append(list,reader);
  hero.before(box);

  let version = 0;
  async function open() {
    const token = ++version;
    const id = Number(location.hash.match(/^#tale-([1-9]\d{0,14})$/)?.[1]);
    reader.replaceChildren();
    reader.hidden = !id;
    box.hidden = !id && !items.length;
    for (const a of list.children) {
      if (a.hash === location.hash) a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    }
    if (!id) return;
    const back = link('← К списку','#tale-library');
    reader.append(back,note('Открываем сказку…'));
    reader.scrollIntoView?.({block:'start'});
    const item = (await published('?id='+id))?.item;
    if (token !== version || !reader.isConnected) return;
    if (!validNew(item) || item.id !== id || !validBody(item.body)) {
      reader.replaceChildren(back,note('Сейчас эту сказку открыть не удалось. Выберите другую книгу.'));
      return;
    }

    const pages = [[]];
    let length = 0;
    for (const p of paragraphs(item.body)) {
      if (length && length + p.textContent.length > 1200) {
        pages.push([]);
        length = 0;
      }
      pages.at(-1).push(p);
      length += p.textContent.length;
    }
    const body = node('div'), top = node('div','mw-line'), nav = node('div','mw-line');
    const heading = node('h3','',item.title);
    heading.tabIndex = -1;
    const night = button('🌙 Вечер',() => {
      const dark = reader.classList.toggle('mw-night');
      night.textContent = dark ? '☀ День' : '🌙 Вечер';
      night.setAttribute('aria-pressed',String(dark));
    });
    reader.classList.remove('mw-night');
    let page = 0;
    const previous = button('← Назад',() => draw(page-1));
    const next = button('Дальше →',() => draw(page+1));
    const position = node('span');
    position.setAttribute('aria-live','polite');
    function draw(n,scroll=true) {
      page = n;
      body.replaceChildren(...pages[page]);
      previous.disabled = page === 0;
      next.disabled = page === pages.length-1;
      position.textContent = (page+1)+' / '+pages.length;
      if (scroll) {
        heading.focus({preventScroll:true});
        reader.scrollIntoView?.({block:'start'});
      }
    }
    top.append(back,night);
    if (pages.length > 1) nav.append(previous,position,next);
    nav.append(link('К новым сказкам','#tale-library'));
    reader.replaceChildren(top,heading,body,nav);
    draw(0,false);
  }
  window.addEventListener('hashchange',open);
  window.addEventListener('pageshow',event => { if (event.persisted) open(); });
  await open();
}
