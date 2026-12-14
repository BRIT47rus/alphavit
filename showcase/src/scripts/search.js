/* Поиск по сайту (/poisk/, 2026-12-08): статический индекс собирает build.mjs
   в /js/search-index.js (window.BUKWOSHA_SEARCH.pages = [url, title, desc, раздел, картинка]),
   бэкенда нет. Запрос читается из ?q= (форма в шапке ведёт сюда GET-ом),
   дальше - живой поиск по мере ввода. Офлайн работает: страница и индекс
   лежат в PRECACHE service worker.

   Релевантность простая и предсказуемая: каждое слово запроса даёт баллы
   за вхождение в title (10), description (4) и URL (3); повторы суммируются.
   Верхние 30 результатов выводятся списком. */
(function () {
  'use strict';
  var form = document.querySelector('[data-search-form]');
  var input = document.querySelector('[data-search-input]');
  var out = document.querySelector('[data-search-results]');
  var count = document.querySelector('[data-search-count]');
  var PAGES = (window.BUKWOSHA_SEARCH && window.BUKWOSHA_SEARCH.pages) || [];

  var norm = function (s) { return (s || '').toLowerCase().replace(/ё/g, 'е'); };
  var rows = PAGES.map(function (p) {
    return { u: p[0], t: p[1], d: p[2], s: p[3], i: p[4] || '', hay: norm(p[1] + ' ' + p[2] + ' ' + p[0]) };
  });

  /* Без картинки показываем иконку раздела: пустая серая плашка выглядит как баг. */
  var ICONS = {
    'Распечатай и играй': '🖨️',
    'Печать': '🖨️',
    'Раскраски': '🎨',
    'Сказки': '📖',
    'Игры': '🎮',
    'Игра «Буквоша»': '🎮',
    'Полезное': '📄',
    'Буквы': '🔤',
    'Тренажёр чтения': '📚',
    'Тренажёр слияния': '📚',
    'Трекер букв': '✅',
    'Задание на сегодня': '🎯',
    'Цифры': '🔢',
    'Лабиринт': '🧩',
    'Родителям': '👪',
    'English': '🇬🇧'
  };
  var iconFor = function (section) { return ICONS[section] || '📄'; };

  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  function render(list, total, q) {
    if (!out) return;
    if (!q) {
      out.innerHTML = '';
      if (count) count.hidden = true;
      return;
    }
    var html = list.map(function (r) {
      var thumb = r.i
        ? '<span class="search-results__thumb"><img src="' + esc(r.i) + '" alt="" width="56" height="56" loading="lazy" decoding="async"></span>'
        : '<span class="search-results__thumb search-results__thumb--empty" aria-hidden="true">' + iconFor(r.s) + '</span>';
      return '        <li><a href="' + r.u + '">' + thumb +
        '<span class="search-results__body"><b>' + esc(r.t) + '</b>' +
        '<span class="search-results__desc">' + esc(r.d) + '</span>' +
        '<em class="search-results__sec">' + esc(r.s) + '</em></span></a></li>';
    }).join('\n');
    out.innerHTML = html;
    if (count) {
      count.hidden = false;
      count.textContent = total
        ? 'Нашлось: ' + total + (total > list.length ? ' - показаны первые ' + list.length : '')
        : 'Ничего не нашлось. Попробуйте короче: «прописи», «лабиринт», «стихи».';
    }
  }

  function run(q) {
    var words = norm(q).split(/[\s,.;]+/).filter(Boolean);
    if (!words.length) { render([], 0, ''); return; }
    var scored = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var score = 0;
      for (var w = 0; w < words.length; w++) {
        var word = words[w];
        var parts = r.hay.split(word).length - 1;
        if (!parts) continue;
        score += parts + (norm(r.t).indexOf(word) !== -1 ? 9 : 0);
      }
      if (score > 0) scored.push({ r: r, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    render(scored.slice(0, 30).map(function (x) { return x.r; }), scored.length, q);
  }

  var initial = '';
  try { initial = new URLSearchParams(location.search).get('q') || ''; } catch (e) { /* старые браузеры */ }
  if (input && initial) input.value = initial;
  run(initial);

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input ? input.value.trim() : '';
      try {
        history.replaceState(null, '', v ? '?q=' + encodeURIComponent(v) : location.pathname);
      } catch (e2) { /* приватный режим */ }
      if (typeof window.ym === 'function') window.ym(114364041, 'reachGoal', 'search_submit');
      run(v);
    });
  }
  if (input) {
    var timer = null;
    input.addEventListener('input', function () {
      if (timer) clearTimeout(timer);
      var v = input.value.trim();
      timer = setTimeout(function () { run(v); }, 150);
    });
  }
})();
