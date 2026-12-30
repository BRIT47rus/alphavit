(function () {
  try {
    if (localStorage.getItem('bukvosha_subscription') === 'active' && +localStorage.getItem('bukvosha_subscription_until') > Date.now()) {
      document.documentElement.classList.add('is-subscriber');
    }
  } catch (e) {}
})();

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

  // На обычной странице подсказки загружаются только после начала ввода.
  function suggest(e) {
    var form = e.target.form;
    if (!form || !form.dataset.suggest || !e.target.value.trim()) return;
    doc.removeEventListener('input', suggest);
    var script = doc.createElement('script');
    script.src = form.dataset.suggest;
    doc.head.appendChild(script);
  }
  if (!doc.querySelector('[data-search-form]')) doc.addEventListener('input', suggest);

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
    menu.addEventListener('click', function (e) {
      if (e.target === menu) setMenu(false, true);
      else if (e.target.closest('a[href]')) setMenu(false, false);
    });
    menu.addEventListener('keydown', function (e) { if (e.key === 'Tab') trap(menu, e); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false, true);
    });
    window.addEventListener('resize', function () {
      if (burger.offsetWidth === 0 && menu.classList.contains('is-open')) setMenu(false, false);
    });
  }

  /* Слайдеры: стрелки и точки */
  var lazySliders = doc.querySelector('[data-lazy-sliders]');
  var sliderObserver = lazySliders && 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) revealSlider(entry.target);
        });
      }, { rootMargin: '400px 0px' })
    : null;
  function revealSlider(slider) {
    if (sliderObserver) sliderObserver.unobserve(slider);
    slider.classList.add('is-near');
  }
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
    if (lazySliders && lazySliders.contains(s)) {
      if (prev) prev.disabled = true;
      if (next) next.disabled = n < 2;
      if (sliderObserver) {
        sliderObserver.observe(s);
        s.addEventListener('focusin', function () { revealSlider(s); }, { once: true });
      } else revealSlider(s);
    } else update();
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
      status.textContent = 'Открываем ваш почтовый клиент… Если этого не произошло, напишите нам на bukwosha@mail.ru.';
      location.href = 'mailto:bukwosha@mail.ru?subject=' +
        encodeURIComponent('Подписка на запуск игры «Цифры»') +
        '&body=' + encodeURIComponent('Здравствуйте! Сообщите о запуске игры «Цифры».\nПочта: ' + email);
    });
  }
})();

/* Палитра логотипа для коротких акцентов вне сказок. */
(function () {
  'use strict';
  var COLORS = ['б', 'у', 'к', 'в', 'о', 'ш', 'а'];
  var MAX_ACCENT_LEN = 28;
  Array.prototype.forEach.call(document.querySelectorAll('strong'), function (el) {
    if (el.closest('.tale-text, .letter-case, .family-panel, .family-invite, [data-lesson-summary]')) return;
    if (el.children.length) return;
    var text = el.textContent;
    if (!text.trim() || text.length > MAX_ACCENT_LEN) return;
    var frag = document.createDocumentFragment();
    for (var i = 0, k = 0; i < text.length; i++) {
      var ch = text[i];
      if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); continue; }
      var s = document.createElement('span');
      s.style.color = 'var(--letter-' + COLORS[k % COLORS.length] + ')';
      s.textContent = ch;
      frag.appendChild(s);
      k++;
    }
    el.textContent = '';
    el.appendChild(frag);
  });
})();

/* PWA: service worker, баннер установки (после 2 визитов), «новая версия». На /play/ скрипта нет. */
(function () {
  'use strict';
  var nav = navigator, box = document.getElementById('pwa'), DAY = 864e5;
  var standalone = matchMedia('(display-mode: standalone)').matches || nav.standalone;
  var ios = /iPad|iPhone|iPod/.test(nav.userAgent);
  var hadSW = !!nav.serviceWorker && !!nav.serviceWorker.controller;
  var deferred = null;
  var kv = function (k, v) {
    try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; }
  };
  var view = function (name) {
    box.hidden = !name;
    Array.prototype.forEach.call(box.querySelectorAll('[data-pwa]'), function (el) {
      el.hidden = el.getAttribute('data-pwa') !== name;
    });
  };
  var offer = function () {
    if (standalone || !box.hidden || (+kv('bukvosha_visits') || 0) < 2 || +kv('bukvosha_install_later') > Date.now()) return;
    if (ios) view('ios'); else if (deferred) view('android');
  };

  try {
    if (!sessionStorage.getItem('bukvosha_session')) {
      sessionStorage.setItem('bukvosha_session', '1');
      kv('bukvosha_visits', (+kv('bukvosha_visits') || 0) + 1);
    }
  } catch (e) {}

  if (nav.serviceWorker) {
    window.addEventListener('load', function () { nav.serviceWorker.register('/sw.js').catch(function () {}); });
    nav.serviceWorker.addEventListener('controllerchange', function () { if (hadSW) view('update'); });
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; offer(); });
  window.addEventListener('appinstalled', function () { view(''); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pwa-act]');
    var act = b && b.getAttribute('data-pwa-act');
    if (act === 'install' && deferred) {
      deferred.prompt();
      deferred.userChoice.then(function (c) { if (c.outcome !== 'accepted') kv('bukvosha_install_later', Date.now() + 30 * DAY); });
      deferred = null;
      view('');
    } else if (act === 'later') {
      kv('bukvosha_install_later', Date.now() + 30 * DAY);
      view('');
    } else if (act === 'reload') {
      location.reload();
    } else if (act === 'close') {
      view('');
    }
  });
  offer();
})();

/* Клик по ссылке на игру. */
(function () {
  var YM_ID = 114364041;
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-game-link]') : null;
    if (a && typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'play_click');
  });
})();

// Язык задаёт адрес. При переключении берём только метки и общий якорь игр.
(function () {
  if (!location.search && !location.hash) return;
  var source = new URL(location.href);
  document.querySelectorAll('a[data-lang-choice]').forEach(function (link) {
    var target = new URL(link.href);
    if (target.origin !== source.origin) return;
    source.searchParams.forEach(function (value, key) {
      if (/^(utm_[a-z0-9_]+|yclid|gclid|ymclid|fbclid|msclkid)$/i.test(key)) target.searchParams.append(key, value);
    });
    if ((source.pathname === '/' || source.pathname === '/en/') && source.hash === '#games') {
      target.hash = source.hash;
    }
    link.href = target.pathname + target.search + target.hash;
  });
})();
