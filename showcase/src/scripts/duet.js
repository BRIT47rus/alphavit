/* «Читаем вдвоём» - дуэт-сказки (2026-12-14): переключатель режима на шести
   коротких сказках /skazki/narodnye/. По умолчанию дуэт-вёрстка (текст для
   взрослого мелким, простые слова крупно - со слогами и ударением); кнопка
   возвращает «обычный текст». Выбор запоминается в localStorage
   (bukwosha_duet = plain | duet) - глобально для родителя. Без JS дуэт-режим
   остаётся включённым, текст читается целиком. Без зависимостей. */
(function () {
  'use strict';
  var root = document.querySelector('[data-duet]');
  if (!root) return;
  var btn = root.querySelector('[data-duet-toggle]');
  if (!btn) return;

  var KEY = 'bukwosha_duet';
  var plain = false;
  try { plain = window.localStorage.getItem(KEY) === 'plain'; } catch (e) { /* приватный режим - дефолт */ }

  var sent = false;
  var goal = function () {
    if (sent) return;
    sent = true;
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', 'skazki_duet'); } catch (e) { /* блокировщик - ок */ }
    }
  };

  var apply = function (isPlain) {
    plain = isPlain;
    root.classList.toggle('tale-duet--plain', isPlain);
    /* aria-pressed = включён ли дуэт-режим; подпись кнопки - что переключит тап */
    btn.setAttribute('aria-pressed', String(!isPlain));
    btn.textContent = isPlain ? '📖 Читаем вдвоём' : '📖 Обычный текст';
    try { window.localStorage.setItem(KEY, isPlain ? 'plain' : 'duet'); } catch (e) { /* без хранилища - ок */ }
  };

  btn.addEventListener('click', function () {
    goal();
    apply(!plain);
  });

  apply(plain); /* восстановить выбор родителя с прошлых сказок */
})();
