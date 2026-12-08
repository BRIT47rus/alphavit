/* Генератор примеров (/pechat/primery/generator/): лист примеров собирается
   прямо в браузере - тип (сложение/вычитание/смешанные/окошки), предел (10/20)
   и количество задаёт родитель, кнопка «Распечатать» из /js/pechat.js печатает
   section[data-sheet-holder], внутри которого пересобран лист.

   Без JS страница остаётся рабочей: при сборке в лист уже вшит готовый вариант
   (сложение до 10, 40 примеров), печать доступна через Ctrl+P.

   Цель Метрики primery_gen - нажали «Собрать примеры» (создать в интерфейсе). */
(function () {
  'use strict';
  var YM_ID = 114364041;

  var root = document.querySelector('[data-primery]');
  if (!root) return;
  var form = document.querySelector('[data-primery-form]');
  var body = root.querySelector('[data-primery-body]');
  if (!form || !body) return;

  function ri(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function makeExamples(mode, max, count) {
    var out = [];
    var seen = {};
    var guard = 0;
    while (out.length < count && guard < count * 200) {
      guard++;
      var op = mode === 'add' || mode === 'sub'
        ? mode
        : (out.length % 2 === 0 ? 'add' : 'sub');
      var a, b, c, missing = 0;
      if (op === 'add') {
        a = ri(1, max - 1);
        b = ri(1, max - a);
        c = a + b;
        if (mode === 'miss') missing = Math.random() < 0.5 ? 'a' : 'b';
      } else {
        a = ri(2, max);
        b = ri(1, a - 1);
        c = a - b;
        if (mode === 'miss') missing = Math.random() < 0.5 ? 'a' : 'b';
      }
      var key = op + '|' + a + '|' + b;
      if (seen[key]) continue;
      seen[key] = 1;
      out.push({ a: a, b: b, op: op, c: c, missing: missing });
    }
    return out;
  }

  function exampleHtml(e) {
    var box = '<span class="prim__box" aria-hidden="true"></span>';
    var n = function (v) { return '<span class="prim__n">' + v + '</span>'; };
    var s = function (t) { return '<span class="prim__s">' + t + '</span>'; };
    var eq = s('=');
    var sign = e.op === 'add' ? '+' : '−';
    if (e.missing === 'a') return box + s(sign) + n(e.b) + eq + n(e.c);
    if (e.missing === 'b') return n(e.a) + s(sign) + box + eq + n(e.c);
    if (e.op === 'add') return n(e.a) + s('+') + n(e.b) + eq + box;
    return n(e.a) + s('−') + n(e.b) + eq + box;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function build() {
    var mode = form.elements.mode.value;
    var max = parseInt(form.elements.max.value, 10) || 10;
    var count = parseInt(form.elements.count.value, 10) || 40;
    var list = makeExamples(mode, max, count);
    var cols = count >= 40 ? 4 : (count >= 24 ? 4 : 3);
    var modeTitles = {
      add: 'Сложение до ' + max,
      sub: 'Вычитание до ' + max,
      mix: 'Сложение и вычитание до ' + max,
      miss: 'Примеры с окошками (до ' + max + ')',
    };
    var tasks = {
      add: 'Посчитай и впиши ответ в окошко',
      sub: 'Посчитай, сколько осталось, и впиши ответ',
      mix: 'Сначала посмотри на знак, потом решай',
      miss: 'Какое число спряталось в окошке?',
    };
    var answers = list.map(function (e) { return e.c; }).join(' · ');
    body.innerHTML =
      '<p class="sheet__title">' + esc(modeTitles[mode] || modeTitles.add) + '</p>' +
      '<p class="sheet__sub">' + esc(tasks[mode] || tasks.add) + '</p>' +
      '<div class="sheet__primery" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr))" aria-label="Примеры">' +
      list.map(function (e) { return '<span class="prim">' + exampleHtml(e) + '</span>'; }).join('') +
      '</div>' +
      '<p class="prim-answers">Ответы для проверки: ' + esc(answers) + '</p>';
    if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'primery_gen');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    build();
  });
})();
