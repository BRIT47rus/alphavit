/* «Пакет листов по путаемым буквам» (/pechat/paket-po-bukvam/, 2026-12-10).
   Лист на букву: контур, слово, строчки для письма и ряд из похожих букв, где нужно
   найти и обвести целевую. Ряд собирается случайно при каждом «Собрать». */
(function () {
  var A = window.BUKVOSHA_AZBUKA;
  var pairsEl = document.querySelector('[data-pairs]');
  var lettersEl = document.querySelector('[data-letters]');
  var statusEl = document.querySelector('[data-pack-status]');
  var buildBtn = document.querySelector('[data-pack-build]');
  var out = document.querySelector('[data-pack-out]');
  var actions = document.querySelector('[data-pack-actions]');
  if (!A || !pairsEl || !lettersEl || !buildBtn || !out) return;

  var PAIRS = [
    ['Б', 'Д'], ['Б', 'П'], ['Д', 'Т'], ['Р', 'Л'],
    ['Ж', 'Ш'], ['З', 'Э'], ['Ч', 'Щ']
  ];
  var selected = { 'Б': true, 'Д': true };

  var countSelected = function () {
    return A.LETTERS.filter(function (e) { return selected[e.letter]; }).length;
  };

  var syncButtons = function () {
    Array.prototype.forEach.call(lettersEl.querySelectorAll('button'), function (btn) {
      btn.setAttribute('aria-pressed', selected[btn.dataset.letter] ? 'true' : 'false');
    });
    var count = countSelected();
    statusEl.textContent = count
      ? 'Выбрано букв: ' + count + '. Листов будет столько же.'
      : 'Выберите хотя бы одну букву.';
  };

  var setOnly = function (list) {
    selected = {};
    list.forEach(function (l) { selected[l] = true; });
    syncButtons();
  };

  PAIRS.forEach(function (pair) {
    var li = document.createElement('li');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = pair[0] + ' и ' + pair[1];
    btn.setAttribute('aria-label', 'Пара букв ' + pair[0] + ' и ' + pair[1]);
    btn.addEventListener('click', function () { setOnly(pair); });
    li.appendChild(btn);
    pairsEl.appendChild(li);
  });

  A.LETTERS.forEach(function (entry) {
    var li = document.createElement('li');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.letter = entry.letter;
    btn.textContent = entry.letter;
    btn.setAttribute('aria-label', 'Буква ' + entry.letter);
    btn.addEventListener('click', function () {
      selected[entry.letter] = !selected[entry.letter];
      syncButtons();
    });
    li.appendChild(btn);
    lettersEl.appendChild(li);
  });

  var shuffle = function (arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  };

  /* Ряд из 12 букв: целевая встречается 4 раза, остальные - из выбранных (или из
     похожих пар, если выбрана одна буква). */
  var findRow = function (target, chosen) {
    var pool = chosen.filter(function (l) { return l !== target; });
    if (!pool.length) {
      pool = PAIRS.filter(function (p) { return p.indexOf(target) !== -1; })
        .reduce(function (acc, p) { return acc.concat(p); }, [])
        .filter(function (l) { return l !== target; });
    }
    var cells = [target, target, target, target];
    while (cells.length < 12) {
      cells.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    return shuffle(cells).map(function (ch) {
      return '<span class="azbuka-find__cell">' + A.esc(ch) + '</span>';
    }).join('');
  };

  var sheetHtml = function (entry, chosen, title) {
    return '<div class="sheet-wrap"><div class="sheet">' +
      '<div class="sheet__head"><img src="/img/logo-360.webp" width="52" height="52" alt=""><span class="sheet__brand">Буквоша</span><span class="sheet__tag">' + A.esc(title) + '</span></div>' +
      '<div class="sheet__body">' +
      A.traceRow(entry.letter) +
      '<p class="sheet__word">' + A.esc(entry.word) + ' ' + entry.emoji + '</p>' +
      A.linesRows(entry.letter) +
      '<p class="sheet__sub">Найди и обведи букву «' + A.esc(entry.letter) + '» в ряду</p>' +
      '<div class="azbuka-find">' + findRow(entry.letter, chosen) + '</div>' +
      '</div></div></div>';
  };

  buildBtn.addEventListener('click', function () {
    var chosen = A.LETTERS.map(function (e) { return e.letter; }).filter(function (l) { return selected[l]; });
    if (!chosen.length) {
      statusEl.textContent = 'Выберите хотя бы одну букву.';
      return;
    }
    var title = 'Буквы: ' + chosen.join(', ');
    out.innerHTML = A.LETTERS.filter(function (e) { return selected[e.letter]; })
      .map(function (entry) { return sheetHtml(entry, chosen, title); })
      .join('');
    actions.hidden = false;
    var n = chosen.length;
    var word = n % 10 === 1 && n % 100 !== 11 ? 'лист' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'листа' : 'листов';
    statusEl.textContent = 'Пакет готов: ' + n + ' ' + word + '.';
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  setOnly(['Б', 'Д']);
  A.printOut(out);
})();
