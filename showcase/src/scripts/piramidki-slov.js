/* «Слоговые пирамидки» - генератор листа А4 (/pechat/piramidki-slov/).
   Слова с формы собираются в пирамидки: слово растёт по одной букве
   (К - КО - КОТ - КОТИК), последний рядок показан по слогам. Схема
   разбивки на слоги - та же, что у карточек своих слов (склад =
   согласные + гласная, Ь/Ъ/Й прилипают). Лист уже размечен в HTML -
   на сборке вшит пример КОТИК/РЫБА/ЛИСА/СЛОН, клиент перерисовывает
   его по своим словам. Печать - общий pechat.js (data-print). */
(function () {
  'use strict';
  var root = document.querySelector('[data-pir-list]');
  if (!root) return;

  var MAX_WORDS = 6;
  var MIN_LEN = 3;
  var MAX_LEN = 8;
  var VOWELS = 'АОУЫЭЯЁЮИЕ';

  var q = function (sel) { return document.querySelector(sel); };
  var els = {
    form: q('[data-pir-form]'),
    input: q('[data-pir-input]'),
    error: q('[data-pir-error]'),
    body: q('[data-pir-body]'),
    again: q('[data-pir-again]'),
  };
  if (!els.form || !els.body) return;

  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  /* Слоги (упрощённый склад): согласные + гласная, Ь/Ъ/Й прилипают,
     последняя согласная без гласной - в предыдущий склад. */
  var splitWord = function (word) {
    var chars = word.split('');
    var vowels = chars.filter(function (c) { return VOWELS.indexOf(c) !== -1; }).length;
    if (vowels <= 1) return [word];
    var parts = [];
    var cur = '';
    var closed = false;
    for (var i = 0; i < chars.length; i++) {
      cur += chars[i];
      if (VOWELS.indexOf(chars[i]) !== -1) closed = true;
      var next = chars[i + 1];
      if (!next) break;
      if (closed && (next === 'Ь' || next === 'Ъ' || next === 'Й')) {
        cur += next; i += 1; parts.push(cur); cur = ''; closed = false; continue;
      }
      if (closed && VOWELS.indexOf(next) === -1) {
        if (chars[i + 2] === 'Ь') continue; /* ПАЛЬ-ТО: согласная + Ь вместе */
        parts.push(cur); cur = ''; closed = false;
      }
    }
    if (cur) {
      var last = parts.length - 1;
      if (last >= 0 && VOWELS.indexOf(cur[0]) === -1 && !/[АОУЫЭЯЁЮИЕ]/.test(cur)) parts[last] += cur;
      else parts.push(cur);
    }
    return parts;
  };

  /* Рядки пирамидки: префиксы слова сверху вниз (К, КО, КОТ, КОТИК) */
  var pyramidRows = function (word) {
    var rows = [];
    for (var i = 1; i <= word.length; i++) rows.push(word.slice(0, i));
    return rows;
  };
  var sylHtml = function (parts) {
    return parts.map(function (p, i) {
      return '<span class="pir__syl' + (i % 2 ? ' pir__syl--alt' : '') + '">' + esc(p) + '</span>';
    }).join('');
  };
  var pyramidHtml = function (word) {
    var rows = pyramidRows(word);
    var html = '<div class="pir">' +
      '<p class="pir__word">' + esc(word) + '</p>' +
      '<div class="pir__rows">';
    rows.forEach(function (row, i) {
      var content = i === rows.length - 1 && row.length >= word.length
        ? sylHtml(splitWord(word))
        : esc(row);
      html += '<div class="pir__row' + (i === rows.length - 1 ? ' pir__row--full' : '') + '">' + content + '</div>';
    });
    html += '</div></div>';
    return html;
  };

  var parseWords = function (text) {
    var raw = (text || '').toUpperCase().replace(/Ё/g, 'Ё').split(/\s+/);
    var words = [];
    var seen = {};
    var errors = [];
    raw.forEach(function (w) {
      var clean = w.replace(/[^А-ЯЁ]/g, '');
      if (!clean) return;
      if (clean.length < MIN_LEN || clean.length > MAX_LEN) {
        errors.push('«' + clean + '» - от ' + MIN_LEN + ' до ' + MAX_LEN + ' букв');
        return;
      }
      if (seen[clean]) return;
      seen[clean] = true;
      words.push(clean);
    });
    if (words.length < 1) errors.unshift('Нужно хотя бы одно слово.');
    if (words.length > MAX_WORDS) { words = words.slice(0, MAX_WORDS); }
    return { words: words, errors: errors };
  };

  var render = function (words) {
    els.body.innerHTML =
      '<p class="sheet__title">Слоговые пирамидки</p>' +
      '<p class="sheet__sub">Читай рядки сверху вниз: слово растёт по одной букве</p>' +
      '<div class="pir__grid">' + words.map(pyramidHtml).join('') + '</div>';
  };

  els.form.addEventListener('submit', function (e) {
    e.preventDefault();
    var parsed = parseWords(els.input.value);
    if (parsed.errors.length) {
      els.error.textContent = parsed.errors.slice(0, 2).join('. ');
      els.error.hidden = false;
      return;
    }
    els.error.hidden = true;
    render(parsed.words);
    if (els.again) els.again.hidden = false;
  });
})();
