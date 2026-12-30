import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { checkTag, site } from './seo-audit.mjs';
import { YM_COUNTER_ID } from '../src/config.mjs';

test('Старые адреса ведут сразу на свою страницу и не затрагивают другие ссылки', () => {
  const config = readFileSync(new URL('../src/root/.htaccess', import.meta.url), 'utf8');
  const rules = [...config.matchAll(/^\s*RedirectMatch 301 (\S+) (\S+)/gm)];
  const targets = path => rules.filter(([, pattern]) => new RegExp(pattern).test(path)).map(([, , url]) => url);
  for (const [from, to] of [
    ['/skazki/po-slogam/tri-poroshenka/', '/skazki/po-slogam/tri-porosenka/'],
    ['/sobiraem-predlozheniya/', '/igry/sobiraem-predlozheniya/'],
    ['/dist/en/skazki/classic-authors/skazka-o-rybake-i-rybke/', '/en/skazki/classic-authors/skazka-o-rybake-i-rybke/'],
    ['/dist/en/poleznoe/chek-list-k-shkole/', '/en/poleznoe/chek-list-k-shkole/'],
  ]) {
    for (const path of [from, from.slice(0, -1)]) assert.deepEqual(targets(path), [new URL(to, site).href]);
    for (const other of [to, '/other' + from, from + 'other/']) assert.deepEqual(targets(other), []);
  }
});

test('the personal book accepts local assets and rejects trackers, ad scripts and pixels', () => {
  const book = new URL('/kniga-na-pamyat/', site).href;
  checkTag('<script type="module" src="/js/memory-book.js"></script><img src="/img/logo.png">', book);
  for (const tag of [
    '<script>ym(123, "init", {webvisor:false})</script>',
    '<script>const url = "https://mc.yandex.ru/metrika/tag.js"</script>',
    '<noscript><img src="https://top-fwz1.mail.ru/counter?id=1"></noscript>',
    '<script src="//yandex.ru/ads/system/context.js"></script>',
    "<img width='1' src='//tracker.example/pixel'>",
    '<iframe src="https://external.example/"></iframe>'
  ]) assert.throws(() => checkTag(tag, book), /personal book/);
});

test('the exception does not disable missing counter checks on public pages or the room', () => {
  if (!YM_COUNTER_ID) return;
  for (const page of ['/', '/kot/', '/kniga-na-pamyat/example/'])
    assert.throws(() => checkTag('', page), /Metrika/);
});
