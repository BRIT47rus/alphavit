/* «Тропа Буквоши» (2026-12-17): сквозная карта прогресса ребёнка на витрине.
   Одна кочка в день = два маленьких шага: «поиграть» и «почитать».
   Выполнил оба - котёнок перешёл на следующую кочку и получил вещь для
   комнаты. Всего 7 кочек; после седьмой можно пройти тропу ещё раз.
   Прогресс - в localStorage (bukwosha_tropa), без регистрации.

   Автоматические события зовут через window.BukwoshaTropa.step('play' | 'read'):
   karaoke.js (предложение дочитано), trenazher.js (уровень чтения пройден),
   daily.js (отметка задания дня) и тренажёры на своих страницах.
   Если игра game.bukwosha.ru положит cookie bukwosha_tropa_game=YYYY-MM-DD
   на домен .bukwosha.ru, шаг «поиграл» закроется сам при возврате на витрину.
   Без JS на страницах остаётся статичная разметка и ссылки. */
(function () {
  'use strict';
  var familySuffix = '';
  try {
    var familyId = localStorage.getItem('bukwosha_family');
    if (/^[123]$/.test(familyId)) familySuffix = '_' + familyId;
  } catch (e) {}
  var KEY = 'bukwosha_tropa'+familySuffix;
  var YM = 114364041;
  var TOTAL = 7;
  var ITEMS = [
    { id: 'bowl', img: '/img/tropa/tropa-prop-bowl.webp', name: 'Миска с молоком' },
    { id: 'yarn', img: '/img/tropa/tropa-prop-yarn.webp', name: 'Клубок ниток' },
    { id: 'book', img: '/img/tropa/tropa-prop-book.webp', name: 'Книжка с картинками' },
    { id: 'glasses', img: '/img/tropa/tropa-prop-glasses.webp', name: 'Умные очки' },
    { id: 'fish', img: '/img/tropa/tropa-prop-fish.webp', name: 'Рыбка-игрушка' },
    { id: 'flashlight', img: '/img/tropa/tropa-prop-flashlight.webp', name: 'Волшебный фонарик' },
    { id: 'house', img: '/img/tropa/tropa-prop-house.webp', name: 'Уютный домик' }
  ];
  var TALES = [
    { slug: 'kurochka-ryaba', name: 'Курочка Ряба' },
    { slug: 'repka', name: 'Репка' },
    { slug: 'teremok', name: 'Теремок' },
    { slug: 'kolobok', name: 'Колобок' },
    { slug: 'masha-i-medved', name: 'Маша и медведь' },
    { slug: 'tri-porosenka', name: 'Три поросёнка' }
  ];
  var doc = document;

  var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
  var dateStr = function (d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  var dayIndex = function (d) {
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  };
  var todayStr = function () { return dateStr(new Date()); };

  var streak = function (s) {
    var days = s.completedDays || [];
    var count = 0;
    var d = new Date();
    while (days.indexOf(dateStr(d)) !== -1) {
      count += 1;
      d.setDate(d.getDate() - 1);
    }
    return count;
  };

  var season = function () {
    var month = new Date().getMonth();
    if (month === 11 || month <= 1) return 'Зимняя тропа: ищем снежинки и тёплые подарки ❄️';
    if (month >= 2 && month <= 4) return 'Весенняя тропа: впереди цветы и солнечные полянки 🌷';
    if (month >= 5 && month <= 7) return 'Летняя тропа: сегодня особенно хорошо гулять 🌿';
    return 'Осенняя тропа: листья шуршат, а приключение продолжается 🍂';
  };

  var itemById = function (id) {
    for (var i = 0; i < ITEMS.length; i += 1) {
      if (ITEMS[i].id === id) return ITEMS[i];
    }
    return null;
  };
  var taleToday = function () {
    var d = new Date();
    var idx = ((dayIndex(d) % TALES.length) + TALES.length) % TALES.length;
    return TALES[idx];
  };

  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(YM, 'reachGoal', name); } catch (e) { /* блокировщик - ок */ }
    }
  };

  var emptyState = function () {
    return {
      v: 1,
      started: false,
      day: '',
      steps: { play: false, read: false },
      bump: 0,
      rounds: 0,
      totalBumps: 0,
      items: [],
      pending: null,
      lastDone: '',
      completedDays: []
    };
  };

  var load = function () {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    var s = emptyState();
    if (raw && typeof raw === 'object') {
      s.started = raw.started === true;
      s.day = typeof raw.day === 'string' ? raw.day : '';
      s.steps = {
        play: !!(raw.steps && raw.steps.play),
        read: !!(raw.steps && raw.steps.read)
      };
      var bump = parseInt(raw.bump, 10);
      s.bump = isNaN(bump) ? 0 : Math.max(0, Math.min(TOTAL, bump));
      var rounds = parseInt(raw.rounds, 10);
      s.rounds = isNaN(rounds) ? 0 : Math.max(0, rounds);
      var total = parseInt(raw.totalBumps, 10);
      s.totalBumps = isNaN(total) ? 0 : Math.max(0, total);
      if (Array.isArray(raw.items)) {
        raw.items.forEach(function (id) {
          if (itemById(id) && s.items.indexOf(id) === -1) s.items.push(id);
        });
      }
      s.pending = itemById(raw.pending) ? raw.pending : null;
      s.lastDone = typeof raw.lastDone === 'string' ? raw.lastDone : '';
      if (Array.isArray(raw.completedDays)) {
        s.completedDays = raw.completedDays.filter(function (day) { return typeof day === 'string'; }).slice(-60);
      }
    }
    return s;
  };

  var save = function (s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* приватный режим */ }
  };

  /* Новый день - шаги обнуляются, кочка и подарки остаются. */
  var normalize = function (s) {
    var today = todayStr();
    if (s.day !== today) {
      s.day = today;
      s.steps = { play: false, read: false };
      return true;
    }
    return false;
  };

  var notify = function () {
    try { doc.dispatchEvent(new CustomEvent('tropa:change')); } catch (e) { /* старый браузер */ }
  };

  var celebrate = function () {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var box = doc.createElement('div');
    box.className = 'tropa-confetti';
    box.setAttribute('aria-hidden', 'true');
    var colors = ['--accent-yellow', '--accent-green', '--accent-blue', '--accent-red-dark', '--accent-purple-dark'];
    for (var i = 0; i < 28; i += 1) {
      var bit = doc.createElement('span');
      bit.className = 'tropa-confetti__bit';
      bit.style.left = (Math.random() * 100) + '%';
      bit.style.background = 'var(' + colors[i % colors.length] + ')';
      bit.style.animationDelay = (Math.random() * 0.3) + 's';
      bit.style.animationDuration = (1.2 + Math.random() * 0.8) + 's';
      box.appendChild(bit);
    }
    doc.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 2600);
  };

  var complete = function (kind) {
    if (kind !== 'play' && kind !== 'read') return false;
    var s = load();
    if (normalize(s)) save(s);
    if (s.bump >= TOTAL || s.steps[kind]) return false;
    var firstStart = !s.started;
    s.started = true;
    s.steps[kind] = true;
    if (firstStart) goal('tropa_start');
    goal(kind === 'play' ? 'tropa_step_play' : 'tropa_step_read');
    var bumped = false;
    if (s.steps.play && s.steps.read) {
      bumped = true;
      s.bump += 1;
      s.totalBumps += 1;
      var item = ITEMS[s.bump - 1];
      if (s.items.indexOf(item.id) === -1) s.items.push(item.id);
      s.pending = item.id;
      s.lastDone = s.day;
      if (s.completedDays.indexOf(s.day) === -1) s.completedDays.push(s.day);
      if (s.completedDays.indexOf(s.day) === -1) s.completedDays.push(s.day);
      goal('tropa_bump');
      if (s.totalBumps === 2) goal('tropa_day2');
      if (s.bump >= TOTAL) goal('tropa_week_done');
    }
    save(s);
    notify();
    renderAll();
    if (bumped) celebrate();
    return true;
  };

  /* Мостик из игры: общая cookie домена .bukwosha.ru (пока игра её не ставит -
     проверка безвредна и сработает, когда мостик появится). */
  var syncGameCookie = function () {
    var value = '';
    try {
      var m = doc.cookie.match(new RegExp('(?:^|; *)bukwosha_tropa_game'+familySuffix+'=([^;]+)'));
      value = m ? decodeURIComponent(m[1]) : '';
    } catch (e) { value = ''; }
    if (!value || value !== todayStr()) return false;
    var s = load();
    if (s.bump >= TOTAL || s.steps.play) return false;
    return complete('play');
  };

  /* ─── Отрисовка ─── */
  var renderTeasers = function (s) {
    Array.prototype.forEach.call(doc.querySelectorAll('[data-tropa-teaser]'), function (teaser) {
      var dots = teaser.querySelectorAll('[data-tropa-track] .tropa-teaser__dot');
      var cat = teaser.querySelector('.tropa-teaser__cat');
      var done = s.bump >= TOTAL;
      var cur = done ? TOTAL - 1 : s.bump;
      Array.prototype.forEach.call(dots, function (dot, i) {
        dot.classList.toggle('is-done', i < s.bump || done);
        dot.classList.toggle('is-current', i === cur && !done);
      });
      if (cat && dots[cur]) {
        dots[cur].appendChild(cat);
        cat.classList.toggle('is-content', !done);
      }
      var text;
      if (done) {
        text = 'Неделя пройдена! 🎉';
      } else if (!s.started && s.bump === 0) {
        text = 'Начни с первой кочки';
      } else {
        var n = (s.steps.play ? 1 : 0) + (s.steps.read ? 1 : 0);
        text = 'Кочка ' + (s.bump + 1) + ' из ' + TOTAL + (n ? ' · шаг ' + n + ' из 2' : ' · 2 шага');
      }
      var status = teaser.querySelector('[data-tropa-status]');
      if (status) status.textContent = text;
      teaser.setAttribute('aria-label', 'Тропа Буквоши: ' + text + '. Открыть карту тропы');
    });
  };

  var renderFull = function (s) {
    var root = doc.querySelector('[data-tropa]');
    if (!root) return;
    var done = s.bump >= TOTAL;
    var bumps = root.querySelectorAll('[data-tropa-bump]');
    var cat = root.querySelector('[data-tropa-cat]');
    var cur = done ? TOTAL - 1 : s.bump;
    var prevCur = root.getAttribute('data-cur');
    Array.prototype.forEach.call(bumps, function (bump, i) {
      var isDone = i < s.bump || done;
      bump.classList.toggle('is-done', isDone);
      bump.classList.toggle('is-current', i === cur && !done);
      if (i === cur) bump.setAttribute('aria-current', 'step');
      else bump.removeAttribute('aria-current');
      var dot = bump.querySelector('.tropa-bump__dot');
      if (dot) dot.textContent = isDone ? '✓' : String(i + 1);
      bump.setAttribute('aria-label', 'Кочка ' + (i + 1) + (isDone ? ', пройдена' : i === s.bump ? ', сейчас' : ', впереди'));
      if (i === cur && cat) {
        bump.appendChild(cat);
        if (prevCur !== null && prevCur !== String(cur)) {
          cat.classList.remove('is-landing');
          void cat.offsetWidth;
          cat.classList.add('is-landing');
        }
      }
    });
    root.setAttribute('data-cur', String(cur));
    if (cat) cat.hidden = false;

    var title = root.querySelector('[data-tropa-title]');
    var sub = root.querySelector('[data-tropa-sub]');
    if (done) {
      if (title) title.textContent = 'Все кочки пройдены! 🎉';
      if (sub) sub.textContent = 'Все 7 вещей в комнате. Можно пройти тропу ещё раз.';
    } else {
      if (title) title.textContent = 'Кочка ' + (s.bump + 1) + ' из ' + TOTAL;
      var left = (s.steps.play ? 0 : 1) + (s.steps.read ? 0 : 1);
      if (sub) {
        sub.textContent = left === 2
          ? 'Сегодня два шага: поиграть и почитать.'
          : left === 1
            ? 'Остался последний шаг - и котёнок прыгнет дальше!'
            : 'Оба шага готовы!';
      }
    }
    var seasonEl = root.querySelector('[data-tropa-season]');
    if (seasonEl) seasonEl.textContent = season();
    var todayProgress = root.querySelector('[data-tropa-progress-today]');
    var itemsProgress = root.querySelector('[data-tropa-progress-items]');
    var streakProgress = root.querySelector('[data-tropa-progress-streak]');
    var todaySteps = (s.steps.play ? 1 : 0) + (s.steps.read ? 1 : 0);
    var currentStreak = streak(s);
    if (todayProgress) todayProgress.textContent = 'Сегодня: ' + todaySteps + ' из 2 шагов';
    if (itemsProgress) itemsProgress.textContent = 'Подарки: ' + s.items.length + ' из ' + TOTAL;
    if (streakProgress) streakProgress.textContent = 'Серия: ' + currentStreak + ' ' + (currentStreak === 1 ? 'день' : 'дней');
    var seasonEl = root.querySelector('[data-tropa-season]');
    if (seasonEl) seasonEl.textContent = season();

    root.classList.toggle('tropa--done', done);
    var stepsWrap = root.querySelector('[data-tropa-steps]');
    if (stepsWrap) stepsWrap.hidden = done;

    Array.prototype.forEach.call(root.querySelectorAll('[data-tropa-step]'), function (card) {
      var kind = card.getAttribute('data-tropa-step');
      var stepDone = !!s.steps[kind];
      card.classList.toggle('is-done', stepDone);
      var mark = card.querySelector('[data-tropa-mark]');
      if (mark) mark.hidden = stepDone || done;
      var doneEl = card.querySelector('[data-tropa-step-done]');
      if (doneEl) doneEl.hidden = !stepDone;
    });

    var tale = taleToday();
    var readLink = root.querySelector('[data-tropa-read-link]');
    if (readLink) readLink.setAttribute('href', '/skazki/po-slogam/' + tale.slug + '/');
    var readText = root.querySelector('[data-tropa-read-text]');
    if (readText) readText.textContent = 'Послушай одну строчку в сказке «' + tale.name + '» - «Читаем вместе».';

    var reward = root.querySelector('[data-tropa-reward]');
    var pending = s.pending ? itemById(s.pending) : null;
    if (reward) {
      reward.hidden = !pending;
      if (pending) {
        var rt = root.querySelector('[data-tropa-reward-text]');
        if (rt) rt.textContent = pending.name + ' теперь в комнате!';
      }
    }

    var nextReward = root.querySelector('[data-tropa-next-reward]');
    if (nextReward) {
      nextReward.hidden = done || !!pending;
      var nextName = root.querySelector('[data-tropa-next-reward-name]');
      var nextItem = done ? null : ITEMS[Math.min(s.bump, TOTAL - 1)];
      if (nextName && nextItem) nextName.textContent = nextItem.name;
    }

    var completeBlock = root.querySelector('[data-tropa-complete]');
    if (completeBlock) {
      completeBlock.hidden = !done;
      var roundsEl = root.querySelector('[data-tropa-rounds]');
      if (roundsEl) {
        roundsEl.textContent = s.rounds > 0
          ? 'Тропа пройдена кругом ' + s.rounds + '. Ты большой молодец!'
          : 'Ты прошёл все 7 кочек - ты большой молодец!';
      }
    }

    var room = doc.querySelector('[data-tropa-room]');
    if (room) {
      Array.prototype.forEach.call(room.querySelectorAll('[data-tropa-item]'), function (li) {
        var id = li.getAttribute('data-tropa-item');
        var found = s.items.indexOf(id) !== -1;
        li.classList.toggle('is-found', found);
        li.setAttribute('aria-label', (found ? 'Есть в комнате: ' : 'Пока не открыто: ') + li.textContent.replace(/\s+/g, ' ').trim());
      });
      var lead = doc.querySelector('[data-tropa-room-lead]');
      if (lead) {
        lead.textContent = 'Собрано ' + s.items.length + ' из ' + TOTAL + ' вещей.' +
          (s.rounds > 0 ? ' Кругов пройдено: ' + s.rounds + '.' : '');
      }
      var streakEl = doc.querySelector('[data-tropa-streak]');
      if (streakEl) {
        var daysCount = currentStreak;
        streakEl.textContent = daysCount > 1
          ? '🔥 Серия: ' + daysCount + ' дня подряд'
          : daysCount === 1 ? '🌟 Первый день серии!' : 'Завтра можно начать серию';
      }
      var achievements = doc.querySelector('[data-tropa-achievements]');
      if (achievements) {
        var first = s.started || s.totalBumps > 0;
        var three = currentStreak >= 3;
        var week = s.bump >= TOTAL || s.totalBumps >= TOTAL;
        var roomReady = s.items.length >= TOTAL;
        [['first', first], ['streak', three], ['week', week], ['room', roomReady]].forEach(function (entry) {
          var badge = achievements.querySelector('[data-achievement="' + entry[0] + '"]');
          if (badge) badge.classList.toggle('is-earned', entry[1]);
        });
      }
    }

    var reset = doc.querySelector('[data-tropa-reset]');
    if (reset) {
      reset.hidden = !(s.started || s.bump > 0 || s.totalBumps > 0 || s.items.length > 0 || s.pending);
    }
  };

  var renderAll = function () {
    var s = load();
    if (normalize(s)) save(s);
    renderTeasers(s);
    renderFull(s);
  };

  var secretMessage = function (kind) {
    var messages = {
      cloud: 'Облачко машет тебе лапкой ☁️',
      bush: 'За кустом спряталась буква Б! 🌿'
    };
    var el = doc.querySelector('[data-tropa-surprise]');
    if (!el) return;
    el.textContent = messages[kind] || 'Секрет найден!';
    el.classList.remove('is-visible');
    void el.offsetWidth;
    el.classList.add('is-visible');
    setTimeout(function () { el.classList.remove('is-visible'); }, 2200);
  };

  var deliverReward = function (item) {
    if (!item || !item.img) return 0;
    var from = doc.querySelector('[data-tropa-reward] .tropa-reward__img');
    var to = doc.querySelector('[data-tropa-item="' + item.id + '"] .tropa-item__img');
    if (!from || !to || !from.getBoundingClientRect || !to.getBoundingClientRect) return 0;
    var a = from.getBoundingClientRect();
    var b = to.getBoundingClientRect();
    var fly = doc.createElement('img');
    fly.className = 'tropa-flight';
    fly.src = item.img;
    fly.alt = '';
    fly.setAttribute('aria-hidden', 'true');
    fly.style.left = a.left + 'px';
    fly.style.top = a.top + 'px';
    fly.style.width = Math.max(42, a.width) + 'px';
    fly.style.height = Math.max(42, a.height) + 'px';
    doc.body.appendChild(fly);
    requestAnimationFrame(function () {
      fly.style.transform = 'translate(' + (b.left - a.left + (b.width - a.width) / 2) + 'px, ' + (b.top - a.top + (b.height - a.height) / 2) + 'px) scale(0.55) rotate(12deg)';
      fly.style.opacity = '0.2';
    });
    setTimeout(function () { if (fly.parentNode) fly.parentNode.removeChild(fly); }, 720);
    return 650;
  };

  /* ─── События после загрузки страницы ─── */
  var hasUi = !!doc.querySelector('[data-tropa], [data-tropa-teaser]');
  if (hasUi) {
    var root = doc.querySelector('[data-tropa]');
    if (root) {
      Array.prototype.forEach.call(root.querySelectorAll('[data-tropa-mark]'), function (btn) {
        btn.addEventListener('click', function () {
          complete(btn.getAttribute('data-tropa-mark'));
        });
      });
      var rewardOk = root.querySelector('[data-tropa-reward-ok]');
      if (rewardOk) {
        rewardOk.addEventListener('click', function () {
          var s = load();
          var pending = s.pending ? itemById(s.pending) : null;
          var delay = deliverReward(pending);
          s.pending = null;
          save(s);
          if (delay) setTimeout(renderAll, delay);
          else renderAll();
        });
      }
      var nextRound = root.querySelector('[data-tropa-next-round]');
      if (nextRound) {
        nextRound.addEventListener('click', function () {
          var s = load();
          if (s.bump < TOTAL) return;
          s.rounds += 1;
          s.bump = 0;
          s.steps = { play: false, read: false };
          s.pending = null;
          s.day = todayStr();
          s.started = true;
          save(s);
          goal('tropa_round_again');
          renderAll();
          try { root.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { /* ок */ }
        });
      }
      var reset = doc.querySelector('[data-tropa-reset]');
      if (reset) {
        reset.addEventListener('click', function () {
          if (!window.confirm('Сбросить прогресс тропы?')) return;
          save(emptyState());
          renderAll();
        });
      }
      Array.prototype.forEach.call(root.querySelectorAll('[data-tropa-secret]'), function (secret) {
        secret.addEventListener('click', function () {
          secretMessage(secret.getAttribute('data-tropa-secret'));
          secret.classList.add('is-found');
          setTimeout(function () { secret.classList.remove('is-found'); }, 700);
        });
      });
    }
    syncGameCookie();
    renderAll();
    doc.addEventListener('visibilitychange', function () {
      if (!doc.hidden) { syncGameCookie(); renderAll(); }
    });
    window.addEventListener('pageshow', function () { syncGameCookie(); renderAll(); });
    window.addEventListener('focus', function () { syncGameCookie(); renderAll(); });
    window.addEventListener('storage', function (e) {
      if (!e || e.key === KEY) renderAll();
    });
  }

  window.BukwoshaTropa = {
    step: function (kind) {
      if(kind==='play'||kind==='read')doc.dispatchEvent(new CustomEvent('pet:earn',{detail:{kind:kind}}));
      return complete(kind);
    },
    stepDaily: complete,
    getState: function () {
      var s = load();
      if (normalize(s)) save(s);
      return s;
    },
    items: ITEMS,
    total: TOTAL
  };
})();
