import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const source = path => new URL('../src/'+path, import.meta.url);
const read = path => readFileSync(source(path),'utf8');
const origin = 'https://bukwosha.ru';
const pages = ['vozrast/index','vozrast/3-4-goda','vozrast/5-6-let','vozrast/6-7-let',
  'roditelyam'];
const page = id => read('pages/'+id+'.html').replaceAll('https://bukvosha.example', origin);
const tick = () => new Promise(resolve => setImmediate(resolve));
function setup(html, nav = {}) {
  const {window} = new JSDOM(html, {url:'http://127.0.0.1:8080/path/?child=private#saved',runScripts:'outside-only'});
  Object.assign(window.navigator,nav);
  window.eval(read('scripts/share.js'));
  return window;
}

test('Семейные подборки имеют согласованные адреса и доступные обложки', () => {
  const seen = new Set();
  for (const id of pages) {
    const {window} = new JSDOM(page(id));
    try {
      const doc = window.document;
      const meta = key => doc.querySelector('meta[name="'+key+'"],meta[property="'+key+'"]').content;
      const data = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent);
      const url = origin + '/' + id.replace(/\/index$/, '') + '/';
      assert.equal(doc.querySelector('link[rel="canonical"]').href,url);
      assert.equal(meta('og:url'),url);
      assert.equal(data.url,url);
      assert.equal(data.description,meta('description'));
      assert.ok(doc.title.length <= 65 && !seen.has(doc.title));
      seen.add(doc.title);
      assert.ok(data.description.length >= 120 && data.description.length <= 165);
      for (const name of ['title','description','image','image:alt']) {
        assert.equal(meta('og:'+name),meta('twitter:'+name));
      }
      assert.equal(data.image,meta('og:image'));
      const image = new URL(data.image).pathname;
      assert.ok(existsSync(source(image.startsWith('/img/') ? 'assets/'+image.slice(5) : 'root'+image)),image);
      if (!id.endsWith('/index')) {
        assert.ok(doc.querySelector('[data-share][hidden]'));
        assert.ok(doc.querySelector('script[src="/js/share.js"]'));
      }
    } finally { window.close(); }
  }
});

test('Отправляется только показанная игра и общий адрес. Повторный тап не дублирует вызов', async () => {
  for (const id of pages.filter(id => !id.endsWith('/index'))) {
    const sent = [];
    const window = setup(page(id), {share:async data => sent.push(data)});
    try {
      const doc = window.document;
      doc.title = 'private';
      window.localStorage.setItem('profile','private');
      const btn = doc.querySelector('[data-share]');
      assert.ok(!btn.hidden);
      btn.click();
      btn.click();
      await tick();
      assert.equal(sent.length,1);
      assert.equal(sent[0].url,origin+'/'+id+'/');
      assert.equal(sent[0].text,doc.getElementById('family-game').textContent.trim());
      assert.ok(!JSON.stringify(sent).includes('private'));
      assert.ok(!btn.hasAttribute('aria-busy'));
    } finally { window.close(); }
  }
});

test('Отмена не пишет в буфер, при отказе в доступе текст можно скопировать вручную', async () => {
  let attempts = 0;
  const window = setup(page('roditelyam'), {
    share:async () => { throw new DOMException('Cancel','AbortError'); },
    clipboard:{writeText:async () => {attempts++; throw new Error('Denied');}}
  });
  try {
    const doc = window.document;
    const btn = doc.querySelector('[data-share]');
    btn.click();
    await tick();
    assert.equal(attempts,0);
    assert.ok(!doc.querySelector('textarea'));
    delete window.navigator.share;
    btn.click();
    await tick();
    const field = doc.querySelector('textarea');
    assert.equal(field.value,doc.getElementById('family-game').textContent+'\n'+origin+'/roditelyam/');
    assert.equal(doc.activeElement,field);
    assert.doesNotMatch(btn.nextElementSibling.textContent,/скопирован/);
    let copy;
    window.navigator.clipboard.writeText = async s => {copy=s;};
    btn.click();
    await tick();
    assert.equal(copy,field.value);
    assert.ok(!doc.querySelector('textarea'));
    assert.match(btn.nextElementSibling.textContent,/скопированы/);
  } finally { window.close(); }
});

test('Ссылки на печать сохраняют выбранное оформление без произвольного фрагмента', async () => {
  const copied = [];
  const window = setup('<link rel="canonical" href="'+origin+'/pechat/"><div data-lab-styles></div><button data-share>Поделиться</button>',
    {clipboard:{writeText: async url => copied.push(url)}});
  try {
    const doc = window.document;
    for (const value of ['#flags','#pendant','#words','#lab-2-outline','#lab-4-color','#lab-8-outline','#private','?name=private','']) {
      doc.querySelector('[data-lab-styles]').dataset.selection = value;
      doc.querySelector('button').click();
      await tick();
    }
    assert.deepEqual(copied,['#flags','#pendant','#words','#lab-2-outline','#lab-4-color','','','',''].map(s=>origin+'/pechat/'+s));
  } finally { window.close(); }
});
