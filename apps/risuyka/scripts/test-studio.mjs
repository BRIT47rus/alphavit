// После npm.cmd run build. Нужны Chrome и Playwright в путях поиска Node.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
const base = 'https://risuyka.test/risuika/';
const errors = [];

async function openGame(viewport) {
  const page = await browser.newPage({
    viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',
  });
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  // Собранная SPA, без выхода на сеть, запросов к рекламе и данным игрока.
  await page.route('**/*', route => {
    const url = route.request().url();
    if (!url.startsWith(base)) return route.abort();
    const relative = url.slice(base.length).split('?')[0];
    const file = /^(assets\/|fonts\/|logo-|favicon)/.test(relative) ? relative : 'index.html';
    return route.fulfill({ path: fileURLToPath(new URL('../client/dist/' + file, import.meta.url)) });
  });
  return page;
}

const button = (page, name) => page.getByRole('button', { name, exact: true });
const settle = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
const snapshot = async page => {
  await settle(page);
  return page.locator('canvas').evaluate(canvas => canvas.toDataURL());
};
const same = async (page, expected, message) => assert.ok((await snapshot(page)) === expected, message);

async function point(page, u, v) {
  const rect = await page.locator('canvas').boundingBox();
  return [rect.x + rect.width * u, rect.y + rect.height * v];
}

async function checkControls(page) {
  const clipped = await page.evaluate(() => [...document.querySelectorAll('button, canvas')].filter(el => {
    if (!el.offsetWidth) return false;
    const r = el.getBoundingClientRect();
    return r.width < 44 || r.height < 44 || r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight;
  }).map(el => el.getAttribute('aria-label')));
  assert.deepEqual(clipped, []);
}

try {
  const portrait = { width: 320, height: 568 };
  const landscape = { width: 568, height: 320 };
  const page = await openGame(portrait);
  await page.goto(base);
  await page.getByRole('link', { name: 'Рисовать', exact: true }).tap();
  await page.locator('canvas').waitFor();
  await checkControls(page);
  const blank = await snapshot(page);
  await button(page, 'Радужная кисть').tap();
  await button(page, 'Выбрать толщину').tap();
  await button(page, 'Толщина 22').tap();
  await page.mouse.move(...await point(page, .15, .3));
  await page.mouse.down();
  for (let i = 1; i <= 30; i++) {
    await page.mouse.move(...await point(page, .15 + i * .023, .3 + Math.sin(i / 5) * .1));
  }
  await page.mouse.up();
  const rainbow = await snapshot(page);
  assert.notEqual(rainbow.length, blank.length);
  await button(page, 'Отменить').tap();
  await same(page, blank, 'Отмена первого штриха');
  await page.setViewportSize(landscape);
  await settle(page);
  await checkControls(page);
  await button(page, 'Вернуть').tap();
  await same(page, rainbow, 'Возврат штриха после поворота');
  await button(page, 'Заливка').tap();
  await button(page, 'Все цвета').tap();
  await button(page.getByRole('dialog'), 'Голубой').tap();
  await page.touchscreen.tap(...await point(page, .6, .6));
  const filled = await snapshot(page);
  assert.ok(filled !== rainbow);
  await button(page, 'Ластик').tap();
  await page.touchscreen.tap(...await point(page, .45, .6));
  assert.ok((await snapshot(page)) !== filled);
  await button(page, 'Красный').tap();
  assert.equal(await button(page, 'Кисть').getAttribute('aria-pressed'), 'true');
  await button(page, 'Штампы').tap();
  await button(page, 'Штамп «Солнце»').tap();
  await page.touchscreen.tap(...await point(page, .4, .75));
  const first = await snapshot(page);
  await page.setViewportSize(portrait);
  await same(page, first, 'Поворот не меняет лист');
  await checkControls(page);
  await page.reload();
  await page.locator('canvas').waitFor();
  await same(page, first, 'Рисунок после перезагрузки');
  const download = page.waitForEvent('download');
  await button(page, 'Скачать PNG').tap();
  const png = await readFile(await (await download).path());
  assert.ok('data:image/png;base64,' + png.toString('base64') === first, 'PNG совпадает с холстом');
  console.log('OK: радуга, толщина, отмена, поворот, возврат, палитра, заливка, ластик, штамп, PNG');

  await button(page, 'Новый лист').tap();
  await same(page, blank, 'Второй лист чистый');
  await page.touchscreen.tap(...await point(page, .6, .6));
  await button(page, 'Вернуться к выбору игры').tap();
  await page.getByRole('link', { name: 'Мой альбом' }).tap();
  const drawings = page.getByRole('button', { name: /Открыть рисунок/ });
  await drawings.nth(1).tap();
  await same(page, first, 'Открытие из альбома');
  await button(page, 'Отменить').tap();
  assert.ok((await snapshot(page)) !== first, 'Восстановлены редактируемые штрихи');
  await button(page, 'Вернуть').tap();
  await same(page, first, 'Возврат штампа');
  await button(page, 'Мой альбом').tap();
  await button(page, 'Удалить рисунок').first().tap();
  await button(page, 'Оставить').tap();
  assert.equal(await drawings.count(), 2);
  await button(page, 'Удалить рисунок').first().tap();
  await button(page, 'Удалить').tap();
  await drawings.first().waitFor();
  assert.equal(await drawings.count(), 1);
  await button(page, 'Закрыть').tap();
  await same(page, blank, 'Удаление текущего рисунка');
  console.log('OK: два листа, повторное открытие и редактирование, отмена удаления, удаление');
  await button(page, 'Вернуться к выбору игры').tap();
  await page.getByRole('link', { name: /Невидимые чернила/ }).tap();
  await page.locator('canvas').waitFor();
  const hidden = await snapshot(page);
  const reveal = page.getByRole('button', { name: /проявить/ });
  await page.touchscreen.tap(...await point(page, .45, .45));
  await same(page, hidden, 'Скрытый штрих');
  await button(page, 'Отменить последний штрих').tap();
  assert.ok(await reveal.isDisabled());
  await button(page, 'Вернуть отменённый штрих').tap();
  await reveal.tap();
  assert.ok((await snapshot(page)) !== hidden, 'Проявление после повтора');
  await page.getByRole('button', { name: /Ещё рисунок/ }).tap();
  await page.touchscreen.tap(...await point(page, .4, .4));
  assert.ok(await reveal.isEnabled());

  await button(page, 'Вернуться к выбору игры').tap();
  await page.getByRole('link', { name: /Дорисуй за Котёнком/ }).tap();
  await page.locator('canvas').waitFor();
  await page.touchscreen.tap(...await point(page, .5, .5));
  await page.getByRole('button', { name: /Готово/ }).tap();
  await button(page.getByRole('dialog'), 'Другая заготовка').tap();
  const next = await snapshot(page);
  await page.touchscreen.tap(...await point(page, .5, .5));
  assert.ok((await snapshot(page)) !== next, 'Рисование после смены заготовки');
  console.log('OK: невидимые чернила и дорисовка, включая начало следующего раунда');
  await page.close();

  const limited = await openGame(landscape);
  await limited.addInitScript(() => Object.defineProperty(window, 'indexedDB', { value: undefined }));
  await limited.goto(base + 'play/free');
  await limited.locator('canvas').waitFor();
  await limited.touchscreen.tap(...await point(limited, .45, .45));
  await button(limited, 'Новый лист').tap();
  await button(limited, 'Остаться').tap();
  assert.ok(await button(limited, 'Скачать PNG').isEnabled());
  console.log('OK: хранилище недоступно, есть предупреждение и экспорт');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
