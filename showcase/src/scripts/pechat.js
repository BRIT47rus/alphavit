/* Раздел «Распечатай и играй» (/pechat/) и календарь: кнопка печати листа А4.
   Лист уже полностью размечен в HTML (класс .sheet) и скрыт в @media print -
   остаётся открыть системный диалог печати. Без JS страница остаётся рабочей:
   превью видно, печать доступна через Ctrl+P.

   Перед диалогом печати - полноэкранный ролик РСЯ (через window.showFullscreenAd
   из ad-fullscreen.js). Печать идёт после закрытия ролика или сразу,
   если ролик не загрузился.

   Цель Метрики pechat_print - нажали «Распечатать» на любом листе раздела
   (создаётся в интерфейсе Метрики, идентификатор счётчика тот же, что в main.js). */
(function () {
  'use strict';
  var YM_ID = 114364041;

  /* Маршрут и оформление выбираются независимо. */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-lab-tab]'));
  var panes = Array.prototype.slice.call(document.querySelectorAll('[data-lab-pane]'));
  if (tabs.length && panes.length) {
    var writing = document.querySelector('[data-writing-tabs]');
    var stencils = document.querySelector('[data-stencil-tabs]');
    var formats = ['', '#pendant', '#flags'];
    var styles = writing || stencils || document.querySelector('[data-lab-styles]');
    var choices = document.querySelectorAll('[data-lab-style]');
    var saveSelection = function () {
      var pane = document.querySelector('[data-lab-pane]:not([hidden])');
      var art = pane.querySelector('[data-lab-art]:not([hidden])');
      var id = pane.dataset.labPane;
      var style = art ? art.dataset.labArt : 'color';
      styles.dataset.selection = writing ? (id === '2' ? '#words' : '')
        : stencils ? formats[Number(id) - 1]
        : id === '1' && style === 'color' ? '' : '#lab-' + id + '-' + style;
      styles.dispatchEvent(new Event('labchange'));
    };
    choices.forEach(function (choice) {
      choice.addEventListener('click', function () {
        choices.forEach(function (other) {
          other.classList.toggle('is-active', other === choice);
          other.setAttribute('aria-pressed', String(other === choice));
        });
        panes.forEach(function (pane) {
          pane.querySelector('.sheet').classList.toggle('lab-outline', !!pane.querySelector('[data-lab-art]') && choice.dataset.labStyle === 'outline');
          pane.querySelectorAll('[data-lab-art]').forEach(function (img) {
            img.hidden = img.dataset.labArt !== choice.dataset.labStyle;
          });
        });
        saveSelection();
      });
    });
    tabs.forEach(function (btn, index) {
      btn.tabIndex = index ? -1 : 0;
      btn.addEventListener('keydown', function (event) {
        var target = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (typeof target !== 'number') return;
        event.preventDefault();
        var next = tabs[(target + tabs.length) % tabs.length];
        next.focus();
        next.click();
      });
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-lab-tab');
        tabs.forEach(function (other) {
          var on = other === btn;
          other.tabIndex = on ? 0 : -1;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panes.forEach(function (pane) {
          pane.hidden = pane.getAttribute('data-lab-pane') !== id;
          if (!writing && !stencils && !pane.hidden && styles) styles.hidden = !pane.querySelector('[data-lab-art]');
        });
        saveSelection();
      });
    });
    var restoreSelection = function () {
      if (stencils) {
        tabs[Math.max(0, formats.indexOf(location.hash))].click();
        return;
      }
      if (writing) {
        tabs[location.hash === '#words' ? 1 : 0].click();
        return;
      }
      var m = /^#lab-([1-4])-(color|outline)$/.exec(location.hash);
      if (!m && location.hash) return;
      tabs[m ? Number(m[1]) - 1 : 0].click();
      choices[m && m[2] === 'outline' ? 1 : 0].click();
    };
    if (location.hash) restoreSelection();
    window.addEventListener('hashchange', restoreSelection);
  }

  var buttons = document.querySelectorAll('[data-print], [data-kalendar-print]');
  if (!buttons.length) return;

  function printAfterAd() {
    window.showFullscreenAd(function () {
      window.print();
    });
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'pechat_print');
      printAfterAd();
    });
  });

  /* «Поделиться» (2026-12-08): Web Share API, без поддержки - копирование ссылки
     в буфер с короткой подсветкой кнопки. Работает и без JS - страница остаётся
     полноценной, кнопка просто прячется классом js-only. */
  document.querySelectorAll('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var url = location.origin + location.pathname + (styles && styles.dataset.selection || '');
      if (navigator.share) {
        navigator.share({ title: document.title, url: url }).catch(function () {});
        return;
      }
      var done = function () {
        var t = btn.textContent;
        btn.textContent = 'Ссылка скопирована ✓';
        setTimeout(function () { btn.textContent = t; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, done);
      } else {
        done();
      }
    });
  });
})();
