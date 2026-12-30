// Display only published plain text. Do not expose any authoring endpoint to this module.
const topics = ['reading','letters','attention'];
export function validMaterial(item) {
  const plain = (v,min,max) => typeof v==='string' && [...v.trim()].length>=min && [...v].length<=max && !/[<>]/.test(v);
  if (!plain(item?.title,3,110) || !plain(item?.body,5,1500)) return false;
  if (item.href==='' && item.cta==='') return true;
  return plain(item.cta,2,55) && plain(item.href,2,160) && /^\/(?:[a-z0-9-]+\/)+(?:#[a-z0-9-]+)?$/.test(item.href)
    && !/^\/(?:auth|payment|upravlenie|admin|account|api|js|css|img|fonts|audio|assets|cgi-bin|backend)\//.test(item.href);
}
export function renderContent(root, items) {
  const doc=root.ownerDocument, area=root.dataset.publicContent;
  const element=(tag,text='')=>{const n=doc.createElement(tag); n.textContent=text; return n;};
  const link = item => {
    const a=element('a',item.cta);
    a.href=item.href;
    return a;
  };
  const entries = [];
  for(const item of items){
    if (!validMaterial(item)) continue;
    if (area==='council' && topics.includes(item.slot)) {
      const seed=doc.querySelector('[data-seed="'+item.slot+'"]');
      if (!seed) continue;
      seed.querySelector('h2').textContent=item.title;
      const idea=seed.querySelector('.council-idea');
      const desc=idea.querySelector('p');
      desc.textContent=item.body;
      desc.classList.add('announcement-text');
      idea.querySelector('a')?.remove();
      if (item.href) idea.append(link(item));
      continue;
    }
    if (item.slot!==area || entries.length===6) continue;
    const article=element('article');
    const desc=element('p',item.body);
    desc.className='announcement-text';
    article.append(element('h3',item.title),desc);
    if (item.href) article.append(link(item));
    entries.push(article);
  }
  root.hidden = !entries.length;
  if (!entries.length) { root.replaceChildren(); return; }
  const title=element('h2', area==='council'?'От Буквоши':area==='parents'?'Идеи для семьи':'Новое у Буквоши');
  const list=element('div');
  list.className='announcement-list';
  list.append(...entries);
  root.replaceChildren(title,list);
}
export async function loadContent(doc) {
  const root=doc.querySelector('[data-public-content]');
  const area=root?.dataset.publicContent;
  if(!['home','parents','council'].includes(area)) return;
  const win=doc.defaultView;
  // The existing page stays usable if the database has not been provisioned yet.
  try {
    const response=await win.fetch('/auth/content.php?slot='+area, {
      credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:win.AbortSignal?.timeout?.(6500),
    });
    if(!response.ok) return;
    const data=await response.json();
    if(Array.isArray(data?.items)) renderContent(root,data.items);
  } catch { /* No placeholder or blocking error for optional editorial content. */ }
}
