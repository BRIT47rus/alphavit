/**
 * Скрипт витрины «Буквоша» (~3 КБ). Только интерактив, без зависимостей:
 *  1) модалка «Цифры в разработке» — Esc, клик по фону, кнопка, фокус-трап;
 *  2) карточка «Цифры» на хабе — перехват клика (без JS ведёт на /cifry/);
 *  3) форма подписки на /cifry — без бэкенда: mailto + статус-сообщение.
 */
(function () {
  'use strict';

  /* ─── Модалка ─── */
  var modal = document.querySelector('.modal');
  if (modal) {
    var dialog = modal.querySelector('.modal__dialog');
    var triggers = document.querySelectorAll('[data-modal-open]');
    var lastFocused = null;

    var open = function () {
      lastFocused = document.activeElement;
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      var target = modal.querySelector('[data-autofocus]') ||
        modal.querySelector('a, button');
      if (target) target.focus();
    };

    var close = function () {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastFocused) lastFocused.focus();
    };

    Array.prototype.forEach.call(triggers, function (t) {
      t.addEventListener('click', function (e) {
        e.preventDefault();
        open();
      });
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal.querySelector('.modal__overlay')) close();
    });

    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {
        // Фокус-трап: цикл по фокусируемым элементам диалога
        var focusables = dialog.querySelectorAll(
          'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    var closeBtn = modal.querySelector('[data-modal-close]');
    if (closeBtn) closeBtn.addEventListener('click', close);
  }

  /* ─── Форма подписки (mailto, без бэкенда) ─── */
  var form = document.querySelector('.js-subscribe');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type="email"]');
      var status = form.parentElement.querySelector('.subscribe__status');
      var email = input && input.value.trim();
      if (!email || email.indexOf('@') < 1) {
        if (status) {
          status.textContent = 'Проверьте адрес почты и попробуйте ещё раз.';
          status.style.color = '#c0392b'; /* redTextDark */
        }
        return;
      }
      var subject = encodeURIComponent('Подписка на запуск игры «Цифры»');
      var body = encodeURIComponent(
        'Здравствуйте! Сообщите, пожалуйста, о запуске игры «Цифры».\n' +
          'Почта: ' + email
      );
      window.location.href =
        'mailto:bukvosha@example.com?subject=' + subject + '&body=' + body;
      if (status) {
        status.textContent =
          'Открываем ваш почтовый клиент… Если этого не произошло, ' +
          'напишите нам на bukvosha@example.com.';
        status.style.color = ''; /* зелёный по умолчанию из CSS */
      }
    });
  }
})();
