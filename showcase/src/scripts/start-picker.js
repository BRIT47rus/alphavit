/* Подбор первого занятия на главной (2026-12-17): три состояния ребёнка,
   кнопки в стиле сайта (.btn / .btn--outline), выбор помнится в localStorage. */
(function () {
  'use strict';
  var root = document.querySelector('[data-start-picker]');
  if (!root) return;
  var key = 'bukwosha_start_level';
  try {
    var family = localStorage.getItem('bukwosha_family');
    if (/^[123]$/.test(family)) key += '_' + family;
  } catch (e) { /* приватный режим */ }
  var choices = root.querySelectorAll('[data-start-choice]');
  var icon = root.querySelector('[data-start-icon]');
  var title = root.querySelector('[data-start-title]');
  var copy = root.querySelector('[data-start-copy]');
  var primary = root.querySelector('[data-start-primary]');
  var links = root.querySelector('[data-start-links]');
  var data = {
    letters: {
      icon: '🔤',
      title: 'Найди букву на слух',
      copy: 'Послушай котёнка и выбери нужную букву.',
      links: [['Алфавит', '/alfavit-online/'], ['Шарики', '/bubbles/']]
    },
    syllables: {
      icon: '🧩',
      title: 'Узнаём слоги',
      copy: 'Найди три слога и открой свою книжку.',
      links: [['Тянем дорожку', '/trenazher-sliyaniya/'], ['Тренажёр чтения', '/trenazher-chteniya/']]
    },
    reading: {
      icon: '📖',
      title: 'Слова и картинки',
      copy: 'Прочитай слово и найди его на картинке.',
      links: [['Сказки по слогам', '/skazki/po-slogam/'], ['Оживи картинку', '/ozhivi-kartinku-slovom/']]
    }
  };
  var render = function (kind) {
    var item = data[kind] || data.letters;
    try { localStorage.setItem(key, kind); } catch (e) { /* приватный режим */ }
    Array.prototype.forEach.call(choices, function (button) {
      var active = button.getAttribute('data-start-choice') === kind;
      button.classList.toggle('btn--outline', !active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (icon) icon.textContent = item.icon;
    if (title) title.textContent = item.title;
    if (copy) copy.textContent = item.copy;
    if (primary) primary.setAttribute('href', '/skazki/moya-kniga/?level=' + kind);
    if (links) {
      links.innerHTML = item.links.map(function (link) {
        return '<a class="btn btn--outline" href="' + link[1] + '">' + link[0] + '</a>';
      }).join('');
    }
  };
  var initial = 'letters';
  try { initial = localStorage.getItem(key) || initial; } catch (e) { /* нет доступа */ }
  if (!data[initial]) initial = 'letters';
  Array.prototype.forEach.call(choices, function (button) {
    button.addEventListener('click', function () { render(button.getAttribute('data-start-choice')); });
  });
  render(initial);
})();
