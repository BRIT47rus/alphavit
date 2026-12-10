/* Общие данные инструментов «Моя азбука», «Пакет по буквам», «Сказка с именем»,
   «Именные дипломы» и «План на неделю» (2026-12-10). Буква - слово - смайлик, порядок
   алфавита, без Ъ Ы Ь (как в разделе «Раскраски»). Персональные данные в эти функции
   не попадают: всё собирается в браузере. */
(function () {
  var LETTERS = [
    { letter: 'А', word: 'Арбуз', emoji: '🍉' },
    { letter: 'Б', word: 'Бабочка', emoji: '🦋' },
    { letter: 'В', word: 'Воробей', emoji: '🐦' },
    { letter: 'Г', word: 'Гриб', emoji: '🍄' },
    { letter: 'Д', word: 'Дом', emoji: '🏠' },
    { letter: 'Е', word: 'Енот', emoji: '🦝' },
    { letter: 'Ё', word: 'Ёжик', emoji: '🦔' },
    { letter: 'Ж', word: 'Жук', emoji: '🐞' },
    { letter: 'З', word: 'Заяц', emoji: '🐰' },
    { letter: 'И', word: 'Индюк', emoji: '🦃' },
    { letter: 'Й', word: 'Йогурт', emoji: '🥛' },
    { letter: 'К', word: 'Кот', emoji: '🐱' },
    { letter: 'Л', word: 'Лев', emoji: '🦁' },
    { letter: 'М', word: 'Мышка', emoji: '🐭' },
    { letter: 'Н', word: 'Носорог', emoji: '🦏' },
    { letter: 'О', word: 'Облако', emoji: '☁️' },
    { letter: 'П', word: 'Пингвин', emoji: '🐧' },
    { letter: 'Р', word: 'Рыба', emoji: '🐟' },
    { letter: 'С', word: 'Солнце', emoji: '☀️' },
    { letter: 'Т', word: 'Тигр', emoji: '🐯' },
    { letter: 'У', word: 'Улитка', emoji: '🐌' },
    { letter: 'Ф', word: 'Флаг', emoji: '🚩' },
    { letter: 'Х', word: 'Хомяк', emoji: '🐹' },
    { letter: 'Ц', word: 'Цыплёнок', emoji: '🐤' },
    { letter: 'Ч', word: 'Черепаха', emoji: '🐢' },
    { letter: 'Ш', word: 'Шарики', emoji: '🎈' },
    { letter: 'Щ', word: 'Щенок', emoji: '🐶' },
    { letter: 'Э', word: 'Эскимо', emoji: '🍦' },
    { letter: 'Ю', word: 'Юла', emoji: '🪀' },
    { letter: 'Я', word: 'Яблоко', emoji: '🍎' }
  ];

  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  };

  var traceRow = function (letter) {
    return '<div class="sheet__trace"><span class="trace trace--outline">' + esc(letter) + '</span></div>';
  };

  var linesRows = function (letter) {
    var up = '<div class="wline"><span class="wline__hint">' + esc(letter) + '</span></div>';
    var low = '<div class="wline"><span class="wline__hint wline__hint--script">' + esc(letter.toLowerCase()) + '</span></div>';
    return '<div class="sheet__lines">' + up + up + low + low + '</div>';
  };

  var findLetter = function (letter) {
    for (var i = 0; i < LETTERS.length; i++) {
      if (LETTERS[i].letter === letter) return LETTERS[i];
    }
    return null;
  };

  var printOut = function (out) {
    var btn = document.querySelector('[data-print]');
    if (btn) {
      btn.addEventListener('click', function () {
        if (out && !out.children.length) return;
        window.print();
      });
    }
  };

  window.BUKVOSHA_AZBUKA = {
    LETTERS: LETTERS,
    esc: esc,
    traceRow: traceRow,
    linesRows: linesRows,
    findLetter: findLetter,
    printOut: printOut
  };
})();
