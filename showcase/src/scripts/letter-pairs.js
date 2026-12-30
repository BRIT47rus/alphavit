/* Итоги завершённых раундов тренажёров. Отдельно от отметок в трекере и синхронизации. */
(function () {
  'use strict';
  var paths = {
    'б-д': 'b-i-d', 'п-т': 'p-i-t', 'ш-щ': 'sh-i-shch',
    'е-ё': 'e-i-yo', 'и-й': 'i-i-y', 'з-в': 'z-i-v'
  };
  var pairs = Object.keys(paths);
  var report = document.querySelector('[data-pair-report]');

  function profileKey() {
    try {
      var id = localStorage.getItem('bukwosha_family');
      return 'bukwosha_letter_pairs_v1' + (/^[123]$/.test(id) ? '_' + id : '');
    } catch (e) { return null; }
  }

  function valid(result) {
    return result && (result.size === 3 || result.size === 7)
      && Number.isInteger(result.score) && result.score >= 0 && result.score <= result.size;
  }

  function readAll() {
    var rows = {};
    try {
      var raw = JSON.parse(localStorage.getItem(key));
      pairs.forEach(function (pair) {
        var row = raw && raw[pair];
        if (!valid(row)) return;
        var result = { size: row.size, score: row.score };
        if ((row.focus === 0 || row.focus === 1) && row.score < row.size) result.focus = row.focus;
        if (row.score === row.size && valid(row.before) && row.before.score < row.before.size) {
          result.before = { size: row.before.size, score: row.before.score };
        }
        rows[pair] = result;
      });
    } catch (e) { /* Хранилище недоступно или повреждено. */ }
    return rows;
  }

  var key = profileKey();
  var rows = key ? readAll() : {};
  var memoryOnly = !key;

  function read(pair) {
    if (key !== profileKey() || pairs.indexOf(pair) === -1) return null;
    return rows[pair] || null;
  }

  // Два разных слова за один раунд. Одиночные промахи в разных раундах не складываем.
  function finish(pair, size, misses) {
    if (key !== profileKey() || pairs.indexOf(pair) === -1 || !Array.isArray(misses)
        || misses.length !== 2 || !misses.every(function (n) { return Number.isInteger(n) && n >= 0; })) return null;
    var missed = misses[0] + misses[1];
    var result = { size: size, score: size - missed };
    if (!valid(result)) return null;
    if (!memoryOnly) rows = readAll();
    var last = rows[pair];
    if (missed >= 2) {
      result.focus = misses[1] > misses[0] ? 1 : 0;
    } else if (last && last.focus != null) {
      if (missed) result.focus = last.focus;
      else result.before = { size: last.size, score: last.score };
    }
    rows[pair] = result;
    if (key) {
      try {
        localStorage.setItem(key, JSON.stringify(rows));
        memoryOnly = false;
      } catch (e) { memoryOnly = true; }
    }
    return { result: result, saved: !memoryOnly };
  }

  window.BukwoshaLetterPairs = { read: read, finish: finish };

  function label(pair) {
    return pair.toUpperCase().replace('-', ' и ');
  }

  function score(row) {
    return row.score + ' из ' + row.size;
  }

  function link(pair, title, action) {
    var anchor = document.createElement('a');
    anchor.className = 'btn ' + (action ? 'btn-cta' : 'btn--outline');
    anchor.href = '/trenazhor-' + paths[pair] + '/#repeat';
    anchor.textContent = title;
    if (title !== label(pair)) anchor.setAttribute('aria-label', title + ' (' + label(pair) + ')');
    return anchor;
  }

  function priority(row) {
    return row.focus != null ? 0 : row.before ? 1 : 2;
  }

  function render() {
    var list = report.querySelector('[data-pair-results]');
    var more = report.querySelector('[data-pair-more]');
    var choices = more.querySelector('.pair-report__links');
    var played = pairs.filter(function (pair) { return rows[pair]; });
    list.replaceChildren();
    choices.replaceChildren();
    played.sort(function (a, b) { return priority(rows[a]) - priority(rows[b]); });
    played.forEach(function (pair) {
      var row = rows[pair];
      var item = document.createElement('li');
      var copy = document.createElement('div');
      var title = document.createElement('b');
      var note = document.createElement('p');
      var repeat = row.focus != null;
      title.textContent = label(pair) + (repeat ? ' · Стоит повторить' : row.before ? ' · Уже увереннее' : '');
      note.textContent = (row.before ? 'Было ' + score(row.before) + '. Теперь ' : 'С первого раза ')
        + score(row) + (row.before ? ' с первого раза.' : '.');
      copy.append(title, note);
      item.append(copy, link(pair, repeat ? 'Повторить · 3 слова' : 'Поиграть ещё', repeat));
      list.append(item);
    });
    pairs.forEach(function (pair) {
      if (!rows[pair]) choices.append(link(pair, label(pair), false));
    });
    list.hidden = !played.length;
    more.hidden = played.length === pairs.length;
    more.open = !played.length;
    more.querySelector('summary').textContent = played.length ? 'Попробовать другие пары' : 'Выберите пару букв';
    report.hidden = false;
  }

  if (report) render();
  function refresh() {
    if (profileKey() !== key) {
      // Не приписываем новому профилю незаконченный раунд прежнего.
      location.reload();
      return;
    }
    if (!memoryOnly) rows = readAll();
    if (report) render();
  }
  window.addEventListener('pageshow', function (event) { if (event.persisted) refresh(); });
  window.addEventListener('storage', function (event) {
    if (event.key === key || event.key === 'bukwosha_family' || event.key === null) refresh();
  });
})();
