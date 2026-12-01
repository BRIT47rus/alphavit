/* Плашка пробного периода «Буквоша+» за оценку сайта. Только Яндекс Браузер. См. backend/payment/trial.php. */
(function () {
  if (!/YaBrowser/i.test(navigator.userAgent)) return;
  if (document.documentElement.lang === 'en') return;
  var KEY = 'bukwosha-trial-offer';
  var ENDPOINT = '/payment/trial.php';
  var GAME_URL = 'https://game.bukwosha.ru/';
  var SITE_URL = location.origin + '/';
  try {
    if (localStorage.getItem(KEY)) return;
  } catch (e) {
    return;
  }

  var box = document.createElement('section');
  box.className = 'trial-offer';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Пробный период «Буквоша+»');

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function close(remember) {
    if (remember) {
      try {
        localStorage.setItem(KEY, '1');
      } catch (e) {}
    }
    box.remove();
  }

  function render(step, message) {
    box.textContent = '';
    var closeBtn = el('button', 'trial-offer__close', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Закрыть предложение');
    closeBtn.addEventListener('click', function () { close(true); });
    box.appendChild(closeBtn);

    if (step === 'offer') {
      box.appendChild(el('p', 'trial-offer__title', '7 дней «Буквоша+» без рекламы'));
      box.appendChild(el('p', 'trial-offer__text',
        'Оцените сайт в Яндекс Браузере: значок с рейтингом в умной строке. Потом введите почту, пришлём код.'));
      var rate = el('a', 'trial-offer__btn', 'Оценить сайт');
      rate.href = SITE_URL;
      rate.target = '_blank';
      rate.rel = 'noopener noreferrer';
      rate.addEventListener('click', function () { render('email'); });
      box.appendChild(rate);
      return;
    }

    if (step === 'email') {
      box.appendChild(el('p', 'trial-offer__title', 'Оценили? Введите почту'));
      box.appendChild(el('p', 'trial-offer__text', 'На неё придёт код активации.'));
      var form = el('form', 'trial-offer__form');
      var input = el('input', 'trial-offer__input');
      input.type = 'email';
      input.required = true;
      input.autocomplete = 'email';
      input.placeholder = 'parent@example.ru';
      input.setAttribute('aria-label', 'Почта для кода');
      var submit = el('button', 'trial-offer__btn', 'Получить код');
      submit.type = 'submit';
      form.appendChild(input);
      form.appendChild(submit);
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        submit.disabled = true;
        submit.textContent = 'Отправляем…';
        fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: input.value }),
        })
          .then(function (res) {
            if (res.status === 409) return render('email', 'Пробный период уже был на этой почте.');
            if (!res.ok) return render('email', 'Не получилось отправить код. Попробуйте позже.');
            return render('sent');
          })
          .catch(function () { render('email', 'Нет связи. Попробуйте ещё раз.'); });
      });
      box.appendChild(form);
      if (message) box.appendChild(el('p', 'trial-offer__error', message));
      return;
    }

    if (step === 'sent') {
      box.appendChild(el('p', 'trial-offer__title', 'Код отправлен на почту'));
      box.appendChild(el('p', 'trial-offer__text',
        'Введите его в игре: родительская зона → «Подписка «Буквоша+»». Реклама отключится, все игры откроются.'));
      var play = el('a', 'trial-offer__btn', 'Открыть игру');
      play.href = GAME_URL;
      box.appendChild(play);
      try {
        localStorage.setItem(KEY, '1');
      } catch (e) {}
    }
  }

  document.body.appendChild(box);
  render('offer');
})();
