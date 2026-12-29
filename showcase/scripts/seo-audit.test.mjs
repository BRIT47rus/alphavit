import test from 'node:test';
import assert from 'node:assert/strict';
import { checkTag, site } from './seo-audit.mjs';
import { YM_COUNTER_ID } from '../src/config.mjs';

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
