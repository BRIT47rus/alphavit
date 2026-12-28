// node showcase/scripts/check-trafarety.mjs [путь к собранной витрине]
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { base, checkPage, pages, site } from './seo-audit.mjs';
import { STENCILS, STENCIL_GROUPS } from '../src/data/trafarety.mjs';

const root = process.argv[2] || join(base,'dist');
const read = name => readFileSync(join(root,name),'utf8');
const baseUrl = '/pechat/trafarety/';
const sitemap = pages(read('sitemap.xml'));
const search = JSON.parse(read('js/search-index.js').slice('window.BUKWOSHA_SEARCH='.length).trim().replace(/;$/,''));
const thumbs = new Map(search.pages.map(row=>[row[0],row[4]]));
const hub = read(baseUrl+'index.html');
const slugs = STENCILS.map(s=>s.slug);
assert.deepEqual(STENCIL_GROUPS.flatMap(g=>g.slugs).sort(),[...slugs].sort());
assert.equal(new Set(slugs).size,slugs.length);
const schema = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
const catalogue = schema(hub).find(n=>n['@type']==='CollectionPage').mainEntity;
assert.equal(catalogue.numberOfItems,slugs.length);
const indexed = catalogue.itemListElement.map(i=>new URL(i.url).pathname);
const titles=new Set(), descriptions=new Set();
for (const slug of ['',...slugs]){
  const url = baseUrl + (slug ? slug+'/' : '');
  const html = read(url+'index.html');
  const canonical = new URL(url,site).href;
  checkPage(canonical,html);
  assert.ok(sitemap.has(canonical) && thumbs.has(url),url);
  assert.equal(html.match(/<h1\b/g)?.length,1,url);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/name="description" content="([^"]+)"/)?.[1];
  assert.ok(title && title.length<=65 && !titles.has(title),url);
  assert.ok(description && description.length>=120 && description.length<=165 && !descriptions.has(description),url);
  titles.add(title);
  descriptions.add(description);
  if (!slug) continue;
  assert.ok(hub.includes(`href="${url}"`) && indexed.includes(url),url);
  const preview = `/img/trafarety/${slug}.webp`;
  assert.equal(thumbs.get(url),preview,url);
  assert.ok(existsSync(join(root,preview)),preview);
  const resource = schema(html).find(n=>n['@type']?.includes('LearningResource'));
  assert.equal(resource.image,new URL(preview,site).href,url);
  assert.equal(html.match(/<svg class="cut-page"/g)?.length,3,url);
  assert.deepEqual([...html.matchAll(/data-lab-tab="(\d+)"/g)].map(m=>m[1]),['1','2','3'],url);
}
console.log(`OK: ${titles.size} страниц, ${slugs.length} миниатюр, ${slugs.length*3} листов. Пройдены проверки SEO и структуры каталога.`);
