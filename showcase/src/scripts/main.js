/* Витрина «Буквоша»: бургер, слайдеры, модалка, форма. Без зависимостей. */
(function () {
  'use strict';
  var doc = document, body = doc.body;

  function trap(box, e) {
    var f = box.querySelectorAll('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* Бургер */
  var burger = doc.querySelector('.burger');
  var menu = doc.getElementById('mobile-menu');
  if (burger && menu) {
    var closeBtn = menu.querySelector('.mobile-menu__close');
    var setMenu = function (open, back) {
      menu.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open);
      body.style.overflow = open ? 'hidden' : '';
      if (open) closeBtn.focus();
      else if (back) burger.focus();
    };
    burger.addEventListener('click', function () {
      setMenu(!menu.classList.contains('is-open'), true);
    });
    closeBtn.addEventListener('click', function () { setMenu(false, true); });
    menu.addEventListener('click', function (e) { if (e.target === menu) setMenu(false, true); });
    menu.addEventListener('keydown', function (e) { if (e.key === 'Tab') trap(menu, e); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false, true);
    });
    window.addEventListener('resize', function () {
      if (innerWidth >= 768 && menu.classList.contains('is-open')) setMenu(false, false);
    });
  }

  /* Слайдеры: стрелки и точки */
  Array.prototype.forEach.call(doc.querySelectorAll('.slider'), function (s) {
    var track = s.querySelector('.slider__track');
    var dots = s.querySelectorAll('.slider__dots span');
    var prev = s.querySelector('.slider__btn--prev');
    var next = s.querySelector('.slider__btn--next');
    var n = track.children.length;
    var step = function () { return n > 1 ? track.children[1].offsetLeft - track.children[0].offsetLeft : track.clientWidth; };
    var raf = 0;
    var update = function () {
      var i = Math.min(Math.round(track.scrollLeft / step()), n - 1);
      Array.prototype.forEach.call(dots, function (d, k) { d.classList.toggle('is-active', k === i); });
      if (prev) prev.disabled = i <= 0;
      if (next) next.disabled = i >= n - 1;
    };
    track.addEventListener('scroll', function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    }, { passive: true });
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    update();
  });

  /* Модалка «Цифры» */
  var modal = doc.querySelector('.modal');
  if (modal) {
    var dialog = modal.querySelector('.modal__dialog');
    var lastFocus = null;
    var setModal = function (open) {
      if (open) lastFocus = doc.activeElement;
      modal.classList.toggle('is-open', open);
      body.style.overflow = open ? 'hidden' : '';
      if (open) (modal.querySelector('[data-autofocus]') || modal.querySelector('a,button')).focus();
      else if (lastFocus) lastFocus.focus();
    };
    Array.prototype.forEach.call(doc.querySelectorAll('[data-modal-open]'), function (t) {
      t.addEventListener('click', function (e) { e.preventDefault(); setModal(true); });
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal.querySelector('.modal__overlay') || e.target.hasAttribute('data-modal-close')) setModal(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') setModal(false);
      else if (e.key === 'Tab') trap(dialog, e);
    });
  }

  /* Форма подписки: mailto, без бэкенда */
  var form = doc.querySelector('.js-subscribe');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.parentElement.querySelector('.subscribe__status');
      var email = form.querySelector('input[type="email"]').value.trim();
      if (email.indexOf('@') < 1) {
        status.textContent = 'Проверьте адрес почты и попробуйте ещё раз.';
        status.classList.add('subscribe__status--error');
        return;
      }
      status.classList.remove('subscribe__status--error');
      status.textContent = 'Открываем ваш почтовый клиент… Если этого не произошло, напишите нам на bukvosha@example.com.';
      location.href = 'mailto:bukvosha@example.com?subject=' +
        encodeURIComponent('Подписка на запуск игры «Цифры»') +
        '&body=' + encodeURIComponent('Здравствуйте! Сообщите о запуске игры «Цифры».\nПочта: ' + email);
    });
  }
})();
