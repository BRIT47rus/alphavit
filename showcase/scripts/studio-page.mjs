// Use the public page as the source of the three built-in ideas. No database or
// credentials enter the static build. Only the protected API can deliver drafts.
export function studioPage(template, page, pages) {
  const seeds = [...page.matchAll(/<article data-seed="([a-z]+)"[^>]*>([\s\S]*?)<\/article>/g)]
    .map(([,slot,html]) => {
      const title = html.match(/<h2>([^<]+)<\/h2>/)?.[1];
      const body = html.match(/<p>([^<]+)<\/p>/)?.[1];
      const [,href,cta] = html.match(/<a href="([^"]+)">([^<]+)<\/a>/) || [];
      if (!title || !body || !href || !cta) throw Error('Missing council idea: '+slot);
      return {slot,title,body,href,cta};
    });
  if (seeds.map(x => x.slot).sort().join() !== 'attention,letters,reading') throw Error('Incomplete council ideas');
  const esc = v => v.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const links = pages.filter(([url]) => /^\/(?:[a-z0-9-]+\/)+$/.test(url) && url.length<=160 && !url.startsWith('/en/'))
    .map(([url,label]) => '<option value="'+url+'" label="'+esc(label)+'"></option>').join('');
  if (!template.includes('<!--STUDIO-SEEDS-->') || !/name="robots" content="noindex/.test(template)) throw Error('Missing studio meta or seeds');
  return template.replace('<!--STUDIO-SEEDS-->', () =>
    '<script type="application/json" id="studio-seeds">'+JSON.stringify(seeds).replaceAll('<','\\u003c')+'</script>'
    +'<datalist id="studio-links">'+links+'</datalist>');
}
